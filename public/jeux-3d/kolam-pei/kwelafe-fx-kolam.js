/*!
 * KwFX Kolam v2.2 « Lapoud » (17 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Dessin de poudre colorée au sol, à la façon des kolams et rangolis : pétales pointus en couches, feuilles nervurées,
 * rangées de pois blancs, fleur centrale, petites lampes autour. Tout est fait par le code (canvas 2D, aucune image),
 * le grain de la poudre vient d'un bruit généré une fois.
 *
 *   const k = KwFX_KOLAM.creer({ taille: 640, petales: 8, graine: 7, palette: 'fete' });
 *   k.dessiner(ctx, 1);                      // dessin complet, centré dans un carré de côté « taille » (ctx.canvas ou un tampon)
 *   const f = KwFX_KOLAM.floraison(canvas, { petales: 12, duree: 2600 });   // le dessin se pose du centre vers le bord
 *   f.demarrer(); f.arreter();
 *   KwFX_KOLAM.plan({ petales: 8, graine: 7 });   // la liste des couches (données pures, testable sans écran)
 *
 * Niveau de preuve : l'apparence suit deux photos de rangoli fournies par KWélafé (pétales jaunes bordés de rouge à pois blancs,
 * couronne de pétales arc-en-ciel, feuilles vertes nervurées, fleur bleue et violette au centre). Les proportions sont un « repère » :
 * ce n'est ni un motif traditionnel précis, ni une copie d'une œuvre. Rien n'est mesuré sur iPhone ni iPad.
 */
(function (global) {
  'use strict';
  var VERSION = '2.2', TAU = Math.PI * 2;
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function facile(t) { t = borne(t, 0, 1); return t * t * (3 - 2 * t); }
  function rng(s) { s = (s | 0) + 0x6D2B79F5; return function () { s = (s + 0x6D2B79F5) | 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* Palettes : couleurs de poudre. grand = pétales extérieurs, bord = liseré, accent = petits pétales entre les grands,
     arc = bandes des pétales de la couronne (du bord vers le cœur), feuille, centre = fleur du milieu. */
  var PALETTES = {
    fete:   { nom: 'Fête (jaune, rouge, bleu, vert)', grand: ['#ffd23a', '#f0a500'], bord: '#d8232a', accent: ['#e86aa8', '#7a2a8f'], arc: ['#d8232a', '#1f7fd8', '#2fae52', '#7b3fb8', '#f06aa8'], feuille: ['#3da83d', '#1d6f2a'], centre: ['#2a63c9', '#7a2a8f', '#d8232a'], pois: '#ffffff', lampe: '#d9a21a' },
    soleil: { nom: 'Coucher de soleil (orange, rose, violet)', grand: ['#ff9a2e', '#e2571e'], bord: '#8f1d5a', accent: ['#ffd23a', '#f06aa8'], arc: ['#8f1d5a', '#e2571e', '#ffd23a', '#c43a9b', '#ffe9a8'], feuille: ['#6aa83d', '#2e6f2a'], centre: ['#5a2a8f', '#c43a9b', '#ffd23a'], pois: '#fff7e0', lampe: '#e8b22a' },
    lagon:  { nom: 'Lagon (turquoise, bleu, vert)', grand: ['#3fd0c8', '#1a8fa8'], bord: '#134a7a', accent: ['#ffffff', '#9ad8ee'], arc: ['#134a7a', '#2fb0d8', '#2fae52', '#f5f1d8', '#1f7fd8'], feuille: ['#2fae52', '#14703a'], centre: ['#134a7a', '#2fb0d8', '#f5f1d8'], pois: '#ffffff', lampe: '#e6c34a' },
    letchi: { nom: 'Letchi (rouge, rose, vert)', grand: ['#e63a4a', '#b0182f'], bord: '#ffd23a', accent: ['#ffb3c1', '#e63a4a'], arc: ['#ffd23a', '#e63a4a', '#2fae52', '#f06aa8', '#ffffff'], feuille: ['#3da83d', '#1d6f2a'], centre: ['#b0182f', '#ffd23a', '#2fae52'], pois: '#fff3e0', lampe: '#e8b22a' }
  };
  function palette(p) { return typeof p === 'object' && p ? p : (PALETTES[p] || PALETTES.fete); }

  /* ======== 1. Le plan : des couches décrites en nombres (rayons relatifs, 1 = bord du dessin) ======== */
  function plan(o) {
    o = o || {}; var n = borne(Math.round(o.petales || 8), 5, 16), r = rng(o.graine == null ? 1 : o.graine), P = palette(o.palette), dec = (r() - .5) * .05, L = [];
    var st = (o.style | 0) % 5; if (st === 3) n = Math.min(n, 10);
    var V = [[.2, .27, .18, .105, 0], [.2, .31, .2, .09, .02], [.16, .22, .17, .1, -.02], [.18, .22, .15, .1, 0], [.2, .25, .2, .15, .03]][st];
    var pas = TAU / n;
    /* de l'extérieur vers l'intérieur : l'ordre de peinture */
    L.push({ type: 'lampes', n: n * 2, r: 1.0, taille: .032, couleur: P.lampe, plan: 0, P: P, style: st });
    L.push({ type: 'points', n: n * 4, r: .93, taille: .018, couleur: P.accent[1], rot: pas / 4, plan: 1 });
    L.push({ type: 'petale', n: n, r0: .36, r1: .92, l: V[0], rot: pas / 2 + dec, couleurs: P.accent, bord: null, plan: 2, nom: 'accents' });
    L.push({ type: 'petale', n: n, r0: .3, r1: 0.88 + V[4], l: V[1], rot: dec, couleurs: P.grand, bord: P.bord, ovales: { n: 4, couleur: P.pois }, plan: 3, nom: 'grands pétales' });
    L.push({ type: 'arc', n: n, r0: .24, r1: .6, l: V[2], rot: pas / 2 + dec, bandes: P.arc, pois: P.pois, plan: 4, nom: 'couronne arc-en-ciel' });
    L.push({ type: 'feuille', n: n, r0: .15, r1: .43, l: V[3], rot: dec, couleurs: P.feuille, plan: 5, nom: 'feuilles' });
    L.push({ type: 'disque', r: .27, couleur: P.centre[0], treillis: P.pois, plan: 6, nom: 'disque' });
    L.push({ type: 'anneaux', style: st, P: P, n: n, plan: 6.5 });
    L.push({ type: 'etoile', n: Math.max(5, Math.min(8, n)), r0: .035, r1: .19, couleurs: P.centre, plan: 7, nom: 'fleur du centre' });
    return L;
  }

  /* ======== 2. Le grain de la poudre : un petit bruit, fait une fois ======== */
  var grainCache = null;
  function grain() {
    if (grainCache || typeof document === 'undefined') return grainCache;
    var c = document.createElement('canvas'); c.width = c.height = 128; var x = c.getContext('2d'); if (!x) return null;
    var id = x.createImageData(128, 128), d = id.data, r = rng(4242);
    for (var i = 0; i < d.length; i += 4) { var v = r(), cl = v > .5 ? 255 : 0, a = Math.abs(v - .5) * 2; d[i] = d[i + 1] = d[i + 2] = cl; d[i + 3] = Math.round(a * a * 90); }
    x.putImageData(id, 0, 0); grainCache = c; return c;
  }

  /* ======== 3. Les formes ======== */
  function petalePath(c, r0, r1, l) {
    var m = r0 + (r1 - r0) * .35, m2 = r0 + (r1 - r0) * .82;
    c.beginPath(); c.moveTo(r0, 0); c.bezierCurveTo(m, -l * 1.15, m2, -l * .95, r1, 0); c.bezierCurveTo(m2, l * .95, m, l * 1.15, r0, 0); c.closePath();
  }
  function grad(c, r0, r1, cols) { var g = c.createLinearGradient(r0, 0, r1, 0); g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1] || cols[0]); return g; }
  function tourner(c, a, f) { c.save(); c.rotate(a); f(); c.restore(); }
  /* trait de craie : le chemin courant cerclé de farine blanche, en deux passes légèrement décalées (comme un vrai contour tracé à la main) */
  function craie(c, lw, col) { c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = col || '#fffbe9'; c.lineWidth = lw; c.globalAlpha = .96; c.stroke(); c.globalAlpha = .5; c.lineWidth = lw * .5; c.translate(lw * .22, lw * .16); c.stroke(); c.restore(); }
  /* couronne de gouttes (rouge et bleu en alternance), doubles pois et fin cercle blanc : le décor posé avant la poudre, centré sur l'origine */
  function decor(c, R, n, P, st) {
    st = st | 0; if (st === 2 || st === 1 || st === 3) { decorAlt(c, R, n, P, st); return; }
    var m = n * 5, i, w = Math.PI * R / m * .62, r0 = R * .955, r1 = R * 1.075, a;
    c.save(); c.strokeStyle = '#fffbe9'; c.globalAlpha = .9; c.lineWidth = Math.max(1, R * .007); c.beginPath(); c.arc(0, 0, R * .945, 0, TAU); c.stroke(); c.restore();
    for (i = 0; i < m; i++) tourner(c, i / m * TAU, function () {
      c.beginPath(); c.moveTo(r1, 0); c.bezierCurveTo(r1 - R * .045, -w * .35, r0 + R * .012, -w * 1.7, r0, -w * .45); c.quadraticCurveTo(r0 - R * .02, 0, r0, w * .45); c.bezierCurveTo(r0 + R * .012, w * 1.7, r1 - R * .045, w * .35, r1, 0); c.closePath();
      c.fillStyle = P.arc[i % 2 ? 1 : 0]; c.fill(); craie(c, R * .0085);
      c.strokeStyle = '#fffbe9'; c.lineWidth = Math.max(1, R * .0045); c.lineCap = 'round';
      for (var d = -1; d <= 1; d += 2) { c.beginPath(); c.moveTo(r0 + R * .018, d * w * .42); c.lineTo(r0 + R * .062, d * w * .3); c.stroke(); }
    });
    /* petites volutes blanches à point jaune, semées dans les creux entre les pétales (comme sur les kolams de seuil) */
    [[.86, n * 6, .03, 0], [.74, n * 5, .026, .4]].forEach(function (v) {
      for (var k = 0; k < v[1]; k++) {
        var th = k / v[1] * TAU + v[3], vx = Math.cos(th) * v[0] * R, vy = Math.sin(th) * v[0] * R, rr = v[2] * R;
        c.save(); c.strokeStyle = '#fffbe9'; c.lineCap = 'round'; c.lineWidth = Math.max(1, R * .0065); c.globalAlpha = .9;
        c.beginPath(); c.arc(vx, vy, rr, th + .5, th + .5 + 4.4); c.stroke();
        c.fillStyle = '#ffd23a'; c.beginPath(); c.arc(vx + Math.cos(th + .5 + 4.4) * rr, vy + Math.sin(th + .5 + 4.4) * rr, R * .0085, 0, TAU); c.fill(); c.restore();
      }
    });
    c.fillStyle = '#fffbe9';
    for (i = 0; i < m; i++) { a = (i + .5) / m * TAU; c.beginPath(); c.arc(Math.cos(a) * R * .945, Math.sin(a) * R * .945, R * .0085, 0, TAU); c.fill(); }
  }

  /* variantes du décor extérieur, d'après des photos de rangoli : perles ovales (2), fleurs de souci et feuilles (1), éventails (3) */
  function decorAlt(c, R, n, P, st) {
    var i, m, a;
    c.save(); c.strokeStyle = '#fffbe9'; c.globalAlpha = .9; c.lineWidth = Math.max(1, R * .007); c.beginPath(); c.arc(0, 0, R * .945, 0, TAU); c.stroke(); c.restore();
    if (st === 2) {
      m = n * 6;
      for (i = 0; i < m; i++) tourner(c, i / m * TAU, function () { c.beginPath(); c.ellipse(R * 1.0, 0, R * .035, R * .02, 0, 0, TAU); c.fillStyle = P.arc[i % 2 ? 1 : 3]; c.fill(); craie(c, R * .006); });
      for (i = 0; i < m; i++) tourner(c, (i + .5) / m * TAU, function () { c.beginPath(); c.arc(R * 1.075, 0, R * .011, 0, TAU); c.fillStyle = '#ffd23a'; c.fill(); });
    } else if (st === 1) {
      m = n * 3;
      for (i = 0; i < m; i++) tourner(c, i / m * TAU, function () {
        c.beginPath(); c.arc(R * 1.015, 0, R * .026, 0, TAU); c.fillStyle = i % 3 === 0 ? '#fffbe9' : '#ff9a2e'; c.fill();
        if (i % 3 === 0) { c.fillStyle = '#ffd23a'; c.beginPath(); c.arc(R * 1.015, 0, R * .01, 0, TAU); c.fill(); }
      });
      for (i = 0; i < n; i++) tourner(c, (i + .5) / n * TAU, function () { c.beginPath(); c.moveTo(R * .97, 0); c.quadraticCurveTo(R * 1.04, -R * .05, R * 1.12, 0); c.quadraticCurveTo(R * 1.04, R * .05, R * .97, 0); c.fillStyle = '#2fae52'; c.fill(); craie(c, R * .007); });
    } else {
      m = n * 4;
      for (i = 0; i < m; i++) tourner(c, i / m * TAU, function () {
        var w = Math.PI * R / m * .9; c.beginPath(); c.moveTo(R * .96, -w); c.quadraticCurveTo(R * 1.1, -w * 1.1, R * 1.1, 0); c.quadraticCurveTo(R * 1.1, w * 1.1, R * .96, w); c.closePath(); c.fillStyle = P.arc[i % 2 ? 1 : 0]; c.fill(); craie(c, R * .007);
        c.fillStyle = '#fffbe9'; c.beginPath(); c.arc(R * 1.035, 0, R * .009, 0, TAU); c.fill();
      });
    }
    c.fillStyle = '#fffbe9'; m = n * 6;
    for (i = 0; i < m; i++) { a = (i + .5) / m * TAU; c.beginPath(); c.arc(Math.cos(a) * R * .93, Math.sin(a) * R * .93, R * .006, 0, TAU); c.fill(); }
  }

  /* anneaux intérieurs, d'après des photos de rangoli : perles ovales, double rang, treillis de losanges, éventail de petites feuilles (le style change avec le niveau) */
  function anneaux(c, R, L) {
    var st = L.style | 0, P = L.P, n = L.n, i, m, r;
    function perles(rr, k, a, b, col, deca) { for (var q = 0; q < k; q++) tourner(c, (q + (deca || 0)) / k * TAU, function () { c.beginPath(); c.ellipse(rr * R, 0, a * R, b * R, 0, 0, TAU); c.fillStyle = typeof col === 'function' ? col(q) : col; c.fill(); craie(c, R * .004); }); }
    function treillis(r0, r1, k) {
      c.save(); c.strokeStyle = '#fffbe9'; c.lineWidth = Math.max(1, R * .005); c.lineCap = 'round'; c.globalAlpha = .95;
      for (var q = 0; q < k; q++) { var a0 = q / k * TAU, a1 = (q + 1) / k * TAU, am = (q + .5) / k * TAU;
        c.beginPath(); c.moveTo(Math.cos(a0) * r0 * R, Math.sin(a0) * r0 * R); c.lineTo(Math.cos(am) * r1 * R, Math.sin(am) * r1 * R); c.lineTo(Math.cos(a1) * r0 * R, Math.sin(a1) * r0 * R); c.stroke();
        c.beginPath(); c.moveTo(Math.cos(a0) * r1 * R, Math.sin(a0) * r1 * R); c.lineTo(Math.cos(am) * r0 * R, Math.sin(am) * r0 * R); c.lineTo(Math.cos(a1) * r1 * R, Math.sin(a1) * r1 * R); c.stroke(); }
      c.restore();
    }
    c.save();
    if (st === 0) { perles(.235, n * 4, .014, .0095, '#fffbe9'); }
    else if (st === 1) { perles(.228, n * 5, .0125, .0085, function (q) { return q % 2 ? P.arc[0] : '#fffbe9'; }); perles(.256, n * 5, .008, .006, '#ffd23a', .5); }
    else if (st === 2) { treillis(.21, .25, n * 4); perles(.259, n * 8, .0055, .0055, '#fffbe9'); }
    else if (st === 3) { perles(.232, n * 4, .017, .0105, function (q) { return q % 2 ? P.arc[1] : P.arc[0]; }); perles(.258, n * 8, .0055, .0055, '#fffbe9'); }
    else { treillis(.215, .25, n * 3); perles(.225, n * 3, .009, .009, P.arc[2], .5); perles(.26, n * 6, .006, .006, '#fffbe9'); }
    c.restore();
  }

  function peindre(c, L, p, R) {
    var i, a, pas;
    if (L.type === 'lampes') { decor(c, R, L.n / 2, L.P, L.style); } else if (L.type === 'anneaux') { anneaux(c, R, L); } else if (L.type === 'points') {
      pas = TAU / L.n; c.fillStyle = L.couleur;
      for (i = 0; i < L.n; i++) tourner(c, L.rot + i * pas, function () { c.beginPath(); c.arc(L.r * R, 0, L.taille * R, 0, TAU); c.fill(); });
    } else if (L.type === 'petale') {
      pas = TAU / L.n;
      for (i = 0; i < L.n; i++) tourner(c, L.rot + i * pas, function () {
        petalePath(c, L.r0 * R, L.r1 * R, L.l * R); c.fillStyle = grad(c, L.r0 * R, L.r1 * R, L.couleurs); c.fill();
        if (L.bord) { c.lineWidth = L.l * R * .22; c.strokeStyle = L.bord; c.stroke(); }
        craie(c, R * .009);
        if (!L.bord) { c.fillStyle = '#fffbe9'; for (var q = 1; q <= 4; q++) { c.beginPath(); c.arc((L.r0 + (L.r1 - L.r0) * (q / 5.2)) * R, 0, R * .0075, 0, TAU); c.fill(); } }
        if (L.bord) {
          /* liseré intérieur : petit pétale clair, puis pois blancs le long du bord */
          c.save(); c.scale(1, 1); petalePath(c, L.r0 * R + L.l * R * .35, L.r1 * R - L.l * R * .45, L.l * R * .62); c.lineWidth = L.l * R * .16; c.strokeStyle = L.bord; c.stroke(); c.restore();
          if (L.ovales) {
            c.fillStyle = L.ovales.couleur;
            for (var k = 0; k < L.ovales.n; k++) {
              var t = (k + .5) / L.ovales.n, rr = (L.r0 + (L.r1 - L.r0) * (.22 + t * .5)) * R, haut = L.l * R * (.75 - Math.abs(t - .45) * .55);
              [-1, 1].forEach(function (s) { c.beginPath(); c.ellipse(rr, s * haut * .78, L.l * R * .13, L.l * R * .085, s * .45, 0, TAU); c.fill(); });
            }
            c.beginPath(); c.arc((L.r1 - .07) * R, 0, L.l * R * .12, 0, TAU); c.fill();
          }
        }
      });
    } else if (L.type === 'arc') {
      pas = TAU / L.n;
      for (i = 0; i < L.n; i++) tourner(c, L.rot + i * pas, function () {
        var nb = L.bandes.length;
        for (var b = 0; b < nb; b++) {
          var s = 1 - b * (.78 / nb), r1 = L.r0 + (L.r1 - L.r0) * s;
          petalePath(c, L.r0 * R, r1 * R, L.l * R * s); c.fillStyle = L.bandes[b]; c.fill(); if (b === 0) craie(c, R * .008); else craie(c, R * .004, '#ffffff99');
        }
        c.fillStyle = L.pois; c.beginPath(); c.arc((L.r0 + (L.r1 - L.r0) * .22) * R, 0, L.l * R * .07, 0, TAU); c.fill();
      });
    } else if (L.type === 'feuille') {
      pas = TAU / L.n;
      for (i = 0; i < L.n; i++) tourner(c, L.rot + i * pas, function () {
        petalePath(c, L.r0 * R, L.r1 * R, L.l * R); c.fillStyle = grad(c, L.r0 * R, L.r1 * R, L.couleurs); c.fill(); craie(c, R * .007);
        c.strokeStyle = '#ffffffcc'; c.lineWidth = Math.max(1, R * .006); c.lineCap = 'round';
        c.beginPath(); c.moveTo((L.r0 + .01) * R, 0); c.lineTo((L.r1 - .015) * R, 0); c.stroke();
        for (var v = 1; v <= 4; v++) { var rr = (L.r0 + (L.r1 - L.r0) * (v / 5.4)) * R, h = L.l * R * (.8 - v * .09); c.beginPath(); c.moveTo(rr - R * .02, 0); c.lineTo(rr + R * .035, -h); c.moveTo(rr - R * .02, 0); c.lineTo(rr + R * .035, h); c.stroke(); }
      });
    } else if (L.type === 'disque') {
      c.fillStyle = L.couleur; c.beginPath(); c.arc(0, 0, L.r * R, 0, TAU); c.fill(); craie(c, R * .009);
      c.strokeStyle = L.treillis; c.globalAlpha = .55; c.lineWidth = Math.max(1, R * .005);
      for (i = -4; i <= 4; i++) { var o = i * L.r * R / 4.6, h = Math.sqrt(Math.max(0, (L.r * R) * (L.r * R) - o * o)); c.beginPath(); c.moveTo(o, -h); c.lineTo(o, h); c.moveTo(-h, o); c.lineTo(h, o); c.stroke(); }
      c.globalAlpha = 1;
    } else if (L.type === 'etoile') {
      pas = TAU / L.n;
      for (i = 0; i < L.n; i++) tourner(c, i * pas, function () {
        petalePath(c, L.r0 * R, L.r1 * R, L.r1 * R * .42); c.fillStyle = L.couleurs[1]; c.fill(); craie(c, R * .006);
        petalePath(c, L.r0 * R + R * .02, L.r1 * R * .78, L.r1 * R * .24); c.fillStyle = L.couleurs[2]; c.fill();
      });
      c.fillStyle = L.couleurs[0]; c.beginPath(); c.arc(0, 0, L.r1 * R * .2, 0, TAU); c.fill();
    }
  }

  /* ======== 4. Le dessin ======== */
  function creer(o) {
    o = o || {}; var taille = o.taille || 640, couches = plan(o), tampon = null, tctx = null;
    function dessiner(ctx, croissance) {
      var g = croissance == null ? 1 : borne(croissance, 0, 1), R = taille * .46, N = couches.length;
      if (typeof document !== 'undefined') {
        if (!tampon) { tampon = document.createElement('canvas'); tampon.width = tampon.height = taille; tctx = tampon.getContext('2d'); }
        tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.clearRect(0, 0, taille, taille);
      }
      var c = tctx || ctx; c.save(); c.translate(taille / 2, taille / 2);
      /* la croissance va du cœur vers le bord : la couche de plan p apparaît quand g franchit (N-1-p)/N */
      for (var i = 0; i < N; i++) {
        var L = couches[i], rang = N - 1 - L.plan, p = g >= 1 ? 1 : facile(g * N - rang);
        if (p <= 0) continue;
        c.save(); c.globalAlpha = Math.min(1, p * 1.4); var s = .55 + .45 * p; c.scale(s, s); peindre(c, L, p, R); c.restore();
      }
      c.restore();
      if (tampon) {
        var gr = grain();
        if (gr) { tctx.save(); tctx.globalCompositeOperation = 'source-atop'; tctx.fillStyle = tctx.createPattern(gr, 'repeat'); tctx.fillRect(0, 0, taille, taille); tctx.restore(); }
        ctx.drawImage(tampon, 0, 0, taille, taille);
      }
    }
    return { taille: taille, couches: couches, dessiner: dessiner };
  }

  /* Un dessin qui se pose du centre vers le bord, dans un canvas. mouvementReduit: true le montre fini d'un coup. */
  function floraison(canvas, o) {
    o = o || {}; var duree = o.duree || 2600, k = creer({ taille: Math.min(canvas.width, canvas.height), petales: o.petales, graine: o.graine, palette: o.palette }), ctx = canvas.getContext('2d'), raf = 0, t0 = 0, fin = o.fin;
    function image(t) {
      if (!t0) t0 = t; var g = (t - t0) / duree; ctx.clearRect(0, 0, canvas.width, canvas.height); k.dessiner(ctx, g);
      if (g < 1) raf = global.requestAnimationFrame(image); else { raf = 0; if (fin) fin(); }
    }
    return {
      demarrer: function () { this.arreter(); t0 = 0; if (o.mouvementReduit) { k.dessiner(ctx, 1); if (fin) fin(); return; } raf = global.requestAnimationFrame(image); },
      arreter: function () { if (raf) global.cancelAnimationFrame(raf); raf = 0; },
      fini: function () { ctx.clearRect(0, 0, canvas.width, canvas.height); k.dessiner(ctx, 1); }
    };
  }


  /* ======== 5. Verser la poudre : on choisit une couleur, on glisse le doigt, la poudre remplit la partie touchée ======== */
  function regions(o) {
    o = o || {}; var P = palette(o.palette), out = [];
    plan(o).forEach(function (l) {
      var pas = l.n ? TAU / l.n : 0, i, cible;
      if (l.type === 'petale' || l.type === 'arc' || l.type === 'feuille') {
        cible = l.type === 'petale' ? (l.nom === 'accents' ? P.accent[0] : P.grand[0]) : l.type === 'arc' ? l.bandes[1] : l.couleurs[0];
        for (i = 0; i < l.n; i++) out.push({ type: l.type, nom: l.nom, couleur: cible, rot: l.rot + i * pas, r0: l.r0, r1: l.r1, l: l.l, plan: l.plan });
      } else if (l.type === 'disque') out.push({ type: 'disque', nom: l.nom, couleur: l.couleur, rot: 0, r0: 0, r1: l.r, l: 0, plan: l.plan });
      else if (l.type === 'etoile') for (i = 0; i < l.n; i++) out.push({ type: 'etoile', nom: l.nom, couleur: l.couleurs[1], rot: i * pas, r0: l.r0, r1: l.r1, l: l.r1 * .42, plan: l.plan });
    });
    return out;
  }
  function tracer(c, g, R, cx) {
    c.save(); c.translate(cx, cx); c.beginPath();
    if (g.type === 'disque') c.arc(0, 0, g.r1 * R, 0, TAU); else { c.rotate(g.rot); petalePath(c, g.r0 * R, g.r1 * R, g.l * R); }
    c.restore();
  }
  /* coloriage(canvas, { petales, graine, palette, fin, progres }) : rend { couleurs, choisir(i), etat(), prochain(), arreter() }. */
  function coloriage(canvas, o) {
    o = o || {}; var G = regions(o), ctx = canvas.getContext('2d'), W = canvas.width, cx = W / 2, R = W * .46, couleurs = [], sel = 0, ptr = null, sale = true, fini = false, raf = 0, derniere = 0, buf = null, bctx = null, rev = 0, plein = null, tPouls = 0;
    G.forEach(function (g) { if (couleurs.indexOf(g.couleur) < 0) couleurs.push(g.couleur); g.pose = null; g.fill = null; g.couches = []; g.cibles = [g.couleur]; });
    /* mélange : une partie sur trois demande deux couleurs versées l'une après l'autre (l'ordre est libre) */
    if (o.melange && couleurs.length > 1) G.forEach(function (g, i) { if (i % 3 === 1) { var k = couleurs.indexOf(g.couleur); g.cibles = [g.couleur, couleurs[(k + 1) % couleurs.length]]; } });
    function ok(g) {
      if (g.cibles.length === 1) return g.pose === g.couleur;
      if (g.couches.length !== g.cibles.length) return false;
      var a = g.couches.slice().sort().join(), b = g.cibles.slice().sort().join(); return a === b;
    }
    function manque(g) { var r = g.cibles.slice(); g.couches.forEach(function (c) { var i = r.indexOf(c); if (i >= 0) r.splice(i, 1); }); return r; }
    var grains = [], eclats = [], motes = [], ondes = [], vent = { phase: 0, t: o.vent ? o.vent * .6 : 0, fil: [] }, tAmb = 0, brise = [], tBr = 6;
    if (o.poesie) for (var im = 0; im < 16; im++) motes.push({ x: Math.random() * W, y: Math.random() * W, v: .3 + Math.random() * .7, ph: Math.random() * 6.28, r: 1.2 + Math.random() * 2.4 });
    /* traçage à la craie (option trace) : avant de verser la poudre, on cerne la partie avec de la farine blanche en glissant le doigt sur ses points de repère (les pulli) */
    function ordrePts(g) {
      var pts = [], i, t, u;
      if (g.type === 'disque') { for (i = 0; i < 32; i++) pts.push([cx + Math.cos(i / 32 * TAU) * g.r1 * R, cx + Math.sin(i / 32 * TAU) * g.r1 * R]); return pts; }
      var r0 = g.r0 * R, r1 = g.r1 * R, l = g.l * R, m = r0 + (r1 - r0) * .35, m2 = r0 + (r1 - r0) * .82, ca = Math.cos(g.rot), sa = Math.sin(g.rot);
      function B(a, b, c2, d, k) { u = 1 - k; return u * u * u * a + 3 * u * u * k * b + 3 * u * k * k * c2 + k * k * k * d; }
      function P(x, y) { pts.push([cx + x * ca - y * sa, cx + x * sa + y * ca]); }
      for (i = 0; i < 14; i++) { t = i / 14; P(B(r0, m, m2, r1, t), B(0, -l * 1.15, -l * .95, 0, t)); }
      for (i = 0; i < 14; i++) { t = i / 14; P(B(r1, m2, m, r0, t), B(0, l * .95, l * 1.15, 0, t)); }
      return pts;
    }
    G.forEach(function (g) { g.traced = !o.trace; if (o.trace) { g.pts = ordrePts(g); g.done = g.pts.map(function () { return false; }); } });
    /* guirlande de boucles (sikku) : un trait continu qui serpente autour d'une couronne de points, à tracer avant les parties */
    var NB = 8 + Math.floor((o.graine || 0) % 3) * 2, B = null;
    if (o.trace && o.boucles) {
      B = { traced: false, pts: [], done: [], dots: [] };
      for (var ib = 0; ib < NB * 8; ib++) { var tb = ib / (NB * 8) * TAU; B.pts.push([cx + Math.cos(tb) * R * (.915 + .02 * Math.sin(NB * tb)), cx + Math.sin(tb) * R * (.915 + .02 * Math.sin(NB * tb))]); B.done.push(false); }
      for (ib = 0; ib < NB * 2; ib++) { var tb2 = (ib + .5) / (NB * 2) * TAU; B.dots.push([cx + Math.cos(tb2) * R * (.915 + (ib % 2 ? -.032 : .032)), cx + Math.sin(tb2) * R * (.915 + (ib % 2 ? -.032 : .032))]); }
    }
    /* sikku central : une rose à quatre boucles qui passe autour de quatre points, tracée d'un seul trait */
    var S = null;
    if (o.trace && o.boucles) {
      S = { traced: false, pts: [], done: [], dots: [] }; var as = R * .2, is;
      for (is = 0; is < 72; is++) { var ts = is / 72 * TAU, rs = as * Math.cos(2 * ts); S.pts.push([cx + Math.cos(ts) * rs, cx + Math.sin(ts) * rs]); S.done.push(false); }
      for (is = 0; is < 4; is++) S.dots.push([cx + Math.cos(is * Math.PI / 2) * as * .55, cx + Math.sin(is * Math.PI / 2) * as * .55]);
      S.dots.push([cx, cx]);
    }
    var BG = B;
    function cible() { return B && !B.traced ? B : (S && !S.traced ? S : null); }
    function chalkB(c, X) {
      if (!X) X = BG; if (!X) return; var n = X.pts.length, i, j, B = X;
      c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#fffbe9'; c.lineWidth = Math.max(1.5, R * .0085); c.fillStyle = '#fffbe9';
      for (i = 0; i < B.dots.length; i++) { c.globalAlpha = B.traced ? .9 : .6; c.beginPath(); c.arc(B.dots[i][0], B.dots[i][1], R * .0075, 0, TAU); c.fill(); }
      c.globalAlpha = .95;
      for (i = 0; i < n; i++) { j = (i + 1) % n; if (B.done[i] && B.done[j]) { c.beginPath(); c.moveTo(B.pts[i][0], B.pts[i][1]); c.lineTo(B.pts[j][0], B.pts[j][1]); c.stroke(); } }
      if (!B.traced) { c.globalAlpha = .55; for (i = 0; i < n; i += 2) { c.beginPath(); c.arc(B.pts[i][0], B.pts[i][1], R * .005, 0, TAU); c.fill(); } }
      c.restore();
    }
    function dseg(q, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 ? borne(((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / l2, 0, 1) : 0; return Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy); }
    function marquer(a, b) {
      var chg = false;
      var cb = cible(); if (cb) {
        var B = cb;
        B.pts.forEach(function (q, i) { if (!B.done[i] && dseg(q, a, b) < R * .05) { B.done[i] = true; chg = true; if (eclats.length < 80) eclats.push({ x: q[0], y: q[1], vx: (Math.random() - .5) * R * .2, vy: -R * .08, t: 0, vie: .3, c: '#fffbe9', r: R * .004 }); } });
        if (B.done.every(Boolean)) { B.traced = true; ondes.push({ x: cx, y: cx, t: 0, c: '#fff' }); if (o.progres) o.progres(etat()); }
        if (chg) sale = true; return;
      }
      G.forEach(function (g) {
        if (g.traced || fini || (o.ordre && g !== suivante())) return;
        g.pts.forEach(function (q, i) { if (!g.done[i] && dseg(q, a, b) < R * .05) { g.done[i] = true; chg = true; if (eclats.length < 80) for (var e2 = 0; e2 < 2; e2++) eclats.push({ x: q[0], y: q[1], vx: (Math.random() - .5) * R * .2, vy: -R * (.05 + Math.random() * .1), t: 0, vie: .3, c: '#fffbe9', r: R * .004 }); } });
        if (g.done.every(Boolean)) { g.traced = true; var ce = centre(g); ondes.push({ x: ce[0], y: ce[1], t: 0, c: '#fff' }); g.flash = .3; if (o.progres) o.progres(etat()); }
      });
      if (chg) sale = true;
    }
    var erreurs = 0, stock = {}, voile = 0, tFant = 0, rappelJusque = 0;
    /* options : pre (part des parties déjà remplies, 0 à 1), ordre (une seule partie à la fois), memoire (ms avant que les couleurs fantômes s'effacent), quota (poudre comptée) */
    var nPre = Math.min(G.length - 2, Math.floor(G.length * (o.pre || 0))), ordreP = []; G.forEach(function (g, i) { if (i % 2 === 0) ordreP.push(g); }); G.forEach(function (g, i) { if (i % 2) ordreP.push(g); }); for (var ip = 0; ip < nPre; ip++) { ordreP[ip].pose = ordreP[ip].couleur; ordreP[ip].couches = ordreP[ip].cibles.slice(); ordreP[ip].traced = true; }
    if (o.quota) couleurs.forEach(function (c) { stock[c] = G.filter(function (g) { return g.cibles.indexOf(c) >= 0 && !ok(g); }).length + 3; });
    /* le contour de la partie (points en coordonnées du canvas) : sert à savoir jusqu'où la poudre doit aller, pour qu'elle arrive au bord exactement quand le versement se termine */
    function contour(g) {
      var pts = [], i, t, u;
      if (g.type === 'disque') { for (i = 0; i < 24; i++) pts.push([cx + Math.cos(i / 24 * TAU) * g.r1 * R, cx + Math.sin(i / 24 * TAU) * g.r1 * R]); return pts; }
      var r0 = g.r0 * R, r1 = g.r1 * R, l = g.l * R, m = r0 + (r1 - r0) * .35, m2 = r0 + (r1 - r0) * .82, ca = Math.cos(g.rot), sa = Math.sin(g.rot);
      function B(a, b, c2, d, k) { u = 1 - k; return u * u * u * a + 3 * u * u * k * b + 3 * u * k * k * c2 + k * k * k * d; }
      for (i = 0; i <= 12; i++) { t = i / 12; var x = B(r0, m, m2, r1, t), y = B(0, -l * 1.15, -l * .95, 0, t); pts.push([cx + x * ca - y * sa, cx + x * sa + y * ca]); pts.push([cx + x * ca + y * sa, cx + x * sa - y * ca]); }
      return pts;
    }
    function lointain(g, x, y) { var d = 0; contour(g).forEach(function (q) { d = Math.max(d, Math.hypot(q[0] - x, q[1] - y)); }); return Math.max(d * 1.02, R * .1); }
    function ease(p) { return 1 - Math.pow(1 - p, 1.5); }
    function rayon(f, pt) { return Math.max(R * .02, ease(f.p) * f.rmax * Math.min(1, .25 + (f.p - pt.p0) * 3)); }
    var vib = 0, verseC = null;
    function suivante() { for (var i = 0; i < G.length; i++) if (!ok(G[i])) return G[i]; return null; }
    if (typeof document !== 'undefined') { buf = document.createElement('canvas'); buf.width = buf.height = W; bctx = buf.getContext('2d'); }
    function dessus(x, y) { for (var i = G.length - 1; i >= 0; i--) { tracer(ctx, G[i], R, cx); if (ctx.isPointInPath(x, y)) return G[i]; } return null; }
    function verser(x, y, force) {
      var g = dessus(x, y); if (!g || fini || !g.traced || cible()) return; var c = couleurs[sel]; if (ok(g) || (g.cibles.length === 1 && g.pose === c)) return;
      if (o.ordre && g !== suivante()) return;
      if (!g.fill || g.fill.c !== c) {
        if (o.quota) { if (stock[c] <= 0) { stock[c] += 2; if (o.epuise) o.epuise(couleurs.indexOf(c)); } stock[c]--; if (o.stocks) o.stocks(couleurs.map(function (k) { return stock[k]; })); }
        g.fill = { x: x, y: y, c: c, p: 0, ph: Math.random() * 6.28, rmax: lointain(g, x, y), tr: [{ x: x, y: y, p0: 0 }] };
      } g.fill.p = Math.min(1, g.fill.p + force); sale = true; verifier(g);
    }
    function poser(g, c, x, y) {
      g.pose = c; g.couches.push(c); if (g.couches.length > g.cibles.length) g.couches.shift();
      if (g.cibles.length === 1 ? c !== g.couleur : (g.couches.length === g.cibles.length && !ok(g))) erreurs++;
      ondes.push({ x: x, y: y, t: 0, c: c }); g.flash = .4; for (var ib = 0; ib < 22; ib++) { var ab = Math.random() * TAU, vb = R * (.25 + Math.random() * .55); eclats.push({ x: x, y: y, vx: Math.cos(ab) * vb, vy: Math.sin(ab) * vb - R * .25, t: 0, vie: .45 + Math.random() * .4, c: Math.random() < .3 ? '#fff6d0' : c, r: R * (.004 + Math.random() * .005) }); }
    }
    function miroir(g) {
      if (!o.miroir || g.type === 'disque') return;
      for (var i = 0; i < G.length; i++) { var h = G[i]; if (h !== g && h.type === g.type && h.nom === g.nom && h.r0 === g.r0 && !ok(h) && Math.abs(((h.rot - g.rot - Math.PI) % TAU + TAU * 1.5) % TAU - Math.PI) < .02 && h.cibles.length === 1) { poser(h, g.pose, cx + Math.cos(h.rot) * R * (h.r0 + h.r1) / 2, cx + Math.sin(h.rot) * R * (h.r0 + h.r1) / 2); return; } }
    }
    function verifier(g) { if (g.fill && g.fill.p >= 1) { var fx = g.fill.x, fy = g.fill.y; poser(g, g.fill.c, fx, fy); g.fill = null; miroir(g); if (o.progres) o.progres(etat()); if (G.every(ok)) terminer(); } }
    function etat() { var n = G.filter(ok).length; return { poses: n, total: G.length, fini: fini, erreurs: erreurs, traces: G.filter(function (g) { return g.traced; }).length, guirlande: B ? B.traced : null, sikku: S ? S.traced : null }; }
    function terminer() { fini = true; rev = 0; plein = creer({ taille: W, petales: o.petales, graine: o.graine, palette: o.palette, style: o.style }); sale = true; }
    function pos(e) { var r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * W / r.height]; }
    function bas(e) { var q = pos(e); ptr = q; try { canvas.setPointerCapture(e.pointerId); } catch (_) {} if (o.trace) marquer(q, q); verser(q[0], q[1], 0); e.preventDefault(); }
    function bouge(e) { if (!ptr) return; var q = pos(e), q0 = ptr; ptr = q; if (o.trace) marquer(q0, q); verser(q[0], q[1], 0); }
    function haut() { ptr = null; }
    canvas.style.touchAction = 'none'; canvas.style.pointerEvents = 'auto';
    canvas.addEventListener('pointerdown', bas); canvas.addEventListener('pointermove', bouge); canvas.addEventListener('pointerup', haut); canvas.addEventListener('pointercancel', haut);
    /* front de poudre : un bord ondulé qui s'étale (vite d'abord, puis il s'apaise) au lieu d'un cercle parfait */
    function front(c, f) {
      var e = ease(f.p), amp = .09 * (1 - e) + .012, n = 40;
      c.beginPath();
      f.tr.forEach(function (pt, k) {
        var r = rayon(f, pt), i, a, rr;
        for (i = 0; i <= n; i++) { a = i / n * TAU; rr = r * (1 + amp * (Math.sin(a * 5 + f.ph + k) + .6 * Math.sin(a * 9 - f.ph * 1.7 + k) + .4 * Math.sin(a * 3 + f.ph * .6))); if (i) c.lineTo(pt.x + Math.cos(a) * rr, pt.y + Math.sin(a) * rr); else c.moveTo(pt.x + rr, pt.y); }
        c.closePath();
      });
    }
    /* grains égrenés au bord du front : la poudre n'a pas un trait net, elle s'éparpille */
    function embruns(c, f) {
      c.fillStyle = f.c;
      f.tr.forEach(function (pt, k) {
        var r = rayon(f, pt), i, h, a, rr;
        for (i = 0; i < 46; i++) { h = Math.sin((i + 1) * 12.9898 + k * 78.233 + f.ph * 43.7) * 43758.5453; h -= Math.floor(h); a = i / 46 * TAU + h * .3; rr = r * (1.01 + h * .11); c.globalAlpha = .5 + .45 * h; c.beginPath(); c.arc(pt.x + Math.cos(a) * rr, pt.y + Math.sin(a) * rr, R * (.0032 + .003 * h), 0, TAU); c.fill(); }
      }); c.globalAlpha = 1;
    }
    /* relief : ombre intérieure et fine lumière, comme un petit tas de poudre */
    function relief(c, R2) {
      c.save(); c.lineJoin = 'round'; c.globalAlpha = .2; c.strokeStyle = '#000'; c.lineWidth = R2 * .035; c.stroke(); c.globalAlpha = .22; c.strokeStyle = '#fff'; c.lineWidth = R2 * .012; c.translate(-R2 * .006, -R2 * .006); c.stroke(); c.restore();
    }
    function clair(hex, t) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g2 = (n >> 8) & 255, b = n & 255; return 'rgb(' + Math.round(r + (255 - r) * t) + ',' + Math.round(g2 + (255 - g2) * t) + ',' + Math.round(b + (255 - b) * t) + ')'; }
    /* petit tas de poudre (cône éclairé, ombre au sol, grains alentour) : remplace les ronds de couleur */
    function tas(c, x, y, r, col) {
      c.save(); c.globalAlpha = .35; c.fillStyle = '#000'; c.beginPath(); c.ellipse(x, y + r * .55, r * 1.25, r * .3, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
      c.fillStyle = col; c.beginPath(); c.moveTo(x - r * 1.2, y + r * .5); c.quadraticCurveTo(x - r * .5, y + r * .35, x - r * .3, y - r * .3); c.quadraticCurveTo(x, y - r * 1.25, x + r * .3, y - r * .3); c.quadraticCurveTo(x + r * .5, y + r * .35, x + r * 1.2, y + r * .5); c.quadraticCurveTo(x, y + r * .8, x - r * 1.2, y + r * .5); c.fill();
      c.globalAlpha = .4; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - r * .3, y - r * .3); c.quadraticCurveTo(x, y - r * 1.25, x + r * .3, y - r * .3); c.quadraticCurveTo(x, y - r * .6, x - r * .3, y - r * .3); c.fill();
      c.globalAlpha = .9; c.fillStyle = col; c.strokeStyle = '#ffffffaa'; c.lineWidth = Math.max(.5, r * .06);
      [[-1.4, .6, .12], [1.4, .55, .1], [.8, .85, .09], [-.7, .9, .09]].forEach(function (d) { c.beginPath(); c.arc(x + d[0] * r, y + d[1] * r, r * d[2], 0, TAU); c.fill(); c.stroke(); });
      c.restore();
    }
    function centre(g) { return g.type === 'disque' ? [cx, cx] : [cx + Math.cos(g.rot) * R * (g.r0 + g.r1) / 2, cx + Math.sin(g.rot) * R * (g.r0 + g.r1) / 2]; }
    /* sol d'argile éclairé au centre, avec les points (pulli) posés d'abord, comme sur un vrai seuil */
    function sol(c) {
      var gr = c.createRadialGradient(cx, cx, R * .05, cx, cx, R * 1.45); gr.addColorStop(0, '#7a5035'); gr.addColorStop(.55, '#4a2f1f'); gr.addColorStop(1, '#1f120b');
      c.fillStyle = gr; c.fillRect(0, 0, W, W);
      var n = Math.max(5, Math.round(o.petales || 8)), anneaux = [[.26, n * 2], [.5, n * 3], [.74, n * 4]], i, k, a;
      c.save(); c.globalAlpha = .1; c.strokeStyle = '#fff3d6'; c.lineWidth = Math.max(1, R * .004);
      anneaux.forEach(function (an) { c.beginPath(); c.arc(cx, cx, an[0] * R, 0, TAU); c.stroke(); }); c.restore();
      c.save(); c.fillStyle = '#fff3d6';
      anneaux.forEach(function (an, ai) { for (k = 0; k < an[1]; k++) { a = k / an[1] * TAU + ai * .13; c.globalAlpha = .85; c.beginPath(); c.arc(cx + Math.cos(a) * an[0] * R, cx + Math.sin(a) * an[0] * R, R * .0095, 0, TAU); c.fill(); } });
      c.restore();
      c.save(); c.translate(cx, cx); decor(c, R, n, palette(o.palette), o.style); c.restore();
    }
    /* contour de la partie : tracé complet en farine, ou points de repère et bout de trait déjà craies */
    function chalk(c, g) {
      if (g.traced) { tracer(c, g, R, cx); craie(c, Math.max(1.5, R * .0085)); return; }
      var n = g.pts.length, i, j;
      c.save(); c.lineCap = 'round'; c.strokeStyle = '#fffbe9'; c.lineWidth = Math.max(1.5, R * .0085); c.globalAlpha = .95;
      for (i = 0; i < n; i++) { j = (i + 1) % n; if (g.done[i] && g.done[j]) { c.beginPath(); c.moveTo(g.pts[i][0], g.pts[i][1]); c.lineTo(g.pts[j][0], g.pts[j][1]); c.stroke(); } }
      c.fillStyle = '#fffbe9';
      for (i = 0; i < n; i++) { c.globalAlpha = g.done[i] ? .95 : .6; c.beginPath(); c.arc(g.pts[i][0], g.pts[i][1], R * (g.done[i] ? .0085 : .0065), 0, TAU); c.fill(); }
      c.restore();
    }
    function peindreTout() { peindreBase(); chalkB(bctx || ctx, S); }
    function peindreBase() {
      var c = bctx || ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, W); sol(c); chalkB(c);
      G.forEach(function (g) {
        tracer(c, g, R, cx);
        if (g.pose) { var pc = g.cibles.length > 1 && g.couches.length > 1 ? g.couches[0] : g.pose, ce = centre(g), gp = c.createRadialGradient(ce[0], ce[1], 0, ce[0], ce[1], Math.max(R * g.l, R * .06) * 1.3); gp.addColorStop(0, clair(pc, .32)); gp.addColorStop(.7, pc); gp.addColorStop(1, pc); c.fillStyle = gp; c.fill(); c.save(); c.clip(); relief(c, R); c.restore(); tracer(c, g, R, cx); if (g.cibles.length > 1 && g.couches.length > 1) { c.save(); c.globalAlpha = .55; c.fillStyle = g.couches[1]; c.fill(); c.restore(); } }
        if (!(g.pose && ok(g))) { var ga = .34; if (o.trace && !g.traced) ga = .09; if (o.ordre && g !== suivante()) ga = .05; if (o.memoire && Date.now() > tFant && Date.now() > rappelJusque) ga = .04; c.save(); c.globalAlpha = ga; c.globalAlpha = ga * .55; c.fillStyle = g.couleur; c.fill(); if (ga > .1) { var cg = centre(g); c.globalAlpha = 1; tas(c, cg[0], cg[1], R * .042, g.couleur); } if (g.cibles.length > 1) { c.globalAlpha = 1; tas(c, cx + Math.cos(g.rot) * R * (g.r0 + g.r1) / 2 + R * .05, cx + Math.sin(g.rot) * R * (g.r0 + g.r1) / 2, R * .026, g.cibles[1]); } c.restore(); }
        if (g.fill) { c.save(); tracer(c, g, R, cx); c.clip(); var gf = c.createRadialGradient(g.fill.x, g.fill.y, 0, g.fill.x, g.fill.y, Math.max(R * .08, ease(g.fill.p) * g.fill.rmax)); gf.addColorStop(0, clair(g.fill.c, .32)); gf.addColorStop(.75, g.fill.c); gf.addColorStop(1, g.fill.c); c.fillStyle = gf; front(c, g.fill); c.fill(); relief(c, R); if (g.fill.p < 1) embruns(c, g.fill); c.restore(); tracer(c, g, R, cx); }
        if (g.pose && g.flash > 0) { c.save(); tracer(c, g, R, cx); c.clip(); c.globalAlpha = .55 * g.flash / .4; c.fillStyle = '#fff4cc'; c.fillRect(0, 0, W, W); c.restore(); tracer(c, g, R, cx); }
        chalk(c, g);
      });
      if (bctx) {
        var gr = grain(); if (gr) { bctx.save(); bctx.globalAlpha = .55; bctx.globalCompositeOperation = 'source-atop'; bctx.fillStyle = bctx.createPattern(gr, 'repeat'); bctx.fillRect(0, 0, W, W); bctx.restore(); }
        ctx.clearRect(0, 0, W, W); ctx.drawImage(buf, 0, 0);
      }
    }
    /* couche poétique : filet de poudre qui tombe, lucioles de seuil, ondes de lumière, souffle du vent */
    function couche(dt, verse) {
      tAmb += dt; var i;
      ctx.save();
      for (i = 0; i < motes.length; i++) { var m = motes[i]; m.y -= m.v * dt * W * .02; m.x += Math.sin(tAmb * .8 + m.ph) * dt * W * .02; if (m.y < -10) { m.y = W + 10; m.x = Math.random() * W; }
        ctx.globalAlpha = (.25 + .25 * Math.sin(tAmb * 1.6 + m.ph)) ; ctx.fillStyle = '#ffe9a8'; ctx.shadowColor = '#ffd34e'; ctx.shadowBlur = m.r * 4; ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, TAU); ctx.fill(); }
      ctx.shadowBlur = 0;
      if (verse && ptr && verseC) {
        var gx = ptr[0] + Math.sin(tAmb * 3) * R * .012, gd = ctx.createLinearGradient(0, ptr[1] - R * .5, 0, ptr[1]); gd.addColorStop(0, 'rgba(255,255,255,0)'); gd.addColorStop(1, verseC);
        ctx.globalAlpha = .6; ctx.strokeStyle = gd; ctx.lineWidth = R * .014; ctx.beginPath(); ctx.moveTo(gx, ptr[1] - R * .5); ctx.lineTo(gx, ptr[1]); ctx.stroke();
        var gm = ctx.createRadialGradient(ptr[0], ptr[1], 0, ptr[0], ptr[1], R * .04); gm.addColorStop(0, '#ffffffcc'); gm.addColorStop(.4, verseC); gm.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = .7; ctx.fillStyle = gm; ctx.beginPath(); ctx.arc(ptr[0], ptr[1], R * .04, 0, TAU); ctx.fill();
      }
      for (i = grains.length - 1; i >= 0; i--) { var gr = grains[i]; gr.vy += R * 2.6 * dt; gr.y += gr.vy * dt; if (gr.y >= gr.cible) { grains.splice(i, 1); if (Math.random() < .5) eclats.push({ x: gr.x, y: gr.cible, vx: (Math.random() - .5) * R * .25, vy: -R * (.1 + Math.random() * .2), t: 0, vie: .3, c: gr.c, r: gr.r * .8 }); continue; } ctx.globalAlpha = .95; ctx.fillStyle = gr.c; ctx.beginPath(); ctx.arc(gr.x, gr.y, gr.r, 0, TAU); ctx.fill(); }
      for (i = brise.length - 1; i >= 0; i--) { var bs = brise[i]; bs.t += dt; if (bs.t > bs.vie) { brise.splice(i, 1); continue; } if (bs.t < 0) continue; bs.vy += (-R * .03 - bs.vy) * dt * .8; bs.x += (bs.vx + Math.sin(bs.t * 5 + bs.ph) * R * .03) * dt; bs.y += (bs.vy + Math.cos(bs.t * 4 + bs.ph) * R * .02) * dt; ctx.globalAlpha = Math.max(0, 1 - bs.t / bs.vie) * .9; ctx.fillStyle = bs.c; ctx.beginPath(); ctx.arc(bs.x, bs.y, bs.r, 0, TAU); ctx.fill(); }
      for (i = eclats.length - 1; i >= 0; i--) { var ec = eclats[i]; ec.t += dt; if (ec.t > ec.vie) { eclats.splice(i, 1); continue; } ec.vy += R * 1.6 * dt; ec.x += ec.vx * dt; ec.y += ec.vy * dt; ctx.globalAlpha = 1 - ec.t / ec.vie; ctx.fillStyle = ec.c; ctx.beginPath(); ctx.arc(ec.x, ec.y, ec.r, 0, TAU); ctx.fill(); }
      for (i = ondes.length - 1; i >= 0; i--) { var on = ondes[i]; on.t += dt; if (on.t > 1.1) { ondes.splice(i, 1); continue; } ctx.globalAlpha = .5 * (1 - on.t / 1.1); ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = R * .012; ctx.beginPath(); ctx.arc(on.x, on.y, R * .05 + on.t * R * .22, 0, TAU); ctx.stroke(); }
      if (vent.phase === 1) { ctx.globalAlpha = .18 + .12 * Math.sin(tAmb * 9); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; for (i = 0; i < 6; i++) { var yy = (i + .5) * W / 6 + Math.sin(tAmb * 2 + i) * 6; ctx.beginPath(); ctx.moveTo(W * .02, yy); ctx.lineTo(W * .14, yy); ctx.stroke(); } }
      for (i = vent.fil.length - 1; i >= 0; i--) { var f = vent.fil[i]; f.x += f.v * dt; if (f.x > W + f.l) { vent.fil.splice(i, 1); continue; } ctx.globalAlpha = .45; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(f.x - f.l, f.y); ctx.lineTo(f.x, f.y); ctx.stroke(); }
      if (o.poesie && o.lumiere !== false && !o.mouvementReduit) {
        /* lumière de lampes qui danse sur la poudre : deux grandes taches chaudes qui glissent lentement (seulement où il y a du dessin) */
        var Lm = [[.5 + .3 * Math.sin(tAmb * .9), .5 + .28 * Math.cos(tAmb * .72), '255,214,140', .3], [.5 + .3 * Math.cos(tAmb * .62 + 2), .5 + .3 * Math.sin(tAmb * 1.0 + 1), '255,240,210', .22]];
        ctx.globalCompositeOperation = 'source-atop';
        for (i = 0; i < 2; i++) { var lg = ctx.createRadialGradient(Lm[i][0] * W, Lm[i][1] * W, 0, Lm[i][0] * W, Lm[i][1] * W, W * .5), la = Lm[i][3] * (.75 + .25 * Math.sin(tAmb * 2.1 + i)); lg.addColorStop(0, 'rgba(' + Lm[i][2] + ',' + la + ')'); lg.addColorStop(1, 'rgba(' + Lm[i][2] + ',0)'); ctx.globalAlpha = 1; ctx.fillStyle = lg; ctx.fillRect(0, 0, W, W); }
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.restore();
    }
    function image(t) {
      var dt = derniere ? Math.min(.05, (t - derniere) / 1000) : 0; derniere = t;
      if (o.memoire && !fini && (Math.abs(Date.now() - tFant) < 60 || Math.abs(Date.now() - rappelJusque) < 60)) sale = true;
      var verse = false;
      if (ptr && !fini) { var g = dessus(ptr[0], ptr[1]); if (g && g.fill) { verse = true; g.fill.p = Math.min(1, g.fill.p + dt / (o.duree || 3)); sale = true; verseC = g.fill.c;
        var tl = g.fill.tr, lt = tl[tl.length - 1]; if (Math.hypot(ptr[0] - lt.x, ptr[1] - lt.y) > R * .045) { tl.push({ x: ptr[0], y: ptr[1], p0: g.fill.p }); if (tl.length > 22) tl.splice(1, 1); }
        if (global.navigator && global.navigator.vibrate && Date.now() - vib > 140) { vib = Date.now(); try { global.navigator.vibrate(6); } catch (_) {} }
        for (var ng = 0; ng < 7; ng++) grains.push({ x: ptr[0] + Math.sin(tAmb * 3) * R * .012 + (Math.random() - .5) * R * .016, y: ptr[1] - R * (.42 + Math.random() * .08), vy: R * (.6 + Math.random() * .5), c: g.fill.c, r: R * (.0035 + .0035 * Math.random()), cible: ptr[1] + (Math.random() - .5) * R * .02 });
        verifier(g); } }
      if (o.vent && !fini) {
        vent.t += dt;
        if (vent.phase === 0 && vent.t > o.vent) { vent.phase = 1; vent.t = 0; if (o.souffle) o.souffle('annonce'); }
        else if (vent.phase === 1 && vent.t > 2) { vent.phase = 2; vent.t = 0; if (o.souffle) o.souffle('souffle'); G.forEach(function (h) { if (h.fill) { h.fill.p *= .35; sale = true; } }); for (var iv = 0; iv < 26; iv++) vent.fil.push({ x: -R * .1, y: Math.random() * W, v: W * (1.1 + Math.random()), l: R * (.1 + Math.random() * .2) }); }
        else if (vent.phase === 2 && vent.t > .9) { vent.phase = 0; vent.t = 0; if (o.souffle) o.souffle('calme'); }
      }
      /* une petite brise : de temps en temps quelques grains de poudre quittent le dessin et s'envolent (option brise, par défaut avec poesie) */
      if (o.brise !== false && o.poesie && !fini) {
        tBr -= dt;
        if (tBr <= 0) {
          tBr = 7 + Math.random() * 7; var po = G.filter(function (h) { return h.pose; });
          if (po.length) { var hg = po[Math.floor(Math.random() * po.length)], cg = centre(hg), n2 = 14 + Math.floor(Math.random() * 10), sens = Math.random() < .5 ? -1 : 1;
            for (var ib2 = 0; ib2 < n2; ib2++) brise.push({ x: cg[0] + (Math.random() - .5) * R * .12, y: cg[1] + (Math.random() - .5) * R * .12, vx: sens * R * (.16 + Math.random() * .22), vy: -R * (.06 + Math.random() * .14), t: -Math.random() * .5, vie: 2.2 + Math.random() * 1.2, c: hg.pose, r: R * (.0055 + Math.random() * .005), ph: Math.random() * 6.28 }); }
        }
      }
      if (o.pouls && ptr && !fini && Date.now() - tPouls > 1100) { tPouls = Date.now(); try { o.pouls(ptr); } catch (_) {} }
      G.forEach(function (h) { if (h.flash > 0) { h.flash = Math.max(0, h.flash - dt); sale = true; } });
      var anim = (o.poesie && o.lumiere !== false && !o.mouvementReduit && !fini) || eclats.length || grains.length || brise.length || ondes.length || motes.length || vent.fil.length || vent.phase === 1;
      if (fini) {
        rev = Math.min(1, rev + dt / .8); ctx.clearRect(0, 0, W, W); sol(ctx); chalkB(ctx); plein.dessiner(ctx, 1); chalkB(ctx, S); ctx.globalAlpha = 1;
        if (rev >= 1) { raf = 0; if (o.fin) setTimeout(o.fin, 500); return; }
      } else if (sale || anim) {
        if (sale) { peindreTout(); sale = false; }
        if (anim && bctx) { ctx.clearRect(0, 0, W, W); ctx.drawImage(buf, 0, 0); couche(dt, verse); }
      }
      raf = global.requestAnimationFrame(image);
    }
    tFant = Date.now() + (o.memoire || 0); raf = global.requestAnimationFrame(image);
    function indice() { rappelJusque = Date.now() + 3000; sale = true; setTimeout(function () { sale = true; }, 3100); }
    function prochain() {
      var cb = cible(); if (cb) return { couleur: sel, x: cx, y: cx, echelle: R, trace: cb.pts.concat([cb.pts[0]]) };
      for (var i = 0; i < G.length; i++) { var g = G[i]; if (!ok(g)) {
        var a = g.type === 'disque' ? [cx, cx] : [cx + Math.cos(g.rot) * R * (g.r0 + g.r1) / 2, cx + Math.sin(g.rot) * R * (g.r0 + g.r1) / 2];
        return { couleur: couleurs.indexOf(manque(g)[0] || g.couleur), x: a[0], y: a[1], echelle: R, trace: g.traced ? null : g.pts.concat([g.pts[0]]) }; } }
      return null;
    }
    return { couleurs: couleurs, taille: W, choisir: function (i) { sel = borne(i, 0, couleurs.length - 1); }, choix: function () { return sel; }, etat: etat, prochain: prochain, indice: indice, brise: function () { tBr = 0; }, stocks: function () { return couleurs.map(function (k) { return stock[k]; }); }, arreter: function () { if (raf) global.cancelAnimationFrame(raf); raf = 0; } };
  }

  var API = { regions: regions, coloriage: coloriage, version: VERSION, palettes: PALETTES, plan: plan, creer: creer, floraison: floraison, nomsPalettes: function () { return Object.keys(PALETTES); } };
  global.KwFX_KOLAM = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
