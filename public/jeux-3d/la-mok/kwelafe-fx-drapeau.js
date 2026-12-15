/*!
 * KwFX Drapeau v1.1 : Lo Mahavéli, drapeau de La Réunion (usage local non officiel), dans le menu de chaque jeu Kwélafé
 * Kwélafé Production · kwelafeproduction.com
 *
 * Règle du cœur de KwFX (7 décembre 2026) : iakwfx met toujours le drapeau de La Réunion dans le menu de chaque jeu.
 * Ce module n'a aucune dépendance (il marche même dans un jeu sans moteur KwFX). Dessin vectoriel intégré : aucune image à charger.
 * Le drapeau est décoratif (aucun toucher, aucune récompense, aucun lien) : il ne gêne ni les boutons ni les gestes du joueur.
 *
 *   KwFX_DRAPEAU.svg(largeur)      // le drapeau en texte SVG (rapport 3:2)
 *   KwFX_DRAPEAU.placer()          // le pose en tête de chaque menu visible qui n'en a pas encore ; renvoie { poses, menus }
 *   KwFX_DRAPEAU.verifier()        // { ok, menus, avec, sans[] } : tous les menus visibles ont-ils leur drapeau ?
 *   KwFX_DRAPEAU.SELECTEURS        // comment on reconnaît un menu ; un jeu peut ajouter data-kw-menu sur son propre écran de menu
 *
 * Chargé automatiquement : la pose se fait seule à l'ouverture, puis chaque fois qu'un menu apparaît (écran titre, menu, accueil).
 * Désactivable seulement pour un test : ?drapeau=0
 */
(function (global) {
  'use strict';
  if (global.KwFX_DRAPEAU) return;   /* chargé deux fois : une seule pose */
  var VERSION = 1.1, NOM = 'Lo Mahavéli', DESCRIPTION = 'Drapeau de La Réunion Lo Mahavéli : un ciel bleu, le volcan en rouge et des rayons de soleil jaunes.', doc = global.document;
  var COULEURS = { bleu: '#0014b8', jaune: '#ffe100', rouge: '#f80000' };
  /* géométrie relevée sur le drapeau officiel (image 1536 x 1024) : sommet commun au centre, rayons jaunes, triangle rouge en bas */
  var FORMES = [
    ['bleu', '0,0 1536,0 1536,1024 0,1024'],
    ['jaune', '704,0 832,0 767,516'], ['jaune', '96,0 0,0 0,74 767,516'], ['jaune', '1440,0 1536,0 1536,74 767,516'],
    ['jaune', '0,431 0,561 767,516'], ['jaune', '1536,431 1536,561 767,516'],
    ['rouge', '0,990 767,516 1536,990 1536,1024 0,1024']
  ];
  var SELECTEURS = ['[data-kw-menu]', '#title', '#titre', '#e-titre', '#menu', '.card.title', '#intro', '.intro', '#accueil', '#home', '.ecran-titre', '#startScreen', '.kfp-accueil', '#vpan .vp', '#load', '#loading', 'main > header',
    '.k-voile.ouvert .k-carte:has(h1)', '.ecran.accueil', 'section.hero', '#kwp-start', '#fiche.carte'];

  function svg(largeur) {
    var w = largeur || 56, h = Math.round(w * 2 / 3);
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1536 1024" width="' + w + '" height="' + h + '" preserveAspectRatio="xMidYMid slice" role="img" aria-label="' + NOM + '"><title>' + NOM + '</title>';
    FORMES.forEach(function (f) { s += '<polygon fill="' + COULEURS[f[0]] + '" points="' + f[1] + '"/>'; });
    return s + '</svg>';
  }
  /* monter(parent, options) : ajoute le drapeau à la main dans un élément (même usage que la version précédente du module) */
  function monter(parent, options) {
    if (!doc || !parent) return null;
    var o = options || {}, d = creerDrapeau(), t = o.largeur || 56;
    d.style.width = t + 'px'; d.style.height = Math.round(t * 2 / 3) + 'px';
    if (o.position) { d.style.position = o.position; d.style.margin = '0'; d.style.top = '10px'; d.style.right = '10px'; d.style.left = 'auto'; }
    parent.appendChild(d); return d;
  }
  function visible(el) {
    if (!el || !el.getBoundingClientRect || !global.getComputedStyle) return false;
    var st = global.getComputedStyle(el); if (st.display === 'none' || st.visibility === 'hidden' || +st.opacity === 0) return false;
    var r = el.getBoundingClientRect(); return r.width > 40 && r.height > 40;
  }
  function visible2(el) { var r = el.getBoundingClientRect(); return r.width > 20 && r.height > 8 && global.getComputedStyle(el).visibility !== 'hidden'; }
  function menus() {
    if (!doc) return [];
    var vus = [], liste = [];
    SELECTEURS.forEach(function (s) {
      var n; try { n = doc.querySelectorAll(s); } catch (e) { n = []; }
      Array.prototype.forEach.call(n, function (el) {
        if (vus.indexOf(el) >= 0 || el.closest('[data-kw-drapeau]') || !visible(el)) return;
        /* pas de drapeau dans un menu déjà contenu dans un autre menu qui en a un */
        vus.push(el); liste.push(el);
      });
    });
    return liste.filter(function (el) { return !liste.some(function (o) { return o !== el && o.contains(el); }); });
  }
  function aDrapeau(el) { return !!(el.querySelector && el.querySelector('[data-kw-drapeau]')); }
  function creerDrapeau() {
    var d = doc.createElement('div');
    d.setAttribute('data-kw-drapeau', 'reunion'); d.setAttribute('role', 'img'); d.setAttribute('aria-label', NOM + ', drapeau de La Réunion');
    d.style.cssText = 'display:block;flex:none;align-self:center;box-sizing:border-box;width:56px;height:37px;margin:0 auto 10px;border-radius:5px;overflow:hidden;pointer-events:none;user-select:none;-webkit-user-select:none;box-shadow:0 1px 5px rgba(0,0,0,.4),0 0 0 1.5px rgba(255,255,255,.85);position:relative;z-index:1';
    d.innerHTML = svg(56); var s = d.firstChild; s.style.cssText = 'display:block;width:100%;height:100%';
    return d;
  }
  function placer() {
    var poses = 0, tous = menus();
    tous.forEach(function (m) {
      if (aDrapeau(m)) return;
      /* le drapeau se pose juste au-dessus du titre, dans la carte du menu (et non dans l'écran qui entoure la carte) */
      var t = null, cand = m.querySelectorAll('h1, h2, .titre, .title, [class*="titre"]');
      for (var i = 0; i < cand.length && !t; i++) if (visible2(cand[i])) t = cand[i];
      var parent = t && t.parentNode && m.contains(t.parentNode) || t && t.parentNode === m ? t.parentNode : m, avant = t && t.parentNode === parent ? t : parent.firstChild;
      parent.insertBefore(creerDrapeau(), avant); poses++;
    });
    return { poses: poses, menus: tous.length };
  }
  function verifier() {
    var tous = menus(), sans = tous.filter(function (m) { return !aDrapeau(m); }).map(function (m) { return m.id ? '#' + m.id : m.className ? '.' + String(m.className).split(' ').join('.') : m.tagName; });
    /* les menus cachés (ouverts plus tard) comptent aussi : un menu connu sans drapeau n'est pas « sans » s'il est invisible, mais au moins un doit exister */
    return { ok: tous.length > 0 && sans.length === 0, menus: tous.length, avec: tous.length - sans.length, sans: sans };
  }

  var API = { version: VERSION, nom: NOM, description: DESCRIPTION, couleurs: COULEURS, monter: monter, svg: svg, placer: placer, verifier: verifier, menus: menus, SELECTEURS: SELECTEURS, COULEURS: COULEURS, FORMES: FORMES };
  global.KwFX_DRAPEAU = API;
  if (global.KwFX) global.KwFX.drapeau = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

  /* pose automatique : à l'ouverture, puis à chaque changement d'écran */
  if (!doc || /[?&]drapeau=0/.test(global.location && global.location.search || '')) return;
  var minuteur = null;
  function plusTard() { if (minuteur) return; minuteur = global.setTimeout(function () { minuteur = null; try { placer(); } catch (e) { /* le drapeau ne doit jamais casser un jeu */ } }, 120); }
  function demarrer() {
    plusTard();
    if (global.MutationObserver) new global.MutationObserver(plusTard).observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
    global.setInterval(plusTard, 2000);
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})(typeof window !== 'undefined' ? window : this);
