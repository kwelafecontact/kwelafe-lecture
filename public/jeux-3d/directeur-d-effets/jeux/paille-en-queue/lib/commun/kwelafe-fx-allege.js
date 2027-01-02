/*!
 * KwFX Allégé 1.1 : ne dessiner que ce que la caméra voit. © Kwélafé Production (2026)
 *
 * Mesuré le 28 décembre 2026 sur une vraie carte graphique : l'étang du Directeur envoyait dix millions de triangles par image, dont la
 * plus grande part derrière la caméra, puis une seconde fois pour les ombres. three.js écarte un objet hors de l'image, mais pas les
 * exemplaires d'un InstancedMesh : une forêt de 9 000 plantes part en entier dès qu'une seule est visible.
 *
 *   const V = KwFX_ALLEGE.brancher({ THREE, renderer, scene });    // une fois ; KwFX_CHAINE le fait toute seule
 *   V.etat()        // { lots, exemplaires, montres, triangles, gagnes }
 *   V.liberer()
 *   mesh.userData.kwAllege = false;     // ne pas toucher à ce lot (positions décidées dans le shader, gl_InstanceID...)
 *
 *   const O = KwFX_ALLEGE.ombres(renderer);   // la carte d'ombres une image sur deux
 *   O.avant(); renderer.render(scene, camera); O.apres();   // O.refaire() après un changement d'heure ou de décor
 *
 *   KwFX_ALLEGE.veiller(scene);      // ce qui est caché dort : le processeur ne recalcule plus sa place à chaque image
 *   KwFX_ALLEGE.veiller(scene).etat() // { enfants, dorment }
 *
 * L'image ne change pas : un exemplaire n'est écarté que s'il est entièrement hors du cadre, avec une marge pour le vent. Les ombres
 * gardent tous les exemplaires, même ceux qu'on ne voit pas. Un lot que le jeu réécrit à chaque image est laissé tel quel.
 * « ?allege=0 » coupe tout. Rien ne se règle selon l'appareil. Calcul du cadre pur, testé sous Node.
 */
(function (global) {
  'use strict';
  if (global.KwFX_ALLEGE) return;
  var VERSION = '1.1', MIN_EX = 4, MIN_TRI = 3000, CAMERAS = 3, MARGE = 1.35;
  function param(n) { try { var m = new RegExp('[?&]' + n + '=([^&]*)').exec((global.location && global.location.search) || ''); return m ? m[1] : null; } catch (e) { return null; } }
  function voulu() { return param('allege') !== '0'; }

  /* ---- calcul pur : six plans tirés de la matrice (projection x vue x lot), normalisés dans le repère du lot ---- */
  function plans(m, out) {
    out = out || new Float32Array(24);
    for (var i = 0; i < 6; i++) {
      var s = i & 1 ? -1 : 1, r = i >> 1, a = m[3] + s * m[r], b = m[7] + s * m[4 + r], c = m[11] + s * m[8 + r], d = m[15] + s * m[12 + r], l = Math.sqrt(a * a + b * b + c * c);
      if (l < 1e-12) { a = b = c = 0; d = 1; l = 1; }                          /* plan lointain à l'infini : il n'écarte rien */
      out[i * 4] = a / l; out[i * 4 + 1] = b / l; out[i * 4 + 2] = c / l; out[i * 4 + 3] = d / l;
    }
    return out;
  }
  /* boules : [x, y, z, rayon] par exemplaire ; rend le nombre gardé, leurs numéros dans « garde » */
  function trier(boules, n, P, jeu, garde) {
    var k = 0;
    for (var i = 0; i < n; i++) {
      var o = i * 4, x = boules[o], y = boules[o + 1], z = boules[o + 2], r = -(boules[o + 3] + jeu), ok = true;
      for (var p = 0; p < 24; p += 4) if (P[p] * x + P[p + 1] * y + P[p + 2] * z + P[p + 3] < r) { ok = false; break; }
      if (ok) garde[k++] = i;
    }
    return k;
  }
  /* la boule de chaque exemplaire, d'après sa matrice et la boule de la forme */
  function boulesDe(mat, n, c, r, out) {
    out = out && out.length >= n * 4 ? out : new Float32Array(n * 4);
    for (var i = 0; i < n; i++) {
      var o = i * 16, q = i * 4, a = mat[o], b = mat[o + 1], d = mat[o + 2], e = mat[o + 4], f = mat[o + 5], g = mat[o + 6], h = mat[o + 8], j = mat[o + 9], k = mat[o + 10];
      out[q] = a * c[0] + e * c[1] + h * c[2] + mat[o + 12]; out[q + 1] = b * c[0] + f * c[1] + j * c[2] + mat[o + 13]; out[q + 2] = d * c[0] + g * c[1] + k * c[2] + mat[o + 14];
      out[q + 3] = r * Math.sqrt(Math.max(a * a + b * b + d * d, e * e + f * f + g * g, h * h + j * j + k * k));
    }
    return out;
  }

  var branches = typeof WeakMap === 'function' ? new WeakMap() : null, derniere = null;
  function brancher(o) {
    o = o || {}; var T = o.THREE, scene = o.scene;
    if (!voulu() || !T || !scene || !branches) return null;
    if (branches.has(scene)) return branches.get(scene);
    var lots = new Map(), pile = [], M = new T.Matrix4(), PV = new T.Matrix4(), P = new Float32Array(24), S = { lots: 0, exemplaires: 0, montres: 0, triangles: 0, gagnes: 0 }, avantH = scene.onBeforeRender, apresH = scene.onAfterRender, tour = 0, mort = false;

    function bon(m) {
      if (!m.isInstancedMesh || !m.visible || m.count < MIN_EX || (m.userData && m.userData.kwAllege === false) || m.morphTexture) return false;
      var g = m.geometry; if (!g || !g.attributes || !g.attributes.position) return false;
      var t = (g.index ? g.index.count : g.attributes.position.count) / 3 * m.count; return t >= MIN_TRI;
    }
    function fiche(m) {
      var F = lots.get(m); if (F) return F;
      var g = m.geometry, propres = Object.keys(g.attributes).some(function (k) { return g.attributes[k].isInstancedBufferAttribute; });
      F = { m: m, laisse: propres, vif: 0, v: -1, n: -1, src: null, plein: -1, cams: new Map(), boules: null, jeu: 0, tri: 0, ombreA: null, ombreB: null };
      /* pendant la carte d'ombres, le lot reprend tous ses exemplaires : une plante hors du cadre peut y jeter son ombre */
      var av = m.onBeforeShadow, ap = m.onAfterShadow, rd = m.onBeforeRender, tenu = null;
      /* le lot entier est-il déjà chez la carte graphique ? three.js ne l'y envoie que lorsqu'il le dessine */
      F.passe = function () { if (m.instanceMatrix === F.src) F.envoye = F.v; };
      F.dessin = function () { F.passe(); rd.apply(m, arguments); }; m.onBeforeRender = F.dessin;
      F.ombreA = function () { F.passe(); if (F.actif) { tenu = [m.instanceMatrix, m.instanceColor, m.count]; m.instanceMatrix = F.actif[0]; m.instanceColor = F.actif[1]; m.count = F.actif[2]; } av.apply(m, arguments); };
      F.ombreB = function () { ap.apply(m, arguments); if (tenu) { m.instanceMatrix = tenu[0]; m.instanceColor = tenu[1]; m.count = tenu[2]; tenu = null; } };
      F.rendre = function () { if (m.onBeforeRender === F.dessin) m.onBeforeRender = rd; if (m.onBeforeShadow === F.ombreA) m.onBeforeShadow = av; if (m.onAfterShadow === F.ombreB) m.onAfterShadow = ap; };
      m.onBeforeShadow = F.ombreA; m.onAfterShadow = F.ombreB; lots.set(m, F); return F;
    }
    /* rend vrai si le lot peut être trié à cette image */
    function pret(F) {
      var m = F.m, a = m.instanceMatrix, c = m.instanceColor, v = a.version + (c ? c.version * 1e-6 : 0), g = m.geometry;
      if (F.laisse) return false;
      if (F.src !== a || F.col !== c || F.v !== v || F.n !== m.count || F.g !== g) {
        /* le lot a changé : cette image part en entier, ce qui envoie aussi ses données à la carte graphique pour les ombres */
        if (F.src && tour - F.quand < 12) F.vif = Math.min(40, F.vif + 1); else F.vif = Math.max(0, F.vif - 1);
        F.src = a; F.col = c; F.v = v; F.n = m.count; F.g = g; F.quand = tour; F.boules = null; F.cams.clear(); return false;
      }
      if (F.envoye !== v) return false;
      if (F.vif > 3 && tour - F.quand < 60) return false;                        /* réécrit sans cesse : on n'y touche pas */
      if (!F.boules) {
        if (!g.boundingSphere) g.computeBoundingSphere(); var b = g.boundingSphere; if (!b || !(b.radius >= 0)) { F.laisse = true; return false; }
        if (m.frustumCulled && !m.boundingSphere) m.computeBoundingSphere();
        F.boules = boulesDe(a.array, m.count, [b.center.x, b.center.y, b.center.z], b.radius * MARGE); var s = 0; for (var i = 0; i < m.count; i++) s += F.boules[i * 4 + 3]; F.jeu = s / m.count * 0.5;
        F.tri = (g.index ? g.index.count : g.attributes.position.count) / 3;
      }
      return true;
    }
    function ecart(a, b) { var s = 0; for (var i = 0; i < 16; i++) { var d = Math.abs(a[i] - b[i]); if (d > s) s = d; } return s; }
    function vue(F, cam) {
      var m = F.m, C = F.cams.get(cam.uuid);
      if (!C) {
        if (F.cams.size >= CAMERAS) return null;
        var n = F.n; C = { mat: new T.InstancedBufferAttribute(new Float32Array(n * 16), 16), col: F.col ? new T.InstancedBufferAttribute(new F.col.array.constructor(n * F.col.itemSize), F.col.itemSize, F.col.normalized) : null, k: 0, de: null, garde: new Uint32Array(n) };
        C.mat.setUsage(T.DynamicDrawUsage); if (C.col) C.col.setUsage(T.DynamicDrawUsage); F.cams.set(cam.uuid, C);
      }
      M.multiplyMatrices(PV, m.matrixWorld);
      /* le léger tremblement de l'anti-crénelage temporel ne compte pas comme un mouvement ; la marge couvre l'écart */
      if (C.de && ecart(C.de, M.elements) < 2e-3) return C;
      C.de = Float64Array.from(M.elements); plans(M.elements, P);
      var k = trier(F.boules, F.n, P, F.jeu, C.garde), s = F.src.array, d = C.mat.array, i, j, q, o;
      for (i = 0; i < k; i++) { q = C.garde[i] * 16; o = i * 16; for (j = 0; j < 16; j++) d[o + j] = s[q + j]; }
      if (C.col) { var z = C.col.itemSize, sc = F.col.array, dc = C.col.array; for (i = 0; i < k; i++) { q = C.garde[i] * z; o = i * z; for (j = 0; j < z; j++) dc[o + j] = sc[q + j]; } }
      C.k = k;
      if (k) { C.mat.clearUpdateRanges(); C.mat.addUpdateRange(0, k * 16); C.mat.needsUpdate = true; if (C.col) { C.col.clearUpdateRanges(); C.col.addUpdateRange(0, k * C.col.itemSize); C.col.needsUpdate = true; } }
      return C;
    }
    function remettre(L) { for (var i = 0; i < L.length; i++) { var F = L[i], a = F.actif; if (!a) continue; F.m.instanceMatrix = a[0]; F.m.instanceColor = a[1]; F.m.count = a[2]; F.actif = null; } }
    function avant(r, s, cam) {
      avantH.apply(scene, arguments); var L = []; pile.push(L);
      if (mort || pile.length > 1 || cam.isArrayCamera) return;                  /* un rendu dans un rendu (miroir) : les lots gardent leur tri du moment, voir plus bas */
      tour++; PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); var e = { lots: 0, exemplaires: 0, montres: 0, triangles: 0, gagnes: 0 };
      scene.traverseVisible(function (m) {
        if (!m.isInstancedMesh || !cam.layers.test(m.layers) || !bon(m)) return;
        var F = fiche(m); if (!pret(F)) return; var C = vue(F, cam); if (!C) return;
        e.lots++; e.exemplaires += F.n; e.montres += C.k; e.triangles += C.k * F.tri; e.gagnes += (F.n - C.k) * F.tri;
        if (C.k === F.n) return;
        F.actif = [F.src, F.col, F.n]; m.instanceMatrix = C.mat; m.instanceColor = C.col; m.count = C.k; L.push(F);
      });
      S = e;
      if (tour % 600 === 0) lots.forEach(function (F, m) { var p = m; while (p.parent) p = p.parent; if (p !== scene) { F.rendre(); lots.delete(m); } });
    }
    function apres() { var L = pile.pop(); if (L) remettre(L); apresH.apply(scene, arguments); }
    scene.onBeforeRender = avant; scene.onAfterRender = apres;
    var V = {
      etat: function () { return { lots: S.lots, exemplaires: S.exemplaires, montres: S.montres, triangles: Math.round(S.triangles), gagnes: Math.round(S.gagnes) }; },
      /* pourquoi un lot n'est pas trié : pour les tests et les réglages */
      detail: function () { var l = []; scene.traverse(function (m) { if (!m.isInstancedMesh || !m.geometry.attributes.position) return; var F = lots.get(m), g = m.geometry, t = (g.index ? g.index.count : g.attributes.position.count) / 3; l.push({ nom: m.name, n: m.count, tri: Math.round(t * m.count), etat: !F ? 'petit ou caché' : F.laisse ? 'attributs propres' : F.vif > 3 ? 'réécrit' : F.envoye !== F.v ? 'pas encore envoyé' : 'trié' }); }); return l.sort(function (a, b) { return b.tri - a.tri; }); },
      liberer: function () { mort = true; pile.forEach(remettre); pile.length = 0; if (scene.onBeforeRender === avant) scene.onBeforeRender = avantH; if (scene.onAfterRender === apres) scene.onAfterRender = apresH; lots.forEach(function (F) { F.rendre(); }); lots.clear(); branches.delete(scene); }
    };
    branches.set(scene, V); derniere = V; return V;
  }

  /* ---- ce qui est caché dort ----
     three.js recalcule à chaque image la place de tous les objets de la scène, même cachés. Mesuré le 2 janvier 2027 sur un PC à RTX 5060,
     dans La tournée péi : 76 745 objets dont 75 842 cachés (les os des passants et des bêtes de tout le tour), 10,5 ms par image sur un seul
     coeur pendant que la carte graphique attendait. Un enfant direct de la scène qui est caché est sauté ; il est remis à jour à l'image où
     il reparaît, avant d'être dessiné. Un nouvel objet est calculé une première fois même caché. scene.updateMatrixWorld(true) met tout à jour. */
  function veiller(scene) {
    if (!scene || param('veille') === '0') return { etat: function () { return { enfants: scene ? scene.children.length : 0, dorment: 0 }; }, liberer: function () {} };
    if (scene.__kwVeille) return scene.__kwVeille;
    var vus = new WeakSet(), dorment = 0, propre = Object.prototype.hasOwnProperty.call(scene, 'updateMatrixWorld') ? scene.updateMatrixWorld : null;
    scene.updateMatrixWorld = function (force) {
      if (this.matrixAutoUpdate) this.updateMatrix();
      if (this.matrixWorldNeedsUpdate || force) { if (this.matrixWorldAutoUpdate === true) { if (this.parent) this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); else this.matrixWorld.copy(this.matrix); } this.matrixWorldNeedsUpdate = false; }
      var L = this.children, n = 0;
      for (var i = 0; i < L.length; i++) { var c = L[i]; if (!c.visible && !force && vus.has(c)) { n++; continue; } vus.add(c); c.updateMatrixWorld(true); }
      dorment = n;
    };
    return scene.__kwVeille = { etat: function () { return { enfants: scene.children.length, dorment: dorment }; }, liberer: function () { if (propre) scene.updateMatrixWorld = propre; else delete scene.updateMatrixWorld; delete scene.__kwVeille; } };
  }

  /* ---- la carte d'ombres une image sur deux ---- */
  function ombres(renderer, o) {
    o = o || {}; var sm = renderer && renderer.shadowMap, n = 0, der = 0, force = 4, tenu = null, sur = o.sur || 2, coupe = !voulu() || param('ombres2') === '0';
    var horloge = o.horloge || function () { return global.performance ? global.performance.now() : Date.now(); };
    return {
      /* rend vrai si la carte est refaite à cette image. Après une pause (rendu à la demande), elle l'est toujours. */
      avant: function () {
        if (!sm || coupe || sm.autoUpdate !== true) { tenu = null; return true; }
        var t = horloge(), refaire = force > 0 || t - der > 100 || ++n % sur === 0; der = t; if (force > 0) force--;
        tenu = true; sm.autoUpdate = false; if (refaire) sm.needsUpdate = true; return refaire;
      },
      apres: function () { if (tenu) { sm.autoUpdate = true; tenu = null; } },
      refaire: function () { force = 4; }
    };
  }

  var SAVOIR = {
    sujet: 'ne dessiner que ce que la caméra voit', version: VERSION, date: '2026-12-28', moduleNom: 'kwelafe-fx-allege.js',
    resume: 'three.js envoie tous les exemplaires d\'un InstancedMesh dès que le lot est visible. Trier chaque exemplaire contre le cadre, garder le lot entier pour la carte d\'ombres, et refaire cette carte une image sur deux enlève une grande part des triangles sans changer l\'image.',
    regles: ['Quand la carte graphique attend et que le jeu rame, compter les objets cachés de la scène : three.js les recalcule tous à chaque image, squelettes compris ; veiller(scene) les fait dormir.', 'Mesurer sur une vraie carte graphique (EXT_disjoint_timer_query_webgl2) avant et après : le rendu logiciel ne dit pas ce qui coûte.', 'Trier avec une marge : le vent et les vagues du shader déplacent la plante hors de sa boule.', 'Les ombres gardent tous les exemplaires.', 'Un lot dont le shader décide des places se marque userData.kwAllege = false.', 'Après un changement d\'heure ou de décor, refaire la carte d\'ombres.'],
    pieges: ['Échanger les données d\'un lot pendant les ombres sans les avoir envoyées une première fois en entier.', 'Prendre le tremblement de l\'anti-crénelage temporel pour un mouvement de caméra : tout est retrié à chaque image.', 'Une forme qui a ses propres attributs par exemplaire (iNage, teinte) : elle est laissée telle quelle.'],
    sources: ['three.js r187, src/renderers/WebGLRenderer.js, WebGLObjects.js et WebGLShadowMap.js (lus dans le dépôt)']
  };
  var API = { version: VERSION, voulu: voulu, plans: plans, trier: trier, boulesDe: boulesDe, brancher: brancher, veiller: veiller, ombres: ombres, detail: function () { return derniere ? derniere.detail() : []; }, etat: function () { return derniere ? derniere.etat() : null; }, savoir: SAVOIR };
  global.KwFX_ALLEGE = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
