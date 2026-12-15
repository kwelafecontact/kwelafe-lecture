/* KwFX Pixi : dessin 2D par la carte graphique avec PixiJS (licence MIT, pixijs.com), en option du Cœur.
 * La bibliothèque est dans jeux/commun/vendor/pixi.min.mjs, chargée à la demande. À réserver aux jeux 2D :
 * ne pas l'empiler sur un rendu three.js ni sur KwFX Cinéma (deux passes sur la même image).
 *   const P = await KwFX_PIXI.charger();
 *   const app = await P.creer({ parent: document.body, largeur: 800, hauteur: 600 });   // canevas transparent
 *   const spr = P.cercle(app, 100, 100, 30, 0xff6a1a);  P.lueur(spr, 12);   // lueur douce (flou + addition)
 * Aucun moteur modifié. ?pixi=0 coupe le module (charger() échoue proprement). */
(function (G) {
  'use strict';
  var VERSION = '1.0';
  var promesse = null, PIXI = null;
  function chemin(o) { return (o && o.chemin) || '../commun/vendor/pixi.min.mjs'; }
  function charger(opts) {
    if (/[?&]pixi=0/.test((G.location && G.location.search) || '')) return Promise.reject(new Error('KwFX_PIXI coupé (?pixi=0)'));
    if (promesse) return promesse;
    promesse = import(chemin(opts)).then(function (mod) { PIXI = mod; return API; }).catch(function (e) { promesse = null; throw e; });
    return promesse;
  }
  function creer(o) {
    if (!PIXI) return Promise.reject(new Error('KwFX_PIXI : appeler charger() d\'abord'));
    o = o || {};
    var app = new PIXI.Application();
    return app.init({ width: o.largeur || 800, height: o.hauteur || 600, backgroundAlpha: 0, antialias: true, resolution: Math.min(2, G.devicePixelRatio || 1), autoDensity: true, preference: o.preference || 'webgl' })
      .then(function () { (o.parent || document.body).appendChild(app.canvas); return app; });
  }
  function cercle(app, x, y, r, couleur) {
    var g = new PIXI.Graphics(); g.circle(0, 0, r).fill(couleur); g.position.set(x, y); app.stage.addChild(g); return g;
  }
  /* Lueur : un flou large ajouté en mode « add » derrière l'objet. */
  function lueur(objet, force) {
    var f = new PIXI.BlurFilter({ strength: force || 10, quality: 3 });
    objet.filters = (objet.filters || []).concat([f]);
    objet.blendMode = 'add';
    return f;
  }
  var API = { version: VERSION, licence: 'MIT', charger: charger, creer: creer, cercle: cercle, lueur: lueur, pret: function () { return !!PIXI; }, PIXI: function () { return PIXI; } };
  G.KwFX_PIXI = API;
  try { if (G.KwFX_COEUR && G.KwFX_COEUR.compter) G.KwFX_COEUR.compter('pixi'); } catch (e) {}
})(typeof window !== 'undefined' ? window : globalThis);
