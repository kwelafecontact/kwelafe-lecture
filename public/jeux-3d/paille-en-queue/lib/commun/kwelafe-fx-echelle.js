/*!
 * KwFX Échelle v1.0 : résolution dynamique pour les jeux three.js qui dessinent directement (sans compositeur).
 * Kwélafé Production · kwelafeproduction.com
 *
 * Le jeu dessine moins de pixels quand l'appareil peine, puis remonte seul quand tout va bien. L'image est agrandie par le
 * navigateur (le canvas garde sa taille à l'écran). C'est le premier étage du principe du DLSS : on ne calcule que les pixels utiles.
 * Pour la reconstruction temporelle et la netteté, voir fx.superRes3d (jeux avec compositeur) ; ce module-ci ne touche ni aux
 * couleurs, ni à la mise en tons, ni aux ombres : il ne fait que régler le nombre de pixels. Il peut donc se brancher sur
 * n'importe quelle version de three.js.
 *
 *   const ech = KwFX_ECHELLE.brancher({ renderer });          // une ligne, après la création du renderer
 *   ech.niveau()   // 0..4 (0 = pleine définition)      ech.facteur()   // 1 .. 0.5, part des pixels dessinés (par côté)
 *   ech.fixer(2)   // force un niveau (null : automatique)    ech.etat()    // mesure et réglages
 *   ech.surChangement(function (niveau, avant) {})           ech.arreter()  // rend la main au jeu
 *
 * Le jeu continue d'appeler renderer.setPixelRatio(x) comme avant : le module multiplie x par le facteur du niveau.
 * Adresse : ?ech=0 coupe le module, ?ech=2 fixe le niveau 2, ?ech=auto (défaut) laisse faire.
 *
 * Règles : on descend vite (images lentes pendant 1 s), on remonte lentement (8 s calmes, pas de remontée dans les 15 s qui
 * suivent une baisse), trois baisses en une minute verrouillent le niveau (appareil qui chauffe). Un appareil bridé à 30 images
 * par seconde (mode économie d'énergie) est reconnu à sa régularité : on ne dégrade pas l'image pour rien.
 */
(function (global, usine) {
  'use strict';
  var M = usine(global);
  if (typeof module === 'object' && module.exports) module.exports = M;
  global.KwFX_ECHELLE = global.KwFX_ECHELLE || M;
})(typeof window !== 'undefined' ? window : globalThis, function (global) {
  'use strict';

  var FACTEURS = [1, 0.85, 0.72, 0.6, 0.5];
  var PLANCHER_PIXELS = 0.75; // le tampon ne descend jamais sous 0,75 pixel d'écran par pixel CSS (sinon l'image devient floue)

  function borne(v, a, b) { return Math.min(b, Math.max(a, v)); }

  /* Cœur de décision, sans navigateur : testable avec des temps d'image simulés (en millisecondes). */
  function creerGouverneur(o) {
    o = o || {};
    var G = {
      niveau: o.depart == null ? 0 : borne(o.depart | 0, 0, FACTEURS.length - 1),
      max: FACTEURS.length - 1,
      fixe: null, verrou: false, baisses: [], bridee: false,
      seuilLent: o.seuilLent || 22,   // ms : au-dessus, l'image est trop lente
      seuilCalme: o.seuilCalme || 15, // ms : en dessous, on peut remonter
      fenetre: [], tFenetre: 0, tCalme: 0, tDepuisChangement: 0, tTotal: 0, ignorer: o.ignorer == null ? 2000 : o.ignorer
    };
    G.reinitialiser = function () { G.fenetre.length = 0; G.tFenetre = 0; G.tCalme = 0; G.tDepuisChangement = 0; G.ignorer = 1200; };
    G.fixer = function (n) { G.fixe = n == null ? null : borne(n | 0, 0, G.max); if (G.fixe != null && G.fixe !== G.niveau) { var av = G.niveau; G.niveau = G.fixe; G.reinitialiser(); return { niveau: G.niveau, avant: av }; } return null; };
    function stats(f) {
      var n = f.length, s = 0, i; for (i = 0; i < n; i++) s += f[i];
      var m = s / n, v = 0; for (i = 0; i < n; i++) v += (f[i] - m) * (f[i] - m);
      var tri = f.slice().sort(function (a, b) { return a - b; });
      var pire = tri.slice(Math.floor(n * 0.9)); var sp = 0; for (i = 0; i < pire.length; i++) sp += pire[i];
      return { moy: m, ecart: Math.sqrt(v / n), pire10: pire.length ? sp / pire.length : m, n: n };
    }
    /* dt en ms ; renvoie { niveau, avant } si le niveau change, sinon null */
    G.image = function (dt) {
      if (!(dt > 0) || dt > 250) { G.reinitialiser(); return null; }   // onglet caché, chargement : on ne juge pas
      G.tTotal += dt; G.tDepuisChangement += dt;
      if (G.ignorer > 0) { G.ignorer -= dt; return null; }
      if (G.fixe != null) return null;
      G.fenetre.push(dt); G.tFenetre += dt;
      if (G.tFenetre < 1000) return null;
      var st = stats(G.fenetre); G.fenetre.length = 0; G.tFenetre = 0;
      /* appareil bridé à 30 i/s (économie d'énergie) : images lentes mais très régulières */
      G.bridee = st.moy > 30 && st.moy < 37 && st.ecart < 2.5;
      var av = G.niveau;
      if (!G.bridee && st.moy > G.seuilLent && G.niveau < G.max) {
        G.niveau++; G.tCalme = 0; G.tDepuisChangement = 0;
        G.baisses.push(G.tTotal); G.baisses = G.baisses.filter(function (t) { return G.tTotal - t < 60000; });
        if (G.baisses.length >= 3) G.verrou = true;
      } else if (!G.bridee && st.pire10 > G.seuilLent * 1.6 && G.niveau < G.max) {
        /* saccades répétées malgré une bonne moyenne : une baisse douce */
        G.niveau++; G.tCalme = 0; G.tDepuisChangement = 0;
        G.baisses.push(G.tTotal); G.baisses = G.baisses.filter(function (t) { return G.tTotal - t < 60000; });
        if (G.baisses.length >= 3) G.verrou = true;
      } else if (st.moy < G.seuilCalme && st.pire10 < G.seuilLent && G.niveau > 0 && !G.verrou) {
        G.tCalme += 1000;
        if (G.tCalme >= 8000 && G.tDepuisChangement >= 15000) { G.niveau--; G.tCalme = 0; G.tDepuisChangement = 0; }
      } else { G.tCalme = 0; }
      if (G.niveau !== av) { G.reinitialiser(); return { niveau: G.niveau, avant: av }; }
      return null;
    };
    G.stats = stats;
    return G;
  }

  function lireAdresse() {
    try {
      var p = new URLSearchParams(global.location && global.location.search || '');
      var v = p.get('ech'); if (v == null) return { mode: 'auto' };
      if (v === '0' || v === 'off' || v === 'non') return { mode: 'coupe' };
      if (v === 'auto') return { mode: 'auto' };
      var n = parseInt(v, 10); if (isFinite(n)) return { mode: 'fixe', niveau: borne(n, 0, FACTEURS.length - 1) };
    } catch (e) {}
    return { mode: 'auto' };
  }

  function brancher(o) {
    o = o || {};
    var rd = o.renderer;
    if (!rd || typeof rd.setPixelRatio !== 'function') throw new Error('KwFX_ECHELLE : il faut { renderer } (three.js)');
    if (rd.__kwEchelle) return rd.__kwEchelle;
    var adr = lireAdresse(), coupe = adr.mode === 'coupe';
    var G = creerGouverneur({ depart: o.depart });
    var setOrig = rd.setPixelRatio.bind(rd);
    var base = rd.getPixelRatio ? rd.getPixelRatio() : (global.devicePixelRatio || 1);
    var ecoutes = [], mort = false, raf = 0, tPrec = 0;
    var plancher = o.plancher == null ? PLANCHER_PIXELS : o.plancher;

    function reel() {
      var f = coupe ? 1 : FACTEURS[G.niveau];
      return Math.max(Math.min(base, plancher), base * f);
    }
    function appliquer() { setOrig(reel()); }
    function facteurEffectif() { return base > 0 ? reel() / base : 1; }

    /* le jeu garde la main sur son rapport de pixels « voulu » ; le module applique le facteur par-dessus */
    rd.setPixelRatio = function (x) { base = x > 0 ? x : base; appliquer(); };
    var api = {
      niveau: function () { return coupe ? 0 : G.niveau; },
      facteur: function () { return facteurEffectif(); },
      fixer: function (n) { var r = G.fixer(n); if (r) { appliquer(); signaler(r); } return api; },
      surChangement: function (f) { if (typeof f === 'function') ecoutes.push(f); return api; },
      etat: function () {
        return { actif: !mort && !coupe, niveau: coupe ? 0 : G.niveau, facteur: facteurEffectif(), ratioVoulu: base, ratioReel: reel(), verrou: G.verrou, bridee: G.bridee, auto: G.fixe == null, baisses: G.baisses.length };
      },
      arreter: function () {
        if (mort) return; mort = true; if (raf && global.cancelAnimationFrame) global.cancelAnimationFrame(raf);
        rd.setPixelRatio = function (x) { setOrig(x); }; setOrig(base); try { delete rd.__kwEchelle; } catch (e) { rd.__kwEchelle = null; }
      },
      _gouverneur: G
    };
    function signaler(r) { for (var i = 0; i < ecoutes.length; i++) { try { ecoutes[i](r.niveau, r.avant); } catch (e) {} } }

    if (adr.mode === 'fixe') G.fixer(adr.niveau);
    if (!coupe) appliquer();

    function boucle(t) {
      if (mort) return;
      if (tPrec) {
        var r = G.image(t - tPrec);
        if (r && !coupe) { appliquer(); signaler(r); }
      }
      tPrec = t; raf = global.requestAnimationFrame(boucle);
    }
    if (!coupe && global.requestAnimationFrame) raf = global.requestAnimationFrame(boucle);
    rd.__kwEchelle = api;
    return api;
  }

  return { version: 1.0, facteurs: FACTEURS.slice(), brancher: brancher, creerGouverneur: creerGouverneur };
});
