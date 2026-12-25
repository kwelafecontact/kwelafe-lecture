/* KwFX Fond marin 1.0 : le sable du fond de la mer (calcul pur) et les vagues qui font la lumière.
 * Le sable ne disparaît jamais : ce qui est soulevé quitte le fond, dérive, retombe et fait un dépôt.
 *   const V = KwFX_FONDMARIN.vagues({ houle: 1 });           // trains d'ondes périodiques sur 12 m
 *   const S = KwFX_FONDMARIN.sable({ n: 192, taille: 24 });  // S.soulever, S.verser, S.maj, S.volume
 * Valeurs de chute, de pente et de soulèvement : repères, pas des mesures.
 */
(function (global) {
  'use strict';
  var VERSION = '1.0', TUILE = 12;

  /* vagues : nombres d'onde entiers (le motif se raccorde), pulsation de l'eau profonde w = racine(g k) */
  var TRAINS = [[2, 1, .046], [3, -1, .030], [1, 3, .022], [4, 3, .016], [6, -2, .011], [5, 6, .0085], [9, 3, .0058], [-4, 10, .0050], [13, -5, .0033], [11, 12, .0027], [18, 6, .0019], [-9, 19, .0016]];
  function vagues(o) {
    var h = o && o.houle != null ? o.houle : 1;
    var L = TRAINS.map(function (t, i) { var kx = 2 * Math.PI * t[0] / TUILE, kz = 2 * Math.PI * t[1] / TUILE, k = Math.hypot(kx, kz); return { kx: kx, kz: kz, a: t[2] * (.35 + .65 * h), w: Math.sqrt(9.81 * k), p: i * 2.399963 }; });
    return { trains: L, tuile: TUILE, hauteur: function (x, z, t) { var y = 0; for (var i = 0; i < L.length; i++) { var q = L[i]; y += q.a * Math.sin(q.kx * x + q.kz * z - q.w * t + q.p); } return y; } };
  }

  function sable(o) {
    o = o || {};
    var n = o.n || 192, taille = o.taille || 24, pas = taille / (n - 1), aire = pas * pas, max = o.grains || 9000;
    var H = new Float32Array(n * n), G = new Float32Array(max * 3), W = new Float32Array(max * 3), Q = new Float32Array(max), A = new Float32Array(max), tete = 0, depose = 0, enEau = 0, sale = true, actif = new Uint8Array(n * n), liste = [];
    var rnd = o.hasard || Math.random;

    /* les rides de houle du départ : crêtes un peu sinueuses, espacées d'environ 60 cm */
    for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) {
      var x = i * pas - taille / 2, z = j * pas - taille / 2;
      var s = Math.sin(2 * Math.PI * (z + .22 * Math.sin(x * .9) + .09 * Math.sin(x * 2.3 + z)) / .62);
      H[j * n + i] = .024 * (s + .25 * s * s) + .10 * Math.sin(x * .31 + 1) * Math.sin(z * .27) + .03 * Math.sin(x * 1.1 + z * .7);
    }
    function cellule(x, z) { var u = (x + taille / 2) / pas, v = (z + taille / 2) / pas; return [u, v]; }
    function hauteur(x, z) {
      var c = cellule(x, z), u = Math.max(0, Math.min(n - 1.001, c[0])), v = Math.max(0, Math.min(n - 1.001, c[1])), i = u | 0, j = v | 0, a = u - i, b = v - j, p = j * n + i;
      return (H[p] * (1 - a) + H[p + 1] * a) * (1 - b) + (H[p + n] * (1 - a) + H[p + n + 1] * a) * b;
    }
    function reveiller(p) { if (!actif[p]) { actif[p] = 1; liste.push(p); } }
    /* ajoute (vol > 0) ou retire du sable, réparti sur un disque en cloche ; rend le volume exact */
    function ajouter(x, z, vol, rayon) {
      var c = cellule(x, z), r = Math.max(1, rayon / pas), i0 = Math.max(1, Math.floor(c[0] - r)), i1 = Math.min(n - 2, Math.ceil(c[0] + r)), j0 = Math.max(1, Math.floor(c[1] - r)), j1 = Math.min(n - 2, Math.ceil(c[1] + r)), tot = 0, i, j, d, w, P = [];
      for (j = j0; j <= j1; j++) for (i = i0; i <= i1; i++) { d = ((i - c[0]) * (i - c[0]) + (j - c[1]) * (j - c[1])) / (r * r); if (d < 1) { w = (1 - d) * (1 - d); tot += w; P.push(j * n + i, w); } }
      if (!tot) return 0;
      for (i = 0; i < P.length; i += 2) { H[P[i]] += vol * P[i + 1] / tot / aire; reveiller(P[i]); }
      sale = true; return vol;
    }
    function grain(x, y, z, vx, vy, vz, vol) {
      var k = tete; tete = (tete + 1) % max;
      if (Q[k] > 0) poser(k);
      G[k * 3] = x; G[k * 3 + 1] = y; G[k * 3 + 2] = z; W[k * 3] = vx; W[k * 3 + 1] = vy; W[k * 3 + 2] = vz; Q[k] = vol; A[k] = 0; enEau += vol;
    }
    function poser(k) { var v = Q[k]; if (v <= 0) return; ajouter(G[k * 3], G[k * 3 + 2], v, pas * 1.6); Q[k] = 0; enEau -= v; depose += v; }
    /* un poisson passe au ras du fond : le sable part avec son mouvement */
    function soulever(x, z, force, vx, vz) {
      var nb = Math.round(14 + 70 * force), vol = .00006 + .0007 * force, r = .10 + .18 * force, y = hauteur(x, z);
      ajouter(x, z, -vol, r);
      for (var k = 0; k < nb; k++) {
        var a = rnd() * 6.2832, d = Math.sqrt(rnd()) * r, e = .08 + .45 * rnd() * (.3 + force);
        grain(x + Math.cos(a) * d, y + .015, z + Math.sin(a) * d, Math.cos(a) * e * .7 + (vx || 0) * .35, .08 + rnd() * .55 * (.3 + force), Math.sin(a) * e * .7 + (vz || 0) * .35, vol / nb);
      }
    }
    /* un apport de sable qui descend dans l'eau : il construit un tas */
    function verser(x, y, z, vol, nb) { for (var k = 0; k < nb; k++) grain(x + (rnd() - .5) * .14, y - rnd() * .2, z + (rnd() - .5) * .14, (rnd() - .5) * .05, -.25 - rnd() * .2, (rnd() - .5) * .05, vol / nb); }
    /* un tas plus raide que le sable mouillé ne tient pas : il s'éboule */
    function ebouler(tours) {
      var limite = Math.tan(32 * Math.PI / 180) * pas;
      for (var t = 0; t < tours && liste.length; t++) {
        var cur = liste; liste = [];
        for (var k = 0; k < cur.length; k++) {
          var p = cur[k]; actif[p] = 0; var i = p % n, j = (p / n) | 0;
          if (i < 1 || j < 1 || i > n - 2 || j > n - 2) continue;
          var V = [p - 1, p + 1, p - n, p + n];
          for (var m = 0; m < 4; m++) { var q = V[m], d = H[p] - H[q]; if (Math.abs(d) > limite) { var x = (Math.abs(d) - limite) * .24 * (d > 0 ? 1 : -1); H[p] -= x; H[q] += x; reveiller(p); reveiller(q); sale = true; } }
        }
      }
    }
    function maj(dt, courant) {
      courant = courant || 0;
      var amorti = Math.exp(-2.4 * dt);
      for (var k = 0; k < max; k++) {
        if (Q[k] <= 0) continue;
        var i = k * 3; A[k] += dt;
        W[i] = courant + (W[i] - courant) * amorti; W[i + 2] *= amorti;
        var chute = .07 + .06 * ((k * 7919) % 101) / 101;            /* sable fin à moyen : quelques centimètres à la seconde */
        W[i + 1] = -chute + (W[i + 1] + chute) * amorti;
        G[i] += W[i] * dt; G[i + 1] += W[i + 1] * dt; G[i + 2] += W[i + 2] * dt;
        if (Math.abs(G[i]) > taille / 2 - .3 || Math.abs(G[i + 2]) > taille / 2 - .3) { G[i] = Math.max(.3 - taille / 2, Math.min(taille / 2 - .3, G[i])); G[i + 2] = Math.max(.3 - taille / 2, Math.min(taille / 2 - .3, G[i + 2])); }
        if (W[i + 1] < 0 && G[i + 1] <= hauteur(G[i], G[i + 2]) + .004) poser(k);
      }
      ebouler(3);
    }
    function volume() { var s = 0; for (var i = 0; i < H.length; i++) s += H[i]; return s * aire; }
    return { n: n, taille: taille, pas: pas, H: H, G: G, Q: Q, A: A, max: max, hauteur: hauteur, ajouter: ajouter, soulever: soulever, verser: verser, maj: maj, ebouler: ebouler, volume: volume,
      enEau: function () { return enEau; }, depose: function () { return depose; }, change: function () { var s = sale; sale = false; return s; } };
  }

  var SAVOIR = {
    sujet: 'fond marin : sable qui se soulève et se redépose, caustiques, rayons sous l’eau', version: VERSION, date: '2026-12-24', moduleNom: 'kwelafe-fx-fondmarin.js',
    resume: 'Calcul pur du fond de la mer : grille de sable conservée (soulever, verser, chute, éboulement au-delà de 32 degrés) et trains de vagues périodiques sur 12 m d’où sortent les caustiques et les rayons.',
    quand: ['scène sous l’eau', 'poisson qui fouille ou passe au ras du sable', 'rayons de soleil sous la surface'],
    regles: [
      'Le sable soulevé n’est jamais détruit : le volume du fond plus le volume en eau reste constant.',
      'La lumière sous l’eau vient des vraies vagues : les taches du fond et les rayons sortent du même calcul.',
      'Vu de dessous, le ciel tient dans un cercle ; au-delà, la surface est un miroir.',
      'Vitesse de chute, pente d’éboulement et soulèvement sont des repères, pas des mesures.' ] };
  var API = { version: VERSION, TUILE: TUILE, vagues: vagues, sable: sable, savoir: SAVOIR, regles: function () { return SAVOIR.regles.slice(); } };
  global.KwFX_FONDMARIN = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
})(typeof window !== 'undefined' ? window : globalThis);
