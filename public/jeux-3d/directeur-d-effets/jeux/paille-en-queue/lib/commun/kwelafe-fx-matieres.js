/* KwFX Matières v1.1 (15 décembre 2026)
 * Règle de KWélafé pour le Directeur d'effets : on ne dessine plus en aplats vectoriels,
 * on peint avec des textures (matière, relief, lumière).
 *
 * Ce module donne aux scènes 2D (canvas) et SVG de KwFX :
 *   - des tuiles de matière sans couture, avec le relief éclairé cuit dedans
 *     (les 67 matières de KwFX_TEXTURES quand il est chargé, plus cuivre martelé, acier brossé, fonte, brique, terre cuite) ;
 *   - de quoi les poser sur un dessin existant : texturer() sur le tracé courant, peindre(), perspective(), volume(), lumiere(), nuages() ;
 *   - pour le SVG : svgMotif() (remplissage par une image de matière) et svgVolume() (filtre de volume, reflet et ombre portée) ;
 *   - fond() : un mur et une table peints, avec lumière de fenêtre ;
 *   - aplats() : la part d'aplats d'une image, pour contrôler qu'un rendu est bien texturé.
 *
 * v1.1 : calque() et poserCalque() donnent matière, arêtes éclairées et ombre portée à tout ce qui est encore dessiné au trait
 *        (plantes, fruits, cibles) sans réécrire le dessin ; liquide() peint un liquide (profondeur, reflets du verre, ménisque, miroitement).
 *
 * Rien n'agit au chargement. `?matieres=0` ou KwFX_MATIERES.regler({ actif: false }) rend l'ancien dessin.
 * Aucune image copiée : tout est fabriqué par le code. Mesuré dans Chromium seulement, non testé sur iPhone/iPad.
 */
(function (global) {
  'use strict';
  var VERSION = '1.1.0', TWO_PI = Math.PI * 2;
  var cache = {}, etat = { actif: true, plein: false };
  try { if (global.location && /[?&]matieres=0\b/.test(global.location.search)) etat.actif = false; if (global.location && /[?&]matieres=plein\b/.test(global.location.search)) etat.plein = true; } catch (e) {}

  /* ---------- bruit périodique (pour les matières propres au module) ---------- */
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function modulo(a, n) { return ((a % n) + n) % n; }
  function hash(i, j, g) { var n = Math.sin(i * 127.1 + j * 311.7 + g * 74.7) * 43758.5453; return n - Math.floor(n); }
  function lisse(t) { return t * t * (3 - 2 * t); }
  function valeur(x, y, px, py, g) {
    var xi = Math.floor(x), yi = Math.floor(y), fx = lisse(x - xi), fy = lisse(y - yi);
    var a = hash(modulo(xi, px), modulo(yi, py), g), b = hash(modulo(xi + 1, px), modulo(yi, py), g), c = hash(modulo(xi, px), modulo(yi + 1, py), g), d = hash(modulo(xi + 1, px), modulo(yi + 1, py), g);
    return mix(mix(a, b, fx), mix(c, d, fx), fy);
  }
  function fbm(u, v, fx, fy, oct, g) { var s = 0, a = .5, n = 0; for (var o = 0; o < oct; o++) { s += a * valeur(u * fx, v * fy, fx, fy, g + o * 17); n += a; a *= .5; fx *= 2; fy *= 2; } return s / n; }
  function cellules(u, v, n, g) {
    var x = u * n, y = v * n, xi = Math.floor(x), yi = Math.floor(y), f1 = 9, f2 = 9;
    for (var j = -1; j <= 1; j++) for (var i = -1; i <= 1; i++) {
      var cx = xi + i, cy = yi + j, px = cx + hash(modulo(cx, n), modulo(cy, n), g), py = cy + hash(modulo(cx, n), modulo(cy, n), g + 5), d = Math.sqrt((px - x) * (px - x) + (py - y) * (py - y));
      if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
    }
    return [f1, f2];
  }
  function rampe(stops, t) {
    t = borne(t, 0, 1); for (var i = 1; i < stops.length; i++) if (t <= stops[i][0]) { var a = stops[i - 1], b = stops[i], k = (t - a[0]) / Math.max(1e-6, b[0] - a[0]); return [mix(a[1], b[1], k), mix(a[2], b[2], k), mix(a[3], b[3], k)]; }
    var z = stops[stops.length - 1]; return [z[1], z[2], z[3]];
  }

  /* Bois : planches en long, fil étiré, cernes qui ondulent, nœuds, joints sombres. */
  function bois(u, v, g, rangs) {
    var vr = v * rangs, ri = Math.floor(vr), fv = vr - ri, dec = hash(ri, 3, g) , uu = u + dec, ton = (hash(ri, 9, g + 2) - .5) * .22;
    var cx = hash(ri, 5, g + 3), cy = .3 + .4 * hash(ri, 6, g + 4), du = Math.min(Math.abs(u - cx), 1 - Math.abs(u - cx)) * 2.2, dv = (fv - cy), nd = Math.sqrt(du * du + dv * dv * 9);
    var onde = .09 * fbm(uu, v, 2, rangs, 2, g + 20) + .05 * Math.exp(-nd * nd * 40), cernes = .5 + .5 * Math.sin(TWO_PI * ((fv + onde) * 7 + 2.2 * fbm(uu, v, 2, rangs * 2, 2, g + 30)) + nd * 0);
    var fil = fbm(uu, v, 3, rangs * 40, 3, g + 40), noeud = Math.exp(-nd * nd * 260);
    var t = .5 + ton + .3 * (cernes - .5) + .34 * (fil - .5) - .55 * noeud;
    if (Math.min(fv, 1 - fv) < .022) t = .03;
    return borne(t, 0, 1);
  }

  /* Matières propres au module : f(u, v, graine) -> hauteur 0..1, palette, force du relief. */
  var PROPRES = {
    'cuivre-martele': { quoi: 'cuivre martelé d\'alambic', relief: .55, pal: [[0, 132, 62, 26], [.45, 186, 104, 56], [.8, 216, 140, 88], [1, 240, 180, 132]],
      f: function (u, v, g) { var c = cellules(u, v, 15, g); return borne(.34 + .5 * lisse(borne(c[0] * 1.25, 0, 1)) + .22 * (fbm(u, v, 3, 3, 3, g + 9) - .5), 0, 1); } },
    'acier-brosse': { quoi: 'acier brossé', relief: .7, pal: [[0, 96, 106, 116], [.5, 176, 186, 194], [1, 240, 244, 247]],
      f: function (u, v, g) { return borne(.5 + .9 * (fbm(u, v, 2, 96, 3, g) - .5) + .25 * (fbm(u, v, 3, 3, 2, g + 4) - .5), 0, 1); } },
    'fonte': { quoi: 'fonte et fer noirci', relief: 1.2, pal: [[0, 26, 24, 24], [.6, 62, 58, 56], [1, 112, 106, 100]],
      f: function (u, v, g) { return borne(.45 + .7 * (fbm(u, v, 24, 24, 3, g) - .5) + .3 * (fbm(u, v, 4, 4, 2, g + 3) - .5), 0, 1); } },
    'brique': { quoi: 'brique de foyer', relief: 1.4, pal: [[0, 196, 180, 156], [.16, 110, 46, 28], [.6, 168, 82, 52], [1, 206, 122, 84]],
      f: function (u, v, g) {
        var r = 8, c = 4, vr = v * r, ri = Math.floor(vr), cu = u * c + (ri & 1) * .5, ci = Math.floor(cu), fu = cu - ci, fv = vr - ri;
        if (Math.min(fu, 1 - fu) < .035 || Math.min(fv, 1 - fv) < .09) return .04 + .08 * fbm(u, v, 30, 30, 2, g + 2);
        return borne(.5 + (hash(modulo(ci, c), modulo(ri, r), g + 7) - .5) * .45 + .5 * (fbm(u, v, 18, 18, 3, g) - .5), .2, 1);
      } },
    'planches': { quoi: 'planches de bois, fil et nœuds', relief: .8, pal: [[0, 58, 34, 18], [.12, 104, 66, 38], [.55, 158, 108, 66], [1, 204, 156, 104]], f: function (u, v, g) { return bois(u, v, g, 4); } },
    'planches-sombres': { quoi: 'bois sombre de bâti', relief: .8, pal: [[0, 28, 18, 12], [.12, 58, 40, 28], [.55, 92, 66, 46], [1, 132, 100, 72]], f: function (u, v, g) { return bois(u, v, g, 4); } },
    'bois-clair': { quoi: 'bois clair de planche à découper', relief: .6, pal: [[0, 150, 104, 60], [.12, 190, 142, 90], [.55, 216, 172, 118], [1, 238, 204, 156]], f: function (u, v, g) { return bois(u, v, g, 2); } },
    'vegetal': { quoi: 'limbe de feuille et tige : grain fin, nervures', relief: 1.1, pal: [[0, 44, 92, 30], [.5, 86, 150, 52], [1, 150, 200, 96]],
      f: function (u, v, g) { return borne(.5 + .6 * (fbm(u, v, 10, 10, 4, g) - .5) + .22 * (fbm(u, v, 4, 30, 2, g + 6) - .5), 0, 1); } },
    'eau-vive': { quoi: 'miroitement d\'un liquide', relief: .4, pal: [[0, 40, 96, 150], [.6, 90, 160, 210], [1, 220, 240, 250]],
      f: function (u, v, g) { var n1 = fbm(u, v, 4, 4, 3, g), n2 = fbm(u + n1 * .35, v + n1 * .2, 6, 6, 2, g + 7), r = 1 - Math.abs(2 * n2 - 1); return borne(.12 + .85 * r * r * r, 0, 1); } },
    'terre-cuite': { quoi: 'terre cuite', relief: .9, pal: [[0, 124, 58, 30], [.5, 186, 98, 56], [1, 226, 150, 100]],
      f: function (u, v, g) { return borne(.5 + .7 * (fbm(u, v, 6, 6, 4, g) - .5) + .12 * (hash(Math.floor(u * 997), Math.floor(v * 991), g) - .5), 0, 1); } }
  };

  /* ---------- fabrication des tuiles ---------- */
  function brut(nom, taille, graine) {
    var P = PROPRES[nom], T = global.KwFX_TEXTURES, w = taille, data, haut = new Float32Array(w * w), x, y, o;
    if (P) {
      data = new Uint8ClampedArray(w * w * 4);
      for (y = 0; y < w; y++) for (x = 0; x < w; x++) { var t = P.f((x + .5) / w, (y + .5) / w, graine), c = rampe(P.pal, t); o = (y * w + x) * 4; data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; data[o + 3] = 255; haut[y * w + x] = t; }
      return { data: data, haut: haut, relief: P.relief };
    }
    if (T && T.lister().indexOf(nom) >= 0) {
      data = T.generer(nom, { taille: w, graine: graine }).data;
      for (o = 0; o < w * w; o++) haut[o] = (data[o * 4] * .299 + data[o * 4 + 1] * .587 + data[o * 4 + 2] * .114) / 255;
      return { data: data, haut: haut, relief: 1 };
    }
    /* repli : un grain neutre, pour ne jamais casser une scène si une matière manque */
    data = new Uint8ClampedArray(w * w * 4);
    for (y = 0; y < w; y++) for (x = 0; x < w; x++) { var k = fbm((x + .5) / w, (y + .5) / w, 8, 8, 4, graine), q = 110 + 60 * k; o = (y * w + x) * 4; data[o] = data[o + 1] = data[o + 2] = q; data[o + 3] = 255; haut[y * w + x] = k; }
    return { data: data, haut: haut, relief: 1, repli: true };
  }
  /* Relief cuit dans la tuile : lumière venue d'en haut à gauche, bouclage respecté (la tuile reste sans couture). */
  function eclairer(B, w, force) {
    var d = B.data, h = B.haut, k = 2.6 * force * B.relief, x, y;
    for (y = 0; y < w; y++) for (x = 0; x < w; x++) {
      var xm = (x + w - 1) % w, xp = (x + 1) % w, ym = (y + w - 1) % w, yp = (y + 1) % w;
      var s = 1 + k * ((h[y * w + xp] - h[y * w + xm]) + (h[yp * w + x] - h[ym * w + x])), o = (y * w + x) * 4;
      s = borne(s, .45, 1.6); d[o] *= s; d[o + 1] *= s; d[o + 2] *= s;
    }
  }
  function neutraliser(d, n, contraste) {
    var s = 0, i, g = new Float32Array(n); for (i = 0; i < n; i++) { g[i] = d[i * 4] * .299 + d[i * 4 + 1] * .587 + d[i * 4 + 2] * .114; s += g[i]; }
    s /= n; for (i = 0; i < n; i++) { var v = borne(128 + (g[i] - s) * contraste, 0, 255); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; }
  }
  function donnees(nom, opt) {
    opt = opt || {}; var w = opt.taille || 192, g = opt.graine == null ? 1 : opt.graine, B = brut(nom, w, g);
    if (opt.relief !== 0) eclairer(B, w, opt.relief == null ? 1 : opt.relief);
    if (opt.neutre || opt.voile) neutraliser(B.data, w * w, opt.contraste || 1.7);
    if (opt.voile) { var dv = B.data, kv = opt.voile === true ? .5 : opt.voile; for (var iv = 0; iv < w * w; iv++) { var gv = dv[iv * 4]; if (gv < 128) { dv[iv * 4] = dv[iv * 4 + 1] = dv[iv * 4 + 2] = 0; dv[iv * 4 + 3] = (128 - gv) * 2 * kv; } else { dv[iv * 4] = dv[iv * 4 + 1] = dv[iv * 4 + 2] = 255; dv[iv * 4 + 3] = (gv - 128) * 2 * kv; } } }   /* voile : noir ou blanc, plus ou moins transparent, à poser en « source-atop » */
    return { w: w, h: w, data: B.data, repli: !!B.repli };
  }
  function tuile(nom, opt) {
    opt = opt || {}; var cle = [nom, opt.taille || 192, opt.graine == null ? 1 : opt.graine, opt.voile ? 'v' + opt.voile + '/' + (opt.contraste || 1.7) : opt.neutre ? 'n' + (opt.contraste || 1.7) : 'c', opt.relief == null ? 1 : opt.relief].join('|');
    if (cache[cle]) return cache[cle];
    var D = donnees(nom, opt), c = document.createElement('canvas'); c.width = D.w; c.height = D.h;
    c.getContext('2d').putImageData(new ImageData(D.data, D.w, D.h), 0, 0); c._kwRepli = D.repli;
    return (cache[cle] = c);
  }
  function urlTuile(nom, opt) { return tuile(nom, opt).toDataURL('image/png'); }

  /* ---------- pose sur un canvas ---------- */
  function ratio(ctx) { try { var m = ctx.getTransform(); return Math.max(.25, Math.sqrt(Math.abs(m.a * m.d - m.b * m.c))); } catch (e) { return 1; } }
  var motifs = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  function motif(ctx, nom, opt) {
    opt = opt || {}; var s = (opt.echelle || 1) / (opt.net === false ? 1 : ratio(ctx)), dx = opt.dx || 0, dy = opt.dy || 0;
    var cle = [nom, opt.taille || 192, opt.graine == null ? 1 : opt.graine, opt.voile ? 'v' + opt.voile + '/' + (opt.contraste || 1.7) : opt.neutre ? 'n' + (opt.contraste || 1.7) : 'c', opt.relief == null ? 1 : opt.relief, Math.round(s * 1000), Math.round(dx), Math.round(dy)].join('|'), M = motifs && motifs.get(ctx);
    if (M && M[cle]) return M[cle];
    var p = ctx.createPattern(tuile(nom, opt), 'repeat');
    try { p.setTransform(new DOMMatrix([s, 0, 0, s, dx, dy])); } catch (e) {}
    if (motifs) { if (!M) { M = {}; motifs.set(ctx, M); } M[cle] = p; }
    return p;
  }
  /* Pose la matière sur le TRACÉ COURANT (après le fill de la couleur de base) : la teinte reste, le grain et le relief arrivent. */
  function texturer(ctx, nom, opt) {
    opt = opt || {}; var o = { taille: opt.taille, graine: opt.graine, voile: opt.voile, neutre: opt.couleur ? false : true, contraste: opt.contraste, echelle: opt.echelle, dx: opt.dx, dy: opt.dy, relief: opt.relief };
    var op = ctx.globalCompositeOperation, al = ctx.globalAlpha, fs = ctx.fillStyle;
    ctx.globalCompositeOperation = opt.mode || (opt.couleur ? 'source-over' : 'overlay'); ctx.globalAlpha = al * (opt.force == null ? .85 : opt.force);
    ctx.fillStyle = motif(ctx, nom, o); ctx.fill();
    ctx.globalCompositeOperation = op; ctx.globalAlpha = al; ctx.fillStyle = fs;
  }
  function peindre(ctx, nom, x, y, w, h, opt) {
    opt = opt || {}; ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.fillStyle = motif(ctx, nom, opt); ctx.globalAlpha *= opt.force == null ? 1 : opt.force; if (opt.mode) ctx.globalCompositeOperation = opt.mode; ctx.fillRect(x, y, w, h);
    if (opt.teinte) { ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = opt.teinte; ctx.fillRect(x, y, w, h); }
    ctx.restore();
  }
  /* Sol en perspective : le grain est fin au loin et grossit vers le premier plan. */
  function perspective(ctx, nom, x, y, w, h, opt) {
    opt = opt || {}; var n = opt.bandes || 6, loin = opt.loin || .35, pres = opt.pres || 1.5, y0 = y;
    for (var i = 0; i < n; i++) {
      var k = (i + 1) / n, hb = h * (2 * (i + 1)) / (n * (n + 1)), e = mix(loin, pres, k * k);
      var o = { taille: opt.taille, graine: opt.graine, neutre: opt.neutre, contraste: opt.contraste, echelle: e * (opt.echelle || 1), dx: x + w / 2, dy: y0 };
      ctx.save(); ctx.beginPath(); ctx.rect(x, y0 - .5, w, hb + 1); ctx.clip();
      if (opt.mode) ctx.globalCompositeOperation = opt.mode; ctx.globalAlpha *= (opt.force == null ? 1 : opt.force) * mix(opt.brume == null ? .6 : opt.brume, 1, k);
      ctx.fillStyle = motif(ctx, nom, o); ctx.fillRect(x, y0 - .5, w, hb + 1); ctx.restore(); y0 += hb;
    }
  }
  /* Volume d'une forme posée (planche de culture, caisse) : arête claire en haut, ombre en bas, ombre de contact. */
  function volume(ctx, x, y, w, h, opt) {
    opt = opt || {}; var f = opt.force == null ? 1 : opt.force, g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, 'rgba(255,244,214,' + .34 * f + ')'); g.addColorStop(.22, 'rgba(255,244,214,0)'); g.addColorStop(.62, 'rgba(30,14,4,0)'); g.addColorStop(1, 'rgba(30,14,4,' + .42 * f + ')');
    var fs = ctx.fillStyle; ctx.fillStyle = g; ctx.fill(); ctx.fillStyle = fs;
  }
  function lumiere(ctx, x, y, w, h, opt) {
    opt = opt || {}; var f = opt.force == null ? 1 : opt.force, cx = x + w * (opt.cx == null ? .3 : opt.cx), cy = y + h * (opt.cy == null ? .2 : opt.cy), R = Math.max(w, h);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * .8); g.addColorStop(0, opt.couleur || 'rgba(255,236,190,' + .28 * f + ')'); g.addColorStop(1, 'rgba(255,236,190,0)');
    ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    var v = ctx.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * .35, x + w / 2, y + h / 2, R * .75); v.addColorStop(0, 'rgba(20,10,4,0)'); v.addColorStop(1, 'rgba(20,10,4,' + .3 * f * (opt.vignette == null ? 1 : opt.vignette) + ')');
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = v; ctx.fillRect(x, y, w, h); ctx.restore();
  }
  /* Nuages peints (bruit, bord doux), fabriqués une fois par taille. */
  function nuages(ctx, x, y, w, h, opt) {
    opt = opt || {}; var cle = 'nuages|' + (opt.graine || 1) + '|' + (opt.couverture || .5), c = cache[cle];
    if (!c) {
      var W = 256, H = 96, d = new Uint8ClampedArray(W * H * 4), cv = opt.couverture == null ? .5 : opt.couverture, i, j;
      for (j = 0; j < H; j++) for (i = 0; i < W; i++) {
        var u = (i + .5) / W, v = (j + .5) / H, n = fbm(u, v, 4, 3, 5, (opt.graine || 1) + 40), bas = fbm(u, v + .04, 4, 3, 5, (opt.graine || 1) + 40);
        var a = lisse(borne((n - (1 - cv) * .62) * 3.2, 0, 1)) * lisse(borne(Math.min(v, 1 - v) * 5, 0, 1)) * lisse(borne(Math.min(u, 1 - u) * 6, 0, 1)), omb = borne(.82 + (n - bas) * 9, .62, 1), o = (j * W + i) * 4;
        d[o] = 255 * omb; d[o + 1] = 255 * omb; d[o + 2] = 255 * Math.min(1, omb + .04); d[o + 3] = 235 * a;
      }
      c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').putImageData(new ImageData(d, W, H), 0, 0); cache[cle] = c;
    }
    ctx.save(); ctx.globalAlpha *= opt.force == null ? .9 : opt.force; ctx.imageSmoothingEnabled = true; ctx.drawImage(c, x, y, w, h); ctx.restore();
  }
  /* ---------- calque : matière, volume et ombre pour un dessin au trait ---------- */
  /* On dessine les plantes (ou tout autre dessin vectoriel) dans le calque au lieu de l'écran, puis poserCalque() le pose avec
   * son ombre portée, un grain de matière limité aux formes, une arête claire côté lumière et une arête sombre à l'opposé. */
  var calquesVus = [];
  function toile(H, cle, w, h) { var c = H[cle]; if (!c) { c = H[cle] = document.createElement('canvas'); } if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return c; }
  /* Niveaux : 2 = grain, arête claire et ombre portée ; 1 = grain seul ; 0 = dessin direct (calque() rend null).
   * Le calque se mesure lui-même et descend d'un niveau quand il dépasse son budget (7 ms par image en moyenne), pour ne jamais
   * faire ramer un appareil modeste. `?matieres=plein` ou regler({ plein: true }) garde le niveau 2. `zone` [x, y, l, h] limite le travail. */
  function calque(hote, cle, ctx, zone) {
    var src = ctx.canvas, H = hote['_kwCalque_' + cle]; if (!H) { H = hote['_kwCalque_' + cle] = { cle: cle, niveau: 2, n: 0, ms: 0, moyenne: 0 }; calquesVus.push(H); if (calquesVus.length > 24) calquesVus.shift(); } if (H.niveau <= 0 && !etat.plein) return null;
    var c = toile(H, 'c', src.width, src.height), q = c.getContext('2d'), d = ratio(ctx), Z = zone ? [Math.max(0, Math.floor(zone[0] * d)), Math.max(0, Math.floor(zone[1] * d)), Math.ceil(zone[2] * d), Math.ceil(zone[3] * d)] : [0, 0, c.width, c.height];
    Z[2] = Math.min(Z[2], c.width - Z[0]); Z[3] = Math.min(Z[3], c.height - Z[1]);
    q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; q.clearRect(Z[0], Z[1], Z[2], Z[3]);
    try { q.setTransform(ctx.getTransform()); } catch (e) {}
    H.canvas = c; H.ctx = q; H.Z = Z; H.t0 = (typeof performance !== 'undefined' ? performance.now() : 0); return H;
  }
  function poserCalque(ctx, H, opt) {
    /* Que des copies simples (pas de flou, pas de mélange « overlay ») : c'est ce qui reste rapide sur un appareil modeste. */
    opt = opt || {}; var c = H.canvas, q = H.ctx, Z = H.Z, zx = Z[0], zy = Z[1], w = Z[2], h = Z[3], d = ratio(ctx), f = opt.force == null ? 1 : opt.force, e = Math.max(1, Math.round((opt.arete == null ? 1.4 : opt.arete) * d));
    var niv = etat.plein ? 2 : H.niveau, t0 = typeof performance !== 'undefined' ? performance.now() : 0, t = null, r = null, riche = niv >= 2;
    if (riche && (opt.arete !== 0 || opt.ombre !== 0)) { t = toile(H, 't', c.width, c.height); r = t.getContext('2d'); r.setTransform(1, 0, 0, 1, 0, 0); r.globalAlpha = 1; }
    /* 1. arête claire côté lumière (en haut à gauche), fabriquée à partir de la silhouette */
    if (r && opt.arete !== 0) {
      r.globalCompositeOperation = 'source-over'; r.clearRect(zx, zy, w, h); r.drawImage(c, zx, zy, w, h, zx, zy, w, h);
      r.globalCompositeOperation = 'source-in'; r.fillStyle = '#fff8d8'; r.fillRect(zx, zy, w, h); r.globalCompositeOperation = 'destination-out'; r.drawImage(c, zx, zy, w, h, zx + e, zy + e, w, h); r.globalCompositeOperation = 'source-over';
    }
    q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-atop';
    /* 2. grain de matière : un voile clair et sombre, posé seulement là où il y a du dessin */
    if (opt.matiere !== false) { q.globalAlpha = f; q.fillStyle = motif(q, opt.matiere || 'vegetal', { voile: opt.voile || .5, contraste: opt.contraste || 1.6, echelle: (opt.echelle || .5) * d, net: false }); q.fillRect(zx, zy, w, h); }
    if (r && opt.arete !== 0) { q.globalAlpha = .5 * f; q.drawImage(t, zx, zy, w, h, zx, zy, w, h); }
    q.restore();
    ctx.save(); if (ctx.resetTransform) ctx.resetTransform(); else ctx.setTransform(1, 0, 0, 1, 0, 0);
    /* 3. ombre portée : la silhouette en sombre, décalée */
    if (r && opt.ombre !== 0) {
      r.globalCompositeOperation = 'source-over'; r.clearRect(zx, zy, w, h); r.drawImage(c, zx, zy, w, h, zx, zy, w, h); r.globalCompositeOperation = 'source-in'; r.fillStyle = '#121c08'; r.fillRect(zx, zy, w, h); r.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = opt.ombre == null ? .3 : opt.ombre; ctx.drawImage(t, zx, zy, w, h, zx + Math.round(3 * d), zy + Math.round(4 * d), w, h);
    }
    ctx.globalAlpha = 1; ctx.drawImage(c, zx, zy, w, h, zx, zy, w, h); ctx.restore();
    /* mesure : le dessin dans le calque et sa pose, moyenne sur 12 images, puis on descend d'un niveau si c'est trop lent */
    if (t0) { H.ms += performance.now() - t0; H.n++; if (H.n >= 12) { H.moyenne = H.ms / H.n; H.ms = 0; H.n = 0; if (!etat.plein && H.moyenne > (opt.budget || 7) && H.niveau > 0) H.niveau--; } }
  }
  /* Liquide dans un récipient : plus sombre au fond, reflets du verre, ménisque, miroitement qui dérive. `forme` : Path2D du récipient (ou rien). */
  function liquide(ctx, forme, x, y, w, h, opt) {
    opt = opt || {}; if (h < 2 || w < 2) return; var t = opt.t || 0, ag = opt.agite || 0, f = opt.force == null ? 1 : opt.force;
    ctx.save(); if (forme) ctx.clip(forme); ctx.beginPath(); ctx.rect(x - 2, y, w + 4, h + 2); ctx.clip();
    var g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(255,255,255,' + .26 * f + ')'); g.addColorStop(Math.min(.4, 10 / h), 'rgba(255,255,255,' + .06 * f + ')'); g.addColorStop(1, 'rgba(6,14,30,' + .34 * f + ')'); ctx.fillStyle = g; ctx.fillRect(x - 2, y, w + 4, h + 2);
    var ox = (t * (7 + ag * 30)) % 96, oy = (t * (3 + ag * 22)) % 96;
    ctx.save(); ctx.translate(ox, -oy); ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = (.3 + .3 * Math.min(1, ag)) * f; ctx.fillStyle = motif(ctx, 'eau-vive', { neutre: true, contraste: 1.3, echelle: .7 }); ctx.fillRect(x - 100, y - 4, w + 200, h + 104); ctx.restore();
    var r1 = ctx.createLinearGradient(x, 0, x + w, 0); r1.addColorStop(0, 'rgba(0,10,25,' + .2 * f + ')'); r1.addColorStop(.1, 'rgba(255,255,255,0)'); r1.addColorStop(.16, 'rgba(255,255,255,' + .3 * f + ')'); r1.addColorStop(.24, 'rgba(255,255,255,0)'); r1.addColorStop(.84, 'rgba(255,255,255,0)'); r1.addColorStop(.88, 'rgba(255,255,255,' + .14 * f + ')'); r1.addColorStop(.93, 'rgba(255,255,255,0)'); r1.addColorStop(1, 'rgba(0,10,25,' + .26 * f + ')');
    ctx.fillStyle = r1; ctx.fillRect(x - 2, y, w + 4, h + 2);
    ctx.fillStyle = 'rgba(255,255,255,' + .5 * f + ')'; ctx.fillRect(x - 2, y, w + 4, 1.4); ctx.fillStyle = 'rgba(0,12,30,' + .22 * f + ')'; ctx.fillRect(x - 2, y + 1.4, w + 4, 1.2);
    ctx.restore();
  }

  /* Dessin à bords doux sans ctx.filter (absent de vieux Safari) : on peint petit, puis on agrandit. */
  function doux(x, W, H, mode, f) {
    var k = 14, c = document.createElement('canvas'); c.width = Math.max(2, Math.round(W / k)); c.height = Math.max(2, Math.round(H / k));
    var q = c.getContext('2d'); q.scale(c.width / W, c.height / H); f(q);
    x.save(); x.globalCompositeOperation = mode || 'source-over'; x.imageSmoothingEnabled = true; try { x.imageSmoothingQuality = 'high'; } catch (e) {} x.drawImage(c, 0, 0, W, H); x.restore();
  }
  /* Fond d'atelier ou de cuisine : mur enduit et table en bois, lumière de fenêtre, ombre au pied du mur. */
  function fond(W, H, opt) {
    opt = opt || {}; var c = document.createElement('canvas'), d = opt.dpr || 1; c.width = Math.round(W * d); c.height = Math.round(H * d);
    var x = c.getContext('2d'), k = opt.coupe == null ? .62 : opt.coupe, yT = H * k; x.scale(d, d);
    peindre(x, opt.mur || 'enduit-chaux', 0, 0, W, yT, { echelle: 1.1, teinte: opt.teinteMur || '#f0dcb8' });
    /* lumière de fenêtre : un grand rectangle penché, bords doux */
    doux(x, W, H, 'soft-light', function (q) {
      q.beginPath(); q.rect(0, 0, W, yT); q.clip();
      q.fillStyle = 'rgba(255,240,200,.6)'; q.beginPath(); q.moveTo(W * .08, H * .06); q.lineTo(W * .36, H * .02); q.lineTo(W * .52, yT * 1.02); q.lineTo(W * .2, yT * 1.02); q.closePath(); q.fill();
      q.globalCompositeOperation = 'destination-out'; q.fillStyle = 'rgba(0,0,0,.75)'; q.beginPath(); q.moveTo(W * .2, 0); q.lineTo(W * .225, 0); q.lineTo(W * .385, yT * 1.02); q.lineTo(W * .355, yT * 1.02); q.closePath(); q.fill();
    });
    var gm = x.createLinearGradient(0, yT - H * .16, 0, yT); gm.addColorStop(0, 'rgba(50,28,10,0)'); gm.addColorStop(1, 'rgba(50,28,10,.34)'); x.fillStyle = gm; x.fillRect(0, yT - H * .16, W, H * .16);
    /* plinthe puis table */
    x.fillStyle = '#5b3a22'; x.fillRect(0, yT - 3, W, 6); x.beginPath(); x.rect(0, yT - 3, W, 6); texturer(x, 'planches-sombres', { echelle: .5 });
    x.fillStyle = opt.teinteSol || '#8a6240'; x.fillRect(0, yT, W, H - yT);
    perspective(x, opt.sol || 'planches', 0, yT, W, H - yT, { bandes: 5, loin: .7, pres: 1.9, brume: .85 });
    var gs = x.createLinearGradient(0, yT, 0, H); gs.addColorStop(0, 'rgba(30,14,4,.42)'); gs.addColorStop(.18, 'rgba(30,14,4,.08)'); gs.addColorStop(.7, 'rgba(255,230,180,.06)'); gs.addColorStop(1, 'rgba(30,14,4,.3)'); x.fillStyle = gs; x.fillRect(0, yT, W, H - yT);
    doux(x, W, H, 'soft-light', function (q) { q.fillStyle = 'rgba(255,236,190,.55)'; q.beginPath(); q.moveTo(W * .2, yT); q.lineTo(W * .52, yT); q.lineTo(W * .74, H); q.lineTo(W * .3, H); q.closePath(); q.fill(); });
    lumiere(x, 0, 0, W, H, { force: .8, cx: .3, cy: .25 });
    return c;
  }

  /* ---------- pose sur un SVG ---------- */
  var NS = 'http://www.w3.org/2000/svg', XL = 'http://www.w3.org/1999/xlink';
  function el(nom, at, parent) { var e = document.createElementNS(NS, nom); for (var k in at) e.setAttribute(k, at[k]); if (parent) parent.appendChild(e); return e; }
  /* Remplissage (ou trait) par une image de matière. Renvoie 'url(#id)'. */
  function svgMotif(defs, id, nom, opt) {
    opt = opt || {}; var t = opt.pas || 96, p = el('pattern', { id: id, patternUnits: 'userSpaceOnUse', width: t, height: t }, defs), url = urlTuile(nom, { taille: opt.taille || 192, graine: opt.graine, relief: opt.relief });
    var im = el('image', { width: t, height: t, preserveAspectRatio: 'none' }, p); im.setAttribute('href', url); im.setAttributeNS(XL, 'xlink:href', url);
    return 'url(#' + id + ')';
  }
  /* Filtre de volume : la forme devient un objet (arêtes éclairées, reflet, ombre portée). Renvoie 'url(#id)'. */
  function svgVolume(defs, id, opt) {
    opt = opt || {}; var r = opt.rayon == null ? 3.2 : opt.rayon, at = { id: id, 'color-interpolation-filters': 'sRGB' };
    if (opt.espace) { at.filterUnits = 'userSpaceOnUse'; at.x = '-2%'; at.y = '-2%'; at.width = '104%'; at.height = '104%'; } else { at.x = '-20%'; at.y = '-20%'; at.width = '140%'; at.height = '150%'; }
    var f = el('filter', at, defs), az = 232, elv = 54, F = opt.forme == null ? 10 : opt.forme;
    el('feGaussianBlur', { 'in': 'SourceAlpha', stdDeviation: r, result: 'b' }, f);
    var dl = el('feDiffuseLighting', { 'in': 'b', surfaceScale: opt.relief == null ? 4 : opt.relief, diffuseConstant: 1, 'lighting-color': '#ffffff', result: 'd' }, f); el('feDistantLight', { azimuth: az, elevation: elv }, dl);
    el('feComposite', { 'in': 'SourceGraphic', in2: 'd', operator: 'arithmetic', k1: 1.24, k2: 0, k3: 0, k4: 0, result: 'lit' }, f);
    var dernier = 'lit';
    if (F > 0) {   /* la grande forme : un flou large donne le bombé de la chaudière ou du tuyau */
      el('feGaussianBlur', { 'in': 'SourceAlpha', stdDeviation: F, result: 'bf' }, f);
      var df = el('feDiffuseLighting', { 'in': 'bf', surfaceScale: opt.bombe == null ? 7 : opt.bombe, diffuseConstant: 1, 'lighting-color': '#ffffff', result: 'dd' }, f); el('feDistantLight', { azimuth: az, elevation: elv }, df);
      el('feGaussianBlur', { 'in': 'dd', stdDeviation: 2.4, result: 'ddl' }, f);   /* efface les lignes de niveau dues au flou sur 8 bits */
      el('feComposite', { 'in': 'lit', in2: 'ddl', operator: 'arithmetic', k1: 1.22, k2: .04, k3: 0, k4: 0, result: 'lit2' }, f); dernier = 'lit2';
    }
    var sl = el('feSpecularLighting', { 'in': F > 0 ? 'bf' : 'b', surfaceScale: opt.bombe == null ? 7 : opt.bombe, specularConstant: opt.brillance == null ? .5 : opt.brillance, specularExponent: 34, 'lighting-color': opt.reflet || '#fff2d8', result: 's' }, f); el('feDistantLight', { azimuth: az, elevation: elv }, sl);
    el('feComposite', { 'in': 's', in2: 'SourceAlpha', operator: 'in', result: 's2' }, f);
    el('feComposite', { 'in': dernier, in2: 's2', operator: 'arithmetic', k1: 0, k2: 1, k3: 1, k4: 0, result: 'obj' }, f);
    if (opt.ombre === 0) return 'url(#' + id + ')';
    el('feGaussianBlur', { 'in': 'SourceAlpha', stdDeviation: 4.5, result: 'o1' }, f); el('feOffset', { 'in': 'o1', dx: 5, dy: 7, result: 'o2' }, f);
    var ct = el('feComponentTransfer', { 'in': 'o2', result: 'o3' }, f); el('feFuncA', { type: 'linear', slope: opt.ombre == null ? .34 : opt.ombre }, ct);
    var m = el('feMerge', {}, f); el('feMergeNode', { 'in': 'o3' }, m); el('feMergeNode', { 'in': 'obj' }, m);
    return 'url(#' + id + ')';
  }

  /* ---------- contrôle : part d'aplats ---------- */
  /* Un pixel est « plat » quand il a la même couleur que son voisin de droite et celui du dessous (à 2 près). 0 = tout est matière, 1 = tout est aplat. */
  function aplats(source, opt) {
    opt = opt || {}; var c = source.canvas || source, w = c.width, h = c.height, pas = opt.pas || 2, x, y, n = 0, p = 0, d;
    try { d = (c.getContext ? c.getContext('2d') : source).getImageData(0, 0, w, h).data; } catch (e) { return null; }
    for (y = 0; y < h - 1; y += pas) for (x = 0; x < w - 1; x += pas) {
      var o = (y * w + x) * 4, r = o + 4, b = o + w * 4; if (d[o + 3] < 8) continue; n++;
      if (Math.abs(d[o] - d[r]) + Math.abs(d[o + 1] - d[r + 1]) + Math.abs(d[o + 2] - d[r + 2]) <= 2 && Math.abs(d[o] - d[b]) + Math.abs(d[o + 1] - d[b + 1]) + Math.abs(d[o + 2] - d[b + 2]) <= 2) p++;
    }
    return n ? p / n : 0;
  }

  var SAVOIR = {
    sujet: 'matières : peindre avec des textures, plus d\'aplats vectoriels', version: VERSION, date: '2026-12-15', moduleNom: 'kwelafe-fx-matieres.js',
    resume: 'Règle de KWélafé (15 déc. 2026) : dans le Directeur d\'effets, on ne dessine plus en vectoriel. Chaque surface reçoit une matière (tuile sans couture, relief cuit), une lumière et une ombre.',
    regles: [
      'Aucune surface en aplat ou en simple dégradé : couleur de base, puis texturer() avec la matière qui convient, puis volume() ou lumiere().',
      'En SVG : remplir avec svgMotif() et poser svgVolume() sur le groupe de l\'objet.',
      'Fabriquer chaque tuile une seule fois (le module garde un cache) et peindre les fonds dans un canvas mis en cache, jamais à chaque image.',
      'Contrôler avec aplats() : la part d\'aplats d\'une scène texturée doit baisser nettement par rapport à l\'ancien dessin.',
      'Un dessin encore au trait (plantes, fruits, cibles) passe par calque() puis poserCalque() : matière, arêtes et ombre sans le réécrire.',
      'Un liquide se peint avec liquide() : jamais un aplat de couleur dans un récipient.',
      'Garder l\'ancien dessin en secours : si KwFX_MATIERES n\'est pas chargé ou si ?matieres=0, la scène doit toujours marcher.'
    ],
    pieges: ['poserCalque() coûte plusieurs copies plein écran par image : un seul calque par scène, une zone la plus petite possible ; il descend seul de niveau s\'il dépasse 7 ms.', 'Un filtre SVG posé sur un objet qui bouge à chaque image coûte cher : le réserver aux objets posés.', 'Le mode « overlay » garde la teinte seulement avec une tuile neutre (neutre: true).', 'Un trait sans épaisseur n\'a pas de boîte : pour un tuyau, utiliser svgVolume(defs, id, { espace: true }).']
  };
  var API = {
    version: VERSION, actif: function () { return etat.actif; }, regler: function (o) { if (o && o.actif != null) etat.actif = !!o.actif; if (o && o.plein != null) etat.plein = !!o.plein; return etat; },
    lister: function () { var T = global.KwFX_TEXTURES; return Object.keys(PROPRES).concat(T ? T.lister() : []); },
    info: function (nom) { if (PROPRES[nom]) return { nom: nom, quoi: PROPRES[nom].quoi, origine: 'KwFX_MATIERES' }; var T = global.KwFX_TEXTURES; if (T && T.lister().indexOf(nom) >= 0) { var i = T.info(nom); i.origine = 'KwFX_TEXTURES'; return i; } return null; },
    donnees: donnees, tuile: tuile, urlTuile: urlTuile, motif: motif, texturer: texturer, peindre: peindre, perspective: perspective, volume: volume, lumiere: lumiere, nuages: nuages, fond: fond,
    calque: calque, poserCalque: poserCalque, calques: function () { return calquesVus.map(function (H) { return { cle: H.cle, niveau: etat.plein ? 2 : H.niveau, moyenne: Math.round(H.moyenne * 10) / 10 }; }); }, liquide: liquide, svgMotif: svgMotif, svgVolume: svgVolume, aplats: aplats, vider: function () { cache = {}; }, savoir: SAVOIR
  };
  global.KwFX_MATIERES = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) {} }
})(typeof window !== 'undefined' ? window : globalThis);
