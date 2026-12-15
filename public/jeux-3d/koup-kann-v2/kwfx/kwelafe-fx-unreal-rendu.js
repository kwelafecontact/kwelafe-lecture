/*!
 * KwFX Unreal Rendu v1.0 : les techniques de rendu d'Unreal Engine, écrites pour KwFX (13 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Jumeau de kwelafe-fx-unreal.js (cadre de jeu). Ici : ce qui concerne l'image.
 * Principes publiés (documentation d'Unreal Engine, Dimitrov 2007, Ramamoorthi et Hanrahan 2001, Tatarchuk 2006, Narkowicz 2016, Karis 2014) :
 * LOD par taille à l'écran avec hystérésis et fondu pointillé, HLOD (regroupement d'objets lointains), ombres en cascade stabilisées,
 * jitter de Halton pour l'anticrénelage temporel, éclairage ambiant par harmoniques sphériques, brouillard exponentiel de hauteur,
 * exposition automatique (adaptation de l'œil), tonemapping filmique, triplanaire, occlusion de parallaxe, Fresnel de Schlick.
 * AUCUN code ni aucune ressource d'Unreal Engine n'est copié. Chaque fonction a un jumeau GLSL (KwFX_UNREAL_RENDU.glsl) vérifié
 * contre le JavaScript par le test navigateur (tests/kwfx-unreal-browser.py).
 *
 *   const R = KwFX_UNREAL_RENDU;
 *   const t = R.tailleEcran(rayon, distance, fovDeg);  lod = R.choisirLOD([0.5, 0.2, 0.08, 0.02], t, lodActuel, 0.15)   // -1 = hors de vue
 *   const H = R.regrouperHLOD(items, 40);  R.choisirHLOD(H[0], camPos, fovDeg, 0.05)                                    // 'proxy' ou 'membres'
 *   const C = R.cascades({ proche, loin, n: 3, fov, aspect, camPos, camDir, lumiereDir, resolution: 2048 })             // ombres en cascade
 *   const j = R.jitter(frame, 8);  R.appliquerJitter(camera, largeur, hauteur, frame)                                  // TAA : le jitter seulement
 *   const sh = R.sh9.projeter(dir => couleur);  R.sh9.ambiant(sh, normale);  R.sh9.pourShader(sh)                       // ambiance par le ciel
 *   const F = R.brouillardHauteur({ densite: 0.02, hauteurRef: 0, decroissance: 0.15 });  F.facteur(camY, ptY, distance)
 *   const X = R.expositionAuto({});  X.maj(luminanceMoyenne, dt)  → multiplicateur d'exposition
 *   R.glsl.aces, R.glsl.sh9, R.glsl.brouillardHauteur, R.glsl.triplanar, R.glsl.pom, R.glsl.fresnel, R.glsl.ditherFondu
 *
 * Honnêteté : WebGL2 est requis pour les morceaux GLSL (textureLod, boucles à borne variable) ; sans lui, les jumeaux JavaScript restent
 * disponibles et le jeu garde son rendu actuel. Le jitter ne fait PAS à lui seul du TAA : la passe de résolution (historique, rejet
 * de voisinage) n'est pas incluse. Mesuré dans Chromium (rendu logiciel) seulement, rien sur iPhone ni iPad.
 */
(function (global) {
  'use strict';
  if (global.KwFX_UNREAL_RENDU) return;
  var VERSION = '1.4', DATE = '2026-12-13', EPS = 1e-9, PI = Math.PI;

  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function mul(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function lg(a) { return Math.sqrt(dot(a, a)); }
  function norm(a) { var l = lg(a); return l > EPS ? mul(a, 1 / l) : [0, 0, 0]; }

  /* ============================== LOD par taille à l'écran ============================== */
  /* Fraction de la hauteur de l'écran couverte par le diamètre de l'objet (0 à 1 et plus). */
  function tailleEcran(rayon, distance, fovDeg) {
    var t = Math.tan(fovDeg * PI / 360), d = Math.max(distance, 1e-6);
    return rayon / (d * t);
  }
  /* seuils décroissants : seuils[k] = taille minimale pour rester au LOD k. Sous le dernier seuil : -1 (hors de vue).
     Hystérésis : pour AFFINER (LOD plus détaillé) il faut dépasser le seuil de h %, pour SIMPLIFIER passer sous lui de h %. */
  function choisirLOD(seuils, taille, courant, hyst) {
    hyst = hyst == null ? 0.1 : hyst; var n = seuils.length, brut = -1, k;
    for (k = 0; k < n; k++) if (taille >= seuils[k]) { brut = k; break; }
    if (courant == null || courant < -1 || courant >= n) return brut;
    if (courant === -1) return brut >= 0 && taille >= seuils[n - 1] * (1 + hyst) ? brut : -1;   // masqué : il faut dépasser le dernier seuil, majoré
    if (brut === courant) return brut;
    if (brut < courant && brut >= 0) {                      // il faudrait affiner : seuil du LOD visé, majoré
      return taille >= seuils[brut] * (1 + hyst) ? brut : courant;
    }
    if (brut > courant) {                                   // il faudrait simplifier (ou masquer) : seuil du LOD actuel, minoré
      return taille < seuils[courant] * (1 - hyst) ? brut : courant;
    }
    return brut;
  }
  /* Fondu entre deux LOD : pendant `duree` secondes les deux se dessinent, l'un avec un fondu pointillé croissant, l'autre décroissant. */
  function fonduLOD(duree) {
    var F = { actuel: -1, precedent: -1, t: 1, duree: duree || 0.35 };
    F.vers = function (lod) { if (lod === F.actuel) return F; F.precedent = F.actuel; F.actuel = lod; F.t = F.precedent === -1 && lod === -1 ? 1 : 0; return F; };
    F.maj = function (dt) { if (F.t < 1) { F.t = Math.min(1, F.t + dt / F.duree); if (F.t >= 1) F.precedent = -1; } return F; };
    F.poids = function () { return { actuel: F.t, precedent: F.precedent >= 0 ? 1 - F.t : 0 }; };
    return F;
  }
  var BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function bayer4(x, y) { return (BAYER4[(((y | 0) % 4) + 4) % 4 * 4 + (((x | 0) % 4) + 4) % 4] + 0.5) / 16; }
  /* Vrai si le pixel (x, y) reste visible à l'opacité alpha (0 à 1) : fondu pointillé sans transparence ni tri. */
  function fonduPointille(alpha, x, y) { return alpha > bayer4(x, y); }

  /* ============================== HLOD : regrouper les objets lointains ============================== */
  /* items : [{ id, x, y, z?, rayon }] ; rend des grappes { id, centre:[x,y,z], rayon, membres:[id…] } sur une grille de côté `cellule` */
  function regrouperHLOD(items, cellule) {
    var cases = {}, c = Math.max(cellule || 40, 1e-6);
    items.forEach(function (it) {
      var z = it.z || 0, cle = Math.floor(it.x / c) + ',' + Math.floor(z / c) + ',' + Math.floor((it.y || 0) / c);
      (cases[cle] = cases[cle] || []).push(it);
    });
    return Object.keys(cases).map(function (cle, k) {
      var l = cases[cle], cx = 0, cy = 0, cz = 0;
      l.forEach(function (it) { cx += it.x; cy += (it.y || 0); cz += (it.z || 0); });
      cx /= l.length; cy /= l.length; cz /= l.length;
      var r = 0; l.forEach(function (it) { r = Math.max(r, Math.hypot(it.x - cx, (it.y || 0) - cy, (it.z || 0) - cz) + (it.rayon || 0)); });
      return { id: 'hlod' + k, centre: [cx, cy, cz], rayon: r, membres: l.map(function (it) { return it.id; }) };
    });
  }
  /* 'proxy' : on dessine UN seul objet simplifié pour toute la grappe ; 'membres' : on dessine les objets (chacun avec son LOD) */
  function choisirHLOD(grappe, camPos, fovDeg, seuil, etat) {
    var d = Math.hypot(grappe.centre[0] - camPos[0], grappe.centre[1] - camPos[1], grappe.centre[2] - camPos[2]);
    var t = tailleEcran(grappe.rayon, d, fovDeg), s = seuil == null ? 0.05 : seuil;
    if (etat === 'proxy') return t < s * 1.15 ? 'proxy' : 'membres';        // hystérésis de 15 % : pas de clignotement à la frontière
    return t < s * 0.85 ? 'proxy' : 'membres';
  }

  /* ============================== OMBRES EN CASCADE ============================== */
  /* Découpage « pratique » (Zhang et al.) : mélange logarithmique et uniforme ; lambda = 1 tout logarithmique, 0 tout uniforme. */
  function coupesCascade(o) {
    var n = o.n || 3, a = o.proche, b = o.loin, lam = o.lambda != null ? o.lambda : 0.8, r = [], prev = a;
    for (var i = 1; i <= n; i++) {
      var u = i / n, log = a * Math.pow(b / a, u), uni = a + (b - a) * u, d = lam * log + (1 - lam) * uni;
      r.push({ debut: prev, fin: d }); prev = d;
    }
    return r;
  }
  /* Sphère minimale qui contient la tranche [debut, fin] du champ (Dimitrov, NVIDIA 2007). Le centre est sur l'axe, à `z` de la caméra. */
  function sphereTranche(fovDeg, aspect, debut, fin) {
    var k = Math.sqrt(1 + aspect * aspect) * Math.tan(fovDeg * PI / 360), n = debut, f = fin, k2 = k * k;
    if (k2 >= (f - n) / (f + n)) return { z: f, rayon: f * k };
    return { z: 0.5 * (f + n) * (1 + k2), rayon: 0.5 * Math.sqrt((f - n) * (f - n) + 2 * (f * f + n * n) * k2 + (f + n) * (f + n) * k2 * k2) };
  }
  /* Une cascade stable : la sphère ne tourne pas avec la caméra, son centre saute de texel en texel (pas de scintillement des bords d'ombre). */
  function cascades(o) {
    var coupes = coupesCascade(o), res = o.resolution || 2048, camPos = o.camPos, camDir = norm(o.camDir), zL = norm(o.lumiereDir);
    var haut = Math.abs(zL[1]) > 0.99 ? [1, 0, 0] : [0, 1, 0], xL = norm(cross(haut, zL)), yL = cross(zL, xL), recul = o.recul != null ? o.recul : 1;
    return coupes.map(function (c) {
      var s = sphereTranche(o.fov, o.aspect, c.debut, c.fin), rayon = Math.ceil(s.rayon * 16) / 16;
      var centre = add(camPos, mul(camDir, s.z)), texel = 2 * rayon / res;
      var cx = dot(centre, xL), cy = dot(centre, yL), cz = dot(centre, zL);
      cx = Math.floor(cx / texel) * texel; cy = Math.floor(cy / texel) * texel;
      var cs = add(add(mul(xL, cx), mul(yL, cy)), mul(zL, cz));
      return { debut: c.debut, fin: c.fin, centre: cs, rayon: rayon, texel: texel, base: { x: xL, y: yL, z: zL },
        position: sub(cs, mul(zL, rayon * (1 + recul))), ortho: { gauche: -rayon, droite: rayon, bas: -rayon, haut: rayon, proche: 0, loin: rayon * (2 + recul) } };
    });
  }

  /* ============================== JITTER DE HALTON (anticrénelage temporel) ============================== */
  function halton(i, base) { var f = 1, r = 0; while (i > 0) { f /= base; r += f * (i % base); i = Math.floor(i / base); } return r; }
  /* Décalage sous-pixel (entre -0,5 et 0,5) pour l'image `frame` dans une séquence de n images. */
  function jitter(frame, n) { n = n || 8; var i = (((frame | 0) % n) + n) % n + 1; return [halton(i, 2) - 0.5, halton(i, 3) - 0.5]; }
  function appliquerJitter(camera, largeur, hauteur, frame, n) {
    var j = jitter(frame, n); camera.setViewOffset(largeur, hauteur, j[0], j[1], largeur, hauteur); return j;
  }
  function effacerJitter(camera) { if (camera && camera.clearViewOffset) camera.clearViewOffset(); }
  /* Poids de la nouvelle image quand on mélange avec l'historique : plus ça bouge vite, plus on fait confiance à l'image neuve. */

  /* Résolution TAA (principe publié : Karis 2014, Salvi 2016) : l'historique est ramené dans la boîte des 9 voisins du pixel actuel
     (écrêtage par voisinage) puis mélangé. Le jitter de Halton fournit les échantillons ; ce code fait la passe qui les accumule.
     actuel : [r,g,b] ; voisins : tableau de [r,g,b] (jusqu'à 9) ; histo : [r,g,b] ; poids : part de l'historique (0.85 typique). */
  function resoudreTAA(actuel, voisins, histo, poids) {
    var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], i, k;
    voisins = voisins && voisins.length ? voisins : [actuel];
    for (i = 0; i < voisins.length; i++) for (k = 0; k < 3; k++) { if (voisins[i][k] < mn[k]) mn[k] = voisins[i][k]; if (voisins[i][k] > mx[k]) mx[k] = voisins[i][k]; }
    var w = poids != null ? borne(poids, 0, 0.98) : 0.85, h = [], r = [];
    for (k = 0; k < 3; k++) { h[k] = borne(histo[k], mn[k], mx[k]); r[k] = lerp(actuel[k], h[k], w); }
    return r;
  }
  function poidsHistorique(vitessePixels, o) { o = o || {}; var mn = o.min != null ? o.min : 0.1, mx = o.max != null ? o.max : 1, k = o.vitesseMax != null ? o.vitesseMax : 8; return lerp(mn, mx, borne(Math.abs(vitessePixels) / k, 0, 1)); }


  /* ============================== VECTEURS DE MOUVEMENT (caméra) ============================== */
  /* Reprojection : pour un pixel (u, v dans 0..1) de profondeur `prof` (0..1, tampon de profondeur), retrouve où ce point du monde
     était à l'image précédente. Matrices en colonnes (16 nombres, comme three.js). `invVP` = inverse de (projection x vue) actuelle,
     `vpPrec` = (projection x vue) de l'image précédente, toutes deux SANS jitter. Ne couvre que le mouvement de la caméra :
     un objet qui bouge tout seul (coursier, hélico) n'a pas de vecteur propre. */
  function mulMat4Vec4(m, x, y, z, w) {
    return [m[0] * x + m[4] * y + m[8] * z + m[12] * w, m[1] * x + m[5] * y + m[9] * z + m[13] * w,
            m[2] * x + m[6] * y + m[10] * z + m[14] * w, m[3] * x + m[7] * y + m[11] * z + m[15] * w];
  }
  function reprojeter(u, v, prof, invVP, vpPrec) {
    var w = mulMat4Vec4(invVP, u * 2 - 1, v * 2 - 1, prof * 2 - 1, 1), iw = 1 / (Math.abs(w[3]) < 1e-12 ? 1e-12 : w[3]);
    var p = mulMat4Vec4(vpPrec, w[0] * iw, w[1] * iw, w[2] * iw, 1);
    if (p[3] <= 0) return { u: u, v: v, ok: false };
    var pu = (p[0] / p[3]) * 0.5 + 0.5, pv = (p[1] / p[3]) * 0.5 + 0.5;
    return { u: pu, v: pv, ok: pu >= 0 && pu <= 1 && pv >= 0 && pv <= 1 };
  }
  /* Vecteur de mouvement à la façon d'Unreal : position actuelle moins position précédente, en uv. */
  function vecteurMouvement(u, v, prof, invVP, vpPrec) { var r = reprojeter(u, v, prof, invVP, vpPrec); return [u - r.u, v - r.v]; }

  /* Vecteur de mouvement PAR OBJET : le point de l'objet (monde) projeté maintenant avec la caméra actuelle, moins le même point à l'image précédente
     (position précédente de l'objet) projeté avec la caméra précédente. Même convention que `vecteurMouvement` : actuel moins précédent, en uv.
     Objet immobile : retrouve exactement le vecteur de la caméra seule. Objet qui bouge devant une caméra fixe : son déplacement à l'écran.
     { vecteur: [du, dv], ok } ; ok faux si un point est derrière la caméra (pas de vecteur fiable : ne pas flouter, ne pas réutiliser l'historique). */
  function projeterUV(vp, p) {
    var q = mulMat4Vec4(vp, p[0], p[1], p[2], 1);
    if (q[3] <= 0) return null;
    return [(q[0] / q[3]) * 0.5 + 0.5, (q[1] / q[3]) * 0.5 + 0.5];
  }
  function vecteurObjet(pAct, pPrec, vpAct, vpPrec) {
    var a = projeterUV(vpAct, pAct), b = projeterUV(vpPrec, pPrec);
    if (!a || !b) return { vecteur: [0, 0], ok: false };
    return { vecteur: [a[0] - b[0], a[1] - b[1]], ok: true };
  }
  /* Fusion : là où un objet a son propre vecteur (masque 1), il remplace celui de la caméra ; ailleurs on garde la caméra. */
  function fusionnerMouvement(vecCam, vecObjet, masque) {
    var m = borne(masque == null ? 1 : masque, 0, 1);
    return [vecCam[0] + (vecObjet[0] - vecCam[0]) * m, vecCam[1] + (vecObjet[1] - vecCam[1]) * m];
  }

  /* ============================== AMBIANCE PAR HARMONIQUES SPHÉRIQUES (SH9) ============================== */
  var SH_BASE = [0.282095, 0.488603, 0.488603, 0.488603, 1.092548, 1.092548, 0.315392, 1.092548, 0.546274];
  function shBase(n) {                          // ordre : Y00, Y1-1 (y), Y10 (z), Y11 (x), Y2-2 (xy), Y2-1 (yz), Y20, Y21 (xz), Y22
    var x = n[0], y = n[1], z = n[2];
    return [SH_BASE[0], SH_BASE[1] * y, SH_BASE[2] * z, SH_BASE[3] * x, SH_BASE[4] * x * y, SH_BASE[5] * y * z, SH_BASE[6] * (3 * z * z - 1), SH_BASE[7] * x * z, SH_BASE[8] * (x * x - y * y)];
  }
  var sh9 = {
    /* fn(direction unitaire) → [r, g, b] : le ciel vu depuis la scène. Échantillonne n directions (spirale de Fibonacci). */
    projeter: function (fn, n) {
      n = n || 512; var sh = [], k, i;
      for (k = 0; k < 9; k++) sh.push([0, 0, 0]);
      var ga = PI * (3 - Math.sqrt(5)), w = 4 * PI / n;
      for (i = 0; i < n; i++) {
        var y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(Math.max(0, 1 - y * y)), a = ga * i, d = [Math.cos(a) * r, y, Math.sin(a) * r], c = fn(d), b = shBase(d);
        for (k = 0; k < 9; k++) { sh[k][0] += c[0] * b[k] * w; sh[k][1] += c[1] * b[k] * w; sh[k][2] += c[2] * b[k] * w; }
      }
      return sh;
    },
    /* Lumière diffuse reçue par une surface de normale n, divisée par π : à multiplier par l'albédo (Ramamoorthi et Hanrahan 2001). */
    ambiant: function (sh, n) {
      var b = shBase(norm(n)), A = [1, 2 / 3, 2 / 3, 2 / 3, 0.25, 0.25, 0.25, 0.25, 0.25], r = [0, 0, 0];
      for (var k = 0; k < 9; k++) { r[0] += sh[k][0] * b[k] * A[k]; r[1] += sh[k][1] * b[k] * A[k]; r[2] += sh[k][2] * b[k] * A[k]; }
      return [Math.max(0, r[0]), Math.max(0, r[1]), Math.max(0, r[2])];
    },
    /* Float32Array(27) à envoyer à l'uniforme `kwSH[9]` du GLSL (les facteurs de convolution y sont déjà intégrés). */
    pourShader: function (sh) {
      var A = [1, 2 / 3, 2 / 3, 2 / 3, 0.25, 0.25, 0.25, 0.25, 0.25], t = new Float32Array(27);
      for (var k = 0; k < 9; k++) { t[k * 3] = sh[k][0] * A[k]; t[k * 3 + 1] = sh[k][1] * A[k]; t[k * 3 + 2] = sh[k][2] * A[k]; }
      return t;
    },
    /* Un ciel simple pour essayer : zénith, horizon et sol, mélangés selon la hauteur de la direction. */
    cielDegrade: function (zenith, horizon, sol) {
      return function (d) {
        var y = d[1], a, b, t;
        if (y >= 0) { a = horizon; b = zenith; t = Math.pow(y, 0.6); } else { a = horizon; b = sol; t = Math.pow(-y, 0.5); }
        return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
      };
    }
  };

  /* ============================== BROUILLARD EXPONENTIEL DE HAUTEUR ============================== */
  /* Densité(h) = densite · exp(−decroissance · (h − hauteurRef)). Le facteur est la part de brouillard sur un rayon qui va de camY à ptY sur `distance`. */
  function brouillardHauteur(o) {
    o = o || {};
    var F = { densite: o.densite != null ? o.densite : 0.02, hauteurRef: o.hauteurRef || 0, decroissance: o.decroissance != null ? o.decroissance : 0.15, opaciteMax: o.opaciteMax != null ? o.opaciteMax : 1 };
    F.profondeurOptique = function (camY, ptY, dist) {
      var f = F.decroissance, dy = ptY - camY, base = F.densite * Math.exp(-f * (camY - F.hauteurRef));
      var x = f * dy, g = Math.abs(x) < 1e-4 ? 1 - x * 0.5 : (1 - Math.exp(-x)) / x;
      return base * dist * g;
    };
    F.facteur = function (camY, ptY, dist) { return Math.min(F.opaciteMax, 1 - Math.exp(-F.profondeurOptique(camY, ptY, dist))); };
    return F;
  }

  /* ============================== EXPOSITION AUTOMATIQUE ============================== */
  function luminanceMoyenne(rgb, pas) {
    pas = pas || 3; var s = 0, n = 0;
    for (var i = 0; i + 2 < rgb.length; i += pas) { var l = 0.2126 * rgb[i] + 0.7152 * rgb[i + 1] + 0.0722 * rgb[i + 2]; s += Math.log(1e-4 + l); n++; }
    return n ? Math.exp(s / n) : 0.18;                  // moyenne géométrique : une étincelle ne règle pas toute l'image
  }
  function expositionAuto(o) {
    o = o || {};
    var X = { ev: o.evDepart || 0, cle: o.cle != null ? o.cle : 0.18, evMin: o.evMin != null ? o.evMin : -2, evMax: o.evMax != null ? o.evMax : 3,
      versClair: o.vitesseVersClair != null ? o.vitesseVersClair : 3, versSombre: o.vitesseVersSombre != null ? o.vitesseVersSombre : 1 };
    X.cible = function (lum) { return borne(Math.log(X.cle / Math.max(lum, 1e-4)) / Math.LN2, X.evMin, X.evMax); };
    /* L'œil s'adapte vite à une scène qui s'éclaire (exposition qui baisse) et lentement à une scène qui s'assombrit. */
    X.maj = function (lum, dt) {
      var cible = X.cible(lum), v = cible < X.ev ? X.versClair : X.versSombre;
      X.ev += (cible - X.ev) * (1 - Math.exp(-v * Math.max(0, dt)));
      return X.multiplicateur();
    };
    X.multiplicateur = function () { return Math.pow(2, X.ev); };
    return X;
  }

  /* ============================== PETITES FONCTIONS DE MATIÈRE (jumeaux JS des chunks GLSL) ============================== */
  function aces(x) { x = Math.max(0, x); return borne((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0, 1); }       // Narkowicz 2016
  function fresnelSchlick(cosTheta, f0) { var m = 1 - borne(cosTheta, 0, 1); return f0 + (1 - f0) * m * m * m * m * m; }
  function poidsTriplanaire(n, nettete) {
    var k = nettete == null ? 4 : nettete, w = [Math.pow(Math.abs(n[0]), k), Math.pow(Math.abs(n[1]), k), Math.pow(Math.abs(n[2]), k)], s = w[0] + w[1] + w[2];
    return s > EPS ? [w[0] / s, w[1] / s, w[2] / s] : [0, 1, 0];
  }

  /* Étalonnage des couleurs (post-process volume d'Unreal, lot 4) : température, lift / gamma / gain, contraste, saturation, vignette, grain.
   * Ordre fixe : température, lift et gain, gamma, contraste, saturation, vignette, grain. Entrée et sortie en espace d'affichage (0 à 1). */
  function gradation(c, uv, p) {
    p = p || {};
    var gain = p.gain || [1, 1, 1], lift = p.lift || [0, 0, 0], gam = p.gamma || [1, 1, 1];
    var sat = p.saturation != null ? p.saturation : 1, ctr = p.contraste != null ? p.contraste : 1, temp = p.temperature || 0;
    var vig = p.vignette || 0, gr = p.grain || 0, graine = p.graine || 0;
    var r = [c[0] * (1 + 0.1 * temp), c[1], c[2] * (1 - 0.1 * temp)];
    for (var i = 0; i < 3; i++) {
      var x = r[i] * gain[i] + lift[i] * (1 - r[i]);
      x = Math.pow(Math.max(x, 0), 1 / gam[i]);
      r[i] = (x - 0.5) * ctr + 0.5;
    }
    var l = 0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2];
    for (var j = 0; j < 3; j++) r[j] = l + (r[j] - l) * sat;
    var dx = (uv ? uv[0] : 0.5) - 0.5, dy = (uv ? uv[1] : 0.5) - 0.5, d = Math.sqrt(dx * dx + dy * dy) * 1.41421356;
    var t = borne((d - 0.35) / (1 - 0.35), 0, 1), fv = 1 - vig * (t * t * (3 - 2 * t));
    var g = 0;
    if (gr) { var h = Math.sin((uv ? uv[0] : 0) * 12.9898 + (uv ? uv[1] : 0) * 78.233 + graine) * 43758.5453; g = (h - Math.floor(h) - 0.5) * gr; }
    for (var k = 0; k < 3; k++) r[k] = borne(r[k] * fv + g, 0, 1);
    return r;
  }

  /* ============================== GLSL (WebGL2, GLSL ES 3.00) ============================== */
  var GLSL = {
    grade: 'vec3 kwGrade(vec3 c, vec2 uv, vec3 gain, vec3 lift, vec3 gam, float sat, float ctr, float temp, float vig, float gr, float graine){\n' +
      '  c = vec3(c.r*(1.0+0.1*temp), c.g, c.b*(1.0-0.1*temp));\n' +
      '  c = c*gain + lift*(1.0-c);\n' +
      '  c = pow(max(c, vec3(0.0)), 1.0/gam);\n' +
      '  c = (c-0.5)*ctr+0.5;\n' +
      '  float l = dot(c, vec3(0.2126,0.7152,0.0722)); c = vec3(l) + (c-vec3(l))*sat;\n' +
      '  float d = length(uv-0.5)*1.41421356; float t = clamp((d-0.35)/0.65, 0.0, 1.0); c *= 1.0 - vig*(t*t*(3.0-2.0*t));\n' +
      '  if (gr > 0.0) { float h = sin(uv.x*12.9898+uv.y*78.233+graine)*43758.5453; c += (fract(h)-0.5)*gr; }\n' +
      '  return clamp(c, 0.0, 1.0); }\n',
    aces: 'vec3 kwAces(vec3 x){ x = max(x, vec3(0.0)); return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }\n',
    fresnel: 'float kwFresnel(float cosTheta, float f0){ float m = 1.0 - clamp(cosTheta, 0.0, 1.0); float m2 = m*m; return f0 + (1.0 - f0) * m2*m2*m; }\n',
    sh9: 'uniform vec3 kwSH[9];\n' +
      'vec3 kwAmbiantSH(vec3 n){\n' +
      '  float x = n.x, y = n.y, z = n.z;\n' +
      '  return max(vec3(0.0), kwSH[0]*0.282095 + kwSH[1]*(0.488603*y) + kwSH[2]*(0.488603*z) + kwSH[3]*(0.488603*x)\n' +
      '    + kwSH[4]*(1.092548*x*y) + kwSH[5]*(1.092548*y*z) + kwSH[6]*(0.315392*(3.0*z*z-1.0)) + kwSH[7]*(1.092548*x*z) + kwSH[8]*(0.546274*(x*x-y*y)));\n}\n',
    brouillardHauteur: 'float kwBrouillardHauteur(float camY, float ptY, float dist, float densite, float hRef, float f){\n' +
      '  float dy = ptY - camY, base = densite * exp(-f * (camY - hRef)), x = f * dy;\n' +
      '  float g = abs(x) < 1e-4 ? 1.0 - x*0.5 : (1.0 - exp(-x)) / x;\n' +
      '  return 1.0 - exp(-(base * dist * g));\n}\n',
    triplanar: 'vec3 kwTriplanar(sampler2D tex, vec3 p, vec3 n, float echelle, float nettete){\n' +
      '  vec3 w = pow(abs(n), vec3(nettete)); w /= max(w.x + w.y + w.z, 1e-6);\n' +
      '  vec3 cx = texture(tex, p.zy * echelle).rgb, cy = texture(tex, p.xz * echelle).rgb, cz = texture(tex, p.xy * echelle).rgb;\n' +
      '  return cx * w.x + cy * w.y + cz * w.z;\n}\n',
    pom: 'vec2 kwPOM(sampler2D hm, vec2 uv, vec3 vTS, float echelle, int pas){\n' +
      '  vec2 P = vTS.xy / max(vTS.z, 0.05) * echelle; float h = 1.0, dh = 1.0 / float(pas); vec2 duv = P * dh, cur = uv;\n' +
      '  float s = textureLod(hm, cur, 0.0).r;\n' +
      '  for (int i = 0; i < 64; i++){ if (i >= pas || h <= s) break; h -= dh; cur -= duv; s = textureLod(hm, cur, 0.0).r; }\n' +
      '  vec2 prev = cur + duv; float apres = s - h, avant = textureLod(hm, prev, 0.0).r - (h + dh);\n' +
      '  return mix(cur, prev, clamp(apres / (apres - avant + 1e-6), 0.0, 1.0));\n}\n',
    taaFn: 'vec3 kwTaaClamp(vec3 h, vec3 mn, vec3 mx){ return clamp(h, mn, mx); }\n' +
      'vec3 kwTaaResoudre(vec3 cur, vec3 mn, vec3 mx, vec3 hist, float w){ return mix(cur, kwTaaClamp(hist, mn, mx), clamp(w, 0.0, 0.98)); }\n',
    taa: null,
    ditherFondu: 'float kwBayer4(vec2 fc){\n' +
      '  ivec2 q = ivec2(mod(fc, 4.0));\n' +
      '  float m[16] = float[16](0.,8.,2.,10., 12.,4.,14.,6., 3.,11.,1.,9., 15.,7.,13.,5.);\n' +
      '  return (m[q.x + q.y*4] + 0.5) / 16.0;\n}\n' +
      'bool kwFonduPointille(float alpha, vec2 fc){ return alpha > kwBayer4(fc); }\n'
  };
  GLSL.taa = GLSL.taaFn +
    'vec3 kwTaaPasse(sampler2D tCur, sampler2D tHist, vec2 uv, vec2 texel, float w){\n' +
    '  vec3 c = texture(tCur, uv).rgb, mn = c, mx = c;\n' +
    '  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){ vec3 n = texture(tCur, uv + vec2(float(i), float(j)) * texel).rgb; mn = min(mn, n); mx = max(mx, n); }\n' +
    '  return kwTaaResoudre(c, mn, mx, texture(tHist, uv).rgb, w);\n}\n';
  GLSL.reproj = 'vec2 kwReproj(float d, vec2 uv, mat4 invVP, mat4 vpPrec, out float ok){\n' +
    '  vec4 w = invVP * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); w /= w.w;\n' +
    '  vec4 p = vpPrec * w; vec2 q = p.xy / max(p.w, 1e-6) * 0.5 + 0.5;\n' +
    '  ok = step(0.0, p.w) * step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0); return q;\n}\n';
  /* Passe TAA avec vecteurs de mouvement : l'historique est lu là où le point se trouvait, écrêté par le voisinage, et son poids
     baisse quand le déplacement (en pixels) grandit. Hors écran ou derrière la caméra : image actuelle seule. */
  GLSL.taaMouvCorps =
    'vec3 kwTaaMouv(sampler2D tCur, sampler2D tHist, sampler2D tProf, vec2 uv, vec2 texel, mat4 invVP, mat4 vpPrec, float wRepos){\n' +
    '  vec3 c = texture(tCur, uv).rgb, mn = c, mx = c;\n' +
    '  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){ vec3 n = texture(tCur, uv + vec2(float(i), float(j)) * texel).rgb; mn = min(mn, n); mx = max(mx, n); }\n' +
    '  float ok; vec2 q = kwReproj(texture(tProf, uv).r, uv, invVP, vpPrec, ok);\n' +
    '  float px = length((uv - q) / texel); float w = wRepos * (1.0 - clamp(px / 8.0, 0.0, 1.0) * 0.9) * ok;\n' +
    '  return kwTaaResoudre(c, mn, mx, texture(tHist, q).rgb, w);\n}\n';
  /* ---- lot 5 : effets d'image (flou de mouvement, aberration, fantômes de lentille), principes publiés, aucun code de moteur ---- */
  GLSL.flouMouv =
    'vec3 kwFlouMouv(sampler2D t, vec2 uv, vec2 mouv, float force, int n){\n' +
    '  float len = length(mouv); mouv *= (len > 0.06) ? 0.06 / len : 1.0;\n' +
    '  vec3 s = vec3(0.0); int m = min(max(n, 2), 16);\n' +
    '  for (int i = 0; i < 16; i++){ if (i >= m) break; float k = float(i) / float(m - 1) - 0.5; s += texture(t, clamp(uv + mouv * force * k, vec2(0.001), vec2(0.999))).rgb; }\n' +
    '  return s / float(m);\n}\n';
  GLSL.aberration =
    'vec2 kwAberrationDecalage(vec2 uv, float force){ vec2 d = uv - 0.5; return d * force * dot(d, d) * 4.0; }\n' +
    'vec3 kwAberration(sampler2D t, vec2 uv, float force){ vec2 o = kwAberrationDecalage(uv, force); return vec3(texture(t, uv + o).r, texture(t, uv).g, texture(t, uv - o).b); }\n';
  GLSL.fantomes =
    'vec2 kwFantomeUV(vec2 uv, float i, float disp){ return uv + (vec2(0.5) - uv) * (i * disp); }\n' +
    'float kwFantomePoids(float i){ return 1.0 / (1.0 + i); }\n';
  GLSL.occlusion =
    'float kwAO(sampler2D tProf, vec2 uv, float rayonUV, float rayonMonde, float biais, float force, int n){\n' +
    '  float zc = texture(tProf, uv).r, o = 0.0; int m = min(max(n, 4), 24);\n' +
    '  for (int i = 0; i < 24; i++){ if (i >= m) break; float k = (float(i) + 0.5) / float(m); float r = sqrt(k) * rayonUV, a = float(i) * 2.399963;\n' +
    '    float d = zc - texture(tProf, uv + vec2(cos(a), sin(a)) * r).r;\n' +
    '    o += (d > biais) ? 1.0 - clamp((d - biais) / rayonMonde, 0.0, 1.0) : 0.0; }\n' +
    '  return 1.0 - clamp(force * o / float(m), 0.0, 1.0);\n}\n';
  GLSL.vecObjet =
    'vec2 kwVecObjet(vec3 pAct, vec3 pPrec, mat4 vpAct, mat4 vpPrec){\n' +
    '  vec4 a = vpAct * vec4(pAct, 1.0), b = vpPrec * vec4(pPrec, 1.0);\n' +
    '  if (a.w <= 0.0 || b.w <= 0.0) return vec2(0.0);\n' +
    '  return (a.xy / a.w - b.xy / b.w) * 0.5;\n}\n';
  GLSL.taaMouv = GLSL.taaFn + GLSL.reproj + GLSL.taaMouvCorps;   // autonome ; `tout` assemble les mêmes morceaux sans doublon
  GLSL.tout = [GLSL.aces, GLSL.grade, GLSL.fresnel, GLSL.sh9, GLSL.brouillardHauteur, GLSL.triplanar, GLSL.pom, GLSL.ditherFondu, GLSL.taa, GLSL.reproj, GLSL.taaMouvCorps, GLSL.flouMouv, GLSL.aberration, GLSL.fantomes, GLSL.occlusion, GLSL.vecObjet].join('\n');


  /* ============================== TAA COMPLET (jitter + vecteurs de mouvement + historique) ============================== */
  /* À brancher entre le rendu de la scène (dans une cible avec texture de profondeur) et la dernière passe plein écran.
       var T = KwFX_UNREAL_RENDU.taaCreer(THREE, { poidsRepos: 0.9, sequence: 8 });
       // chaque image : T.debut(camera, largeur, hauteur);  rendu scène -> cible ;  var tex = T.resoudre(renderer, cible.texture, cible.depthTexture);  T.fin(camera);
       // puis utiliser `tex` à la place de cible.texture.
     Seul le mouvement de la caméra est compensé ; `T.reinitialiser()` après un changement de taille (fait tout seul si la taille change). */
  function taaCreer(THREE, o) {
    o = o || {};
    var T = { actif: true, poidsRepos: o.poidsRepos != null ? o.poidsRepos : 0.9, sequence: o.sequence || 8, image: 0, w: 0, h: 0, jit: [0, 0],
      valide: false, rt: [null, null], cur: 0, vpPrec: new THREE.Matrix4(), vpAct: new THREE.Matrix4(), invVP: new THREE.Matrix4(), ref: new THREE.PerspectiveCamera() };
    var scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    var mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
      uniforms: { tCur: { value: null }, tHist: { value: null }, tProf: { value: null }, uTexel: { value: new THREE.Vector2(1, 1) },
        uInvVP: { value: T.invVP }, uVpPrec: { value: T.vpPrec }, uW: { value: T.poidsRepos } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: 'uniform sampler2D tCur,tHist,tProf;uniform vec2 uTexel;uniform mat4 uInvVP,uVpPrec;uniform float uW;varying vec2 vUv;\n' +
        GLSL.taaMouv.replace(/texture\(/g, 'texture2D(') + 'void main(){gl_FragColor=vec4(kwTaaMouv(tCur,tHist,tProf,vUv,uTexel,uInvVP,uVpPrec,uW),1.);}' });
    var quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; scene.add(quad);
    function cible(w, h) { return new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: false }); }
    T.reinitialiser = function () { T.valide = false; T.image = 0; };
    /* Début d'image : calcule la matrice SANS jitter (caméra de référence), puis applique le décalage de Halton. */
    T.debut = function (camera, w, h) {
      if (!T.actif) return;
      T.ref.fov = camera.fov; T.ref.aspect = camera.aspect; T.ref.near = camera.near; T.ref.far = camera.far; T.ref.updateProjectionMatrix();
      camera.updateMatrixWorld(); T.vpAct.multiplyMatrices(T.ref.projectionMatrix, camera.matrixWorldInverse);
      T.jit = appliquerJitter(camera, w, h, T.image++, T.sequence);
    };
    T.fin = function (camera) { if (T.actif) effacerJitter(camera); };
    T.resoudre = function (renderer, texCouleur, texProfondeur) {
      if (!T.actif) return texCouleur;
      var w = texCouleur.image && texCouleur.image.width || T.w, h = texCouleur.image && texCouleur.image.height || T.h;
      var transition = false;
      if (!T.rt[0]) {
        for (var i = 0; i < 2; i++) T.rt[i] = cible(w, h);
        T.w = w; T.h = h; T.valide = false;
      } else if (T.w !== w || T.h !== h) {
        /* Résolution dynamique (KwFX Perf, Échelle) : l'historique se relit en coordonnées d'écran (uv), il reste donc valable à une autre taille.
           On ne jette que la cible où l'on va écrire ; l'autre est refaite à l'image suivante. Poids réduit une image pour masquer le flou du rééchantillonnage. */
        T.rt[1 - T.cur].dispose(); T.rt[1 - T.cur] = cible(w, h);
        T.w = w; T.h = h; T.changements = (T.changements || 0) + 1; transition = T.valide;
      } else if (T.rt[1 - T.cur].width !== w || T.rt[1 - T.cur].height !== h) {
        T.rt[1 - T.cur].dispose(); T.rt[1 - T.cur] = cible(w, h);
      }
      var lit = T.rt[T.cur], ecrit = T.rt[1 - T.cur];
      T.invVP.copy(T.vpAct).invert();
      mat.uniforms.tCur.value = texCouleur; mat.uniforms.tProf.value = texProfondeur; mat.uniforms.tHist.value = lit.texture;
      mat.uniforms.uTexel.value.set(1 / w, 1 / h); mat.uniforms.uW.value = T.poidsUtilise = T.valide ? (transition ? T.poidsRepos * 0.6 : T.poidsRepos) : 0;
      var ancien = renderer.getRenderTarget();
      renderer.setRenderTarget(ecrit); renderer.render(scene, cam); renderer.setRenderTarget(ancien);
      T.cur = 1 - T.cur; T.vpPrec.copy(T.vpAct); T.valide = true;
      return ecrit.texture;
    };
    return T;
  }

  var SAVOIR = {
    sujet: 'techniques-unreal-rendu', version: VERSION, date: DATE, moduleNom: 'kwelafe-fx-unreal-rendu.js',
    resume: 'Rendu à la manière d\'Unreal Engine, écrit pour KwFX : LOD par taille à l\'écran avec hystérésis et fondu pointillé, HLOD, ombres en cascade stabilisées, jitter de Halton, ambiance par harmoniques sphériques, brouillard exponentiel de hauteur, exposition automatique, ACES, triplanaire, occlusion de parallaxe, Fresnel. Chaque fonction a un jumeau GLSL vérifié contre le JavaScript.',
    types: [
      { id: 'lod', nom: 'LOD et HLOD', regle: 'Choisir le LOD par la taille à l\'écran (pas par la distance seule), avec hystérésis de 10 à 15 % ; regrouper les objets lointains en une grappe dessinée d\'un seul bloc.' },
      { id: 'ombres', nom: 'Ombres en cascade', regle: 'Coupes mi-logarithmiques, sphère englobante stable, centre calé sur les texels de l\'ombre : aucun scintillement quand la caméra bouge.' },
      { id: 'ambiance', nom: 'Ambiance et brouillard', regle: 'Lumière ambiante tirée du ciel par SH9 ; brouillard plus dense près du sol, intégré exactement le long du rayon.' },
      { id: 'taa-mouvement', nom: 'TAA et vecteurs de mouvement', regle: 'Jitter de Halton sur une caméra de référence, historique relu là où le point était (reprojection depuis la profondeur), écrêté par le voisinage 3x3 ; seul le mouvement de la caméra est compensé, pas celui des objets.' },
      { id: 'etalonnage', nom: 'Étalonnage des couleurs', regle: 'Température, lift / gamma / gain, contraste, saturation, vignette et grain dans cet ordre, en espace d\'affichage (0 à 1) ; un seul passage à la fin du rendu, pas un par effet.' },
      { id: 'effets-image', nom: 'Flou de mouvement, aberration, fantômes', regle: 'Flou de mouvement de caméra : moyenner l\'image le long du vecteur de mouvement, longueur limitée à 6 % de l\'écran, force 0,5 typique, jamais sur un objet qui bouge seul (il n\'a pas de vecteur). Aberration chromatique très douce, plus forte vers les bords. Fantômes de lentille symétriques autour du centre, de plus en plus faibles. Tous trois coupables et réglables, aucun par défaut sur un jeu d\'enfants.' },
      { id: 'occlusion', nom: 'Occlusion ambiante', regle: 'Comparer la profondeur linéaire du point à celle de ses voisins sur un disque de Vogel fixe (sans bruit, donc sans grésillement) : un voisin plus proche l\'assombrit, sauf s\'il est au-delà du rayon monde (pas de halo autour des silhouettes). Rayon en écran 2 % environ, 12 échantillons, à couper en premier quand l\'image ralentit. Se multiplie sur la lumière ambiante, jamais sur le soleil direct.' },
      { id: 'vecteur-objet', nom: 'Vecteur de mouvement par objet', regle: 'Projeter le point de l\'objet avec la caméra actuelle, moins le même point (position précédente de l\'objet) avec la caméra précédente. Il faut donc garder, par objet mobile, sa matrice ou sa position de l\'image précédente. Un objet immobile retrouve exactement le vecteur de la caméra ; un point derrière la caméra n\'a pas de vecteur fiable (pas de flou, pas d\'historique).' },
      { id: 'exposition', nom: 'Exposition et tonemapping', regle: 'Exposition automatique en vues (EV), plus rapide vers le clair que vers le sombre ; ACES pour la sortie.' }
    ],
    regles: ['Aucun code d\'Unreal Engine n\'est repris.', 'WebGL2 requis pour le GLSL, repli sur le rendu actuel du jeu sinon.', 'Ne pas empiler avec KwFX Cinéma (qui a déjà son tonemapping) sans les comparer à l\'œil.', 'Le jitter n\'est pas du TAA : il manque la passe de résolution.'],
    pieges: ['Le LOD par taille à l\'écran dépend du champ de vision : recalculer quand il change.', 'Les cascades supposent une lumière directionnelle.', 'Aucune mesure d\'images par seconde sur iPhone ou iPad.', 'Le flou de mouvement lit N échantillons par pixel (8 par défaut, 16 au plus) : à couper le premier quand l\'image ralentit.', 'Le TAA garde son historique quand la résolution dynamique change (poids réduit une image) ; si la taille change à chaque image, le flou de rééchantillonnage s\'accumule : fixer la résolution par paliers.'],
    sources: ['Dimitrov, « Cascaded Shadow Maps », NVIDIA 2007', 'Ramamoorthi et Hanrahan, « An Efficient Representation for Irradiance Environment Maps », 2001', 'Tatarchuk, « Practical Parallax Occlusion Mapping », 2006', 'Narkowicz, « ACES Filmic Tone Mapping Curve », 2016', 'Documentation d\'Unreal Engine : HLOD, Exponential Height Fog, Auto Exposure, Cascaded Shadow Maps']
  };


  /* ============================== EFFETS D'IMAGE (lot 5) ============================== */
  /* Flou de mouvement de caméra : on moyenne l'image le long du vecteur de mouvement (celui de `vecteurMouvement`), comme un obturateur ouvert.
     ech(u, v) → [r,g,b] ; mouv en uv ; force = part du mouvement gardée (0 aucun flou, 1 obturateur grand ouvert, 0,5 typique).
     La longueur du mouvement est limitée à `max` (0,06 d'écran) : un saut de caméra ne bave pas sur tout l'écran. */
  function limiterMouvement(mouv, max) {
    max = max != null ? max : 0.06; var l = Math.sqrt(mouv[0] * mouv[0] + mouv[1] * mouv[1]);
    return l > max ? [mouv[0] * max / l, mouv[1] * max / l] : [mouv[0], mouv[1]];
  }
  function flouMouvement(ech, uv, mouv, force, n) {
    var m = Math.min(16, Math.max(2, n | 0 || 8)), d = limiterMouvement(mouv), f = force != null ? force : 0.5, s = [0, 0, 0], i, k, c, u, v;
    for (i = 0; i < m; i++) {
      k = i / (m - 1) - 0.5; u = borne(uv[0] + d[0] * f * k, 0.001, 0.999); v = borne(uv[1] + d[1] * f * k, 0.001, 0.999);
      c = ech(u, v); s[0] += c[0]; s[1] += c[1]; s[2] += c[2];
    }
    return [s[0] / m, s[1] / m, s[2] / m];
  }
  /* Aberration chromatique : le rouge et le bleu s'écartent du centre, de plus en plus vers les bords (lentille bon marché). Gardée très douce. */
  function aberrationDecalage(uv, force) { var dx = uv[0] - 0.5, dy = uv[1] - 0.5, k = force * (dx * dx + dy * dy) * 4; return [dx * k, dy * k]; }
  function aberration(ech, uv, force) {
    var o = aberrationDecalage(uv, force);
    return [ech(uv[0] + o[0], uv[1] + o[1])[0], ech(uv[0], uv[1])[1], ech(uv[0] - o[0], uv[1] - o[1])[2]];
  }
  /* Fantômes de lentille : des reflets du soleil placés symétriquement par rapport au centre de l'écran, de plus en plus faibles. */
  function fantomes(uv, n, dispersion) {
    var r = [], i, d = dispersion != null ? dispersion : 0.35;
    for (i = 1; i <= (n || 3); i++) r.push({ u: uv[0] + (0.5 - uv[0]) * i * d, v: uv[1] + (0.5 - uv[1]) * i * d, poids: 1 / (1 + i) });
    return r;
  }

  /* Occlusion ambiante par la profondeur : les creux et les pieds d'objets s'assombrissent. `prof(u, v)` rend la profondeur LINÉAIRE (distance à la caméra).
     Des voisins plus proches que le point (écart > biais) l'occultent, de moins en moins s'ils sont loin devant (au-delà de rayonMonde : ignorés, pas de halo autour des silhouettes).
     Disque de Vogel fixe (sans bruit) : l'image ne grésille pas. Retourne 1 (aucune occlusion) à 0. */
  function occlusionAmbiante(prof, uv, p) {
    p = p || {}; var n = Math.min(24, Math.max(4, (p.echantillons | 0) || 12)), r = p.rayonUV != null ? p.rayonUV : 0.02, rm = p.rayonMonde != null ? p.rayonMonde : 1,
      b = p.biais != null ? p.biais : 0.02, f = p.force != null ? p.force : 1, zc = prof(uv[0], uv[1]), o = 0, i, k, rr, a, d;
    for (i = 0; i < n; i++) {
      k = (i + 0.5) / n; rr = Math.sqrt(k) * r; a = i * 2.399963;
      d = zc - prof(uv[0] + Math.cos(a) * rr, uv[1] + Math.sin(a) * rr);
      o += d > b ? 1 - borne((d - b) / rm, 0, 1) : 0;
    }
    return 1 - borne(f * o / n, 0, 1);
  }

  var API = {
    version: VERSION, tailleEcran: tailleEcran, choisirLOD: choisirLOD, fonduLOD: fonduLOD, bayer4: bayer4, fonduPointille: fonduPointille,
    regrouperHLOD: regrouperHLOD, choisirHLOD: choisirHLOD, coupesCascade: coupesCascade, sphereTranche: sphereTranche, cascades: cascades,
    halton: halton, jitter: jitter, appliquerJitter: appliquerJitter, effacerJitter: effacerJitter, poidsHistorique: poidsHistorique, resoudreTAA: resoudreTAA,
    reprojeter: reprojeter, vecteurMouvement: vecteurMouvement, taaCreer: taaCreer,
    flouMouvement: flouMouvement, limiterMouvement: limiterMouvement, aberration: aberration, aberrationDecalage: aberrationDecalage, fantomes: fantomes, occlusionAmbiante: occlusionAmbiante, vecteurObjet: vecteurObjet, fusionnerMouvement: fusionnerMouvement,
    sh9: sh9, brouillardHauteur: brouillardHauteur, luminanceMoyenne: luminanceMoyenne, expositionAuto: expositionAuto,
    aces: aces, gradation: gradation, fresnelSchlick: fresnelSchlick, poidsTriplanaire: poidsTriplanaire, glsl: GLSL, savoir: SAVOIR
  };
  global.KwFX_UNREAL_RENDU = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* mémoire absente : rien à faire */ } }
})(typeof window !== 'undefined' ? window : globalThis);
