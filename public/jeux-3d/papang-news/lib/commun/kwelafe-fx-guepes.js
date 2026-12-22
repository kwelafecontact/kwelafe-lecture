/*!
 * KwFX Guêpes v1.0 : trois guêpes jaunes de La Réunion (Polistes) en planche d'images, avec battement d'ailes, prêtes pour tout jeu 2D.
 * Né du jeu « Kas letchi » (8 décembre 2026). Kwélafé Production · kwelafeproduction.com
 *
 *   KwFX_GUEPES.charger()                                        // précharge la planche (guepes.webp)
 *   KwFX_GUEPES.dessiner(g, 'jaune'|'rayee'|'orangee', {t, x, y, taille, angle, sens})   // false si pas prêt (le jeu garde son dessin de repli)
 *   KwFX_GUEPES.especes                                          // ['jaune', 'rayee', 'orangee']
 * La guêpe regarde à DROITE, à plat. angle fait tourner (radians), sens = -1 retourne. 12 images par battement, 22 images/s.
 * Modèles 3D d'origine : /jeux-3d/guepes/guepe_*.glb ; fabrication de la planche : outils/guepes-planches/.
 */
(function (global) {
  'use strict';
  var URL = '/jeux/reunion/guepes/guepes.webp', N = 12, C = 256, FPS = 22, ESP = ['jaune', 'rayee', 'orangee'], im = null;
  function charger() {
    if (im || typeof Image === 'undefined') return im;
    im = new Image(); im.src = URL; return im;
  }
  function dessiner(g, espece, o) {
    var m = charger(), r = ESP.indexOf(espece); if (r < 0) r = 0;
    if (!m || !m.complete || !m.naturalWidth) return false;
    var i = Math.floor(((o.t || 0) + r * 0.07) * FPS) % N; if (i < 0) i += N;
    var s = o.taille || 64;
    g.save(); g.translate(o.x, o.y); g.rotate(o.angle || 0); g.scale(o.sens < 0 ? -1 : 1, 1);
    // le centre du corps est un peu sous le centre de la cellule : on décale pour que (x, y) soit le corps
    g.drawImage(m, i * C, r * C, C, C, -s / 2, -s * 0.586, s, s); g.restore(); return true;
  }
  var savoir = {
    sujet: 'guepes', version: '1.0', date: '2026-12-08', moduleNom: 'kwelafe-fx-guepes.js',
    resume: 'Trois guêpes jaunes (jaune, rayée, orangée), modèles 3D de KWélafé, planche 2D de 12 images avec battement d\'ailes.',
    types: [{ nom: 'guêpe jaune' }, { nom: 'guêpe rayée' }, { nom: 'guêpe orangée' }],
    sources: ['modèles GLB fournis par KWélafé (8 déc. 2026)'],
    regles: [
      'Les GLB sont des maquettes sans animation (155 pièces, exportées de three.js) : les ailes sont les pièces transparentes, on les fait battre autour de l\'axe du corps passant par leur point d\'attache.',
      'L\'axe du corps vient d\'une analyse en composantes principales des sommets hors ailes ; on redresse le corps à l\'horizontale, tête à droite, avant de photographier.',
      'Planche : 12 images par guêpe, une ligne par espèce (jaune, rayée, orangée), cellules de 256 px, fond transparent.',
      'Seulement des guêpes de La Réunion : ne jamais mélanger avec d\'autres espèces.'
    ],
    pieges: [
      'Calculer la matrice de l\'aile avec le groupe parent à l\'identité : sinon les ailes se détachent du corps dès la deuxième image.',
      'Les deux côtés se trouvent par la position moyenne des ailes, pas par leur point d\'attache (trop proche de l\'axe).'
    ]
  };
  // bourdonnements faits avec ElevenLabs (text-to-sound v3, 1,5 s) : à jouer avec un volume et une vitesse qui montent avec l'agressivité
  var SONS = ['/jeux/sons/guepes/guepe-1.mp3', '/jeux/sons/guepes/guepe-2.mp3'];
  savoir.regles.push('Son : /jeux/sons/guepes/guepe-1.mp3 et guepe-2.mp3 (ElevenLabs text-to-sound v3, passage rapproché d\'une guêpe) ; jouer une prise au hasard, un peu plus aiguë quand la guêpe est plus agressive.');
  var API = { version: '1.0', charger: charger, dessiner: dessiner, especes: ESP, sons: SONS, savoir: savoir };
  global.KwFX_GUEPES = API;
  if (global.KwFX_SAVOIRS && typeof global.KwFX_SAVOIRS.ajouter === 'function') global.KwFX_SAVOIRS.ajouter(savoir, API);
})(typeof window !== 'undefined' ? window : globalThis);
