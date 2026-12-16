/* KwFX Simple (15 décembre 2026) : rendre un jeu simple à comprendre et donner envie de continuer.
 * Né de Fèrm Péi (jeux/ferme-pei/kwfx-ferme-simple.js). Cinq recettes, toutes facultatives, aucune n'agit au chargement :
 *   KwFX_SIMPLE.paliers(o)        interface qui grandit avec le joueur (on cache le secondaire au début, on l'annonce quand il arrive)
 *   KwFX_SIMPLE.but(o)            un seul but à la fois, choisi dans une liste classée par priorité
 *   KwFX_SIMPLE.doigt(o)          un doigt qui montre où agir (taper, glisser, trajet d'un point à un autre)
 *   KwFX_SIMPLE.panier(o)         panier surprise : jauge toujours visible, contenu annoncé, aucun minuteur, rien ne se perd
 *   KwFX_SIMPLE.veilleCalques(o)  masque les calques d'effets plein écran quand ils sont vides, les réveille au premier effet
 * Rien ici ne touche au moteur. Mode d'emploi et limites : documentation/KWFX-SIMPLE.md. */
(function (global) {
  'use strict';
  if (global.KwFX_SIMPLE) { if (typeof module === 'object' && module.exports) module.exports = global.KwFX_SIMPLE; return; }
  var VERSION = '1.0';
  var doc = function () { return global.document || null; };
  var maintenant = function () { return global.performance && global.performance.now ? global.performance.now() : Date.now(); };
  var visible = function (el) { if (!el || !el.getBoundingClientRect) return false; var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  function style(id, css) { var d = doc(); if (!d || d.getElementById(id)) return; var s = d.createElement('style'); s.id = id; s.textContent = css; d.head.appendChild(s); }

  /* ------------------------------------------------------------ 1. paliers d'interface
   * o.paliers : [{ cacher: ['#carte', '.puce'], annonce: 'Nouveau : la carte est là.' }, ...] du premier palier au dernier.
   *             Le palier k cache ses sélecteurs tant que le joueur est au palier k ou avant ; le dernier palier ne cache rien.
   * o.palier  : function () -> numéro du palier actuel, de 1 à paliers.length (d'après ce que le joueur a vraiment fait).
   * o.annoncer: function (texte) appelé quand un palier s'ouvre (jamais au premier calcul). o.prefixe : préfixe des classes (défaut 'kws'). */
  function paliers(o) {
    o = o || {}; var L = o.paliers || [], pre = o.prefixe || 'kws', actuel = 0, d = doc();
    if (d) {
      var css = '';
      L.forEach(function (p, k) { (p.cacher || []).forEach(function (sel) { for (var j = 1; j <= k + 1; j++) css += 'body.' + pre + '-' + j + ' ' + sel + '{display:none !important}'; }); });
      style('kws-paliers-' + pre, css);
    }
    function maj() {
      var p = Math.max(1, Math.min(L.length || 1, Math.round(+o.palier() || 1)));
      if (p === actuel) return p;
      var avant = actuel; actuel = p;
      if (d && d.body) { for (var k = 1; k <= L.length; k++) d.body.classList.remove(pre + '-' + k); d.body.classList.add(pre + '-' + p); }
      if (avant && p > avant && typeof o.annoncer === 'function') for (var q = avant; q < p; q++) if (L[q - 1] && L[q - 1].annonce) { try { o.annoncer(L[q - 1].annonce, q + 1); } catch (x) {} }
      return p;
    }
    return { maj: maj, palier: function () { return actuel; }, nombre: L.length };
  }

  /* ------------------------------------------------------------ 2. un seul but à la fois
   * o.candidats : liste de fonctions classées par priorité ; chacune renvoie null ou { txt, cible }.
   * o.quandChange : function (but, ancien) appelé quand le texte du but change. */
  function but(o) {
    o = o || {}; var C = o.candidats || [], dernier = null;
    function lire() { for (var k = 0; k < C.length; k++) { var b = null; try { b = C[k](); } catch (x) { b = null; } if (b && b.txt) return b; } return null; }
    function maj() { var b = lire(), t = b ? b.txt : ''; if (t !== (dernier ? dernier.txt : '')) { var a = dernier; dernier = b; if (typeof o.quandChange === 'function') { try { o.quandChange(b, a); } catch (x) {} } } else dernier = b; return b; }
    return { lire: lire, maj: maj, texte: function () { var b = lire(); return b ? b.txt : ''; } };
  }

  /* ------------------------------------------------------------ 3. le doigt
   * o.cible   : function () -> null | { x, y, geste: 'tape' | 'glisse' | 'trajet', depuis: { x, y }, devant: true } | { el: élément, ... }
   * o.attente : millisecondes sans geste avant d'apparaître (nombre ou fonction). o.actif : function () -> bool. o.marge : { haut, bas, cote }. */
  function doigt(o) {
    o = o || {}; var d = doc(); if (!d) return { maj: function () { return false; }, montrer: function () {}, detruire: function () {}, el: null };
    style('kws-doigt-css',
      '.kws-doigt{position:fixed;z-index:14;left:0;top:0;width:56px;height:56px;margin:-6px 0 0 -28px;pointer-events:none;font-size:44px;line-height:56px;text-align:center;filter:drop-shadow(0 3px 4px rgba(0,0,0,.45));will-change:transform}' +
      '.kws-doigt.devant{z-index:60}.kws-doigt>i{display:block;font-style:normal;animation:kwsTape 1s ease-in-out infinite}' +
      '.kws-doigt.glisse>i{animation:kwsGlisse 1.5s ease-in-out infinite}.kws-doigt.trajet>i{animation:kwsTrajet 1.7s ease-in-out infinite}' +
      '@keyframes kwsTape{0%,100%{transform:translateY(10px)}50%{transform:translateY(-4px) scale(1.08)}}' +
      '@keyframes kwsGlisse{0%{transform:translate(-34px,8px);opacity:0}15%{opacity:1}80%{opacity:1}100%{transform:translate(34px,8px);opacity:0}}' +
      '@keyframes kwsTrajet{0%{transform:translate(var(--dx,0px),var(--dy,60px));opacity:0}12%{opacity:1}75%{transform:translate(0,0);opacity:1}100%{transform:translate(0,0);opacity:0}}');
    var el = d.createElement('div'); el.className = 'kws-doigt'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<i>' + (o.symbole || '👆') + '</i>'; el.style.display = 'none'; d.body.appendChild(el);
    var geste = maintenant(), noter = function () { geste = maintenant(); };
    ['pointerdown', 'keydown', 'wheel'].forEach(function (e) { global.addEventListener(e, noter, { passive: true, capture: true }); });
    var M = o.marge || {}, mh = M.haut == null ? 60 : M.haut, mb = M.bas == null ? 40 : M.bas, mc = M.cote == null ? 20 : M.cote;
    function point(c) {
      if (!c) return null;
      if (c.el) { if (!visible(c.el)) return null; var r = c.el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.55, devant: true }; }
      return typeof c.x === 'number' && typeof c.y === 'number' ? { x: c.x, y: c.y, devant: !!c.devant } : null;
    }
    function maj() {
      var montre = false;
      if (!o.actif || o.actif()) {
        var att = typeof o.attente === 'function' ? o.attente() : (o.attente == null ? 2000 : o.attente), c = null;
        if (maintenant() - geste > att) { try { c = o.cible(); } catch (x) { c = null; } }
        var p = point(c);
        if (p && p.x > mc && p.x < global.innerWidth - mc && p.y > mh && p.y < global.innerHeight - mb) {
          el.style.transform = 'translate(' + Math.round(p.x) + 'px,' + Math.round(p.y) + 'px)';
          var dep = c.geste === 'trajet' ? point(c.depuis) : null;
          if (dep) { el.style.setProperty('--dx', Math.round(dep.x - p.x) + 'px'); el.style.setProperty('--dy', Math.round(dep.y - p.y) + 'px'); }
          el.classList.toggle('glisse', c.geste === 'glisse'); el.classList.toggle('trajet', !!dep); el.classList.toggle('devant', !!p.devant || !!dep); montre = true;
        }
      }
      el.style.display = montre ? '' : 'none'; return montre;
    }
    function detruire() { ['pointerdown', 'keydown', 'wheel'].forEach(function (e) { global.removeEventListener(e, noter, { capture: true }); }); if (el.parentNode) el.parentNode.removeChild(el); }
    return { maj: maj, montrer: function () { geste = 0; }, detruire: detruire, el: el };
  }

  /* ------------------------------------------------------------ 4. le panier surprise (logique seule, le jeu dessine)
   * o.actions : function () -> nombre total d'actions utiles depuis le début (ex. récoltes + 3 x livraisons).
   * o.lire / o.ecrire : état { base, ouverts } gardé par le jeu dans sa sauvegarde.
   * o.seuil : { depart: 10, pas: 2, max: 24 }. o.lots : function (double, etat) -> [{ icone, texte, donner: function }].
   * o.chanceDore : 0.15 par défaut. o.hasard : Math.random par défaut.
   * Règles tenues ici : la jauge se lit à tout moment, rien n'expire, le contenu est décrit par expliquer(). */
  function panier(o) {
    o = o || {}; var S = o.seuil || {}, dep = S.depart || 10, pas = S.pas == null ? 2 : S.pas, max = S.max || 24, alea = o.hasard || Math.random;
    var chance = o.chanceDore == null ? 0.15 : o.chanceDore, memoire = null;
    function lire() { var e = o.lire ? o.lire() : memoire; if (!e || typeof e.base !== 'number') { e = { base: +o.actions() || 0, ouverts: 0 }; ecrire(e); } return e; }
    function ecrire(e) { if (o.ecrire) o.ecrire(e); else memoire = e; }
    function seuil() { return Math.min(max, dep + lire().ouverts * pas); }
    function n() { return Math.max(0, Math.min(seuil(), (+o.actions() || 0) - lire().base)); }
    function plein() { return n() >= seuil(); }
    function ouvrir() {
      if (!plein()) return null;
      var e = lire(), dore = alea() < chance, lots = [];
      try { lots = (o.lots ? o.lots(dore, e) : []) || []; } catch (x) { lots = []; }
      ecrire({ base: +o.actions() || 0, ouverts: e.ouverts + 1 });
      lots.forEach(function (l) { if (l && typeof l.donner === 'function') { try { l.donner(); } catch (x) {} } });
      return { dore: dore, lots: lots.map(function (l) { return { icone: l.icone, texte: l.texte }; }), numero: e.ouverts + 1, prochain: seuil() };
    }
    function expliquer() { var r = seuil() - n(); return { reste: r, seuil: seuil(), texte: 'Encore ' + r + ' cran' + (r > 1 ? 's' : '') + '. Rien ne se perd si tu t’arrêtes : le panier t’attend.' }; }
    return { n: n, seuil: seuil, plein: plein, ouvrir: ouvrir, expliquer: expliquer, etat: function () { var e = lire(); return { n: n(), seuil: seuil(), ouverts: e.ouverts }; } };
  }

  /* ------------------------------------------------------------ 5. veille des calques d'effets
   * o.conteneur : élément ou sélecteur qui porte les canevas. o.ignorer : sélecteur des canevas à ne jamais masquer (le jeu lui-même).
   * o.calme : millisecondes sans effet avant de sonder (5000). Un calque est sondé UNE fois par période de calme (copie 24 x 24) :
   * une lecture en continu coûterait plus cher que le calque. Appeler reveil() avant tout effet, ou envelopper(objet). */
  function veilleCalques(o) {
    o = o || {}; var d = doc(); if (!d) return { reveil: function () {}, envelopper: function () {}, etat: function () { return { suivis: 0, endormis: 0 }; }, arret: function () {} };
    var calques = [], sonde = null, sctx = null, dernier = maintenant(), calme = o.calme || 5000, masques = 0;
    function reveil() { dernier = maintenant(); for (var i = 0; i < calques.length; i++) { var c = calques[i]; if (c.dort) { c.dort = false; c.el.style.display = ''; } c.sonde = false; } }
    function vide(el) {
      try {
        if (!sonde) { sonde = d.createElement('canvas'); sonde.width = sonde.height = 24; sctx = sonde.getContext('2d', { willReadFrequently: true }); }
        sctx.clearRect(0, 0, 24, 24); sctx.drawImage(el, 0, 0, 24, 24);
        var px = sctx.getImageData(0, 0, 24, 24).data; for (var i = 3; i < px.length; i += 4) if (px[i] > 2) return false; return true;
      } catch (x) { return false; }
    }
    function passe() {
      if (maintenant() - dernier < calme) return;
      var sc = typeof o.conteneur === 'string' ? d.querySelector(o.conteneur) : (o.conteneur || d.body); if (!sc) return;
      var els = sc.querySelectorAll('canvas' + (o.ignorer ? ':not(' + o.ignorer + ')' : ''));
      for (var i = 0; i < els.length; i++) { var connu = false; for (var k = 0; k < calques.length; k++) if (calques[k].el === els[i]) connu = true; if (!connu) calques.push({ el: els[i], dort: false, sonde: false }); }
      for (var j = 0; j < calques.length; j++) { var c = calques[j]; if (c.dort || c.sonde) continue; c.sonde = true; if (vide(c.el)) { c.dort = true; c.el.style.display = 'none'; masques++; } }
    }
    function envelopper(obj, exclure) {
      if (!obj) return; Object.keys(obj).forEach(function (k) { var f = obj[k]; if (typeof f !== 'function' || (exclure && exclure.test(k))) return; try { obj[k] = function () { reveil(); return f.apply(this, arguments); }; } catch (x) {} });
    }
    global.addEventListener('pointerdown', reveil, { passive: true, capture: true });
    var horloge = global.setInterval(passe, o.periode || 900);
    return { reveil: reveil, envelopper: envelopper, passe: passe, etat: function () { return { suivis: calques.length, endormis: calques.filter(function (c) { return c.dort; }).length, masques: masques }; }, arret: function () { global.clearInterval(horloge); global.removeEventListener('pointerdown', reveil, { capture: true }); reveil(); } };
  }

  var SAVOIR = {
    sujet: 'simple : jeu clair et prenant', version: VERSION, date: '2026-12-15', moduleNom: 'kwelafe-fx-simple.js',
    resume: 'Cinq recettes nées de Fèrm Péi pour qu\'un joueur ne soit jamais perdu et ait envie de continuer : interface par paliers, un seul but à la fois, doigt qui montre le geste, panier surprise à jauge visible, veille des calques d\'effets vides.',
    sources: ['Fèrm Péi, diagnostic du 15 décembre 2026 (documentation/FERME-PEI-SIMPLE.md) : plus de vingt boutons au départ, consigne impossible, bandeau du but qui disparaissait, calques vides qui coûtaient environ dix images par seconde en rendu logiciel'],
    types: [
      { id: 'paliers', nom: 'Interface par paliers', regle: 'Au départ, seulement ce qui sert à la première action. Chaque groupe de boutons arrive quand le joueur a fait ce qui le rend utile, avec une annonce.' },
      { id: 'but', nom: 'Un seul but', regle: 'Une liste classée par priorité ; le premier but possible est affiché. Jamais « continue » : toujours une action précise ou ce qui manque pour la suite.' },
      { id: 'doigt', nom: 'Doigt qui montre', regle: 'Le doigt joue le geste attendu (taper, glisser, trajet). Tout de suite pour un débutant, après un long moment sans geste ensuite.' },
      { id: 'panier', nom: 'Panier surprise', regle: 'Jauge visible, contenu expliqué, aucun minuteur, rien n\'expire. La surprise porte sur le contenu, jamais sur l\'existence de la récompense.' },
      { id: 'veille', nom: 'Veille des calques', regle: 'Un canevas d\'effets plein écran vide est masqué ; tout appel d\'effet et tout toucher le réveillent avant de dessiner.' }
    ],
    regles: [
      'La première action demandée doit être possible dès la première seconde (dans Fèrm Péi, le premier maïs est mûr tout de suite).',
      'Montrer au plus deux éléments verrouillés à l\'avance : la suite proche donne envie, la liste entière décourage.',
      'Toucher le but doit emmener le joueur à l\'endroit où agir.',
      'Une récompense surprise a toujours une jauge visible et une explication : aucune récompense cachée, aucun minuteur, aucune perte si on s\'arrête.',
      'Un élément d\'aide qu\'on efface pour éviter un chevauchement doit être réexaminé à chaque passe, sinon il ne revient jamais.',
      'Masquer les boutons flottants quand un panneau est ouvert.'
    ],
    pieges: [
      'Ne pas sonder un canevas en continu : la lecture des pixels coûte plus cher que le calque. Une sonde par période de calme.',
      'Un calque qui dessine une ambiance permanente n\'est jamais vide : la veille n\'y gagne rien, elle ne casse rien non plus.',
      'Les paliers cachent des boutons : vérifier qu\'aucune action obligatoire du début ne se trouve derrière un bouton caché.',
      'Le gain de fluidité a été mesuré en rendu logiciel seulement ; il reste à mesurer sur iPhone et iPad.',
      'Les seuils et les gains du panier viennent d\'un seul jeu et n\'ont pas été éprouvés sur une longue partie.'
    ],
    ou: 'jeux/ferme-pei/ (premier usage), documentation/KWFX-SIMPLE.md'
  };

  var API = { version: VERSION, paliers: paliers, but: but, doigt: doigt, panier: panier, veilleCalques: veilleCalques, regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR };
  global.KwFX_SIMPLE = API;
  if (global.KwFX) { try { global.KwFX.simple = API; } catch (e) {} }
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
