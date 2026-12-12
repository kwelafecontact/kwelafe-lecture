/*!
 * KwFX Perf v1.0 « Performance » : les algorithmes libres qui rendent les jeux plus légers et plus vivants.
 * Kwélafé Production · kwelafeproduction.com
 *
 * Tout est écrit pour KwFX (aucune dépendance, aucune bibliothèque copiée). Les idées viennent d'algorithmes publics et libres :
 * bruit simplex (Gustavson, domaine public), curl noise (Bridson, Hourihan, Nordenstam 2007), échantillonnage de Poisson (Bridson 2007),
 * boids (Reynolds 1987) avec grille spatiale, pas de temps fixe (Fiedler), pools d'objets.
 *
 *   const P = KwFX_PERF;
 *   P.bruit(7).simplex2(x, y)                        // -1..1, même graine = même résultat
 *   P.curl2(x, y, t, graine)                         // vent sans divergence : { x, y }, ne forme ni puits ni source
 *   P.poisson({ largeur, hauteur, rayon, graine, accepte })   // points espacés d'au moins `rayon` : [[x, y], …]
 *   const T = P.troupeau({ n: 400, largeur, hauteur, graine })  // boids : T.maj(dt) ; T.px, T.py, T.vx, T.vy (Float32Array)
 *   const R = P.resolution({ min: .6, max: 1, cibleMs: 16.7, appliquer: e => … })  // R.image(dtMs) à chaque image
 *   P.lierRenderer(R, renderer) / P.lierCanvas(R, canvas, ctx)   // applique l'échelle au rendu
 *   const pas = P.pasFixe({ pas: 1/60, maj: dt => … }); pas.avancer(dtReel)   // physique identique sur tous les appareils
 *   const pool = P.pool(() => ({…}), o => {…}, 512); pool.prendre(); pool.rendre(o)
 *   const I = P.instancierParTuiles(THREE, { geometrie, materiau, instances, tuile: 40, distanceMax, geometrieLoin, distanceLoin }); I.maj(camera)
 *   const G = P.particulesGPU(THREE, { n: 20000, centre: [0, 0, 0], rayon: 6, hauteur: 3, couleur: 0xffe7a8 }); G.maj(tempsSecondes)
 *   P.installer({ THREE, renderer, cine, nom }) — résolution adaptative branchée en un appel (?perf=0 coupe, ?perf=1 la force, ?perf=0.8 la fixe)
 *
 * Non Stable. Les calculs sont vérifiés par node (tests/kwfx-perf.test.cjs) et le rendu par un banc en navigateur (rendu logiciel) :
 * aucune preuve de gain sur iPhone ou iPad tant que le banc (?banc=1) n'a pas été lancé sur l'appareil.
 * Avec KwFX Cinéma, c'est Cinéma qui gère l'échelle de rendu : ne pas empiler avec la résolution de ce module.
 */
(function (global) {
  'use strict';
  var VERSION = '1.0';

  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }

  // graine : mulberry32, petit générateur rapide et reproductible
  function hasard(graine) {
    var a = (graine == null ? 1 : graine) | 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ───────────── 1. Bruit simplex 2D et curl noise ───────────── */
  var F2 = 0.5 * (Math.sqrt(3) - 1), G2 = (3 - Math.sqrt(3)) / 6;
  var GRAD = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];

  function bruit(graine) {
    var rnd = hasard(graine), p = new Uint8Array(256), perm = new Uint8Array(512), i, j, t;
    for (i = 0; i < 256; i++) p[i] = i;
    for (i = 255; i > 0; i--) { j = Math.floor(rnd() * (i + 1)); t = p[i]; p[i] = p[j]; p[j] = t; }
    for (i = 0; i < 512; i++) perm[i] = p[i & 255];
    function simplex2(xin, yin) {
      var s = (xin + yin) * F2, ci = Math.floor(xin + s), cj = Math.floor(yin + s), tt = (ci + cj) * G2;
      var x0 = xin - (ci - tt), y0 = yin - (cj - tt), i1, j1;
      if (x0 > y0) { i1 = 1; j1 = 0; } else { i1 = 0; j1 = 1; }
      var x1 = x0 - i1 + G2, y1 = y0 - j1 + G2, x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2;
      var ii = ci & 255, jj = cj & 255;
      var g0 = GRAD[perm[ii + perm[jj]] & 7], g1 = GRAD[perm[ii + i1 + perm[jj + j1]] & 7], g2 = GRAD[perm[ii + 1 + perm[jj + 1]] & 7];
      var n0 = 0, n1 = 0, n2 = 0, t0 = 0.5 - x0 * x0 - y0 * y0, t1 = 0.5 - x1 * x1 - y1 * y1, t2 = 0.5 - x2 * x2 - y2 * y2;
      if (t0 > 0) { t0 *= t0; n0 = t0 * t0 * (g0[0] * x0 + g0[1] * y0); }
      if (t1 > 0) { t1 *= t1; n1 = t1 * t1 * (g1[0] * x1 + g1[1] * y1); }
      if (t2 > 0) { t2 *= t2; n2 = t2 * t2 * (g2[0] * x2 + g2[1] * y2); }
      return 70 * (n0 + n1 + n2);
    }
    // somme d'octaves : relief, nuages, vagues
    function fbm2(x, y, octaves, gain) {
      var a = 1, f = 1, s = 0, n = 0, o = octaves || 4, g = gain == null ? 0.5 : gain;
      for (var k = 0; k < o; k++) { s += a * simplex2(x * f, y * f); n += a; a *= g; f *= 2; }
      return s / n;
    }
    return { simplex2: simplex2, fbm2: fbm2, graine: graine == null ? 1 : graine };
  }

  var bruitCurl = {};
  function bruitPour(graine) { var k = graine == null ? 1 : graine; return bruitCurl[k] || (bruitCurl[k] = bruit(k)); }

  // potentiel qui évolue doucement dans le temps : mélange de deux champs, tourné de 0 à 2π (continu, sans saut)
  function potentiel(B, x, y, t) {
    var c = Math.cos(t * 0.35), s = Math.sin(t * 0.35);
    return c * B.fbm2(x, y, 2) + s * B.fbm2(x + 57.3, y + 91.7, 2);
  }
  // curl noise 2D : v = (∂ψ/∂y, −∂ψ/∂x). La divergence est nulle : la fumée, la poussière et les pétales tourbillonnent sans s'amasser.
  function curl2(x, y, t, graine, eps) {
    var B = bruitPour(graine), e = eps || 0.01, tt = t || 0;
    var dx = (potentiel(B, x + e, y, tt) - potentiel(B, x - e, y, tt)) / (2 * e);
    var dy = (potentiel(B, x, y + e, tt) - potentiel(B, x, y - e, tt)) / (2 * e);
    return { x: dy, y: -dx };
  }

  /* ───────────── 2. Échantillonnage de Poisson (Bridson) ───────────── */
  // Placement naturel : arbres, fleurs, rochers, cases. Jamais deux points plus proches que `rayon`, jamais d'alignement visible.
  function poisson(o) {
    var w = o.largeur, h = o.hauteur, r = o.rayon, k = o.essais || 30, rnd = hasard(o.graine), accepte = o.accepte || null, max = o.max || Infinity;
    if (!(w > 0 && h > 0 && r > 0)) return [];
    var cote = r / Math.SQRT2, cols = Math.ceil(w / cote), rows = Math.ceil(h / cote), grille = new Int32Array(cols * rows).fill(-1);
    var pts = [], actifs = [], r2 = r * r;
    function libre(x, y) {
      if (x < 0 || y < 0 || x >= w || y >= h) return false;
      var gx = Math.floor(x / cote), gy = Math.floor(y / cote);
      for (var j = Math.max(0, gy - 2); j <= Math.min(rows - 1, gy + 2); j++) for (var i = Math.max(0, gx - 2); i <= Math.min(cols - 1, gx + 2); i++) {
        var q = grille[j * cols + i]; if (q < 0) continue;
        var dx = pts[q][0] - x, dy = pts[q][1] - y; if (dx * dx + dy * dy < r2) return false;
      }
      return true;
    }
    function ajouter(x, y) { pts.push([x, y]); actifs.push(pts.length - 1); grille[Math.floor(y / cote) * cols + Math.floor(x / cote)] = pts.length - 1; }
    // plusieurs points de départ si une zone interdite coupe le terrain en morceaux
    for (var essaiDepart = 0; essaiDepart < 40 && !pts.length; essaiDepart++) { var sx = rnd() * w, sy = rnd() * h; if ((!accepte || accepte(sx, sy)) && libre(sx, sy)) ajouter(sx, sy); }
    while (actifs.length && pts.length < max) {
      var ia = Math.floor(rnd() * actifs.length), p = pts[actifs[ia]], trouve = false;
      for (var n = 0; n < k; n++) {
        var a = rnd() * Math.PI * 2, d = r * (1 + rnd()), x = p[0] + Math.cos(a) * d, y = p[1] + Math.sin(a) * d;
        if ((!accepte || accepte(x, y)) && libre(x, y)) { ajouter(x, y); trouve = true; break; }
      }
      if (!trouve) { actifs[ia] = actifs[actifs.length - 1]; actifs.pop(); }
    }
    return pts;
  }

  /* ───────────── 3. Grille spatiale et boids ───────────── */
  // Retrouver les voisins d'un point sans comparer tous les éléments entre eux : n éléments coûtent n × quelques voisins au lieu de n².
  function grilleSpatiale(largeur, hauteur, cote, capacite) {
    var cols = Math.max(1, Math.ceil(largeur / cote)), rows = Math.max(1, Math.ceil(hauteur / cote));
    var tete = new Int32Array(cols * rows).fill(-1), suiv = new Int32Array(capacite);
    function cell(v, n) { var c = Math.floor(v / cote); return c < 0 ? 0 : c >= n ? n - 1 : c; }
    return {
      vider: function () { tete.fill(-1); },
      inserer: function (i, x, y) { var c = cell(y, rows) * cols + cell(x, cols); suiv[i] = tete[c]; tete[c] = i; },
      requete: function (x, y, r, fn) {
        var x0 = cell(x - r, cols), x1 = cell(x + r, cols), y0 = cell(y - r, rows), y1 = cell(y + r, rows);
        for (var cy = y0; cy <= y1; cy++) for (var cx = x0; cx <= x1; cx++) for (var i = tete[cy * cols + cx]; i >= 0; i = suiv[i]) fn(i);
      },
      cols: cols, rows: rows, cote: cote
    };
  }

  // Troupeau : paille-en-queue, poissons, papillons, pétrels, moustiques. Séparation, alignement, cohésion, bords doux, point d'attraction facultatif.
  function troupeau(o) {
    var n = o.n | 0, W = o.largeur, H = o.hauteur, rnd = hasard(o.graine);
    var vmax = o.vitesseMax || Math.min(W, H) * 0.12, vmin = o.vitesseMin != null ? o.vitesseMin : vmax * 0.4;
    var rv = o.rayonVoisin || Math.min(W, H) * 0.07, rs = o.rayonSeparation || rv * 0.4, marge = o.marge != null ? o.marge : Math.min(W, H) * 0.08;
    var ws = o.poidsSeparation != null ? o.poidsSeparation : 1.6, wa = o.poidsAlignement != null ? o.poidsAlignement : 1.0, wc = o.poidsCohesion != null ? o.poidsCohesion : 0.7;
    var utiliserGrille = o.grille !== false;
    var px = new Float32Array(n), py = new Float32Array(n), vx = new Float32Array(n), vy = new Float32Array(n), ax = new Float32Array(n), ay = new Float32Array(n);
    for (var i = 0; i < n; i++) { px[i] = rnd() * W; py[i] = rnd() * H; var a = rnd() * 6.2832, v = vmin + rnd() * (vmax - vmin); vx[i] = Math.cos(a) * v; vy[i] = Math.sin(a) * v; }
    var G = utiliserGrille ? grilleSpatiale(W, H, rv, n) : null, attraction = o.attraction || null, comparaisons = 0;

    function voisin(i, j, S) {
      if (j === i) return;
      var dx = px[j] - px[i], dy = py[j] - py[i], d2 = dx * dx + dy * dy; comparaisons++;
      if (d2 >= rv * rv || d2 === 0) return;
      S.nb++; S.mx += vx[j]; S.my += vy[j]; S.cx += px[j]; S.cy += py[j];
      if (d2 < rs * rs) { var d = Math.sqrt(d2), f = (rs - d) / rs; S.sx -= dx / d * f; S.sy -= dy / d * f; }
    }
    var S = { nb: 0, mx: 0, my: 0, cx: 0, cy: 0, sx: 0, sy: 0 };
    function maj(dt) {
      dt = borne(dt, 0, 0.05); if (!dt) return;
      comparaisons = 0;
      if (G) { G.vider(); for (var i = 0; i < n; i++) G.inserer(i, px[i], py[i]); }
      for (var i = 0; i < n; i++) {
        S.nb = S.mx = S.my = S.cx = S.cy = S.sx = S.sy = 0;
        if (G) G.requete(px[i], py[i], rv, function (j) { voisin(i, j, S); });
        else for (var j = 0; j < n; j++) voisin(i, j, S);
        var fx = S.sx * ws * vmax, fy = S.sy * ws * vmax;
        if (S.nb) {
          fx += (S.mx / S.nb - vx[i]) * wa + (S.cx / S.nb - px[i]) / rv * vmax * wc * 0.5;
          fy += (S.my / S.nb - vy[i]) * wa + (S.cy / S.nb - py[i]) / rv * vmax * wc * 0.5;
        }
        // bords : virage doux, jamais de rebond sec
        if (px[i] < marge) fx += (marge - px[i]) / marge * vmax * 2; else if (px[i] > W - marge) fx -= (px[i] - (W - marge)) / marge * vmax * 2;
        if (py[i] < marge) fy += (marge - py[i]) / marge * vmax * 2; else if (py[i] > H - marge) fy -= (py[i] - (H - marge)) / marge * vmax * 2;
        if (attraction) { var tx = attraction.x - px[i], ty = attraction.y - py[i], td = Math.hypot(tx, ty) || 1; fx += tx / td * (attraction.force || 1) * vmax * 0.5; fy += ty / td * (attraction.force || 1) * vmax * 0.5; }
        ax[i] = fx; ay[i] = fy;
      }
      for (var k = 0; k < n; k++) {
        vx[k] += ax[k] * dt; vy[k] += ay[k] * dt;
        var sp = Math.hypot(vx[k], vy[k]) || 1, cible = borne(sp, vmin, vmax);
        vx[k] *= cible / sp; vy[k] *= cible / sp;
        px[k] = borne(px[k] + vx[k] * dt, 0, W); py[k] = borne(py[k] + vy[k] * dt, 0, H);
      }
    }
    return { n: n, px: px, py: py, vx: vx, vy: vy, maj: maj, attirer: function (x, y, force) { attraction = x == null ? null : { x: x, y: y, force: force == null ? 1 : force }; }, comparaisons: function () { return comparaisons; }, vitesseMax: vmax, rayonVoisin: rv, rayonSeparation: rs };
  }

  /* ───────────── 4. Résolution dynamique ───────────── */
  // Baisse vite quand le jeu est lent, remonte lentement quand il est à l'aise, se verrouille si elle oscille.
  // L'échelle est un coefficient de la définition (1 = pleine, 0.7 = environ la moitié des pixels).
  function resolution(o) {
    o = o || {};
    var min = o.min != null ? o.min : 0.6, max = o.max != null ? o.max : 1, pas = o.pas || 0.1, cible = o.cibleMs || 16.7;
    var tolDescente = o.tolDescente || 1.25, tolMontee = o.tolMontee || 0.8, delaiBaisse = o.delaiBaisseMs || 1200, delaiHausse = o.delaiHausseMs || 9000;
    var fixe = o.fixe != null ? borne(o.fixe, min, max) : null, appliquer = o.appliquer || function () {};
    var E = { echelle: fixe != null ? fixe : (o.depart != null ? borne(o.depart, min, max) : max), ema: cible, lent: 0, calme: 0, baisses: [], rebonds: [], derniereBaisse: null, derniereHausse: null, verrou: false, plafond: max, horloge: 0, images: 0 };
    var API_R = null;
    function appliquerTout(e) { appliquer(e); if (API_R && API_R.lier) API_R.lier(e); }
    appliquer(E.echelle);
    function regler(e) { e = Math.round(borne(e, min, E.plafond) * 100) / 100; if (e !== E.echelle) { E.echelle = e; appliquerTout(e); } }
    function image(dtMs) {
      if (!(dtMs > 0) || dtMs > 250) return E.echelle;             // onglet en pause, chargement : on n'apprend rien de cette image
      E.horloge += dtMs; E.images++;
      E.ema += (dtMs - E.ema) * 0.08;
      if (fixe != null) return E.echelle;
      if (E.ema > cible * tolDescente) { E.lent += dtMs; E.calme = 0; } else if (E.ema < cible * tolMontee) { E.calme += dtMs; E.lent = Math.max(0, E.lent - dtMs); } else { E.lent = Math.max(0, E.lent - dtMs); E.calme = Math.max(0, E.calme - dtMs); }
      if (E.lent > delaiBaisse && E.echelle > min + 1e-9) {
        // une baisse juste après une remontée est un aller-retour : deux allers-retours en une minute verrouillent le plafond
        var rebond = E.derniereHausse != null && E.horloge - E.derniereHausse < 25000;
        regler(E.echelle - pas); E.lent = 0; E.calme = 0; E.ema = cible; E.derniereBaisse = E.horloge;
        E.baisses.push(E.horloge); while (E.baisses.length && E.horloge - E.baisses[0] > 60000) E.baisses.shift();
        if (rebond) { E.rebonds.push(E.horloge); while (E.rebonds.length && E.horloge - E.rebonds[0] > 60000) E.rebonds.shift(); }
        if (E.rebonds.length >= 2) { E.verrou = true; E.plafond = E.echelle; }
      } else if (E.calme > delaiHausse && E.echelle < E.plafond - 1e-9 && !(E.derniereBaisse != null && E.horloge - E.derniereBaisse < 15000)) {
        regler(E.echelle + pas / 2); E.calme = 0; E.ema = cible; E.derniereHausse = E.horloge;
      }
      return E.echelle;
    }
    API_R = {
      image: image, echelle: function () { return E.echelle; }, fixer: function (e) { fixe = e == null ? null : borne(e, min, max); if (fixe != null) { E.echelle = fixe; appliquerTout(fixe); } },
      etat: function () { return { echelle: E.echelle, emaMs: E.ema, verrou: E.verrou, plafond: E.plafond, baisses: E.baisses.length, fixe: fixe != null, images: E.images }; }
    };
    return API_R;
  }
  // renderer Three.js : multiplie le pixel ratio du jeu par l'échelle. Le jeu continue d'appeler setPixelRatio comme avant (au redimensionnement,
  // à l'orientation) : l'appel est intercepté et multiplié, donc l'échelle ne saute jamais. Avec un composer, passer `composer` : il suit aussi.
  function lierRenderer(R, renderer, o) {
    o = o || {};
    var base = o.pixelRatioBase || (renderer.getPixelRatio ? renderer.getPixelRatio() : Math.min((global.devicePixelRatio || 1), o.pixelRatioMax || 2)), orig = renderer.setPixelRatio.bind(renderer);
    function pousser() { var pr = base * R.echelle(); orig(pr); if (o.composer && o.composer.setPixelRatio) { o.composer.setPixelRatio(pr); } }
    renderer.setPixelRatio = function (v) { base = v; pousser(); };
    R.lier = function () { pousser(); };
    R.delier = function () { renderer.setPixelRatio = function (v) { return orig(v); }; R.lier = null; orig(base); };
    pousser(); return R;
  }
  // canvas 2D : réduit la définition interne, le style CSS reste identique
  function lierCanvas(R, canvas, o) {
    o = o || {}; var base = o.dprBase || Math.min((global.devicePixelRatio || 1), o.dprMax || 2);
    function app(e) {
      var r = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { width: canvas.width, height: canvas.height };
      var w = Math.max(1, Math.round((r.width || canvas.width) * base * e)), h = Math.max(1, Math.round((r.height || canvas.height) * base * e));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; if (o.surRedim) o.surRedim(w, h, e); }
    }
    R.lier = app; app(R.echelle()); return R;
  }

  /* ───────────── 5. Pas de temps fixe et pools ───────────── */
  // La physique avance par pas égaux : un iPad à 120 Hz et un iPhone à 30 Hz jouent exactement le même jeu.
  function pasFixe(o) {
    var pas = o.pas || 1 / 60, maxPas = o.maxPas || 5, acc = 0, total = 0, maj = o.maj || function () {};
    return {
      avancer: function (dt) {
        acc += borne(dt, 0, pas * maxPas); var n = 0;
        while (acc >= pas && n < maxPas) { maj(pas); acc -= pas; total++; n++; }
        return acc / pas;                                          // 0..1 : part de pas restante, pour interpoler l'affichage
      },
      pas: pas, pasFaits: function () { return total; }, reinitialiser: function () { acc = 0; total = 0; }
    };
  }
  // Pool : réutiliser les objets (étincelles, pétales, scores flottants) au lieu d'en créer : moins de ramasse-miettes, donc moins de saccades.
  function pool(creer, reinit, max) {
    var libres = [], crees = 0, rendus = 0, reutilises = 0, limite = max || 1024;
    return {
      prendre: function () { if (libres.length) { reutilises++; var o = libres.pop(); if (reinit) reinit(o); return o; } crees++; return creer(); },
      rendre: function (o) { rendus++; if (libres.length < limite) libres.push(o); },
      stats: function () { return { crees: crees, reutilises: reutilises, rendus: rendus, libres: libres.length }; }
    };
  }

  /* ───────────── 6. Instancing par tuiles avec LOD (Three.js) ───────────── */
  // Des milliers d'arbres, de fleurs ou de cannes en quelques appels de dessin. Découpés en tuiles : une tuile hors du champ de la caméra
  // ou trop loin n'est pas dessinée du tout. En option : une géométrie simplifiée pour les tuiles éloignées (LOD).
  // instances : [{ x, y, z, e (échelle), ry (rotation), couleur (nombre 0xRRGGBB, facultatif) }]
  function instancierParTuiles(THREE, o) {
    var tuile = o.tuile || 40, groupe = new THREE.Group(), tuiles = {}, i;
    var mat4 = new THREE.Matrix4(), pos = new THREE.Vector3(), quat = new THREE.Quaternion(), ech = new THREE.Vector3(), axe = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    if (!o.geometrie.boundingSphere) o.geometrie.computeBoundingSphere();
    var rayonGeo = o.geometrie.boundingSphere.radius || 1, nbInstances = 0;
    for (i = 0; i < o.instances.length; i++) {
      var it = o.instances[i], k = Math.floor(it.x / tuile) + ',' + Math.floor((it.z || 0) / tuile);
      (tuiles[k] || (tuiles[k] = [])).push(it);
    }
    var liste = [], avecCouleur = o.instances.some(function (a) { return a.couleur != null; });
    Object.keys(tuiles).forEach(function (k) {
      var arr = tuiles[k], n = arr.length, cx = 0, cy = 0, cz = 0, emax = 0, j;
      function fabrique(geo, mat) {
        var m = new THREE.InstancedMesh(geo, mat, n);
        for (j = 0; j < n; j++) {
          var a = arr[j], e = a.e == null ? 1 : a.e;
          pos.set(a.x, a.y || 0, a.z || 0); quat.setFromAxisAngle(axe, a.ry || 0); ech.set(e, e, e); mat4.compose(pos, quat, ech); m.setMatrixAt(j, mat4);
          if (avecCouleur) { col.setHex(a.couleur != null ? a.couleur : 0xffffff); m.setColorAt(j, col); }
        }
        m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
        m.frustumCulled = false;          // la coupure est faite par tuile (maj) : fiable sur toutes les versions de Three.js
        m.castShadow = !!o.ombres; m.receiveShadow = !!o.ombres; return m;
      }
      for (j = 0; j < n; j++) { cx += arr[j].x; cy += arr[j].y || 0; cz += arr[j].z || 0; var ee = arr[j].e == null ? 1 : arr[j].e; if (ee > emax) emax = ee; }
      cx /= n; cy /= n; cz /= n;
      var r = 0; for (j = 0; j < n; j++) r = Math.max(r, Math.hypot(arr[j].x - cx, (arr[j].y || 0) - cy, (arr[j].z || 0) - cz));
      var T = { pres: fabrique(o.geometrie, o.materiau), loin: o.geometrieLoin ? fabrique(o.geometrieLoin, o.materiauLoin || o.materiau) : null, centre: new THREE.Vector3(cx, cy, cz), rayon: r + rayonGeo * emax, n: n };
      groupe.add(T.pres); if (T.loin) { T.loin.visible = false; groupe.add(T.loin); }
      liste.push(T); nbInstances += n;
    });
    var frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), sph = new THREE.Sphere(), derniere = { tuilesVisibles: 0, instancesVisibles: 0, tuiles: liste.length, instances: nbInstances, loin: 0 };
    function maj(camera) {
      camera.updateMatrixWorld(); pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pv);
      var cp = camera.position, tv = 0, iv = 0, lo = 0, dMax = o.distanceMax || Infinity, dLoin = o.distanceLoin || Infinity;
      for (var t = 0; t < liste.length; t++) {
        var T = liste[t]; sph.center.copy(T.centre); sph.radius = T.rayon;
        var d = T.centre.distanceTo(cp) - T.rayon, vu = d < dMax && frustum.intersectsSphere(sph);
        var loin = vu && T.loin && d > dLoin;
        T.pres.visible = vu && !loin; if (T.loin) T.loin.visible = !!loin;
        if (vu) { tv++; iv += T.n; if (loin) lo++; }
      }
      derniere.tuilesVisibles = tv; derniere.instancesVisibles = iv; derniere.loin = lo; return derniere;
    }
    return {
      groupe: groupe, maj: maj, stats: function () { return { tuiles: liste.length, instances: nbInstances, tuilesVisibles: derniere.tuilesVisibles, instancesVisibles: derniere.instancesVisibles, tuilesLoin: derniere.loin }; },
      liberer: function () { liste.forEach(function (T) { [T.pres, T.loin].forEach(function (m) { if (m) { if (m.parent) m.parent.remove(m); if (m.dispose) m.dispose(); } }); }); liste.length = 0; }
    };
  }

  /* ───────────── 7. Particules GPU avec curl noise (Three.js) ───────────── */
  // Aucune position n'est calculée par le processeur : chaque particule retrouve sa place à partir de son âge et d'un champ de vent
  // (curl d'un bruit de gradient), dans le vertex shader. `taille` est en unités du monde (comme PointsMaterial), `surRedim(renderer)` règle l'échelle en pixels. 20 000 pétales, cendres ou lucioles coûtent un seul appel de dessin.
  var GLSL_VERT = [
    'uniform float uTemps; uniform float uVie; uniform float uTaille; uniform float uEchelle; uniform float uVent; uniform float uMonte; uniform float uRayon; uniform float uHaut; uniform vec3 uCentre;',
    'attribute vec4 aGraine; varying float vAlpha; varying float vTon;',
    'vec2 h2(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return -1.0 + 2.0 * fract(sin(p) * 43758.5453123); }',
    'float gn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(dot(h2(i), f), dot(h2(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), u.x), mix(dot(h2(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)), dot(h2(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), u.x), u.y); }',
    'float psi(vec2 p, float t){ float c = cos(t * 0.35), s = sin(t * 0.35); return c * gn(p) + s * gn(p + vec2(57.3, 91.7)); }',
    'vec2 curl(vec2 p, float t){ float e = 0.08; float dx = (psi(p + vec2(e, 0.0), t) - psi(p - vec2(e, 0.0), t)) / (2.0 * e); float dy = (psi(p + vec2(0.0, e), t) - psi(p - vec2(0.0, e), t)) / (2.0 * e); return vec2(dy, -dx); }',
    'void main(){',
    '  float cycle = fract(uTemps / uVie + aGraine.x); float age = cycle * uVie;',
    '  vec3 p = uCentre + vec3((aGraine.y - 0.5) * 2.0 * uRayon, (aGraine.z - 0.5) * 2.0 * uHaut, (aGraine.w - 0.5) * 2.0 * uRayon);',
    '  float dt = age / 4.0;',
    '  for (int k = 0; k < 4; k++) { vec2 v = curl(p.xz * 0.35 + vec2(p.y * 0.2, 0.0), uTemps); p.x += v.x * uVent * dt; p.z += v.y * uVent * dt; p.y += (uMonte + 0.35 * v.x * uVent) * dt; }',
    '  vAlpha = smoothstep(0.0, 0.12, cycle) * (1.0 - smoothstep(0.7, 1.0, cycle)); vTon = aGraine.x;',
    '  vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;',
    '  gl_PointSize = max(1.0, uTaille * uEchelle / max(0.1, -mv.z) * (0.6 + 0.8 * fract(aGraine.x * 7.31 + aGraine.y * 3.7)));',
    '}'
  ].join('\n');
  var GLSL_FRAG = [
    'uniform vec3 uCouleur; uniform vec3 uCouleur2; uniform float uOpacite; varying float vAlpha; varying float vTon;',
    'void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c); if (d > 0.5) discard;',
    '  float a = smoothstep(0.5, 0.15, d) * vAlpha * uOpacite; gl_FragColor = vec4(mix(uCouleur, uCouleur2, vTon), a); }'
  ].join('\n');

  function particulesGPU(THREE, o) {
    var n = Math.max(1, Math.min(o.n || 8000, 100000)), rnd = hasard(o.graine), geo = new THREE.BufferGeometry(), gr = new Float32Array(n * 4), pz = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) { gr[i * 4] = rnd(); gr[i * 4 + 1] = rnd(); gr[i * 4 + 2] = rnd(); gr[i * 4 + 3] = rnd(); }
    geo.setAttribute('position', new THREE.BufferAttribute(pz, 3));       // inutilisé : la position est calculée dans le shader
    geo.setAttribute('aGraine', new THREE.BufferAttribute(gr, 4));
    var c1 = new THREE.Color(o.couleur != null ? o.couleur : 0xffe7a8), c2 = new THREE.Color(o.couleur2 != null ? o.couleur2 : (o.couleur != null ? o.couleur : 0xffc36b)), ctr = o.centre || [0, 0, 0];
    var mat = new THREE.ShaderMaterial({
      uniforms: {
        uTemps: { value: 0 }, uVie: { value: o.vie || 8 }, uTaille: { value: o.taille || 0.12 }, uEchelle: { value: o.echelle || 400 }, uVent: { value: o.vent != null ? o.vent : 1.2 },
        uMonte: { value: o.monte != null ? o.monte : 0.25 }, uRayon: { value: o.rayon || 6 }, uHaut: { value: o.hauteur != null ? o.hauteur : (o.rayon || 6) }, uCentre: { value: new THREE.Vector3(ctr[0], ctr[1], ctr[2]) },
        uCouleur: { value: new THREE.Vector3(c1.r, c1.g, c1.b) }, uCouleur2: { value: new THREE.Vector3(c2.r, c2.g, c2.b) }, uOpacite: { value: o.opacite != null ? o.opacite : 0.9 }
      },
      vertexShader: GLSL_VERT, fragmentShader: GLSL_FRAG, transparent: true, depthWrite: false, blending: o.additif === false ? THREE.NormalBlending : THREE.AdditiveBlending
    });
    var pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.name = 'KwFX_PERF_particules';
    var reduit = !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) && o.respecterReduit === true;
    return {
      points: pts, n: n, materiau: mat,
      maj: function (t) { if (!reduit) mat.uniforms.uTemps.value = t; },
      regler: function (r) { r = r || {}; ['vent', 'monte', 'rayon', 'hauteur', 'taille', 'echelle', 'opacite', 'vie'].forEach(function (k) { var u = { vent: 'uVent', monte: 'uMonte', rayon: 'uRayon', hauteur: 'uHaut', taille: 'uTaille', echelle: 'uEchelle', opacite: 'uOpacite', vie: 'uVie' }[k]; if (r[k] != null) mat.uniforms[u].value = r[k]; }); },
      surRedim: function (renderer) { var s = renderer.getSize ? renderer.getSize(new THREE.Vector2()) : { y: 600 }; mat.uniforms.uEchelle.value = (s.y || 600) * (renderer.getPixelRatio ? renderer.getPixelRatio() : 1) * 0.5; },
      liberer: function () { if (pts.parent) pts.parent.remove(pts); geo.dispose(); mat.dispose(); }
    };
  }

  /* ───────────── 8. Branchement en un appel ───────────── */
  function lireParametre(nom) { try { var m = new RegExp('[?&]' + nom + '=([^&]*)').exec((global.location && global.location.search) || ''); return m ? decodeURIComponent(m[1]) : null; } catch (e) { return null; } }
  function installer(o) {
    o = o || {}; var q = lireParametre('perf'), nom = o.nom || 'jeu';
    var inerte = { actif: false, nom: nom, image: function () {}, resolution: null, echelle: function () { return 1; }, liberer: function () {} };
    if (q === '0' || q === 'off') return inerte;
    if (o.cine && o.cine.etat && o.cine.etat().actif) return inerte;      // Cinéma gère déjà l'échelle de rendu
    var fixe = q != null && q !== '1' && isFinite(parseFloat(q)) ? parseFloat(q) : null;
    var R = resolution({ min: o.min, max: o.max, cibleMs: o.cibleMs, fixe: fixe });
    if (o.renderer) lierRenderer(R, o.renderer, { composer: o.composer, pixelRatioMax: o.pixelRatioMax });
    else if (o.canvas) lierCanvas(R, o.canvas, { surRedim: o.surRedim });
    var derniere = 0;
    function image(t) { var maintenant = t != null ? t : (global.performance ? global.performance.now() : Date.now()); if (derniere) R.image(maintenant - derniere); derniere = maintenant; }
    return { actif: true, nom: nom, image: image, resolution: R, echelle: R.echelle, etat: R.etat, liberer: function () { if (R.delier) R.delier(); } };
  }

  // Coupe par champ de caméra pour des groupes déjà construits (sphères englobantes) : sert aux décors reconstruits en continu autour du joueur.
  // const C = P.coupeurChamp(THREE); C.maj(camera); mesh.visible = C.voit(centre, rayon, distanceMax);
  function coupeurChamp(THREE) {
    var frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), sph = new THREE.Sphere();
    return {
      maj: function (camera) { camera.updateMatrixWorld(); pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pv); },
      voit: function (centre, rayon, camera, distanceMax) {
        if (distanceMax && centre.distanceTo(camera.position) - rayon > distanceMax) return false;
        sph.center.copy(centre); sph.radius = rayon; return frustum.intersectsSphere(sph);
      }
    };
  }

  var SAVOIR = {
    sujet: 'performance et algorithmes libres', version: VERSION, date: '2026-12-07', moduleNom: 'kwelafe-fx-perf.js',
    resume: 'Bruit simplex et curl noise, Poisson disk, boids avec grille spatiale, résolution dynamique, pas de temps fixe, pools, instancing par tuiles avec LOD et particules GPU : les briques libres qui allègent les jeux et rendent le décor vivant.',
    types: [
      { id: 'poisson', nom: 'Placement naturel', regle: 'Arbres, fleurs, rochers : Poisson disk (Bridson) avec un rayon minimum. Jamais de grille visible, jamais deux éléments l\'un sur l\'autre.' },
      { id: 'troupeau', nom: 'Troupeaux', regle: 'Boids avec grille spatiale : plusieurs centaines d\'oiseaux, poissons ou papillons au prix de quelques voisins chacun, pas de n au carré.' },
      { id: 'vent', nom: 'Vent et fumée', regle: 'Curl noise : divergence nulle, donc pétales, cendres et fumée tourbillonnent sans s\'amasser. Version GPU pour les grandes quantités.' },
      { id: 'resolution', nom: 'Résolution dynamique', regle: 'Baisser vite l\'échelle quand l\'image dépasse 1,25 fois le budget, remonter lentement (9 s calmes), se verrouiller après quatre baisses en une minute.' },
      { id: 'instancing', nom: 'Instancing par tuiles', regle: 'Les éléments répétés sont groupés en tuiles : une tuile hors champ ou trop loin n\'est pas dessinée, les tuiles éloignées prennent une forme simplifiée.' },
      { id: 'pas-fixe', nom: 'Pas de temps fixe et pools', regle: 'La logique avance par pas de 1/60 s, les objets éphémères sont réutilisés : même jeu sur tous les appareils, moins de saccades.' }
    ],
    regles: ['Mesurer avant et après sur l\'appareil réel (?banc=1) : un rendu logiciel ne prouve rien pour iPhone ou iPad.', 'Ne pas empiler la résolution dynamique avec KwFX Cinéma (il gère déjà l\'échelle).', 'Respecter « Réduire les animations » pour les particules décoratives si le jeu l\'exige.'],
    pieges: ['Un rayon de Poisson trop petit sur une grande surface produit des centaines de milliers de points : borner avec `max`.', 'Les particules GPU ne collisionnent pas : décor seulement, jamais de gameplay.', 'Dans les boids, un rayon de voisinage trop grand fait perdre l\'avantage de la grille.']
  };
  var API = {
    version: VERSION, hasard: hasard, bruit: bruit, curl2: curl2, poisson: poisson, grilleSpatiale: grilleSpatiale, troupeau: troupeau,
    resolution: resolution, lierRenderer: lierRenderer, lierCanvas: lierCanvas, pasFixe: pasFixe, pool: pool, instancierParTuiles: instancierParTuiles, coupeurChamp: coupeurChamp,
    particulesGPU: particulesGPU, installer: installer, savoir: SAVOIR, shaders: { vertex: GLSL_VERT, fragment: GLSL_FRAG }
  };
  global.KwFX_PERF = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) {} }
})(typeof window !== 'undefined' ? window : globalThis);
