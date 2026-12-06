/*!
 * iakwfx v4.0 « Atelier » : iakwfx apprend à produire des objets 3D plus détaillés
 * Kwélafé Production · kwelafeproduction.com
 *
 * Le Gardien juge les boutons et la stabilité, le Maître règle le plaisir de jeu, les Mécaniques ajoutent des mécaniques.
 * L'Atelier s'occupe des OBJETS 3D : il sait mesurer la richesse d'un objet, l'enrichir sans l'alourdir, en fabriquer de nouveaux
 * très détaillés par le code, et il s'entraîne pour trouver les bons réglages. Tout tourne sur l'appareil, sans image à charger.
 *
 *   <script src="kwelafe-fx-iakwfx.js"></script>             (facultatif : l'Atelier marche aussi seul, sous KwFX.atelier)
 *   <script src="kwelafe-fx-iakwfx-atelier-appris.js"></script>   (facultatif : les réglages trouvés à l'entraînement)
 *   <script src="kwelafe-fx-iakwfx-atelier.js"></script>
 *
 *   const at = fx.iakwfx({ jeu }).atelier({ THREE, renderer });         // ou KwFX.atelier.creer({ THREE })
 *   at.inspecter(objet, { role: 'principal' })     // note sur 100, budget, hygiène, détail à trois échelles, relief, matière, silhouette, plan
 *   const r = at.enrichir(objet, { niveau: 'auto' })   // occlusion cuite, variation de matière, usure, micro-relief, normales, subdivision, dans le budget
 *   r.avant.score, r.apres.score, r.fait ; r.defaire()                 // tout est réversible
 *   const letchi = at.fabriquer('letchi', { graine: 3, qualite: 2 })   // 'letchi', 'caillou', 'jarre' ; déjà enrichi ; at.recettes() les liste
 *   at.lod(objet) · at.regrouper(objet) · at.instancier(objet) · at.subdiviser(objet) · at.occlusion(objet) · at.microRelief(objet)
 *   at.auditerScene(scene)                          // tous les objets de la scène, les plus lourds et les plus pauvres d'abord
 *   at.reference('letchi-rouge')                    // fiche de référence du sujet (images, licences, détails, couleurs mesurées) : kwelafe-fx-iakwfx-references.js
 *   at.porte(objet)                                 // « prêt à entrer dans le jeu » : note d'au moins 75, sans point bloquant
 *   await at.entrainer()                            // cherche les meilleurs réglages de chaque recette sous le budget (gardés sur l'appareil)
 *   KwFX.atelier.apprendre({ id, titre, source, principe, gain, conseil })   // lui enseigner une technique de plus
 *
 * Règles : aucun objet n'est modifié sans pouvoir être remis comme avant (defaire) ; rien ne dépasse le budget de l'appareil ;
 * le moteur WebGPU et ses matériaux à nœuds (TSL) ne prennent pas les modifications de shader : l'Atelier le dit au lieu de faire semblant.
 */
(function (global) {
  'use strict';
  var KwFX = global.KwFX = global.KwFX || {};
  if (KwFX.atelier) return;
  var IA = KwFX.iakwfx || null;
  var VERSION = '4.0';
  var U = (IA && IA.outils) || {};

  /* ===================================================================== petits outils */
  function borne(x, a, b) { return x < a ? a : x > b ? b : x; }
  function arrondi(x, n) { var k = Math.pow(10, n == null ? 1 : n); return Math.round(x * k) / k; }
  function essaye(f, d) { try { return f(); } catch (e) { return d; } }
  function lire(cle, defaut) { try { var t = global.localStorage.getItem(cle); return t ? JSON.parse(t) : defaut; } catch (e) { return defaut; } }
  function ecrire(cle, v) { try { global.localStorage.setItem(cle, JSON.stringify(v)); } catch (e) { /* jamais bloquant */ } }
  function maintenant() { return global.performance && global.performance.now ? global.performance.now() : Date.now(); }
  function mobile() { return !!(global.navigator && /iPhone|iPad|Android/i.test(global.navigator.userAgent || '')); }
  function alea(graine) {
    var a = (graine | 0) + 0x6D2B79F5;
    var f = function () { a |= 0; a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    f(); f();
    return { u: f, a: function (x, y) { return x + (y - x) * f(); }, i: function (x, y) { return Math.floor(x + (y - x + 1) * f()); } };
  }
  /* bruits : un nombre entier mélangé donne toujours le même résultat (un objet de même graine est toujours le même objet) */
  function ih(x, y, z, s) {
    var h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1103515245) + Math.imul(s | 0, 1274126177)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function lisse(t) { return t * t * (3 - 2 * t); }
  function bruit3(x, y, z, s) {
    var ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = lisse(x - ix), fy = lisse(y - iy), fz = lisse(z - iz);
    var c = function (a, b, d) { return ih(ix + a, iy + b, iz + d, s); };
    var x00 = c(0, 0, 0) + (c(1, 0, 0) - c(0, 0, 0)) * fx, x10 = c(0, 1, 0) + (c(1, 1, 0) - c(0, 1, 0)) * fx;
    var x01 = c(0, 0, 1) + (c(1, 0, 1) - c(0, 0, 1)) * fx, x11 = c(0, 1, 1) + (c(1, 1, 1) - c(0, 1, 1)) * fx;
    var y0 = x00 + (x10 - x00) * fy, y1 = x01 + (x11 - x01) * fy;
    return y0 + (y1 - y0) * fz;
  }
  function fbm3(x, y, z, s, oct) {
    var t = 0, a = 0.5, n = 0, f = 1;
    for (var i = 0; i < oct; i++) { t += a * bruit3(x * f, y * f, z * f, s + i * 17); n += a; a *= 0.5; f *= 2.03; }
    return t / n;
  }
  /* bruit cellulaire (Worley) : f1 distance au point le plus proche, f2 au second, id de la cellule gagnante */
  var W = { f1: 0, f2: 0, id: 0 };
  function worley(x, y, z, s) {
    var ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), f1 = 9, f2 = 9, id = 0;
    for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) for (var c = -1; c <= 1; c++) {
      var cx = ix + a, cy = iy + b, cz = iz + c;
      var dx = cx + ih(cx, cy, cz, s) - x, dy = cy + ih(cx, cy, cz, s + 1) - y, dz = cz + ih(cx, cy, cz, s + 2) - z;
      var d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d < f1) { f2 = f1; f1 = d; id = ih(cx, cy, cz, s + 3); } else if (d < f2) f2 = d;
    }
    W.f1 = f1; W.f2 = f2; W.id = id;
    return W;
  }
  function hexLin(h) { var n = parseInt(h.charAt(0) === '#' ? h.slice(1) : h, 16); return [Math.pow(((n >> 16) & 255) / 255, 2.2), Math.pow(((n >> 8) & 255) / 255, 2.2), Math.pow((n & 255) / 255, 2.2)]; }
  function melange(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

  /* ===================================================================== budgets (par rôle de l'objet) */
  /* Repères relevés pour le web mobile : une scène complète sous 100 000 triangles, un objet vedette entre 10 000 et 50 000,
     moins de 50 appels de dessin par image comme cible (100 à 150 au maximum), des textures en mémoire graphique comptées au poids décompressé. */
  var ROLES = { principal: { tri: 30000, appels: 30, texMo: 16 }, decor: { tri: 8000, appels: 12, texMo: 6 }, fond: { tri: 2000, appels: 4, texMo: 2 } };
  var BUDGET_SCENE = { tri: 100000, appels: 100 };
  function budget(role) {
    var b = ROLES[role] || ROLES.principal, k = mobile() ? 0.6 : 1;
    return { tri: Math.round(b.tri * k), appels: Math.round(b.appels * k), texMo: b.texMo * k, role: ROLES[role] ? role : 'principal' };
  }

  /* ===================================================================== le savoir de l'Atelier (paraphrasé, sources nommées) */
  var SAVOIR = [
    { id: 'budget-triangles', titre: 'Un objet vedette entre 10 000 et 50 000 triangles, la scène sous 100 000', source: 'guides de performance WebAR mobile (Blippar, 2026)',
      principe: 'Sur mobile, la scène entière doit rester sous environ 100 000 triangles. Les objets vedettes se placent entre 10 000 et 50 000, le décor bien moins.', gain: 3, action: 'lod' },
    { id: 'appels-de-dessin', titre: 'Peu d\'appels de dessin : fusionner, instancier, atlas', source: 'MDN « WebGL best practices » ; forums PlayCanvas',
      principe: 'Chaque matière différente d\'un maillage coûte un appel de dessin, et ce coût vient du processeur, pas des triangles. Viser moins de 50 par image sur mobile, grouper les matières, fusionner les maillages statiques, instancier les doublons.', gain: 3, action: 'regrouper' },
    { id: 'instancing', titre: 'Instancier les objets répétés (arbres, fruits, herbes)', source: 'three.js (InstancedMesh, BatchedMesh) ; tutoriels Codrops',
      principe: 'Cent fruits identiques coûtent un seul appel de dessin en instancing. Une légère variation de couleur et d\'échelle par instance évite l\'effet de copie.', gain: 3, action: 'instancier' },
    { id: 'lod', titre: 'Niveaux de détail : moins de triangles quand l\'objet est loin', source: 'guides glTF et jeux web (distance, Meshopt)',
      principe: 'Un objet lointain n\'a pas besoin de ses petits détails. Trois niveaux (complet, moitié, petit) évitent de payer des triangles invisibles.', gain: 2, action: 'lod' },
    { id: 'ao-dans-les-sommets', titre: 'Cuire l\'occlusion ambiante dans les couleurs des sommets', source: 'technique classique des jeux mobiles (lumière cuite) ; pipeline « assetization » des actifs 3D prêts pour le jeu (survey 2026)',
      principe: 'Les creux et les plis sont assombris une fois pour toutes : l\'objet paraît posé et en volume, sans texture ni calcul de lumière en plus.', gain: 3, action: 'occlusion' },
    { id: 'usure-et-cavites', titre: 'Arêtes éclaircies, creux assombris', source: 'texturage de matières réalistes (usure par courbure)',
      principe: 'La courbure dit où la matière s\'use (arêtes, bosses) et où la saleté s\'accumule (creux). Ce contraste fin fait lire les petits reliefs.', gain: 2, action: 'usure' },
    { id: 'variation-de-matiere', titre: 'Jamais une couleur plate : variations douces et grain', source: 'matériaux procéduraux PBR (bruit basse et haute fréquence)',
      principe: 'Une couleur uniforme fait plastique. Une variation lente (taches, dégradés) plus un grain fin donne de la matière à moindre coût.', gain: 2, action: 'varier' },
    { id: 'micro-relief', titre: 'Micro-relief calculé dans le shader (sans texture)', source: 'matériaux procéduraux three.js (normales perturbées par dérivées d\'écran) ; antialiasing spéculaire',
      principe: 'Un relief fin se simule en perturbant la normale avec un bruit, et en l\'estompant quand un pixel couvre trop de relief (sinon ça scintille de loin).', gain: 2, action: 'microRelief' },
    { id: 'normales-et-aretes', titre: 'Normales lissées, arêtes vives gardées', source: 'normales à angle de pli (utilitaires BufferGeometryUtils)',
      principe: 'Lisser les surfaces courbes mais garder les arêtes franches (angle de pli) évite l\'aspect facetté sans arrondir les angles voulus.', gain: 2, action: 'lisserNormales' },
    { id: 'subdivision-phong', titre: 'Subdivision de Phong : plus de rondeur sans maillage lourd', source: 'Boubekeur et Alexa, « Phong Tessellation » (2008)',
      principe: 'Chaque nouveau sommet est poussé vers les plans tangents des coins voisins : la silhouette s\'arrondit sans calcul lourd. Les arêtes vives restent droites.', gain: 2, action: 'subdiviser' },
    { id: 'detail-a-trois-echelles', titre: 'Du détail à trois échelles : forme, relief moyen, grain', source: 'bruit fractal et générateurs procéduraux (Infinigen, Raistrick et coll. 2023)',
      principe: 'Un objet crédible a une forme d\'ensemble, un relief moyen (plis, écailles) et un grain fin. Il manque presque toujours l\'une des trois échelles.', gain: 3, action: null },
    { id: 'silhouette-d-abord', titre: 'La silhouette se lit d\'abord : la rendre irrégulière', source: 'pratique de direction artistique des jeux',
      principe: 'On reconnaît un objet à son contour. Un contour lisse et symétrique fait artificiel : ajouter pièces, cassures et asymétrie avant les détails fins.', gain: 2, action: null },
    { id: 'regles-et-grammaires', titre: 'Fabriquer par règles : L-systèmes, grammaires de formes, bruit, champs de distance', source: 'revues sur la génération 3D (arXiv 2401.17807, 2504.11734) ; Jakob Thomsen 2025 (SDF)',
      principe: 'Quelques règles et paramètres produisent des milliers de variantes d\'un même objet (même graine, même objet). Les champs de distance signés permettent de fusionner des formes proprement.', gain: 3, action: null },
    { id: 'textures-compressees', titre: 'Textures compressées (KTX2 / Basis) et maillages Meshopt ou Draco', source: 'MDN WebGL ; guides de performance des jeux web (2026)',
      principe: 'Une texture se compte décompressée en mémoire graphique, sauf format compressé : KTX2 (Basis) l\'échantillonne directement. Draco réduit fortement le poids d\'un maillage, Meshopt améliore l\'ordre des sommets pour le dessin. Utile pour les fichiers importés ; nos objets par le code n\'en ont pas besoin.', gain: 2, action: null },
    { id: 'webgpu-tsl', titre: 'WebGPU et TSL : le futur des matières, avec repli WebGL', source: 'manuel three.js (WebGPURenderer, TSL)',
      principe: 'Le moteur WebGPU de three.js se replie sur WebGL 2 quand WebGPU manque, mais les matériaux modifiés par onBeforeCompile ne s\'y appliquent pas : il faudra les réécrire en TSL le jour où KwFX passera à WebGPU.', gain: 1, action: null },
    { id: 'voie-blender', titre: 'Pièces maîtresses : modéliser dans Blender, exporter en glTF', source: 'chaîne de production d\'actifs prêts pour le temps réel (retopologie, UV, matières, survey 2026)',
      principe: 'Pour un objet unique très soigné, passer par Blender (biseau, subdivision, déplacement) puis exporter en glTF optimisé reste la voie la plus contrôlée ; le code convient aux familles d\'objets à variantes.', gain: 1, action: null }
  ];
  var APPRIS_ENSEIGNES = lire('kwfx-atelier-apprises', []);
  APPRIS_ENSEIGNES.forEach(function (e) { SAVOIR.push(e); });

  /* ===================================================================== lecture des objets three.js (sans importer three) */
  function maillagesDe(racine) {
    var l = [];
    if (!racine) return l;
    (function visite(o) {
      if (o.visible === false) return;
      if ((o.isMesh || o.isInstancedMesh) && o.geometry && o.geometry.attributes && o.geometry.attributes.position) l.push(o);
      if (o.isLOD && o.levels && o.levels.length) { visite(o.levels[0].object); return; }   /* un LOD ne compte que son niveau complet */
      (o.children || []).forEach(visite);
    })(racine);
    return l;
  }
  function triDe(g) { return g.index ? Math.floor(g.index.count / 3) : Math.floor(g.attributes.position.count / 3); }
  function matsDe(m) { return Array.isArray(m.material) ? m.material : [m.material]; }
  /* matrice de maillage exprimée dans le repère de la racine */
  function relative(racine, m) {
    racine.updateWorldMatrix(true, true);
    var inv = racine.matrixWorld.clone().invert();
    return inv.multiply(m.matrixWorld).elements;
  }
  function applique(e, x, y, z, o) { o[0] = e[0] * x + e[4] * y + e[8] * z + e[12]; o[1] = e[1] * x + e[5] * y + e[9] * z + e[13]; o[2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
  var CANAUX = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap', 'bumpMap', 'displacementMap'];
  function octetsTexture(t) {
    var im = t.image || {}, w = im.width || (t.source && t.source.data && t.source.data.width) || 0, h = im.height || (t.source && t.source.data && t.source.data.height) || 0;
    var pix = w * h; if (t.isCompressedTexture) return pix * 0.5 * 1.33;
    return pix * 4 * (t.generateMipmaps === false ? 1 : 1.33);
  }
  /* maillage unique de tous les sommets d'un objet dans le repère de sa racine (pour les mesures) */
  function recolter(racine, plafond) {
    var ms = maillagesDe(racine), pos = [], idx = [], base = 0, nTri = 0, tmp = [0, 0, 0];
    ms.forEach(function (m) {
      var g = m.geometry, p = g.attributes.position, t = triDe(g);
      if (nTri + t > plafond) return;
      var e = relative(racine, m);
      for (var i = 0; i < p.count; i++) { applique(e, p.getX(i), p.getY(i), p.getZ(i), tmp); pos.push(tmp[0], tmp[1], tmp[2]); }
      if (g.index) { var ix = g.index; for (var k = 0; k < ix.count; k++) idx.push(base + ix.getX(k)); }
      else for (var j = 0; j < p.count; j++) idx.push(base + j);
      base += p.count; nTri += t;
    });
    return { pos: Float32Array.from(pos), idx: Uint32Array.from(idx), nTri: nTri, nSom: base };
  }
  function boite(pos) {
    var mn = [1e30, 1e30, 1e30], mx = [-1e30, -1e30, -1e30];
    for (var i = 0; i < pos.length; i += 3) for (var a = 0; a < 3; a++) { var v = pos[i + a]; if (v < mn[a]) mn[a] = v; if (v > mx[a]) mx[a] = v; }
    var dx = mx[0] - mn[0], dy = mx[1] - mn[1], dz = mx[2] - mn[2];
    return { min: mn, max: mx, diag: Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9 };
  }
  function cle(x, y, z, q) { return Math.round(x * q) + '_' + Math.round(y * q) + '_' + Math.round(z * q); }

  /* ----------------------------------------------------------------- détail à trois échelles
     Pour chaque échelle (cellules de D/3, D/10, D/32) on mesure de combien les sommets s'écartent, le long de leur normale,
     du centre de leur cellule : cet écart (écart-type, en part de la taille D) dit s'il y a du relief à cette échelle. */
  function energiesEchelles(R, bx) {
    var D = bx.diag, tailles = [D / 3, D / 10, D / 32], sortie = [];
    var n = R.nSom, nor = new Float32Array(R.pos.length), p = R.pos, ix = R.idx;
    for (var t = 0; t < ix.length; t += 3) {
      var a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3;
      var ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      nor[a] += nx; nor[a + 1] += ny; nor[a + 2] += nz; nor[b] += nx; nor[b + 1] += ny; nor[b + 2] += nz; nor[c] += nx; nor[c + 1] += ny; nor[c + 2] += nz;
    }
    for (var s = 0; s < tailles.length; s++) {
      var cell = tailles[s], gr = {}, cles = new Array(n);
      for (var i = 0; i < n; i++) {
        var k = Math.floor((p[i * 3] - bx.min[0]) / cell) + '_' + Math.floor((p[i * 3 + 1] - bx.min[1]) / cell) + '_' + Math.floor((p[i * 3 + 2] - bx.min[2]) / cell);
        cles[i] = k; var g = gr[k] || (gr[k] = [0, 0, 0, 0]); g[0] += p[i * 3]; g[1] += p[i * 3 + 1]; g[2] += p[i * 3 + 2]; g[3]++;
      }
      var s1 = 0, s2 = 0, m = 0;
      for (var j = 0; j < n; j++) {
        var q = gr[cles[j]]; if (q[3] < 3) continue;
        var lx = nor[j * 3], ly = nor[j * 3 + 1], lz = nor[j * 3 + 2], ln = Math.sqrt(lx * lx + ly * ly + lz * lz); if (ln < 1e-12) continue;
        var h = ((p[j * 3] - q[0] / q[3]) * lx + (p[j * 3 + 1] - q[1] / q[3]) * ly + (p[j * 3 + 2] - q[2] / q[3]) * lz) / ln;
        s1 += h; s2 += h * h; m++;
      }
      var moy = m ? s1 / m : 0, v = m ? Math.max(0, s2 / m - moy * moy) : 0;
      sortie.push(Math.sqrt(v) / D);
    }
    return sortie;   /* [grande, moyenne, fine] en part de la taille de l'objet */
  }
  var SEUILS_ECHELLE = [0.02, 0.008, 0.003];

  /* ----------------------------------------------------------------- relief : angles entre faces voisines */
  function reliefAngles(R, bx) {
    var q = 1 / (bx.diag * 1e-5), p = R.pos, ix = R.idx, nT = ix.length / 3, fn = new Float32Array(nT * 3), arete = {}, plats = 0, doux = 0, vifs = 0, tot = 0, sA = 0, sA2 = 0, nA = 0;
    for (var t = 0; t < nT; t++) {
      var a = ix[t * 3] * 3, b = ix[t * 3 + 1] * 3, c = ix[t * 3 + 2] * 3;
      var ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      fn[t * 3] = nx / l; fn[t * 3 + 1] = ny / l; fn[t * 3 + 2] = nz / l;
      var ks = [cle(p[a], p[a + 1], p[a + 2], q), cle(p[b], p[b + 1], p[b + 2], q), cle(p[c], p[c + 1], p[c + 2], q)];
      for (var e = 0; e < 3; e++) {
        var k1 = ks[e], k2 = ks[(e + 1) % 3], kk = k1 < k2 ? k1 + '|' + k2 : k2 + '|' + k1;
        var prev = arete[kk];
        if (prev === undefined) arete[kk] = t;
        else if (prev >= 0) {
          var d = fn[prev * 3] * fn[t * 3] + fn[prev * 3 + 1] * fn[t * 3 + 1] + fn[prev * 3 + 2] * fn[t * 3 + 2], ang = Math.acos(borne(d, -1, 1)) * 57.2958;
          tot++; if (ang < 2) plats++; else if (ang < 45) doux++; else vifs++; if (ang < 45) { sA += ang; sA2 += ang * ang; nA++; }
          arete[kk] = -1;
        }
      }
    }
    var mA = nA ? sA / nA : 0, vA = nA ? Math.max(0, sA2 / nA - mA * mA) : 0;
    return { plats: tot ? plats / tot : 1, doux: tot ? doux / tot : 0, vifs: tot ? vifs / tot : 0, aretes: tot, dispersion: Math.sqrt(vA) / (mA + 2) };
  }

  /* ----------------------------------------------------------------- silhouette : irrégularité du contour (périmètre sur racine de l'aire) */
  function silhouette(R, bx) {
    var G = 96, ratio = [], p = R.pos, ix = R.idx;
    var axes = [[0, 1], [0, 2], [1, 2]];
    axes.forEach(function (ax) {
      var a0 = ax[0], a1 = ax[1], w = bx.max[a0] - bx.min[a0] || 1e-9, h = bx.max[a1] - bx.min[a1] || 1e-9, s = (G - 2) / Math.max(w, h), M = new Uint8Array(G * G);
      for (var t = 0; t < ix.length; t += 3) {
        var X = [], Y = [];
        for (var c = 0; c < 3; c++) { X.push((p[ix[t + c] * 3 + a0] - bx.min[a0]) * s + 1); Y.push((p[ix[t + c] * 3 + a1] - bx.min[a1]) * s + 1); }
        var x0 = Math.max(0, Math.floor(Math.min(X[0], X[1], X[2]))), x1 = Math.min(G - 1, Math.ceil(Math.max(X[0], X[1], X[2])));
        var y0 = Math.max(0, Math.floor(Math.min(Y[0], Y[1], Y[2]))), y1 = Math.min(G - 1, Math.ceil(Math.max(Y[0], Y[1], Y[2])));
        var den = (Y[1] - Y[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Y[0] - Y[2]);
        if (Math.abs(den) < 1e-9) { M[Math.floor(Y[0]) * G + Math.floor(X[0])] = 1; continue; }
        for (var yy = y0; yy <= y1; yy++) for (var xx = x0; xx <= x1; xx++) {
          var px = xx + 0.5, py = yy + 0.5, l1 = ((Y[1] - Y[2]) * (px - X[2]) + (X[2] - X[1]) * (py - Y[2])) / den, l2 = ((Y[2] - Y[0]) * (px - X[2]) + (X[0] - X[2]) * (py - Y[2])) / den, l3 = 1 - l1 - l2;
          if (l1 >= -0.5 && l2 >= -0.5 && l3 >= -0.5) M[yy * G + xx] = 1;
        }
      }
      var aire = 0, per = 0;
      for (var y = 0; y < G; y++) for (var x = 0; x < G; x++) {
        if (!M[y * G + x]) continue; aire++;
        if (x === 0 || !M[y * G + x - 1]) per++; if (x === G - 1 || !M[y * G + x + 1]) per++;
        if (y === 0 || !M[(y - 1) * G + x]) per++; if (y === G - 1 || !M[(y + 1) * G + x]) per++;
      }
      if (aire > 20) ratio.push(per / Math.sqrt(aire));
    });
    var r = ratio.length ? ratio.reduce(function (a, b) { return a + b; }, 0) / ratio.length : 4.5;
    return { ratio: r };
  }
  var SIL_BASE = 4.55, SIL_RICHE = 6.2;   /* mesuré : une sphère lisse donne environ 4,5 sur la grille de 96 ; un contour de feuillage ou de branches dépasse 6 */

  /* ===================================================================== INSPECTER : la note de richesse d'un objet */
  function inspecter(racine, opt) {
    opt = opt || {};
    var bud = budget(opt.role || 'principal'), ms = maillagesDe(racine), notes = [], bloquants = [];
    var tri = 0, appels = 0, mats = {}, texs = {}, texOctets = 0, nFinis = 0, nNonFinis = 0, degen = 0, sansNormale = 0, sansUV = 0, instances = {}, lodPresent = false, nuances = [], rugo = {}, relief3d = 0;
    if (racine && racine.traverse) racine.traverse(function (o) { if (o.isLOD) lodPresent = true; });
    ms.forEach(function (m) {
      var g = m.geometry, nI = m.isInstancedMesh ? (m.count || 1) : 1, t = triDe(g), M = matsDe(m);
      tri += t * nI; appels += g.groups && g.groups.length > 1 && Array.isArray(m.material) ? g.groups.length : 1;
      if (!g.attributes.normal) sansNormale++;
      var aMap = M.some(function (x) { return x && x.map; }); if (aMap && !g.attributes.uv) sansUV++;
      var pp = g.attributes.position, lim = Math.min(pp.count, 20000);
      for (var i = 0; i < lim; i++) { if (isFinite(pp.getX(i)) && isFinite(pp.getY(i)) && isFinite(pp.getZ(i))) nFinis++; else nNonFinis++; }
      var gk = g.uuid + '|' + M.map(function (x) { return x && x.uuid; }).join(','); if (!m.isInstancedMesh) instances[gk] = (instances[gk] || 0) + 1;
      M.forEach(function (x) {
        if (!x) return; mats[x.uuid] = x; rugo[arrondi(x.roughness == null ? 1 : x.roughness, 1)] = 1; if (x.userData && x.userData.kwAtelier && x.userData.kwAtelier.micro) relief3d = 1;
        CANAUX.forEach(function (c) { var tx = x[c]; if (tx && !texs[tx.uuid]) { texs[tx.uuid] = tx; texOctets += octetsTexture(tx); } });
      });
      if (g.attributes.color && M.some(function (x) { return x && x.vertexColors; })) {
        var cc = g.attributes.color, pas = Math.max(1, Math.floor(cc.count / 4000));
        for (var j = 0; j < cc.count; j += pas) nuances.push(0.2126 * cc.getX(j) + 0.7152 * cc.getY(j) + 0.0722 * cc.getZ(j));
      }
    });
    var triEntrees = ms.reduce(function (s, m) { return s + triDe(m.geometry); }, 0);
    var inst = 0, instGagne = 0; Object.keys(instances).forEach(function (k) { if (instances[k] >= 3) { inst++; instGagne += instances[k] - 1; } });
    var dupliquees = instGagne;
    var R = recolter(racine, 200000), bx = R.nSom ? boite(R.pos) : { min: [0, 0, 0], max: [0, 0, 0], diag: 1 };
    var ech = R.nTri >= 12 ? energiesEchelles(R, bx) : [0, 0, 0], rel = R.nTri >= 12 ? reliefAngles(R, bx) : { plats: 1, doux: 0, vifs: 0, aretes: 0 }, sil = R.nTri >= 12 ? silhouette(R, bx) : { ratio: 4.5 };
    var degenN = 0, seuilAire = Math.pow(bx.diag * 1e-5, 2);
    for (var tt = 0; tt < R.idx.length; tt += 3) {
      var a = R.idx[tt] * 3, b = R.idx[tt + 1] * 3, c = R.idx[tt + 2] * 3, p = R.pos;
      var ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (nx * nx + ny * ny + nz * nz < seuilAire * seuilAire * 0.25) degenN++;
    }
    var texMo = texOctets / 1048576;

    /* 1. budget (25) */
    var rT = tri / bud.tri, rA = appels / bud.appels, rM = texMo / bud.texMo;
    var f = function (r) { return r <= 1 ? 1 : Math.max(0, 1 - (r - 1) / 2); };
    var sBudget = 25 * (0.5 * f(rT) + 0.3 * f(rA) + 0.2 * f(rM));
    if (rT > 3) bloquants.push('Beaucoup trop de triangles : ' + tri + ' pour un budget de ' + bud.tri + '.');
    if (rA > 3) bloquants.push('Beaucoup trop d\'appels de dessin : ' + appels + ' pour ' + bud.appels + '.');
    /* 2. hygiène (15) */
    var pDeg = R.nTri ? degenN / R.nTri : 0, sHyg = 15;
    if (nNonFinis) { sHyg -= 15; bloquants.push('Des sommets ont une position non valide (NaN ou infini).'); }
    sHyg -= Math.min(5, pDeg * 100); if (pDeg > 0.02) notes.push(arrondi(pDeg * 100, 1) + ' % de triangles dégénérés.');
    if (sansNormale) { sHyg -= Math.min(5, sansNormale * 2); notes.push(sansNormale + ' maillage(s) sans normales.'); }
    if (sansUV) { sHyg -= 3; notes.push(sansUV + ' maillage(s) avec texture mais sans UV.'); }
    sHyg = Math.max(0, sHyg);
    /* 3. détail à trois échelles (25) : répartie sur forme, relief moyen, grain */
    var part = [0, 1, 2].map(function (i) { return borne(ech[i] / SEUILS_ECHELLE[i], 0, 1); });
    var sEch = 30 * (0.3 * part[0] + 0.4 * part[1] + 0.3 * part[2]);
    /* 4. relief des surfaces (15) : ni plat, ni tout en facettes */
    var sRel = 10 * borne((rel.dispersion - 0.45) / 0.6, 0, 1) * borne(rel.doux / 0.3, 0, 1) * (rel.vifs > 0.6 ? 0.5 : 1);   /* le relief se mesure à la VARIÉTÉ des angles (un maillage régulier la brouille un peu, d'où un poids de 10 seulement) */
    /* 5. matière (10) */
    var moy = nuances.length ? nuances.reduce(function (s, x) { return s + x; }, 0) / nuances.length : 0, vc = 0;
    if (nuances.length > 4 && moy > 1e-6) { var vr = nuances.reduce(function (s, x) { return s + (x - moy) * (x - moy); }, 0) / nuances.length; vc = Math.sqrt(vr) / moy; }
    var aTexture = Object.keys(texs).length > 0, aCuit = !!(racine && racine.userData && racine.userData.kwAtelier && racine.userData.kwAtelier.ao);
    var sMat = 10 * (0.45 * borne(Math.max(vc / 0.12, aTexture ? 0.8 : 0), 0, 1) + 0.2 * (aCuit ? 1 : 0) + 0.2 * ((relief3d || aTexture) ? 1 : 0) + 0.15 * (Object.keys(rugo).length > 1 || relief3d ? 1 : 0));
    if (aTexture && !nuances.length) sMat = Math.max(sMat, 6);   /* une texture sait sa propre variation : on ne peut pas la lire d'ici */
    /* 6. silhouette (10) */
    var sSil = 10 * borne((sil.ratio - SIL_BASE) / (SIL_RICHE - SIL_BASE), 0, 1);
    var gros = bud.role === 'fond' ? 0.4 : 1;   /* un décor de fond n'a pas besoin de finesse : on ne le juge que sur le budget et l'hygiène */
    var score = sBudget + sHyg + (sEch + sRel + sMat + sSil) * gros + (bud.role === 'fond' ? 60 * 0.6 : 0);
    score = borne(score, 0, 100);

    var plan = [];
    var ajoute = function (id, texte) { var sv = SAVOIR.filter(function (s) { return s.id === id; })[0]; plan.push({ id: id, action: sv && sv.action || null, texte: texte, source: sv && sv.source || '' }); };
    if (rT > 1 && !lodPresent) ajoute('lod', 'Réduire : ' + tri + ' triangles pour un budget de ' + bud.tri + '. Utiliser lod() pour des niveaux de détail, ou ôter de la géométrie.');
    if (rA > 1 || dupliquees > 3) ajoute(dupliquees > 3 ? 'instancing' : 'appels-de-dessin', dupliquees > 3 ? dupliquees + ' maillages répétés : instancier() les regroupe en un seul appel.' : appels + ' appels de dessin pour un budget de ' + bud.appels + ' : regrouper() fusionne les maillages de même matière.');
    if (rM > 1) ajoute('textures-compressees', 'Textures lourdes (' + arrondi(texMo, 1) + ' Mo en mémoire graphique) : réduire leur taille ou passer en KTX2.');
    if (bud.role !== 'fond') {
      if (part[1] < 0.5 && rT < 0.6) ajoute('subdivision-phong', 'Peu de relief moyen : subdiviser() arrondit les formes (il reste ' + Math.round((1 - rT) * 100) + ' % de budget).');
      if (part[2] < 0.5) ajoute('micro-relief', 'Peu de grain fin : microRelief() ajoute un relief calculé dans le shader, sans texture.');
      if (rel.doux < 0.2 || rel.dispersion < 0.3) ajoute('normales-et-aretes', 'Surfaces plates ou facettées : lisserNormales() lisse les courbes et garde les arêtes.');
      if (vc < 0.06 && !aTexture) ajoute('variation-de-matiere', 'Couleur trop uniforme : varier() ajoute des variations douces et du grain.');
      if (!aCuit) ajoute('ao-dans-les-sommets', 'Pas d\'occlusion cuite : occlusion() assombrit creux et plis.');
      if (part[0] < 0.4 || sSil < 3) ajoute('silhouette-d-abord', 'Silhouette trop régulière : ajouter pièces, cassures ou asymétrie dans la forme elle-même (recette ou modèle).');
    }
    var verdict = bloquants.length ? 'À RÉPARER' : (bud.role === 'fond' ? (score >= 80 ? 'RICHE' : 'CORRECT') : score >= 85 ? 'RICHE' : score >= 65 ? 'CORRECT' : 'PAUVRE');
    return {
      version: VERSION, role: bud.role, score: arrondi(score, 0), verdict: verdict, bloquants: bloquants, notes: notes, plan: plan,
      triangles: tri, sommets: R.nSom, maillages: ms.length, appels: appels, materiaux: Object.keys(mats).length, textures: Object.keys(texs).length, memoireTexMo: arrondi(texMo, 2),
      budget: bud, lod: lodPresent, doublons: dupliquees,
      details: { echelles: { grande: arrondi(ech[0] * 100, 2), moyenne: arrondi(ech[1] * 100, 2), fine: arrondi(ech[2] * 100, 2) }, reliefDoux: arrondi(rel.doux, 2), dispersionRelief: arrondi(rel.dispersion, 2), aretesVives: arrondi(rel.vifs, 2), variationCouleur: arrondi(vc, 3), silhouette: arrondi(sil.ratio, 2), trianglesDegeneres: arrondi(pDeg, 3) },
      points: { budget: arrondi(sBudget, 1), hygiene: arrondi(sHyg, 1), echelles: arrondi(sEch, 1), relief: arrondi(sRel, 1), matiere: arrondi(sMat, 1), silhouette: arrondi(sSil, 1) }
    };
  }

  /* ===================================================================== ENRICHISSEMENT : chaque opération est réversible */
  function uniques(racine) {
    var ms = maillagesDe(racine), vus = {}, l = [];
    ms.forEach(function (m) { if (!vus[m.geometry.uuid]) { vus[m.geometry.uuid] = 1; l.push(m); } });
    return l;
  }
  /* le maillage reçoit sa propre copie de géométrie (les autres objets qui la partagent ne bougent pas) */
  function isoler(racine, ctx) {
    var cache = {};
    maillagesDe(racine).forEach(function (m) {
      var g = m.geometry; if (g.userData && g.userData.kwIsole) return;
      if (!cache[g.uuid]) { var c = g.clone(); c.userData = { kwIsole: true }; cache[g.uuid] = c; }
      var orig = g, neuve = cache[g.uuid]; m.geometry = neuve;
      ctx.defaire.push(function () { m.geometry = orig; neuve.dispose(); });
    });
  }
  /* active les couleurs de sommets sur des copies des matières (les originales ne changent pas) */
  function preparerCouleurs(T, racine, ctx) {
    var copies = ctx.copies || (ctx.copies = {});
    maillagesDe(racine).forEach(function (m) {
      var g = m.geometry, M = matsDe(m), changee = false;
      var nv = M.map(function (x) {
        if (!x || x.vertexColors) return x;
        if (!copies[x.uuid]) { var c = x.clone(); c.vertexColors = true; c.needsUpdate = true; copies[x.uuid] = c; }
        changee = true; return copies[x.uuid];
      });
      if (changee) { var orig = m.material; m.material = Array.isArray(orig) ? nv : nv[0]; ctx.defaire.push(function () { m.material = orig; }); }
      if (!g.attributes.color) {
        var arr = new Float32Array(g.attributes.position.count * 3).fill(1); g.setAttribute('color', new T.BufferAttribute(arr, 3));
        ctx.defaire.push(function () { if (g.attributes.color) g.deleteAttribute('color'); });
      }
    });
  }
  function sauverCouleurs(g, ctx) {
    var c = g.attributes.color; if (!c || c.userData_kw) return; var copie = Float32Array.from(c.array); c.userData_kw = 1;
    ctx.defaire.push(function () { if (g.attributes.color && g.attributes.color.array.length === copie.length) { g.attributes.color.array.set(copie); g.attributes.color.needsUpdate = true; } c.userData_kw = 0; });
  }
  function multiplierCouleur(g, i, f0, f1, f2) {
    var c = g.attributes.color, o = i * c.itemSize; c.array[o] = borne(c.array[o] * f0, 0, 4); c.array[o + 1] = borne(c.array[o + 1] * f1, 0, 4); c.array[o + 2] = borne(c.array[o + 2] * f2, 0, 4);
  }

  /* ----------------------------------------------------------------- occlusion ambiante cuite (grille de voxels, rayons dans l'hémisphère) */
  function occlusion(T, racine, o, ctx) {
    o = o || {};
    var R = recolter(racine, 120000); if (R.nTri < 4) return { fait: false, raison: 'trop peu de triangles' };
    var bx = boite(R.pos), res = o.resolution || 40, ext = Math.max(bx.max[0] - bx.min[0], bx.max[1] - bx.min[1], bx.max[2] - bx.min[2]) || 1e-9, cell = ext / res, mn = [bx.min[0] - cell, bx.min[1] - cell, bx.min[2] - cell];
    var dim = [0, 1, 2].map(function (a) { return Math.ceil((bx.max[a] - bx.min[a]) / cell) + 3; }), occ = new Uint8Array(dim[0] * dim[1] * dim[2]), p = R.pos, ix = R.idx;
    var mark = function (x, y, z) { var a = Math.floor((x - mn[0]) / cell), b = Math.floor((y - mn[1]) / cell), c = Math.floor((z - mn[2]) / cell); if (a >= 0 && b >= 0 && c >= 0 && a < dim[0] && b < dim[1] && c < dim[2]) occ[(c * dim[1] + b) * dim[0] + a] = 1; };
    for (var t = 0; t < ix.length; t += 3) {
      var a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3;
      var L = Math.max(Math.hypot(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]), Math.hypot(p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]), Math.hypot(p[c] - p[b], p[c + 1] - p[b + 1], p[c + 2] - p[b + 2]));
      var n = Math.max(1, Math.ceil(L / (cell * 0.5)));
      for (var i = 0; i <= n; i++) for (var j = 0; j <= n - i; j++) {
        var u = i / n, v = j / n, w = 1 - u - v;
        mark(p[a] * w + p[b] * u + p[c] * v, p[a + 1] * w + p[b + 1] * u + p[c + 1] * v, p[a + 2] * w + p[b + 2] * u + p[c + 2] * v);
      }
    }
    var K = o.rayons || 14, dirs = [];
    for (var k = 0; k < K; k++) { var uu = (k + 0.5) / K, r = Math.sqrt(uu), ph = k * 2.39996; dirs.push([r * Math.cos(ph), r * Math.sin(ph), Math.sqrt(1 - uu)]); }
    var portee = (o.portee || 0.4) * ext, pas = cell * 0.8, force = o.force == null ? 0.85 : o.force, plancher = o.plancher == null ? 0.4 : o.plancher, nSom = 0;
    uniques(racine).forEach(function (m) {
      var g = m.geometry, pos = g.attributes.position; if (!g.attributes.normal) g.computeVertexNormals();
      var nor = g.attributes.normal, e = relative(racine, m), tmp = [0, 0, 0], ao = new Float32Array(pos.count);
      for (var s = 0; s < pos.count; s++) {
        applique(e, pos.getX(s), pos.getY(s), pos.getZ(s), tmp);
        var nx = e[0] * nor.getX(s) + e[4] * nor.getY(s) + e[8] * nor.getZ(s), ny = e[1] * nor.getX(s) + e[5] * nor.getY(s) + e[9] * nor.getZ(s), nz = e[2] * nor.getX(s) + e[6] * nor.getY(s) + e[10] * nor.getZ(s), ln = Math.hypot(nx, ny, nz) || 1;
        nx /= ln; ny /= ln; nz /= ln;
        var hx = Math.abs(ny) < 0.9 ? 0 : 1, hy = Math.abs(ny) < 0.9 ? 1 : 0, tx = -nz * hy, ty = nz * hx, tz = nx * hy - ny * hx;   /* tangente : produit vectoriel (n, h) */
        var lt = Math.hypot(tx, ty, tz) || 1; tx /= lt; ty /= lt; tz /= lt;
        var bxx = ny * tz - nz * ty, byy = nz * tx - nx * tz, bzz = nx * ty - ny * tx, touche = 0;
        for (var d = 0; d < K; d++) {
          var dd = dirs[d], rx = tx * dd[0] + bxx * dd[1] + nx * dd[2], ry = ty * dd[0] + byy * dd[1] + ny * dd[2], rz = tz * dd[0] + bzz * dd[1] + nz * dd[2];
          for (var dist = cell * 1.3; dist < portee; dist += pas) {
            var ca = Math.floor((tmp[0] + rx * dist - mn[0]) / cell), cb = Math.floor((tmp[1] + ry * dist - mn[1]) / cell), cc = Math.floor((tmp[2] + rz * dist - mn[2]) / cell);
            if (ca < 0 || cb < 0 || cc < 0 || ca >= dim[0] || cb >= dim[1] || cc >= dim[2]) break;
            if (occ[(cc * dim[1] + cb) * dim[0] + ca]) { touche++; break; }
          }
        }
        ao[s] = 1 - touche / K;
      }
      sauverCouleurs(g, ctx);
      for (var q = 0; q < pos.count; q++) { var f = plancher + (1 - plancher) * Math.pow(ao[q], 1.2); f = 1 + (f - 1) * force; multiplierCouleur(g, q, f, f, f); }
      g.attributes.color.needsUpdate = true; nSom += pos.count;
    });
    racine.userData.kwAtelier = Object.assign(racine.userData.kwAtelier || {}, { ao: true }); ctx.defaire.push(function () { if (racine.userData.kwAtelier) racine.userData.kwAtelier.ao = false; });
    return { fait: true, sommets: nSom, voxels: occ.length, rayons: K };
  }

  /* ----------------------------------------------------------------- variation de matière (taches lentes + grain) */
  function varier(T, racine, o, ctx) {
    o = o || {};
    var R = recolter(racine, 120000), bx = R.nSom ? boite(R.pos) : { diag: 1 }, graine = (o.graine | 0) + 11, lent = o.lent == null ? 0.12 : o.lent, grain = o.grain == null ? 0.035 : o.grain, teinte = o.teinte == null ? 0.045 : o.teinte, fr = o.frequence || 3.2, nSom = 0;
    uniques(racine).forEach(function (m) {
      var g = m.geometry, pos = g.attributes.position; sauverCouleurs(g, ctx);
      for (var i = 0; i < pos.count; i++) {
        var x = pos.getX(i) / bx.diag * fr, y = pos.getY(i) / bx.diag * fr, z = pos.getZ(i) / bx.diag * fr;
        var l = (fbm3(x, y, z, graine, 3) - 0.5) * 2, gr = (ih(i, 3, 5, graine) - 0.5) * 2, t = (fbm3(x * 0.7 + 9, y * 0.7, z * 0.7, graine + 5, 2) - 0.5) * 2;
        var k = 1 + lent * l + grain * gr; multiplierCouleur(g, i, k * (1 + teinte * t), k, k * (1 - teinte * t));
      }
      g.attributes.color.needsUpdate = true; nSom += pos.count;
    });
    return { fait: true, sommets: nSom };
  }

  /* ----------------------------------------------------------------- usure : arêtes éclaircies, creux assombris (courbure) */
  function courbure(g, diag) {
    var pos = g.attributes.position, n = pos.count, q = 1 / (diag * 1e-5), grp = new Int32Array(n), idxG = {}, ng = 0, nor = g.attributes.normal, rep = [];
    for (var i = 0; i < n; i++) { var k = cle(pos.getX(i), pos.getY(i), pos.getZ(i), q); if (idxG[k] === undefined) { idxG[k] = ng++; rep.push(i); } grp[i] = idxG[k]; }
    var ns = new Float32Array(ng * 3), P = new Float32Array(ng * 3);
    for (var j = 0; j < n; j++) { var G = grp[j]; ns[G * 3] += nor.getX(j); ns[G * 3 + 1] += nor.getY(j); ns[G * 3 + 2] += nor.getZ(j); }
    for (var h = 0; h < ng; h++) { var l = Math.hypot(ns[h * 3], ns[h * 3 + 1], ns[h * 3 + 2]) || 1; ns[h * 3] /= l; ns[h * 3 + 1] /= l; ns[h * 3 + 2] /= l; var r = rep[h]; P[h * 3] = pos.getX(r); P[h * 3 + 1] = pos.getY(r); P[h * 3 + 2] = pos.getZ(r); }
    var somme = new Float32Array(ng), cpt = new Float32Array(ng), ix = g.index, nT = ix ? ix.count / 3 : n / 3;
    var arete = function (a, b) {
      if (a === b) return; var dx = P[b * 3] - P[a * 3], dy = P[b * 3 + 1] - P[a * 3 + 1], dz = P[b * 3 + 2] - P[a * 3 + 2], l2 = dx * dx + dy * dy + dz * dz; if (l2 < 1e-18) return;
      var c = ((ns[b * 3] - ns[a * 3]) * dx + (ns[b * 3 + 1] - ns[a * 3 + 1]) * dy + (ns[b * 3 + 2] - ns[a * 3 + 2]) * dz) / l2 * diag;
      somme[a] += c; cpt[a]++; somme[b] += c; cpt[b]++;
    };
    for (var t = 0; t < nT; t++) {
      var a = grp[ix ? ix.getX(t * 3) : t * 3], b = grp[ix ? ix.getX(t * 3 + 1) : t * 3 + 1], c = grp[ix ? ix.getX(t * 3 + 2) : t * 3 + 2];
      arete(a, b); arete(b, c); arete(c, a);
    }
    var out = new Float32Array(n), s1 = 0, s2 = 0, m = 0;
    for (var v = 0; v < n; v++) { var G2 = grp[v]; out[v] = cpt[G2] ? somme[G2] / cpt[G2] : 0; s1 += out[v]; s2 += out[v] * out[v]; m++; }
    var moy = s1 / (m || 1), sd = Math.sqrt(Math.max(0, s2 / (m || 1) - moy * moy));
    for (var w = 0; w < n; w++) out[w] = (out[w] - moy) / (sd + 0.25 * Math.abs(moy) + 1e-6);
    return out;
  }
  function usure(T, racine, o, ctx) {
    o = o || {}; var R = recolter(racine, 120000), bx = R.nSom ? boite(R.pos) : { diag: 1 }, aretes = o.aretes == null ? 0.10 : o.aretes, creux = o.creux == null ? 0.2 : o.creux, nSom = 0;
    uniques(racine).forEach(function (m) {
      var g = m.geometry; if (!g.attributes.normal) g.computeVertexNormals(); sauverCouleurs(g, ctx);
      var cv = courbure(g, bx.diag);
      for (var i = 0; i < cv.length; i++) { var f = borne(cv[i] / 2.5, -1, 1), k = 1 + aretes * Math.max(f, 0) - creux * Math.max(-f, 0); multiplierCouleur(g, i, k, k, k * (f > 0 ? 0.98 : 1)); }
      g.attributes.color.needsUpdate = true; nSom += cv.length;
    });
    return { fait: true, sommets: nSom };
  }

  /* ----------------------------------------------------------------- micro-relief dans le shader (bruit 3D, dérivées d'écran, fondu à distance) */
  var GLSL_BRUIT = [
    'varying vec3 vKwP; uniform float uKwS; uniform float uKwA; uniform float uKwR;',
    'float kwHash(vec3 p){ p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }',
    'float kwNoise(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(mix(kwHash(i), kwHash(i + vec3(1,0,0)), f.x), mix(kwHash(i + vec3(0,1,0)), kwHash(i + vec3(1,1,0)), f.x), f.y),',
    '             mix(mix(kwHash(i + vec3(0,0,1)), kwHash(i + vec3(1,0,1)), f.x), mix(kwHash(i + vec3(0,1,1)), kwHash(i + vec3(1,1,1)), f.x), f.y), f.z); }',
    'float kwH(vec3 p){ return 0.62 * kwNoise(p) + 0.38 * kwNoise(p * 2.7 + 5.3); }'
  ].join('\n');
  function microRelief(T, racine, rend, o, ctx) {
    o = o || {};
    if (rend && rend.isWebGPURenderer) return { fait: false, raison: 'WebGPU : les matériaux à nœuds (TSL) remplacent onBeforeCompile ; à écrire en TSL' };
    var echelle = o.echelle || 14, force = o.force == null ? 0.55 : o.force, rugosite = o.rugosite == null ? 0.35 : o.rugosite, vus = {}, n = 0, ignores = 0;
    var R = recolter(racine, 120000), D = R.nSom ? boite(R.pos).diag : 1;
    maillagesDe(racine).forEach(function (m) {
      matsDe(m).forEach(function (mat) {
        if (!mat || vus[mat.uuid]) return; vus[mat.uuid] = 1;
        if (mat.isNodeMaterial || !(mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial)) { ignores++; return; }
        if (mat.userData && mat.userData.kwAtelier && mat.userData.kwAtelier.micro) return;
        var prevOBC = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey, S = echelle / D;
        var cleProg = 'kwat-' + echelle + '-' + force + '-' + rugosite;
        mat.onBeforeCompile = function (sh, rd) {
          if (prevOBC) prevOBC.call(this, sh, rd);
          sh.uniforms.uKwS = { value: S }; sh.uniforms.uKwA = { value: force }; sh.uniforms.uKwR = { value: rugosite };
          sh.vertexShader = 'varying vec3 vKwP;\n' + sh.vertexShader.replace('void main() {', 'void main() {\n  vKwP = position;');
          sh.fragmentShader = GLSL_BRUIT + '\n' + sh.fragmentShader
            .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = clamp(roughnessFactor * (1.0 + (kwH(vKwP * uKwS) - 0.5) * uKwR), 0.04, 1.0);')
            .replace('#include <normal_fragment_maps>', [
              '#include <normal_fragment_maps>',
              '{ vec3 kp = vKwP * uKwS; float kh = kwH(kp);',
              '  float kpix = length(dFdx(kp)) + length(dFdy(kp)); float kfade = 1.0 - smoothstep(0.35, 0.9, kpix);',
              '  vec3 sx = normalize(dFdx(-vViewPosition)); vec3 sy = normalize(dFdy(-vViewPosition)); vec3 n0 = normal;',
              '  vec3 r1 = cross(sy, n0); vec3 r2 = cross(n0, sx); float det = dot(sx, r1);',
              '  vec3 grad = sign(det) * (dFdx(kh) * r1 + dFdy(kh) * r2) * uKwA * kfade;',
              '  normal = normalize(abs(det) * n0 - grad); }'
            ].join('\n'));
        };
        mat.customProgramCacheKey = function () { return (prevKey ? prevKey.call(this) : '') + '|' + cleProg; };
        mat.userData = mat.userData || {}; mat.userData.kwAtelier = { micro: true };
        mat.needsUpdate = true; n++;
        ctx.defaire.push(function () { mat.onBeforeCompile = prevOBC || function () { }; mat.customProgramCacheKey = prevKey || function () { return ''; }; if (mat.userData) mat.userData.kwAtelier = null; mat.needsUpdate = true; });
      });
    });
    return { fait: n > 0, materiaux: n, ignores: ignores, raison: n ? '' : 'aucune matière standard à modifier' };
  }

  /* ----------------------------------------------------------------- normales à angle de pli (maillage éclaté, chaque coin a sa normale) */
  function enNonIndexe(g) { return g.index ? g.toNonIndexed() : g.clone(); }
  function lisserNormales(T, racine, o, ctx) {
    o = o || {}; var cosPli = Math.cos((o.angle || 38) * Math.PI / 180), R = recolter(racine, 120000), bx = R.nSom ? boite(R.pos) : { diag: 1 }, q = 1 / (bx.diag * 1e-5), n = 0;
    maillagesDe(racine).forEach(function (m) {
      var g0 = m.geometry; if (g0.userData && g0.userData.kwLisse) return;
      if (triDe(g0) * 3 > 90000) return;
      var g = enNonIndexe(g0), pos = g.attributes.position, nT = pos.count / 3, fn = new Float32Array(nT * 3), aire = new Float32Array(nT), groupes = {}, cles = new Array(pos.count);
      for (var t = 0; t < nT; t++) {
        var a = t * 3, b = a + 1, c = a + 2, ux = pos.getX(b) - pos.getX(a), uy = pos.getY(b) - pos.getY(a), uz = pos.getZ(b) - pos.getZ(a), vx = pos.getX(c) - pos.getX(a), vy = pos.getY(c) - pos.getY(a), vz = pos.getZ(c) - pos.getZ(a);
        var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
        fn[t * 3] = nx / l; fn[t * 3 + 1] = ny / l; fn[t * 3 + 2] = nz / l; aire[t] = l;
        for (var k = 0; k < 3; k++) { var kk = cle(pos.getX(a + k), pos.getY(a + k), pos.getZ(a + k), q); cles[a + k] = kk; (groupes[kk] || (groupes[kk] = [])).push(t); }
      }
      var nor = new Float32Array(pos.count * 3);
      for (var i = 0; i < pos.count; i++) {
        var ft = Math.floor(i / 3), gl = groupes[cles[i]], sx = 0, sy = 0, sz = 0;
        for (var j = 0; j < gl.length; j++) { var f = gl[j], d = fn[f * 3] * fn[ft * 3] + fn[f * 3 + 1] * fn[ft * 3 + 1] + fn[f * 3 + 2] * fn[ft * 3 + 2]; if (d >= cosPli) { sx += fn[f * 3] * aire[f]; sy += fn[f * 3 + 1] * aire[f]; sz += fn[f * 3 + 2] * aire[f]; } }
        var ln = Math.hypot(sx, sy, sz) || 1; nor[i * 3] = sx / ln; nor[i * 3 + 1] = sy / ln; nor[i * 3 + 2] = sz / ln;
      }
      g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.userData = { kwIsole: true, kwLisse: true };
      m.geometry = g; n++; ctx.defaire.push(function () { m.geometry = g0; g.dispose(); });
    });
    return { fait: n > 0, maillages: n };
  }

  /* ----------------------------------------------------------------- subdivision de Phong (Boubekeur et Alexa) : arêtes vives gardées droites */
  function subdiviserGeo(T, g0, alpha, plafondTri, diag) {
    var g = enNonIndexe(g0); if (!g.attributes.normal) g.computeVertexNormals();
    var noms = Object.keys(g.attributes), tous = noms.every(function (nm) { return g.attributes[nm].array instanceof Float32Array && !g.attributes[nm].isInterleavedBufferAttribute; });
    if (!tous) return null;
    var nT = g.attributes.position.count / 3; if (nT * 4 > plafondTri) return null;
    var pos = g.attributes.position, nor = g.attributes.normal, q = 1 / (diag * 1e-5), arete = {}, dur = {};
    var P = function (i) { return [pos.getX(i), pos.getY(i), pos.getZ(i)]; }, N = function (i) { return [nor.getX(i), nor.getY(i), nor.getZ(i)]; };
    var kEdge = function (i, j) { var a = cle(pos.getX(i), pos.getY(i), pos.getZ(i), q), b = cle(pos.getX(j), pos.getY(j), pos.getZ(j), q); return a < b ? a + '|' + b : b + '|' + a; };
    for (var t = 0; t < nT; t++) for (var e = 0; e < 3; e++) {
      var i = t * 3 + e, j = t * 3 + (e + 1) % 3, kk = kEdge(i, j), ka = cle(pos.getX(i), pos.getY(i), pos.getZ(i), q), kb = cle(pos.getX(j), pos.getY(j), pos.getZ(j), q), ni = N(i), nj = N(j);
      var cur = ka < kb ? [ni, nj] : [nj, ni], pr = arete[kk];
      if (!pr) arete[kk] = cur; else if (pr[0][0] * cur[0][0] + pr[0][1] * cur[0][1] + pr[0][2] * cur[0][2] < 0.995 || pr[1][0] * cur[1][0] + pr[1][1] * cur[1][1] + pr[1][2] * cur[1][2] < 0.995) dur[kk] = true;
    }
    var out = {}; noms.forEach(function (nm) { out[nm] = []; });
    var push = function (idx) { noms.forEach(function (nm) { var a = g.attributes[nm], s = a.itemSize; for (var c = 0; c < s; c++) out[nm].push(idx[nm][c]); }); };
    var coin = function (i) { var o = {}; noms.forEach(function (nm) { var a = g.attributes[nm], r = []; for (var c = 0; c < a.itemSize; c++) r.push(a.array[i * a.itemSize + c]); o[nm] = r; }); return o; };
    var milieu = function (i, j) {
      var A = coin(i), B = coin(j), o = {}; noms.forEach(function (nm) { o[nm] = A[nm].map(function (v, c) { return (v + B[nm][c]) / 2; }); });
      var nn = o.normal, l = Math.hypot(nn[0], nn[1], nn[2]) || 1; o.normal = [nn[0] / l, nn[1] / l, nn[2] / l];
      if (!dur[kEdge(i, j)]) {
        var pi = P(i), pj = P(j), ni = N(i), nj = N(j), lin = o.position;
        var proj = function (p0, n0) { var d = (lin[0] - p0[0]) * n0[0] + (lin[1] - p0[1]) * n0[1] + (lin[2] - p0[2]) * n0[2]; return [lin[0] - d * n0[0], lin[1] - d * n0[1], lin[2] - d * n0[2]]; };
        var a = proj(pi, ni), b = proj(pj, nj);
        o.position = [lin[0] + alpha * ((a[0] + b[0]) / 2 - lin[0]), lin[1] + alpha * ((a[1] + b[1]) / 2 - lin[1]), lin[2] + alpha * ((a[2] + b[2]) / 2 - lin[2])];
      }
      return o;
    };
    for (var f = 0; f < nT; f++) {
      var c0 = f * 3, c1 = c0 + 1, c2 = c0 + 2, A = coin(c0), B = coin(c1), C = coin(c2), m01 = milieu(c0, c1), m12 = milieu(c1, c2), m20 = milieu(c2, c0);
      [A, m01, m20, m01, B, m12, m20, m12, C, m01, m12, m20].forEach(push);
    }
    var ng = new T.BufferGeometry(); noms.forEach(function (nm) { var a = g.attributes[nm]; ng.setAttribute(nm, new T.BufferAttribute(Float32Array.from(out[nm]), a.itemSize, a.normalized)); });
    ng.userData = { kwIsole: true }; return ng;
  }
  function subdiviser(T, racine, o, ctx) {
    o = o || {}; var niveaux = o.niveaux || 1, alpha = o.alpha == null ? 0.65 : o.alpha, R = recolter(racine, 120000), bx = R.nSom ? boite(R.pos) : { diag: 1 }, plafond = o.plafond || budget(o.role || 'principal').tri;
    var total = maillagesDe(racine).reduce(function (s, m) { return s + triDe(m.geometry); }, 0), n = 0, ignores = 0;
    for (var pas = 0; pas < niveaux; pas++) {
      if (total * 4 > plafond) break;
      var apres = 0;
      maillagesDe(racine).forEach(function (m) {
        var g0 = m.geometry, ng = subdiviserGeo(T, g0, alpha, plafond, bx.diag);
        if (!ng) { ignores++; apres += triDe(g0); return; }
        m.geometry = ng; apres += triDe(ng); n++; ctx.defaire.push(function () { m.geometry = g0; ng.dispose(); });
      });
      total = apres;
    }
    return { fait: n > 0, maillages: n, ignores: ignores, triangles: total };
  }

  /* ----------------------------------------------------------------- instancing, fusion, niveaux de détail */
  function instancier(T, racine, o, ctx) {
    o = o || {}; var groupes = {}, ms = maillagesDe(racine).filter(function (m) { return !m.isInstancedMesh && !m.isSkinnedMesh && !Array.isArray(m.material); });
    ms.forEach(function (m) { var k = m.geometry.uuid + '|' + m.material.uuid; (groupes[k] || (groupes[k] = [])).push(m); });
    var gagne = 0, crees = 0, rng = alea((o.graine | 0) + 5);
    Object.keys(groupes).forEach(function (k) {
      var l = groupes[k]; if (l.length < 3) return;
      var im = new T.InstancedMesh(l[0].geometry, l[0].material, l.length), tmp = new T.Color(), parents = [];
      l.forEach(function (m, i) {
        var e = new T.Matrix4().fromArray(relative(racine, m)); im.setMatrixAt(i, e);
        if (o.variation !== false) { var v = rng.a(0.88, 1.1); tmp.setRGB(v * rng.a(0.97, 1.03), v, v * rng.a(0.97, 1.03)); im.setColorAt(i, tmp); }
        parents.push([m, m.parent]);
      });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      parents.forEach(function (pp) { if (pp[1]) pp[1].remove(pp[0]); });
      racine.add(im); gagne += l.length - 1; crees++;
      ctx.defaire.push(function () { racine.remove(im); parents.forEach(function (pp) { if (pp[1]) pp[1].add(pp[0]); }); });
    });
    return { fait: crees > 0, groupes: crees, appelsGagnes: gagne };
  }
  /* fusion des maillages statiques de même matière : renvoie un NOUVEL objet, l'original ne bouge pas */
  function regrouper(T, racine) {
    var ms = maillagesDe(racine).filter(function (m) { return !m.isInstancedMesh && !m.isSkinnedMesh && !Array.isArray(m.material) && !(m.userData && m.userData.noMerge); }), grp = {}, resultat = new T.Group();
    ms.forEach(function (m) { (grp[m.material.uuid] || (grp[m.material.uuid] = [])).push(m); });
    var avant = ms.length, apres = 0;
    Object.keys(grp).forEach(function (k) {
      var l = grp[k], noms = null;
      l.forEach(function (m) { var an = Object.keys(m.geometry.attributes).filter(function (nm) { var a = m.geometry.attributes[nm]; return a.array instanceof Float32Array && !a.isInterleavedBufferAttribute; }); noms = noms ? noms.filter(function (x) { return an.indexOf(x) >= 0 && m.geometry.attributes[x].itemSize === l[0].geometry.attributes[x].itemSize; }) : an; });
      if (!noms || noms.indexOf('position') < 0) return;
      var tabs = {}, ind = [], base = 0; noms.forEach(function (nm) { tabs[nm] = []; });
      l.forEach(function (m) {
        var g = m.geometry, e = relative(racine, m), tmp = [0, 0, 0], cnt = g.attributes.position.count;
        noms.forEach(function (nm) {
          var a = g.attributes[nm], s = a.itemSize;
          for (var i = 0; i < cnt; i++) {
            if (nm === 'position') { applique(e, a.getX(i), a.getY(i), a.getZ(i), tmp); tabs[nm].push(tmp[0], tmp[1], tmp[2]); }
            else if (nm === 'normal') { var x = a.getX(i), y = a.getY(i), z = a.getZ(i), nx = e[0] * x + e[4] * y + e[8] * z, ny = e[1] * x + e[5] * y + e[9] * z, nz = e[2] * x + e[6] * y + e[10] * z, ln = Math.hypot(nx, ny, nz) || 1; tabs[nm].push(nx / ln, ny / ln, nz / ln); }
            else for (var c = 0; c < s; c++) tabs[nm].push(a.array[i * s + c]);
          }
        });
        if (g.index) for (var k = 0; k < g.index.count; k++) ind.push(base + g.index.getX(k)); else for (var j = 0; j < cnt; j++) ind.push(base + j);
        base += cnt;
      });
      var ng = new T.BufferGeometry(); noms.forEach(function (nm) { ng.setAttribute(nm, new T.BufferAttribute(Float32Array.from(tabs[nm]), l[0].geometry.attributes[nm].itemSize)); });
      ng.setIndex(new T.BufferAttribute(base > 65535 ? Uint32Array.from(ind) : Uint16Array.from(ind), 1));
      var nm0 = new T.Mesh(ng, l[0].material); nm0.castShadow = l[0].castShadow; nm0.receiveShadow = l[0].receiveShadow; resultat.add(nm0); apres++;
    });
    maillagesDe(racine).filter(function (m) { return ms.indexOf(m) < 0; }).forEach(function (m) { var c = m.clone(); var e = new T.Matrix4().fromArray(relative(racine, m)); e.decompose(c.position, c.quaternion, c.scale); resultat.add(c); apres++; });
    return { objet: resultat, avant: avant, apres: apres, appelsGagnes: avant - apres };
  }
  /* simplification par regroupement de sommets : on cherche la taille de case qui donne la part de triangles voulue */
  function simplifierGeo(T, g0, part) {
    var pos = g0.attributes.position, n = pos.count, nT = triDe(g0), cible = Math.max(8, Math.round(nT * part)), noms = Object.keys(g0.attributes).filter(function (nm) { var a = g0.attributes[nm]; return a.array instanceof Float32Array && !a.isInterleavedBufferAttribute; });
    var mn = [1e30, 1e30, 1e30], mx = [-1e30, -1e30, -1e30];
    for (var i = 0; i < n; i++) for (var a = 0; a < 3; a++) { var v = a === 0 ? pos.getX(i) : a === 1 ? pos.getY(i) : pos.getZ(i); if (v < mn[a]) mn[a] = v; if (v > mx[a]) mx[a] = v; }
    var ext = Math.max(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) || 1, lo = ext / 400, hi = ext / 2, meilleur = null;
    var essai = function (cell) {
      var cl = {}, rep = new Int32Array(n), nc = 0, somme = [], cpt = [];
      for (var i2 = 0; i2 < n; i2++) {
        var k = Math.floor((pos.getX(i2) - mn[0]) / cell) + '_' + Math.floor((pos.getY(i2) - mn[1]) / cell) + '_' + Math.floor((pos.getZ(i2) - mn[2]) / cell);
        if (cl[k] === undefined) { cl[k] = nc++; somme.push(null); cpt.push(0); } rep[i2] = cl[k];
      }
      var tris = [], vus = {};
      for (var t = 0; t < nT; t++) {
        var A = rep[g0.index ? g0.index.getX(t * 3) : t * 3], B = rep[g0.index ? g0.index.getX(t * 3 + 1) : t * 3 + 1], C = rep[g0.index ? g0.index.getX(t * 3 + 2) : t * 3 + 2];
        if (A === B || B === C || A === C) continue; var key = [A, B, C].sort(function (x, y) { return x - y; }).join('_'); if (vus[key]) continue; vus[key] = 1; tris.push(A, B, C);
      }
      return { rep: rep, nc: nc, tris: tris };
    };
    for (var it = 0; it < 9; it++) {
      var mid = (lo + hi) / 2, r = essai(mid);
      if (r.tris.length / 3 > cible) lo = mid; else hi = mid;
      if (!meilleur || Math.abs(r.tris.length / 3 - cible) < Math.abs(meilleur.tris.length / 3 - cible)) meilleur = r;
    }
    var r2 = meilleur, ng = new T.BufferGeometry();
    noms.forEach(function (nm) {
      var a = g0.attributes[nm], s = a.itemSize, acc = new Float32Array(r2.nc * s), c = new Float32Array(r2.nc);
      for (var i3 = 0; i3 < n; i3++) { var G = r2.rep[i3]; for (var d = 0; d < s; d++) acc[G * s + d] += a.array[i3 * s + d]; c[G]++; }
      for (var G2 = 0; G2 < r2.nc; G2++) for (var d2 = 0; d2 < s; d2++) acc[G2 * s + d2] /= c[G2] || 1;
      if (nm === 'normal') for (var G3 = 0; G3 < r2.nc; G3++) { var l = Math.hypot(acc[G3 * 3], acc[G3 * 3 + 1], acc[G3 * 3 + 2]) || 1; acc[G3 * 3] /= l; acc[G3 * 3 + 1] /= l; acc[G3 * 3 + 2] /= l; }
      ng.setAttribute(nm, new T.BufferAttribute(acc, s, a.normalized));
    });
    ng.setIndex(new T.BufferAttribute(r2.nc > 65535 ? Uint32Array.from(r2.tris) : Uint16Array.from(r2.tris), 1)); return ng;
  }
  function lod(T, racine, o) {
    o = o || {}; var parts = o.parts || [0.5, 0.18], R = recolter(racine, 200000), bx = R.nSom ? boite(R.pos) : { diag: 1 };
    var L = new T.LOD(), rayon = bx.diag / 2, dists = o.distances || [0, rayon * 7, rayon * 18];
    racine.updateWorldMatrix(true, false);
    var niveau0 = racine.clone(); niveau0.position.set(0, 0, 0); niveau0.rotation.set(0, 0, 0); niveau0.scale.set(1, 1, 1); L.addLevel(niveau0, dists[0]);
    parts.forEach(function (pt, i) {
      var cp = racine.clone(); cp.position.set(0, 0, 0); cp.rotation.set(0, 0, 0); cp.scale.set(1, 1, 1);
      var cache = {}; cp.traverse(function (x) { if ((x.isMesh) && !x.isInstancedMesh && x.geometry && x.geometry.attributes.position && !x.isSkinnedMesh) { var g = x.geometry; if (!cache[g.uuid]) cache[g.uuid] = triDe(g) > 24 ? simplifierGeo(T, g, pt) : g; x.geometry = cache[g.uuid]; } });
      L.addLevel(cp, dists[i + 1] == null ? dists[dists.length - 1] * (i + 2) : dists[i + 1]);
    });
    L.position.copy(racine.position); L.quaternion.copy(racine.quaternion); L.scale.copy(racine.scale);
    return L;
  }

  /* ===================================================================== FABRICATION : recettes d'objets détaillés */
  function anneau(T, rings, segs) {   /* sphère indexée, pôles uniques, couture soudée */
    var dirs = [], idx = [], i, j;
    dirs.push([0, 1, 0]);
    for (i = 1; i < rings; i++) { var th = Math.PI * i / rings; for (j = 0; j < segs; j++) { var ph = 2 * Math.PI * j / segs; dirs.push([Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)]); } }
    dirs.push([0, -1, 0]);
    var bas = dirs.length - 1;
    for (j = 0; j < segs; j++) idx.push(0, 1 + (j + 1) % segs, 1 + j);
    for (i = 0; i < rings - 2; i++) for (j = 0; j < segs; j++) { var a = 1 + i * segs + j, b = 1 + i * segs + (j + 1) % segs, c = 1 + (i + 1) * segs + j, d = 1 + (i + 1) * segs + (j + 1) % segs; idx.push(a, b, c, b, d, c); }
    for (j = 0; j < segs; j++) idx.push(bas, 1 + (rings - 2) * segs + j, 1 + (rings - 2) * segs + (j + 1) % segs);
    return { dirs: dirs, idx: idx };
  }
  function geoDepuis(T, pos, col, idx) {
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Float32Array.from(pos), 3)); g.setAttribute('color', new T.BufferAttribute(Float32Array.from(col), 3));
    g.setIndex(new T.BufferAttribute(pos.length / 3 > 65535 ? Uint32Array.from(idx) : Uint16Array.from(idx), 1)); g.computeVertexNormals(); return g;
  }
  function matVertex(T, rugosite, metal, double) { return new T.MeshStandardMaterial({ vertexColors: true, roughness: rugosite, metalness: metal || 0, side: double ? T.DoubleSide : T.FrontSide }); }

  var FIDELITE_LETCHI = 0.4;   /* part des couleurs mesurées sur la fiche (0 = recette d'origine) */
  function couleursCles(sujet) { var b = biblio(), f = b && b.trouver(sujet); return f && f.couleursCles || null; }
  var RECETTES = {
    letchi: {
      nom: 'Letchi', defaut: [{ rings: 22, segs: 30, cellules: 4.2, relief: 0.05 }, { rings: 34, segs: 46, cellules: 5, relief: 0.058 }, { rings: 50, segs: 68, cellules: 5.6, relief: 0.065 }], role: 'principal',
      grille: function () { var g = []; [[22, 30], [34, 46], [50, 68], [64, 88]].forEach(function (rs) { [4.2, 5.6].forEach(function (c) { [0.05, 0.07].forEach(function (r) { g.push({ rings: rs[0], segs: rs[1], cellules: c, relief: r }); }); }); }); return g; },
      construire: function (T, P, graine) {
        var R = alea(graine * 977 + 3), A = anneau(T, P.rings, P.segs), pos = [], col = [], rayon = 0.5, ov = R.a(1.04, 1.14), s0 = graine * 31 + 7;
        var rouge = hexLin('#b3201e'), rouge2 = hexLin('#d83a2c'), rose = hexLin('#e98a6a'), vert = hexLin('#a9a63e'), sillon = hexLin('#e7b27a');
        /* fidélité à la fiche : les couleurs de la peau mesurées sur les photos de référence (fiche « letchi-rouge ») prennent la place d'une part (0 à 1) des couleurs de la recette */
        var fid = P.fidelite == null ? FIDELITE_LETCHI : borne(+P.fidelite, 0, 1), cles = fid > 0 ? couleursCles('letchi-rouge') : null;
        if (cles) { rouge = melange(rouge, hexLin(cles.milieu), fid); rouge2 = melange(rouge2, hexLin(cles.claire), fid); sillon = melange(sillon, hexLin(cles.sillon), fid); }
        A.dirs.forEach(function (d) {
          var u = P.cellules, w = worley(d[0] * u + s0, d[1] * u * ov + s0, d[2] * u + s0, s0), f1 = w.f1, f2 = w.f2, id = w.id;
          var rainure = lisse(Math.min(1, Math.max(0, (f2 - f1) / 0.13))), pic = Math.pow(Math.max(0, 1 - f1 * 2.6), 2.5);   /* plaques à dessus plat, petit pic au centre, sillons fins */
          var h = 1 + P.relief * 0.45 * pic - P.relief * 1.0 * (1 - rainure);
          pos.push(d[0] * rayon * h, d[1] * rayon * h * ov, d[2] * rayon * h);
          var c = melange(rouge, rouge2, borne(id * 0.9 + (1 - f1) * 0.3, 0, 1));
          c = melange(c, sillon, (1 - rainure) * 0.55);                              /* le fond des sillons est plus clair, comme la vraie peau */
          c = melange(c, rose, borne((d[1] - 0.15) * 0.35, 0, 0.4));
          c = melange(c, vert, borne((d[1] - 0.72) * 3.2, 0, 0.75));                  /* le haut tire sur le vert jaune près de la queue */
          var k = 0.9 + 0.2 * id; col.push(c[0] * k, c[1] * k, c[2] * k);
        });
        var g = geoDepuis(T, pos, col, A.idx), corps = new T.Mesh(g, matVertex(T, 0.5, 0, false)), groupe = new T.Group(); groupe.add(corps);
        /* la queue : tube court et courbe, avec un petit renflement */
        var seg = 6, rad = 6, tp = [], tc = [], ti = [], brun = hexLin('#6c4a2c'), brun2 = hexLin('#4a331e'), hauteur = rayon * ov * 1.0;
        for (var i = 0; i <= seg; i++) {
          var tt = i / seg, cx = Math.sin(tt * 1.4) * 0.05, cy = hauteur - 0.02 + tt * 0.17, cz = Math.cos(tt * 1.1) * 0.012, r = 0.030 * (1 - tt * 0.35) + (i === 0 ? 0.02 : 0);
          for (var j = 0; j < rad; j++) { var ph = 2 * Math.PI * j / rad; tp.push(cx + Math.cos(ph) * r, cy, cz + Math.sin(ph) * r); var cc = melange(brun, brun2, tt); tc.push(cc[0], cc[1], cc[2]); }
        }
        for (var s = 0; s < seg; s++) for (var q = 0; q < rad; q++) { var a = s * rad + q, b = s * rad + (q + 1) % rad, c2 = (s + 1) * rad + q, d2 = (s + 1) * rad + (q + 1) % rad; ti.push(a, b, c2, b, d2, c2); }
        groupe.add(new T.Mesh(geoDepuis(T, tp, tc, ti), matVertex(T, 0.85, 0, false)));
        /* une petite feuille en lame, nervure au milieu */
        var fp = [], fc = [], fi = [], vf = hexLin('#2f6b2a'), vf2 = hexLin('#5b9a38'), lg = 0.34, la = 0.11, nl = 8;
        for (var m = 0; m <= nl; m++) {
          var t2 = m / nl, w2 = la * Math.sin(Math.PI * Math.pow(t2, 0.8)), x = 0.07 + t2 * lg * 0.8, y = hauteur + 0.12 + Math.sin(t2 * 2.1) * 0.1 - t2 * t2 * 0.12;
          [[-1, 0.0], [0, 0.012], [1, 0.0]].forEach(function (pp) { fp.push(x, y, pp[0] * w2); var cf = melange(vf, vf2, 1 - Math.abs(pp[0])); fc.push(cf[0] * (0.85 + 0.2 * t2), cf[1] * (0.85 + 0.2 * t2), cf[2]); });
        }
        for (var m2 = 0; m2 < nl; m2++) for (var e = 0; e < 2; e++) { var a2 = m2 * 3 + e, b2 = a2 + 1, c3 = a2 + 3, d3 = a2 + 4; fi.push(a2, b2, c3, b2, d3, c3); }
        var feuille = new T.Mesh(geoDepuis(T, fp, fc, fi), matVertex(T, 0.55, 0, true)); feuille.userData.noMerge = false; groupe.add(feuille);
        return groupe;
      }
    },
    caillou: {
      nom: 'Rocher de lave', defaut: [{ detail: 7, octaves: 3, relief: 0.3, mousse: 0.5 }, { detail: 11, octaves: 4, relief: 0.32, mousse: 0.5 }, { detail: 15, octaves: 5, relief: 0.34, mousse: 0.6 }], role: 'decor',
      grille: function () { var g = []; [4, 5, 7, 9, 12, 15, 19].forEach(function (d) { [3, 5].forEach(function (o) { [0.3, 0.4].forEach(function (r) { g.push({ detail: d, octaves: o, relief: r, mousse: 0.5 }); }); }); }); return g; },   /* triangles = 20 (detail + 1)² */
      construire: function (T, P, graine) {
        var R = alea(graine * 613 + 9), ico = new T.IcosahedronGeometry(1, P.detail), p0 = ico.attributes.position, cles = {}, pos = [], idx = [];
        for (var i = 0; i < p0.count; i++) { var k = cle(p0.getX(i), p0.getY(i), p0.getZ(i), 1e4); if (cles[k] === undefined) { cles[k] = pos.length / 3; pos.push(p0.getX(i), p0.getY(i), p0.getZ(i)); } idx.push(cles[k]); }
        ico.dispose();
        var sx = R.a(0.9, 1.25), sy = R.a(0.62, 0.85), sz = R.a(0.85, 1.15), s0 = graine * 53 + 2, col = [], gris = hexLin('#3c3834'), gris2 = hexLin('#5b524a'), rouille = hexLin('#6b4a36'), mousse = hexLin('#4f7a2c'), mousse2 = hexLin('#7a9a3a'), p = [];
        for (var v = 0; v < pos.length; v += 3) {
          var x = pos[v], y = pos[v + 1], z = pos[v + 2], l = fbm3(x * 1.2 + s0, y * 1.2, z * 1.2, s0, 2), crete = 1 - Math.abs(fbm3(x * 2.6 + s0, y * 2.6, z * 2.6, s0 + 7, P.octaves) * 2 - 1), grain = fbm3(x * 9 + s0, y * 9, z * 9, s0 + 13, 2);
          var strate = Math.sin(y * 17 + l * 5) * 0.012, cassure = Math.max(0, x * 0.55 + z * 0.35 + y * 0.2 - (0.62 + 0.1 * l)), h = 1 + P.relief * (l - 0.5) + P.relief * 0.55 * crete * crete + 0.035 * (grain - 0.5) + strate - 0.55 * cassure;
          p.push(x * sx * h, y * sy * h, z * sz * h);
        }
        var g0 = geoDepuis(T, p, new Array(p.length).fill(1), idx), nor = g0.attributes.normal;
        for (var q = 0; q < p.length / 3; q++) {
          var ny = nor.getY(q), gx = p[q * 3], gz = p[q * 3 + 2], gy = p[q * 3 + 1], b = fbm3(gx * 5 + s0, gy * 5, gz * 5, s0 + 21, 3), c = melange(gris, gris2, b);
          c = melange(c, rouille, borne((fbm3(gx * 2 + 4, gy * 2, gz * 2, s0 + 31, 2) - 0.55) * 3, 0, 0.5));
          var surface = borne((ny - 0.45) * 3, 0, 1) * borne((fbm3(gx * 4 + 9, gy * 4, gz * 4, s0 + 41, 3) - (0.62 - P.mousse * 0.3)) * 6, 0, 1);
          c = melange(c, melange(mousse, mousse2, b), surface * 0.9); col.push(c[0], c[1], c[2]);
        }
        g0.setAttribute('color', new T.BufferAttribute(Float32Array.from(col), 3));
        return new T.Mesh(g0, matVertex(T, 0.93, 0, false));
      }
    },
    jarre: {
      nom: 'Jarre de terre cuite', defaut: [{ profil: 26, segs: 28, bande: 0.5 }, { profil: 44, segs: 48, bande: 0.6 }, { profil: 64, segs: 72, bande: 0.7 }], role: 'principal',
      grille: function () { var g = []; [[26, 28], [44, 48], [64, 72], [90, 96]].forEach(function (ps) { [0.4, 0.8].forEach(function (b) { g.push({ profil: ps[0], segs: ps[1], bande: b }); }); }); return g; },
      construire: function (T, P, graine) {
        var R = alea(graine * 389 + 5), s0 = graine * 19 + 3, hauteur = R.a(0.9, 1.15), ventre = R.a(0.42, 0.52), col_ = R.a(0.2, 0.28), levre = col_ + R.a(0.03, 0.06);
        /* profil extérieur puis intérieur : un vrai récipient creux, au bord arrondi */
        var ext = [], N = P.profil;
        for (var i = 0; i <= N; i++) {
          var t = i / N, y = t * hauteur, r;
          if (t < 0.06) r = ventre * (0.55 + 0.07 * (t / 0.06)); else if (t < 0.62) r = ventre * (0.62 + 0.38 * Math.sin(((t - 0.06) / 0.56) * Math.PI * 0.5)) * (1 + 0.05 * Math.sin(t * 9)); else r = ventre * Math.max(col_ / ventre, 1 - (t - 0.62) / 0.38 * (1 - col_ / ventre) * 1.25);
          if (t > 0.9) r = Math.max(r, col_ + (levre - col_) * lisse((t - 0.9) / 0.1));
          ext.push([Math.max(0.02, r), y]);
        }
        var prof = [[0.0, 0.0]].concat(ext), top = ext[ext.length - 1], epais = 0.03;
        for (var j = 1; j <= 5; j++) { var a = Math.PI * j / 6; prof.push([top[0] - epais * 0.5 + Math.cos(a) * epais * 0.5, top[1] + Math.sin(a) * 0.016]); }
        for (var k = N; k >= 2; k--) { var q = ext[k]; prof.push([Math.max(0.01, q[0] - epais), q[1] - 0.012]); }
        prof.push([0.0, ext[2][1] + 0.02]);
        var pos = [], col = [], idx = [], S = P.segs, terre = hexLin('#b4532f'), terre2 = hexLin('#8e3d24'), creme = hexLin('#e7cfa2'), suie = hexLin('#3c2a20');
        for (var pi = 0; pi < prof.length; pi++) {
          for (var sj = 0; sj < S; sj++) {
            var ph = 2 * Math.PI * sj / S, y2 = prof[pi][1], r2 = prof[pi][0] * (1 + 0.014 * (fbm3(Math.cos(ph) * 2 + s0, y2 * 3, Math.sin(ph) * 2, s0, 2) - 0.5) * 2);
            pos.push(Math.cos(ph) * r2, y2 - hauteur / 2, Math.sin(ph) * r2);
            var ty = y2 / hauteur, band = 0.5 + 0.5 * Math.sin(ty * 38 + fbm3(Math.cos(ph), ty * 4, Math.sin(ph), s0 + 2, 2) * 4), c = melange(terre, terre2, band * P.bande * 0.6 + fbm3(Math.cos(ph) * 3 + s0, ty * 5, Math.sin(ph) * 3, s0 + 9, 3) * 0.5);
            var epaule = borne(1 - Math.abs(ty - 0.7) * 7, 0, 1) * (0.7 + 0.3 * Math.sin(ph * 3 + s0)); c = melange(c, creme, epaule * 0.85);
            var fond = borne((0.12 - ty) * 5, 0, 1); c = melange(c, suie, fond * 0.5); col.push(c[0], c[1], c[2]);
          }
        }
        for (var a2 = 0; a2 < prof.length - 1; a2++) for (var b2 = 0; b2 < S; b2++) { var i0 = a2 * S + b2, i1 = a2 * S + (b2 + 1) % S, i2 = (a2 + 1) * S + b2, i3 = (a2 + 1) * S + (b2 + 1) % S; idx.push(i0, i2, i1, i1, i2, i3); }
        var g = geoDepuis(T, pos, col, idx), mat = matVertex(T, 0.78, 0, true); return new T.Mesh(g, mat);
      }
    }
  };

  /* ===================================================================== les réglages appris à l'entraînement */
  function apprisGlobaux() {
    var base = global.KwFX_ATELIER_APPRIS || { recettes: {} };
    var perso = lire('kwfx-atelier-appris', null);
    return { base: base, perso: perso };
  }
  function reglage(id, qualite) {
    var r = RECETTES[id], ap = apprisGlobaux(), q = borne(qualite | 0, 0, 2);
    var p = ap.perso && ap.perso.recettes && ap.perso.recettes[id] && ap.perso.recettes[id][q] || ap.base.recettes && ap.base.recettes[id] && ap.base.recettes[id][q] || null;
    return Object.assign({}, r.defaut[q], p && p.parametres || {});
  }

  /* ===================================================================== l'Atelier */
  function Atelier(ia, o) {
    o = o || {};
    this.ia = ia || null; this.opt = o; this.T = o.THREE || global.THREE || (ia && ia.fx && ia.fx.THREE) || null; this.renderer = o.renderer || (ia && ia.opt && ia.opt.renderer) || null;
    this.qualite = o.qualite == null || o.qualite === 'auto' ? (mobile() ? 1 : 2) : borne(o.qualite | 0, 0, 2);
    var self = this;
    if (this.T) this.pret = Promise.resolve(this.T);
    else {
      try { this.pret = (new Function('return import("three")'))().then(function (m) { self.T = m; return m; }, function () { return null; }); }
      catch (e) { this.pret = Promise.resolve(null); }
    }
  }
  var P = Atelier.prototype;
  P._T = function () { if (!this.T) throw new Error('Atelier : donnez THREE (ia.atelier({ THREE })) ou attendez at.pret'); return this.T; };
  P.inspecter = function (obj, o) { return inspecter(obj, o); };
  P.savoir = function () { return SAVOIR.slice(); };
  P.recettes = function () { return Object.keys(RECETTES).map(function (id) { return { id: id, nom: RECETTES[id].nom, role: RECETTES[id].role, reglages: [0, 1, 2].map(function (q) { return reglage(id, q); }) }; }); };
  /* ---------- références : l'Atelier lit la fiche du sujet avant de dessiner (module iakwfx « Références ») ---------- */
  var SUJETS_RECETTE = { letchi: 'letchi-rouge' };
  var SUJETS_ARBRE = { manguier: 'manguier', vacoa: 'vacoa', tamarin: 'tamarin-des-hauts' };
  function sujetDe(id, param, o) {
    if (o && o.sujet) return o.sujet;
    if (id === 'arbre' && param && SUJETS_ARBRE[param.type]) return SUJETS_ARBRE[param.type];
    return SUJETS_RECETTE[id] || null;
  }
  function biblio() { var R = (global.KwFX && (global.KwFX.references || (global.KwFX.iakwfx && global.KwFX.iakwfx.references))) || null; return R && R.creer ? R.creer({ fetch: null, charger: false }) : null; }
  /* reference(sujet) : { statut: 'fiche' | 'sans-fiche' | 'module-absent' | 'sans-sujet', fiche, resume } ; jamais d'invention */
  P.reference = function (sujet) {
    if (!sujet) return { statut: 'sans-sujet', sujet: null, fiche: null };
    var b = biblio(); if (!b) return { statut: 'module-absent', sujet: sujet, fiche: null };
    var f = b.trouver(sujet);
    if (!f || !f.images || !f.images.length) return { statut: 'sans-fiche', sujet: sujet, fiche: null };
    return { statut: 'fiche', sujet: sujet, fiche: f, resume: { nom: f.nom, images: f.images.length, copiables: f.copiables, releves: f.releves, details: f.details.slice(), detailsStatut: f.detailsStatut, mesures: f.images.filter(function (i) { return i.mesure; }).map(function (i) { return { photo: i.titre, couleurs: i.mesure }; }), sources: f.images.map(function (i) { return { url: i.url, auteur: i.auteur, licence: i.licenceTexte, mode: i.decision.mode }; }) } };
  };
  P.porte = function (obj, o) {
    var r = inspecter(obj, o), seuil = (o && o.seuil) || 75, ok = !r.bloquants.length && r.score >= seuil;
    var ref = obj && obj.userData && obj.userData.kwReference || null;
    return { ok: ok, reference: ref ? ref.statut : 'non-lue', rapport: r, message: ok ? 'Objet prêt pour le jeu : ' + r.score + '/100.' : r.bloquants.length ? 'Porte fermée : ' + r.bloquants[0] : 'Objet à enrichir : ' + r.score + '/100 (il faut ' + seuil + '). ' + (r.plan[0] ? r.plan[0].texte : '') };
  };
  function operation(nom, fn) {
    return function (obj, o) {
      var ctx = { defaire: [] }, res;
      try { res = fn(this._T(), obj, o || {}, ctx); } catch (e) { ctx.defaire.reverse().forEach(function (f) { essaye(f); }); throw e; }
      res = res || {}; res.defaire = function () { ctx.defaire.slice().reverse().forEach(function (f) { essaye(f); }); ctx.defaire.length = 0; };
      return res;
    };
  }
  P.occlusion = operation('occlusion', function (T, obj, o, ctx) { isoler(obj, ctx); preparerCouleurs(T, obj, ctx); return occlusion(T, obj, o, ctx); });
  P.varier = operation('varier', function (T, obj, o, ctx) { isoler(obj, ctx); preparerCouleurs(T, obj, ctx); return varier(T, obj, o, ctx); });
  P.usure = operation('usure', function (T, obj, o, ctx) { isoler(obj, ctx); preparerCouleurs(T, obj, ctx); return usure(T, obj, o, ctx); });
  P.lisserNormales = operation('lisserNormales', function (T, obj, o, ctx) { return lisserNormales(T, obj, o, ctx); });
  P.subdiviser = operation('subdiviser', function (T, obj, o, ctx) { return subdiviser(T, obj, o, ctx); });
  P.instancier = operation('instancier', function (T, obj, o, ctx) { return instancier(T, obj, o, ctx); });
  P.microRelief = function (obj, o) { var self = this, ctx = { defaire: [] }, res = microRelief(this._T(), obj, this.renderer, o || {}, ctx); res.defaire = function () { ctx.defaire.slice().reverse().forEach(function (f) { essaye(f); }); ctx.defaire.length = 0; }; return res; };
  P.regrouper = function (obj) { return regrouper(this._T(), obj); };
  P.lod = function (obj, o) { return lod(this._T(), obj, o); };
  /* l'enrichissement complet, dans l'ordre qui marche : normales, forme, couleurs, occlusion, usure, shader */
  P.enrichir = function (obj, o) {
    o = o || {}; var T = this._T(), self = this, ctx = { defaire: [] }, fait = [], notes = [], role = o.role || 'principal', bud = budget(role);
    var avant = inspecter(obj, { role: role }), niveau = o.niveau == null || o.niveau === 'auto' ? (mobile() ? 1 : 2) : borne(o.niveau | 0, 0, 2);
    var tente = function (nom, f) { try { var r = f(); if (r && r.fait) fait.push({ etape: nom, detail: r }); else if (r && r.raison) notes.push(nom + ' : ' + r.raison); } catch (e) { notes.push(nom + ' a échoué : ' + (e && e.message)); } };
    isoler(obj, ctx);
    if (niveau >= 1 && avant.details.reliefDoux < 0.2 && avant.triangles <= bud.tri * 0.5) tente('lisserNormales', function () { return lisserNormales(T, obj, { angle: o.angle }, ctx); });
    if (niveau >= 2 && avant.triangles * 4 <= bud.tri * 0.9 && avant.points.echelles < 15 && o.subdiviser !== false) tente('subdiviser', function () { return subdiviser(T, obj, { niveaux: 1, role: role, alpha: o.alpha }, ctx); });
    preparerCouleurs(T, obj, ctx);
    tente('varier', function () { return varier(T, obj, { graine: o.graine, lent: niveau >= 2 ? 0.13 : 0.09 }, ctx); });
    tente('occlusion', function () { return occlusion(T, obj, { force: niveau >= 2 ? 0.9 : 0.75, rayons: niveau >= 2 ? 16 : 10, resolution: niveau >= 2 ? 44 : 32 }, ctx); });
    if (niveau >= 1) tente('usure', function () { return usure(T, obj, {}, ctx); });
    if (niveau >= 2 && o.microRelief !== false) tente('microRelief', function () { return microRelief(T, obj, self.renderer, { echelle: o.echelleRelief, force: o.forceRelief }, ctx); });
    obj.userData.kwAtelier = Object.assign(obj.userData.kwAtelier || {}, { niveau: niveau });
    var apres = inspecter(obj, { role: role });
    return { avant: avant, apres: apres, gain: apres.score - avant.score, fait: fait, notes: notes, niveau: niveau, defaire: function () { ctx.defaire.slice().reverse().forEach(function (f) { essaye(f); }); ctx.defaire.length = 0; } };
  };
  P.fabriquer = function (id, o) {
    o = o || {}; var rec = RECETTES[id]; if (!rec) throw new Error('Atelier : recette inconnue « ' + id + ' » (' + Object.keys(RECETTES).join(', ') + ')');
    var T = this._T(), q = o.qualite == null ? this.qualite : borne(o.qualite | 0, 0, 2), param = Object.assign(reglage(id, q), o.reglages || {}), graine = o.graine == null ? 1 : o.graine;
    if (o.fidelite != null) param.fidelite = o.fidelite;
    var ref = this.reference(sujetDe(id, param, o));   /* la fiche est lue AVANT de dessiner */
    var obj = rec.construire(T, param, graine); obj.name = id;
    obj.userData.kwReference = ref.fiche ? { statut: ref.statut, sujet: ref.sujet, resume: ref.resume } : { statut: ref.statut, sujet: ref.sujet, note: ref.statut === 'sans-fiche' ? 'Dessiné sans fiche de référence : documenter le sujet (KwFX.references.creer().chercher).' : ref.statut === 'module-absent' ? 'Module Références non chargé.' : 'Sujet non précisé.' }; obj.userData.kwRecette = { id: id, graine: graine, qualite: q, reglages: param };
    if (o.taille && o.taille !== 1) obj.scale.multiplyScalar(o.taille);
    if (o.position) obj.position.fromArray(o.position);
    var rep = null; if (o.enrichir !== false) rep = this.enrichir(obj, { role: rec.role, niveau: o.niveau == null ? (q === 0 ? 1 : 2) : o.niveau, graine: graine });   /* la qualité décide du niveau, comme à l'entraînement */
    obj.userData.kwRapport = rep;
    return obj;
  };
  P.auditerScene = function (scene, o) {
    o = o || {}; var self = this, liste = [], tri = 0, appels = 0;
    (scene.children || []).forEach(function (c) {
      if (!maillagesDe(c).length) return; var r = inspecter(c, { role: o.role || 'decor' });
      liste.push({ nom: c.name || c.type, score: r.score, verdict: r.verdict, triangles: r.triangles, appels: r.appels, plan: r.plan.slice(0, 2).map(function (p) { return p.texte; }) });
      tri += r.triangles; appels += r.appels;
    });
    var rendu = this.renderer && this.renderer.info && this.renderer.info.render ? { appels: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles } : null;
    liste.sort(function (a, b) { return (b.triangles / 1000 + (100 - b.score)) - (a.triangles / 1000 + (100 - a.score)); });
    var msgs = []; if (tri > BUDGET_SCENE.tri * (mobile() ? 0.6 : 1)) msgs.push('La scène dépasse le budget de ' + Math.round(BUDGET_SCENE.tri * (mobile() ? 0.6 : 1)) + ' triangles (' + tri + ').');
    if (appels > BUDGET_SCENE.appels * (mobile() ? 0.6 : 1)) msgs.push('Trop d\'appels de dessin dans la scène (' + appels + ').');
    return { objets: liste, triangles: tri, appels: appels, rendu: rendu, budget: BUDGET_SCENE, alertes: msgs };
  };

  /* ===================================================================== L'ENTRAÎNEMENT : chercher les meilleurs réglages sous le budget
     Pour chaque recette et chaque niveau de qualité (0 léger, 1 moyen, 2 beau), on fabrique l'objet avec chaque réglage de la grille, sur plusieurs graines,
     on le fait noter par l'inspecteur et on garde le meilleur qui respecte le budget de triangles et un temps de fabrication raisonnable. */
  P.entrainer = function (o) {
    o = o || {}; var self = this, T = this._T(), graines = o.graines || [1, 2, 3], msMax = o.msMax || (mobile() ? 250 : 450), recettes = o.recettes || Object.keys(RECETTES), res = { version: VERSION, date: new Date().toISOString().slice(0, 10), appareil: mobile() ? 'mobile' : 'ordinateur', recettes: {}, journal: [] };
    var taches = []; recettes.forEach(function (id) { [0, 1, 2].forEach(function (q) { taches.push([id, q]); }); });
    return taches.reduce(function (chaine, tq) {
      return chaine.then(function () {
        var id = tq[0], q = tq[1], rec = RECETTES[id], bud = budget(rec.role), plafond = bud.tri * [0.12, 0.35, 1][q], meilleur = null, essais = 0;
        rec.grille().forEach(function (par) {
          var scores = [], tris = [], ms = [], ok = true;
          graines.forEach(function (gr) {
            var t0 = maintenant(), obj = rec.construire(T, par, gr), rep = self.enrichir(obj, { role: rec.role, niveau: q === 0 ? 1 : 2, graine: gr }), dt = maintenant() - t0;
            scores.push(rep.apres.score); tris.push(rep.apres.triangles); ms.push(dt); if (rep.apres.bloquants.length) ok = false;
            rep.defaire(); obj.traverse(function (x) { if (x.geometry) x.geometry.dispose(); });
          });
          essais++;
          var m = function (a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; };
          var c = { parametres: par, score: arrondi(m(scores), 1), triangles: Math.round(m(tris)), ms: Math.round(m(ms)) };
          if (!ok || c.triangles > plafond || c.ms > msMax) { res.journal.push(id + ' q' + q + ' écarté ' + JSON.stringify(par) + ' : ' + (c.triangles > plafond ? 'triangles ' + c.triangles + ' > ' + Math.round(plafond) : c.ms > msMax ? 'trop lent ' + c.ms + ' ms' : 'bloquant')); return; }
          if (!meilleur || c.score > meilleur.score + 0.2 || (Math.abs(c.score - meilleur.score) <= 0.2 && c.triangles < meilleur.triangles)) meilleur = c;
        });
        if (meilleur) { (res.recettes[id] = res.recettes[id] || {})[q] = meilleur; }
        res.journal.push(id + ' q' + q + ' : ' + (meilleur ? 'retenu ' + JSON.stringify(meilleur.parametres) + ' score ' + meilleur.score + ', ' + meilleur.triangles + ' triangles, ' + meilleur.ms + ' ms' : 'aucun réglage ne tient dans le budget') + ' (' + essais + ' essais)');
        return new Promise(function (ok) { setTimeout(ok, 0); });
      });
    }, Promise.resolve()).then(function () { if (o.garder !== false) ecrire('kwfx-atelier-appris', res); return res; });
  };
  P.oublierEntrainement = function () { try { global.localStorage.removeItem('kwfx-atelier-appris'); } catch (e) { /* rien */ } };

  /* ===================================================================== branchement */
  function creer(o, ia) { return new Atelier(ia || null, o || {}); }
  var API = {
    version: VERSION, creer: creer, budgets: ROLES, budgetScene: BUDGET_SCENE, savoir: SAVOIR, seuilsEchelle: SEUILS_ECHELLE,
    recettes: function () { return Object.keys(RECETTES); },
    ajouterRecette: function (id, def) { if (!id || !def || RECETTES[id] || typeof def.construire !== 'function' || !def.defaut) return false; RECETTES[id] = def; return true; },   /* d'autres modules (la flore) enseignent de nouvelles recettes */
    inspecter: inspecter,
    fiche: function (sujet) { var b = biblio(); return b && sujet ? b.trouver(sujet) : null; },   /* la fiche de référence d'un sujet (null si absente) : la flore y lit couleurs et forme mesurées */
    apprendre: function (e) {
      if (!e || !e.id || !e.titre || SAVOIR.some(function (s) { return s.id === e.id; })) return false;
      var s = { id: e.id, titre: e.titre, source: e.source || 'enseigné', principe: e.principe || '', gain: borne(+e.gain || 1, 1, 3), action: e.action || null, conseil: e.conseil || '', appris: true };
      SAVOIR.push(s); APPRIS_ENSEIGNES.push(s); ecrire('kwfx-atelier-apprises', APPRIS_ENSEIGNES); return true;
    },
    oublier: function (id) {
      var i = SAVOIR.findIndex(function (s) { return s.id === id && s.appris; }); if (i < 0) return false;
      SAVOIR.splice(i, 1); APPRIS_ENSEIGNES = APPRIS_ENSEIGNES.filter(function (e) { return e.id !== id; }); ecrire('kwfx-atelier-apprises', APPRIS_ENSEIGNES); return true;
    },
    outils: { alea: alea, bruit3: bruit3, fbm3: fbm3, worley: worley, hexLin: hexLin }
  };
  KwFX.atelier = API;
  if (IA && IA.PROTO) {
    IA.atelier = API;
    IA.PROTO.atelier = function (o) { if (this._atelier) { if (o) for (var k in o) this._atelier.opt[k] = o[k]; if (o && o.THREE) this._atelier.T = o.THREE; return this._atelier; } this._atelier = new Atelier(this, o || {}); return this._atelier; };
  }
  /* ?atelier=1 : l'Atelier se prépare tout seul (THREE vient du plan d'import de la page quand il existe) ; kwatelier.pret donne THREE */
  if (/[?&]atelier=1/.test(global.location && global.location.search || '') || essaye(function () { return global.localStorage.getItem('kwfx-atelier') === '1'; }, false)) {
    var ia0 = global.kwiakwfx || (KwFX._derniere && KwFX._derniere._iakwfx) || null;
    global.kwatelier = ia0 && ia0.atelier ? ia0.atelier({}) : creer({}, null);
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
