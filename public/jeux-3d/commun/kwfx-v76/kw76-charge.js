/* Chargeur KwFX V7.6 pour les jeux Kwélafé (une seule boucle de rendu, sauvegardes intactes).
   Utilisation, après kwelafe-fx.js et kwfx-unified.js :
     KwFX76.charger(['session','unreal','terrain']).then(function (r) { ... r.charges, r.manquants ... });
   Groupes : noyau (kwfx-v73.browser.js), rendu (moteur natif + GPU + session), scene (graphe, entités, caméra, ressources, pipeline GPU),
   art (direction artistique, superviseur, matériaux, textures procédurales), procedural, terrain, 2d, 3d, hybride, unreal.
   La promesse ne rejette jamais : un fichier qui ne charge pas est listé dans « manquants » et le jeu continue comme avant.
   Ne jamais ajouter de seconde boucle requestAnimationFrame : appeler session.tick(deltaMs) depuis la boucle du jeu. */
(function (root) {
  'use strict';
  var BASE = '/jeux-3d/commun/', V = BASE + 'kwfx-v76/', N = V + 'native/', K = V + 'KwFX/', QS = '?v=76';
  var GROUPES = {
    noyau: [BASE + 'kwfx-v75/kwfx-v73.browser.js'],
    rendu: ['noyau', N + 'engine.js', N + 'gpu-world.js', N + 'world-environment.js', N + 'gpu-unified.js', N + 'gpu-production.js', N + 'integration.js', N + 'session.js'],
    session: ['rendu'],
    scene: [N + 'scene-graph.js', N + 'entity.js', N + 'camera.js', N + 'resource.js', N + 'render-pipeline.js', N + 'scene-gpu.js'],
    art: [N + 'art-direction.js', N + 'art-supervisor.js', N + 'material-director.js', N + 'material-library.js', N + 'procedural-texture.js'],
    procedural: [K + 'procedural/kw-spatial.js', K + 'procedural/kw-procedural.js'],
    terrain: ['procedural', K + 'universal/kw-universal.js', K + 'terrain/kw-terrain.js'],
    '2d': [K + 'render2d/kw-2d.js'],
    '3d': [K + 'render3d/kw-3d.js'],
    hybride: ['2d', '3d', K + 'hybrid/kw-hybrid.js'],
    unreal: [K + 'unreal/kw-unreal.js']
  };
  var faits = {}, R = { version: '7.6.0-fusion.1', groupes: Object.keys(GROUPES), charges: [], manquants: [] };
  function script(src) {
    if (faits[src]) return faits[src];
    return faits[src] = new Promise(function (ok) {
      var s = document.createElement('script'); s.src = src + QS; s.async = false;
      s.onload = function () { R.charges.push(src); ok(true); };
      s.onerror = function () { R.manquants.push(src); ok(false); };
      document.head.appendChild(s);
    });
  }
  function charge(nom) {
    var l = GROUPES[nom] || [nom], p = Promise.resolve();
    l.forEach(function (x) { p = p.then(function () { return GROUPES[x] ? charge(x) : script(x); }); });
    return p;
  }
  R.charger = function (noms) {
    var p = Promise.resolve();
    (noms || ['session']).forEach(function (n) { p = p.then(function () { return charge(n); }); });
    return p.then(function () { return { charges: R.charges.slice(), manquants: R.manquants.slice() }; });
  };
  root.KwFX76 = R;
})(globalThis);
