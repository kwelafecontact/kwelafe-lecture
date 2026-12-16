/*!
 * KwFX Kolam v1.0 « Lapoud » (16 décembre 2026)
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
  var VERSION = '1.0', TAU = Math.PI * 2;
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
    var pas = TAU / n;
    /* de l'extérieur vers l'intérieur : l'ordre de peinture */
    L.push({ type: 'lampes', n: n * 2, r: 1.0, taille: .032, couleur: P.lampe, plan: 0 });
    L.push({ type: 'points', n: n * 4, r: .93, taille: .018, couleur: P.accent[1], rot: pas / 4, plan: 1 });
    L.push({ type: 'petale', n: n, r0: .36, r1: .92, l: .2, rot: pas / 2 + dec, couleurs: P.accent, bord: null, plan: 2, nom: 'accents' });
    L.push({ type: 'petale', n: n, r0: .3, r1: 0.88, l: .27, rot: dec, couleurs: P.grand, bord: P.bord, ovales: { n: 4, couleur: P.pois }, plan: 3, nom: 'grands pétales' });
    L.push({ type: 'arc', n: n, r0: .24, r1: .6, l: .18, rot: pas / 2 + dec, bandes: P.arc, pois: P.pois, plan: 4, nom: 'couronne arc-en-ciel' });
    L.push({ type: 'feuille', n: n, r0: .15, r1: .43, l: .105, rot: dec, couleurs: P.feuille, plan: 5, nom: 'feuilles' });
    L.push({ type: 'disque', r: .27, couleur: P.centre[0], treillis: P.pois, plan: 6, nom: 'disque' });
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

  function peindre(c, L, p, R) {
    var i, a, pas;
    if (L.type === 'lampes') {
      pas = TAU / L.n;
      for (i = 0; i < L.n; i++) tourner(c, i * pas, function () {
        c.fillStyle = L.couleur; c.beginPath(); c.ellipse(L.r * R, 0, L.taille * R * 1.5, L.taille * R, 0, 0, TAU); c.fill();
        c.fillStyle = '#fff1a8'; c.beginPath(); c.ellipse(L.r * R, 0, L.taille * R * .75, L.taille * R * .45, 0, 0, TAU); c.fill();
      });
    } else if (L.type === 'points') {
      pas = TAU / L.n; c.fillStyle = L.couleur;
      for (i = 0; i < L.n; i++) tourner(c, L.rot + i * pas, function () { c.beginPath(); c.arc(L.r * R, 0, L.taille * R, 0, TAU); c.fill(); });
    } else if (L.type === 'petale') {
      pas = TAU / L.n;
      for (i = 0; i < L.n; i++) tourner(c, L.rot + i * pas, function () {
        petalePath(c, L.r0 * R, L.r1 * R, L.l * R); c.fillStyle = grad(c, L.r0 * R, L.r1 * R, L.couleurs); c.fill();
        if (L.bord) {
          c.lineWidth = L.l * R * .22; c.strokeStyle = L.bord; c.stroke();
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
          petalePath(c, L.r0 * R, r1 * R, L.l * R * s); c.fillStyle = L.bandes[b]; c.fill();
        }
        c.fillStyle = L.pois; c.beginPath(); c.arc((L.r0 + (L.r1 - L.r0) * .22) * R, 0, L.l * R * .07, 0, TAU); c.fill();
      });
    } else if (L.type === 'feuille') {
      pas = TAU / L.n;
      for (i = 0; i < L.n; i++) tourner(c, L.rot + i * pas, function () {
        petalePath(c, L.r0 * R, L.r1 * R, L.l * R); c.fillStyle = grad(c, L.r0 * R, L.r1 * R, L.couleurs); c.fill();
        c.strokeStyle = '#ffffffcc'; c.lineWidth = Math.max(1, R * .006); c.lineCap = 'round';
        c.beginPath(); c.moveTo((L.r0 + .01) * R, 0); c.lineTo((L.r1 - .015) * R, 0); c.stroke();
        for (var v = 1; v <= 4; v++) { var rr = (L.r0 + (L.r1 - L.r0) * (v / 5.4)) * R, h = L.l * R * (.8 - v * .09); c.beginPath(); c.moveTo(rr - R * .02, 0); c.lineTo(rr + R * .035, -h); c.moveTo(rr - R * .02, 0); c.lineTo(rr + R * .035, h); c.stroke(); }
      });
    } else if (L.type === 'disque') {
      c.fillStyle = L.couleur; c.beginPath(); c.arc(0, 0, L.r * R, 0, TAU); c.fill();
      c.strokeStyle = L.treillis; c.globalAlpha = .55; c.lineWidth = Math.max(1, R * .005);
      for (i = -4; i <= 4; i++) { var o = i * L.r * R / 4.6, h = Math.sqrt(Math.max(0, (L.r * R) * (L.r * R) - o * o)); c.beginPath(); c.moveTo(o, -h); c.lineTo(o, h); c.moveTo(-h, o); c.lineTo(h, o); c.stroke(); }
      c.globalAlpha = 1;
    } else if (L.type === 'etoile') {
      pas = TAU / L.n;
      for (i = 0; i < L.n; i++) tourner(c, i * pas, function () {
        petalePath(c, L.r0 * R, L.r1 * R, L.r1 * R * .42); c.fillStyle = L.couleurs[1]; c.fill();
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

  var API = { version: VERSION, palettes: PALETTES, plan: plan, creer: creer, floraison: floraison, nomsPalettes: function () { return Object.keys(PALETTES); } };
  global.KwFX_KOLAM = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
