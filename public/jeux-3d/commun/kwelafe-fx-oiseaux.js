/*!
 * KwFX Oiseaux v1.0 : oiseaux animés de La Réunion (planches d'images faites dans Blender), prêts à brancher dans n'importe quel jeu 2D.
 * Né du jeu « Kas letchi » (8 décembre 2026). Kwélafé Production · kwelafeproduction.com
 *
 *   KwFX_OISEAUX.charger('tectec')                         // précharge les planches mâle et femelle (images + planches.json)
 *   KwFX_OISEAUX.dessiner(g, 'tectec', {sexe, anim, t, x, y, taille, sens})   // dessine l'image courante ; false si pas prêt (le jeu garde son repli)
 *   KwFX_OISEAUX.animations('tectec')                      // noms et fréquences (images/s) des animations
 *   KwFX_OISEAUX.savoir                                    // gestes, vol, marche et sources (aussi dans KwFX.iakwfx.savoirs)
 * Les planches regardent à DROITE ; sens = -1 retourne l'oiseau. Les cellules font 256 px, une ligne par animation.
 */
(function (global) {
  'use strict';
  var BASE = '/jeux/reunion/tectec/', etat = {};
  // images par seconde à l'écran (un battement d'aile lisible : Fly 10 images à 24 i/s)
  var FPS = { Fly: 24, Hover: 20, Idle_Perch: 6, Sing_Perch: 12, Hop: 14, Takeoff: 20, Land: 20, Walk: 16, Look: 8, Peck: 12, Flick: 16, Sing_Flight: 14, Hop_Small: 12 };
  function charger(id) {
    if (etat[id]) return etat[id];
    var e = etat[id] = { json: null, img: {}, pret: false };
    if (typeof Image === 'undefined' || typeof fetch === 'undefined') return e;
    fetch(BASE + 'planches.json').then(function (r) { return r.json(); }).then(function (j) { e.json = j; }).catch(function () {});
    ['male', 'femelle'].forEach(function (s) { var im = new Image(); im.onload = function () { e.pret = true; }; im.src = BASE + s + '.webp'; e.img[s] = im; });
    return e;
  }
  function dessiner(g, id, o) {
    var e = charger(id), s = o.sexe === 'femelle' ? 'femelle' : 'male', im = e.img[s];
    if (!e.json || !im || !im.complete || !im.naturalWidth) return false;
    var p = e.json[s], a = p.anims[o.anim || 'Idle_Perch']; if (!a) return false;
    var fps = FPS[o.anim] || 12, i = Math.floor((o.t || 0) * fps) % a.frames; if (i < 0) i += a.frames;
    var c = p.cell, taille = o.taille || 48, dx = -taille / 2, dy = -taille * 0.62;
    g.save(); g.translate(o.x, o.y); g.scale(o.sens < 0 ? -1 : 1, 1);
    g.drawImage(im, i * c, a.row * c, c, c, dx, dy, taille, taille); g.restore(); return true;
  }
  function animations(id) { var e = etat[id]; return e && e.json ? { anims: Object.keys(e.json.male.anims), fps: FPS } : null; }
  var savoir = {
    sujet: 'oiseaux', version: '1.0', date: '2026-12-08', moduleNom: 'kwelafe-fx-oiseaux.js',
    resume: 'Tec-tec (tarier de La Réunion), mâle et femelle : modèle Blender gréé (67 os), 13 animations, planches 2D et GLB pour la 3D.',
    types: [{ nom: 'tec-tec mâle' }, { nom: 'tec-tec femelle' }],
    sources: ['oiseaux.net', 'oiseaux-birds.com', 'Wikipédia : Réunion stonechat', 'étude sur le décollage des passereaux (bioRxiv)', 'Journal of Experimental Biology : décollage des colibris'],
    regles: [
      'Décollage des passereaux : les pattes donnent 80 à 94 % de la vitesse, les ailes prennent le relais au battement descendant ; au battement montant l\'aile est repliée.',
      'Le tec-tec chasse depuis un perchoir, fait de courtes sorties, plane sur place et chante la queue relevée, les ailes tremblantes ; il bat des ailes et de la queue (flick).',
      'Au sol : petits sauts et courses, la marche vraie est rare ; garder Hop et Hop_Small plus que Walk.',
      'Mâle : tête et dos noirs, poitrine orangée, bavette blanche ; femelle : brun clair, gorge claire, poitrine chamois.',
      'Fabrication : corps par sections (superellipses), plumes en rubans, os par plume, IK sur les pattes ; script outils/blender/tectec/tectec_tout_en_un.py.'
    ],
    pieges: [
      'Un os qui part le long de l\'axe local faux : orienter root et hips selon +Y.',
      'Les actions Blender du mâle et de la femelle se mélangent si elles portent le même nom : suffixer _M et _F.',
      'Le GLB pèse 1,3 Mo à cause de l\'échantillonnage image par image ; ré-échantillonner avant de l\'utiliser dans un jeu 3D.'
    ]
  };
  var API = { version: '1.0', charger: charger, dessiner: dessiner, animations: animations, savoir: savoir };
  global.KwFX_OISEAUX = API;
  if (global.KwFX_SAVOIRS && typeof global.KwFX_SAVOIRS.ajouter === 'function') global.KwFX_SAVOIRS.ajouter(savoir, API);
})(typeof window !== 'undefined' ? window : globalThis);
