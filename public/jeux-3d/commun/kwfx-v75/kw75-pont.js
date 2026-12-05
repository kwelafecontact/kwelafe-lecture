/* Pont KwFX V7.5 pour les jeux 2D Kwélafé.
   Le noyau moderne (kwfx-v73.browser.js, livré avec KwFX V7.5) apporte : lumière physique (graphics.shade), brume de distance
   (graphics.atmosphere), eau avec reflet de Fresnel (graphics.water), sol mouillé (graphics.surface), vent (behavior.wind),
   pulsations d'effets (gameplay.feel) et qualité adaptative (performance).
   Ce pont ne dessine rien tout seul sur le canvas du jeu : il fabrique des sprites éclairés et des valeurs, le jeu garde sa boucle et ses effets.
   Sans le noyau (chargement raté), toutes les fonctions rendent la valeur d'avant et le jeu continue comme avant. */
(function (root) {
  'use strict';
  var SRC = '/jeux-3d/commun/kwfx-v75/kwfx-v73.browser.js?v=75';
  var K = { version: '7.5-pont-2', noyau: null, pret: false, erreur: null, _p: null };

  function init() {
    try {
      // les animations de Kwélafé ignorent le réglage « Réduire les animations » (consigne de KWélafé)
      var opt = { mode: '2.5d', reducedMotion: false };
      K.noyau = root.KwFX && root.KwFX.unified && root.KwFX.unified.createCore ? root.KwFX.unified.createCore(opt) : root.KwFXV73.create(opt);
      K.pret = true; K.erreur = null;
    } catch (e) { K.erreur = String(e && e.message || e); K.pret = false; }
  }
  /** Charge le noyau une seule fois ; la promesse ne rejette jamais. */
  K.charger = function () {
    if (K._p) return K._p;
    K._p = new Promise(function (ok) {
      if (root.KwFXV73) { init(); ok(K); return; }
      var s = document.createElement('script'); s.src = SRC; s.async = true;
      s.onload = function () { init(); ok(K); };
      s.onerror = function () { K.erreur = 'chargement du noyau'; ok(K); };
      document.head.appendChild(s);
    });
    return K._p;
  };

  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var css = function (c, a) { return 'rgba(' + Math.round(clamp(c[0], 0, 1) * 255) + ',' + Math.round(clamp(c[1], 0, 1) * 255) + ',' + Math.round(clamp(c[2], 0, 1) * 255) + ',' + (a === undefined ? 1 : a) + ')'; };

  /* ------------------------------------------------------------------ lumière
     Trois ambiances : plein jour, soir doré, ciel couvert (pluie, brume, orage). La direction est dans le repère de l'écran
     (x à droite, y en haut, z vers le joueur) : le soleil est à droite et haut dans le ciel, un peu de face pour que les volumes se lisent. */
  var LUMIERES = {
    jour:    { dir: [0.55, 0.62, 0.56], intensite: 2.3, ambiance: 0.5, chaud: [1.0, 0.93, 0.78], haze: [0.86, 0.94, 0.96], ombre: 0.2, allonge: 0.45 },
    soir:    { dir: [0.88, 0.3, 0.36],  intensite: 2.0, ambiance: 0.4, chaud: [1.0, 0.66, 0.38], haze: [0.97, 0.78, 0.62], ombre: 0.26, allonge: 1.25 },
    couvert: { dir: [0.28, 0.9, 0.34],  intensite: 1.15, ambiance: 0.84, chaud: [0.8, 0.88, 0.96], haze: [0.8, 0.86, 0.9], ombre: 0.07, allonge: 0.2 }
  };
  K.lumieres = LUMIERES;
  /** Nom d'ambiance pour une situation : soir (0 à 1) et temps (« soleil », « vent », « brume », « pluie », « orage »). */
  K.ambiance = function (soir, temps) {
    if (temps === 'pluie' || temps === 'orage' || temps === 'brume') return 'couvert';
    return soir > 0.45 ? 'soir' : 'jour';
  };

  /* ------------------------------------------------------------------ valeurs physiques du noyau */
  /** Part de brume (0 à 1) à une distance donnée : 1 − atmosphere(), le calcul du noyau. */
  K.brume = function (distance, densite) {
    if (!K.pret) return 0;
    try { return clamp(1 - K.noyau.graphics.atmosphere(distance, densite), 0, 1); } catch (e) { return 0; }
  };
  /** Eau : reflet de Fresnel (0 à 1) selon l'angle de vue, et transmission selon la profondeur. Rend null sans le noyau. */
  K.eau = function (cosinus, profondeur, absorption) {
    if (!K.pret) return null;
    try { return K.noyau.graphics.water(clamp(cosinus, 0, 1), Math.max(0, profondeur), Math.max(0, absorption)); } catch (e) { return null; }
  };
  /** Brillance d'un sol selon l'humidité : rugosité de départ, réduite quand le sol est mouillé. */
  K.mat = function (rugosite, humidite) {
    if (!K.pret) return rugosite;
    try { return K.noyau.graphics.surface(rugosite, humidite); } catch (e) { return rugosite; }
  };
  /** Lumière sur une couleur (albédo 0 à 1 par canal) : cosinus de l'angle, ambiance, intensité. */
  K.eclaire = function (rgb, ndotl, amb, intensite, rebond) {
    if (!K.pret) return rgb;
    try { return K.noyau.graphics.shade(rgb, { normal: ndotl, intensity: intensite, ambient: amb, bounce: rebond === undefined ? 0.3 : rebond }); } catch (e) { return rgb; }
  };
  /** Vent : balancement horizontal d'un végétal (environ −0,5 à 0,5), selon la force du vent en m/s, le temps en secondes et la souplesse (0 à 1). */
  K.vent = function (vitesse, temps, souplesse) {
    if (!K.pret) return 0;
    try { return K.noyau.behavior.wind(0, Math.max(0, vitesse), temps, clamp(souplesse, 0, 1))[0]; } catch (e) { return 0; }
  };

  /* ------------------------------------------------------------------ pulsations (feel) */
  var PAS = { scale: 1, highlight: 0, active: false };
  /** Déclenche une pulsation (« prise », « commune », « choc »…), force de 0 à 1. */
  K.pulse = function (id, force) {
    if (!K.pret) return;
    try { K.noyau.gameplay.feel.trigger(id, root.performance.now(), clamp(force === undefined ? 1 : force, 0, 1)); } catch (e) { /* rien */ }
  };
  /** Pulsation en cours : échelle (1 à 1,16) et halo (0 à 1). */
  K.pulses = function () {
    if (!K.pret) return PAS;
    try {
      var l = K.noyau.gameplay.feel.sample(root.performance.now()), s = 1, h = 0;
      for (var i = 0; i < l.length; i++) { if (l[i].scale > s) s = l[i].scale; if (l[i].highlight > h) h = l[i].highlight; }
      return l.length ? { scale: s, highlight: h, active: true } : PAS;
    } catch (e) { return PAS; }
  };

  /* ------------------------------------------------------------------ qualité adaptative (performance) */
  /** À appeler à chaque image avec la durée de l'image en secondes ; rend l'échelle de qualité du noyau, de 0,5 à 1. */
  K.qualite = function (dt) {
    if (!K.pret || !(dt > 0)) return 1;
    try { var p = K.noyau.performance.frame(clamp(dt * 1000, 1, 1000), { hidden: !!root.document.hidden }); return p && p.scale ? p.scale : 1; } catch (e) { return 1; }
  };

  /* ------------------------------------------------------------------ table de lumière du noyau
     Pour chaque ambiance, 64 valeurs : lumière reçue (0 à 1 de cosinus) rapportée à celle d'une surface de face. Calculées par graphics.shade. */
  var TABLES = {};
  function table(nom) {
    if (TABLES[nom]) return TABLES[nom];
    var a = LUMIERES[nom] || LUMIERES.jour, n = 64, t = new Float32Array(n + 1), i;
    var Lz = a.dir[2] / Math.sqrt(a.dir[0] * a.dir[0] + a.dir[1] * a.dir[1] + a.dir[2] * a.dir[2]);
    var ref = K.eclaire([0.5, 0.5, 0.5], Lz, a.ambiance, a.intensite)[1] || 1;
    for (i = 0; i <= n; i++) t[i] = K.eclaire([0.5, 0.5, 0.5], i / n, a.ambiance, a.intensite)[1] / ref;
    TABLES[nom] = t; return t;
  }

  /* ------------------------------------------------------------------ relief : un sprite peint, éclairé comme un objet en volume
     La forme du sprite (son alpha, flouté) donne une hauteur ; la hauteur donne une normale ; la normale reçoit la lumière du noyau.
     Le résultat est une copie du sprite avec ombre côté opposé au soleil et reflet chaud côté soleil. */
  var RELIEFS = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  function flou(src, w, h, r) {
    // moyenne glissante séparable (deux passes), r en pixels
    var tmp = new Float32Array(w * h), out = new Float32Array(w * h), x, y, s, k, d = r * 2 + 1;
    for (y = 0; y < h; y++) {
      s = 0; for (k = -r; k <= r; k++) s += src[y * w + clamp(k, 0, w - 1)];
      for (x = 0; x < w; x++) { tmp[y * w + x] = s / d; s += src[y * w + clamp(x + r + 1, 0, w - 1)] - src[y * w + clamp(x - r, 0, w - 1)]; }
    }
    for (x = 0; x < w; x++) {
      s = 0; for (k = -r; k <= r; k++) s += tmp[clamp(k, 0, h - 1) * w + x];
      for (y = 0; y < h; y++) { out[y * w + x] = s / d; s += tmp[clamp(y + r + 1, 0, h - 1) * w + x] - tmp[clamp(y - r, 0, h - 1) * w + x]; }
    }
    return out;
  }
  /** Copie du sprite éclairée pour l'ambiance donnée (force de 0 à 1). Sprite d'origine rendu tel quel si le noyau manque.
      Avec « seulementCache », ne calcule rien : rend null si la copie n'existe pas encore (le jeu étale alors le calcul sur plusieurs images). */
  K.relief = function (cv, ambiance, force, seulementCache) {
    if (!K.pret || !RELIEFS) return seulementCache ? null : cv;
    var nom = ambiance || 'jour', f = force === undefined ? 0.7 : force, m = RELIEFS.get(cv);
    if (!m) { m = {}; RELIEFS.set(cv, m); }
    if (m[nom]) return m[nom];
    if (seulementCache) return null;
    var res = cv;
    try {
      var W = cv.width, H = cv.height, e = Math.max(1, Math.round(Math.max(W, H) / 150)), w = Math.ceil(W / e), h = Math.ceil(H / e);
      // calcul à basse résolution (un pixel pour e × e du sprite), puis la carte de lumière est étirée sur le sprite entier
      var bas = document.createElement('canvas'); bas.width = w; bas.height = h;
      var gb = bas.getContext('2d', { willReadFrequently: true }); gb.drawImage(cv, 0, 0, w, h);
      var img = gb.getImageData(0, 0, w, h), px = img.data, A = new Float32Array(w * h), Lm = new Float32Array(w * h), i;
      for (i = 0; i < w * h; i++) { A[i] = px[i * 4 + 3] / 255; Lm[i] = (0.3 * px[i * 4] + 0.59 * px[i * 4 + 1] + 0.11 * px[i * 4 + 2]) / 255; }
      // hauteur : forme générale (alpha très flou) et détail (alpha peu flou, un peu de clair-obscur du dessin)
      var g1 = flou(A, w, h, Math.max(2, Math.round(Math.min(w, h) * 0.09))), g2 = flou(A, w, h, 1), gl = flou(Lm, w, h, 1), Ht = new Float32Array(w * h);
      for (i = 0; i < w * h; i++) Ht[i] = (g1[i] * 1.0 + g2[i] * 0.28 + gl[i] * 0.16 * A[i]) * Math.min(w, h) * 0.2;
      var a = LUMIERES[nom] || LUMIERES.jour, tb = table(nom), ll = Math.sqrt(a.dir[0] * a.dir[0] + a.dir[1] * a.dir[1] + a.dir[2] * a.dir[2]);
      var Lx = a.dir[0] / ll, Lu = a.dir[1] / ll, Lz = a.dir[2] / ll;
      var carte = document.createElement('canvas'); carte.width = w; carte.height = h;
      var gc = carte.getContext('2d'), out = gc.createImageData(w, h), od = out.data, x, y;
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
        i = y * w + x;
        var dx = Ht[y * w + Math.min(w - 1, x + 1)] - Ht[y * w + Math.max(0, x - 1)], dy = Ht[Math.min(h - 1, y + 1) * w + x] - Ht[Math.max(0, y - 1) * w + x];
        // normale : la pente monte vers le centre ; l'écran descend quand y augmente, donc « en haut » = −dy
        var nx = -dx, nu = dy, nz = 2, nl = Math.sqrt(nx * nx + nu * nu + nz * nz);
        var d = clamp((nx * Lx + nu * Lu + nz * Lz) / nl, 0, 1), mm = tb[Math.round(d * 64)];
        // m < 1 : ombre (multiplication) ; m > 1 : reflet chaud (addition)
        var ombre = 1 - (1 - Math.min(1, mm)) * f, clair = Math.max(0, mm - 1) * f;
        od[i * 4] = Math.round(clamp(ombre, 0, 1) * 255); od[i * 4 + 1] = od[i * 4]; od[i * 4 + 2] = od[i * 4];
        od[i * 4 + 3] = 255;
        // le reflet est mis à part, dans une seconde carte stockée dans le canal alpha d'une copie : on le calcule plus bas
        Lm[i] = clair;
      }
      gc.putImageData(out, 0, 0);
      var carte2 = document.createElement('canvas'); carte2.width = w; carte2.height = h;
      var g2c = carte2.getContext('2d'), o2 = g2c.createImageData(w, h), d2 = o2.data;
      for (i = 0; i < w * h; i++) { var c = clamp(Lm[i] * 0.9, 0, 0.6); d2[i * 4] = Math.round(a.chaud[0] * 255 * c); d2[i * 4 + 1] = Math.round(a.chaud[1] * 255 * c); d2[i * 4 + 2] = Math.round(a.chaud[2] * 255 * c); d2[i * 4 + 3] = 255; }
      g2c.putImageData(o2, 0, 0);
      res = document.createElement('canvas'); res.width = W; res.height = H;
      var g = res.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(cv, 0, 0);
      g.globalCompositeOperation = 'multiply'; g.drawImage(carte, 0, 0, W, H);
      g.globalCompositeOperation = 'lighter'; g.drawImage(carte2, 0, 0, W, H);
      g.globalCompositeOperation = 'destination-in'; g.drawImage(cv, 0, 0);
    } catch (err) { K.erreur = 'relief : ' + (err && err.message || err); res = cv; }
    m[nom] = res; return res;
  };

  /* ------------------------------------------------------------------ brume sur un sprite (perspective aérienne) */
  var VOILES = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  /** Copie du sprite fondue vers la couleur de l'air à la part de brume donnée (0 à 1, par paliers de 5 %). */
  K.voile = function (cv, part, ambiance) {
    if (!VOILES || part < 0.04) return cv;
    var niveau = Math.round(part * 20), cle = niveau + (ambiance || 'jour'), m = VOILES.get(cv);
    if (!m) { m = {}; VOILES.set(cv, m); }
    if (m[cle]) return m[cle];
    var a = LUMIERES[ambiance || 'jour'] || LUMIERES.jour, c2 = document.createElement('canvas'); c2.width = cv.width; c2.height = cv.height;
    var g = c2.getContext('2d'); g.drawImage(cv, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = css(a.haze, niveau / 20); g.fillRect(0, 0, c2.width, c2.height);
    m[cle] = c2; return c2;
  };

  root.Kw75 = K;
})(globalThis);
