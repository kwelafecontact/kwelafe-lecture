/*!
 * KwFX Textures v1.1 « Matières de La Réunion » : fabriquer, répéter sans que ça se voie, compacter et contrôler les textures.
 * Kwélafé Production · kwelafeproduction.com
 *
 * Tout est écrit pour KwFX (aucune dépendance, aucune image copiée). Idées publiques et libres :
 * bruit de gradient périodique (Perlin 1985, pris sur un tore donc sans couture), bruit cellulaire (Worley 1996),
 * déformation de domaine, hex-tiling anti-répétition (Heitz et Neyret 2018, Mikkelsen 2022 : trois lectures décalées
 * sur une grille triangulaire, mélange qui garde le contraste), atlas avec marge, estimation de mémoire GPU.
 *
 *   const T = KwFX_TEXTURES;
 *   T.lister()                                              // noms des matières : basalte, sable-noir, herbe, canne…
 *   T.biomes()                                              // { volcan: [...], littoral: [...], foret: [...], champs: [...] }
 *   const m = T.generer('basalte', { taille: 256, graine: 7 })   // { w, h, data (RGBA), moyenne:[r,g,b] } : sans couture, reproductible
 *   T.controle(m)                                           // { couture, ok } : 1 = invisible, plus de 2 = couture visible
 *   const s = T.surfaceHex(m, 768, 768, { densite: .6 })    // grande surface sans répétition visible (sur le processeur)
 *   T.repetition(s, 256)                                    // 1 = recopie exacte, proche de 0 = aucune répétition
 *   const a = T.atlas({ biome: 'volcan', taille: 128 })     // { w, h, data, cases: { nom: { u0, v0, u1, v1 } } } avec marge
 *   T.memoire({ largeur: 2048, hauteur: 2048 })             // octets en mémoire graphique, brut puis compressé
 *   T.planCompression([{ nom, role: 'couleur'|'normale'|'masque', largeur, hauteur }])   // codec conseillé et gain
 *   const sol = T.sol(THREE, { nom: 'herbe', echelle: 90, hex: true, renderer })         // { materiau, texture, controle } ; T.reglages(nom) donne rotation et densité conseillées
 *
 * v1.1 (12 déc. 2026) : 67 matières, info(nom), normales(img), rugosité et métal par matière, motifs en rangs décalés (briques) et tissage.
 *
 * Non Stable. Le calcul est vérifié par node (tests/kwfx-textures.test.cjs) et le rendu par le labo
 * jeux/kwfx-textures-labo/ en rendu logiciel : aucune preuve de gain sur iPhone ou iPad tant que le labo
 * n'a pas été ouvert sur l'appareil. La compression KTX2 est conseillée et chiffrée ici, mais le fichier .ktx2
 * lui-même se fabrique hors du navigateur (outil KTX-Software ou gltf-transform) : non fait par ce module.
 */
(function (global) {
  'use strict';
  var VERSION = '1.1', TWO_PI = Math.PI * 2;

  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }

  /* ───────────── 1. Bruits périodiques (donc textures sans couture) ───────────── */
  function hash(i, j, g) {
    var h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul((g | 0) + 1, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function modulo(a, n) { return ((a % n) + n) % n; }
  function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }

  // bruit de gradient 2D sur un tore de côté `per` : x et y en unités de réseau, résultat dans -1..1
  function perlin(x, y, per, g) {
    var i0 = Math.floor(x), j0 = Math.floor(y), fx = x - i0, fy = y - j0;
    var ia = modulo(i0, per), ib = modulo(i0 + 1, per), ja = modulo(j0, per), jb = modulo(j0 + 1, per);
    var a1 = hash(ia, ja, g) * TWO_PI, b1 = hash(ib, ja, g) * TWO_PI, c1 = hash(ia, jb, g) * TWO_PI, d1 = hash(ib, jb, g) * TWO_PI;
    var n00 = Math.cos(a1) * fx + Math.sin(a1) * fy;
    var n10 = Math.cos(b1) * (fx - 1) + Math.sin(b1) * fy;
    var n01 = Math.cos(c1) * fx + Math.sin(c1) * (fy - 1);
    var n11 = Math.cos(d1) * (fx - 1) + Math.sin(d1) * (fy - 1);
    var u = fade(fx), v = fade(fy);
    return borne(mix(mix(n00, n10, u), mix(n01, n11, u), v) * 1.45, -1, 1);
  }
  // somme d'octaves : u, v dans 0..1 (le motif se raccorde sur lui-même), base = cellules de la première octave
  function fbm(u, v, base, oct, gain, g) {
    var s = 0, amp = 1, tot = 0, per;
    for (var k = 0; k < oct; k++) {
      per = base * (1 << k);
      s += amp * perlin(u * per, v * per, per, g + k * 17);
      tot += amp; amp *= gain;
    }
    return s / tot;
  }
  // bruit cellulaire sur un tore de n x n cellules : distance au point le plus proche (f1) et au deuxième (f2)
  function worley(u, v, n, g) {
    var x = u * n, y = v * n, ci = Math.floor(x), cj = Math.floor(y), f1 = 9, f2 = 9;
    for (var dj = -1; dj <= 1; dj++) for (var di = -1; di <= 1; di++) {
      var i = ci + di, j = cj + dj, wi = modulo(i, n), wj = modulo(j, n);
      var px = i + hash(wi, wj, g), py = j + hash(wi, wj, g + 99);
      var d = Math.sqrt((px - x) * (px - x) + (py - y) * (py - y));
      if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
    }
    return { f1: f1, f2: f2 };
  }

  /* ───────────── 2. Les matières de La Réunion ───────────── */
  // pal : dégradé du plus sombre au plus clair ; fbm : relief doux ; cell : fissures ou pavés ; lignes : fibres (a, b entiers) ;
  // warp : déformation du motif ; grain : poussière fine. Les couleurs sont des repères, pas des copies de photos.
  var MATIERES = {
    'basalte': { biome: 'volcan', pal: [[0, [24, 23, 25]], [.45, [58, 54, 53]], [1, [118, 108, 100]]], fbm: { f: 4, o: 5, g: .55, p: .85 }, cell: { n: 7, mode: 'bord', p: .38 }, warp: .05, grain: .05 },
    'lave-refroidie': { biome: 'volcan', pal: [[0, [14, 12, 14]], [.5, [48, 40, 40]], [.8, [150, 60, 28]], [1, [255, 168, 56]]], fbm: { f: 3, o: 5, g: .6, p: .6 }, cell: { n: 6, mode: 'bord', p: .55, inv: true }, warp: .08, grain: .04 },
    'cendres': { biome: 'volcan', pal: [[0, [58, 52, 50]], [.6, [112, 102, 94]], [1, [168, 156, 144]]], fbm: { f: 6, o: 5, g: .6, p: .9 }, warp: .03, grain: .12 },
    'sable-noir': { biome: 'littoral', pal: [[0, [22, 22, 24]], [.5, [44, 43, 46]], [1, [86, 84, 84]]], fbm: { f: 5, o: 4, g: .5, p: .6 }, lignes: { a: 3, b: 11, p: .08 }, warp: .04, grain: .16 },
    'sable-clair': { biome: 'littoral', pal: [[0, [196, 172, 126]], [.55, [226, 206, 160]], [1, [248, 236, 202]]], fbm: { f: 5, o: 4, g: .5, p: .5 }, lignes: { a: 4, b: 9, p: .1 }, warp: .05, grain: .14 },
    'galet': { biome: 'littoral', pal: [[0, [58, 52, 48]], [.4, [112, 104, 96]], [.8, [158, 148, 136]], [1, [186, 176, 162]]], fbm: { f: 5, o: 4, g: .5, p: .5 }, cell: { n: 8, mode: 'pave', p: .6 }, warp: .06, grain: .06 },
    'terre-rouge': { biome: 'champs', pal: [[0, [88, 38, 26]], [.5, [140, 62, 40]], [1, [190, 100, 66]]], fbm: { f: 4, o: 6, g: .58, p: .9 }, warp: .05, grain: .1 },
    'herbe': { biome: 'champs', pal: [[0, [38, 92, 40]], [.5, [72, 140, 56]], [1, [136, 188, 88]]], fbm: { f: 4, o: 5, g: .55, p: .55 }, lignes: { a: 5, b: 31, p: .2 }, warp: .1, grain: .12, hexRot: 0 },
    'canne': { biome: 'champs', pal: [[0, [60, 96, 36]], [.5, [116, 150, 56]], [1, [190, 200, 96]]], fbm: { f: 3, o: 4, g: .5, p: .4 }, lignes: { a: 2, b: 28, p: .45 }, warp: .08, grain: .06, hexRot: 0 },
    'ecorce': { biome: 'foret', pal: [[0, [30, 22, 18]], [.5, [72, 54, 42]], [1, [124, 98, 76]]], fbm: { f: 3, o: 5, g: .6, p: .6 }, lignes: { a: 1, b: 22, p: .5 }, warp: .1, grain: .06, hexRot: 0 },
    'mousse': { biome: 'foret', pal: [[0, [24, 62, 30]], [.5, [56, 112, 44]], [1, [120, 170, 70]]], fbm: { f: 6, o: 5, g: .6, p: .9 }, warp: .05, grain: .12 },
    'feuilles': { biome: 'foret', pal: [[0, [22, 58, 28]], [.45, [48, 100, 40]], [.8, [96, 150, 56]], [1, [150, 188, 84]]], fbm: { f: 4, o: 4, g: .5, p: .5 }, cell: { n: 9, mode: 'pave', p: .55 }, warp: .08, grain: .05 },
    'bois-de-kaz': { biome: 'champs', pal: [[0, [96, 70, 48]], [.5, [150, 114, 80]], [1, [196, 160, 118]]], fbm: { f: 3, o: 4, g: .5, p: .5 }, lignes: { a: 0, b: 14, p: .5 }, warp: .12, grain: .04, hexRot: 0 },
    /* ───── Volcan (Piton de la Fournaise) ───── */
    'lave-cordee': { biome: 'volcan', preuve: 'source', quoi: 'Lave lisse (pāhoehoe) : sa peau refroidie plisse en cordes, boules et draperies, d\'un gris brillant.', pal: [[0, [18, 20, 26]], [.45, [52, 58, 70]], [.8, [116, 126, 142]], [1, [196, 204, 218]]], fbm: { f: 3, o: 4, g: .5, p: .5 }, lignes: { a: 1, b: 9, p: .6 }, warp: .18, grain: .02, hexRot: 0, rug: .3 },
    'gratons': { biome: 'volcan', preuve: 'source', quoi: 'Lave en gratons (\'a\'ā) : surface en grumeaux rugueux et tranchants.', pal: [[0, [16, 13, 13]], [.5, [60, 48, 44]], [1, [138, 108, 90]]], fbm: { f: 8, o: 6, g: .62, p: 1 }, cell: { n: 12, mode: 'pave', p: .45 }, warp: .06, grain: .1, rug: 1 },
    'scories': { biome: 'volcan', preuve: 'source', quoi: 'Scories : lave pleine de bulles, rouge-brun, qui bouche les cheminées de cônes comme le Formica Léo.', pal: [[0, [34, 18, 16]], [.5, [104, 48, 34]], [1, [184, 94, 58]]], fbm: { f: 5, o: 5, g: .58, p: .8 }, cell: { n: 10, mode: 'pave', p: .6, inv: true }, warp: .07, grain: .08, rug: 1 },
    'pouzzolane': { biome: 'volcan', preuve: 'repère', quoi: 'Petits graviers de lave rouge et noire (lapilli), ceux des pistes et des chemins du volcan.', pal: [[0, [28, 18, 18]], [.45, [96, 42, 32]], [.8, [152, 72, 48]], [1, [198, 112, 72]]], fbm: { f: 6, o: 4, g: .5, p: .5 }, cell: { n: 16, mode: 'pave', p: .7 }, grain: .1, rug: 1 },
    'pierre-polie': { biome: 'volcan', preuve: 'repère', quoi: 'Basalte poli à l\'eau : pilon, mortier, pierre de moulin.', pal: [[0, [20, 20, 22]], [.5, [64, 64, 70]], [1, [150, 150, 158]]], fbm: { f: 3, o: 4, g: .55, p: .9 }, warp: .03, grain: .03, rug: .25 },
    /* ───── Littoral ───── */
    'sable-etang-sale': { biome: 'littoral', preuve: 'source', quoi: 'Sable noir de l\'Étang-Salé : basalte, poussière de corail et éclats d\'olivine qui scintillent.', pal: [[0, [20, 20, 22]], [.5, [42, 41, 44]], [1, [84, 82, 82]]], fbm: { f: 5, o: 4, g: .5, p: .6 }, lignes: { a: 3, b: 11, p: .08 }, warp: .04, grain: .1, eclat: { seuil: .96, c: [150, 156, 70], p: .22 } },
    'sable-vert': { biome: 'littoral', preuve: 'source', quoi: 'Sable vert du Tremblet : de l\'océanite, riche en olivine, né du volcan.', pal: [[0, [34, 40, 26]], [.5, [84, 98, 52]], [1, [152, 164, 90]]], fbm: { f: 5, o: 4, g: .5, p: .6 }, warp: .04, grain: .2 },
    'sable-blanc': { biome: 'littoral', preuve: 'source', quoi: 'Sable blanc corallien de l\'Hermitage et de Grande Anse, avec de petits débris de corail.', pal: [[0, [214, 204, 182]], [.55, [240, 232, 214]], [1, [252, 248, 238]]], fbm: { f: 5, o: 4, g: .5, p: .5 }, lignes: { a: 4, b: 9, p: .08 }, warp: .05, grain: .12, eclat: { seuil: .96, c: [236, 176, 164], p: .55 } },
    'sable-mouille': { biome: 'littoral', preuve: 'repère', quoi: 'Sable mouillé par la vague, plus sombre, avec de petites rides.', pal: [[0, [70, 60, 46]], [.5, [110, 94, 70]], [1, [150, 132, 100]]], fbm: { f: 5, o: 4, g: .5, p: .5 }, lignes: { a: 2, b: 7, p: .16 }, warp: .06, grain: .1, rug: .3 },
    'rocher-marin': { biome: 'littoral', preuve: 'repère', quoi: 'Basalte mouillé de la côte, couvert d\'algues vertes.', pal: [[0, [22, 30, 28]], [.45, [54, 72, 56]], [.8, [92, 120, 76]], [1, [140, 160, 110]]], fbm: { f: 5, o: 5, g: .58, p: .9 }, cell: { n: 8, mode: 'bord', p: .35 }, warp: .07, grain: .06, rug: .35 },
    'sel': { biome: 'littoral', preuve: 'repère', quoi: 'Gros cristaux de sel blanc, comme sur les salines de Saint-Leu.', pal: [[0, [196, 200, 204]], [.5, [228, 230, 232]], [1, [252, 252, 252]]], cell: { n: 18, mode: 'pave', p: .5 }, fbm: { f: 5, o: 3, g: .5, p: .3 }, grain: .15, rug: .55 },
    /* ───── Lagon ───── */
    'eau-turquoise': { biome: 'lagon', preuve: 'source', quoi: 'Eau claire et peu profonde du lagon, turquoise, avec des reflets de lumière sur le sable.', pal: [[0, [18, 120, 140]], [.5, [56, 190, 200]], [1, [170, 240, 236]]], fbm: { f: 3, o: 3, g: .5, p: .5 }, cell: { n: 5, mode: 'bord', p: .5, inv: true }, warp: .1, grain: .02, rug: .1 },
    'eau-profonde': { biome: 'lagon', preuve: 'repère', quoi: 'Eau du large, bleu marine.', pal: [[0, [6, 24, 60]], [.5, [14, 56, 110]], [1, [40, 110, 170]]], fbm: { f: 3, o: 4, g: .5, p: .5 }, cell: { n: 6, mode: 'bord', p: .3, inv: true }, warp: .1, grain: .02, rug: .1 },
    'eau-riviere': { biome: 'lagon', preuve: 'repère', quoi: 'Eau claire d\'une rivière ou d\'un bassin, avec les cailloux du fond.', pal: [[0, [40, 56, 44]], [.5, [76, 112, 84]], [1, [146, 176, 140]]], fbm: { f: 4, o: 4, g: .5, p: .5 }, cell: { n: 7, mode: 'bord', p: .35, inv: true }, warp: .1, grain: .03, rug: .15 },
    'eau-de-crue': { biome: 'lagon', preuve: 'repère', quoi: 'Eau brune et boueuse d\'une rivière ou d\'une ravine en crue après la pluie.', pal: [[0, [84, 52, 34]], [.5, [130, 84, 54]], [1, [176, 124, 84]]], fbm: { f: 4, o: 5, g: .55, p: .8 }, lignes: { a: 1, b: 5, p: .15 }, warp: .1, grain: .03, rug: .2 },
    'herbier': { biome: 'lagon', preuve: 'repère', quoi: 'Herbier et algues du fond du lagon qui ondulent dans le courant.', pal: [[0, [22, 44, 28]], [.5, [56, 86, 44]], [1, [120, 140, 70]]], fbm: { f: 4, o: 4, g: .5, p: .6 }, lignes: { a: 1, b: 16, p: .4 }, warp: .15, grain: .06, hexRot: 0 },
    'corail-vivant': { biome: 'lagon', preuve: 'repère', quoi: 'Corail vivant des patates du récif : rose, orange et jaune.', pal: [[0, [120, 40, 54]], [.45, [218, 110, 84]], [.8, [244, 176, 120]], [1, [252, 226, 176]]], fbm: { f: 5, o: 4, g: .5, p: .6 }, cell: { n: 9, mode: 'bord', p: .6 }, warp: .1, grain: .04 },
    'corail-mort': { biome: 'lagon', preuve: 'repère', quoi: 'Squelette blanc de corail, ramassé par les vagues sur la plage.', pal: [[0, [150, 140, 126]], [.5, [214, 204, 188]], [1, [246, 240, 228]]], fbm: { f: 5, o: 4, g: .5, p: .6 }, cell: { n: 9, mode: 'bord', p: .5 }, warp: .08, grain: .08, rug: 1 },
    /* ───── Forêt ───── */
    'ecorce-filao': { biome: 'foret', preuve: 'repère', quoi: 'Écorce grise et fendillée du filao, l\'arbre des plages et des routes du littoral.', pal: [[0, [40, 34, 30]], [.5, [92, 80, 70]], [1, [150, 136, 120]]], fbm: { f: 3, o: 5, g: .6, p: .6 }, lignes: { a: 2, b: 18, p: .55 }, cell: { n: 5, mode: 'bord', p: .3 }, warp: .1, grain: .05, hexRot: 0 },
    'litiere': { biome: 'foret', preuve: 'repère', quoi: 'Sol de forêt couvert de feuilles mortes.', pal: [[0, [38, 26, 16]], [.5, [92, 64, 36]], [1, [158, 118, 64]]], fbm: { f: 5, o: 4, g: .5, p: .6 }, cell: { n: 10, mode: 'pave', p: .5 }, warp: .08, grain: .1 },
    'fougere': { biome: 'foret', preuve: 'repère', quoi: 'Frondes de fougères, très présentes dans la forêt humide.', pal: [[0, [20, 54, 24]], [.5, [52, 110, 44]], [1, [112, 168, 64]]], fbm: { f: 4, o: 4, g: .5, p: .5 }, lignes: { a: 6, b: 6, p: .4 }, cell: { n: 8, mode: 'pave', p: .3 }, warp: .1, grain: .06 },
    'bambou': { biome: 'foret', preuve: 'repère', quoi: 'Tiges de bambou, vert et jaune, avec leurs nœuds.', pal: [[0, [60, 84, 30]], [.5, [130, 150, 56]], [1, [200, 204, 110]]], fbm: { f: 2, o: 3, g: .5, p: .4 }, lignes: { a: 12, b: 0, p: .5 }, warp: .05, grain: .05, hexRot: 0 },
    'vacoa': { biome: 'foret', preuve: 'repère', quoi: 'Longues feuilles rubanées du vacoa, striées et dentées sur les bords.', pal: [[0, [34, 60, 28]], [.5, [78, 112, 48]], [1, [142, 170, 78]]], fbm: { f: 3, o: 4, g: .5, p: .5 }, lignes: { a: 5, b: 5, p: .5 }, warp: .1, grain: .06, hexRot: 0 },
    /* ───── Champs ───── */
    'terre-craquelee': { biome: 'champs', preuve: 'repère', quoi: 'Terre rouge séchée par le soleil, craquelée.', pal: [[0, [100, 52, 34]], [.5, [156, 92, 60]], [1, [206, 140, 96]]], fbm: { f: 4, o: 5, g: .55, p: .7 }, cell: { n: 6, mode: 'bord', p: .7 }, warp: .06, grain: .08 },
    'terre-labouree': { biome: 'champs', preuve: 'repère', quoi: 'Terre rouge labourée, en sillons réguliers.', pal: [[0, [78, 34, 22]], [.5, [138, 64, 40]], [1, [196, 108, 70]]], fbm: { f: 4, o: 5, g: .58, p: .8 }, lignes: { a: 0, b: 8, p: .7 }, warp: .05, grain: .1, hexRot: 0 },
    'canne-coupee': { biome: 'champs', preuve: 'repère', quoi: 'Cannes coupées et paille de canne couchées sur le champ.', pal: [[0, [120, 92, 40]], [.5, [178, 148, 72]], [1, [226, 206, 128]]], fbm: { f: 3, o: 4, g: .5, p: .5 }, lignes: { a: 3, b: 12, p: .5 }, warp: .14, grain: .08, hexRot: 0 },
    'chaume-vetiver': { biome: 'champs', preuve: 'repère', quoi: 'Paille sèche de vétiver, pour couvrir les toits de paille.', pal: [[0, [96, 82, 40]], [.5, [156, 136, 70]], [1, [206, 190, 116]]], fbm: { f: 3, o: 4, g: .5, p: .4 }, lignes: { a: 2, b: 24, p: .55 }, warp: .1, grain: .08, hexRot: 0 },
    'feuille-geranium': { biome: 'champs', preuve: 'repère', quoi: 'Feuilles veloutées de géranium rosat, la plante des hauteurs de l\'île.', pal: [[0, [40, 72, 44]], [.5, [92, 128, 76]], [1, [164, 186, 132]]], fbm: { f: 7, o: 5, g: .55, p: .7 }, cell: { n: 10, mode: 'pave', p: .25 }, warp: .05, grain: .16 },
    /* ───── Hauts et cirques ───── */
    'roche-stratifiee': { biome: 'hauts', preuve: 'source', quoi: 'Parois des remparts : couches horizontales de coulées successives empilées.', pal: [[0, [54, 46, 40]], [.5, [104, 92, 80]], [1, [160, 146, 128]]], fbm: { f: 3, o: 5, g: .55, p: .7 }, lignes: { a: 0, b: 10, p: .5 }, cell: { n: 4, mode: 'bord', p: .25 }, warp: .06, grain: .05, hexRot: 0 },
    'brande': { biome: 'hauts', preuve: 'repère', quoi: 'Végétation basse et serrée des hauteurs : brandes (bruyères) vert olive.', pal: [[0, [44, 52, 28]], [.5, [92, 102, 52]], [1, [158, 160, 88]]], fbm: { f: 6, o: 6, g: .6, p: .9 }, cell: { n: 12, mode: 'pave', p: .35 }, warp: .05, grain: .14 },
    'givre': { biome: 'hauts', preuve: 'repère', quoi: 'Gel blanc sur l\'herbe des Hautes Plaines, les matins d\'hiver.', pal: [[0, [120, 140, 130]], [.5, [190, 210, 206]], [1, [246, 252, 252]]], fbm: { f: 6, o: 5, g: .55, p: .7 }, lignes: { a: 3, b: 28, p: .2 }, warp: .06, grain: .1, eclat: { seuil: .9, c: [255, 255, 255], p: .9 } },
    'herbe-seche': { biome: 'hauts', preuve: 'repère', quoi: 'Herbe sèche et jaune des pentes d\'altitude.', pal: [[0, [110, 96, 52]], [.5, [170, 150, 84]], [1, [222, 206, 134]]], fbm: { f: 4, o: 4, g: .5, p: .5 }, lignes: { a: 4, b: 30, p: .5 }, warp: .12, grain: .1, hexRot: 0 },
    /* ───── Kaz créole ───── */
    'tole-rouge': { biome: 'kaz', preuve: 'repère', hex: false, quoi: 'Tôle ondulée peinte en rouge, celle de bien des toits de kaz.', pal: [[0, [120, 28, 24]], [.5, [170, 44, 36]], [1, [214, 84, 66]]], fbm: { f: 3, o: 3, g: .5, p: .25 }, lignes: { a: 14, b: 0, p: .5 }, warp: .006, grain: .03, hexRot: 0, rug: .45, met: .3 },
    'tole-rouillee': { biome: 'kaz', preuve: 'repère', hex: false, quoi: 'Vieille tôle ondulée rouillée par l\'air salé et la pluie.', pal: [[0, [60, 34, 24]], [.4, [128, 70, 38]], [.8, [176, 104, 52]], [1, [196, 126, 70]]], fbm: { f: 5, o: 6, g: .6, p: 1 }, lignes: { a: 14, b: 0, p: .4 }, cell: { n: 8, mode: 'pave', p: .3 }, warp: .006, grain: .1, hexRot: 0, rug: .9, met: .2 },
    'tole-verte': { biome: 'kaz', preuve: 'repère', hex: false, quoi: 'Tôle ondulée peinte en vert.', pal: [[0, [22, 70, 52]], [.5, [40, 112, 82]], [1, [96, 168, 130]]], fbm: { f: 3, o: 3, g: .5, p: .25 }, lignes: { a: 14, b: 0, p: .5 }, warp: .006, grain: .03, hexRot: 0, rug: .45, met: .3 },
    'bardeau': { biome: 'kaz', preuve: 'repère', hex: false, quoi: 'Bardeaux de bois en rangs décalés, pour les toits et les façades des cases des Hauts.', pal: [[0, [84, 56, 36]], [.5, [134, 96, 64]], [1, [184, 146, 104]]], fbm: { f: 4, o: 4, g: .5, p: .5 }, lignes: { a: 2, b: 40, p: .15 }, briques: { r: 8, c: 4, off: .5, joint: .012, tint: .5 }, warp: .004, grain: .06, hexRot: 0 },
    'bois-peint-blanc': { biome: 'kaz', preuve: 'repère', hex: false, quoi: 'Planches de bois peintes en blanc, la peinture un peu écaillée.', pal: [[0, [196, 190, 176]], [.5, [226, 222, 210]], [1, [248, 246, 238]]], fbm: { f: 5, o: 5, g: .55, p: .6 }, lignes: { a: 1, b: 30, p: .1 }, briques: { r: 8, c: 1, off: 0, joint: .006, tint: .1 }, warp: .004, grain: .05, hexRot: 0 },
    'bois-peint-vert': { biome: 'kaz', preuve: 'repère', hex: false, quoi: 'Planches et volets peints en vert.', pal: [[0, [34, 78, 56]], [.5, [62, 120, 88]], [1, [116, 168, 130]]], fbm: { f: 5, o: 5, g: .55, p: .6 }, lignes: { a: 1, b: 30, p: .1 }, briques: { r: 8, c: 1, off: 0, joint: .006, tint: .1 }, warp: .004, grain: .05, hexRot: 0 },
    'enduit-chaux': { biome: 'kaz', preuve: 'repère', quoi: 'Mur enduit à la chaux, blanc cassé, légèrement irrégulier.', pal: [[0, [188, 182, 168]], [.5, [222, 218, 206]], [1, [246, 244, 238]]], fbm: { f: 4, o: 5, g: .55, p: .8 }, cell: { n: 6, mode: 'bord', p: .15 }, warp: .05, grain: .08 },
    'mur-basalte': { biome: 'kaz', preuve: 'repère', quoi: 'Mur de pierres de basalte maçonnées, comme les murets et les vieux soubassements.', pal: [[0, [40, 38, 38]], [.5, [78, 74, 72]], [1, [128, 122, 116]]], fbm: { f: 4, o: 4, g: .5, p: .5 }, cell: { n: 6, mode: 'pave', p: .75 }, warp: .08, grain: .06, rug: 1 },
    'bois-vieilli': { biome: 'kaz', preuve: 'repère', quoi: 'Bois gris argenté, usé par le soleil et la pluie.', pal: [[0, [70, 66, 60]], [.5, [130, 124, 112]], [1, [190, 184, 170]]], fbm: { f: 3, o: 5, g: .55, p: .8 }, lignes: { a: 1, b: 22, p: .55 }, warp: .1, grain: .06, hexRot: 0 },
    /* ───── Table, cuisine et artisanat ───── */
    'riz': { biome: 'table', preuve: 'repère', quoi: 'Grains de riz, la base du carri et du rougail.', pal: [[0, [196, 188, 170]], [.5, [232, 226, 210]], [1, [252, 250, 242]]], cell: { n: 18, mode: 'pave', p: .75 }, fbm: { f: 4, o: 3, g: .5, p: .3 }, grain: .05 },
    'lentilles': { biome: 'table', preuve: 'repère', quoi: 'Lentilles vertes, celles du cari lentilles de Cilaos.', pal: [[0, [70, 56, 34]], [.5, [130, 106, 62]], [1, [188, 160, 100]]], cell: { n: 14, mode: 'pave', p: .8 }, fbm: { f: 4, o: 3, g: .5, p: .3 }, grain: .06 },
    'curcuma': { biome: 'table', preuve: 'repère', quoi: 'Poudre de curcuma (safran péi), jaune orangé.', pal: [[0, [160, 88, 8]], [.5, [222, 148, 24]], [1, [250, 200, 62]]], fbm: { f: 6, o: 5, g: .55, p: .8 }, warp: .04, grain: .2 },
    'sucre-roux': { biome: 'table', preuve: 'repère', quoi: 'Sucre roux de canne, en gros grains brillants.', pal: [[0, [110, 66, 30]], [.5, [170, 112, 56]], [1, [222, 172, 104]]], cell: { n: 20, mode: 'pave', p: .5 }, fbm: { f: 5, o: 3, g: .5, p: .3 }, grain: .2 },
    'toile-goni': { biome: 'table', preuve: 'repère', hex: false, quoi: 'Toile de jute à gros fil, celle des goni, les sacs de sucre et de lentilles.', pal: [[0, [110, 88, 56]], [.5, [170, 142, 94]], [1, [220, 198, 150]]], fbm: { f: 3, o: 3, g: .5, p: .3 }, tisse: { n: 16, fib: 3, p: .6 }, grain: .06, hexRot: 0 },
    'vacoa-tresse': { biome: 'table', preuve: 'source', hex: false, quoi: 'Tresse de feuilles de vacoa : sacs, paniers et chapeaux de la vannerie réunionnaise.', pal: [[0, [96, 72, 38]], [.5, [162, 130, 72]], [1, [214, 186, 118]]], fbm: { f: 3, o: 3, g: .5, p: .3 }, tisse: { n: 8, fib: 4, p: .8 }, grain: .05, hexRot: 0 },
    'peau-letchi': { biome: 'table', preuve: 'repère', quoi: 'Peau rouge et bosselée du letchi.', pal: [[0, [96, 14, 18]], [.5, [170, 28, 34]], [1, [222, 70, 60]]], cell: { n: 14, mode: 'pave', p: .8 }, fbm: { f: 4, o: 3, g: .5, p: .3 }, warp: .03, grain: .05, rug: .6 },
    'peau-ananas': { biome: 'table', preuve: 'source', quoi: 'Peau dorée de l\'ananas Victoria, petit fruit cylindrique, en losanges.', pal: [[0, [120, 84, 28]], [.5, [196, 150, 52]], [1, [236, 200, 96]]], cell: { n: 8, mode: 'pave', p: .7 }, lignes: { a: 3, b: 3, p: .2 }, fbm: { f: 4, o: 3, g: .5, p: .3 }, grain: .05, rug: .6 },
    'miel': { biome: 'table', preuve: 'repère', quoi: 'Miel ambré qui coule, brillant.', pal: [[0, [150, 76, 8]], [.5, [220, 140, 24]], [1, [252, 206, 92]]], fbm: { f: 2, o: 3, g: .5, p: .6 }, cell: { n: 3, mode: 'bord', p: .2, inv: true }, warp: .1, grain: .02, rug: .12 },
    'ecailles': { biome: 'table', preuve: 'repère', quoi: 'Écailles argentées de poisson, qu\'on enlève avant de cuisiner.', pal: [[0, [70, 86, 100]], [.5, [150, 168, 180]], [1, [226, 236, 240]]], cell: { n: 9, mode: 'pave', p: .7 }, fbm: { f: 4, o: 3, g: .5, p: .3 }, warp: .03, grain: .04, rug: .3 },
    /* ───── Ville ───── */
    'bitume': { biome: 'ville', preuve: 'repère', quoi: 'Route goudronnée, gravillons gris sombre.', pal: [[0, [26, 26, 28]], [.5, [52, 52, 56]], [1, [96, 96, 100]]], cell: { n: 22, mode: 'pave', p: .35 }, fbm: { f: 6, o: 4, g: .5, p: .5 }, grain: .25, rug: 1 },
    'beton': { biome: 'ville', preuve: 'repère', quoi: 'Béton gris des routes, des ponts et des murs.', pal: [[0, [130, 128, 122]], [.5, [176, 174, 166]], [1, [214, 212, 204]]], fbm: { f: 4, o: 5, g: .55, p: .7 }, grain: .12, rug: .95 },
    'pave-basalte': { biome: 'ville', preuve: 'repère', hex: false, quoi: 'Pavés de basalte en rangs décalés, comme dans les vieilles rues.', pal: [[0, [40, 40, 44]], [.5, [78, 78, 84]], [1, [124, 122, 126]]], fbm: { f: 6, o: 4, g: .5, p: .5 }, briques: { r: 8, c: 8, off: .5, joint: .008, tint: .3, clair: true }, warp: .004, grain: .04, hexRot: 0, rug: .9 }

  };
  function lister() { return Object.keys(MATIERES); }
  // Réglage conseillé de l'hex-tiling : la rotation brouille les fibres, donc 0 pour herbe, canne, écorce, bois ; 1 pour les matières sans direction.
  function reglages(nom) { var d = MATIERES[nom]; if (!d) throw new Error('KwFX_TEXTURES : matière inconnue « ' + nom + ' »'); return { rotation: d.hexRot == null ? 1 : d.hexRot, densite: .6, hex: d.hex !== false, rugosite: d.rug == null ? .92 : .12 + .83 * d.rug, metal: d.met || 0 }; }
  // Fiche d'une matière : biome, texte clair, niveau de preuve ('source' : appuyé sur une source écrite ; 'repère' : couleur et motif de repère, à valider).
  function info(nom) { var d = MATIERES[nom]; if (!d) throw new Error('KwFX_TEXTURES : matière inconnue « ' + nom + ' »'); return { nom: nom, biome: d.biome, quoi: d.quoi || '', preuve: d.preuve || 'repère' }; }
  // Carte de normales sans couture, tirée de la clarté de la matière (pour donner du relief : tôle, bardeaux, lave). Même taille que l'image.
  function normales(img, force) {
    var w = img.w, h = img.h, g = gris(img), out = new Uint8ClampedArray(w * h * 4), k = (force == null ? 2 : force) / 255, x, y;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      var dx = (g[y * w + (x + 1) % w] - g[y * w + (x + w - 1) % w]) * k, dy = (g[((y + 1) % h) * w + x] - g[((y + h - 1) % h) * w + x]) * k, n = Math.sqrt(dx * dx + dy * dy + 1), o = (y * w + x) * 4;
      out[o] = Math.round((-dx / n * .5 + .5) * 255); out[o + 1] = Math.round((-dy / n * .5 + .5) * 255); out[o + 2] = Math.round((1 / n * .5 + .5) * 255); out[o + 3] = 255;
    }
    return { w: w, h: h, data: out };
  }
  function biomes() { var r = {}; lister().forEach(function (n) { (r[MATIERES[n].biome] = r[MATIERES[n].biome] || []).push(n); }); return r; }

  function paletteLUT(stops) {
    var lut = new Uint8ClampedArray(256 * 3), i, k, t, a, b;
    for (i = 0; i < 256; i++) {
      t = i / 255; k = 0;
      while (k < stops.length - 2 && t > stops[k + 1][0]) k++;
      a = stops[k]; b = stops[k + 1];
      var s = borne((t - a[0]) / (b[0] - a[0]), 0, 1);
      for (var c = 0; c < 3; c++) lut[i * 3 + c] = mix(a[1][c], b[1][c], s);
    }
    return lut;
  }

  // Fabrique une tuile RGBA sans couture. Même nom + même graine + même taille = mêmes pixels.
  function generer(nom, opt) {
    var d = MATIERES[nom]; if (!d) throw new Error('KwFX_TEXTURES : matière inconnue « ' + nom + ' »');
    opt = opt || {}; var w = opt.taille || 256, h = w, g = (opt.graine == null ? 1 : opt.graine) | 0;
    var data = new Uint8ClampedArray(w * h * 4), lut = paletteLUT(d.pal), x, y, sr = 0, sg = 0, sb = 0;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      var u = (x + .5) / w, v = (y + .5) / h, uu = u, vv = v;
      if (d.warp) { uu = u + d.warp * fbm(u, v, 2, 3, .5, g + 300); vv = v + d.warp * fbm(u, v, 2, 3, .5, g + 400); }
      var t = .5 + .5 * d.fbm.p * fbm(uu - Math.floor(uu), vv - Math.floor(vv), d.fbm.f, d.fbm.o, d.fbm.g, g);
      if (d.cell) {
        var c = worley(uu - Math.floor(uu), vv - Math.floor(vv), d.cell.n, g + 50), e;
        e = d.cell.mode === 'bord' ? borne((c.f2 - c.f1) * 2.2, 0, 1) : borne(1 - c.f1 * 1.15, 0, 1);
        if (d.cell.inv) e = 1 - e;
        t = mix(t, e, d.cell.p);
      }
      if (d.lignes) t += d.lignes.p * .5 * Math.sin(TWO_PI * (d.lignes.a * uu + d.lignes.b * vv) + 2 * fbm(u, v, 3, 2, .5, g + 700));
      if (d.briques) {   /* rangs décalés : tôle, bardeaux, planches, pavés. r pair et c entier : le motif se répète sans couture. */
        var br = d.briques, vr = v * br.r + .5, ri = Math.floor(vr), cu = u * br.c + .5 + (br.off || 0) * (ri & 1), ci = Math.floor(cu), fu = cu - ci, fv = vr - ri, jt = (br.joint || .01) * 10;
        t += (hash(modulo(ci, br.c), modulo(ri, br.r), g + 900) - .5) * (br.tint || 0) * .5;
        if (Math.min(fu, 1 - fu) < jt * .6 || Math.min(fv, 1 - fv) < jt) t = br.clair ? .82 : t * .35;
      }
      if (d.tisse) {   /* tissage : n pair, brins qui passent dessus puis dessous */
        var tn = d.tisse.n, tu = u * tn + .5, tv = v * tn + .5, ti = Math.floor(tu), tj = Math.floor(tv), tfu = tu - ti, tfv = tv - tj, haut = (ti + tj) & 1;
        var brin = haut ? Math.sin(Math.PI * tfv) : Math.sin(Math.PI * tfu), fib = .5 + .5 * Math.sin(TWO_PI * d.tisse.fib * (haut ? tfu : tfv));
        t = mix(t, .15 + .6 * brin * (.7 + .3 * fib), d.tisse.p);
      }
      if (d.grain) t += d.grain * (hash(x, y, g + 1000) - .5);
      var k = Math.round(borne(t, 0, 1) * 255) * 3, o = (y * w + x) * 4;
      var cr = lut[k], cg = lut[k + 1], cb = lut[k + 2];
      if (d.eclat && hash(x, y, g + 2000) > d.eclat.seuil) { cr = mix(cr, d.eclat.c[0], d.eclat.p); cg = mix(cg, d.eclat.c[1], d.eclat.p); cb = mix(cb, d.eclat.c[2], d.eclat.p); }
      data[o] = cr; data[o + 1] = cg; data[o + 2] = cb; data[o + 3] = 255;
      sr += cr; sg += cg; sb += cb;
    }
    var n = w * h;
    return { nom: nom, biome: d.biome, w: w, h: h, data: data, moyenne: [sr / n / 255, sg / n / 255, sb / n / 255] };
  }

  /* ───────────── 3. Mesures : couture et répétition ───────────── */
  function gris(img) {
    var n = img.w * img.h, g = new Float32Array(n), d = img.data;
    for (var i = 0; i < n; i++) g[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2];
    return g;
  }
  // Compare le saut entre le bord droit et le bord gauche au saut ordinaire entre deux colonnes voisines.
  // Raccord parfait : proche de 1. Couture visible : bien plus que 2.
  function controle(img) {
    var g = gris(img), w = img.w, h = img.h, x, y, bord = 0, inter = 0, bordV = 0, interV = 0;
    for (y = 0; y < h; y++) { bord += Math.abs(g[y * w] - g[y * w + w - 1]); for (x = 0; x < w - 1; x++) inter += Math.abs(g[y * w + x] - g[y * w + x + 1]); }
    for (x = 0; x < w; x++) { bordV += Math.abs(g[x] - g[(h - 1) * w + x]); for (y = 0; y < h - 1; y++) interV += Math.abs(g[y * w + x] - g[(y + 1) * w + x]); }
    var rh = (bord / h) / Math.max(1e-6, inter / (h * (w - 1))), rv = (bordV / w) / Math.max(1e-6, interV / (w * (h - 1)));
    var couture = Math.max(rh, rv);
    return { couture: couture, ok: couture < 2, conseil: couture < 2 ? 'raccord invisible' : 'couture visible : régénérer ou fondre les bords' };
  }
  // Corrélation (de -1 à 1) entre l'image et elle-même décalée de `decalage` pixels, au meilleur des deux sens.
  // Une tuile simplement répétée donne 1 au décalage de sa taille ; une surface variée donne bien moins.
  function repetition(img, decalage) {
    var g = gris(img), w = img.w, h = img.h, best = -1;
    function corr(dx, dy) {
      var n = 0, sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0, x, y, a, b;
      for (y = 0; y < h - dy; y++) for (x = 0; x < w - dx; x++) {
        a = g[y * w + x]; b = g[(y + dy) * w + x + dx];
        sa += a; sb += b; saa += a * a; sbb += b * b; sab += a * b; n++;
      }
      var cov = sab / n - (sa / n) * (sb / n), va = saa / n - (sa / n) * (sa / n), vb = sbb / n - (sb / n) * (sb / n);
      return cov / Math.sqrt(Math.max(1e-9, va * vb));
    }
    best = Math.max(corr(decalage, 0), corr(0, decalage));
    return best;
  }
  function mosaique(img, nx, ny) {
    nx = nx || 3; ny = ny || nx; var W = img.w * nx, H = img.h * ny, out = new Uint8ClampedArray(W * H * 4), x, y;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      var s = ((y % img.h) * img.w + (x % img.w)) * 4, o = (y * W + x) * 4;
      out[o] = img.data[s]; out[o + 1] = img.data[s + 1]; out[o + 2] = img.data[s + 2]; out[o + 3] = 255;
    }
    return { w: W, h: H, data: out };
  }

  /* ───────────── 4. Hex-tiling (version processeur, même algorithme que le shader) ───────────── */
  function lecture(img, u, v, rgb) { // bilinéaire, avec bouclage
    var x = u * img.w - .5, y = v * img.h - .5, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    var xa = modulo(x0, img.w), xb = modulo(x0 + 1, img.w), ya = modulo(y0, img.h), yb = modulo(y0 + 1, img.h), d = img.data, c;
    var i00 = (ya * img.w + xa) * 4, i10 = (ya * img.w + xb) * 4, i01 = (yb * img.w + xa) * 4, i11 = (yb * img.w + xb) * 4;
    for (c = 0; c < 3; c++) rgb[c] = mix(mix(d[i00 + c], d[i10 + c], fx), mix(d[i01 + c], d[i11 + c], fx), fy) / 255;
  }
  function triangle(u, v, densite) {
    var sx = u * densite * 3.4641016, sy = v * densite * 3.4641016;
    var kx = sx - .57735027 * sy, ky = 1.15470054 * sy, bx = Math.floor(kx), by = Math.floor(ky), fx = kx - bx, fy = ky - by, z = 1 - fx - fy;
    if (z > 0) return { w: [z, fy, fx], v: [[bx, by], [bx, by + 1], [bx + 1, by]] };
    return { w: [-z, 1 - fy, 1 - fx], v: [[bx + 1, by + 1], [bx + 1, by], [bx, by + 1]] };
  }
  // Une couleur de la surface sans répétition : trois lectures décalées (et tournées) mélangées en gardant le contraste.
  function hexCouleur(img, u, v, opt, out) {
    var T = triangle(u, v, opt.densite), m = img.moyenne, s2 = 0, i, c, tmp = [0, 0, 0], acc = [0, 0, 0];
    for (i = 0; i < 3; i++) {
      var h1 = hash(T.v[i][0], T.v[i][1], opt.graine), h2 = hash(T.v[i][0], T.v[i][1], opt.graine + 77), a = h2 * TWO_PI * opt.rotation, ca = Math.cos(a), sa = Math.sin(a);
      lecture(img, ca * u - sa * v + h1, sa * u + ca * v + h2, tmp);
      for (c = 0; c < 3; c++) acc[c] += T.w[i] * (tmp[c] - m[c]);
      s2 += T.w[i] * T.w[i];
    }
    var n = Math.sqrt(Math.max(1e-6, s2));
    for (c = 0; c < 3; c++) out[c] = borne(m[c] + acc[c] / n, 0, 1);
  }
  // Grande image W x H : la tuile y mesure `tuilePx` pixels (par défaut sa propre taille).
  function surfaceHex(img, W, H, opt) {
    opt = opt || {}; var o = { densite: opt.densite == null ? .6 : opt.densite, rotation: opt.rotation == null ? 0 : opt.rotation, graine: (opt.graine == null ? 3 : opt.graine) | 0 };
    var tpx = opt.tuilePx || img.w, out = new Uint8ClampedArray(W * H * 4), rgb = [0, 0, 0], x, y;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      hexCouleur(img, (x + .5) / tpx, (y + .5) / tpx, o, rgb);
      var i = (y * W + x) * 4; out[i] = rgb[0] * 255; out[i + 1] = rgb[1] * 255; out[i + 2] = rgb[2] * 255; out[i + 3] = 255;
    }
    return { w: W, h: H, data: out };
  }

  /* ───────────── 5. Atlas par biome ───────────── */
  // Chaque case est entourée d'une marge qui prolonge la tuile (elle se raccorde, donc la marge est exacte) :
  // les mipmaps et le filtrage ne mélangent jamais deux matières voisines.
  function atlas(opt) {
    opt = opt || {}; var noms = opt.noms || (opt.biome ? biomes()[opt.biome] : lister());
    if (!noms || !noms.length) throw new Error('KwFX_TEXTURES.atlas : biome ou liste vide');
    var t = opt.taille || 128, marge = opt.marge == null ? 4 : opt.marge, cote = t + 2 * marge, cols = opt.colonnes || Math.ceil(Math.sqrt(noms.length)), rows = Math.ceil(noms.length / cols);
    var W = cols * cote, H = rows * cote, data = new Uint8ClampedArray(W * H * 4), cases = {};
    noms.forEach(function (nom, n) {
      var m = generer(nom, { taille: t, graine: opt.graine }), cx = (n % cols) * cote, cy = Math.floor(n / cols) * cote, x, y;
      for (y = 0; y < cote; y++) for (x = 0; x < cote; x++) {
        var s = (modulo(y - marge, t) * t + modulo(x - marge, t)) * 4, o = ((cy + y) * W + cx + x) * 4;
        data[o] = m.data[s]; data[o + 1] = m.data[s + 1]; data[o + 2] = m.data[s + 2]; data[o + 3] = 255;
      }
      cases[nom] = { x: cx + marge, y: cy + marge, w: t, h: t, u0: (cx + marge) / W, v0: (cy + marge) / H, u1: (cx + marge + t) / W, v1: (cy + marge + t) / H };
    });
    return { w: W, h: H, data: data, cases: cases, marge: marge };
  }
  // Coordonnée dans l'atlas pour une coordonnée locale u, v (qui peut dépasser 1 : la tuile se répète à l'intérieur de sa case).
  function uvAtlas(cas, u, v) { return [cas.u0 + (u - Math.floor(u)) * (cas.u1 - cas.u0), cas.v0 + (v - Math.floor(v)) * (cas.v1 - cas.v0)]; }

  /* ───────────── 6. Mémoire et compression ───────────── */
  // Une texture en mémoire graphique : brut = 4 octets par pixel + 1/3 pour les mipmaps ; compressé (Basis vers ETC2 ou ASTC) : environ 1 octet par pixel.
  function memoire(opt) {
    var px = opt.largeur * opt.hauteur, brut = Math.round(px * 4 * 4 / 3), comp = Math.round(px * 1 * 4 / 3);
    return { brut: brut, compresse: comp, gain: brut / comp, brutMo: brut / 1048576, compresseMo: comp / 1048576 };
  }
  function planCompression(liste) {
    var tb = 0, tc = 0, lignes = liste.map(function (t) {
      var m = memoire({ largeur: t.largeur, hauteur: t.hauteur }), role = t.role || 'couleur', utile = t.largeur * t.hauteur >= 1024 * 1024;
      tb += m.brut; tc += utile ? m.compresse : m.brut;
      return { nom: t.nom, role: role, codec: role === 'normale' ? 'UASTC' : 'ETC1S', compresser: utile, brutMo: m.brutMo, apresMo: (utile ? m.compresse : m.brut) / 1048576,
        note: utile ? 'à compresser en KTX2' : 'petite : la compression apporte peu, garder en image simple' };
    });
    return { lignes: lignes, totalBrutMo: tb / 1048576, totalApresMo: tc / 1048576 };
  }

  /* ───────────── 7. Branchement three.js ───────────── */
  function versTexture(THREE, img, opt) {
    opt = opt || {};
    var tex = new THREE.DataTexture(new Uint8Array(img.data.buffer, img.data.byteOffset, img.data.length), img.w, img.h, THREE.RGBAFormat);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
    tex.anisotropy = opt.anisotropie || 4; tex.flipY = false;
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace; else if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true; return tex;
  }
  function versCanvas(img) {
    var c = document.createElement('canvas'); c.width = img.w; c.height = img.h;
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(img.data), img.w, img.h), 0, 0); return c;
  }

  var GLSL_PARS = [
    'uniform float kwEchelle; uniform float kwDensite; uniform float kwRotation; uniform float kwGraine; uniform vec3 kwMoyenne;',
    'vec2 kwHash2(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }',
    'vec4 kwTap(vec2 uv, vec2 dx, vec2 dy, vec2 id){',
    '  vec2 h = kwHash2(id + kwGraine); float a = h.y * 6.2831853 * kwRotation; float c = cos(a), s = sin(a); mat2 R = mat2(c, s, -s, c);',
    '  vec2 q = R * uv + h;',
    '  #ifdef KW_GRAD',
    '  return textureGrad(map, q, R * dx, R * dy);',
    '  #else',
    '  return texture2D(map, q);',
    '  #endif',
    '}',
    'vec4 kwHexTex(vec2 uv){',
    '  vec2 st = uv * kwDensite * 3.4641016; vec2 sk = vec2(st.x - 0.57735027 * st.y, 1.15470054 * st.y);',
    '  vec2 b = floor(sk); vec2 f = fract(sk); float z = 1.0 - f.x - f.y; float w1, w2, w3; vec2 v1, v2, v3;',
    '  if (z > 0.0) { w1 = z; w2 = f.y; w3 = f.x; v1 = b; v2 = b + vec2(0.0, 1.0); v3 = b + vec2(1.0, 0.0); }',
    '  else { w1 = -z; w2 = 1.0 - f.y; w3 = 1.0 - f.x; v1 = b + vec2(1.0, 1.0); v2 = b + vec2(1.0, 0.0); v3 = b + vec2(0.0, 1.0); }',
    '  vec2 dx = dFdx(uv), dy = dFdy(uv);',
    '  vec3 m = kwMoyenne; vec3 c1 = kwTap(uv, dx, dy, v1).rgb - m, c2 = kwTap(uv, dx, dy, v2).rgb - m, c3 = kwTap(uv, dx, dy, v3).rgb - m;',
    '  float n = sqrt(w1 * w1 + w2 * w2 + w3 * w3);',
    '  return vec4(clamp(m + (w1 * c1 + w2 * c2 + w3 * c3) / max(n, 0.0001), 0.0, 1.0), 1.0);',
    '}'
  ].join('\n');

  function enLineaire(c) { return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }

  // Matériau standard dont la couleur de base lit la texture en hex-tiling. L'ombrage, les lumières et le brouillard restent ceux de three.js.
  function materielHex(THREE, texture, img, opt) {
    opt = opt || {};
    var mat = new THREE.MeshStandardMaterial({ map: texture, roughness: opt.rugosite == null ? .92 : opt.rugosite, metalness: 0 });
    var neuf = !!THREE.SRGBColorSpace, moy = img.moyenne.map(function (c) { return neuf ? enLineaire(c) : c; });
    var U = { kwEchelle: { value: opt.echelle || 60 }, kwDensite: { value: opt.densite == null ? .6 : opt.densite }, kwRotation: { value: opt.rotation == null ? 0 : opt.rotation },
      kwGraine: { value: opt.graine == null ? 3 : opt.graine }, kwMoyenne: { value: new THREE.Vector3(moy[0], moy[1], moy[2]) } };
    mat.onBeforeCompile = function (shader, renderer) {
      Object.keys(U).forEach(function (k) { shader.uniforms[k] = U[k]; });
      var C = THREE.ShaderChunk || {}, uvNom = shader.fragmentShader.indexOf('vMapUv') >= 0 || [C.map_pars_fragment, C.map_fragment, C.uv_pars_fragment].join(' ').indexOf('vMapUv') >= 0 ? 'vMapUv' : 'vUv';   /* three r152 et suivants : vMapUv est déclaré dans uv_pars_fragment (corrigé le 21 déc. 2026, le matériau ne compilait pas en r187) */
      var conv = (THREE.ShaderChunk.map_fragment || '').indexOf('mapTexelToLinear') >= 0 ? 'texelColor = mapTexelToLinear( texelColor );' : '';
      var grad = renderer && renderer.capabilities && renderer.capabilities.isWebGL2 ? '#define KW_GRAD\n' : '';
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\n' + grad + GLSL_PARS)
        .replace('#include <map_fragment>', '#ifdef USE_MAP\n vec4 texelColor = kwHexTex(' + uvNom + ' * kwEchelle);\n ' + conv + '\n diffuseColor *= texelColor;\n#endif');
    };
    mat.customProgramCacheKey = function () { return 'kwhex' + (opt.rotation ? 'r' : ''); };
    mat.userData.kwhex = U;
    return mat;
  }
  // Tout en un : une matière, un matériau, le contrôle de raccord. hex:false donne la mosaïque simple (pour comparer).
  function sol(THREE, opt) {
    var img = generer(opt.nom, { taille: opt.taille || 256, graine: opt.graine }), tex = versTexture(THREE, img, { anisotropie: opt.renderer ? opt.renderer.capabilities.getMaxAnisotropy() : 4 }), echelle = opt.echelle || 60, mat;
    var rg = reglages(opt.nom), rugo = opt.rugosite == null ? rg.rugosite : opt.rugosite;
    if (opt.hex === false || (opt.hex == null && !rg.hex)) { tex.repeat.set(echelle, echelle); tex.needsUpdate = true; mat = new THREE.MeshStandardMaterial({ map: tex, roughness: rugo, metalness: rg.metal }); }
    else { mat = materielHex(THREE, tex, img, { echelle: echelle, densite: opt.densite == null ? rg.densite : opt.densite, rotation: opt.rotation == null ? rg.rotation : opt.rotation, graine: opt.graine, rugosite: rugo }); mat.metalness = rg.metal; }
    return { materiau: mat, texture: tex, image: img, controle: controle(img) };
  }

  var SAVOIR = {
    sujet: 'textures : générer, répéter sans répétition, compacter', version: VERSION, date: '2026-12-12', moduleNom: 'kwelafe-fx-textures.js',
    resume: '67 matières de La Réunion en 9 familles (volcan, littoral, lagon, forêt, champs, hauts, kaz, table, ville), chacune avec son texte et son niveau de preuve (source ou repère), fabriquées par bruit périodique (sans couture), tôle, bardeaux, tissage, cartes de normales, hex-tiling pour les grandes surfaces, atlas par biome avec marge, contrôle de raccord et de répétition, estimation de mémoire et plan de compression KTX2.',
    types: [
      { id: 'matiere', nom: 'Matières par code', regle: 'Sol, sable, roche, herbe, canne, écorce : générer une fois au chargement avec generer(), puis réutiliser comme une image. Même graine, mêmes pixels.' },
      { id: 'hex', nom: 'Anti-répétition', regle: 'Sur une grande surface naturelle (sol, sable, herbe, roche), utiliser l\'hex-tiling. Pour des motifs réguliers (planches, briques), mettre la rotation à 0 ou garder la mosaïque simple.' },
      { id: 'controle', nom: 'Contrôle', regle: 'Avant d\'adopter une texture : controle() sous 2 et repetition() au décalage d\'une tuile bien sous 1.' },
      { id: 'atlas', nom: 'Atlas par biome', regle: 'Les petites textures d\'un même biome (volcan, littoral, forêt, champs) dans un atlas avec marge : moins de changements de texture, moins d\'appels de dessin.' },
      { id: 'memoire', nom: 'Mémoire', regle: 'Une texture 2048 brute pèse environ 22 Mo en mémoire graphique, compressée environ 5 Mo. Au-delà de 1024 pixels, prévoir KTX2 ; en dessous, le gain est faible.' }
    ],
    regles: ['Mesurer sur l\'appareil réel avec le labo des textures : un rendu logiciel ne prouve rien pour iPhone ou iPad.', 'Hex-tiling : textures de type bruit seulement ; jamais sur du texte, des logos ou des motifs géométriques.', 'La compression KTX2 se fait hors navigateur ; le module la chiffre et la conseille, il ne fabrique pas le fichier.'],
    pieges: ['Une texture générée à chaque image coûte cher : la fabriquer une fois.', 'Dans un atlas, une texture qui se répète doit passer par uvAtlas() : le bouclage natif mélangerait les cases.', 'Un hex-tiling avec une densité trop forte rend la surface floue : rester entre 0,4 et 1.']
  };
  var API = {
    version: VERSION, lister: lister, biomes: biomes, reglages: reglages, info: info, normales: normales, generer: generer, controle: controle, repetition: repetition, mosaique: mosaique, surfaceHex: surfaceHex, atlas: atlas, uvAtlas: uvAtlas,
    memoire: memoire, planCompression: planCompression, versTexture: versTexture, versCanvas: versCanvas, materielHex: materielHex, sol: sol,
    bruit: { perlin: perlin, fbm: fbm, worley: worley }, savoir: SAVOIR, shaders: { pars: GLSL_PARS }
  };
  global.KwFX_TEXTURES = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) {} }
})(typeof window !== 'undefined' ? window : globalThis);
