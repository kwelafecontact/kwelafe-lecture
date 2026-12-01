/*!
 * KwFX Insectes 3D  v1.1 « Papiyon » (papillons, abeilles, guêpes, sauterelles, mouches, moustiques, coccinelles)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Module de KwFX : fabrique des insectes détaillés en 3D, par le code (aucune image à charger),
 * avec des mouvements naturels : vol qui rebondit ou qui stationne, battements d'ailes, pattes articulées,
 * marche en tripode, sauts, toilette, atterrissage et décollage.
 *
 *   <script src="kwelafe-fx.js"></script>
 *   <script src="kwelafe-fx-insectes3d.js"></script>      (après le moteur)
 *
 *   const ins = fx.insectes3d({ THREE, scene, qualite: 'auto' });       // qualité : 0 léger, 1 moyen, 2 beau
 *   const p = ins.creer('papillon', { variante: 'phorbanta', sexe: 'm', position: [0, 1.5, 0], zone: { centre: [0, 1.5, 0], rayon: 4 } });
 *   dans la boucle de rendu : ins.maj(dt);
 *
 *   ins.especes()                                // liste : papillon, abeille, guepe, sauterelle, mouche, moustique, coccinelle
 *   ins.creer('abeille', { fleurs: [[1, 0.5, 0], [2, 0.6, 1]] })    // butine ces fleurs
 *   ins.essaim('moustique', 12, { zone: { centre: [0, 1, 0], rayon: 3 } })
 *   a.errer(zone) · a.aller([x, y, z], { poser: true }) · a.poser([x, y, z]) · a.envoler() · a.marcher([x, y, z])
 *   a.sauter([x, y, z]) · a.fuir([x, y, z]) · a.fleurs([[x, y, z]]) · a.autonome(false) · a.position() · a.etat()
 *   ins.vent(0.6) · ins.liberer()
 *
 * Les tailles sont faites en centimètres puis multipliées par `echelle` (0,1 par défaut : les insectes sont 10 fois
 * plus grands que nature, pour être lisibles dans un jeu ; 0,01 donne la taille réelle dans une scène en mètres).
 */
(function (global) {
  'use strict';

  var PI = Math.PI, TAU = Math.PI * 2;

  /* ------------------------------------------------------------------ outils de calcul */
  function alea(graine) {
    var a = (graine | 0) + 0x6D2B79F5;
    var f = function () { a |= 0; a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    f(); f();
    return { u: f, a: function (x, y) { return x + (y - x) * f(); }, i: function (x, y) { return Math.floor(x + (y - x + 1) * f()); }, s: function () { return f() < 0.5 ? -1 : 1; } };
  }
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function lisse(t) { t = borne(t, 0, 1); return t * t * (3 - 2 * t); }
  function frac(x) { return x - Math.floor(x); }
  function hash(n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  /* bruit de valeur lisse en une dimension, entre -1 et 1 */
  function bruit(x, g) {
    var i = Math.floor(x), f = x - i, a = hash(i + g * 57.3), b = hash(i + 1 + g * 57.3);
    f = f * f * (3 - 2 * f);
    return (a + (b - a) * f) * 2 - 1;
  }
  function angleDiff(a, b) { var d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; }
  /* interpolation douce entre des points de contrôle [[s, valeur], ...] */
  function interp(l) {
    return function (s) {
      if (s <= l[0][0]) return l[0][1];
      for (var i = 1; i < l.length; i++) if (s <= l[i][0]) { var a = l[i - 1], b = l[i], t = (s - a[0]) / ((b[0] - a[0]) || 1); t = t * t * (3 - 2 * t); return a[1] + (b[1] - a[1]) * t; }
      return l[l.length - 1][1];
    };
  }
  function hexRgb(h) { var n = parseInt(h.charAt(0) === '#' ? h.slice(1) : h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function rgba(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a + ')'; }
  function teinte(h, k) { var c = hexRgb(h); return 'rgb(' + borne(c[0] * k | 0, 0, 255) + ',' + borne(c[1] * k | 0, 0, 255) + ',' + borne(c[2] * k | 0, 0, 255) + ')'; }

  /* ------------------------------------------------------------------ peinture des textures (canvas) */
  function toile(w, h) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; return c;
  }
  /* poils : petits traits, dans le sens de la longueur (vers l'arrière) */
  function poils(g, w, h, n, cols, lmin, lmax, alpha, R, ang) {
    g.lineWidth = 1; g.lineCap = 'round';
    for (var i = 0; i < n; i++) {
      var x = R.u() * w, y = R.u() * h, l = R.a(lmin, lmax), a = (ang == null ? 0 : ang) + R.a(-0.5, 0.5);
      g.strokeStyle = cols[(R.u() * cols.length) | 0]; g.globalAlpha = alpha * R.a(0.5, 1);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * l, y + Math.cos(a) * l); g.stroke();
    }
    g.globalAlpha = 1;
  }
  function grain(g, w, h, n, cols, rmin, rmax, alpha, R) {
    for (var i = 0; i < n; i++) {
      g.globalAlpha = alpha * R.a(0.4, 1); g.fillStyle = cols[(R.u() * cols.length) | 0];
      g.beginPath(); g.arc(R.u() * w, R.u() * h, R.a(rmin, rmax), 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
  }
  function taches(g, w, h, n, cols, rmin, rmax, alpha, R) { grain(g, w, h, n, cols, rmin, rmax, alpha, R); }
  /* bandes horizontales : liste [[v0, v1, couleur]] avec v de 0 (arrière) à 1 (avant) ; le haut de la toile est l'avant */
  function bandes(g, w, h, liste, flou) {
    liste.forEach(function (b) {
      var y0 = (1 - b[1]) * h, y1 = (1 - b[0]) * h;
      if (flou) {
        var gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, 'rgba(0,0,0,0)');
        gr.addColorStop(0, b[2]); gr.addColorStop(1, b[2]); g.fillStyle = b[2];
      } else g.fillStyle = b[2];
      g.fillRect(0, y0, w, y1 - y0);
    });
  }
  /* facettes d'un œil composé */
  function toileOeil(couleur, brillant, R) {
    var c = toile(128, 128), g = c.getContext('2d'), cc = hexRgb(couleur);
    var gr = g.createRadialGradient(64, 54, 6, 64, 64, 90); gr.addColorStop(0, teinte(couleur, 1.35)); gr.addColorStop(0.7, couleur); gr.addColorStop(1, teinte(couleur, 0.35));
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 1;
    for (var j = 0; j < 20; j++) for (var i = 0; i < 20; i++) { var x = i * 6.4 + (j % 2) * 3.2, y = j * 6.4; g.beginPath(); g.arc(x, y, 3.1, 0, TAU); g.stroke(); }
    if (brillant) { g.fillStyle = 'rgba(255,255,255,0.28)'; g.beginPath(); g.ellipse(48, 40, 16, 10, -0.5, 0, TAU); g.fill(); }
    return c;
  }

  /* ------------------------------------------------------------------ contours d'ailes (commandes réutilisées pour la géométrie ET la peinture) */
  function appliquer(cible, cmds, tr) {
    cmds.forEach(function (c) {
      if (c[0] === 'M') { var p = tr(c[1], c[2]); cible.moveTo(p[0], p[1]); }
      else if (c[0] === 'C') { var a = tr(c[1], c[2]), b = tr(c[3], c[4]), d = tr(c[5], c[6]); cible.bezierCurveTo(a[0], a[1], b[0], b[1], d[0], d[1]); }
      else if (c[0] === 'L') { var l = tr(c[1], c[2]); cible.lineTo(l[0], l[1]); }
      else if (c[0] === 'Z') cible.closePath();
    });
  }
  function bornesCmds(cmds) {
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    cmds.forEach(function (c) { for (var i = 1; i < c.length; i += 2) { x0 = Math.min(x0, c[i]); x1 = Math.max(x1, c[i]); y0 = Math.min(y0, c[i + 1]); y1 = Math.max(y1, c[i + 1]); } });
    return { x0: 0, x1: x1 * 1.0, y0: y0 - 0.02, y1: y1 + 0.02 };
  }
  var CONTOURS = {
    /* ailes de papillon : x vers l'extérieur, y vers l'avant (en unités de longueur d'aile) */
    papAvant: [['M', 0, 0.12], ['C', 0.25, 0.5, 0.7, 0.86, 1.0, 0.82], ['C', 1.1, 0.6, 1.08, 0.2, 0.9, -0.1], ['C', 0.62, -0.26, 0.3, -0.16, 0, -0.06], ['Z']],
    papArriere: [['M', 0, 0.1], ['C', 0.35, 0.16, 0.72, 0.04, 0.88, -0.2], ['C', 1.0, -0.5, 0.78, -0.96, 0.46, -0.94], ['C', 0.22, -0.9, 0.06, -0.55, 0, -0.26], ['Z']],
    papArriereQueue: [['M', 0, 0.1], ['C', 0.35, 0.16, 0.72, 0.04, 0.88, -0.2], ['C', 0.98, -0.45, 0.9, -0.72, 0.8, -0.95], ['L', 0.86, -1.18], ['C', 0.7, -1.02, 0.52, -0.9, 0.4, -0.86], ['C', 0.2, -0.8, 0.06, -0.5, 0, -0.26], ['Z']],
    /* ailes membraneuses */
    memAvant: [['M', 0, 0.07], ['C', 0.25, 0.22, 0.72, 0.27, 1.0, 0.12], ['C', 1.06, 0.0, 1.0, -0.18, 0.82, -0.22], ['C', 0.5, -0.27, 0.2, -0.15, 0, -0.09], ['Z']],
    memArriere: [['M', 0, 0.05], ['C', 0.3, 0.16, 0.7, 0.18, 0.95, 0.06], ['C', 1.0, -0.04, 0.92, -0.16, 0.74, -0.18], ['C', 0.45, -0.2, 0.2, -0.1, 0, -0.06], ['Z']],
    memMouche: [['M', 0, 0.1], ['C', 0.2, 0.3, 0.7, 0.36, 0.92, 0.18], ['C', 1.02, 0.0, 0.98, -0.2, 0.8, -0.3], ['C', 0.5, -0.36, 0.2, -0.22, 0, -0.14], ['Z']],
    memMoustique: [['M', 0, 0.04], ['C', 0.3, 0.12, 0.8, 0.13, 1.0, 0.05], ['C', 1.06, 0.0, 1.02, -0.07, 0.9, -0.09], ['C', 0.55, -0.11, 0.2, -0.07, 0, -0.04], ['Z']],
    /* sauterelle : élytre étroit en feuille, aile arrière en éventail */
    tegmen: [['M', 0, 0.12], ['C', 0.3, 0.26, 0.75, 0.26, 1.0, 0.1], ['C', 1.02, 0.02, 0.98, -0.06, 0.9, -0.1], ['C', 0.6, -0.2, 0.25, -0.15, 0, -0.1], ['Z']],
    eventail: [['M', 0, 0.04], ['C', 0.3, 0.2, 0.75, 0.2, 0.96, 0.0], ['C', 1.0, -0.2, 0.9, -0.5, 0.7, -0.62], ['C', 0.45, -0.66, 0.15, -0.4, 0, -0.14], ['Z']]
  };
  /* géométrie d'une aile plate (légèrement cambrée). cote +1 gauche, -1 droite. face : 'haut' | 'bas' | 'double' */
  function geoAile(T, cmds, L, cote, face, camber, seg) {
    var b = bornesCmds(cmds), sh = new T.Shape();
    appliquer(sh, cmds, function (x, y) { return [x, y]; });
    var g0 = new T.ShapeGeometry(sh, seg || 10), p0 = g0.attributes.position, n = p0.count;
    var pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), i, ix = g0.index.array, idx = [];
    for (i = 0; i < n; i++) {
      var x = p0.getX(i), y = p0.getY(i);
      pos[i * 3] = cote * x * L; pos[i * 3 + 1] = -(camber || 0.05) * x * x * L; pos[i * 3 + 2] = y * L;
      uv[i * 2] = (x - b.x0) / (b.x1 - b.x0); uv[i * 2 + 1] = (y - b.y0) / (b.y1 - b.y0);
    }
    var swap = face === 'haut' ? cote > 0 : face === 'bas' ? cote < 0 : false;
    for (i = 0; i < ix.length; i += 3) { if (swap) idx.push(ix[i], ix[i + 2], ix[i + 1]); else idx.push(ix[i], ix[i + 1], ix[i + 2]); }
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx);
    g.computeVertexNormals(); g.computeBoundingSphere(); g0.dispose();
    return g;
  }
  /* passage des coordonnées d'aile (x, y) vers les pixels de la toile */
  function trToile(b, w, h) { return function (x, y) { return [(x - b.x0) / (b.x1 - b.x0) * w, (1 - (y - b.y0) / (b.y1 - b.y0)) * h]; }; }
  function blob(g, tr, x, y, rx, ry, col, alpha, rot) {
    var p = tr(x, y), q = tr(x + rx, y), r = tr(x, y + ry);
    var Rx = Math.abs(q[0] - p[0]), Ry = Math.abs(r[1] - p[1]);
    g.save(); g.globalAlpha = alpha == null ? 1 : alpha; g.fillStyle = col; g.beginPath(); g.ellipse(p[0], p[1], Rx, Ry, rot || 0, 0, TAU); g.fill(); g.restore();
  }
  function degrade(g, tr, x, y, r, col, alpha) {
    var p = tr(x, y), q = tr(x + r, y), R = Math.abs(q[0] - p[0]);
    var gr = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], R); gr.addColorStop(0, rgba(hexRgb(col), alpha)); gr.addColorStop(1, rgba(hexRgb(col), 0));
    g.fillStyle = gr; g.beginPath(); g.arc(p[0], p[1], R, 0, TAU); g.fill();
  }
  function ligne(g, tr, pts, col, lw, alpha) {
    g.save(); g.globalAlpha = alpha == null ? 1 : alpha; g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath();
    for (var i = 0; i < pts.length; i++) { var p = tr(pts[i][0], pts[i][1]); if (i === 0) g.moveTo(p[0], p[1]); else if (pts[i].length === 4) { var c = tr(pts[i][2], pts[i][3]); g.quadraticCurveTo(p[0], p[1], c[0], c[1]); } else g.lineTo(p[0], p[1]); }
    g.stroke(); g.restore();
  }
  /* écailles : mille petits grains qui donnent le velouté d'une aile de papillon */
  function ecailles(g, w, h, R, claire, sombre, n) {
    for (var i = 0; i < n; i++) {
      g.globalAlpha = R.a(0.05, 0.16); g.fillStyle = R.u() < 0.5 ? claire : sombre;
      g.beginPath(); g.ellipse(R.u() * w, R.u() * h, R.a(1, 2.8), R.a(0.6, 1.4), R.a(0, PI), 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
  }
  function veinesPap(g, tr, role, col, lw, alpha) {
    var racine = role === 'avant' ? [0.02, 0.08] : [0.02, 0.02], fins = role === 'avant'
      ? [[1.0, 0.8], [1.07, 0.55], [1.07, 0.3], [0.99, 0.06], [0.86, -0.1], [0.6, -0.16], [0.35, -0.1]]
      : [[0.88, -0.1], [0.96, -0.4], [0.84, -0.72], [0.58, -0.9], [0.34, -0.74], [0.16, -0.46]];
    fins.forEach(function (f, i) {
      var mx = (racine[0] + f[0]) * 0.5 + 0.02 * (i % 2 ? 1 : -1), my = (racine[1] + f[1]) * 0.5 + 0.03 * (i % 2 ? -1 : 1);
      ligne(g, tr, [[racine[0], racine[1]], [mx, my, f[0], f[1]]], col, lw, alpha);
    });
    ligne(g, tr, [[0.02, 0.1], [0.5, role === 'avant' ? 0.5 : 0.08, role === 'avant' ? 1.0 : 0.88, role === 'avant' ? 0.8 : -0.1]], col, lw * 1.6, alpha);
  }


  /* points le long d'un contour (coordonnées d'aile) : sert à placer la frange du bord */
  function pointsContour(cmds, n) {
    var pts = [], cur = [0, 0];
    cmds.forEach(function (c) {
      if (c[0] === 'M') { cur = [c[1], c[2]]; }
      else if (c[0] === 'C') {
        for (var i = 1; i <= n; i++) {
          var t = i / n, u = 1 - t, x = u * u * u * cur[0] + 3 * u * u * t * c[1] + 3 * u * t * t * c[3] + t * t * t * c[5], y = u * u * u * cur[1] + 3 * u * u * t * c[2] + 3 * u * t * t * c[4] + t * t * t * c[6];
          pts.push([x, y]);
        }
        cur = [c[5], c[6]];
      } else if (c[0] === 'L') {
        for (var j = 1; j <= 3; j++) pts.push([cur[0] + (c[1] - cur[0]) * j / 3, cur[1] + (c[2] - cur[1]) * j / 3]);
        cur = [c[1], c[2]];
      }
    });
    return pts;
  }

  /* géométrie d'une aile de papillon en grille fine : elle peut se plier (le bout traîne), et porte un relief de nervures */
  function geoAileGrille(T, cmds, L, cote, face, camber, nu, nv, relief) {
    var b = bornesCmds(cmds), n = (nu + 1) * (nv + 1), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [], i, j, k = 0, ry = cmds[0][2];
    for (j = 0; j <= nv; j++) {
      var v = j / nv, y = b.y0 + v * (b.y1 - b.y0);
      for (i = 0; i <= nu; i++) {
        var u = i / nu, x = b.x0 + u * (b.x1 - b.x0), r = Math.hypot(x, y - ry), ang = Math.atan2(y - ry, x);
        var rel = relief ? relief * L * Math.sin(ang * 11 + 0.5) * lisse((r - 0.1) / 0.45) * (0.4 + 0.6 * lisse(r / 0.9)) : 0;
        pos[k * 3] = cote * x * L; pos[k * 3 + 1] = -(camber || 0.05) * x * x * L + rel; pos[k * 3 + 2] = y * L;
        uv[k * 2] = u; uv[k * 2 + 1] = v; k++;
      }
    }
    var swap = face === 'haut' ? cote > 0 : face === 'bas' ? cote < 0 : false;
    for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) {
      var a = j * (nu + 1) + i, bb = a + 1, c = bb + nu + 1, d = a + nu + 1;
      if (swap) idx.push(a, c, bb, a, d, c); else idx.push(a, bb, c, a, c, d);
    }
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx);
    g.computeVertexNormals(); g.computeBoundingSphere();
    return g;
  }

  /* couches de l'aile de papillon : masque de découpe, écailles peintes une à une (couleur), relief des écailles et des nervures,
     et masque du bleu « structurel » (celui qui change de couleur selon l'angle, comme chez les morphos) */
  function couchesPap(src, cmds, b, px, R, q, structurel, role) {
    var tr = trToile(b, px, px), ca = toile(px, px), ga = ca.getContext('2d');
    ga.fillStyle = '#000'; ga.fillRect(0, 0, px, px); ga.fillStyle = '#fff'; ga.beginPath(); appliquer(ga, cmds, tr); ga.fill();
    var out = { alpha: ca, couleur: src, bosse: null, masque: null };
    if (q < 1) return out;
    var sd = src.getContext('2d').getImageData(0, 0, px, px).data, ad = ga.getImageData(0, 0, px, px).data;
    var cc = toile(px, px), g = cc.getContext('2d'); g.drawImage(src, 0, 0);
    var cb = toile(px, px), gb = cb.getContext('2d'); gb.fillStyle = '#767676'; gb.fillRect(0, 0, px, px);
    var cm = null, gm = null; if (structurel) { cm = toile(px, px); gm = cm.getContext('2d'); gm.fillStyle = '#000'; gm.fillRect(0, 0, px, px); }
    var ro = tr(0, cmds[0][2]), sl = px / (q === 2 ? 60 : 48), sw = sl * 0.74, rmax = px * 1.2, row = 0, fin = q === 2;
    g.lineWidth = 0.8; gb.lineWidth = 1.1; g.strokeStyle = 'rgba(0,0,0,0.07)'; gb.strokeStyle = 'rgba(25,25,25,0.4)';
    for (var r = rmax; r > sl; r -= sl * 0.5, row++) {
      var da = (sw * 0.78) / r, off = (row & 1) * da * 0.5;
      for (var a = -1.75 + off; a < 1.75; a += da) {
        var x = ro[0] + Math.cos(a) * r + R.a(-0.18, 0.18) * sl, y = ro[1] + Math.sin(a) * r + R.a(-0.18, 0.18) * sl;
        if (x < 0 || y < 0 || x >= px || y >= px) continue;
        var ix = ((y | 0) * px + (x | 0)) * 4; if (ad[ix] < 110) continue;
        var f = R.a(0.9, 1.1), cr = sd[ix], cg = sd[ix + 1], cbl = sd[ix + 2], rot = a + R.a(-0.12, 0.12);
        g.fillStyle = 'rgb(' + Math.min(255, cr * f) + ',' + Math.min(255, cg * f) + ',' + Math.min(255, cbl * f) + ')';
        g.beginPath(); g.ellipse(x, y, sl * 0.5, sw * 0.5, rot, 0, TAU); g.fill(); if (fin) g.stroke();
        var h = 170 + R.u() * 50; gb.fillStyle = 'rgb(' + (h | 0) + ',' + (h | 0) + ',' + (h | 0) + ')';
        gb.beginPath(); gb.ellipse(x, y, sl * 0.5, sw * 0.5, rot, 0, TAU); gb.fill(); gb.stroke();
        if (gm) { var st = borne(((cbl - Math.max(cr, cg)) - 28) / 75, 0, 1); if (st > 0.02) { var gv = (st * 255 * R.a(0.72, 1)) | 0; gm.fillStyle = 'rgb(' + gv + ',' + gv + ',' + gv + ')'; gm.beginPath(); gm.ellipse(x, y, sl * 0.52, sw * 0.56, rot, 0, TAU); gm.fill(); } }
      }
    }
    veinesPap(g, tr, role, 'rgba(18,10,6,1)', 0.9 * px / 256, 0.2);
    veinesPap(gb, tr, role, '#000', 2.4 * px / 256, 0.6);
    out.couleur = cc; out.bosse = cb; out.masque = cm;
    return out;
  }

  /* ------------------------------------------------------------------ peinture des ailes de papillon */
  function peindrePap(variante, sexe, role, face, px, R) {
    var cmds = role === 'avant' ? CONTOURS.papAvant : (variante === 'machaon' ? CONTOURS.papArriereQueue : CONTOURS.papArriere);
    var b = bornesCmds(cmds), c = toile(px, px), g = c.getContext('2d'), tr = trToile(b, px, px), hautD = face === 'haut';
    var av = role === 'avant', k = px / 256;
    g.save();
    var fond, bord;
    if (variante === 'phorbanta') {
      if (sexe === 'f') {
        fond = hautD ? ['#6b4623', '#3d2512'] : ['#8a6339', '#5c3d1d']; bord = '#24150a';
      } else fond = hautD ? ['#16121f', '#07060c'] : ['#5b3c22', '#33200f'];
    } else if (variante === 'monarque') fond = hautD ? ['#f0883a', '#c9561a'] : ['#f3b46c', '#d98a3a'];
    else if (variante === 'citron') fond = hautD ? ['#f6ee86', '#e8d94c'] : ['#dfd96e', '#bfb44a'];
    else if (variante === 'morpho') fond = hautD ? ['#4fa0ff', '#0b3aa8'] : ['#75502e', '#3f2a16'];
    else if (variante === 'vulcain') fond = hautD ? ['#1f1612', '#0b0706'] : ['#6a5238', '#35291c'];
    else if (variante === 'paon') fond = hautD ? ['#cf5a1e', '#8d2511'] : ['#33281d', '#16100a'];
    else if (variante === 'machaon') fond = hautD ? ['#f7e86c', '#e6c82e'] : ['#f3e47e', '#dcc43c'];
    else if (variante === 'belle') fond = hautD ? ['#f3904f', '#d4611f'] : ['#ecd2aa', '#c2a67c'];
    else fond = hautD ? ['#8cb4f2', '#3e66bd'] : ['#c3c9d3', '#8d96a6'];
    var r0 = tr(0, av ? 0.1 : 0), r1 = tr(1, av ? 0.5 : -0.5);
    var gr = g.createLinearGradient(r0[0], r0[1], r1[0], r1[1]); gr.addColorStop(0, fond[0]); gr.addColorStop(1, fond[1]);
    g.fillStyle = gr; g.fillRect(0, 0, px, px);

    if (variante === 'phorbanta' && sexe !== 'f') {
      var bleu = function (x, y, rx, ry, a) { degrade(g, tr, x, y, Math.max(rx, ry) * 1.7, '#2d6fe0', 0.5 * a); blob(g, tr, x, y, rx, ry, '#2c74e6', a); blob(g, tr, x - rx * 0.1, y + ry * 0.2, rx * 0.55, ry * 0.5, '#8fd5ff', a * 0.65); };
      if (hautD) {
        if (av) { bleu(0.5, 0.52, 0.08, 0.12, 1); bleu(0.66, 0.38, 0.075, 0.1, 1); bleu(0.79, 0.2, 0.065, 0.09, 1); bleu(0.7, 0.04, 0.06, 0.07, 0.95); bleu(0.45, 0.26, 0.07, 0.07, 0.9); bleu(0.9, 0.55, 0.04, 0.06, 0.85); }
        else { bleu(0.42, -0.4, 0.17, 0.2, 1); bleu(0.7, -0.3, 0.09, 0.12, 1); bleu(0.58, -0.68, 0.1, 0.1, 0.95); bleu(0.3, -0.7, 0.06, 0.07, 0.85); }
        for (var i = 0; i < 7; i++) { var a = (av ? 0.1 : -0.1) - i * (av ? 0.16 : 0.1); blob(g, tr, av ? 1.02 - i * 0.015 : 0.86 - i * 0.03, a, 0.015, 0.02, '#cfe3ff', 0.7); }
      } else {
        degrade(g, tr, 0.75, av ? 0.3 : -0.45, 0.4, '#b9501b', 0.55);
        for (var j = 0; j < 8; j++) blob(g, tr, 0.55 + j * 0.06, (av ? 0.55 : -0.2) - j * (av ? 0.08 : 0.07), 0.035, 0.05, '#f1e7c8', 0.9);
      }
    } else if (variante === 'phorbanta') {
      if (hautD) { degrade(g, tr, 0.6, av ? 0.3 : -0.4, 0.5, '#d8c79a', 0.38); }
      for (var m = 0; m < 9; m++) { var ang = m / 8; blob(g, tr, 0.98 - (av ? Math.abs(ang - 0.4) * 0.3 : Math.abs(ang - 0.5) * 0.3), (av ? 0.75 : -0.05) - ang * (av ? 0.85 : 0.85), 0.032, 0.042, '#f4efe2', 0.95); }
    } else if (variante === 'monarque') {
      if (av) { g.save(); g.globalAlpha = 0.94; blob(g, tr, 0.95, 0.72, 0.3, 0.4, '#17120f', 1); blob(g, tr, 0.78, 0.62, 0.2, 0.3, '#17120f', 1); g.restore(); for (var q = 0; q < 5; q++) blob(g, tr, 0.86 + q * 0.04, 0.76 - q * 0.1, 0.03, 0.04, '#f4f0e2', 0.95); blob(g, tr, 0.9, 0.5, 0.03, 0.04, '#f4f0e2', 0.9); }
      else { blob(g, tr, 0.5, -0.3, 0.05, 0.05, '#17120f', 1); blob(g, tr, 0.62, -0.5, 0.05, 0.05, '#17120f', 1); blob(g, tr, 0.4, -0.52, 0.045, 0.045, '#17120f', 1); }
      ligne(g, tr, av ? [[0.02, 0.1], [0.9, 0.82]] : [[0.02, 0.05], [0.9, -0.7]], '#17120f', 2 * k, 0.5);
    } else if (variante === 'citron') {
      if (hautD && av) blob(g, tr, 0.55, 0.45, 0.05, 0.06, '#e19a31', 0.85);
      if (!hautD) { for (var z = 0; z < 5; z++) blob(g, tr, 0.3 + z * 0.12, (av ? 0.4 : -0.35) - z * 0.04, 0.015, 0.02, '#c8c8c0', 0.9); blob(g, tr, 0.58, av ? 0.25 : -0.5, 0.025, 0.03, '#a77637', 0.85); }
    } else if (variante === 'morpho') {
      if (hautD) {
        degrade(g, tr, 0.5, av ? 0.35 : -0.35, 0.55, '#9be4ff', 0.45);
        if (av) { blob(g, tr, 0.96, 0.72, 0.26, 0.3, '#0a0a16', 0.95); for (var a1 = 0; a1 < 4; a1++) blob(g, tr, 0.9 - a1 * 0.07, 0.8 - a1 * 0.03, 0.018, 0.022, '#e8f2ff', 0.9); }
        else blob(g, tr, 0.97, -0.45, 0.14, 0.4, '#0a0a16', 0.8);
      } else { for (var a2 = 0; a2 < 4; a2++) { var ex = 0.35 + a2 * 0.14, ey = (av ? 0.5 : -0.3) - a2 * 0.06; blob(g, tr, ex, ey, 0.05, 0.06, '#e9d29c', 0.95); blob(g, tr, ex, ey, 0.032, 0.04, '#2a1a10', 1); blob(g, tr, ex - 0.008, ey + 0.01, 0.01, 0.012, '#f4efe2', 0.9); } }
    } else if (variante === 'vulcain') {
      if (hautD && av) { for (var a3 = 0; a3 < 8; a3++) blob(g, tr, 0.42 + a3 * 0.06, 0.28 + a3 * 0.045, 0.06, 0.07, '#e5301c', 0.95); blob(g, tr, 0.88, 0.76, 0.03, 0.04, '#f6f2e8', 0.95); blob(g, tr, 0.8, 0.8, 0.028, 0.036, '#f6f2e8', 0.95); blob(g, tr, 0.74, 0.7, 0.03, 0.04, '#f6f2e8', 0.95); }
      else if (hautD) { for (var a4 = 0; a4 < 7; a4++) blob(g, tr, 0.84, -0.04 - a4 * 0.08, 0.07, 0.05, '#e0451d', 0.95); blob(g, tr, 0.6, -0.3, 0.03, 0.03, '#0b0706', 1); blob(g, tr, 0.7, -0.5, 0.03, 0.03, '#0b0706', 1); }
      else { degrade(g, tr, 0.6, av ? 0.4 : -0.4, 0.5, '#8a7352', 0.5); if (av) for (var a5 = 0; a5 < 6; a5++) blob(g, tr, 0.5 + a5 * 0.07, 0.3 + a5 * 0.05, 0.05, 0.06, '#d7452a', 0.7); }
    } else if (variante === 'paon') {
      if (hautD) {
        var oc = function (x, y, r) { blob(g, tr, x, y, r * 1.25, r * 1.5, '#f0d46a', 0.95); blob(g, tr, x, y, r * 0.95, r * 1.15, '#1f3c94', 1); blob(g, tr, x, y, r * 0.5, r * 0.62, '#0c0c14', 1); blob(g, tr, x - r * 0.15, y + r * 0.15, r * 0.2, r * 0.25, '#7db0ff', 0.9); };
        if (av) { oc(0.8, 0.58, 0.06); blob(g, tr, 0.95, 0.75, 0.14, 0.16, '#241812', 0.8); } else oc(0.62, -0.36, 0.08);
        blob(g, tr, av ? 0.97 : 0.95, av ? 0.45 : -0.3, 0.06, av ? 0.45 : 0.4, '#2a1b13', 0.7);
      } else { degrade(g, tr, 0.6, av ? 0.3 : -0.4, 0.5, '#5a4630', 0.55); }
    } else if (variante === 'machaon') {
      if (hautD) {
        var bars = [0.3, 0.5, 0.7];
        for (var bi = 0; bi < bars.length; bi++) for (var t = 0; t < 7; t++) blob(g, tr, bars[bi] + (av ? t * 0.025 : 0), av ? 0.08 + t * 0.12 : -0.04 - t * 0.1, 0.04, 0.075, '#15110c', 0.95);
        if (!av) { for (var u = 0; u < 5; u++) blob(g, tr, 0.64 + u * 0.05, -0.74 + u * 0.02, 0.035, 0.045, '#4f86dc', 0.95); blob(g, tr, 0.5, -0.6, 0.055, 0.065, '#e2661a', 1); blob(g, tr, 0.5, -0.6, 0.03, 0.04, '#15110c', 1); }
        else for (var w2 = 0; w2 < 6; w2++) blob(g, tr, 0.93, 0.15 + w2 * 0.1, 0.02, 0.03, '#f7ee9a', 0.9);
      } else { blob(g, tr, 0.45, av ? 0.4 : -0.3, 0.08, 0.1, '#e2661a', 0.55); }
    } else if (variante === 'belle') {
      if (hautD) {
        if (av) { blob(g, tr, 0.95, 0.73, 0.22, 0.27, '#1c130d', 0.95); blob(g, tr, 0.9, 0.78, 0.03, 0.04, '#f8f4ea', 0.95); blob(g, tr, 0.8, 0.72, 0.028, 0.038, '#f8f4ea', 0.95); blob(g, tr, 0.85, 0.62, 0.025, 0.03, '#f8f4ea', 0.95); blob(g, tr, 0.55, 0.38, 0.05, 0.06, '#1c130d', 0.9); blob(g, tr, 0.65, 0.28, 0.04, 0.05, '#1c130d', 0.9); }
        else for (var a6 = 0; a6 < 4; a6++) blob(g, tr, 0.5 + a6 * 0.1, -0.5 + a6 * 0.02, 0.035, 0.04, '#1c130d', 0.9);
      } else { if (av) blob(g, tr, 0.9, 0.7, 0.12, 0.16, '#d9c8a4', 0.7); for (var a7 = 0; a7 < 4; a7++) blob(g, tr, 0.45 + a7 * 0.1, av ? 0.3 : -0.45, 0.025, 0.03, '#6a5a44', 0.7); }
    } else {
      if (!hautD) { for (var y = 0; y < 6; y++) { blob(g, tr, 0.28 + y * 0.1, (av ? 0.52 : -0.4) - y * 0.07, 0.03, 0.035, '#f3f3f0', 0.9); blob(g, tr, 0.28 + y * 0.1, (av ? 0.52 : -0.4) - y * 0.07, 0.016, 0.02, '#1a1a1d', 1); } }
      else blob(g, tr, 0.4, av ? 0.3 : -0.3, 0.3, 0.3, '#9fc0ff', 0.25);
    }
    veinesPap(g, tr, role, variante === 'monarque' && hautD ? '#17120f' : 'rgba(20,12,6,0.9)', 1.1 * k, hautD && variante === 'phorbanta' && sexe !== 'f' ? 0.18 : 0.38);
    /* poussière sombre et poilue près du corps */
    degrade(g, tr, 0.0, cmds[0][2], 0.42, variante === 'citron' || variante === 'machaon' ? '#6b5a1a' : '#120a05', hautD ? 0.42 : 0.3);
    ecailles(g, px, px, R, 'rgba(255,255,255,1)', 'rgba(0,0,0,1)', 260 * k);
    /* bord adouci : une bande sombre qui s'estompe vers l'intérieur */
    var clair = variante === 'citron' || variante === 'azur' || variante === 'machaon' || variante === 'belle';
    var bandeRgb = variante === 'phorbanta' && sexe !== 'f' && hautD ? '4,3,8' : '28,16,9', poids = clair ? (variante === 'machaon' ? 0.9 : 0.4) : 1;
    g.save(); g.beginPath(); appliquer(g, cmds, tr); g.clip();
    [[30, 0.1], [19, 0.16], [11, 0.26], [5.5, 0.42]].forEach(function (z) { g.strokeStyle = 'rgba(' + bandeRgb + ',' + (z[1] * poids) + ')'; g.lineWidth = z[0] * k; g.beginPath(); appliquer(g, cmds, tr); g.stroke(); });
    g.restore();
    /* frange du bord : petits poils clairs qui dépassent entre les nervures */
    var fr = variante === 'morpho' ? '#dbe9ff' : (variante === 'citron' || variante === 'machaon') ? '#fff6a8' : variante === 'azur' ? '#ffffff' : '#f2eadb';
    var ptsB = pointsContour(cmds, 16);
    for (var fi = 0; fi < ptsB.length; fi += 2) if (ptsB[fi][0] > 0.12) blob(g, tr, ptsB[fi][0] * 0.994, ptsB[fi][1], 0.013, 0.011, fr, variante === 'vulcain' || variante === 'paon' ? 0.4 : 0.62);
    g.restore();
    return c;
  }
  /* aile membraneuse : toile avec transparence, nervures et reflet */
  function peindreMembrane(contour, tint, alpha, nerv, stigma, px, R, longueurRel) {
    var cmds = CONTOURS[contour], b = bornesCmds(cmds), w = px, h = Math.max(32, px >> 1), c = toile(w, h), g = c.getContext('2d'), tr = trToile(b, w, h);
    g.save(); g.beginPath(); appliquer(g, cmds, tr); g.clip();
    var gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, rgba(tint, alpha * 1.25)); gr.addColorStop(0.5, rgba(tint, alpha * 0.8)); gr.addColorStop(1, rgba(tint, alpha));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    var ym = (b.y0 + b.y1) * 0.5, y0 = cmds[0][2];
    g.strokeStyle = rgba(nerv, 0.75); g.lineWidth = Math.max(1, w / 128);
    var costa = [[0, y0], [0.3, y0 + 0.12 * (b.y1 - b.y0) * 0.5, 0.65, b.y1 - 0.03]];
    ligne(g, tr, [[0, y0], [0.35, b.y1 - (b.y1 - b.y0) * 0.28, 0.98, b.y1 - (b.y1 - b.y0) * 0.5]], rgba(nerv, 0.9), w / 90, 1);
    for (var i = 0; i < 6; i++) {
      var fy = b.y1 - (b.y1 - b.y0) * (0.3 + i * 0.13), fx = 0.55 + R.a(-0.05, 0.12) + i * 0.07;
      ligne(g, tr, [[0.02, y0 - i * 0.004], [0.3, (fy + y0) * 0.5 + 0.01, Math.min(fx, 1.0), fy]], rgba(nerv, 0.62), Math.max(1, w / 150), 1);
    }
    for (var j = 0; j < 4; j++) { var xx = 0.3 + j * 0.16; ligne(g, tr, [[xx, b.y1 - (b.y1 - b.y0) * 0.36], [xx + 0.02, b.y1 - (b.y1 - b.y0) * (0.62 + j * 0.03)]], rgba(nerv, 0.45), Math.max(1, w / 200), 1); }
    if (stigma) blob(g, tr, 0.86, b.y1 - (b.y1 - b.y0) * 0.32, 0.05, 0.02, rgba(nerv, 1), 0.9);
    g.restore();
    g.strokeStyle = rgba(nerv, 0.55); g.lineWidth = Math.max(1, w / 150); g.beginPath(); appliquer(g, cmds, tr); g.stroke();
    return c;
  }

  /* ------------------------------------------------------------------ pattes articulées (cinématique inverse à deux os) */
  function geoSegment(T, r0, r1, fuseau) {
    if (!fuseau) return new T.CylinderGeometry(r1, r0, 1, 6, 1);
    var pts = [], n = 9;
    for (var i = 0; i <= n; i++) { var s = i / n; pts.push(new T.Vector2(Math.max(0.001, r0 * (0.25 + 0.9 * Math.sin(Math.pow(s, 0.75) * PI)) * (1 - s * 0.2) + r1 * s * 0.4), s - 0.5)); }
    return new T.LatheGeometry(pts, 8);
  }
  function placeSegment(m, p, q, tmp, UP) {
    tmp.subVectors(q, p); var l = tmp.length() || 1e-5;
    m.position.set((p.x + q.x) * 0.5, (p.y + q.y) * 0.5, (p.z + q.z) * 0.5); m.scale.set(1, l, 1);
    m.quaternion.setFromUnitVectors(UP, tmp.multiplyScalar(1 / l));
  }
  function Patte(ins, parent, o) {
    var T = ins.T; this.ins = ins; this.cote = o.cote; this.paire = o.paire; this.groupe = o.groupe;
    this.H = new T.Vector3(o.hanche[0] * o.cote, o.hanche[1], o.hanche[2]);
    this.L = o.L; this.pli = new T.Vector3(o.pli[0] * o.cote, o.pli[1], o.pli[2]).normalize();
    var tz = o.tarse || [0.3, 1, 0];
    this.tarse = new T.Vector3(tz[0] * o.cote, tz[1], tz[2]).normalize().multiplyScalar(o.L[2]);
    this.A = new T.Vector3(); this.K = new T.Vector3(); this.F = new T.Vector3(); this.d = new T.Vector3(); this.t = new T.Vector3();
    var r = o.r, mat = o.mat, i, rs = o.rayons || [[r * 1.2, r * 0.95], [r * 0.95, r * 0.7], [r * 0.7, r * 0.42]];
    this.m = [];
    for (i = 0; i < 3; i++) {
      var f = o.fuseau && i === o.fuseau - 1 ? (o.fuseauR || 1.6) : 0;
      var geo = ins.geo('seg|' + rs[i][0].toFixed(4) + '|' + rs[i][1].toFixed(4) + '|' + f, function () { return geoSegment(T, rs[i][0], rs[i][1], !!f); });
      var m = new T.Mesh(geo, mat); m.castShadow = ins.ombres; parent.add(m); this.m.push(m);
    }
    var gg = ins.geo('genou|' + r.toFixed(4), function () { return new T.SphereGeometry(r * 1.05, 6, 5); });
    this.genou = new T.Mesh(gg, mat); parent.add(this.genou);
    if (o.coussinet) { this.pelote = o.coussinet; }
  }
  Patte.prototype.placer = function (F) {
    var ins = this.ins, H = this.H, A = this.A, K = this.K, d = this.d, t = this.t, L1 = this.L[0], L2 = this.L[1];
    A.copy(F).add(this.tarse);
    d.subVectors(A, H); var dist = d.length(), mx = (L1 + L2) * 0.998, mn = Math.abs(L1 - L2) * 1.002 + 1e-3;
    if (dist < 1e-5) { d.set(0, -1, 0); dist = 1e-5; }
    if (dist > mx) { d.multiplyScalar(mx / dist); dist = mx; A.copy(H).add(d); } else if (dist < mn) { d.multiplyScalar(mn / dist); dist = mn; A.copy(H).add(d); }
    this.F.copy(A).sub(this.tarse);
    d.multiplyScalar(1 / dist);
    var x = (L1 * L1 - L2 * L2 + dist * dist) / (2 * dist), hh = Math.sqrt(Math.max(0, L1 * L1 - x * x));
    t.copy(this.pli).addScaledVector(d, -this.pli.dot(d)); var tl = t.length();
    if (tl < 1e-4) { t.set(0, 1, 0).addScaledVector(d, -d.y); tl = t.length() || 1; }
    t.multiplyScalar(1 / tl);
    K.copy(H).addScaledVector(d, x).addScaledVector(t, hh);
    placeSegment(this.m[0], H, K, ins.tmp1, ins.UP); placeSegment(this.m[1], K, A, ins.tmp1, ins.UP); placeSegment(this.m[2], A, this.F, ins.tmp1, ins.UP);
    this.genou.position.copy(K);
  };

  /* ------------------------------------------------------------------ antennes : une chaîne de segments qui ondule */
  function Antenne(ins, parent, o) {
    var T = ins.T; this.ins = ins; this.o = o; this.cote = o.cote; this.n = o.n; this.l = o.l;
    this.base = new T.Vector3(o.base[0] * o.cote, o.base[1], o.base[2]); this.m = []; this.pts = [];
    for (var i = 0; i < o.n; i++) {
      var r0 = o.r * (1 - 0.35 * i / o.n), r1 = o.r * (1 - 0.35 * (i + 1) / o.n), massue = o.massue && i >= o.n - 2;
      var geo = ins.geo('ant|' + r0.toFixed(4) + '|' + (massue ? 'm' : r1.toFixed(4)), function () { return new T.CylinderGeometry(massue ? r0 * 2.6 : r1, r0, 1, 5, 1); });
      var m = new T.Mesh(geo, o.mat); parent.add(m); this.m.push(m); this.pts.push(new T.Vector3());
    }
    this.pts.push(new T.Vector3());
    this.ph = Math.random() * 6;
  }
  Antenne.prototype.maj = function (t, agite) {
    var o = this.o, y = (o.yaw + Math.sin(t * 1.3 + this.ph + this.cote) * 0.1 * (1 + agite) ) * this.cote, p = o.pitch, ins = this.ins, P = this.pts;
    P[0].copy(this.base);
    for (var i = 0; i < this.n; i++) {
      p += o.cour + Math.sin(t * (1.1 + agite * 1.3) + this.ph + i * 0.7) * (0.04 + 0.16 * agite) * o.souple;
      y += Math.sin(t * 0.9 + this.ph * 1.7 + i * 0.5 + this.cote) * 0.03 * o.souple * (1 + agite * 2) * this.cote;
      var cp = Math.cos(p);
      P[i + 1].set(P[i].x + Math.sin(y) * cp * this.l, P[i].y + Math.sin(p) * this.l, P[i].z + Math.cos(y) * cp * this.l);
      placeSegment(this.m[i], P[i], P[i + 1], ins.tmp1, ins.UP);
    }
  };

  /* ------------------------------------------------------------------ assemblage d'un modèle */
  function nouveauModele(ins, sp) {
    var T = ins.T, M = { racine: new T.Group(), corps: new T.Group(), pattes: [], antennes: [], ailes: [], parts: {}, sp: sp, flous: [] };
    M.racine.add(M.corps); return M;
  }
  function meshe(ins, parent, geo, mat, x, y, z) {
    var m = new ins.T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = ins.ombres; parent.add(m); return m;
  }
  /* corps de révolution le long de z : profil [[s, rayon]...] de l'arrière (s=0) vers l'avant (s=1) */
  function revolution(T, longueur, fn, seg, z0, ay, az) {
    var pts = [], n = 18, i;
    for (i = 0; i <= n; i++) { var s = i / n; pts.push(new T.Vector2(Math.max(0.0008, fn(s)), s * longueur)); }
    var g = new T.LatheGeometry(pts, seg); g.rotateX(PI / 2); g.translate(0, 0, z0);
    if (ay || az) g.scale(1, ay || 1, az || 1);
    return g;
  }
  function ellipsoide(T, rx, ry, rz, seg) {
    var g = new T.SphereGeometry(1, seg, Math.max(6, seg * 0.7 | 0)); g.scale(rx, ry, rz); return g;
  }
  function oeil(ins, M, x, y, z, r, couleur, ex, brillant) {
    var T = ins.T, tx = ins.tex('oeil|' + couleur, function () { return toileOeil(couleur, brillant !== false, alea(4)); });
    var mat = ins.mat('oeil|' + couleur, function () { return new T.MeshStandardMaterial({ map: tx, roughness: 0.18, metalness: 0.25 }); });
    var geo = ins.geo('oeil|' + r.toFixed(3) + '|' + (ex || '1,1,1'), function () { var e = (ex || [1, 1, 1]); return ellipsoide(T, r * e[0], r * e[1], r * e[2], ins.seg); });
    var a = meshe(ins, M.corps, geo, mat, x, y, z), b = meshe(ins, M.corps, geo, mat, -x, y, z);
    return [a, b];
  }
  /* ajoute une paire d'ailes (gauche + droite) ; retourne les entrées */
  function ajouterAiles(ins, M, o) {
    var T = ins.T, res = [];
    [1, -1].forEach(function (cote) {
      var hanche = new T.Group(); hanche.position.set(o.pos[0] * cote, o.pos[1], o.pos[2]); M.corps.add(hanche);
      var pivot = new T.Group(); hanche.add(pivot);
      var ent = { hanche: hanche, pivot: pivot, cote: cote, role: o.role, L: o.L, meshes: [], echelle: 1 };
      if (o.faces) {
        o.faces.forEach(function (f) {
          var geo = o.grille
            ? ins.geo('aileG|' + o.contour + '|' + o.L + '|' + cote + '|' + f.face + '|' + ins.q, function () { return geoAileGrille(T, CONTOURS[o.contour], o.L, cote, f.face, o.camber, [10, 16, 24][ins.q], [12, 20, 30][ins.q], o.relief); })
            : ins.geo('aile|' + o.contour + '|' + o.L + '|' + cote + '|' + f.face, function () { return geoAile(T, CONTOURS[o.contour], o.L, cote, f.face, o.camber, ins.seg > 10 ? 12 : 8); });
          var mat = f.mkMat ? f.mkMat(o.L) : f.mat;
          if (f.mkMat) { (M.matsPerso = M.matsPerso || []).push(mat); (ent.mats = ent.mats || []).push(mat); }
          var m = new T.Mesh(geo, mat); m.castShadow = !!(o.grille && ins.ombres); if (o.grille) m.frustumCulled = false; pivot.add(m); ent.meshes.push(m);
        });
      }
      if (o.flou) {
        var gf = ins.geo('flou|' + o.L.toFixed(2) + '|' + o.flou.a0 + '|' + o.flou.a1, function () {
          var g = new T.CircleGeometry(o.L * 0.96, 18, o.flou.a0, o.flou.a1 - o.flou.a0); g.rotateX(-PI / 2); return g;
        });
        var fm = new T.Mesh(gf, ins.flouMat(o.flou.teinte)); fm.scale.x = cote; hanche.add(fm); ent.flou = fm; fm.visible = false; fm.renderOrder = 2;
      }
      M.ailes.push(ent); res.push(ent);
    });
    return res;
  }

  /* matériau d'aile de papillon : écailles veloutées (sheen), relief, lumière qui traverse l'aile, bleu structurel qui change avec l'angle.
     La déformation (le bout de l'aile traîne, se tord, vibre) se fait dans le vertex shader ; ses réglages sont dans userData.u. */
  function matAilePap(ins, bun, o, L, face) {
    var T = ins.T, phys = ins.q > 0 && !!T.MeshPhysicalMaterial, M = phys ? T.MeshPhysicalMaterial : T.MeshStandardMaterial;
    var p = { map: bun.map, alphaMap: bun.alpha, alphaTest: 0.5, roughness: o.rug, metalness: 0, side: T.FrontSide };
    if (T.REVISION && +T.REVISION >= 150) p.alphaToCoverage = true;
    if (bun.bosse) { p.bumpMap = bun.bosse; p.bumpScale = o.bosse * 0.4; }
    var m = new M(p);
    if (phys && o.sheen) { m.sheen = face === 'bas' ? o.sheen * 0.35 : o.sheen; m.sheenRoughness = 0.45; m.sheenColor = new T.Color(face === 'bas' ? '#9a7c55' : (o.sheenCol || '#ffffff')); }
    var irid = !!(bun.masque && o.irid);
    if (irid) m.defines = { KW_IRID: '' };
    var u = {
      uL: { value: L }, uBend: { value: 0 }, uTwist: { value: 0 }, uCup: { value: 0 }, uFlut: { value: 0 }, uT: { value: 0 }, uTrans: { value: o.trans || 0 },
      uMaskMap: { value: bun.masque || null }, uIridA: { value: new T.Color(irid ? o.irid[0] : '#000000') }, uIridB: { value: new T.Color(irid ? o.irid[1] : '#000000') }, uIridC: { value: new T.Color(irid ? o.irid[2] : '#000000') },
      uIridK: { value: irid ? o.irid[3] : 0 }, uIridP: { value: irid ? o.irid[4] : 1 }
    };
    m.userData.u = u;
    m.onBeforeCompile = function (sh) {
      for (var k in u) sh.uniforms[k] = u[k];
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uL; uniform float uBend; uniform float uTwist; uniform float uCup; uniform float uFlut; uniform float uT;')
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' +
          'float kwsx = abs(position.x) / uL; float kwcz = position.z / uL;\n' +
          'float kwdx = (2.0 * (uBend - uCup) * kwsx + 0.6 * uTwist * kwcz) * sign(position.x);\n' +
          'float kwdz = 0.6 * uTwist * kwsx;\n' +
          'objectNormal = normalize(objectNormal + sign(objectNormal.y) * vec3(-kwdx, 0.0, -kwdz));')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' +
          'transformed.y += uL * (uBend * kwsx * kwsx + 0.6 * uTwist * kwcz * kwsx - uCup * kwsx * kwsx);\n' +
          'transformed.y += uFlut * uL * kwsx * kwsx * 0.05 * sin(uT * 22.0 + position.x / uL * 9.0 + position.z / uL * 7.0);');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uTrans;\n#ifdef KW_IRID\nuniform sampler2D uMaskMap; uniform vec3 uIridA; uniform vec3 uIridB; uniform vec3 uIridC; uniform float uIridK; uniform float uIridP;\n#endif')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' +
          '#ifdef KW_IRID\n{\n' +
          '  float kwm = texture2D(uMaskMap, vMapUv).r;\n' +
          '  float kwn = clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0);\n' +
          '  float kwa = pow(1.0 - kwn, uIridP);\n' +
          '  vec3 kwi = mix(uIridA, uIridB, smoothstep(0.0, 1.0, kwa));\n' +
          '  kwi = mix(kwi, uIridC, smoothstep(0.55, 1.0, kwa) * 0.6);\n' +
          '  float kwl = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));\n' +
          '  diffuseColor.rgb = mix(diffuseColor.rgb, kwi * (0.55 + 0.9 * kwl), kwm * uIridK);\n' +
          '  totalEmissiveRadiance += kwi * kwm * (0.04 + 0.3 * kwa) * uIridK;\n' +
          '}\n#endif')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' +
          '#if NUM_DIR_LIGHTS > 0\n{\n' +
          '  float kwb = max(0.0, -dot(normal, directionalLights[0].direction));\n' +
          '  reflectedLight.directDiffuse += pow(diffuseColor.rgb, vec3(0.75)) * directionalLights[0].color * kwb * uTrans * 0.6;\n' +
          '}\n#endif');
    };
    m.customProgramCacheKey = function () { return 'kwpap' + (irid ? 'i' : '') + (phys ? 'p' : 's'); };
    return m;
  }

  function pattesStandard(ins, M, sp, mat, r, opts) {
    opts = opts || {};
    for (var p = 0; p < 3; p++) for (var c = 0; c < 2; c++) {
      var cote = c === 0 ? 1 : -1;
      M.pattes.push(new Patte(ins, M.corps, {
        hanche: sp.hanches[p], L: sp.pattes[p], cote: cote, paire: p, groupe: (p + c) % 2, pli: (opts.pli && opts.pli[p]) || [0.55, 1, p === 2 ? -0.2 : 0.1],
        r: r * (opts.rr ? opts.rr[p] : 1), rayons: opts.rayonsPar ? opts.rayonsPar[p] : null, mat: opts.mats ? opts.mats[p] : mat, fuseau: opts.fuseau && p === 2 ? opts.fuseau : 0, fuseauR: opts.fuseauR, tarse: opts.tarse
      }));
    }
  }

  /* ================================================================== ESPÈCES */
  /* Toutes les longueurs sont en centimètres. L : longueur du corps. h : hauteur du centre du corps au-dessus du support.
   * vit : vitesse de croisière en longueurs de corps par seconde. fAile : battements d'ailes affichés par seconde.   */
  var ESPECES = {};

  function matOpaque(ins, cle, o) { return ins.mat(cle, function () { return new ins.T.MeshStandardMaterial(o); }); }
  function matAile(ins, cle, canvas, opts) {
    return ins.mat(cle, function () {
      var T = ins.T, tx = ins.texDe(cle, canvas);
      return new T.MeshStandardMaterial(Object.assign({ map: tx, transparent: true, side: T.DoubleSide, depthWrite: false, roughness: 0.25, metalness: 0.0, alphaTest: 0.01 }, opts || {}));
    });
  }

  /* ---------------------------------------------------------------- ABEILLE */
  ESPECES.abeille = {
    id: 'abeille', nom: 'Abeille', latin: 'Apis mellifera', famille: 'Apidés', type: 'membrane', L: 1.3, h: 0.36, controle: 'a-verifier',
    fiche: 'L\'abeille domestique butine les fleurs et en rapporte le pollen dans les corbeilles de ses pattes arrière. Son vol est droit, rapide, et elle stationne devant les fleurs.',
    vit: 9, accel: 5, virage: 6, bruit: 0.7, fBruit: 1.7, rebond: 0.035, tang: 0.45, fAile: 22, ampAile: 0.72, marche: 1.6, foulee: 0.3, levee: 0.12, repos: [4, 9], stationne: 0.8,
    hanches: [[0.13, -0.16, 0.24], [0.14, -0.18, 0.07], [0.12, -0.17, -0.12]],
    pattes: [[0.3, 0.34, 0.26], [0.34, 0.4, 0.28], [0.4, 0.5, 0.34]],
    sol: [[0.4, 0.42], [0.5, 0.05], [0.42, -0.42]], vol: [[0.13, -0.5, 0.3], [0.16, -0.54, 0.08], [0.18, -0.6, -0.34]],
    batir: function (ins, o, R, M) {
      var T = ins.T, sp = this, s = ins.seg, noire = o.variante === 'noire';
      var c1 = noire ? '#3a2a18' : '#c5851f', c2 = noire ? '#14100a' : '#2a1a0c', fur = noire ? ['#6a5030', '#2c2013'] : ['#e6bf6a', '#7a4d14'];
      var tAb = ins.texToile('abeille-ab|' + noire, 128, 256, function (g, w, h) {
        var i; g.fillStyle = c2; g.fillRect(0, 0, w, h);
        for (i = 0; i < 6; i++) { var v0 = i / 6, v1 = (i + 1) / 6; var gr = g.createLinearGradient(0, (1 - v1) * h, 0, (1 - v0) * h); gr.addColorStop(0, i === 5 ? '#b88a3c' : c1); gr.addColorStop(0.55, i === 5 ? '#9a6a22' : c1); gr.addColorStop(0.62, c2); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(0, (1 - v1) * h, w, (v1 - v0) * h); }
        poils(g, w, h, 2400, [fur[0], fur[1], '#f4e2b0', '#3a2410'], 4, 11, 0.5, alea(3), 0.05);
        var sh = g.createLinearGradient(0, 0, w, 0); sh.addColorStop(0, 'rgba(0,0,0,0.0)'); sh.addColorStop(0.5, 'rgba(255,255,255,0.12)'); sh.addColorStop(1, 'rgba(0,0,0,0.0)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
      });
      var tTh = ins.texToile('abeille-th|' + noire, 128, 128, function (g, w, h) {
        var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, noire ? '#6a4a24' : '#c08a38'); gr.addColorStop(1, noire ? '#2c1d0e' : '#7a4c14'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        poils(g, w, h, 2600, [fur[0], fur[1], '#fff1c4', '#43290e'], 4, 12, 0.55, alea(5), 0.1);
        g.fillStyle = 'rgba(25,15,8,0.75)'; g.fillRect(w * 0.43, h * 0.55, w * 0.14, h * 0.4);
      });
      var tTe = ins.texToile('abeille-te|' + noire, 64, 64, function (g, w, h) { g.fillStyle = '#2a2118'; g.fillRect(0, 0, w, h); poils(g, w, h, 500, ['#8a6a38', '#3a2a18', '#c9a45a'], 3, 8, 0.6, alea(6), 0.0); });
      var mAb = matOpaque(ins, 'abeille-mab|' + noire, { map: ins.texDe('abeille-ab|' + noire, tAb), roughness: 0.7 });
      var mTh = matOpaque(ins, 'abeille-mth|' + noire, { map: ins.texDe('abeille-th|' + noire, tTh), roughness: 0.8 });
      var mTe = matOpaque(ins, 'abeille-mte', { map: ins.texDe('abeille-te', tTe), roughness: 0.8 });
      var mPat = matOpaque(ins, 'abeille-pat', { color: 0x2a1c10, roughness: 0.65 });
      /* thorax, tête, abdomen */
      M.parts.thorax = meshe(ins, M.corps, ins.geo('ab-th|' + s, function () { return revolution(T, 0.64, interp([[0, 0.11], [0.15, 0.24], [0.5, 0.285], [0.85, 0.25], [1, 0.15]]), s, -0.32, 0.94, 1); }), mTh);
      M.parts.tete = new T.Group(); M.parts.tete.position.set(0, 0, 0.32); M.corps.add(M.parts.tete);
      meshe(ins, M.parts.tete, ins.geo('ab-te|' + s, function () { return ellipsoide(T, 0.19, 0.205, 0.165, s); }), mTe, 0, -0.01, 0.12);
      meshe(ins, M.parts.tete, ins.geo('ab-bouche', function () { return ellipsoide(T, 0.07, 0.06, 0.1, 8); }), mPat, 0, -0.12, 0.2);
      oeil(ins, { corps: M.parts.tete }, 0.135, 0.035, 0.12, 0.092, '#1a1411', [0.75, 1.25, 0.95]);
      M.parts.abdomen = new T.Group(); M.parts.abdomen.position.set(0, -0.01, -0.28); M.parts.abdomen.rotation.x = -0.22; M.corps.add(M.parts.abdomen);
      meshe(ins, M.parts.abdomen, ins.geo('ab-ab|' + s, function () { return revolution(T, 0.95, interp([[0, 0.0], [0.07, 0.09], [0.28, 0.24], [0.55, 0.3], [0.8, 0.29], [0.95, 0.19], [1, 0.1]]), s, -0.9, 0.95, 1); }), mAb);
      meshe(ins, M.parts.abdomen, ins.geo('ab-dard', function () { var g = new T.ConeGeometry(0.025, 0.16, 6); g.rotateX(-PI / 2); return g; }), mPat, 0, 0, -1.0);
      /* ailes */
      var tm = matAile(ins, 'abeille-aile', function () { return peindreMembrane('memAvant', [225, 235, 240], 0.3, [70, 55, 40], false, 256, alea(9)); });
      var th2 = matAile(ins, 'abeille-aile2', function () { return peindreMembrane('memArriere', [225, 235, 240], 0.28, [70, 55, 40], false, 192, alea(10)); });
      ajouterAiles(ins, M, { role: 'avant', contour: 'memAvant', L: 1.05, pos: [0.12, 0.2, 0.1], faces: [{ face: 'double', mat: tm }], camber: 0.04, flou: { a0: -0.35, a1: 1.35, teinte: 0xeef2f6 } });
      ajouterAiles(ins, M, { role: 'arriere', contour: 'memArriere', L: 0.7, pos: [0.12, 0.19, 0.0], faces: [{ face: 'double', mat: th2 }], camber: 0.04 });
      /* pattes (la dernière porte la corbeille à pollen) */
      pattesStandard(ins, M, sp, mPat, 0.026, { pli: [[0.7, 1, 0.3], [0.7, 1, 0], [0.6, 1, -0.35]], rr: [0.9, 1, 1.25] });
      if (o.pollen) {
        var mPo = matOpaque(ins, 'abeille-pollen', { color: 0xf2c230, roughness: 0.9 }), gPo = ins.geo('ab-pollen', function () { return ellipsoide(T, 0.07, 0.08, 0.12, 8); });
        M.sacs = [meshe(ins, M.corps, gPo, mPo), meshe(ins, M.corps, gPo, mPo)];
        M.apres = function () { var k = 0; M.pattes.forEach(function (p) { if (p.paire === 2) { var sac = M.sacs[k++]; sac.position.copy(p.K).add(p.A).multiplyScalar(0.5); sac.position.x += 0.04 * p.cote; sac.lookAt(sac.position.clone().add(p.A.clone().sub(p.K))); } }); };
      }
      M.antennes.push(new Antenne(ins, M.parts.tete, { cote: 1, base: [0.06, 0.08, 0.2], n: 5, l: 0.1, r: 0.013, yaw: 0.5, pitch: 0.6, cour: -0.24, souple: 1, mat: mPat }));
      M.antennes.push(new Antenne(ins, M.parts.tete, { cote: -1, base: [0.06, 0.08, 0.2], n: 5, l: 0.1, r: 0.013, yaw: 0.5, pitch: 0.6, cour: -0.24, souple: 1, mat: mPat }));
      M.ailesCfg = { balayage: [0.4, 0.75], azimut0: 1.32, elev: 0.38, elevFerme: -0.28 };
    }
  };

  /* ---------------------------------------------------------------- GUÊPE (guêpe jaune, Polistes) */
  ESPECES.guepe = {
    id: 'guepe', nom: 'Guêpe jaune', latin: 'Polistes hebraeus (Polistes olivaceus)', famille: 'Vespidés', type: 'membrane', L: 2.0, h: 0.52, controle: 'a-verifier',
    fiche: 'La guêpe jaune, ou guêpe réunionnaise, construit ses nids de papier. Elle vole les longues pattes pendantes et chasse les chenilles.',
    vit: 8, accel: 4.5, virage: 5, bruit: 0.55, fBruit: 1.3, rebond: 0.03, tang: 0.35, fAile: 19, ampAile: 0.62, marche: 1.5, foulee: 0.42, levee: 0.2, repos: [3, 7], stationne: 0.5,
    hanches: [[0.12, -0.15, 0.26], [0.13, -0.17, 0.08], [0.11, -0.16, -0.12]],
    pattes: [[0.42, 0.5, 0.34], [0.46, 0.58, 0.38], [0.55, 0.7, 0.42]],
    sol: [[0.5, 0.62], [0.68, 0.08], [0.58, -0.62]], vol: [[0.17, -0.78, 0.36], [0.2, -0.86, 0.05], [0.2, -0.95, -0.38]],
    batir: function (ins, o, R, M) {
      var T = ins.T, sp = this, s = ins.seg;
      var tAb = ins.texToile('guepe-ab', 128, 256, function (g, w, h) {
        g.fillStyle = '#e8b21a'; g.fillRect(0, 0, w, h);
        bandes(g, w, h, [[0, 0.1, '#2a160a'], [0.2, 0.3, '#3a1c0a'], [0.45, 0.55, '#3a1c0a'], [0.72, 0.78, '#4a2610'], [0.9, 1, '#6a3a12']]);
        var gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(0,0,0,0.25)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(0,0,0,0.25)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        poils(g, w, h, 500, ['rgba(255,235,170,1)', 'rgba(90,50,10,1)'], 2, 5, 0.35, alea(11), 0.0);
      });
      var tTh = ins.texToile('guepe-th', 128, 128, function (g, w, h) {
        g.fillStyle = '#2a1608'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#e1a617'; g.fillRect(w * 0.1, h * 0.12, w * 0.1, h * 0.55); g.fillRect(w * 0.8, h * 0.12, w * 0.1, h * 0.55); g.fillRect(w * 0.38, h * 0.82, w * 0.24, h * 0.1);
        g.fillStyle = '#7a3c10'; g.fillRect(w * 0.44, 0, w * 0.12, h * 0.8);
        poils(g, w, h, 600, ['#c89030', '#1a0c04'], 2, 5, 0.4, alea(12), 0.0);
      });
      var tTe = ins.texToile('guepe-te', 64, 64, function (g, w, h) { var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#d9a020'); gr.addColorStop(1, '#a8681a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#2a1608'; g.beginPath(); g.ellipse(w * 0.5, h * 0.3, 14, 8, 0, 0, TAU); g.fill(); });
      var mAb = matOpaque(ins, 'guepe-mab', { map: ins.texDe('guepe-ab', tAb), roughness: 0.45, metalness: 0.05 });
      var mTh = matOpaque(ins, 'guepe-mth', { map: ins.texDe('guepe-th', tTh), roughness: 0.5 });
      var mTe = matOpaque(ins, 'guepe-mte', { map: ins.texDe('guepe-te', tTe), roughness: 0.5 });
      var mPat = matOpaque(ins, 'guepe-pat', { color: 0x9a5a14, roughness: 0.55 }), mNoir = matOpaque(ins, 'guepe-noir', { color: 0x2a1608, roughness: 0.5 });
      M.parts.thorax = meshe(ins, M.corps, ins.geo('gu-th|' + s, function () { return revolution(T, 0.72, interp([[0, 0.1], [0.2, 0.2], [0.5, 0.235], [0.85, 0.2], [1, 0.1]]), s, -0.38, 0.95, 1); }), mTh);
      M.parts.tete = new T.Group(); M.parts.tete.position.set(0, 0, 0.36); M.corps.add(M.parts.tete);
      meshe(ins, M.parts.tete, ins.geo('gu-te|' + s, function () { return ellipsoide(T, 0.2, 0.2, 0.17, s); }), mTe, 0, -0.01, 0.12);
      meshe(ins, M.parts.tete, ins.geo('gu-mand', function () { return ellipsoide(T, 0.1, 0.07, 0.07, 8); }), mNoir, 0, -0.14, 0.22);
      oeil(ins, { corps: M.parts.tete }, 0.14, 0.05, 0.1, 0.085, '#26140a', [0.75, 1.3, 0.95]);
      /* pétiole fin puis abdomen en goutte */
      meshe(ins, M.corps, ins.geo('gu-petiole', function () { var g = new T.CylinderGeometry(0.035, 0.05, 0.4, 6); g.rotateX(PI / 2); return g; }), mNoir, 0, -0.04, -0.5);
      M.parts.abdomen = new T.Group(); M.parts.abdomen.position.set(0, -0.06, -0.66); M.parts.abdomen.rotation.x = -0.12; M.corps.add(M.parts.abdomen);
      meshe(ins, M.parts.abdomen, ins.geo('gu-ab|' + s, function () { return revolution(T, 1.0, interp([[0, 0.0], [0.08, 0.07], [0.3, 0.19], [0.55, 0.245], [0.78, 0.19], [0.95, 0.07], [1, 0.03]]), s, -1.0, 0.95, 1); }), mAb);
      var tA = matAile(ins, 'guepe-aile', function () { return peindreMembrane('memAvant', [235, 190, 110], 0.4, [90, 50, 20], true, 256, alea(13)); });
      var tB = matAile(ins, 'guepe-aile2', function () { return peindreMembrane('memArriere', [235, 195, 125], 0.34, [90, 50, 20], false, 192, alea(14)); });
      ajouterAiles(ins, M, { role: 'avant', contour: 'memAvant', L: 1.55, pos: [0.1, 0.19, 0.12], faces: [{ face: 'double', mat: tA }], camber: 0.04, flou: { a0: -0.3, a1: 1.3, teinte: 0xf0dcb0 } });
      ajouterAiles(ins, M, { role: 'arriere', contour: 'memArriere', L: 1.0, pos: [0.1, 0.18, 0.04], faces: [{ face: 'double', mat: tB }], camber: 0.04 });
      pattesStandard(ins, M, sp, mPat, 0.024, { pli: [[0.6, 1, 0.3], [0.6, 1, 0], [0.5, 1, -0.3]] });
      M.antennes.push(new Antenne(ins, M.parts.tete, { cote: 1, base: [0.06, 0.1, 0.2], n: 8, l: 0.1, r: 0.013, yaw: 0.35, pitch: 0.7, cour: -0.12, souple: 1, mat: matOpaque(ins, 'guepe-ant', { color: 0xd9741a, roughness: 0.5 }) }));
      M.antennes.push(new Antenne(ins, M.parts.tete, { cote: -1, base: [0.06, 0.1, 0.2], n: 8, l: 0.1, r: 0.013, yaw: 0.35, pitch: 0.7, cour: -0.12, souple: 1, mat: matOpaque(ins, 'guepe-ant', { color: 0xd9741a, roughness: 0.5 }) }));
      M.ailesCfg = { balayage: [0.4, 0.7], azimut0: 1.36, elev: 0.3, elevFerme: -0.18 };
    }
  };

  /* ---------------------------------------------------------------- MOUCHE */
  ESPECES.mouche = {
    id: 'mouche', nom: 'Mouche', latin: 'Musca domestica', famille: 'Muscidés', type: 'membrane', L: 0.75, h: 0.3, controle: 'a-verifier',
    fiche: 'La mouche vole par à-coups, se pose, se frotte les pattes avant pour se nettoyer, puis repart d\'un coup. Ses grands yeux rouges sont faits de milliers de facettes.',
    vit: 12, accel: 9, virage: 11, bruit: 1.4, fBruit: 3.2, rebond: 0.02, tang: 0.3, fAile: 24, ampAile: 0.7, marche: 2.4, foulee: 0.24, levee: 0.1, repos: [1.4, 4], stationne: 0.2, saccade: true,
    hanches: [[0.12, -0.14, 0.2], [0.13, -0.16, 0.05], [0.11, -0.15, -0.12]],
    pattes: [[0.26, 0.34, 0.2], [0.28, 0.4, 0.22], [0.32, 0.5, 0.26]],
    sol: [[0.3, 0.38], [0.4, 0.04], [0.34, -0.4]], vol: [[0.1, -0.42, 0.24], [0.14, -0.46, 0.05], [0.14, -0.5, -0.24]],
    batir: function (ins, o, R, M) {
      var T = ins.T, sp = this, s = ins.seg;
      var tTh = ins.texToile('mouche-th', 128, 128, function (g, w, h) {
        g.fillStyle = '#8c8d8c'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#1c1c1d'; [0.36, 0.45, 0.55, 0.64].forEach(function (u) { g.fillRect(w * u - 5, 0, 10, h * 0.9); });
        g.fillStyle = 'rgba(120,120,110,0.5)'; g.fillRect(0, h * 0.88, w, h * 0.12);
        poils(g, w, h, 1500, ['#111', '#c8c8c0', '#555'], 3, 9, 0.6, alea(21), 0.0);
      });
      var tAb = ins.texToile('mouche-ab', 128, 128, function (g, w, h) {
        var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8a8878'); gr.addColorStop(0.5, '#76705e'); gr.addColorStop(1, '#4a463a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.fillStyle = 'rgba(25,22,18,0.55)'; for (var i = 0; i < 4; i++) { g.fillRect(0, h * (0.1 + i * 0.22), w, h * 0.05); g.fillRect(w * 0.46, h * (0.0 + i * 0.22), w * 0.08, h * 0.2); }
        poils(g, w, h, 1200, ['#161616', '#b8b0a0'], 3, 8, 0.6, alea(22), 0.0);
        g.fillStyle = 'rgba(210,200,150,0.18)'; g.fillRect(0, h * 0.25, w, h * 0.3);
      });
      var tTe = ins.texToile('mouche-te', 64, 64, function (g, w, h) { g.fillStyle = '#b9ab7a'; g.fillRect(0, 0, w, h); poils(g, w, h, 200, ['#3a3426', '#e6dcb4'], 2, 5, 0.6, alea(23), 0.0); });
      var mTh = matOpaque(ins, 'mouche-mth', { map: ins.texDe('mouche-th', tTh), roughness: 0.6 });
      var mAb = matOpaque(ins, 'mouche-mab', { map: ins.texDe('mouche-ab', tAb), roughness: 0.55 });
      var mTe = matOpaque(ins, 'mouche-mte', { map: ins.texDe('mouche-te', tTe), roughness: 0.6 });
      var mPat = matOpaque(ins, 'mouche-pat', { color: 0x1e1b17, roughness: 0.6 });
      M.parts.thorax = meshe(ins, M.corps, ins.geo('mo-th|' + s, function () { return revolution(T, 0.78, interp([[0, 0.14], [0.2, 0.28], [0.55, 0.31], [0.85, 0.26], [1, 0.16]]), s, -0.4, 0.95, 1); }), mTh);
      M.parts.tete = new T.Group(); M.parts.tete.position.set(0, -0.02, 0.4); M.corps.add(M.parts.tete);
      meshe(ins, M.parts.tete, ins.geo('mo-te|' + s, function () { return ellipsoide(T, 0.22, 0.24, 0.2, s); }), mTe, 0, 0, 0.12);
      meshe(ins, M.parts.tete, ins.geo('mo-trompe', function () { var g = new T.CylinderGeometry(0.045, 0.07, 0.2, 6); g.translate(0, -0.1, 0); return g; }), mPat, 0, -0.18, 0.2);
      oeil(ins, { corps: M.parts.tete }, 0.16, 0.06, 0.14, 0.15, '#a3201a', [0.8, 1.15, 0.95]);
      M.parts.abdomen = new T.Group(); M.parts.abdomen.position.set(0, -0.02, -0.34); M.parts.abdomen.rotation.x = -0.1; M.corps.add(M.parts.abdomen);
      meshe(ins, M.parts.abdomen, ins.geo('mo-ab|' + s, function () { return revolution(T, 0.78, interp([[0, 0.06], [0.12, 0.17], [0.4, 0.3], [0.7, 0.3], [0.92, 0.2], [1, 0.1]]), s, -0.78, 0.95, 1); }), mAb);
      var tA = matAile(ins, 'mouche-aile', function () { return peindreMembrane('memMouche', [220, 230, 235], 0.22, [60, 50, 40], false, 256, alea(24)); });
      ajouterAiles(ins, M, { role: 'avant', contour: 'memMouche', L: 1.0, pos: [0.14, 0.22, 0.08], faces: [{ face: 'double', mat: tA }], camber: 0.03, flou: { a0: -0.3, a1: 1.3, teinte: 0xe8eef4 } });
      /* balanciers : deux petites massues */
      var gb = ins.geo('mo-halt', function () { return ellipsoide(T, 0.03, 0.03, 0.03, 6); }), mHa = matOpaque(ins, 'mouche-halt', { color: 0xddd8c0, roughness: 0.6 });
      meshe(ins, M.corps, gb, mHa, 0.17, 0.12, -0.28); meshe(ins, M.corps, gb, mHa, -0.17, 0.12, -0.28);
      pattesStandard(ins, M, sp, mPat, 0.02, { pli: [[0.7, 1, 0.2], [0.7, 1, 0], [0.6, 1, -0.3]] });
      var ma = matOpaque(ins, 'mouche-ant', { color: 0x2a2620, roughness: 0.6 });
      M.antennes.push(new Antenne(ins, M.parts.tete, { cote: 1, base: [0.05, 0.1, 0.28], n: 3, l: 0.07, r: 0.016, yaw: 0.25, pitch: 0.2, cour: -0.3, souple: 0.6, massue: true, mat: ma }));
      M.antennes.push(new Antenne(ins, M.parts.tete, { cote: -1, base: [0.05, 0.1, 0.28], n: 3, l: 0.07, r: 0.016, yaw: 0.25, pitch: 0.2, cour: -0.3, souple: 0.6, massue: true, mat: ma }));
      M.ailesCfg = { balayage: [0.45, 0.8], azimut0: 1.4, elev: 0.3, elevFerme: -0.12 };
    }
  };

  /* ---------------------------------------------------------------- MOUSTIQUE (moustique tigre, Aedes albopictus) */
  ESPECES.moustique = {
    id: 'moustique', nom: 'Moustique tigre', latin: 'Aedes albopictus', famille: 'Culicidés', type: 'membrane', L: 0.55, h: 0.6, controle: 'recherche',
    fiche: 'Le moustique tigre est noir, rayé de blanc, avec une ligne blanche sur le dos et des anneaux blancs sur les pattes. Seule la femelle pique. À La Réunion il peut transmettre la dengue et le chikungunya : on vide les soucoupes d\'eau.',
    vit: 7, accel: 3.5, virage: 7, bruit: 1.1, fBruit: 2.4, rebond: 0.05, tang: 0.55, fAile: 26, ampAile: 0.55, marche: 1.2, foulee: 0.36, levee: 0.18, repos: [2, 6], stationne: 0.9,
    hanches: [[0.09, -0.12, 0.17], [0.1, -0.13, 0.05], [0.08, -0.12, -0.1]],
    pattes: [[0.5, 0.62, 0.5], [0.55, 0.72, 0.55], [0.62, 0.85, 0.6]],
    sol: [[0.5, 0.5], [0.72, 0.05], [0.56, -0.58]], vol: [[0.14, -0.6, 0.45], [0.2, -0.74, -0.05], [0.18, -0.55, -0.8]],
    batir: function (ins, o, R, M) {
      var T = ins.T, sp = this, s = ins.seg;
      var tAb = ins.texToile('mous-ab', 64, 256, function (g, w, h) {
        g.fillStyle = '#16120f'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#f2efe6'; for (var i = 0; i < 6; i++) { var y = h * (0.04 + i * 0.16); g.fillRect(0, h - y - h * 0.045, w, h * 0.045); }
        g.fillStyle = 'rgba(240,238,228,0.55)'; g.fillRect(w * 0.0, h * 0.0, w, h * 0.0);
        poils(g, w, h, 500, ['#0a0806', '#6e675a'], 2, 5, 0.5, alea(31), 0.0);
      });
      var tTh = ins.texToile('mous-th', 64, 128, function (g, w, h) {
        g.fillStyle = '#17130f'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f1e8'; g.fillRect(w * 0.47, 0, w * 0.06, h * 0.95);
        g.fillStyle = 'rgba(230,225,210,0.5)'; g.fillRect(w * 0.18, h * 0.5, w * 0.05, h * 0.4); g.fillRect(w * 0.77, h * 0.5, w * 0.05, h * 0.4);
        poils(g, w, h, 500, ['#080604', '#8a8272'], 2, 5, 0.5, alea(32), 0.0);
      });
      var tLeg = ins.texToile('mous-pat', 8, 64, function (g, w, h) { g.fillStyle = '#17130f'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2efe6'; g.fillRect(0, 0, w, 7); g.fillRect(0, 24, w, 6); g.fillRect(0, 44, w, 5); });
      var mAb = matOpaque(ins, 'mous-mab', { map: ins.texDe('mous-ab', tAb), roughness: 0.55 });
      var mTh = matOpaque(ins, 'mous-mth', { map: ins.texDe('mous-th', tTh), roughness: 0.6 });
      var mNoir = matOpaque(ins, 'mous-noir', { color: 0x14100d, roughness: 0.45 });
      var mPat = matOpaque(ins, 'mous-pat', { map: ins.texDe('mous-pat', tLeg), roughness: 0.55 });
      M.parts.thorax = meshe(ins, M.corps, ins.geo('mq-th|' + s, function () { return revolution(T, 0.52, interp([[0, 0.1], [0.2, 0.17], [0.55, 0.19], [0.85, 0.16], [1, 0.1]]), s, -0.26, 0.98, 1); }), mTh);
      M.parts.tete = new T.Group(); M.parts.tete.position.set(0, -0.01, 0.26); M.corps.add(M.parts.tete);
      meshe(ins, M.parts.tete, ins.geo('mq-te|' + s, function () { return ellipsoide(T, 0.1, 0.105, 0.09, s); }), mNoir, 0, 0, 0.07);
      oeil(ins, { corps: M.parts.tete }, 0.075, 0.02, 0.08, 0.065, '#1a1310', [0.85, 1.1, 0.9]);
      /* trompe (la longue pointe) et palpes */
      M.parts.trompe = meshe(ins, M.parts.tete, ins.geo('mq-trompe', function () { var g = new T.CylinderGeometry(0.007, 0.022, 0.62, 5); g.rotateX(PI / 2); g.translate(0, 0, 0.31); return g; }), mNoir, 0, -0.04, 0.12);
      M.parts.trompe.rotation.x = 0.28;
      var gp = ins.geo('mq-palpe', function () { var g = new T.CylinderGeometry(0.008, 0.018, 0.3, 5); g.rotateX(PI / 2); g.translate(0, 0, 0.15); return g; });
      meshe(ins, M.parts.tete, gp, mNoir, 0.025, -0.03, 0.12).rotation.x = 0.2; meshe(ins, M.parts.tete, gp, mNoir, -0.025, -0.03, 0.12).rotation.x = 0.2;
      M.parts.abdomen = new T.Group(); M.parts.abdomen.position.set(0, -0.01, -0.22); M.parts.abdomen.rotation.x = -0.12; M.corps.add(M.parts.abdomen);
      meshe(ins, M.parts.abdomen, ins.geo('mq-ab|' + s, function () { return revolution(T, 0.95, interp([[0, 0.03], [0.1, 0.08], [0.3, 0.125], [0.7, 0.13], [0.92, 0.1], [1, 0.07]]), s, -0.95, 0.95, 1); }), mAb);
      var tA = matAile(ins, 'mous-aile', function () { return peindreMembrane('memMoustique', [210, 215, 220], 0.2, [60, 55, 50], false, 256, alea(33)); });
      ajouterAiles(ins, M, { role: 'avant', contour: 'memMoustique', L: 0.95, pos: [0.09, 0.15, 0.06], faces: [{ face: 'double', mat: tA }], camber: 0.03, flou: { a0: -0.1, a1: 1.1, teinte: 0xe4e8ec } });
      pattesStandard(ins, M, sp, mPat, 0.012, { pli: [[0.9, 1, 0.1], [0.9, 1, 0], [0.8, 1, -0.2]], tarse: [0.3, 1, 0] });
      var ma = matOpaque(ins, 'mous-ant', { color: 0x2a231e, roughness: 0.7 });
      M.antennes.push(new Antenne(ins, M.parts.tete, { cote: 1, base: [0.04, 0.06, 0.1], n: 7, l: 0.06, r: 0.007, yaw: 0.35, pitch: 0.5, cour: -0.1, souple: 1.2, mat: ma }));
      M.antennes.push(new Antenne(ins, M.parts.tete, { cote: -1, base: [0.04, 0.06, 0.1], n: 7, l: 0.06, r: 0.007, yaw: 0.35, pitch: 0.5, cour: -0.1, souple: 1.2, mat: ma }));
      M.ailesCfg = { balayage: [0.35, 0.6], azimut0: 1.35, elev: 0.28, elevFerme: -0.08 };
    }
  };

  /* ---------------------------------------------------------------- SAUTERELLE */
  ESPECES.sauterelle = {
    id: 'sauterelle', nom: 'Sauterelle', latin: 'Acrididae (criquet) / Tettigoniidae', famille: 'Orthoptères', type: 'sauterelle', L: 3.4, h: 0.78, controle: 'a-verifier',
    fiche: 'La sauterelle marche doucement, puis bondit grâce à ses grandes pattes arrière. Elle replie ses ailes sous des élytres étroits et ses longues antennes sondent l\'air.',
    vit: 4.5, accel: 3, virage: 4, bruit: 0.35, fBruit: 1.0, rebond: 0.04, tang: 0.25, fAile: 15, ampAile: 0.8, marche: 0.9, foulee: 0.7, levee: 0.3, repos: [3, 8], stationne: 0, saute: true,
    hanches: [[0.15, -0.16, 0.72], [0.17, -0.18, 0.32], [0.16, -0.18, -0.14]],
    pattes: [[0.55, 0.65, 0.5], [0.6, 0.72, 0.55], [1.5, 1.65, 0.55]],
    sol: [[0.5, 0.95], [0.78, 0.3], [0.62, -0.7]], vol: [[0.3, -0.5, 0.95], [0.34, -0.55, 0.5], [0.22, -0.35, -2.1]],
    batir: function (ins, o, R, M) {
      var T = ins.T, sp = this, s = ins.seg, brune = o.variante === 'brune';
      var vert = brune ? ['#8a7650', '#c0a878'] : ['#69a52e', '#a9d063'], dos = brune ? '#4a3a22' : '#3d6e1a';
      var tCo = ins.texToile('sau-co|' + brune, 128, 256, function (g, w, h) {
        var gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, vert[1]); gr.addColorStop(0.18, vert[0]); gr.addColorStop(0.5, dos); gr.addColorStop(0.82, vert[0]); gr.addColorStop(1, vert[1]);
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.fillStyle = 'rgba(20,40,10,0.28)'; for (var i = 0; i < 20; i++) g.fillRect(0, h * i / 20, w, 2);
        grain(g, w, h, 500, ['rgba(255,255,255,1)', 'rgba(0,0,0,1)'], 0.6, 1.8, 0.12, alea(41));
      });
      var tPr = ins.texToile('sau-pr|' + brune, 128, 128, function (g, w, h) {
        var gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, vert[1]); gr.addColorStop(0.3, vert[0]); gr.addColorStop(0.5, dos); gr.addColorStop(0.7, vert[0]); gr.addColorStop(1, vert[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.fillStyle = 'rgba(20,40,10,0.3)'; g.fillRect(0, h * 0.55, w, 3); g.fillRect(0, h * 0.2, w, 2);
      });
      var tTe = ins.texToile('sau-te|' + brune, 64, 64, function (g, w, h) { var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, vert[0]); gr.addColorStop(1, vert[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h); grain(g, w, h, 80, ['rgba(0,0,0,1)'], 0.5, 1.2, 0.2, alea(42)); });
      var mCo = matOpaque(ins, 'sau-co|' + brune, { map: ins.texDe('sau-co|' + brune, tCo), roughness: 0.55 });
      var mPr = matOpaque(ins, 'sau-pr|' + brune, { map: ins.texDe('sau-pr|' + brune, tPr), roughness: 0.5 });
      var mTe = matOpaque(ins, 'sau-te|' + brune, { map: ins.texDe('sau-te|' + brune, tTe), roughness: 0.5 });
      var mPat = matOpaque(ins, 'sau-pat|' + brune, { color: brune ? 0x7a6644 : 0x6aa534, roughness: 0.55 });
      var mTib = matOpaque(ins, 'sau-tib|' + brune, { color: brune ? 0x9a8660 : 0xb9d46a, roughness: 0.55 });
      M.parts.thorax = meshe(ins, M.corps, ins.geo('sa-pr|' + s, function () { return ellipsoide(T, 0.32, 0.27, 0.46, s); }), mPr, 0, 0.04, 0.55);
      M.parts.abdomen = new T.Group(); M.parts.abdomen.position.set(0, 0.0, 0.18); M.corps.add(M.parts.abdomen);
      meshe(ins, M.parts.abdomen, ins.geo('sa-ab|' + s, function () { return revolution(T, 2.4, interp([[0, 0.05], [0.1, 0.17], [0.4, 0.25], [0.8, 0.285], [1, 0.25]]), s, -2.4, 0.9, 1); }), mCo);
      if (o.sexe !== 'm') meshe(ins, M.parts.abdomen, ins.geo('sa-ovi', function () { var g = new T.ConeGeometry(0.04, 0.55, 6); g.rotateX(-PI / 2); g.translate(0, 0, -0.27); return g; }), mCo, 0, 0.0, -2.4).rotation.x = 0.18;
      M.parts.tete = new T.Group(); M.parts.tete.position.set(0, -0.06, 0.98); M.corps.add(M.parts.tete);
      var te = meshe(ins, M.parts.tete, ins.geo('sa-te|' + s, function () { return ellipsoide(T, 0.25, 0.34, 0.27, s); }), mTe, 0, -0.04, 0.12); te.rotation.x = 0.3;
      meshe(ins, M.parts.tete, ins.geo('sa-mand', function () { return ellipsoide(T, 0.14, 0.07, 0.08, 8); }), mPat, 0, -0.34, 0.2);
      oeil(ins, { corps: M.parts.tete }, 0.2, 0.08, 0.14, 0.12, brune ? '#4b3a20' : '#6b8a2a', [0.8, 1.2, 0.9]);
      /* élytres étroits (dessus) et ailes en éventail (dessous, pliées au repos) */
      var tg = matAile(ins, 'sau-tegmen|' + brune, function () { return peindreMembrane('tegmen', brune ? [170, 150, 105] : [140, 190, 90], 0.82, brune ? [70, 50, 30] : [40, 85, 25], false, 256, alea(43)); }, { roughness: 0.5 });
      var ev = matAile(ins, 'sau-eventail|' + brune, function () { return peindreMembrane('eventail', [235, 225, 200], 0.45, [110, 80, 50], false, 256, alea(44)); });
      ajouterAiles(ins, M, { role: 'avant', contour: 'tegmen', L: 2.7, pos: [0.14, 0.24, 0.3], faces: [{ face: 'double', mat: tg }], camber: 0.12 });
      ajouterAiles(ins, M, { role: 'arriere', contour: 'eventail', L: 2.35, pos: [0.12, 0.2, 0.25], faces: [{ face: 'double', mat: ev }], camber: 0.06, flou: { a0: -0.4, a1: 1.5, teinte: 0xe8e2cc } });
      pattesStandard(ins, M, sp, mPat, 0.036, { pli: [[0.5, 1, 0.3], [0.5, 1, 0], [0.4, 1, -0.9]], fuseau: 1, rayonsPar: [null, null, [[0.12, 0.06], [0.04, 0.03], [0.03, 0.02]]], mats: [mPat, mPat, mTib] });
      var ma = matOpaque(ins, 'sau-ant', { color: brune ? 0x5a4a30 : 0x4a7a22, roughness: 0.6 });
      var a1 = new Antenne(ins, M.parts.tete, { cote: 1, base: [0.09, 0.18, 0.28], n: 14, l: 0.3, r: 0.014, yaw: 0.35, pitch: 0.55, cour: -0.045, souple: 1.4, mat: ma }), a2 = new Antenne(ins, M.parts.tete, { cote: -1, base: [0.09, 0.18, 0.28], n: 14, l: 0.3, r: 0.014, yaw: 0.35, pitch: 0.55, cour: -0.045, souple: 1.4, mat: ma });
      M.antennes.push(a1, a2);
      M.ailesCfg = { balayage: [0.4, 0.9], azimut0: 1.45, elev: 0.3, elevFerme: -0.38 };
    }
  };

  /* ---------------------------------------------------------------- COCCINELLE */
  ESPECES.coccinelle = {
    id: 'coccinelle', nom: 'Coccinelle', latin: 'Coccinella septempunctata / Cheilomenes sulphurea', famille: 'Coccinellidés', type: 'elytres', L: 0.75, h: 0.2, controle: 'a-verifier',
    fiche: 'La coccinelle à sept points (6 à 8 mm) a été repérée à La Réunion en 2020. À La Réunion vivent aussi d\'autres coccinelles, comme la jaune Cheilomenes sulphurea. Pour voler, elle soulève ses élytres rouges et déplie ses ailes fines.',
    vit: 4.5, accel: 3, virage: 5, bruit: 0.5, fBruit: 1.2, rebond: 0.03, tang: 0.2, fAile: 17, ampAile: 0.75, marche: 1.1, foulee: 0.18, levee: 0.07, repos: [4, 10], stationne: 0.3,
    hanches: [[0.15, -0.06, 0.25], [0.17, -0.06, 0.04], [0.14, -0.06, -0.18]],
    pattes: [[0.13, 0.16, 0.1], [0.14, 0.17, 0.1], [0.15, 0.19, 0.11]],
    sol: [[0.27, 0.32], [0.33, 0.04], [0.3, -0.25]], vol: [[0.14, -0.24, 0.3], [0.17, -0.26, 0.06], [0.18, -0.26, -0.22]],
    batir: function (ins, o, R, M) {
      var T = ins.T, sp = this, s = ins.seg, jaune = o.variante === 'sulphurea';
      var rouge = jaune ? '#e6a418' : '#d3231a', rouge2 = jaune ? '#c47d10' : '#a01410';
      var pc = function (cote) {
        return ins.texToile('cocc-el|' + jaune, 256, 256, function (g, w, h) {
          var gr = g.createRadialGradient(w * 0.35, h * 0.4, 8, w * 0.5, h * 0.5, w * 0.8); gr.addColorStop(0, jaune ? '#f4c24a' : '#f04a38'); gr.addColorStop(0.5, rouge); gr.addColorStop(1, rouge2); g.fillStyle = gr; g.fillRect(0, 0, w, h);
          var sp7 = jaune ? [[0.16, 0.8, 0.14, 0.09], [0.55, 0.45, 0.2, 0.13]] : [[0.62, 0.72, 0.14, 0.12], [0.3, 0.5, 0.13, 0.11], [0.64, 0.3, 0.12, 0.11]];
          g.fillStyle = '#0d0b0b';
          sp7.forEach(function (p) { g.beginPath(); g.ellipse(p[0] * w, (1 - p[1]) * h, p[2] * w, p[3] * h, 0, 0, TAU); g.fill(); });
          if (!jaune) { g.beginPath(); g.ellipse(0.0, (1 - 0.9) * h, 0.12 * w, 0.08 * h, 0, 0, TAU); g.fill(); }
          if (jaune) { g.fillRect(w * 0.0, 0, w * 0.06, h); g.fillRect(w * 0.9, 0, w * 0.1, h); g.fillRect(0, h * 0.94, w, h * 0.06); }
          poils(g, w, h, 80, ['rgba(255,255,255,0.4)'], 2, 4, 0.1, alea(51), 0);
        });
      };
      var cvEl = pc(1);
      var mEl = ins.mat('cocc-el|' + jaune, function () { return new T.MeshPhysicalMaterial({ map: ins.texDe('cocc-el|' + jaune, cvEl), roughness: 0.22, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08 }); });
      var mNoir = matOpaque(ins, 'cocc-noir', { color: 0x0e0c0c, roughness: 0.35 });
      var mBlanc = matOpaque(ins, 'cocc-blanc', { color: 0xf3efe2, roughness: 0.5 });
      var tPr = ins.texToile('cocc-pr', 128, 128, function (g, w, h) { g.fillStyle = '#0e0c0c'; g.fillRect(0, 0, w, h); g.fillStyle = '#f3efe2'; g.beginPath(); g.ellipse(w * 0.14, h * 0.2, w * 0.1, h * 0.14, 0.3, 0, TAU); g.fill(); g.beginPath(); g.ellipse(w * 0.86, h * 0.2, w * 0.1, h * 0.14, -0.3, 0, TAU); g.fill(); });
      var mPr = ins.mat('cocc-pr', function () { return new T.MeshPhysicalMaterial({ map: ins.texDe('cocc-pr', tPr), roughness: 0.3, clearcoat: 0.6 }); });
      /* dessous noir et pronotum */
      meshe(ins, M.corps, ins.geo('co-dessous|' + s, function () { return ellipsoide(T, 0.27, 0.1, 0.34, s); }), mNoir, 0, -0.02, 0.0);
      M.parts.thorax = meshe(ins, M.corps, ins.geo('co-pr|' + s, function () { var g = ellipsoide(T, 0.26, 0.15, 0.13, s); return g; }), mPr, 0, 0.07, 0.3);
      M.parts.tete = new T.Group(); M.parts.tete.position.set(0, 0.03, 0.42); M.corps.add(M.parts.tete);
      meshe(ins, M.parts.tete, ins.geo('co-te|' + s, function () { return ellipsoide(T, 0.14, 0.1, 0.1, s); }), mNoir, 0, 0, 0.05);
      meshe(ins, M.parts.tete, ins.geo('co-joue', function () { return ellipsoide(T, 0.04, 0.035, 0.035, 6); }), mBlanc, 0.1, -0.02, 0.1); meshe(ins, M.parts.tete, ins.geo('co-joue', function () { return ellipsoide(T, 0.04, 0.035, 0.035, 6); }), mBlanc, -0.1, -0.02, 0.1);
      /* élytres : deux demi-coques qui se soulèvent pour voler */
      [1, -1].forEach(function (cote) {
        var hanche = new T.Group(); hanche.position.set(0.01 * cote, 0.16, 0.2); M.corps.add(hanche);
        var pivot = new T.Group(); hanche.add(pivot);
        var geo = ins.geo('co-elytre|' + cote + '|' + s, function () {
          var g = new T.SphereGeometry(1, s + 6, s, cote > 0 ? PI / 2 : -PI / 2, PI, 0, PI * 0.55);
          g.scale(0.31, 0.3, 0.4); g.translate(0, -0.16, -0.2);
          var p = g.attributes.position, uv = g.attributes.uv;
          for (var i = 0; i < p.count; i++) { uv.setXY(i, borne(Math.abs(p.getX(i)) / 0.31, 0, 1), borne((p.getZ(i) + 0.2 + 0.4) / 0.8, 0, 1)); }
          return g;
        });
        var m = new T.Mesh(geo, mEl); m.castShadow = ins.ombres; pivot.add(m);
        M.ailes.push({ hanche: hanche, pivot: pivot, cote: cote, role: 'elytre', L: 0.4, meshes: [m], echelle: 1 });
      });
      var tB = matAile(ins, 'cocc-aile', function () { return peindreMembrane('memArriere', [225, 215, 200], 0.4, [80, 60, 40], false, 192, alea(52)); });
      ajouterAiles(ins, M, { role: 'arriere', contour: 'memArriere', L: 0.8, pos: [0.1, 0.16, 0.1], faces: [{ face: 'double', mat: tB }], camber: 0.05, flou: { a0: -0.2, a1: 1.3, teinte: 0xeeeeee } });
      pattesStandard(ins, M, sp, mNoir, 0.02, { pli: [[0.9, 1, 0], [0.9, 1, 0], [0.8, 1, -0.2]], tarse: [0.5, 1, 0] });
      M.antennes.push(new Antenne(ins, M.parts.tete, { cote: 1, base: [0.05, 0.02, 0.12], n: 4, l: 0.05, r: 0.01, yaw: 0.4, pitch: 0.2, cour: -0.1, souple: 1, massue: true, mat: mNoir }));
      M.antennes.push(new Antenne(ins, M.parts.tete, { cote: -1, base: [0.05, 0.02, 0.12], n: 4, l: 0.05, r: 0.01, yaw: 0.4, pitch: 0.2, cour: -0.1, souple: 1, massue: true, mat: mNoir }));
      M.ailesCfg = { balayage: [0.5, 0.8], azimut0: 1.5, elev: 0.25, elevFerme: -0.1 };
    }
  };

  /* ---------------------------------------------------------------- PAPILLON */
  ESPECES.papillon = {
    id: 'papillon', nom: 'Papillon', latin: 'Papilio phorbanta (papillon La Pâture) et autres', famille: 'Lépidoptères', type: 'papillon', L: 2.4, h: 0.4, controle: 'a-verifier',
    fiche: 'Le papillon La Pâture (Papilio phorbanta) est un papillon protégé, propre à La Réunion : le mâle est noir à grandes taches bleues, la femelle brune à taches blanches sur le bord. Variantes : monarque africain, citron, azuré, morpho bleu, vulcain, paon du jour, machaon, belle-dame.',
    variantes: ['phorbanta', 'monarque', 'citron', 'azur', 'morpho', 'vulcain', 'paon', 'machaon', 'belle'],
    vit: 3.2, accel: 2.2, virage: 3.2, bruit: 0.9, fBruit: 0.9, rebond: 0.22, tang: 0.2, fAile: 7.5, ampAile: 0.95, marche: 0.5, foulee: 0.2, levee: 0.12, repos: [4, 9], stationne: 0.9,
    hanches: [[0.1, -0.1, 0.2], [0.11, -0.11, 0.05], [0.1, -0.1, -0.1]],
    pattes: [[0.22, 0.28, 0.2], [0.26, 0.32, 0.22], [0.3, 0.36, 0.24]],
    sol: [[0.32, 0.3], [0.44, 0.02], [0.36, -0.4]], vol: [[0.1, -0.4, 0.3], [0.12, -0.46, 0.0], [0.12, -0.5, -0.4]],
    batir: function (ins, o, R, M) {
      var T = ins.T, sp = this, s = ins.seg, v = o.variante || 'phorbanta', sexe = o.sexe || 'm';
      var q = ins.q, px = [224, 384, 512][q], cle = 'pap|' + v + '|' + sexe;
      var cols = { phorbanta: sexe === 'f' ? ['#4a2f18', '#2a1a0c'] : ['#14111c', '#0a0810'], monarque: ['#2a1c10', '#1a1008'], citron: ['#b8b060', '#8a8238'], azur: ['#56688c', '#2d3a58'], morpho: ['#3a2a1a', '#22160c'], vulcain: ['#1c1410', '#0e0a08'], paon: ['#4a2a18', '#2a170c'], machaon: ['#2a2410', '#15110a'], belle: ['#6a4a2a', '#3c2812'] }[v];
      /* réglages de matière par espèce : rugosité, velours (sheen), relief, lumière qui traverse l'aile, bleu structurel [A de face, B de biais, C rasant, force, courbe] */
      var PAR = {
        phorbanta: sexe === 'f' ? { rug: 0.85, sheen: 0.4, sheenCol: '#d8c79a', bosse: 1.3, trans: 0.3 } : { rug: 0.8, sheen: 0.7, sheenCol: '#3a5fb0', bosse: 1.4, trans: 0.25, irid: ['#1f6bff', '#7b3cff', '#2fd6ff', 0.85, 1.2] },
        monarque: { rug: 0.8, sheen: 0.35, sheenCol: '#ffd9a0', bosse: 1.2, trans: 0.65 },
        citron: { rug: 0.75, sheen: 0.3, sheenCol: '#fffbc0', bosse: 1.0, trans: 0.55 },
        azur: { rug: 0.7, sheen: 0.5, sheenCol: '#cfe0ff', bosse: 1.0, trans: 0.45, irid: ['#4f86ff', '#a58dff', '#7fe8ff', 0.6, 1.1] },
        morpho: { rug: 0.55, sheen: 0.4, sheenCol: '#8fe0ff', bosse: 1.2, trans: 0.3, irid: ['#1a5cff', '#6a35ff', '#38e0ff', 0.95, 1.3] },
        vulcain: { rug: 0.85, sheen: 0.5, sheenCol: '#c0a080', bosse: 1.3, trans: 0.2 },
        paon: { rug: 0.85, sheen: 0.45, sheenCol: '#e8a060', bosse: 1.3, trans: 0.22 },
        machaon: { rug: 0.75, sheen: 0.3, sheenCol: '#fff3a0', bosse: 1.0, trans: 0.5 },
        belle: { rug: 0.8, sheen: 0.4, sheenCol: '#ffc890', bosse: 1.2, trans: 0.4 }
      }[v] || { rug: 0.8, sheen: 0.3, bosse: 1.2, trans: 0.4 };
      /* peinture, écailles, relief et masques d'une aile : faits une fois par variante, puis partagés */
      var paquet = function (role, face) {
        var k = cle + '|' + role + '|' + face;
        ins.cB = ins.cB || {};
        if (!ins.cB[k]) {
          var cmds = role === 'avant' ? CONTOURS.papAvant : (v === 'machaon' ? CONTOURS.papArriereQueue : CONTOURS.papArriere);
          var cv = peindrePap(v, sexe, role, face, px, alea(60 + role.length + (face === 'haut' ? 1 : 2)));
          var cs = couchesPap(cv, cmds, bornesCmds(cmds), px, alea(80 + role.length + (face === 'haut' ? 1 : 2)), ins.q, face === 'haut' && !!PAR.irid, role);
          ins.cB[k] = { map: ins.texDe(k + '|c', cs.couleur), alpha: ins.texLin(k + '|a', cs.alpha), bosse: cs.bosse ? ins.texLin(k + '|b', cs.bosse) : null, masque: cs.masque ? ins.texLin(k + '|m', cs.masque) : null };
        }
        return ins.cB[k];
      };
      var mkWing = function (role, face) { return function (Lw) { return matAilePap(ins, paquet(role, face), PAR, Lw, face); }; };
      var tTh = ins.texToile(cle + '|th', 64, 64, function (g, w, h) { g.fillStyle = cols[0]; g.fillRect(0, 0, w, h); poils(g, w, h, 600, [cols[1], '#e8e4d8', cols[0]], 2, 6, 0.55, alea(61), 0); if (v === 'monarque') { g.fillStyle = '#f4f0e2'; for (var i = 0; i < 9; i++) { g.beginPath(); g.arc(R.u() * w, R.u() * h, 1.6, 0, TAU); g.fill(); } } });
      var tAb = ins.texToile(cle + '|ab', 64, 128, function (g, w, h) { g.fillStyle = cols[1]; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.1)'; for (var i = 0; i < 11; i++) g.fillRect(0, h * i / 11, w, 1.5); poils(g, w, h, 300, [cols[0], '#d8d2c0'], 2, 4, 0.4, alea(62), 0); });
      var mTh = matOpaque(ins, cle + '|mth', { map: ins.texDe(cle + '|th', tTh), roughness: 0.9 });
      var mAb = matOpaque(ins, cle + '|mab', { map: ins.texDe(cle + '|ab', tAb), roughness: 0.8 });
      var mNoir = matOpaque(ins, 'pap-noir', { color: 0x1b1612, roughness: 0.6 });
      M.parts.thorax = meshe(ins, M.corps, ins.geo('pa-th|' + s, function () { return revolution(T, 0.62, interp([[0, 0.1], [0.2, 0.18], [0.5, 0.21], [0.85, 0.18], [1, 0.1]]), s, -0.3, 0.95, 1); }), mTh);
      M.parts.tete = new T.Group(); M.parts.tete.position.set(0, -0.01, 0.31); M.corps.add(M.parts.tete);
      meshe(ins, M.parts.tete, ins.geo('pa-te|' + s, function () { return ellipsoide(T, 0.13, 0.13, 0.12, s); }), mTh, 0, 0, 0.07);
      oeil(ins, { corps: M.parts.tete }, 0.095, 0.02, 0.1, 0.082, '#1b1511', [0.9, 1.1, 0.95]);
      M.parts.trompe = meshe(ins, M.parts.tete, ins.geo('pa-trompe', function () {
        var pts = [], i; for (i = 0; i < 24; i++) { var a = i / 23 * PI * 5, r = 0.07 * (1 - i / 30); pts.push(new T.Vector3(0, -0.04 - Math.sin(a) * r * 0.6, 0.16 + Math.cos(a) * r)); }
        return new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, 0.011, 5, false);
      }), mNoir);
      M.parts.trompeLongue = meshe(ins, M.parts.tete, ins.geo('pa-trompeL', function () { var g = new T.CylinderGeometry(0.008, 0.013, 0.7, 5); g.rotateX(PI / 2); g.translate(0, 0, 0.35); return g; }), mNoir, 0, -0.05, 0.14);
      M.parts.trompeLongue.rotation.x = 0.7; M.parts.trompeLongue.visible = false;
      M.parts.abdomen = new T.Group(); M.parts.abdomen.position.set(0, -0.01, -0.28); M.corps.add(M.parts.abdomen);
      meshe(ins, M.parts.abdomen, ins.geo('pa-ab|' + s, function () { return revolution(T, 1.75, interp([[0, 0.02], [0.08, 0.07], [0.3, 0.115], [0.6, 0.12], [0.9, 0.09], [1, 0.07]]), s, -1.75, 0.95, 1); }), mAb);
      var mdA = [mkWing('avant', 'haut'), mkWing('avant', 'bas')], mdB = [mkWing('arriere', 'haut'), mkWing('arriere', 'bas')];
      var LA = ({ phorbanta: 3.3, azur: 1.7, morpho: 3.8, machaon: 3.3, paon: 2.6, vulcain: 2.8, belle: 2.5 }[v] || 2.8), LB = LA * (v === 'azur' ? 0.9 : 0.82);
      ajouterAiles(ins, M, { role: 'avant', contour: 'papAvant', L: LA, pos: [0.1, 0.15, 0.13], camber: 0.07, grille: true, relief: 0.006, faces: [{ face: 'haut', mkMat: mdA[0] }, { face: 'bas', mkMat: mdA[1] }] });
      ajouterAiles(ins, M, { role: 'arriere', contour: v === 'machaon' ? 'papArriereQueue' : 'papArriere', L: LB, pos: [0.1, 0.14, 0.0], camber: 0.07, grille: true, relief: 0.006, faces: [{ face: 'haut', mkMat: mdB[0] }, { face: 'bas', mkMat: mdB[1] }] });
      pattesStandard(ins, M, sp, mNoir, 0.012, { pli: [[0.6, 1, 0.3], [0.6, 1, 0], [0.5, 1, -0.3]], tarse: [0.4, 1, 0.1] });
      var ma = matOpaque(ins, 'pap-ant', { color: 0x1b1612, roughness: 0.6 });
      M.antennes.push(new Antenne(ins, M.parts.tete, { cote: 1, base: [0.045, 0.1, 0.14], n: 8, l: 0.17, r: 0.008, yaw: 0.28, pitch: 0.9, cour: -0.11, souple: 0.7, massue: true, mat: ma }));
      M.antennes.push(new Antenne(ins, M.parts.tete, { cote: -1, base: [0.045, 0.1, 0.14], n: 8, l: 0.17, r: 0.008, yaw: 0.28, pitch: 0.9, cour: -0.11, souple: 0.7, massue: true, mat: ma }));
      M.ailesCfg = {};
    }
  };

  /* ================================================================== COMPORTEMENT */
  var VOL_T = { papillon: [8, 16], abeille: [8, 16], guepe: [6, 12], mouche: [2, 5], moustique: [6, 12], coccinelle: [1.5, 3], sauterelle: [2, 4] };
  var BOUCHE = { abeille: [-0.06, 0.5], guepe: [-0.1, 0.6], mouche: [-0.1, 0.58], moustique: [-0.04, 0.42], sauterelle: [-0.32, 1.3], coccinelle: [0.0, 0.46], papillon: [-0.04, 0.45] };

  function Insecte(ins, esp, o) {
    var T = ins.T; this.ins = ins; this.esp = esp; this.o = o || {}; o = this.o;
    this.id = ++Insecte.n;
    this.R = alea((o.graine == null ? 1 : o.graine) * 131 + this.id * 977);
    var R = this.R;
    this.M = nouveauModele(ins, esp); esp.batir(ins, o, R, this.M);
    this.objet = this.M.racine;
    this.u = ins.echelle * (o.taille || 1); this.M.racine.scale.setScalar(this.u);
    this.BL = esp.L * this.u; this.hc = esp.h * this.u;
    var pos = o.position || [0, 1.5, 0];
    this.p = new T.Vector3(pos[0], pos[1], pos[2]); this.v = new T.Vector3(); this.q = new T.Quaternion(); this.qS = new T.Quaternion(); this.qF = new T.Quaternion(); this.qT = new T.Quaternion(); this.eul = new T.Euler();
    this.A = new T.Vector3(); this.B = new T.Vector3(); this.C = new T.Vector3(); this.F = new T.Vector3(); this.G = new T.Vector3();
    this.cible = new T.Vector3(); this.surf = new T.Vector3(); this.norm = new T.Vector3(0, 1, 0); this.cibleM = new T.Vector3(); this.cibleSaut = new T.Vector3(); this.depart = new T.Vector3();
    this.cap = o.cap != null ? o.cap : R.a(0, TAU); this.tang = 0; this.roul = 0; this.vitCap = 0;
    this.t = R.a(0, 50); this.tEtat = 0; this.duree = 0; this.phase = R.a(0, TAU); this.amp = 0; this.ouv = 0; this.aerien = 1; this.marcheW = 0; this.phaseM = 0;
    this.sd = [R.a(0, 90), R.a(0, 90), R.a(0, 90)]; this.vitMul = 1; this.tFuite = 0; this.impact = 0; this.crouch = 0; this.planer = false; this.tPlaner = R.a(0.5, 1.5); this.attente = 0;
    this.toil = { type: null, t: 0, dur: 0, w: 0, prochain: R.a(1, 3) };
    this.sup = 'sol'; this.mode = 'errance'; this.hasCible = false; this.poserA = false; this.cibleFleur = null; this.tStat = 0;
    this.auto = o.autonome !== false;
    var c = o.zone && o.zone.centre ? o.zone.centre : [pos[0], pos[1], pos[2]];
    this.zone = o.zone || { centre: c, rayon: 4 }; if (!this.zone.centre) this.zone.centre = c;
    this.flowers = (o.fleurs || []).map(function (f) { return new T.Vector3(f[0], f[1], f[2]); });
    this.volMax = R.a(VOL_T[esp.id][0], VOL_T[esp.id][1]);
    this.bouche = BOUCHE[esp.id];
    var M = this.M; if (M.parts.abdomen) M.parts.abdomen.userData.rx0 = M.parts.abdomen.rotation.x;
    ins.scene.add(M.racine);
    if (o.pose || esp.saute || esp.id === 'coccinelle' && o.pose !== false && o.vol !== true) {
      this.poserSur(o.surface || [pos[0], ins.sol(pos[0], pos[2]), pos[2]], o.sol !== false);
    } else { this.etat = 'vol'; this.aerien = 1; this.amp = 1; this.ouv = 1; }
    this.majOrientation(); this.appliquer();
    this.majPattes(0); this.majAiles(0);
  }
  Insecte.n = 0;
  var P = Insecte.prototype;

  P.poserSur = function (pt, estSol) {
    this.surf.set(pt[0], pt[1], pt[2]); this.sup = estSol === false ? 'point' : 'sol';
    this.norm.set(0, 1, 0); this.p.set(pt[0], pt[1] + this.hc, pt[2]); this.v.set(0, 0, 0);
    this.etat = 'pose'; this.tEtat = 0; this.duree = this.R.a(this.esp.repos[0], this.esp.repos[1]); this.aerien = 0; this.amp = 0; this.ouv = 0; this.marcheW = 0;
  };
  P.position = function () { return [this.p.x, this.p.y, this.p.z]; };
  P.etatCourant = function () { return this.etat; };
  P.autonome = function (b) { this.auto = b !== false; return this; };
  P.fleurs = function (l) { var T = this.ins.T; this.flowers = (l || []).map(function (f) { return new T.Vector3(f[0], f[1], f[2]); }); return this; };
  P.regler = function (o) { if (o.vitesse != null) this.vitMul = o.vitesse; if (o.autonome != null) this.auto = !!o.autonome; return this; };
  P.errer = function (zone) { if (zone) { this.zone = zone; if (!zone.centre) zone.centre = this.position(); } this.mode = 'errance'; this.hasCible = false; this.poserA = false; if (this.etat === 'pose' || this.etat === 'marche') this.envoler(); return this; };
  P.aller = function (pt, o) {
    o = o || {}; this.cible.set(pt[0], pt[1], pt[2]); this.mode = 'cible'; this.hasCible = true; this.poserA = !!o.poser; this.cibleFleur = null; this.surfCible = o.poser ? pt.slice() : null; this.auto = o.autonome != null ? o.autonome : this.auto;
    if (o.vitesse) this.vitMul = o.vitesse;
    if (this.etat === 'pose' || this.etat === 'marche') this.envoler();
    return this;
  };
  P.poser = function (pt) { pt = pt || [this.p.x, this.ins.sol(this.p.x, this.p.z), this.p.z]; return this.aller([pt[0], pt[1] + this.hc * 1.0, pt[2]], { poser: true }); };
  P.envoler = function () {
    if (this.etat === 'vol' || this.etat === 'decollage') return this;
    this.etat = 'decollage'; this.tEtat = 0; this.hasCible = this.hasCible && this.mode === 'cible'; return this;
  };
  P.marcher = function (pt) { if (this.etat === 'vol') return this.poser(pt); this.cibleM.set(pt[0], pt[1] == null ? this.surf.y : pt[1], pt[2]); this.etat = 'marche'; this.tEtat = 0; return this; };
  P.sauter = function (pt) {
    if (this.etat === 'vol') return this.aller(pt, { poser: true });
    if (this.etat === 'saut') return this;
    this.cibleSaut.set(pt[0], pt[1] == null ? this.ins.sol(pt[0], pt[2]) : pt[1], pt[2]); this.etat = 'saut'; this.phaseSaut = 0; this.tEtat = 0; return this;
  };
  P.fuir = function (depuis) {
    var d = this.A.set(this.p.x - depuis[0], 0, this.p.z - depuis[2]); if (d.lengthSq() < 1e-8) d.set(Math.sin(this.cap), 0, Math.cos(this.cap)); d.normalize();
    var BL = this.BL, R = this.R, dist = R.a(8, 14) * BL;
    this.tFuite = 1.3; this.vitMul = 1.9;
    if (this.esp.saute && this.etat !== 'vol') return this.sauter([this.p.x + d.x * dist * 0.6, null, this.p.z + d.z * dist * 0.6]);
    this.cible.set(this.p.x + d.x * dist, this.p.y + R.a(0.5, 3) * BL, this.p.z + d.z * dist); this.mode = 'cible'; this.hasCible = true; this.poserA = false; this.cibleFleur = null;
    if (this.etat === 'pose' || this.etat === 'marche') { this.envoler(); this.cap = Math.atan2(d.x, d.z); }
    return this;
  };
  P.liberer = function () { this.ins.retirer(this); };

  P.pointZone = function (out) {
    var z = this.zone, R = this.R, c = z.centre, x, y, zz;
    if (z.taille) { x = c[0] + R.a(-0.5, 0.5) * z.taille[0]; y = c[1] + R.a(-0.5, 0.5) * z.taille[1]; zz = c[2] + R.a(-0.5, 0.5) * z.taille[2]; }
    else { var r = z.rayon || 4, a = R.a(0, TAU), d = r * Math.sqrt(R.u()); x = c[0] + Math.cos(a) * d; zz = c[2] + Math.sin(a) * d; y = c[1] + R.a(-0.3, 0.3) * r; }
    y = Math.max(y, this.ins.sol(x, zz) + this.BL * 1.2);
    return out.set(x, y, zz);
  };
  P.nouvelleCible = function () {
    var R = this.R;
    if (!this.auto) { this.mode = 'stationner'; this.tStat = 1e9; this.cible.copy(this.p); this.cibleFleur = null; return; }
    if (this.flowers.length && R.u() < 0.75) {
      var f = this.flowers[(R.u() * this.flowers.length) | 0]; this.cibleFleur = f; this.cible.copy(f); this.cible.y += this.BL * 0.9;
    } else { this.cibleFleur = null; this.pointZone(this.cible); }
    this.hasCible = true; this.mode = 'errance';
  };
  P.stationner = function (d) { this.mode = 'stationner'; this.tStat = d; };
  P.atterrir = function (pt, estSol) {
    this.surf.set(pt[0], pt[1], pt[2]); this.sup = estSol ? 'sol' : 'point'; this.norm.set(0, 1, 0); this.etat = 'atterrissage'; this.tEtat = 0; this.mode = 'errance'; this.hasCible = false; this.poserA = false; this.cibleFleur = null;
  };
  P.atterrirAuHasard = function () {
    var R = this.R, f;
    if (this.flowers.length && R.u() < 0.8) { f = this.flowers[(R.u() * this.flowers.length) | 0]; this.atterrir([f.x, f.y, f.z], false); }
    else { var q = this.pointZone(this.B); this.atterrir([q.x, this.ins.sol(q.x, q.z), q.z], true); }
  };

  /* ---------------------------------------------------------------- mise à jour */
  P.maj = function (dt) {
    dt = Math.min(dt, 0.05); this.t += dt; this.tEtat += dt;
    if (this.tFuite > 0) { this.tFuite -= dt; if (this.tFuite <= 0) this.vitMul = 1; }
    this.impact = Math.max(0, this.impact - dt * 4);
    switch (this.etat) {
      case 'vol': this.majVol(dt); break;
      case 'atterrissage': this.majAtterrissage(dt); break;
      case 'decollage': this.majDecollage(dt); break;
      case 'marche': this.majMarche(dt); break;
      case 'saut': this.majSaut(dt); break;
      default: this.majPose(dt);
    }
    this.majAiles(dt); this.majPattes(dt); this.majCorps(dt); this.majOrientation(); this.appliquer();
  };
  P.appliquer = function () { this.M.racine.position.copy(this.p); this.M.racine.quaternion.copy(this.q); };

  P.tourner = function (capCible, dt, vit) {
    var dp = angleDiff(this.cap, capCible), pas = dp * Math.min(1, vit * dt); this.cap += pas; this.vitCap = dt > 0 ? pas / dt : 0;
  };
  P.majVol = function (dt) {
    var sp = this.esp, BL = this.BL, p = this.p, v = this.v, t = this.t, ins = this.ins, des = this.A, d = this.B, i;
    var vit = sp.vit * BL * this.vitMul, dist = 0, face = null;
    if (this.mode === 'stationner') {
      d.subVectors(this.cible, p); dist = d.length();
      des.copy(d).multiplyScalar(2.5); var ml = des.length(), mx = vit * 0.5; if (ml > mx) des.multiplyScalar(mx / ml);
      /* petit balancement de vol stationnaire */
      des.x += Math.sin(t * 2.3 + this.sd[0]) * BL * 0.35; des.z += Math.cos(t * 1.9 + this.sd[1]) * BL * 0.35; des.y += Math.sin(t * 3.1 + this.sd[2]) * BL * 0.25;
      this.tStat -= dt;
      if (this.cibleFleur) face = Math.atan2(this.cibleFleur.x - p.x, this.cibleFleur.z - p.z);
      if (this.tStat <= 0) {
        this.mode = 'errance'; this.hasCible = false;
        if (this.cibleFleur && this.R.u() < 0.55 && sp.id !== 'moustique') { var f = this.cibleFleur; this.atterrir([f.x, f.y, f.z], false); return; }
      }
    } else {
      if (!this.hasCible) this.nouvelleCible();
      if (this.mode === 'stationner') { des.set(0, 0, 0); }
      else {
        d.subVectors(this.cible, p); dist = d.length();
        var arr = BL * (this.mode === 'cible' ? 0.5 : 0.9);
        if (dist < arr) { this.arrivee(); }
        var k = Math.min(1, dist / (BL * 3));
        des.copy(d).multiplyScalar(dist > 1e-6 ? vit * (0.3 + 0.7 * lisse(k)) / dist : 0);
      }
    }
    /* agitation naturelle : chaque espèce a sa façon de zigzaguer */
    var na = sp.bruit * sp.vit * BL * 0.45, f = sp.fBruit;
    var sacc = sp.saccade ? (0.25 + 1.5 * Math.pow(Math.abs(bruit(t * 5.5 + this.sd[2], 3)), 1.5)) : 1;
    des.multiplyScalar(sacc);
    des.x += bruit(t * f, this.sd[0]) * na; des.y += bruit(t * f * 1.3 + 7, this.sd[1]) * na * 0.55; des.z += bruit(t * f * 0.8 + 13, this.sd[2]) * na;
    /* vent */
    var vt = ins.ventV; if (vt > 0.01) { var wa = ins.ventDir + bruit(t * 0.2, 1) * 0.6, rafale = 0.7 + 0.5 * Math.sin(t * 0.8 + 2) * Math.sin(t * 0.37); des.x += Math.cos(wa) * vt * BL * 2.2 * rafale; des.z += Math.sin(wa) * vt * BL * 2.2 * rafale; }
    /* planeur du papillon */
    if (sp.id === 'papillon') {
      this.tPlaner -= dt;
      if (this.tPlaner <= 0) { this.planer = !this.planer && this.R.u() < 0.55; this.tPlaner = this.planer ? this.R.a(0.35, 0.9) : this.R.a(1.2, 3.2); }
      if (this.planer) des.y -= BL * 0.5;
    }
    /* limite de zone : on est ramené doucement vers le centre */
    var z = this.zone, c = z.centre, off = Math.hypot(p.x - c[0], p.z - c[2]), lim = (z.rayon || Math.max(z.taille ? z.taille[0] : 4, z.taille ? z.taille[2] : 4) * 0.5) * 1.15;
    if (this.auto && off > lim && this.mode === 'errance') { des.x += (c[0] - p.x) / off * vit * 0.6; des.z += (c[2] - p.z) / off * vit * 0.6; }
    v.lerp(des, 1 - Math.exp(-sp.accel * dt));
    p.addScaledVector(v, dt);
    var ymin = ins.sol(p.x, p.z) + BL * 0.55; if (p.y < ymin) { p.y = ymin; if (v.y < 0) v.y = 0; }
    /* cap, tangage, roulis */
    var hv = Math.hypot(v.x, v.z), capC = face != null ? face : (hv > BL * 0.25 ? Math.atan2(v.x, v.z) : this.cap);
    this.tourner(capC, dt, sp.virage);
    var vf = Math.min(1.3, hv / (vit || 1)), tt = sp.tang * (1 - lisse(vf)) - 0.1 * vf + borne(v.y / (BL * 8), -0.3, 0.3);
    this.tang += (tt - this.tang) * Math.min(1, dt * 5);
    var rt = borne(-this.vitCap * 0.3, -0.7, 0.7) + (sp.id === 'papillon' ? Math.sin(t * 2.2 + this.sd[0]) * 0.12 : Math.sin(t * 3 + this.sd[0]) * 0.03);
    this.roul += (rt - this.roul) * Math.min(1, dt * 6);
    this.aerien += (1 - this.aerien) * Math.min(1, dt * 8);
    this.ampT = this.planer ? 0.18 : 1; this.ouvT = 1;
    if (this.mode !== 'stationner' && this.auto && this.tEtat > this.volMax && !this.poserA && this.mode === 'errance' && !sp.volPerm) { this.atterrirAuHasard(); }
  };
  P.arrivee = function () {
    var sp = this.esp, R = this.R;
    if (this.mode === 'cible') {
      this.hasCible = false;
      if (this.poserA) { var sc = this.surfCible || [this.cible.x, this.ins.sol(this.cible.x, this.cible.z), this.cible.z]; this.atterrir([sc[0], sc[1] - (this.surfCible ? 0 : 0), sc[2]], !this.surfCible || Math.abs(sc[1] - this.ins.sol(sc[0], sc[2])) < 0.01); }
      else { this.mode = 'errance'; }
      return;
    }
    if (this.cibleFleur) {
      if (R.u() < sp.stationne) this.stationner(R.a(1.2, 3.5));
      else { var f = this.cibleFleur; this.atterrir([f.x, f.y, f.z], false); }
      return;
    }
    this.hasCible = false;
  };
  P.majAtterrissage = function (dt) {
    var sp = this.esp, BL = this.BL, p = this.p, v = this.v, tg = this.A, d = this.B;
    tg.copy(this.surf).addScaledVector(this.norm, this.hc);
    d.subVectors(tg, p); var dist = d.length();
    var maxv = sp.vit * BL * 0.55, want = Math.min(maxv, dist * 3.2 + BL * 0.25);
    if (dist > 1e-6) d.multiplyScalar(want / dist);
    v.lerp(d, 1 - Math.exp(-6 * dt)); p.addScaledVector(v, dt);
    var hv = Math.hypot(v.x, v.z); if (hv > BL * 0.3) this.tourner(Math.atan2(v.x, v.z), dt, 4); else this.vitCap *= 0.9;
    this.tang += (0.38 - this.tang) * Math.min(1, dt * 4); this.roul += (0 - this.roul) * Math.min(1, dt * 5);
    this.aerien = lisse((dist - this.hc) / (BL * 1.1)) * 0.85 + (dist > BL * 1.5 ? 0.15 : 0);
    this.ampT = 1; this.ouvT = 1;
    if (dist < BL * 0.07 || this.tEtat > 5) {
      p.copy(tg); v.set(0, 0, 0); this.etat = 'pose'; this.tEtat = 0; this.duree = this.R.a(sp.repos[0], sp.repos[1]); this.impact = 0.35; this.aerien = 0; this.tang = 0; this.roul = 0;
      this.toil.prochain = this.R.a(0.4, 1.6);
    }
  };
  P.majDecollage = function (dt) {
    var sp = this.esp, BL = this.BL, p = this.p, v = this.v, T = Math.min(0.45, 0.25 + sp.L * 0.03);
    var s = lisse(this.tEtat / T);
    this.ampT = 1; this.ouvT = 1; this.aerien += (1 - this.aerien) * Math.min(1, dt * 7);
    if (this.tEtat > T * 0.45) { v.y += BL * 22 * dt * (1 - s * 0.4); v.x += Math.sin(this.cap) * BL * 6 * dt; v.z += Math.cos(this.cap) * BL * 6 * dt; p.addScaledVector(v, dt); }
    this.tang += (0.45 - this.tang) * Math.min(1, dt * 5);
    if (this.tEtat > T) {
      this.etat = 'vol'; this.tEtat = 0; this.volMax = this.R.a(VOL_T[sp.id][0], VOL_T[sp.id][1]); this.marcheW = 0;
      if (this.mode !== 'cible') this.hasCible = false;
    }
  };
  P.majPose = function (dt) {
    var sp = this.esp, p = this.p, BL = this.BL, tl = this.toil, R = this.R;
    this.aerien += (0 - this.aerien) * Math.min(1, dt * 8); this.marcheW += (0 - this.marcheW) * Math.min(1, dt * 8);
    this.ampT = 0; this.ouvT = 0;
    if (sp.id === 'papillon') {
      /* le papillon se chauffe : il ouvre lentement les ailes puis les referme */
      var cyc = Math.sin(this.t * 0.55 + this.sd[0]); if (this.sup === 'point' && cyc > 0.1) { this.ouvT = 0.9 * lisse(cyc * 1.6); this.ampT = 0.14; }
    }
    p.copy(this.surf).addScaledVector(this.norm, this.hc);
    if (this.sup === 'sol') p.y = this.ins.sol(p.x, p.z) + this.hc;
    /* toilette : de temps en temps, on se nettoie */
    tl.prochain -= dt;
    if (!tl.type && tl.prochain <= 0 && this.tEtat > 0.5) { tl.type = R.u() < 0.55 ? 'avant' : 'antennes'; tl.t = 0; tl.dur = R.a(1.2, 2.8); }
    if (tl.type) { tl.t += dt; tl.w = lisse(Math.min(tl.t / 0.25, (tl.dur - tl.t) / 0.25)); if (tl.t >= tl.dur) { tl.type = null; tl.w = 0; tl.prochain = R.a(1.5, 4.5); } } else tl.w = 0;
    if (this.auto && this.tEtat > this.duree && !tl.type) this.finPose();
  };
  P.finPose = function () {
    var sp = this.esp, R = this.R, a = R.u(), BL = this.BL, c = this.A;
    if (sp.saute) {
      if (a < 0.5) { var ang = R.a(0, TAU), d = R.a(1.5, 4) * BL; this.marcher([this.p.x + Math.sin(ang) * d, null, this.p.z + Math.cos(ang) * d]); }
      else { var an = R.a(0, TAU), dd = R.a(4, 9) * BL, cx = this.zone.centre[0], cz = this.zone.centre[2], tx = this.p.x + Math.sin(an) * dd, tz = this.p.z + Math.cos(an) * dd; if (Math.hypot(tx - cx, tz - cz) > (this.zone.rayon || 4)) { tx = cx + (cx - this.p.x) * 0.4; tz = cz + (cz - this.p.z) * 0.4; } this.sauter([tx, null, tz]); }
      return;
    }
    if (sp.id === 'coccinelle') {
      if (a < 0.7) { var an2 = R.a(0, TAU), d2 = R.a(1.5, 5) * BL; this.marcher([this.p.x + Math.sin(an2) * d2, null, this.p.z + Math.cos(an2) * d2]); }
      else if (a < 0.87) { this.tEtat = 0; this.duree = R.a(sp.repos[0], sp.repos[1]); }
      else this.envoler();
      return;
    }
    if (a < 0.28) { var an3 = R.a(0, TAU), d3 = R.a(0.8, 2.2) * BL; this.marcher([this.p.x + Math.sin(an3) * d3, this.surf.y, this.p.z + Math.cos(an3) * d3]); }
    else this.envoler();
  };
  P.majMarche = function (dt) {
    var sp = this.esp, BL = this.BL, p = this.p, d = this.A;
    d.set(this.cibleM.x - p.x, 0, this.cibleM.z - p.z); var dist = d.length();
    this.ampT = 0; this.ouvT = 0; this.aerien += (0 - this.aerien) * Math.min(1, dt * 8);
    var capC = dist > 1e-5 ? Math.atan2(d.x, d.z) : this.cap, da = Math.abs(angleDiff(this.cap, capC));
    this.tourner(capC, dt, 5);
    var vit = sp.marche * BL * lisse(1 - da / 1.1) * lisse(dist / (BL * 0.5) + 0.05) * (this.vitMul > 1 ? 1.4 : 1);
    this.marcheW += (1 - this.marcheW) * Math.min(1, dt * 6);
    this.vMarche = vit / this.u;
    p.x += Math.sin(this.cap) * vit * dt; p.z += Math.cos(this.cap) * vit * dt;
    this.phaseM += dt * (this.vMarche / (2 * sp.foulee));
    if (this.sup === 'sol') { p.y = this.ins.sol(p.x, p.z) + this.hc; this.surf.set(p.x, p.y - this.hc, p.z); }
    else { var r0 = Math.hypot(p.x - this.surf.x, p.z - this.surf.z); if (r0 > BL * 2.2) { p.x = this.surf.x + (p.x - this.surf.x) * BL * 2.2 / r0; p.z = this.surf.z + (p.z - this.surf.z) * BL * 2.2 / r0; } p.y = this.surf.y + this.hc; }
    if (dist < BL * 0.12 || this.tEtat > 9) {
      this.etat = 'pose'; this.tEtat = 0; this.duree = this.R.a(sp.repos[0] * 0.5, sp.repos[1] * 0.7); this.surf.set(p.x, p.y - this.hc, p.z);
    }
  };
  P.majSaut = function (dt) {
    var sp = this.esp, BL = this.BL, p = this.p, v = this.v, g = 34 * BL;
    if (this.phaseSaut === 0) {
      this.ampT = 0; this.ouvT = 0; var T0 = 0.38, s = lisse(this.tEtat / T0); this.crouch = s;
      this.A.set(this.cibleSaut.x - p.x, 0, this.cibleSaut.z - p.z); this.tourner(Math.atan2(this.A.x, this.A.z), dt, 9);
      this.tang += (0.35 * s - this.tang) * Math.min(1, dt * 8);
      if (this.tEtat > T0) {
        this.phaseSaut = 1; this.tEtat = 0; var dd = this.A.length(), Tf = 0.4 + 0.05 * dd / BL;
        this.tFly = Tf; this.depart.copy(p);
        v.x = (this.cibleSaut.x - p.x) / Tf; v.z = (this.cibleSaut.z - p.z) / Tf; v.y = (this.cibleSaut.y + this.hc - p.y + 0.5 * g * Tf * Tf) / Tf;
        this.cap = Math.atan2(v.x, v.z);
      }
    } else {
      v.y -= g * dt; p.addScaledVector(v, dt);
      var hv = Math.hypot(v.x, v.z); this.tang += (Math.atan2(v.y, hv) * 0.9 - this.tang) * Math.min(1, dt * 10);
      this.aerien += ((this.tEtat < this.tFly - 0.12 ? 1 : 0) - this.aerien) * Math.min(1, dt * 12);
      this.crouch += (0 - this.crouch) * Math.min(1, dt * 14);
      var long = this.tFly > 0.75; this.ampT = long ? 0.9 : 0.35; this.ouvT = long ? 1 : 0.6;
      if (this.tEtat >= this.tFly) {
        p.set(this.cibleSaut.x, this.cibleSaut.y + this.hc, this.cibleSaut.z); this.surf.set(p.x, this.cibleSaut.y, p.z); this.sup = 'sol'; v.set(0, 0, 0);
        this.etat = 'pose'; this.tEtat = 0; this.duree = this.R.a(sp.repos[0], sp.repos[1]); this.impact = 1; this.aerien = 0; this.tang = 0; this.roul = 0; this.crouch = 0;
      }
    }
  };

  /* ---------------------------------------------------------------- ailes */
  P.majAiles = function (dt) {
    var sp = this.esp, M = this.M, cfg = M.ailesCfg || {}, ampT = this.ampT == null ? 0 : this.ampT, ouvT = this.ouvT == null ? 0 : this.ouvT;
    this.amp += (ampT - this.amp) * Math.min(1, dt * 12);
    var rate = sp.type === 'papillon' ? 5 : sp.type === 'elytres' ? 3.5 : 12; this.ouv += (ouvT - this.ouv) * Math.min(1, dt * rate);
    var fq = sp.fAile * (0.55 + 0.45 * this.amp) * (sp.type === 'papillon' && this.etat === 'pose' ? 0.06 : 1);
    this.phase += TAU * fq * dt; if (this.phase > 1e4) this.phase -= 1e4 - (1e4 % TAU);
    var ph = this.phase, ouv = this.ouv, amp = this.amp, i, e, lag, th, A;
    for (i = 0; i < M.ailes.length; i++) {
      e = M.ailes[i]; var c = e.cote, R2 = e.role;
      if (sp.type === 'papillon') {
        lag = R2 === 'arriere' ? -0.4 : 0; var pp = ph + lag;
        var sk = pp + 0.34 * Math.sin(pp) * amp, wv = Math.sin(sk), cvit = Math.cos(sk);
        var base = lerp(1.5, 0.3, ouv), ampl = 0.92 * amp * ouv * (R2 === 'arriere' ? 0.85 : 1);
        th = base + ampl * wv + (ouv < 0.1 ? Math.sin(this.t * 1.7 + this.sd[1]) * 0.02 : 0);
        e.pivot.rotation.set(0.22 * amp * ouv * Math.cos(pp), -c * (0.16 * amp * ouv * Math.cos(pp) + (R2 === 'arriere' ? -0.06 : 0.1) * (1 - ouv)), c * th, 'XYZ');
        if (e.mats) {
          var vv = cvit * amp * ouv, calme = 1 - Math.min(1, amp * ouv * 1.4), vent = this.ins.ventV || 0;
          for (var mi = 0; mi < e.mats.length; mi++) {
            var uu = e.mats[mi].userData.u;
            uu.uBend.value = -0.2 * vv; uu.uTwist.value = 0.38 * vv; uu.uCup.value = 0.1 * (1 - ouv) + 0.04 * ouv * (1 - amp);
            uu.uFlut.value = calme * (0.35 + vent * 1.2) + 0.12; uu.uT.value = this.t + c * 0.7;
          }
        }
      } else if (sp.type === 'elytres' && R2 === 'elytre') {
        var oe = lisse(ouv * 1.15); e.pivot.rotation.set(0.1 * oe, -c * 1.05 * oe + c * Math.sin(ph) * 0.05 * amp, c * 0.5 * oe, 'XYZ');
      } else {
        /* ailes membraneuses : balayage avant-arrière avec rotation de l'aile (huit couché) */
        var bal = cfg.balayage || [0.4, 0.75], az0 = cfg.azimut0 || 1.4, el = cfg.elev || 0.3, elF = cfg.elevFerme || -0.2;
        lag = R2 === 'arriere' ? -0.25 : 0; var q = ph + lag, fold = sp.type === 'sauterelle' && R2 === 'avant';
        if (fold) {
          /* élytres de sauterelle : posés sur le dos, soulevés en vol, presque immobiles */
          var oo = lisse(ouv); e.pivot.rotation.set(0, c * lerp(az0, 0.75, oo), c * lerp(elF, 0.55, oo) + c * Math.sin(ph) * 0.04 * amp, 'ZYX');
        } else {
          var sig = lerp(az0, bal[0], ouv) + bal[1] * amp * ouv * Math.sin(q), elev = lerp(elF, el, ouv) + 0.14 * amp * ouv * Math.sin(2 * q), pit = ouv * (0.1 + amp * 0.85 * Math.cos(q));
          e.pivot.rotation.set(pit, c * sig, c * elev, 'ZYX');
          if (sp.type === 'sauterelle' || sp.type === 'elytres') {
            var dep = lisse(ouv); e.pivot.scale.set(lerp(sp.type === 'elytres' ? 0.42 : 0.95, 1, dep), 1, lerp(sp.type === 'elytres' ? 0.5 : 0.2, 1, dep)); e.pivot.position.y = lerp(-0.07, 0, dep);
            e.pivot.visible = ouv > 0.03 || sp.type === 'sauterelle';
          }
        }
        if (e.flou) {
          var vis = amp > 0.7 && ouv > 0.7; e.flou.visible = vis;
          if (vis) { e.flou.rotation.z = c * el * 0.9; e.flou.rotation.y = 0; }
        }
      }
    }
  };

  /* ---------------------------------------------------------------- pattes */
  P.majPattes = function (dt) {
    var sp = this.esp, M = this.M, a = lisse(this.aerien), F = this.F, G = this.G, t = this.t, tl = this.toil, i;
    var vl = this.C.copy(this.v).applyQuaternion(this.qT.copy(this.q).invert()).multiplyScalar(1 / this.u);
    var cr = this.crouch || 0, imp = this.impact;
    for (i = 0; i < M.pattes.length; i++) {
      var p = M.pattes[i], pr = sp.sol[p.paire], pv = sp.vol[p.paire], c = p.cote;
      F.set(c * pr[0], -sp.h, pr[1]);
      if (this.marcheW > 0.02) {
        var ph = frac(this.phaseM + p.groupe * 0.5), S = sp.foulee, s, lift = 0;
        if (ph < 0.5) s = lerp(S / 2, -S / 2, ph / 0.5); else { var u = (ph - 0.5) / 0.5; s = lerp(-S / 2, S / 2, lisse(u)); lift = Math.sin(u * PI) * sp.levee; }
        F.z += s * this.marcheW; F.y += lift * this.marcheW; F.x += c * (lift * 0.15) * this.marcheW;
      }
      if (cr > 0.01 && p.paire === 2 && sp.saute) { F.z += 0.55 * cr; F.x -= c * 0.1 * cr; F.y += 0.05 * cr; }
      G.set(c * pv[0], pv[1], pv[2]);
      G.z -= borne(vl.z, -60, 60) * 0.02 * (p.paire + 1); G.y += borne(-vl.y, -40, 40) * 0.01;
      G.x += Math.sin(t * 7.3 + i * 1.7) * 0.02 + c * 0.0; G.y += Math.sin(t * 5.1 + i) * 0.02;
      if (sp.id === 'mouche' || sp.id === 'coccinelle') { G.z += 0.0; }
      F.lerp(G, a);
      if (tl.w > 0.01 && p.paire === 0) {
        var bo = this.bouche, tx = tl.type === 'avant' ? c * 0.06 + Math.sin(t * 17 + c) * 0.04 : c * 0.16 + Math.sin(t * 6 + c) * 0.05, ty = tl.type === 'avant' ? bo[0] - 0.02 + Math.sin(t * 20) * 0.025 : bo[0] + 0.2 + Math.sin(t * 6 + 1) * 0.04, tz = tl.type === 'avant' ? bo[1] + 0.06 + Math.cos(t * 17) * 0.03 : bo[1] + 0.12;
        if (tl.type === 'antennes' && c < 0 && sp.id !== 'sauterelle') { tx = 0; }
        G.set(tx, ty, tz); F.lerp(G, tl.w * (tl.type === 'antennes' && c < 0 ? 0 : 1));
      }
      p.placer(F);
    }
    if (M.apres) M.apres();
  };

  /* ---------------------------------------------------------------- corps (respiration, tête, abdomen, trompe) */
  P.majCorps = function (dt) {
    var sp = this.esp, M = this.M, t = this.t, pa = M.parts, amp = this.amp, cr = this.crouch || 0, i;
    var bob = 0, tg = 0;
    if (this.etat === 'vol' || this.etat === 'decollage' || this.etat === 'atterrissage') {
      bob = sp.rebond * sp.L * (-Math.cos(this.phase + 0.5)) * amp; tg = Math.sin(this.phase + 0.5) * sp.rebond * 0.5 * amp;
      if (sp.id === 'papillon' && this.planer) { bob = 0; tg = 0; }
    }
    var marche = this.marcheW > 0.02 ? Math.abs(Math.sin(this.phaseM * TAU)) * 0.02 * sp.L * this.marcheW : 0;
    M.corps.position.y = bob + marche - cr * sp.h * 0.35 - this.impact * sp.h * 0.18 * Math.sin(this.impact * 6);
    M.corps.rotation.x = -tg + cr * 0.2 - (this.etat === 'pose' ? Math.sin(t * 0.8 + this.sd[0]) * 0.015 : 0);
    var ab = pa.abdomen;
    if (ab) {
      var vol = this.aerien > 0.4;
      ab.rotation.x = ab.userData.rx0 + (vol ? Math.sin(this.phase * 0.5) * 0.04 * amp : 0) + (this.etat === 'pose' ? Math.sin(t * 7 + this.sd[1]) * 0.012 : 0);
      ab.scale.set(1, 1 + Math.sin(t * (vol ? 14 : 7) + this.sd[2]) * 0.018, 1);
      if (sp.id === 'mouche' && this.etat === 'pose') ab.rotation.x += 0.0;
    }
    if (pa.tete) {
      var calme = this.etat === 'pose' ? 1 : 0.15, gl = bruit(t * 0.6 + this.sd[0], 5);
      pa.tete.rotation.y = gl * 0.35 * calme + (this.toil.type ? Math.sin(t * 5) * 0.1 : 0);
      pa.tete.rotation.x = (this.toil.type === 'avant' ? 0.18 : 0) + bruit(t * 0.5 + 9, this.sd[1]) * 0.08 * calme + (sp.id === 'moustique' && this.etat === 'pose' ? 0 : 0);
    }
    if (sp.id === 'papillon' && pa.trompe) { var feed = this.etat === 'pose' && this.sup === 'point' && this.ouv < 0.3; pa.trompe.visible = !feed; pa.trompeLongue.visible = feed; }
    if (sp.id === 'moustique' && pa.trompe) { pa.trompe.rotation.x = 0.28 + (this.etat === 'pose' ? 0.25 : 0) + Math.sin(t * 2.2 + this.sd[0]) * 0.04; }
    var agite = this.etat === 'vol' ? 0.25 : this.toil.type === 'antennes' ? 1 : (this.etat === 'marche' ? 0.8 : 0.1);
    for (i = 0; i < M.antennes.length; i++) M.antennes[i].maj(t, agite);
  };

  P.majOrientation = function () {
    var UP = this.ins.UP, e = this.eul, qs = this.qS, qf = this.qF;
    e.set(-this.tang, this.cap, this.roul, 'YXZ'); qf.setFromEuler(e);
    qs.setFromAxisAngle(UP, this.cap);
    if (this.norm.y < 0.999) { this.qT.setFromUnitVectors(UP, this.norm); qs.premultiply(this.qT); }
    this.q.copy(qs).slerp(qf, lisse(this.aerien));
    if (this.etat === 'saut') this.q.copy(qf);
  };

  /* ================================================================== GESTIONNAIRE */
  function Insectes(fx, o) {
    var T = o.THREE; if (!T || !o.scene) throw new Error('KwFX.insectes3d : donnez { THREE, scene }');
    this.fx = fx; this.T = T; this.scene = o.scene; this.o = o;
    var q = o.qualite;
    if (q == null || q === 'auto') { var pm = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 4, mob = typeof navigator !== 'undefined' && /iPhone|iPad|Android/i.test(navigator.userAgent || ''); q = mob ? 1 : (pm >= 8 ? 2 : 1); }
    this.q = borne(q | 0, 0, 2); this.seg = [8, 12, 18][this.q]; this.ombres = o.ombres !== false && this.q > 0;
    this.echelle = o.echelle || 0.1; this.sol = o.sol || function () { return 0; };
    this.cG = {}; this.cM = {}; this.cT = {}; this.cC = {}; this.liste = []; this.ventV = 0.15; this.ventDir = 0.6; this.mort = false;
    this.tmp1 = new T.Vector3(); this.UP = new T.Vector3(0, 1, 0);
  }
  Insectes.prototype.geo = function (k, fab) { return this.cG[k] || (this.cG[k] = fab()); };
  Insectes.prototype.mat = function (k, fab) { return this.cM[k] || (this.cM[k] = fab()); };
  Insectes.prototype.texToile = function (k, w, h, fn) { if (!this.cC[k]) { var c = toile(w, h), g = c.getContext('2d'); fn(g, w, h); this.cC[k] = c; } return this.cC[k]; };
  Insectes.prototype.texDe = function (k, c) {
    if (!this.cT[k]) { var T = this.T, t = new T.CanvasTexture(typeof c === 'function' ? c() : c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; this.cT[k] = t; }
    return this.cT[k];
  };
  Insectes.prototype.texLin = function (k, c) {
    if (!this.cT[k]) { var T = this.T, t = new T.CanvasTexture(c); t.anisotropy = 4; this.cT[k] = t; }
    return this.cT[k];
  };
  Insectes.prototype.tex = function (k, fn) { return this.cT[k] || this.texDe(k, fn()); };
  Insectes.prototype.flouMat = function (teinte) {
    var T = this.T, k = 'flou|' + teinte, self = this;
    return this.mat(k, function () {
      var tx = self.texDe(k, (function () { var c = toile(64, 64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,0.04)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.28)'); gr.addColorStop(1, 'rgba(255,255,255,0.0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c; })());
      return new T.MeshBasicMaterial({ color: teinte, map: tx, transparent: true, opacity: 0.85, depthWrite: false, side: T.DoubleSide, fog: true });
    });
  };
  Insectes.prototype.especes = function () {
    return Object.keys(ESPECES).map(function (id) {
      var e = ESPECES[id], v = id === 'papillon' ? e.variantes : id === 'sauterelle' ? ['verte', 'brune'] : id === 'coccinelle' ? ['sept-points', 'sulphurea'] : id === 'abeille' ? ['doree', 'noire'] : [];
      return { id: id, nom: e.nom, latin: e.latin, famille: e.famille, longueurCm: e.L, fiche: e.fiche, controle: e.controle, variantes: v };
    });
  };
  Insectes.prototype.creer = function (id, o) {
    var esp = ESPECES[id]; if (!esp) throw new Error('KwFX.insectes3d : espèce inconnue « ' + id + ' »');
    var a = new Insecte(this, esp, o || {}); this.liste.push(a); return a;
  };
  Insectes.prototype.essaim = function (id, n, o) {
    o = o || {}; var out = [], R = alea((o.graine || 1) * 31 + n), z = o.zone || { centre: [0, 1.5, 0], rayon: 4 }, c = z.centre || [0, 1.5, 0], vs = o.variantes, i;
    for (i = 0; i < n; i++) {
      var a = R.a(0, TAU), d = (z.rayon || 3) * Math.sqrt(R.u()), oo = Object.assign({}, o, { graine: (o.graine || 1) * 100 + i, position: [c[0] + Math.cos(a) * d, c[1] + R.a(-0.5, 0.8), c[2] + Math.sin(a) * d], zone: z });
      if (vs) oo.variante = vs[i % vs.length]; if (id === 'papillon' && !o.sexe) oo.sexe = R.u() < 0.5 ? 'm' : 'f';
      out.push(this.creer(id, oo));
    }
    return out;
  };
  Insectes.prototype.maj = function (dt) {
    if (this.mort) return; this.t = (this.t || 0) + dt;
    for (var i = 0; i < this.liste.length; i++) this.liste[i].maj(dt);
  };
  Insectes.prototype.vent = function (v, dir) { this.ventV = v; if (dir != null) this.ventDir = dir; return this; };
  Insectes.prototype.retirer = function (a) {
    var i = this.liste.indexOf(a); if (i >= 0) this.liste.splice(i, 1);
    if (a.objet.parent) a.objet.parent.remove(a.objet);
    if (a.M && a.M.matsPerso) { a.M.matsPerso.forEach(function (m) { m.dispose(); }); a.M.matsPerso = []; }
  };
  Insectes.prototype.liberer = function () {
    var self = this; this.mort = true;
    this.liste.slice().forEach(function (a) { self.retirer(a); });
    Object.keys(this.cG).forEach(function (k) { self.cG[k].dispose(); });
    Object.keys(this.cM).forEach(function (k) { self.cM[k].dispose(); });
    Object.keys(this.cT).forEach(function (k) { self.cT[k].dispose(); });
    this.cG = {}; this.cM = {}; this.cT = {}; this.cC = {}; this.cB = {}; this.liste = [];
  };

  global.KwFX_INSECTES3D = {
    version: '1.0',
    creer: function (fx, o) { return new Insectes(fx, o || {}); },
    especes: function () { return Insectes.prototype.especes.call(); },
    _test: { ESPECES: ESPECES, CONTOURS: CONTOURS, Insecte: Insecte, Insectes: Insectes }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.KwFX_INSECTES3D;
})(typeof window !== 'undefined' ? window : this);
