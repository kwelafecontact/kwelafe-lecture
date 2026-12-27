/*!
 * KwFX Netteté 1.0 : la finesse de l'image selon l'appareil. © Kwélafé Production (2026)
 *
 * Pourquoi : Safari n'annonce que 2 ou 4 cœurs sur iPad et iPhone, même récents. Un labo qui choisissait sa qualité d'après
 * navigator.hardwareConcurrency y tombait donc au plus bas (image floue, reflets coupés). Vu le 27 décembre 2026 dans le labo Fontaine.
 *
 *   KwFX_NETTETE.pomme()              vrai sur iPad, iPhone, iPod
 *   KwFX_NETTETE.coeurs()             à lire à la place de navigator.hardwareConcurrency : 8 sur ces appareils, sinon le nombre annoncé (4 s'il manque)
 *   KwFX_NETTETE.finesse(voulue)      points d'image par point d'écran. Sur ces appareils, au moins ce que permet un budget de 2,6 millions de points (2 au plus)
 *   KwFX_NETTETE.veiller(renderer, { taille, depart })   mesure la vraie cadence et baisse la finesse d'un cran si l'image ralentit ; rend le cran si baisser ne gagne rien
 *
 * On part de la belle image, et seule la cadence mesurée la fait baisser. « ?nettete=0 » coupe la veille. « taille » est appelée après chaque
 * changement ; sans elle, la page reçoit un évènement « resize ». Aucune mesure sur un vrai iPhone ou iPad à ce jour : le budget est un repère.
 */
(function (global) {
  'use strict';
  if (global.KwFX_NETTETE) return;
  var VERSION = '1.0', BUDGET = 2.6e6, CRANS = [1, 0.85, 0.72, 0.6];
  function pomme(n) { n = n || global.navigator || {}; return /iPad|iPhone|iPod/.test(n.userAgent || '') || (n.platform === 'MacIntel' && n.maxTouchPoints > 1); }
  function coeurs(n) { n = n || global.navigator || {}; return pomme(n) ? 8 : n.hardwareConcurrency || 4; }
  function finesse(voulue, e) {
    e = e || {}; var r = e.ratio || global.devicePixelRatio || 1, v = +voulue || 1, l = e.largeur || global.innerWidth || 0, h = e.hauteur || global.innerHeight || 0;
    if (e.pomme == null ? pomme() : e.pomme) { if (l && h) v = Math.max(v, Math.min(2, Math.sqrt(BUDGET / (l * h)))); }
    return Math.min(r, v);
  }
  /* calcul pur : on lui donne la durée de chaque image, il rend le cran voulu */
  function juge(o) {
    o = o || {}; var J = { cran: 0, fini: false, n: 0, s: 0, avant: 0, moyenne: 0 }, chauffe = o.chauffe || 40, mesure = o.mesure || 90, lent = o.lent || 24;
    J.image = function (ms) {
      if (J.fini || !(ms > 0) || ms > 250) return J.cran;                              /* une pause ou un chargement n'est pas une image lente */
      if (++J.n <= chauffe) return J.cran; J.s += ms; if (J.n < chauffe + mesure) return J.cran;
      var m = J.moyenne = J.s / mesure; J.n = 0; J.s = 0;
      if (J.avant && m > J.avant * 0.92) { J.cran = Math.max(0, J.cran - 1); J.fini = true; return J.cran; }   /* baisser n'a rien gagné : la lenteur vient d'ailleurs, on rend la finesse */
      if (m < lent) { J.avant = 0; return J.cran; }
      if (J.cran < CRANS.length - 1) { J.avant = m; J.cran++; } else J.fini = true;
      return J.cran;
    };
    return J;
  }
  function veiller(renderer, o) {
    o = o || {}; if (!renderer || !renderer.setPixelRatio) return null;
    var base = o.depart || renderer.getPixelRatio(), J = juge(o), der = 0, vivant = true;
    function poser(c) { renderer.setPixelRatio(Math.max(Math.min(1, base), base * CRANS[c])); if (o.taille) o.taille(); else if (global.dispatchEvent && global.Event) global.dispatchEvent(new global.Event('resize')); }
    var V = { juge: J, base: base, finesse: function () { return renderer.getPixelRatio(); }, image: function (ms) { var c = J.cran, d = J.image(ms); if (d !== c) poser(d); return d; }, forcer: function (c) { J.cran = Math.max(0, Math.min(CRANS.length - 1, c | 0)); poser(J.cran); }, liberer: function () { vivant = false; } };
    API.veille = V; var q = ''; try { q = global.location.search || ''; } catch (e) {}
    if (/[?&]nettete=0/.test(q) || /[?&]pause=1/.test(q) || !global.requestAnimationFrame) return V;
    (function tour(t) { if (!vivant || J.fini) return; global.requestAnimationFrame(tour); if (t == null) return; if (global.document && global.document.hidden) { der = 0; return; } if (der) V.image(t - der); der = t; })();
    return V;
  }
  var SAVOIR = {
    sujet: 'netteté selon l\'appareil', version: VERSION, date: '2026-12-27', moduleNom: 'kwelafe-fx-nettete.js',
    resume: 'Ne jamais choisir la qualité d\'après le nombre de cœurs sur iPad et iPhone : Safari n\'en annonce que 2 ou 4. Partir de la belle image, mesurer la vraie cadence et baisser la finesse seulement si l\'image ralentit.',
    regles: ['Lire KwFX_NETTETE.coeurs() au lieu de navigator.hardwareConcurrency.', 'Poser la finesse par KwFX_NETTETE.finesse(voulue), puis surveiller par KwFX_NETTETE.veiller(renderer, { taille }).', 'Si baisser la finesse ne gagne rien, la rendre : la lenteur vient du calcul, pas des points.', 'Après un changement de finesse, refaire les images intermédiaires à la nouvelle taille.'],
    pieges: ['Compter une pause ou un chargement comme une image lente.', 'Deux veilles sur le même moteur de rendu : une seule doit régler la finesse.'],
    sources: ['Défaut constaté par KWélafé sur son iPad dans le labo Fontaine, le 27 décembre 2026']
  };
  var API = { version: VERSION, pomme: pomme, coeurs: coeurs, finesse: finesse, juge: juge, veiller: veiller, CRANS: CRANS, BUDGET: BUDGET, savoir: SAVOIR };
  global.KwFX_NETTETE = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
