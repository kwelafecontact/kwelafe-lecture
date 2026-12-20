/*!
 * KwFX Flore 3D  v1.2 « Plant péi » (fleurs et fruits bien visibles, couleurs plus vraies ; six fleurs de plus)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Module de KwFX : fabrique la flore de La Réunion en 3D, par le code (aucune image à charger).
 * Arbres, palmiers, fougères, plantes cultivées et fleurs, avec vent, croissance, fruits à cueillir.
 *
 *   <script src="kwelafe-fx.js"></script>
 *   <script src="kwelafe-fx-flore3d.js"></script>      (après le moteur)
 *
 *   const fx = KwFX.init({ complement: true });
 *   const flore = fx.flore3d({ THREE, scene, qualite: 'auto' });       // qualité : 0 léger, 1 moyen, 2 beau
 *   const arbre = flore.creer('letchi', { graine: 7, fruits: true });   // graine : un autre arbre à chaque nombre
 *                                                                      (l'arbre est déjà ajouté à la scène)
 *   dans la boucle de rendu : flore.maj(dt);                            // le vent fait bouger toute la flore
 *
 *   flore.especes()                      // la liste avec nom, latin, famille, origine, fiche
 *   flore.creer('vacoa', { taille: 1.2, fleurs: true, fruits: true, position: [3, 0, -2] })
 *   arbre.pousser(2500)                  // il pousse (Promise)
 *   arbre.regler({ fruits: false })      // saison : les fruits et les fleurs apparaissent ou disparaissent
 *   arbre.fruits()                       // positions des fruits dans le monde : pour un jeu de cueillette
 *   arbre.cueillir(0)                    // enlève le fruit n° 0 et donne sa position et sa couleur
 *   arbre.secouer(1)                     // l'arbre tremble (toucher, coup de vent, chute d'un fruit)
 *   flore.vent(0.6)                      // 0 calme, 1 gros vent, 2 cyclone
 *   const pays = flore.paysage({ especes: ['letchi', 'vacoa'], echantillon: (x, z) => hauteur(x, z) });   // secteurs, 3 niveaux de détail, plafond de triangles
 *   dans la boucle : pays.maj(camera);  pays.stats();  flore.audit(['bananier']);
 *   const bois = flore.foret({ especes: ['letchi', 'manguier', 'vacoa'], n: 60, zone: { x: 0, z: 0, rayon: 40 } })
 *   const herbe = flore.herbe({ zone: { x: 0, z: 0, l: 30, p: 30 }, densite: 4 })
 *   flore.liberer()
 *
 * Les arbres sont dessinés avec des branches qui se divisent, des feuilles en cartes à transparence découpée,
 * des normales de couronne (l'ombre douce d'une vraie couronne) et un vent calculé par la carte graphique.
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
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function mul(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function lon(a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); }
  function norm(a) { var l = lon(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function melange(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function perp(d) { var h = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; return norm(cross(d, h)); }
  function tourne(v, axe, ang) { /* Rodrigues */
    var c = Math.cos(ang), s = Math.sin(ang), k = cross(axe, v), d = dot(axe, v) * (1 - c);
    return [v[0] * c + k[0] * s + axe[0] * d, v[1] * c + k[1] * s + axe[1] * d, v[2] * c + k[2] * s + axe[2] * d];
  }
  /* couleur hexadécimale (sRGB) vers couleur linéaire, comme attendu par les couleurs de sommets de three.js */
  function hex(h) {
    var n = parseInt(h.charAt(0) === '#' ? h.slice(1) : h, 16);
    return [Math.pow(((n >> 16) & 255) / 255, 2.2), Math.pow(((n >> 8) & 255) / 255, 2.2), Math.pow((n & 255) / 255, 2.2)];
  }
  function teinte(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }
  function bruitCouleur(c, R, v) { var k = 1 + R.a(-v, v); return [c[0] * k, c[1] * (1 + R.a(-v, v) * 0.7), c[2] * k]; }

  /* ------------------------------------------------------------------ constructeur de maillage */
  function Geo() { this.p = []; this.n = []; this.c = []; this.uv = []; this.w = []; this.i = []; }
  Geo.prototype.v = function (p, n, c, uv, amp, ph) {
    this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.c.push(c[0], c[1], c[2]);
    this.uv.push(uv[0], uv[1]); this.w.push(amp, ph);
    return this.p.length / 3 - 1;
  };
  Geo.prototype.q = function (a, b, c, d) { this.i.push(a, b, c, a, c, d); };
  Geo.prototype.t = function (a, b, c) { this.i.push(a, b, c); };
  Geo.prototype.vide = function () { return this.i.length === 0; };
  Geo.prototype.geometrie = function (T) {
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('aVent', new T.Float32BufferAttribute(this.w, 2));
    g.setIndex(this.p.length / 3 > 65535 ? new T.Uint32BufferAttribute(this.i, 1) : new T.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  };

  /* souplesse au vent d'un point : nulle au pied, forte en haut ; la phase évite que tout bouge en même temps */
  function souple(ctx, p, k) {
    var h = Math.max(0, p[1] - ctx.y0) / ctx.H;
    return [k == null ? Math.pow(Math.min(1.3, h), 2) * ctx.H * 0.045 : k, (p[0] * 1.7 + p[2] * 1.3 + p[1] * 0.4) % TAU];
  }

  /* tube qui suit une courbe, rayons variables, couleur selon la position */
  function tube(ctx, G, pts, rad, sides, col, o) {
    o = o || {};
    var n = pts.length, i, j, T = [], N, B, base = G.p.length / 3;
    for (i = 0; i < n; i++) T.push(norm(sub(pts[Math.min(i + 1, n - 1)], pts[Math.max(i - 1, 0)])));
    N = perp(T[0]);
    for (i = 0; i < n; i++) {
      N = norm(sub(N, mul(T[i], dot(N, T[i])))); B = cross(T[i], N);
      var t = i / Math.max(1, n - 1), c = col(t), fl = souple(ctx, pts[i], o.k);
      var r = rad[i], ondule = o.anneaux ? 1 + o.anneaux * Math.cos(i * 2.1) : 1;
      for (j = 0; j <= sides; j++) {
        var a = j / sides * TAU, d = add(mul(N, Math.cos(a)), mul(B, Math.sin(a)));
        var cc = c; if (o.bruit) { var z = 1 + 0.12 * Math.sin(j * 2.3 + i * 1.7); cc = [c[0] * z, c[1] * z, c[2] * z]; }
        G.v(add(pts[i], mul(d, r * ondule)), d, cc, [j / sides * (o.uvx || 1), t * (o.uvy || 1)], fl[0], fl[1]);
      }
    }
    for (i = 0; i < n - 1; i++) for (j = 0; j < sides; j++) {
      var a0 = base + i * (sides + 1) + j, b0 = a0 + 1, c0 = a0 + sides + 1, d0 = c0 + 1;
      G.q(a0, c0, d0, b0);
    }
    if (o.pointe) { /* bout en pointe */
      var last = pts[n - 1], fl2 = souple(ctx, last, o.k), top = G.v(add(last, mul(T[n - 1], o.pointe)), T[n - 1], col(1), [0.5, 1], fl2[0], fl2[1]);
      var s0 = base + (n - 1) * (sides + 1);
      for (j = 0; j < sides; j++) G.t(s0 + j, top, s0 + j + 1);
    }
  }

  /* bande de feuille courbée (3 colonnes pour pouvoir plier la nervure) */
  function lame(ctx, G, base, dir, L, W, o) {
    o = o || {};
    var segs = o.segs || 2, f = norm(dir), hint = o.haut || [0, 1, 0];
    if (ctx.fin != null && ctx.fin < 1) segs = Math.max(1, Math.round(segs * ctx.fin));
    var s = norm(cross(f, hint)); if (lon(cross(f, hint)) < 0.05) s = perp(f);
    if (o.tourne) s = tourne(s, f, o.tourne);
    var pli = o.pli || 0, cols = pli ? 3 : 2, P = base, k, c, idx0 = G.p.length / 3;
    var amp = o.amp != null ? o.amp : null, c1 = o.col, c2 = o.col2 || o.col, courbe = o.courbe || 0;
    var step = L / segs, ph = (base[0] * 1.9 + base[2] * 1.1 + base[1] * 0.6) % TAU;
    for (k = 0; k <= segs; k++) {
      var t = k / segs;
      s = norm(sub(s, mul(f, dot(s, f)))); var nf = cross(s, f);
      var ouvre = o.pointe ? 1 - 0.0 : 1, wk = W * (o.largeur ? o.largeur(t) : 1) * 0.5;
      var nn = nf;
      if (o.centre) { var rad = norm(sub(P, o.centre)); nn = norm(melange(nf, rad, o.melangeN != null ? o.melangeN : 0.7)); }
      else if (o.melangeN) nn = norm(melange(nf, [0, 1, 0], o.melangeN));
      var cl = melange(c1, c2, t), fl = amp == null ? souple(ctx, P, o.k) : [amp * t * t, ph];
      for (c = 0; c < cols; c++) {
        var side = cols === 3 ? c - 1 : (c === 0 ? -1 : 1), cur = cols === 3 ? Math.abs(side) : 0;
        var pos = add(add(P, mul(s, side * wk * (pli ? Math.cos(pli) : 1))), mul(nf, -cur * wk * Math.sin(pli)));
        G.v(pos, nn, cl, [(side + 1) / 2, t], fl[0], fl[1]);
      }
      f = norm(add(f, mul(o.grav || [0, -1, 0], courbe / segs * (o.courbeExp ? 1 + t * 2 : 1))));
      P = add(P, mul(f, step));
    }
    for (k = 0; k < segs; k++) for (c = 0; c < cols - 1; c++) {
      var a = idx0 + k * cols + c, b = a + 1, cc2 = a + cols, d = cc2 + 1;
      G.q(a, cc2, d, b);
    }
    return P;
  }

  /* éventail (palmier à feuilles en éventail) : disque plan légèrement bombé */
  function eventail(ctx, G, base, dir, R, o) {
    var f = norm(dir), hint = o.haut || [0, 1, 0], s = norm(cross(f, hint));
    if (lon(cross(f, hint)) < 0.05) s = perp(f);
    var nf = norm(cross(s, f)), nr = 6, na = 16, i, j, idx0 = G.p.length / 3, ph = (base[0] + base[2]) % TAU;
    for (i = 0; i <= nr; i++) for (j = 0; j <= na; j++) {
      var x = (j / na - 0.5) * 2, y = i / nr;   /* x de -1 à 1 ; y de 0 (base) à 1 */
      var xr = x * Math.min(1, 0.12 + y * 1.1);   /* l'éventail s'ouvre */
      var P = add(add(base, mul(s, xr * R)), mul(f, y * R * (1 - 0.18 * x * x)));
      P = add(P, mul(nf, -R * (0.18 * x * x * y + o.sag * y * y) + R * 0.03 * Math.sin(j * 2.1)));
      var nn = norm(melange(nf, [0, 1, 0], 0.5)), cl = melange(o.col, o.col2 || o.col, y), fl = souple(ctx, P, ctx.H * 0.04 * y);
      G.v(P, nn, cl, [0.5 + xr * 0.5, y], fl[0], fl[1] + ph);
    }
    for (i = 0; i < nr; i++) for (j = 0; j < na; j++) { var a = idx0 + i * (na + 1) + j; G.q(a, a + na + 1, a + na + 2, a + 1); }
  }

  /* petite boule (fruit) à facettes */
  var ICO = (function () {
    var t = (1 + Math.sqrt(5)) / 2, v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(norm);
    var f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    return { v: v, f: f };
  })();
  function boule(ctx, G, c, rx, ry, rz, col, o) {
    o = o || {};
    var idx0 = G.p.length / 3, fl = o.amp != null ? [o.amp, 0] : souple(ctx, c, o.k), i, dir = o.axe ? norm(o.axe) : [0, 1, 0];
    var sd = perp(dir), sd2 = cross(dir, sd), R = o.R;
    ICO.v.forEach(function (v, vi) {
      var lx = v[0] * rx, ly = v[1] * ry, lz = v[2] * rz;
      if (o.bosses && R) { var k = 1 + o.bosses * (R.u() - 0.5); lx *= k; ly *= k; lz *= k; }
      var P = add(c, add(add(mul(sd, lx), mul(dir, ly)), mul(sd2, lz)));
      var cc = o.col2 ? melange(col, o.col2, (v[1] + 1) / 2) : col;
      G.v(P, norm(sub(P, c)), cc, [0.5, 0.5], fl[0], fl[1]);
    });
    ICO.f.forEach(function (f) { G.t(idx0 + f[0], idx0 + f[1], idx0 + f[2]); });
  }

  /* ------------------------------------------------------------------ textures dessinées par le code */
  function toile(w, h) { if (typeof document === 'undefined') return null; var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function trait(g, x0, y0, x1, y1, lw, col) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }

  var DESSINS = {
    /* feuille simple (base en bas) */
    limbe: function (g, w, h, o) {
      o = o || {};
      var pm = o.pm == null ? 0.55 : o.pm, pw = o.pw == null ? 0.98 : o.pw;
      var gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#c9c9c9'); gr.addColorStop(0.5, '#f4f4f4'); gr.addColorStop(1, '#c9c9c9');
      g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2, h * 0.995);
      g.bezierCurveTo(w * pw, h * (1 - pm * 0.5), w * pw * 0.95, h * (1 - pm - 0.2), w / 2, h * 0.004);
      g.bezierCurveTo(w * (1 - pw * 0.95), h * (1 - pm - 0.2), w * (1 - pw), h * (1 - pm * 0.5), w / 2, h * 0.995);
      g.closePath(); g.fill();
      var nv = o.nerv || 7;
      for (var i = 1; i <= nv; i++) { var y = h * (0.96 - i * 0.85 / nv); trait(g, w / 2, y, w * (o.lo || 0.14), y - h * 0.09, 1.4, '#bdbdbd'); trait(g, w / 2, y, w * (1 - (o.lo || 0.14)), y - h * 0.09, 1.4, '#bdbdbd'); }
      trait(g, w / 2, h * 0.995, w / 2, h * 0.02, Math.max(2, w * 0.03), '#a4a4a4');
    },
    /* feuille ronde en cœur (anthurium) */
    coeur: function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#cfcfcf'); gr.addColorStop(0.5, '#fafafa'); gr.addColorStop(1, '#cfcfcf');
      g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2, h * 0.9);
      g.bezierCurveTo(w * 0.1, h * 1.02, -w * 0.02, h * 0.55, w * 0.18, h * 0.38);
      g.bezierCurveTo(w * 0.3, h * 0.2, w * 0.45, h * 0.1, w / 2, h * 0.004);
      g.bezierCurveTo(w * 0.55, h * 0.1, w * 0.7, h * 0.2, w * 0.82, h * 0.38);
      g.bezierCurveTo(w * 1.02, h * 0.55, w * 0.9, h * 1.02, w / 2, h * 0.9); g.closePath(); g.fill();
      for (var i = 1; i < 7; i++) { var y = h * (0.85 - i * 0.11); trait(g, w / 2, y, w * 0.12, y - h * 0.06, 1.4, '#bcbcbc'); trait(g, w / 2, y, w * 0.88, y - h * 0.06, 1.4, '#bcbcbc'); }
      trait(g, w / 2, h * 0.9, w / 2, h * 0.02, 3, '#a8a8a8');
    },
    /* feuille lobée (géranium) */
    lobee: function (g, w, h) {
      var cx = w / 2, cy = h * 0.55, i, n = 5;
      g.fillStyle = '#ededed'; g.beginPath();
      for (i = 0; i <= n * 24; i++) {
        var a = (i / (n * 24)) * TAU, lobe = 0.62 + 0.38 * Math.pow(Math.abs(Math.cos(a * n / 2)), 0.7);
        var x = cx + Math.cos(a) * w * 0.48 * lobe, y = cy + Math.sin(a) * h * 0.46 * lobe; if (i) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.closePath(); g.fill();
      for (i = 0; i < n; i++) { var a2 = -PI / 2 + (i - 2) * 0.62; trait(g, cx, cy, cx + Math.cos(a2) * w * 0.4, cy + Math.sin(a2) * h * 0.4, 1.6, '#b4b4b4'); }
      g.fillStyle = '#d9d9d9'; g.fillRect(cx - 2, cy + h * 0.2, 4, h * 0.25);
    },
    /* longue bande de feuille (vacoa, canne, choca) */
    sabre: function (g, w, h, o) {
      o = o || {};
      var dent = o.dents === false ? 0 : 1, nd = 26, i;
      g.fillStyle = '#efefef'; g.beginPath(); g.moveTo(w * 0.12, h);
      for (i = 0; i <= nd; i++) { var t = i / nd, y = h * (1 - t), ex = w * (0.5 - 0.46 * (1 - Math.pow(Math.max(0, t - 0.55) / 0.45, 1.5))); g.lineTo(w / 2 - ex - (dent && i % 2 ? w * 0.05 * (1 - t) : 0), y); }
      g.lineTo(w / 2, 0);
      for (i = nd; i >= 0; i--) { var t2 = i / nd, y2 = h * (1 - t2), ex2 = w * (0.5 - 0.46 * (1 - Math.pow(Math.max(0, t2 - 0.55) / 0.45, 1.5))); g.lineTo(w / 2 + ex2 + (dent && i % 2 ? w * 0.05 * (1 - t2) : 0), y2); }
      g.lineTo(w * 0.88, h); g.closePath(); g.fill();
      trait(g, w / 2, h, w / 2, h * 0.03, Math.max(2, w * 0.07), '#bdbdbd');
      for (i = 1; i < 6; i++) { var xx = w * (0.18 + i * 0.065); trait(g, xx, h, xx, h * 0.12, 1, '#d4d4d4'); trait(g, w - xx, h, w - xx, h * 0.12, 1, '#d4d4d4'); }
    },
    /* grande feuille de bananier déchirée par le vent */
    banane: function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#cfcfcf'); gr.addColorStop(0.5, '#f6f6f6'); gr.addColorStop(1, '#cfcfcf');
      g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2, h);
      g.bezierCurveTo(w * 1.02, h * 0.9, w * 1.0, h * 0.2, w / 2, h * 0.01);
      g.bezierCurveTo(0, h * 0.2, -w * 0.02, h * 0.9, w / 2, h); g.closePath(); g.fill();
      /* nervures latérales ondulées */
      for (var i = 1; i < 30; i++) { var y = h * (0.97 - i * 0.032), ond = h * 0.012 * Math.sin(i * 1.7); trait(g, w / 2, y, w * 0.02, y - h * 0.05 + ond, 1, '#c0c0c0'); trait(g, w / 2, y, w * 0.98, y - h * 0.05 - ond, 1, '#c0c0c0'); }
      /* déchirures : fentes longues entre les nervures, plus nombreuses vers le bord */
      var R = alea(11); g.globalCompositeOperation = 'destination-out'; g.lineCap = 'round';
      for (var k = 0; k < 11; k++) { var yy = h * R.a(0.25, 0.9), side = k % 2 ? 1 : -1, lg = R.a(0.35, 0.62); trait(g, w / 2 + side * w * 0.08, yy, w / 2 + side * w * lg, yy - h * 0.05, 3, 'rgba(0,0,0,1)'); }
      g.globalCompositeOperation = 'source-over';
      trait(g, w / 2, h, w / 2, h * 0.02, 7, '#ececec');   /* nervure centrale pâle */
    },
    /* penne : feuille de palmier, rachis et folioles fines */
    penne: function (g, w, h, o) {
      o = o || {};
      var n = o.n || 40, side, i, lw = o.lw || 6;
      g.lineCap = 'round';
      for (side = -1; side <= 1; side += 2) for (i = 0; i < n; i++) {
        var t = (i + 0.5) / n, y = h * (0.985 - t * 0.965);
        var ln = (w / 2) * (t < 0.1 ? 0.25 + t * 7.5 : 1 - Math.pow(Math.max(0, (t - 0.5) / 0.5), 1.5) * 0.88) * 0.97;
        var a = 0.95 - t * 0.3, ex = w / 2 + side * ln * Math.cos(a), ey = y - ln * Math.sin(a);
        g.strokeStyle = i % 2 ? '#e4e4e4' : '#f2f2f2'; g.lineWidth = lw;
        g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + side * ln * 0.6, y - ln * 0.55, ex + side * 2, ey + ln * 0.18); g.stroke();
      }
      trait(g, w / 2, h, w / 2, h * 0.01, 5, '#9a9a9a');
    },
    /* feuilles fines doublement divisées (fougère, flamboyant) */
    bipenne: function (g, w, h, o) {
      o = o || {};
      var np = o.np || 22, side, i, j, nj = o.nj || 11;
      g.lineCap = 'round';
      for (side = -1; side <= 1; side += 2) for (i = 0; i < np; i++) {
        var t = (i + 0.5) / np, y = h * (0.985 - t * 0.96);
        var ln = (w / 2) * (o.rect ? (t < 0.08 ? 0.3 : 1 - Math.pow(Math.max(0, (t - 0.8) / 0.2), 1.4) * 0.7) : Math.sin(PI * Math.pow(t, 0.75)) * 0.97 + 0.04) * 0.98;
        var a = 0.78, ex = w / 2 + side * ln * Math.cos(a), ey = y - ln * Math.sin(a) * 0.9;
        g.strokeStyle = '#c8c8c8'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(w / 2, y); g.lineTo(ex, ey); g.stroke();
        for (j = 1; j <= nj; j++) {
          var u = j / (nj + 1), px = w / 2 + (ex - w / 2) * u, py = y + (ey - y) * u, pl = (o.pinn || 17) * (1 - Math.abs(u - 0.45) * 0.9) * (0.35 + ln / w);
          g.strokeStyle = j % 2 ? '#ececec' : '#f6f6f6'; g.lineWidth = o.lw || 5;
          g.beginPath(); g.moveTo(px, py); g.lineTo(px + side * pl * 0.35, py - pl); g.stroke();
          g.beginPath(); g.moveTo(px, py); g.lineTo(px - side * pl * 0.25, py + pl * 0.55); g.stroke();
        }
      }
      trait(g, w / 2, h, w / 2, h * 0.01, 4, '#9c9c9c');
    },
    /* amas de feuilles : un bout de rameau feuillu, pour couvrir une couronne avec peu de cartes */
    amas: function (g, w, h, o) {
      o = o || {};
      var R = alea(o.graine || 21), n = o.n || 9, i, j, ombre;
      var feuille = function (x, y, ang, len, wid, ton, courbe) {
        g.save(); g.translate(x, y); g.rotate(ang);
        var v = Math.round(ton * 255); g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.strokeStyle = 'rgba(70,70,70,.45)'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(len * 0.25, -wid * 0.9 + courbe, len * 0.7, -wid * 0.7 + courbe * 2, len, courbe * 2.2);
        g.bezierCurveTo(len * 0.7, wid * 0.7 + courbe * 2, len * 0.25, wid * 0.9 + courbe, 0, 0); g.closePath(); g.fill(); g.stroke();
        g.strokeStyle = 'rgba(60,60,60,.35)'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.5, courbe, len, courbe * 2.2); g.stroke();
        g.restore();
      };
      for (i = 0; i < n; i++) {
        var t = i / n, a0 = -PI / 2 + (R.u() - 0.5) * 1.9, bx = w * (0.5 + (R.u() - 0.5) * 0.6), by = h * (0.97 - R.u() * 0.25), L = h * R.a(0.5, 0.78);
        ombre = 0.7 + 0.3 * t;
        if (o.type === 'compose') {          /* feuille composée : rachis et paires de folioles */
          var ex = bx + Math.cos(a0) * L, ey = by + Math.sin(a0) * L;
          g.strokeStyle = 'rgb(150,150,150)'; g.lineWidth = 3; g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo((bx + ex) / 2 + R.a(-8, 8), (by + ey) / 2, ex, ey); g.stroke();
          for (j = 1; j <= (o.paires || 4); j++) {
            var u = 0.25 + 0.7 * j / (o.paires || 4), px = bx + (ex - bx) * u, py = by + (ey - by) * u, fl = (o.fl || 40) * (1 - 0.35 * Math.abs(u - 0.6));
            feuille(px, py, a0 - 0.95, fl, fl * 0.3, ombre, 2); feuille(px, py, a0 + 0.95, fl, fl * 0.3, ombre * 0.92, -2);
          }
          feuille(ex, ey, a0, (o.fl || 40) * 0.95, (o.fl || 40) * 0.29, ombre, 0);
        } else if (o.type === 'faux') {       /* phyllodes en faucille */
          for (j = 0; j < 3; j++) feuille(bx + R.a(-12, 12), by - R.a(0, 30), a0 + R.a(-0.5, 0.5), L * R.a(0.55, 0.85), (o.lg || 9), ombre, R.s() * R.a(10, 22));
        } else {                              /* longues feuilles simples qui retombent */
          feuille(bx, by, a0, L, (o.lg || 15), ombre, R.s() * R.a(6, 20));
          if (R.u() < 0.6) feuille(bx + R.a(-10, 10), by, a0 + R.a(-0.3, 0.3), L * 0.8, (o.lg || 15), ombre * 0.95, R.s() * R.a(6, 20));
        }
      }
    },
    /* amas de fleurs à cinq pétales (flamboyant) */
    fleursAmas: function (g, w, h) {
      var R = alea(9), i, k;
      for (i = 0; i < 26; i++) {
        var x = w * R.a(0.1, 0.9), y = h * R.a(0.1, 0.9), r = R.a(13, 21), a0 = R.a(0, TAU);
        for (k = 0; k < 5; k++) {
          var a = a0 + k / 5 * TAU; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = k === 0 ? '#ffffff' : (i % 2 ? '#f0f0f0' : '#e2e2e2');
          g.beginPath(); g.ellipse(r * 0.55, 0, r * 0.6, r * 0.42, 0, 0, TAU); g.fill(); g.restore();
        }
        g.fillStyle = '#b8b8b8'; g.beginPath(); g.arc(x, y, r * 0.16, 0, TAU); g.fill();
      }
    },
    /* fleurs de flamboyant en couleurs : quatre pétales rouge orangé, un étendard crème tacheté de rouge, étamines longues */
    fleurFlam: function (g, w, h) {
      var R = alea(31), i, k, n = 15, rouges = ['#d8261a', '#e8381c', '#f0501e', '#cf2018'];
      g.lineCap = 'round';
      for (i = 0; i < n; i++) {
        var x = w * R.a(0.12, 0.88), y = h * R.a(0.12, 0.88), r = R.a(15, 23), a0 = R.a(0, TAU), c = rouges[i % 4];
        for (k = 0; k < 4; k++) {          /* pétales ondulés, un peu froissés */
          var a = a0 + (k + 0.5) / 5 * TAU + (k > 1 ? 0.35 : 0);
          g.save(); g.translate(x, y); g.rotate(a);
          g.fillStyle = rouges[(i + k) % 4]; g.strokeStyle = 'rgba(120,10,10,.55)'; g.lineWidth = 1;
          g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(r * 0.3, -r * 0.62, r * 0.95, -r * 0.55, r * 1.05, 0); g.bezierCurveTo(r * 0.95, r * 0.55, r * 0.3, r * 0.62, 0, 0); g.closePath(); g.fill(); g.stroke();
          g.strokeStyle = 'rgba(255,170,120,.5)'; g.beginPath(); g.moveTo(r * 0.1, 0); g.lineTo(r * 0.85, 0); g.stroke();
          g.restore();
        }
        g.save(); g.translate(x, y); g.rotate(a0 - 0.45);   /* étendard : base crème et jaune, taches rouges, bord rouge */
        g.fillStyle = '#fff4e4'; g.strokeStyle = '#c8281c'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(r * 0.3, -r * 0.8, r * 1.1, -r * 0.75, r * 1.12, 0); g.bezierCurveTo(r * 1.1, r * 0.75, r * 0.3, r * 0.8, 0, 0); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = '#f6b830'; g.beginPath(); g.ellipse(r * 0.32, 0, r * 0.3, r * 0.2, 0, 0, TAU); g.fill();
        g.fillStyle = '#c8281c';
        for (k = 0; k < 9; k++) { g.beginPath(); g.arc(r * R.a(0.4, 1.0), R.a(-0.4, 0.4) * r * 0.6, R.a(0.9, 1.9), 0, TAU); g.fill(); }
        g.restore();
        g.strokeStyle = '#d63a1c'; g.lineWidth = 1.1;            /* étamines qui dépassent */
        for (k = 0; k < 6; k++) {
          var sa = a0 + R.a(-0.8, 0.8) + PI, ln = r * R.a(1.0, 1.5), ex = x + Math.cos(sa) * ln, ey = y + Math.sin(sa) * ln;
          g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(sa + 0.5) * ln * 0.6, y + Math.sin(sa + 0.5) * ln * 0.6, ex, ey); g.stroke();
          g.fillStyle = '#5a1810'; g.beginPath(); g.arc(ex, ey, 1.6, 0, TAU); g.fill();
        }
      }
      for (i = 0; i < 5; i++) {                                   /* boutons verts à bout rouge */
        var bx = w * R.a(0.1, 0.9), by = h * R.a(0.1, 0.9);
        g.fillStyle = '#7ba84a'; g.beginPath(); g.ellipse(bx, by, 4.5, 7, R.a(0, PI), 0, TAU); g.fill();
        g.fillStyle = '#d8301c'; g.beginPath(); g.arc(bx, by - 4, 2.4, 0, TAU); g.fill();
      }
    },
    /* panicules de petites fleurs (letchi, manguier) : des axes qui se ramifient, chargés de minuscules fleurs */
    panicule: function (g, w, h) {
      var R = alea(7), i, k, m;
      for (i = 0; i < 5; i++) {
        var bx = w * (0.12 + i * 0.19), by = h * 0.98, top = h * R.a(0.12, 0.34), lean = R.a(-10, 10);
        g.strokeStyle = '#a4a4a4'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + lean, top); g.stroke();
        for (k = 0; k < 7; k++) {
          var u = 0.2 + 0.78 * k / 7, ax = bx + lean * u, ay = by - (by - top) * u, side = k % 2 ? 1 : -1, len = w * 0.12 * (1.15 - u * 0.75);
          g.strokeStyle = '#b0b0b0'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + side * len, ay - len * 0.55); g.stroke();
          for (m = 0; m < 6; m++) {
            var t = (m + 1) / 6, x = ax + side * len * t + R.a(-3, 3), y = ay - len * 0.55 * t + R.a(-3, 3), r = R.a(3.6, 6.4), gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 0.5, x, y, r);
            gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#cfcfcf'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
          }
        }
        for (m = 0; m < 9; m++) { var x2 = bx + lean + R.a(-9, 9), y2 = top + R.a(-6, 22), r2 = R.a(4, 7), g2 = g.createRadialGradient(x2 - r2 * 0.3, y2 - r2 * 0.3, 0.5, x2, y2, r2); g2.addColorStop(0, '#ffffff'); g2.addColorStop(1, '#cfcfcf'); g.fillStyle = g2; g.beginPath(); g.arc(x2, y2, r2, 0, TAU); g.fill(); }
      }
    },
    /* petites boules duveteuses (capitules du tamarin des Hauts) */
    pompons: function (g, w, h) {
      var R = alea(4), i;
      for (i = 0; i < 22; i++) {
        var x = w * R.a(0.1, 0.9), y = h * R.a(0.1, 0.9), r = R.a(10, 16), gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r);
        gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#d4d4d4'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      }
    },
    /* éventail du latanier */
    eventail: function (g, w, h) {
      var cx = w / 2, cy = h * 0.985, n = 38, i;
      var R = alea(5);
      for (i = 0; i < n; i++) {
        var a = -PI / 2 + (i / (n - 1) - 0.5) * PI * 1.1, L = h * (0.93 + R.a(-0.05, 0.05)) * (1 - 0.1 * Math.abs(i / (n - 1) - 0.5)), a2 = a + R.a(-0.02, 0.02);
        var fendu = L * 0.55;
        g.fillStyle = i % 2 ? '#e7e7e7' : '#f5f5f5';
        g.beginPath(); g.moveTo(cx, cy);
        g.lineTo(cx + Math.cos(a2 - 0.045) * L, cy + Math.sin(a2 - 0.045) * L);
        g.lineTo(cx + Math.cos(a2) * (L + 4), cy + Math.sin(a2) * (L + 4));
        g.lineTo(cx + Math.cos(a2 + 0.045) * L, cy + Math.sin(a2 + 0.045) * L);
        g.closePath(); g.fill();
        trait(g, cx + Math.cos(a2) * fendu * 0.3, cy + Math.sin(a2) * fendu * 0.3, cx + Math.cos(a2) * L * 0.97, cy + Math.sin(a2) * L * 0.97, 1.4, '#b9b9b9');
      }
    },
    /* pétale arrondi */
    petale: function (g, w, h, o) {
      o = o || {};
      var gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#d8d8d8'); gr.addColorStop(0.5, '#f8f8f8'); gr.addColorStop(1, '#ffffff');
      g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2, h * 0.99);
      g.bezierCurveTo(w * 0.05, h * 0.75, -w * 0.02, h * 0.2, w * 0.5, h * (o.pointe ? 0.0 : 0.04));
      g.bezierCurveTo(w * 1.02, h * 0.2, w * 0.95, h * 0.75, w / 2, h * 0.99); g.closePath(); g.fill();
      trait(g, w / 2, h * 0.95, w / 2, h * 0.2, 1.2, '#d0d0d0');
    },
    /* spathe de l'anthurium : cœur luisant */
    spathe: function (g, w, h) {
      var gr = g.createRadialGradient(w * 0.4, h * 0.4, 2, w / 2, h / 2, w * 0.6); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#d6d6d6');
      g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2, h * 0.97);
      g.bezierCurveTo(w * 0.15, h * 0.85, -w * 0.04, h * 0.4, w * 0.2, h * 0.14);
      g.bezierCurveTo(w * 0.34, -h * 0.02, w * 0.47, h * 0.04, w / 2, h * 0.1);
      g.bezierCurveTo(w * 0.53, h * 0.04, w * 0.66, -h * 0.02, w * 0.8, h * 0.14);
      g.bezierCurveTo(w * 1.04, h * 0.4, w * 0.85, h * 0.85, w / 2, h * 0.97); g.closePath(); g.fill();
      for (var i = 1; i < 6; i++) { var y = h * (0.9 - i * 0.12); trait(g, w / 2, y, w * 0.2, y - h * 0.07, 1.3, '#cacaca'); trait(g, w / 2, y, w * 0.8, y - h * 0.07, 1.3, '#cacaca'); }
    },
    /* rameaux fins et articulés qui retombent (filao) */
    aiguilles: function (g, w, h) {
      var R = alea(17), i, n = 48; g.lineCap = 'round';
      for (i = 0; i < n; i++) {
        var t = i / n, y = h * (0.98 - t * 0.95), side = i % 2 ? 1 : -1, ln = w * (0.2 + 0.28 * Math.sin(PI * Math.min(1, t + 0.12))) * R.a(0.8, 1.1);
        var ex = w / 2 + side * ln, ey = y - h * R.a(0.07, 0.13);
        g.strokeStyle = i % 3 ? '#e6e6e6' : '#f4f4f4'; g.lineWidth = R.a(5, 7);
        g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + side * ln * 0.55, y - h * 0.01, ex, ey); g.stroke();
        trait(g, w / 2 + side * ln * 0.5, y - h * 0.012, w / 2 + side * ln * 0.5, y + h * 0.012, 4, '#bdbdbd');
      }
      trait(g, w / 2, h, w / 2, h * 0.02, 3, '#adadad');
    },
    /* rameaux articulés du filao : un axe, des rameaux très fins qui retombent en voile, avec leurs nœuds */
    filaoPendant: function (g, w, h) {
      var R = alea(23), i, j, n = 54; g.lineCap = 'round';
      for (i = 0; i < n; i++) {
        var t = i / n, y = h * (0.98 - t * 0.94), side = i % 2 ? 1 : -1, ln = w * (0.16 + 0.3 * Math.sin(PI * Math.min(1, t + 0.1))) * R.a(0.7, 1.1);
        var ex = w / 2 + side * ln, ey = y + h * R.a(0.07, 0.15), cx = w / 2 + side * ln * 0.55, cy = y - h * 0.012;
        g.strokeStyle = i % 3 ? '#dcdcdc' : '#f2f2f2'; g.lineWidth = R.a(2.4, 3.6);
        g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(cx, cy, ex, ey); g.stroke();
        for (j = 1; j <= 3; j++) {            /* nœuds, comme les articles d'une prêle */
          var u = j / 4, nx = (1 - u) * (1 - u) * w / 2 + 2 * u * (1 - u) * cx + u * u * ex, ny = (1 - u) * (1 - u) * y + 2 * u * (1 - u) * cy + u * u * ey;
          trait(g, nx - 2.2, ny, nx + 2.2, ny, 1.4, '#9a9a9a');
        }
        if (i % 2 === 0) { g.strokeStyle = '#e6e6e6'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(ex - side * ln * 0.3, ey - h * 0.02); g.quadraticCurveTo(ex, ey + h * 0.03, ex + side * ln * 0.12, ey + h * 0.1); g.stroke(); }
      }
      trait(g, w / 2, h, w / 2, h * 0.02, 3.5, '#a8a8a8');
    },
    /* touffe d'herbe */
    herbe: function (g, w, h) {
      var R = alea(3), i; g.lineCap = 'round';
      for (i = 0; i < 16; i++) {
        var x0 = w * R.a(0.3, 0.7), x1 = x0 + w * R.a(-0.35, 0.35), top = h * R.a(0.05, 0.6), cx = x0 + (x1 - x0) * 0.2;
        g.strokeStyle = i % 3 ? '#e2e2e2' : '#f6f6f6'; g.lineWidth = R.a(3, 6);
        g.beginPath(); g.moveTo(x0, h); g.quadraticCurveTo(cx, h * 0.5, x1, top); g.stroke();
      }
    }
  };
  var DIM = { panicule: [256, 256], fleursAmas: [256, 256], fleurFlam: [256, 256], pompons: [256, 256], amas: [256, 256], limbe: [128, 256], coeur: [128, 128], lobee: [128, 128], sabre: [64, 512], banane: [256, 512], penne: [256, 512], bipenne: [256, 512], eventail: [512, 512], petale: [64, 96], spathe: [128, 128], herbe: [128, 128], aiguilles: [256, 512], filaoPendant: [256, 512] };
  var VARIANTES = {
    limbeLarge: ['limbe', { pm: 0.5, pw: 1.0, nerv: 6, lo: 0.1 }], limbeFin: ['limbe', { pm: 0.62, pw: 0.62, nerv: 9, lo: 0.2 }],
    limbeRonde: ['limbe', { pm: 0.4, pw: 1.05, nerv: 5, lo: 0.12 }],
    penneDense: ['penne', { n: 46, lw: 6.5 }], fin: ['bipenne', { np: 12, nj: 12, rect: true, pinn: 16, lw: 6.5 }], finFlam: ['bipenne', { np: 17, nj: 14, rect: true, pinn: 12, lw: 4.2 }],
    pointue: ['petale', { pointe: true }],
    amasLetchi: ['amas', { type: 'compose', n: 9, paires: 4, fl: 46, graine: 3 }], amasManguier: ['amas', { type: 'lance', n: 12, lg: 14, graine: 8 }],
    sabreLisse: ['sabre', { dents: false }], limbeBadamier: ['limbe', { pm: 0.46, pw: 1.1, nerv: 11, lo: 0.1 }],
    amasTan: ['amas', { type: 'compose', n: 11, paires: 3, fl: 34, graine: 19 }], bipenneSoie: ['bipenne', { np: 16, nj: 9, pinn: 15, lw: 5.5 }],
    amasTamarin: ['amas', { type: 'faux', n: 11, lg: 8, graine: 5 }], amasPetit: ['amas', { type: 'compose', n: 11, paires: 5, fl: 30, graine: 12 }]
  };
  /* Les pixels transparents d'un canvas sont noirs : ils noircissent les feuilles de loin (mipmaps).
     On recopie donc la couleur moyenne de la feuille dans les pixels transparents, et on garde l'alpha à part. */
  function versTexture(T, c) {
    var w = c.width, h = c.height, id = c.getContext('2d').getImageData(0, 0, w, h), d = id.data, n = w * h, i, r = 0, g = 0, b = 0, m = 0;
    for (i = 0; i < n; i++) if (d[i * 4 + 3] > 200) { r += d[i * 4]; g += d[i * 4 + 1]; b += d[i * 4 + 2]; m++; }
    if (m) { r = Math.round(r / m); g = Math.round(g / m); b = Math.round(b / m); } else { r = g = b = 220; }
    var out = new Uint8Array(n * 4), x, y;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      var si = ((h - 1 - y) * w + x) * 4, di = (y * w + x) * 4, a = d[si + 3];
      if (a > 200) { out[di] = d[si]; out[di + 1] = d[si + 1]; out[di + 2] = d[si + 2]; }
      else if (a > 0) { var k = a / 200; out[di] = d[si] * k + r * (1 - k); out[di + 1] = d[si + 1] * k + g * (1 - k); out[di + 2] = d[si + 2] * k + b * (1 - k); }
      else { out[di] = r; out[di + 1] = g; out[di + 2] = b; }
      out[di + 3] = a;
    }
    var tex = new T.DataTexture(out, w, h, T.RGBAFormat);
    tex.colorSpace = T.SRGBColorSpace; tex.generateMipmaps = true; tex.minFilter = T.LinearMipmapLinearFilter; tex.magFilter = T.LinearFilter;
    tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping; tex.anisotropy = 8; tex.needsUpdate = true;
    return tex;
  }
  function fabriquerTexture(T, nom) {
    var v = VARIANTES[nom], base = v ? v[0] : nom, opt = v ? v[1] : null, d = DIM[base] || [128, 128];
    var c = toile(d[0], d[1]); if (!c) return null;
    var g = c.getContext('2d', { willReadFrequently: true }); DESSINS[base](g, d[0], d[1], opt);
    return versTexture(T, c);
  }

  /* ------------------------------------------------------------------ fabrication de la structure */
  /* branche récursive : tronc, branches, rameaux, puis feuillage au bout */
  function branche(ctx, P, pos, dir, len, r0, niveau) {
    var R = ctx.R, segs = 4 + ctx.q * 2 + (niveau === 0 ? 3 : 0), pts = [pos], rad = [r0], d = norm(dir), i;
    for (i = 1; i <= segs; i++) {
      var t = i / segs;
      d = norm(add(d, [R.a(-1, 1) * P.tortu, R.a(-0.6, 0.6) * P.tortu + P.photo * (niveau ? 0.5 : 1) - P.grav * t * (niveau ? 1 : 0.3), R.a(-1, 1) * P.tortu]));
      pts.push(add(pts[i - 1], mul(d, len / segs))); rad.push(Math.max(r0 * (1 - t * 0.88), ctx.H * 0.0025));
    }
    tube(ctx, ctx.geo('ecorce'), pts, rad, ctx.cotes, function (t) { return bruitCouleur(melange(P.bois, P.bois2 || P.bois, t), R, 0.06); }, { bruit: true });
    if (niveau < P.niveaux && (ctx.ramMax == null || niveau < ctx.ramMax)) {
      var nb = P.enfants[niveau] + (R.u() < 0.4 ? 1 : 0), j;
      for (j = 0; j < nb; j++) {
        var idx = Math.min(segs, Math.floor(segs * (0.35 + 0.65 * (j + R.u() * 0.5) / nb)) + 0), cd = norm(sub(pts[Math.min(segs, idx + 1)], pts[Math.max(0, idx - 1)]));
        var ax = perp(cd); ax = tourne(ax, cd, R.a(0, TAU));
        var ang = P.ouvre * R.a(0.7, 1.25), nd = tourne(cd, ax, ang);
        branche(ctx, P, pts[idx], nd, len * P.reduit * R.a(0.8, 1.1), Math.max(rad[idx] * 0.62, ctx.H * 0.003), niveau + 1);
      }
      if (P.prolonge !== false) branche(ctx, P, pts[segs], d, len * P.reduit * 0.7, rad[segs] * 0.8 + ctx.H * 0.002, niveau + 1);
    } else {
      touffe(ctx, P, pts, d);
    }
  }
  function touffe(ctx, P, pts, d) {
    var R = ctx.R, F = P.feuille, n = Math.max(2, Math.round(F.n * ctx.qf)), i, G = ctx.geo('feuille', F.tex);
    var n0 = pts.length;
    ctx.ancres.push({ p: pts[n0 - 1], d: d, k: ctx.ancres.length });
    for (i = 0; i < n; i++) {
      var pp = pts[Math.max(0, n0 - 1 - Math.floor(R.u() * Math.min(3, n0 - 1)))];
      var out = norm(sub(pp, ctx.centre)), dir = norm(add(add(mul(d, F.suit || 0.5), mul(out, 0.7)), [R.a(-0.6, 0.6), R.a(-0.35, 0.6) + (F.haut || 0), R.a(-0.6, 0.6)]));
      var jeune = R.u() < (F.jeunes || 0), c = jeune ? F.jeune : bruitCouleur(F.col, R, 0.14);
      var L = F.L * R.a(0.75, 1.25), W = F.W * R.a(0.8, 1.2), base = F.amas ? sub(pp, mul(dir, L * 0.45)) : pp;
      lame(ctx, G, base, dir, L, W, { col: c, col2: jeune ? F.jeune : (F.col2 || F.col), segs: F.segs || 2, courbe: F.courbe, centre: ctx.centre, melangeN: F.melN, tourne: R.a(0, TAU), pli: F.pli });
    }
  }


  /* carte de fleurs posée sur le dessus d'une couronne */
  function carteFleurs(ctx, G, pos, r, o) {
    var out = norm(sub(pos, ctx.centre)), dir = norm(add(mul(out, 0.6), [r.a(-0.4, 0.4), r.a(0.5, 1.1), r.a(-0.4, 0.4)])), L = o.L * r.a(0.8, 1.2);
    lame(ctx, G, sub(pos, mul(dir, L * 0.4)), dir, L, L, { col: bruitCouleur(o.col, r, 0.1), col2: o.col2 || o.col, segs: 1, courbe: 0.1, centre: ctx.centre, melangeN: 0.6, tourne: r.a(0, TAU), amp: ctx.H * 0.02 });
  }

  /* arbre à couronne (letchi, manguier, tamarin, flamboyant) */
  function arbreCouronne(ctx, P) {
    var R = ctx.R, H = ctx.H, i, nb = P.primaires;
    var hT = H * P.tronc, rT = H * P.rayonTronc;
    var pts = [], rad = [], n = 7 + ctx.q * 2, d = [0, 1, 0], pos = [0, 0, 0];
    pts.push(pos);
    for (i = 1; i <= n; i++) { d = norm([d[0] + R.a(-1, 1) * P.tortuTronc, 1, d[2] + R.a(-1, 1) * P.tortuTronc]); pos = add(pos, mul(d, hT / n)); pts.push(pos); }
    for (i = 0; i <= n; i++) { var t = i / n; rad.push(rT * (1 + (1 - t) * 0.35 * Math.pow(1 - t, 3) * 4) * (1 - t * 0.35)); }
    ctx.centre = [0, hT + H * P.centreCouronne, 0];
    tube(ctx, ctx.geo('ecorce'), pts, rad, ctx.cotes + 2, function (t) { return bruitCouleur(melange(P.bois, P.bois2 || P.bois, t), R, 0.05); }, { bruit: true, uvy: 4 });
    var top = pts[n];
    for (i = 0; i < nb; i++) {
      var az = (i / nb) * TAU + R.a(-0.4, 0.4), el = P.elevation * R.a(0.8, 1.2);
      var dir = norm([Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)]);
      var base = melange(pts[n - 1], top, R.u());
      branche(ctx, P, base, dir, H * P.longueur * R.a(0.8, 1.15), rT * P.rayonPrimaire * R.a(0.85, 1.1), 0);
    }
  }

  /* palmier à feuilles pennées */
  function palmier(ctx, P) {
    var R = ctx.R, H = ctx.H, n = 14 + ctx.q * 6, i, hT = H * P.tronc, pts = [], rad = [];
    var pen = P.pente, az0 = R.a(0, TAU);
    for (i = 0; i <= n; i++) {
      var t = i / n; pts.push([Math.cos(az0) * pen * hT * t * t, hT * t, Math.sin(az0) * pen * hT * t * t]);
      rad.push(H * P.rayon * (1 + 0.45 * Math.pow(1 - t, 6) - 0.12 * t) * (P.renfle ? 1 + P.renfle * Math.sin(PI * t) : 1));
    }
    tube(ctx, ctx.geo('ecorce'), pts, rad, ctx.cotes + 2, function (t) { return melange(P.bois, P.bois2, t); }, { bruit: true, anneaux: P.anneaux, uvy: 6 });
    var top = pts[n], base = top;
    ctx.centre = add(top, [0, H * 0.04, 0]);
    if (P.gaine) {  /* gaine colorée du sommet (palmiste rouge) */
      var gp = [], gr = [], k, gl = H * P.gaine;
      for (k = 0; k <= 5; k++) { var u = k / 5; gp.push(add(top, [0, gl * u, 0])); gr.push(H * P.rayon * (1.05 + 0.35 * Math.sin(u * 2.4) - 0.18 * u)); }
      tube(ctx, ctx.geo('ecorce'), gp, gr, ctx.cotes + 2, function (t) { return melange(P.gaineCol, P.gaineCol2, t); }, { bruit: true });
      base = gp[5];
    }
    ctx.ancres.push({ p: add(top, [0, -H * 0.01, 0]), d: [0, -1, 0], k: 0, base: top, haut: base });
    var nf = P.palmes + ctx.q * 3, G = ctx.geo('feuille', P.tex), Gp = ctx.geo('ecorce');
    if (ctx.fin != null && ctx.fin < 1) nf = Math.max(4, Math.round(nf * ctx.fin));
    for (i = 0; i < nf; i++) {
      var t2 = i / nf, az = i * 2.399963 + az0, haut = 1 - t2;           /* les jeunes palmes montent, les anciennes pendent */
      var el = P.elevMin + (P.elevMax - P.elevMin) * haut * haut, dir = norm([Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)]);
      var pl = H * P.longPalme * R.a(0.85, 1.1);
      var c = bruitCouleur(P.col, R, 0.08);
      if (P.eventail) {
        var pet = [], pr = [], pd = dir, pp = base, m;
        for (m = 0; m <= 4; m++) { pet.push(pp); pr.push(H * 0.012 * (1 - m * 0.08)); pd = norm(add(pd, [0, -0.1, 0])); pp = add(pp, mul(pd, pl * 0.55 / 4)); }
        tube(ctx, Gp, pet, pr, 5, function () { return P.petiole; }, {});
        eventail(ctx, G, pet[4], norm(add(pd, [0, 0.15, 0])), pl * 0.62, { col: c, col2: P.col2, sag: 0.12 });
      } else {
        lame(ctx, G, base, dir, pl, pl * P.largeur, { col: c, col2: P.col2 || c, segs: 7, courbe: P.courbe * (0.5 + t2 * 0.9), centre: ctx.centre, melangeN: 0.35, pli: P.pli || 0.3, courbeExp: true, tourne: 0 });
      }
    }
    if (P.pointeCoeur) { /* jeune palme non ouverte */
      lame(ctx, ctx.geo('feuille', P.tex), base, [0, 1, 0.05], H * P.longPalme * 0.4, H * 0.01, { col: P.col2 || P.col, segs: 2, courbe: 0 });
    }
  }

  /* rosette de lames (vacoa, choca) autour d'un point */
  function rosette(ctx, G, pos, nb, L, W, o) {
    var R = ctx.R, i;
    if (ctx.fin != null && ctx.fin < 1) nb = Math.max(4, Math.round(nb * ctx.fin));
    for (i = 0; i < nb; i++) {
      var t = i / nb, az = i * 2.399963 + (o.az || 0), el = o.elMax - (o.elMax - o.elMin) * Math.pow(t, 0.9);
      var dir = norm([Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)]);
      lame(ctx, G, pos, dir, L * R.a(0.85, 1.1) * (o.court ? 0.55 + 0.45 * t : 1), W, { col: bruitCouleur(o.col, R, 0.07), col2: o.col2 || o.col, segs: 6, courbe: o.courbe, pli: o.pli, centre: o.centre, melangeN: o.melN != null ? o.melN : 0.25, courbeExp: true });
    }
  }

  /* inflorescence ou régime qui pend sous la couronne d'un palmier : tiges fines portant des fleurs ou des baies */
  function regimePalmier(ctx, a, r, o) {
    var G = ctx.geo(o.mat || 'fruit'), H = ctx.H, k, j, out = [], nb = o.nb, nbb = Math.round(o.baies * (0.55 + 0.45 * ctx.qf));
    for (k = 0; k < nb; k++) {
      if (ctx.manque[k]) continue;
      var az = k / nb * TAU + r.a(0, 1), c = Math.cos(az), s = Math.sin(az), o0 = add(a.base, [c * H * 0.015, H * 0.01, s * H * 0.015]);
      var pts = [o0, add(o0, [c * H * o.sortie * 0.5, -H * o.long * 0.3, s * H * o.sortie * 0.5]), add(o0, [c * H * o.sortie, -H * o.long, s * H * o.sortie])];
      tube(ctx, G, pts, [H * o.ep, H * o.ep * 0.85, H * o.ep * 0.5], 4, function () { return o.tige; }, { k: H * 0.01 });
      for (j = 0; j < nbb; j++) {
        var u = r.a(0.12, 1), p = melange(melange(pts[0], pts[1], Math.min(1, u * 2)), pts[2], Math.max(0, u * 2 - 1));
        var col = bruitCouleur(r.u() < o.p2 ? o.col2 : o.col, r, 0.18), e = H * o.etal;
        boule(ctx, G, add(p, [r.a(-e, e), r.a(-e * 0.6, e * 0.6), r.a(-e, e)]), H * o.rb, H * o.rb, H * o.rb, col, { k: H * 0.01 });
      }
      out.push({ i: k, p: pts[2] });
    }
    return out;
  }

  /* ------------------------------------------------------------------ les espèces */
  var ESPECES = {};
  function espece(id, f) { f.id = id; ESPECES[id] = f; }

  espece('letchi', {
    nom: 'Letchi', latin: 'Litchi chinensis', famille: 'Sapindacées', type: 'arbre fruitier', H: 8, origine: 'Introduit (sud de la Chine)', controle: 'general',
    fiche: 'Couronne ronde et très dense, feuilles luisantes. Les fruits rouges à peau granuleuse pendent en grappes.',
    construire: function (ctx) {
      arbreCouronne(ctx, { tronc: 0.2, rayonTronc: 0.04, tortuTronc: 0.05, primaires: 5, elevation: 0.95, longueur: 0.42, rayonPrimaire: 0.62, niveaux: 2, enfants: [3, 4], ouvre: 0.7, reduit: 0.62, tortu: 0.28, photo: 0.18, grav: 0.25, centreCouronne: 0.38, bois: hex('#6a5040'), bois2: hex('#8a7058'),
        feuille: { tex: 'amasLetchi', amas: true, L: 1.35, W: 1.35, n: 6, col: hex('#2f8f3a'), col2: hex('#74bd4c'), jeune: hex('#c4623a'), jeunes: 0.12, courbe: 0.25, suit: 0.7, melN: 0.75, segs: 2 } });
    },
    decor: function (ctx, e) {
      var Gf = ctx.geo('fleur', 'panicule'), G = ctx.geo('fruit');
      if (e.fleurs) ctx.pourAncres(function (a, i, r) {
        if (r.u() > (e.fruits ? 0.45 : 0.92)) return;
        carteFleurs(ctx, Gf, a.p, r, { L: 1.7, col: hex('#ece6a2'), col2: hex('#fffbe0') }); carteFleurs(ctx, Gf, a.p, r, { L: 1.3, col: hex('#f2ecb4'), col2: hex('#e2dc90') });
      });
      if (e.fruits) ctx.pourAncres(function (a, i, r) {
        if (r.u() > 0.92) return;
        var nb = r.i(10, 16), j, ou = norm(sub(a.p, ctx.centre)), c = add(add(a.p, mul(ou, ctx.H * 0.035)), [0, -ctx.H * 0.03, 0]);
        tube(ctx, G, [add(a.p, [0, ctx.H * 0.01, 0]), c], [0.008, 0.008], 4, function () { return hex('#7a5a36'); }, { k: ctx.H * 0.02 });
        for (j = 0; j < nb; j++) { var q = add(c, [r.a(-0.22, 0.22), r.a(-0.24, 0.04), r.a(-0.22, 0.22)]); boule(ctx, G, q, 0.11, 0.12, 0.11, bruitCouleur(hex('#e0242e'), r, 0.14), { col2: hex('#a8141c'), bosses: 0.22, R: r, k: ctx.H * 0.02 }); }
        ctx.fruitsPos.push({ i: i, p: c, couleur: '#d8222c' });
      });
    }
  });

  espece('manguier', {
    nom: 'Manguier', latin: 'Mangifera indica', famille: 'Anacardiacées', type: 'arbre fruitier', H: 14, origine: 'Introduit (Asie du Sud)', controle: 'general',
    fiche: 'Grand arbre à la couronne sombre et dense. Les mangues pendent au bout de longs pédoncules.',
    construire: function (ctx) {
      arbreCouronne(ctx, { tronc: 0.22, rayonTronc: 0.04, tortuTronc: 0.04, primaires: 5, elevation: 0.85, longueur: 0.4, rayonPrimaire: 0.6, niveaux: 2, enfants: [3, 4], ouvre: 0.72, reduit: 0.64, tortu: 0.25, photo: 0.16, grav: 0.3, centreCouronne: 0.34, bois: hex('#65503f'), bois2: hex('#85705a'),
        feuille: { tex: 'amasManguier', amas: true, L: 1.9, W: 1.6, n: 6, col: hex('#2f8a3a'), col2: hex('#6cb24a'), jeune: hex('#b8503c'), jeunes: 0.1, courbe: 0.35, suit: 0.6, melN: 0.75, segs: 2 } });
    },
    decor: function (ctx, e) {
      var Gf = ctx.geo('fleur', 'panicule'), G = ctx.geo('fruit');
      if (e.fleurs) ctx.pourAncres(function (a, i, r) {
        if (r.u() > (e.fruits ? 0.45 : 0.9)) return;
        carteFleurs(ctx, Gf, a.p, r, { L: 1.9, col: hex('#f2c878'), col2: hex('#f4a888') }); carteFleurs(ctx, Gf, a.p, r, { L: 1.4, col: hex('#f6dc98'), col2: hex('#ee8e72') });
      });
      if (e.fruits) ctx.pourAncres(function (a, i, r) {
        if (r.u() > 0.9) return;
        var nb = r.i(1, 3), n, ou = norm(sub(a.p, ctx.centre));
        for (n = 0; n < nb; n++) {
          var L = r.a(0.35, 0.7), top = add(a.p, mul(ou, ctx.H * 0.03)), bot = add(top, [r.a(-0.2, 0.2), -L, r.a(-0.2, 0.2)]), c = add(bot, [0, -0.13, 0]);
          tube(ctx, G, [top, bot], [0.01, 0.008], 4, function () { return hex('#6b5a3c'); }, { k: ctx.H * 0.02 });
          var mur = r.u(); boule(ctx, G, c, 0.12, 0.17, 0.105, melange(hex('#6aa83a'), hex('#f2b02a'), mur), { col2: melange(hex('#58963a'), hex('#e0452a'), mur), k: ctx.H * 0.02, axe: [0.2, 1, 0] });
          ctx.fruitsPos.push({ i: i, p: c, couleur: mur > 0.5 ? '#f2b02a' : '#6aa83a' });
        }
      });
    }
  });

  espece('tamarin', {
    nom: 'Tamarin des Hauts', latin: 'Acacia heterophylla', famille: 'Fabacées', type: 'arbre endémique de montagne', H: 14, origine: 'Endémique de La Réunion', controle: 'recherche',
    creole: 'Tamarin des Hauts',
    fiche: 'Arbre des forêts de montagne, à la couronne aplatie. Ses fleurs sont de petites boules jaune pâle (capitules).',
    construire: function (ctx) {
      arbreCouronne(ctx, { tronc: 0.42, rayonTronc: 0.034, tortuTronc: 0.04, primaires: 6, elevation: 0.55, longueur: 0.4, rayonPrimaire: 0.55, niveaux: 2, enfants: [3, 3], ouvre: 0.6, reduit: 0.66, tortu: 0.32, photo: 0.04, grav: 0.12, centreCouronne: 0.25, bois: hex('#7a604b'), bois2: hex('#9c8268'),
        feuille: { tex: 'amasTamarin', amas: true, L: 1.7, W: 1.7, n: 8, col: hex('#5a9a48'), col2: hex('#9cc668'), jeune: hex('#b8d47a'), jeunes: 0.2, courbe: 0.15, suit: 0.9, haut: 0.1, melN: 0.55, segs: 2 } });
    },
    decor: function (ctx, e) {
      if (!e.fleurs) return;
      var G = ctx.geo('fleur', 'pompons');
      ctx.pourAncres(function (a, i, r) {
        if (r.u() > 0.95) return;
        carteFleurs(ctx, G, a.p, r, { L: 2.4, col: hex('#f2d447'), col2: hex('#fff0a0') }); carteFleurs(ctx, G, a.p, r, { L: 1.9, col: hex('#f6dc5a'), col2: hex('#ffe680') }); carteFleurs(ctx, G, a.p, r, { L: 1.4, col: hex('#eecb3a'), col2: hex('#fff4b0') });
      });
    }
  });

  espece('flamboyant', {
    nom: 'Flamboyant', latin: 'Delonix regia', famille: 'Fabacées', type: 'arbre d\'ornement', H: 11, origine: 'Originaire de Madagascar', controle: 'general',
    fiche: 'Tronc court et épais qui se divise bas en grosses branches étalées : la couronne en parasol est plus large que haute. Feuilles très fines en plumes, fleurs rouge orangé dont un pétale crème tacheté, gousses brunes longues et plates.',
    construire: function (ctx) {
      /* pied évasé, fourche basse, branches maîtresses presque horizontales qui se ramifient en réseau visible sous le feuillage léger */
      arbreCouronne(ctx, { tronc: 0.24, rayonTronc: 0.052, tortuTronc: 0.07, primaires: 6, elevation: 0.4, longueur: 0.78, rayonPrimaire: 0.5, niveaux: 3, enfants: [3, 3, 2], ouvre: 0.58, reduit: 0.58, tortu: 0.34, photo: 0.07, grav: 0.07, centreCouronne: 0.2, bois: hex('#6f6256'), bois2: hex('#9b8d7c'),
        feuille: { tex: 'finFlam', amas: true, L: 2.1, W: 1.2, n: 7, col: hex('#3d8a2a'), col2: hex('#6cb03c'), jeunes: 0.1, jeune: hex('#8cc654'), courbe: 0.55, suit: 0.9, haut: 0.15, melN: 0.55, segs: 3 } });
    },
    decor: function (ctx, e) {
      var G = ctx.geo('fleur', 'fleurFlam'), Gf = ctx.geo('fruit'), tons = [hex('#ffffff'), hex('#ffeadf'), hex('#ffd8c6'), hex('#fff4ec')];
      if (e.fleurs) ctx.pourAncres(function (a, i, r) {   /* le dessus de la couronne est couvert de fleurs, le dessous reste vert */
        var L = [2.6, 2.1, 1.7, 1.3], k;
        for (k = 0; k < 4; k++) carteFleurs(ctx, G, a.p, r, { L: L[k], col: tons[(i + k) % 4], col2: tons[(i + k + 1) % 4] });
      });
      if (e.fruits) ctx.pourAncres(function (a, i, r) {   /* gousses plates, brun foncé, qui pendent par grappes */
        if (r.u() > 0.5) return; var L = r.a(0.9, 1.5), bas = add(a.p, [r.a(-0.2, 0.2), -L, r.a(-0.1, 0.1)]);
        tube(ctx, Gf, [a.p, melange(a.p, bas, 0.5), bas], [0.04, 0.05, 0.035], 5, function () { return hex('#3b2518'); }, { k: ctx.H * 0.02 });
        ctx.fruitsPos.push({ i: i, p: bas, couleur: '#3b2518' });
      });
    }
  });

  espece('palmiste', {
    nom: 'Palmiste rouge', latin: 'Acanthophoenix rubra', famille: 'Arécacées', type: 'palmier', H: 12, origine: 'Endémique des Mascareignes', controle: 'recherche', creole: 'Palmiste rouge',
    fiche: 'Palmier élancé au stipe annelé, au sommet rougeâtre. Ses fruits sont noirs.',
    construire: function (ctx) {
      palmier(ctx, { tronc: 0.8, rayon: 0.022, pente: 0.04, renfle: 0.2, anneaux: 0.04, bois: hex('#a49c8e'), bois2: hex('#8c8374'), gaine: 0.1, gaineCol: hex('#b44a2c'), gaineCol2: hex('#7c3f2d'), palmes: 15, elevMin: -0.25, elevMax: 1.25, longPalme: 0.36, largeur: 0.36, courbe: 1.15, tex: 'penneDense', col: hex('#3f9a38'), col2: hex('#6cba4c'), pointeCoeur: true });
    },
    decor: function (ctx, e) {
      var a = ctx.ancres[0], res;
      if (e.fleurs) regimePalmier(ctx, a, ctx.RA(5), { mat: 'fleur', nb: 7, sortie: 0.06, long: 0.12, ep: 0.0022, tige: hex('#d0c090'), baies: 60, rb: 0.0055, etal: 0.011, col: hex('#f3e8b0'), col2: hex('#e8c89a'), p2: 0.3 });
      if (e.fruits) { res = regimePalmier(ctx, a, ctx.RA(0), { nb: 7, sortie: 0.05, long: 0.11, ep: 0.0026, tige: hex('#c03a2a'), baies: 56, rb: 0.0072, etal: 0.011, col: hex('#161018'), col2: hex('#b02228'), p2: 0.3 }); res.forEach(function (f) { ctx.fruitsPos.push({ i: f.i, p: f.p, couleur: '#1a1416' }); }); }
    }
  });

  espece('latanier', {
    nom: 'Latanier rouge', latin: 'Latania lontaroides', famille: 'Arécacées', type: 'palmier en éventail', H: 7, origine: 'Endémique de La Réunion', controle: 'recherche', creole: 'Latanier rouge',
    fiche: 'Palmier à grandes feuilles en éventail, bleu-vert, portées par des pétioles rouges. Il est en danger critique d\'extinction.',
    construire: function (ctx) {
      palmier(ctx, { tronc: 0.55, rayon: 0.034, pente: 0.03, renfle: 0.1, anneaux: 0.02, bois: hex('#b0aa9c'), bois2: hex('#928b7c'), palmes: 12, elevMin: 0.15, elevMax: 1.05, longPalme: 0.45, eventail: true, petiole: hex('#9b3f23'), tex: 'eventail', col: hex('#4a9a7e'), col2: hex('#78b898') });
    },
    decor: function (ctx, e) {
      var a = ctx.ancres[0], res;
      if (e.fleurs) regimePalmier(ctx, a, ctx.RA(5), { mat: 'fleur', nb: 6, sortie: 0.08, long: 0.13, ep: 0.003, tige: hex('#d8c490'), baies: 50, rb: 0.0062, etal: 0.014, col: hex('#f6e48a'), col2: hex('#f0cf6a'), p2: 0.35 });
      if (e.fruits) { res = regimePalmier(ctx, a, ctx.RA(0), { nb: 6, sortie: 0.08, long: 0.14, ep: 0.0034, tige: hex('#8a4a2a'), baies: 36, rb: 0.011, etal: 0.015, col: hex('#6a3420'), col2: hex('#a8602e'), p2: 0.35 }); res.forEach(function (f) { ctx.fruitsPos.push({ i: f.i, p: f.p, couleur: '#6a3420' }); }); }
    }
  });

  espece('cocotier', {
    nom: 'Cocotier', latin: 'Cocos nucifera', famille: 'Arécacées', type: 'palmier', H: 14, origine: 'Introduit (régions tropicales)', controle: 'general',
    fiche: 'Palmier penché de bord de mer, aux palmes longues et arquées. Les noix de coco sont groupées sous la couronne.',
    construire: function (ctx) {
      palmier(ctx, { tronc: 0.88, rayon: 0.019, pente: 0.3, renfle: 0.08, anneaux: 0.05, bois: hex('#b09c82'), bois2: hex('#8f7e66'), palmes: 18, elevMin: -0.3, elevMax: 1.2, longPalme: 0.34, largeur: 0.38, courbe: 1.0, tex: 'penneDense', col: hex('#5eaa3a'), col2: hex('#9ad04e') });
    },
    decor: function (ctx, e) {
      var G = ctx.geo('fruit'), a = ctx.ancres[0], r = ctx.RA(0), k;
      if (e.fleurs) regimePalmier(ctx, a, ctx.RA(5), { mat: 'fleur', nb: 6, sortie: 0.05, long: 0.1, ep: 0.0022, tige: hex('#d8c898'), baies: 56, rb: 0.0042, etal: 0.009, col: hex('#f6ecb8'), col2: hex('#e8d890'), p2: 0.3 });
      if (e.fruits) for (k = 0; k < 14; k++) {
        if (ctx.manque[k]) continue;
        var p = add(a.base, [r.a(-0.7, 0.7), r.a(-1.1, -0.2), r.a(-0.7, 0.7)]), m = r.u(), c1 = m < 0.5 ? hex('#7fae3a') : m < 0.8 ? hex('#cdb23a') : hex('#8a5a2a'), c2 = m < 0.5 ? hex('#a4c84a') : m < 0.8 ? hex('#d99a2e') : hex('#6a4220');
        boule(ctx, G, p, 0.3, 0.36, 0.3, bruitCouleur(c1, r, 0.12), { col2: c2, k: ctx.H * 0.01 }); ctx.fruitsPos.push({ i: k, p: p, couleur: m < 0.5 ? '#7fae3a' : m < 0.8 ? '#cdb23a' : '#8a5a2a' });
      }
    }
  });

  espece('vacoa', {
    nom: 'Vacoa', latin: 'Pandanus utilis', famille: 'Pandanacées', type: 'arbre à racines aériennes', H: 6, origine: 'Origine incertaine', controle: 'recherche', creole: 'Vacoa',
    fiche: 'Tronc appuyé sur des racines aériennes en faisceau, longues feuilles en ruban à bords épineux. Ses feuilles servent à tresser. Brise-vent des champs et tuteur de la vanille.',
    construire: function (ctx) {
      var R = ctx.R, H = ctx.H, i, G = ctx.geo('ecorce'), Gf = ctx.geo('feuille', 'sabre');
      ctx.centre = [0, H * 0.7, 0];
      /* racines aériennes en faisceau pyramidal */
      for (i = 0; i < 11; i++) {
        var az = i / 11 * TAU + R.a(-0.2, 0.2), h0 = H * R.a(0.18, 0.4), out = H * R.a(0.07, 0.13), pts = [];
        var k; for (k = 0; k <= 5; k++) { var t = k / 5; pts.push([Math.cos(az) * (out * t + H * 0.008 * (1 - t)), h0 * (1 - t), Math.sin(az) * (out * t + H * 0.008 * (1 - t))]); }
        tube(ctx, G, pts, [H * 0.004, H * 0.006, H * 0.008, H * 0.009, H * 0.0095, H * 0.0085], 5, function (t) { return melange(hex('#7a5a40'), hex('#5a4030'), t); }, { k: 0 });
      }
      /* tronc et branches qui se divisent en deux */
      var tops = [];
      (function etage(pos, dir, len, r0, niv) {
        var pts = [pos], rad = [r0], d = dir, n = 6, j;
        for (j = 1; j <= n; j++) { d = norm(add(d, [R.a(-0.1, 0.1), 0.02, R.a(-0.1, 0.1)])); pts.push(add(pts[j - 1], mul(d, len / n))); rad.push(r0 * (1 - 0.18 * j / n)); }
        tube(ctx, G, pts, rad, ctx.cotes + 1, function (t) { return melange(hex('#6a5a4a'), hex('#8a7a68'), t); }, { bruit: true, anneaux: 0.06, uvy: 5 });
        var end = pts[n];
        if (niv < 2) { var nb = niv === 0 ? R.i(2, 3) : 2, m; for (m = 0; m < nb; m++) { var ax = perp(d); ax = tourne(ax, d, R.a(0, TAU)); etage(end, tourne(d, ax, R.a(0.45, 0.8)), len * 0.7, r0 * 0.7, niv + 1); } }
        else tops.push({ p: end, d: d });
      })([0, H * 0.12, 0], [0, 1, 0], H * 0.34, H * 0.05, 0);
      tops.forEach(function (t, ti) {
        rosette(ctx, Gf, t.p, 40 + ctx.q * 10, H * 0.4, H * 0.075, { elMax: 1.3, elMin: -0.3, courbe: 0.55, pli: 0.7, col: hex('#3c8a32'), col2: hex('#6aa842'), centre: ctx.centre, az: ti });
        ctx.ancres.push({ p: add(t.p, [0, -H * 0.04, 0]), d: [0, -1, 0], k: ctx.ancres.length });
      });
    },
    decor: function (ctx, e) {
      var G = ctx.geo('fruit'), Gf = ctx.geo('fleur', 'pompons');
      if (e.fleurs) ctx.pourAncres(function (a, i, r) {
        carteFleurs(ctx, Gf, add(a.p, [0, ctx.H * 0.05, 0]), r, { L: 0.9, col: hex('#f4ecc0'), col2: hex('#fffbe8') });
      });
      if (!e.fruits) return;
      ctx.pourAncres(function (a, i, r) {
        var p = add(a.p, [r.a(-0.05, 0.05), -ctx.H * 0.05, 0]);
        tube(ctx, G, [add(a.p, [0, ctx.H * 0.03, 0]), p], [0.012, 0.01], 4, function () { return hex('#7a6a4a'); }, { k: ctx.H * 0.02 });
        boule(ctx, G, add(p, [0, -0.2, 0]), 0.2, 0.24, 0.2, bruitCouleur(hex('#ee7a2a'), r, 0.1), { col2: hex('#c8401f'), bosses: 0.3, R: r, k: ctx.H * 0.02 });
        ctx.fruitsPos.push({ i: i, p: add(p, [0, -0.2, 0]), couleur: '#ee7a2a' });
      });
    }
  });

  espece('fanjan', {
    nom: 'Fanjan', latin: 'Cyathea glauca', famille: 'Cyathéacées', type: 'fougère arborescente', H: 4.5, origine: 'Endémique de La Réunion', controle: 'recherche', creole: 'Fanjan',
    fiche: 'Fougère en arbre des forêts humides de montagne. Son tronc fibreux porte une couronne de grandes frondes. Comme toutes les fougères, il n\'a ni fleurs ni fruits.',
    construire: function (ctx) {
      var R = ctx.R, H = ctx.H, i, n = 12, pts = [], rad = [], az0 = R.a(0, TAU);
      for (i = 0; i <= n; i++) { var t = i / n; pts.push([Math.cos(az0) * 0.12 * H * t * t, H * 0.72 * t, Math.sin(az0) * 0.12 * H * t * t]); rad.push(H * 0.026 * (1 + 0.5 * Math.pow(1 - t, 5)) * (1 + 0.04 * Math.sin(i * 2))); }
      tube(ctx, ctx.geo('ecorce'), pts, rad, ctx.cotes + 2, function (t) { return melange(hex('#3a2e28'), hex('#4f4036'), t); }, { bruit: true, anneaux: 0.12, uvy: 8 });
      var top = pts[n]; ctx.centre = add(top, [0, 0, 0]);
      var G = ctx.geo('feuille', 'bipenne'), nf = 9 + ctx.q * 3;
      for (i = 0; i < nf; i++) {
        var az = i * 2.399963 + az0, haut = 1 - i / nf, el = -0.2 + 1.1 * haut * haut, dir = norm([Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)]);
        lame(ctx, G, top, dir, H * R.a(0.5, 0.62), H * 0.3, { col: bruitCouleur(hex('#3f8040'), R, 0.08), col2: hex('#6aa24a'), segs: 6, courbe: 0.9, centre: ctx.centre, melangeN: 0.3, pli: 0.25, courbeExp: true });
      }
      /* crosses : jeunes frondes enroulées */
      for (i = 0; i < 3; i++) { var az2 = R.a(0, TAU), c = [], k; for (k = 0; k <= 8; k++) { var u = k / 8, ang = u * 4.6; c.push(add(top, [Math.cos(az2) * (0.05 + 0.1 * u), H * 0.12 * u + 0.04 * Math.sin(ang) * 0.2 + H * 0.02, Math.sin(az2) * (0.05 + 0.1 * u)])); }
        tube(ctx, ctx.geo('ecorce'), c, [0.012, 0.012, 0.011, 0.011, 0.01, 0.009, 0.008, 0.007, 0.006], 4, function (t) { return melange(hex('#6a8a4a'), hex('#9ab060'), t); }, { k: 0 }); }
    },
    decor: function () { }
  });

  espece('bananier', {
    nom: 'Bananier', latin: 'Musa × paradisiaca', famille: 'Musacées', type: 'plante cultivée', H: 4, origine: 'Introduit (Asie du Sud-Est)', controle: 'general',
    fiche: 'Pseudo-tronc formé de gaines de feuilles serrées, dont les plus vieilles sèchent et se décollent. Grandes feuilles à nervure pâle, déchirées par le vent : jeunes dressées, vieilles retombantes. Le régime pend sous un bourgeon violet (la baba figue).',
    construire: function (ctx) {
      var R = ctx.R, H = ctx.H, i, k, n = 8, pts = [], rad = [], pied = H * 0.05;
      /* pseudo-tronc : collet évasé, gaines serrées puis amincies en haut */
      var pench = R.a(-0.05, 0.05) * H;
      for (i = 0; i <= n; i++) { var t = i / n; pts.push([pench * Math.sin(t * PI), H * 0.62 * t, pench * 0.5 * Math.sin(t * PI)]); rad.push(pied * (1.12 - 0.42 * t) * (1 + 0.8 * Math.exp(-t * 18))); }
      tube(ctx, ctx.geo('ecorce'), pts, rad, ctx.cotes + 2, function (t) { return melange(hex('#6e8a3e'), hex('#a0b055'), t); }, { bruit: true, anneaux: 0.04, uvy: 3, k: H * 0.012 });
      var top = pts[n]; ctx.centre = add(top, [0, -H * 0.1, 0]);
      var Gp = ctx.geo('ecorce'), G = ctx.geo('feuille', 'banane');
      /* gaines sèches qui se décollent du tronc (très visibles sur les photos) */
      var ns = 2 + ctx.q;
      for (k = 0; k < ns; k++) {
        var a0 = R.a(0, TAU), haut = R.a(0.55, 0.9), cur = [];
        for (i = 0; i <= 4; i++) { var u = i / 4, y = H * 0.62 * haut - H * 0.2 * u, ti = Math.min(n, Math.max(0, Math.round(y / (H * 0.62) * n))), r = rad[ti] * 1.08 + H * 0.004 + H * 0.03 * u * u;
          cur.push([pts[ti][0] + Math.cos(a0) * r, y, pts[ti][2] + Math.sin(a0) * r]); }
        lame(ctx, ctx.geo('feuille', 'sabre'), cur[0], norm(sub(cur[4], cur[0])), H * 0.2, pied * 1.5, { col: hex('#8a6a30'), col2: hex('#a8844a'), segs: 3, courbe: 0.3, centre: ctx.centre, melangeN: 0.1, tourne: a0 });
      }
      /* rejets : jeunes pieds au collet */
      var nr = ctx.q > 0 ? 2 : 1;
      for (k = 0; k < nr; k++) {
        var ar = R.a(0, TAU), hr = H * (k ? 0.38 : 0.24), b0 = [Math.cos(ar) * pied * 1.6, 0, Math.sin(ar) * pied * 1.6], b1 = add(b0, [Math.cos(ar) * H * 0.03, hr, Math.sin(ar) * H * 0.03]);
        tube(ctx, Gp, [b0, melange(b0, b1, 0.5), b1], [pied * 0.3, pied * 0.25, pied * 0.12], 5, function () { return hex('#7ea04a'); }, { k: H * 0.015 });
        for (i = 0; i < 3; i++) lame(ctx, G, b1, norm([Math.cos(ar + i * 2.1), 1.1 - i * 0.2, Math.sin(ar + i * 2.1)]), hr * 0.8, hr * 0.28, { col: bruitCouleur(hex('#5aa23c'), R, 0.07), col2: hex('#82b84c'), segs: 4, courbe: 0.7, pli: 0.12, courbeExp: true });
      }
      /* couronne : jeunes feuilles dressées, vieilles retombantes, bords déchirés sur les vieilles */
      var nf = 8 + ctx.q * 2;
      for (i = 0; i < nf; i++) {
        var f = nf > 1 ? i / (nf - 1) : 0, az = i * 2.399963 + R.a(0, 0.25), el = (80 - f * 92) * PI / 180;
        var dir = norm([Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)]);
        var pet = add(add(top, [0, -f * H * 0.12 * R.a(0.6, 1), 0]), mul(dir, H * 0.13)), L = H * R.a(0.64, 0.8) * (0.72 + 0.28 * Math.min(1, f * 2.2));
        tube(ctx, Gp, [add(top, [0, -f * H * 0.1, 0]), melange(top, pet, 0.55), pet], [H * 0.017, H * 0.014, H * 0.011], 5, function (t) { return melange(hex('#6a8f3a'), hex('#8fb052'), t); }, { k: H * 0.02 });
        lame(ctx, G, pet, norm(add(dir, [0, 0.1, 0])), L, H * R.a(0.27, 0.34), { col: bruitCouleur(hex('#4a9638'), R, 0.07), col2: hex('#7cb348'), segs: 7, courbe: 0.35 + f * 0.9, centre: ctx.centre, melangeN: 0.25, pli: 0.12, courbeExp: true });
      }
      /* feuilles sèches pendantes */
      for (i = 0; i < 2; i++) { var ad = R.a(0, TAU); lame(ctx, G, add(top, [0, -H * (0.06 + 0.05 * i), 0]), norm([Math.cos(ad), -0.5, Math.sin(ad)]), H * 0.4, H * 0.12, { col: hex('#8a6a2c'), col2: hex('#a58444'), segs: 4, courbe: 0.2, centre: ctx.centre, melangeN: 0.1 }); }
      ctx.topBanane = top;
    },
    decor: function (ctx, e) {
      var G = ctx.geo('fruit'), top = ctx.topBanane, H = ctx.H, R = ctx.R;
      if (!e.fleurs && !e.fruits) return;
      /* hampe courbée qui retombe */
      var tige = [add(top, [0, H * 0.02, 0]), add(top, [H * 0.04, H * 0.07, 0]), add(top, [H * 0.12, H * 0.05, 0]), add(top, [H * 0.15, -H * 0.06, 0]), add(top, [H * 0.15, -H * 0.2, 0]), add(top, [H * 0.15, -H * 0.3, 0])];
      tube(ctx, G, tige, [H * 0.009, H * 0.009, H * 0.0085, H * 0.008, H * 0.007, H * 0.006], 5, function () { return hex('#7a8a45'); }, { k: H * 0.02 });
      var cou = tige[5];
      if (e.fruits && !ctx.manque[0]) {
        /* mains serrées de doigts anguleux relevés, qui se resserrent vers le bas */
        var m, j, nm = 5 + ctx.q;
        for (m = 0; m < nm; m++) {
          var tt = 0.25 + 0.7 * m / Math.max(1, nm - 1), hp = melange(tige[3], tige[5], tt), taper = 1 - 0.3 * m / nm, per = Math.max(3, Math.round(8 * taper)), ps = m * 2.2;
          for (j = 0; j < per; j++) {
            var an = ps + (j / per) * TAU * 0.9, o = add(hp, [Math.cos(an) * H * 0.012, -H * 0.004 * (j % 2), Math.sin(an) * H * 0.012]), Lf = H * 0.06 * taper;
            var bout = add(add(o, [Math.cos(an) * Lf * 0.8, Lf * 0.55, Math.sin(an) * Lf * 0.8]), [0, H * 0.012, 0]);
            tube(ctx, G, [o, add(o, [Math.cos(an) * Lf * 0.5, -Lf * 0.1, Math.sin(an) * Lf * 0.5]), bout], [H * 0.012, H * 0.019, H * 0.012], 5, function (t) { return melange(hex('#7fb338'), hex('#d9cc3a'), t * 0.7); }, { k: H * 0.02, pointe: H * 0.008 });
          }
        }
        ctx.fruitsPos.push({ i: 0, p: add(tige[4], [H * 0.03, 0, 0]), couleur: '#7aae3a' });
      }
      /* bourgeon mâle (baba figue) : ovoïde rouge-violet, bractées qui se soulèvent */
      if (e.fleurs) {
        boule(ctx, G, add(cou, [0, -H * 0.07, 0]), H * 0.042, H * 0.1, H * 0.042, hex('#7a1d4a'), { col2: hex('#b0346c'), k: H * 0.02 });
        for (j = 0; j < 3; j++) { var ab = j * 2.1 + R.a(0, 0.4), c0 = add(cou, [Math.cos(ab) * H * 0.03, -H * 0.1, Math.sin(ab) * H * 0.03]);
          lame(ctx, G, c0, norm([Math.cos(ab) * 0.6, -0.9, Math.sin(ab) * 0.6]), H * 0.07, H * 0.035, { col: hex('#a02a62'), col2: hex('#c8487e'), segs: 2, courbe: -0.4, k: H * 0.02 }); }
      }
    }
  });

  espece('canne', {
    nom: 'Canne à sucre', latin: 'Saccharum officinarum', famille: 'Poacées', type: 'plante cultivée', H: 3.4, origine: 'Introduite', controle: 'general',
    fiche: 'Touffe de tiges à nœuds, couronnées de longues feuilles en ruban. La fleur est une flèche argentée.',
    construire: function (ctx) {
      // Canne refaite le 14 déc. 2026 d'après des photos : entre-nœuds jaune-vert ou violacés, anneau brun de racines puis bande cireuse grise à chaque nœud, longues feuilles retombantes, feuilles sèches brunes qui pendent le long de la tige
      var loin = ctx.qf < 0.3; // peuplement lointain (champs) : moins de tiges, de nœuds et de feuilles, environ 900 triangles au lieu de 17 000
      var R = ctx.R, H = ctx.H, nb = loin ? 5 : 16 + ctx.q * 8, i, Gf = ctx.geo('feuille', 'sabre'), G = ctx.geo('ecorce'), Gs = ctx.geo('feuille', 'sabre');
      ctx.centre = [0, H * 0.55, 0]; ctx.cannes = []; ctx.loinCanne = loin;
      var PAS = loin ? 2 : 6, NN = loin ? 6 : 11; // 6 points par entre-nœud : anneau brun, bande cireuse, puis la tige
      for (i = 0; i < nb; i++) {
        var az = R.a(0, TAU), r = Math.sqrt(R.u()) * H * 0.14, lean = R.a(0.02, 0.2), x0 = Math.cos(az) * r, z0 = Math.sin(az) * r, h = H * R.a(0.78, 1);
        var pts = [], rad = [], k, n = NN * PAS;
        for (k = 0; k <= n; k++) { var t = k / n, ph = k % PAS; pts.push([x0 + Math.cos(az) * lean * h * t * t, h * t, z0 + Math.sin(az) * lean * h * t * t]); var gonfle = ph === 0 ? 1.1 : ph === 1 ? 1.16 : 1; rad.push(H * (loin ? 0.03 : 0.0105) * gonfle * (1 - 0.2 * t)); }
        var viol = R.u() < 0.15, bas = viol ? hex('#8a5058') : hex('#b0bf50'), haut = viol ? hex('#a06c70') : hex('#cfd068'), vert = hex('#8aa84a');
        tube(ctx, G, pts, rad, loin ? 3 : 6, function (t) { var q = Math.round(t * n), ph = q % PAS; if (ph === 0) return [0.3, 0.2, 0.12]; if (ph === 1) return [0.82, 0.81, 0.72]; var m = melange(bas, haut, ph / PAS); return t > 0.82 ? melange(m, vert, (t - 0.82) / 0.18) : m; }, { k: H * 0.012, bruit: true });
        var topP = pts[n];
        ctx.cannes.push({ top: topP, az: az });
        var nl = loin ? 8 : 8 + ctx.q * 2;
        for (k = 0; k < nl; k++) {
          var u = 0.45 + 0.55 * k / nl, idx = Math.min(n, Math.floor(u * n)), side = k % 2 ? 1 : -1, la = az + side * PI * 0.5 + R.a(-0.6, 0.6);
          var dir = norm([Math.cos(la), 0.5 - u * 0.2 + R.a(-0.15, 0.15), Math.sin(la)]);
          lame(ctx, Gf, pts[idx], dir, H * R.a(0.45, 0.6), H * (loin ? 0.15 : 0.055), { col: bruitCouleur(hex('#4f8a2c'), R, 0.12), col2: hex('#8cb84c'), segs: loin ? 3 : 6, courbe: 1.9, pli: 0.4, courbeExp: true, centre: ctx.centre, melangeN: 0.15 });
        }
        // feuilles sèches brunes qui pendent le long de la tige
        var ns = loin ? 0 : 3 + ctx.q;
        for (k = 0; k < ns; k++) {
          var u2 = 0.22 + 0.38 * R.u(), idx2 = Math.min(n, Math.floor(u2 * n)), la2 = az + R.a(0, TAU);
          lame(ctx, Gs, pts[idx2], norm([Math.cos(la2) * 0.6, 0.35, Math.sin(la2) * 0.6]), H * R.a(0.28, 0.4), H * 0.024, { col: bruitCouleur(hex('#a88c58'), R, 0.12), col2: hex('#d0b884'), segs: 5, courbe: 1.4, pli: 0.5, courbeExp: true, centre: ctx.centre, melangeN: 0.1 });
        }
      }
    },
    decor: function (ctx, e) {
      // la flèche (fleur de canne) est toujours là, au bout des tiges
      var G = ctx.geo('fleur', 'fin'), r = ctx.RA(0), H = ctx.H;
      ctx.cannes.forEach(function (c, i) {
        if (r.u() > (ctx.loinCanne ? 0.5 : 0.8)) return;
        var k, nb = ctx.loinCanne ? 3 : 9; for (k = 0; k < nb; k++) { var an = k / nb * TAU; lame(ctx, G, c.top, [Math.cos(an) * 0.18, 1, Math.sin(an) * 0.18], H * 0.3, H * 0.07, { col: hex('#b8a594'), col2: hex('#e4d6c8'), segs: 4, courbe: 0.45, amp: H * 0.03 }); }
      });
    }
  });

  espece('choca', {
    nom: 'Choca vert', latin: 'Furcraea foetida', famille: 'Asparagacées', type: 'plante à rosette', H: 2.4, origine: 'Introduit (Amérique tropicale)', controle: 'general',
    fiche: 'Grande rosette de lames pointues en épée. À la floraison, une très haute hampe porte des fleurs blanc verdâtre.',
    construire: function (ctx) {
      var H = ctx.H, G = ctx.geo('feuille', 'sabre');
      ctx.centre = [0, H * 0.25, 0];
      rosette(ctx, G, [0, H * 0.06, 0], 40 + ctx.q * 12, H * 0.85, H * 0.17, { elMax: 1.4, elMin: 0.0, courbe: 0.5, pli: 0.55, col: hex('#4f8a42'), col2: hex('#7aa65a'), centre: ctx.centre, melN: 0.15, court: true });
      rosette(ctx, G, [0, H * 0.06, 0], 14, H * 0.55, H * 0.13, { elMax: 1.5, elMin: 1.1, courbe: 0.1, pli: 0.5, col: hex('#7aa65a'), col2: hex('#a4c27a'), centre: ctx.centre, melN: 0.15, az: 1 });
    },
    decor: function (ctx, e) {
      if (!e.fleurs) return;
      var G = ctx.geo('ecorce'), Gf2 = ctx.geo('fleur', 'pompons'), H = ctx.H, r = ctx.RA(0), k, j;
      var hh = H * 2.4, pts = [], rad = [];
      for (k = 0; k <= 10; k++) { var t = k / 10; pts.push([0, H * 0.08 + hh * t, 0]); rad.push(H * 0.022 * (1 - 0.7 * t)); }
      tube(ctx, G, pts, rad, 6, function (t) { return melange(hex('#7a8a52'), hex('#a4a870'), t); }, { k: H * 0.03 });
      for (k = 0; k < 10; k++) {
        var base = pts[4 + Math.floor(k * 0.6)], az = k * 2.4 + r.a(-0.3, 0.3), pp = [base, add(base, [Math.cos(az) * H * 0.2, H * 0.1, Math.sin(az) * H * 0.2]), add(base, [Math.cos(az) * H * 0.4, H * 0.06, Math.sin(az) * H * 0.4])];
        tube(ctx, G, pp, [H * 0.008, H * 0.006, H * 0.004], 4, function () { return hex('#8a9660'); }, { k: H * 0.03 });
        for (j = 0; j < 5; j++) { var q = melange(pp[1], pp[2], j / 4); carteFleurs({ H: H, centre: add(base, [0, -H * 0.3, 0]) }, Gf2, q, r, { L: 1.1, col: hex('#f8f2c4'), col2: hex('#dcec9a') }); }
      }
    }
  });

  espece('anthurium', {
    nom: 'Anthurium', latin: 'Anthurium andraeanum', famille: 'Aracées', type: 'fleur cultivée', H: 0.55, origine: 'Originaire d\'Amérique tropicale', controle: 'general',
    fiche: 'Feuilles luisantes en cœur. Ce qu\'on prend pour la fleur est une spathe rouge et brillante, avec un épi en son centre.',
    construire: function (ctx) {
      var R = ctx.R, H = ctx.H, nb = 7 + ctx.q * 2, i, G = ctx.geo('feuille', 'coeur'), Gp = ctx.geo('ecorce');
      ctx.centre = [0, H * 0.4, 0]; ctx.hampes = [];
      for (i = 0; i < nb; i++) {
        var az = i * 2.399963, el = 0.95 - (i % 3) * 0.18, dir = norm([Math.cos(az) * Math.cos(el) * 0.6, Math.sin(el), Math.sin(az) * Math.cos(el) * 0.6]), top = mul(dir, H * R.a(0.7, 0.95));
        tube(ctx, Gp, [[0, 0, 0], melange([0, 0, 0], top, 0.5), top], [H * 0.012, H * 0.01, H * 0.009], 5, function () { return hex('#5b8a3e'); }, { k: H * 0.03 });
        lame(ctx, G, top, norm([dir[0] * 0.9, 0.3, dir[2] * 0.9]), H * R.a(0.5, 0.62), H * 0.5, { col: bruitCouleur(hex('#2a6a30'), R, 0.1), col2: hex('#3f8a3f'), segs: 3, courbe: 0.6, centre: ctx.centre, melangeN: 0.1 });
      }
    },
    decor: function (ctx, e) {
      if (e.fleurs === false) return;
      var R = ctx.RA(0), H = ctx.H, G = ctx.geo('fleur', 'spathe'), Gp = ctx.geo('fruit'), i;
      for (i = 0; i < 4; i++) {
        var az = R.a(0, TAU), top = [Math.cos(az) * H * R.a(0.1, 0.35), H * R.a(0.95, 1.25), Math.sin(az) * H * R.a(0.1, 0.35)], b = [top[0] * 0.2, 0, top[2] * 0.2];
        tube(ctx, Gp, [b, melange(b, top, 0.5), top], [H * 0.008, H * 0.007, H * 0.007], 4, function () { return hex('#6a9a48'); }, { k: H * 0.03 });
        var out = norm([top[0], 0.2, top[2]]);
        lame(ctx, G, top, norm(add(out, [0, 0.8, 0])), H * 0.4, H * 0.36, { col: hex('#d3171e'), col2: hex('#e8402a'), segs: 2, courbe: 0.15, amp: H * 0.05, haut: out, melangeN: 0.2 });
        tube(ctx, Gp, [add(top, [0, H * 0.02, 0]), add(top, mul(norm(add(out, [0, 1.2, 0])), H * 0.14))], [H * 0.014, H * 0.01], 5, function (t) { return melange(hex('#f1e4a0'), hex('#d9c070'), t); }, { k: H * 0.05, pointe: H * 0.01 });
      }
    }
  });

  espece('vanille', {
    nom: 'Vanille', latin: 'Vanilla planifolia', famille: 'Orchidacées', type: 'liane (orchidée)', H: 2.4, origine: 'Originaire du Mexique', controle: 'general',
    fiche: 'Orchidée grimpante, enroulée sur son tuteur. À La Réunion, ses fleurs sont pollinisées à la main, un geste découvert en 1841 par Edmond Albius. Les gousses vertes mûrissent en pendant.',
    construire: function (ctx) {
      var R = ctx.R, H = ctx.H, G = ctx.geo('ecorce'), Gf = ctx.geo('feuille', 'limbeLarge'), i, k;
      /* tuteur */
      var tu = [[0, 0, 0], [0.02, H * 0.5, 0.01], [0, H * 0.95, 0]];
      tube(ctx, G, tu, [H * 0.02, H * 0.016, H * 0.011], 6, function (t) { return melange(hex('#7a6556'), hex('#9a8a76'), t); }, { bruit: true, k: 0 });
      for (i = 0; i < 4; i++) { var az = i * 1.7, b = [0, H * (0.55 + i * 0.1), 0]; tube(ctx, G, [b, add(b, [Math.cos(az) * H * 0.14, H * 0.1, Math.sin(az) * H * 0.14])], [H * 0.012, H * 0.006], 4, function () { return hex('#7a6a58'); }, { k: H * 0.01 }); }
      ctx.centre = [0, H * 0.55, 0];
      /* la liane s'enroule */
      var pts = [], rad = [], n = 44;
      for (k = 0; k <= n; k++) { var t = k / n, a = t * TAU * 4.2; pts.push([Math.cos(a) * H * 0.045, H * 0.1 + t * H * 0.95, Math.sin(a) * H * 0.045]); rad.push(H * 0.012); }
      tube(ctx, G, pts, rad, 5, function () { return hex('#5a8a3a'); }, { k: H * 0.012 });
      ctx.lianePts = pts;
      for (k = 3; k < n; k += 2) {
        var p = pts[k], dd = norm([p[0], 0.15, p[2]]), an = k * 1.9;
        lame(ctx, Gf, p, norm([Math.cos(an), 0.2, Math.sin(an)]), H * 0.24, H * 0.1, { col: bruitCouleur(hex('#3a8a3a'), R, 0.1), col2: hex('#4fa24a'), segs: 2, courbe: 0.45, centre: ctx.centre, melangeN: 0.2, pli: 0.3 });
        ctx.ancres.push({ p: p, d: dd, k: ctx.ancres.length });
      }
    },
    decor: function (ctx, e) {
      var G = ctx.geo('fleur', 'pointue'), Gf = ctx.geo('fruit'), H = ctx.H;
      ctx.pourAncres(function (a, i, r) {
        if (r.u() > 0.7) return;
        var out = norm([a.p[0], 0.1, a.p[2]]);
        if (e.fleurs && r.u() < 0.7) {
          var c = add(a.p, mul(out, H * 0.04)), j; for (j = 0; j < 5; j++) { var an = j / 5 * TAU; lame(ctx, G, c, add(mul(out, 0.5), [Math.cos(an), Math.sin(an), 0.3]), H * 0.05, H * 0.026, { col: hex('#e8e070'), col2: hex('#f8f4b8'), segs: 2, courbe: 0.2, amp: H * 0.03, haut: out }); }
        } else if (e.fruits) {
          var tp = add(a.p, mul(out, H * 0.02)), bt = add(tp, [out[0] * H * 0.02, -H * 0.2, out[2] * H * 0.02]);
          tube(ctx, Gf, [tp, melange(tp, bt, 0.5), bt], [H * 0.007, H * 0.0095, H * 0.0075], 5, function () { return hex('#68aa3a'); }, { k: H * 0.03, pointe: H * 0.014 });
          ctx.fruitsPos.push({ i: i, p: bt, couleur: '#5a9a3a' });
        }
      });
    }
  });

  espece('geranium', {
    nom: 'Géranium rosat', latin: 'Pelargonium graveolens', famille: 'Géraniacées', type: 'arbuste cultivé', H: 1, origine: 'Introduit (Afrique du Sud)', controle: 'general',
    fiche: 'Arbuste aux feuilles lobées et parfumées, cultivé dans les Hauts pour son huile essentielle. Petites fleurs roses.',
    construire: function (ctx) {
      var R = ctx.R, H = ctx.H, nb = 11, i, G = ctx.geo('ecorce'), Gf = ctx.geo('feuille', 'lobee');
      ctx.centre = [0, H * 0.45, 0];
      for (i = 0; i < nb; i++) {
        var az = i / nb * TAU + R.a(-0.3, 0.3), top = [Math.cos(az) * H * R.a(0.2, 0.45), H * R.a(0.7, 1), Math.sin(az) * H * R.a(0.2, 0.45)], mid = melange([0, 0, 0], top, 0.5);
        var pts = [[0, 0, 0], add(mid, [R.a(-0.03, 0.03), 0, 0]), top];
        tube(ctx, G, pts, [H * 0.014, H * 0.011, H * 0.007], 5, function (t) { return melange(hex('#6a5a40'), hex('#7a9a4a'), t); }, { k: H * 0.04 });
        var k; for (k = 0; k < 12 + ctx.q * 3; k++) {
          var u = 0.25 + 0.75 * k / (12 + ctx.q * 3), p = melange(pts[1], pts[2], Math.min(1, Math.max(0, (u - 0.4) / 0.6)));
          if (u < 0.4) p = melange(pts[0], pts[1], u / 0.4);
          var an = k * 2.3 + az; lame(ctx, Gf, p, norm([Math.cos(an) * 0.55, 0.95, Math.sin(an) * 0.55]), H * R.a(0.24, 0.32), H * R.a(0.24, 0.32), { col: bruitCouleur(hex('#7aa65a'), R, 0.1), col2: hex('#9cc474'), segs: 2, courbe: 0.9, haut: [Math.cos(an), 0, Math.sin(an)], tourne: R.a(-0.5, 0.5), centre: ctx.centre, melangeN: 0.3 });
        }
        ctx.ancres.push({ p: top, d: [0, 1, 0], k: ctx.ancres.length });
      }
    },
    decor: function (ctx, e) {
      if (!e.fleurs) return;
      var G = ctx.geo('fleur', 'petale'), H = ctx.H;
      ctx.pourAncres(function (a, i, r) {
        var j, c = add(a.p, [r.a(-0.04, 0.04), H * 0.09, r.a(-0.04, 0.04)]); for (j = 0; j < 8; j++) { var c2 = add(c, [r.a(-0.12, 0.12), r.a(-0.06, 0.06), r.a(-0.12, 0.12)]), k, az = r.a(0, TAU); for (k = 0; k < 5; k++) { var an = az + k / 5 * TAU; lame(ctx, G, c2, [Math.cos(an), 0.35, Math.sin(an)], H * 0.11, H * 0.08, { col: hex('#e8408a'), col2: hex('#fa9cc6'), segs: 1, courbe: 0.3, amp: H * 0.04 }); } }
      });
    }
  });


  /* ------------------------------------------------------------------ espèces des Hauts et du littoral (v1.1) */
  espece('filao', {
    nom: 'Filao', latin: 'Casuarina equisetifolia', famille: 'Casuarinacées', type: 'arbre introduit', H: 16, origine: 'Introduit en 1738 (Asie du Sud-Est, Pacifique, Australie)', controle: 'recherche',
    fiche: 'Grand arbre élancé au tronc souvent penché et tordu, à l\'écorce sombre et fissurée. Ses rameaux articulés, très fins, retombent en voile gris vert comme des aiguilles de pin ; le littoral l\'expose au vent et déchausse ses racines. Introduit en 1738 surtout pour le bois de chauffe, il pousse sur la côte et les coulées de lave et y est considéré comme envahissant. Petits cônes ligneux bosselés, minuscules fleurs femelles rouges.',
    construire: function (ctx) {
      /* tronc haut, penché et tordu ; branches longues qui s'arquent puis retombent ; voiles de rameaux pendants, assez clairsemés pour laisser voir le bois */
      arbreCouronne(ctx, { tronc: 0.5, rayonTronc: 0.03, tortuTronc: 0.1, primaires: 8, elevation: 0.62, longueur: 0.36, rayonPrimaire: 0.5, niveaux: 2, enfants: [3, 3], ouvre: 0.7, reduit: 0.62, tortu: 0.3, photo: 0.08, grav: 0.28, centreCouronne: 0.25, bois: hex('#5a4a3c'), bois2: hex('#85715e'),
        feuille: { tex: 'filaoPendant', L: 2.7, W: 2.2, n: 20, col: hex('#3f6f46'), col2: hex('#6f9a62'), courbe: 1.2, suit: 0.45, haut: -0.1, melN: 0.3, segs: 5 } });
      if (ctx.q > 0 || ctx.ramMax == null) {        /* racines de surface, visibles surtout sur le littoral */
        var R = ctx.R, nr = 3 + ctx.q * 2, i, rb = ctx.H * 0.03;
        for (i = 0; i < nr; i++) {
          var az = (i / nr) * TAU + R.a(-0.4, 0.4), c = Math.cos(az), s = Math.sin(az), L = ctx.H * R.a(0.07, 0.13);
          tube(ctx, ctx.geo('ecorce'), [[c * rb * 0.3, ctx.H * 0.02, s * rb * 0.3], [c * L * 0.5, ctx.H * 0.012, s * L * 0.5], [c * L, -ctx.H * 0.004, s * L]], [rb * 0.55, rb * 0.34, rb * 0.12], 4, function () { return hex('#6a5646'); }, { bruit: true });
        }
      }
    },
    decor: function (ctx, e) {
      var Gf = ctx.geo('fruit'), Gl = ctx.geo('fleur');
      if (e.fleurs) ctx.pourAncres(function (a, i, r) {   /* fleurs femelles : petits pompons rouge rose au bout des rameaux */
        if (r.u() > 0.35) return;
        var nb = r.i(1, 3), j; for (j = 0; j < nb; j++) boule(ctx, Gl, add(a.p, [r.a(-0.12, 0.12), r.a(-0.1, 0.02), r.a(-0.12, 0.12)]), 0.035, 0.035, 0.035, bruitCouleur(hex('#d93e62'), r, 0.15), { col2: hex('#f07a8c'), bosses: 0.4, R: r, k: ctx.H * 0.01 });
      });
      if (!e.fruits) return;
      ctx.pourAncres(function (a, i, r) {                 /* cônes en grappes sur de courts pédoncules, bosselés, vert puis brun */
        if (r.u() > 0.55) return;
        var nb = r.i(2, 5), j; for (j = 0; j < nb; j++) boule(ctx, Gf, add(a.p, [r.a(-0.14, 0.14), r.a(-0.18, 0.01), r.a(-0.14, 0.14)]), 0.042, 0.052, 0.042, bruitCouleur(r.u() < 0.4 ? hex('#8a8a4a') : hex('#5f4430'), r, 0.15), { col2: hex('#7a5c3c'), bosses: 0.45, R: r, k: ctx.H * 0.012 });
        ctx.fruitsPos.push({ i: i, p: a.p, couleur: '#5f4430' });
      });
    }
  });

  espece('badamier', {
    nom: 'Badamier', latin: 'Terminalia catappa', famille: 'Combrétacées', type: 'arbre d\'ombrage', H: 12, origine: 'Introduit (Asie tropicale et Pacifique)', controle: 'recherche',
    fiche: 'Arbre aux branches horizontales disposées par étages, avec de très grandes feuilles groupées au bout des rameaux. Elles rougissent avant de tomber à la saison sèche. Les fruits ovales passent du vert au rouge puis au brun.',
    construire: function (ctx) {
      var R = ctx.R, H = ctx.H, i, j, n = 9, hT = H * 0.84, pts = [[0, 0, 0]], rad = [], d = [0, 1, 0], pos = [0, 0, 0];
      for (i = 1; i <= n; i++) { d = norm([d[0] + R.a(-1, 1) * 0.03, 1, d[2] + R.a(-1, 1) * 0.03]); pos = add(pos, mul(d, hT / n)); pts.push(pos); }
      for (i = 0; i <= n; i++) { var t = i / n; rad.push(H * 0.03 * (1 + Math.pow(1 - t, 4) * 1.6) * (1 - t * 0.82)); }
      tube(ctx, ctx.geo('ecorce'), pts, rad, ctx.cotes + 2, function (t) { return bruitCouleur(melange(hex('#6e5a4a'), hex('#8a7664'), t), R, 0.05); }, { bruit: true, uvy: 4 });
      ctx.centre = [0, H * 0.5, 0];
      var G = ctx.geo('feuille', 'limbeBadamier'), tiers = [0.34, 0.52, 0.69, 0.83];
      tiers.forEach(function (lv, li) {
        var nb = li === 3 ? 4 : 5, az0 = R.a(0, TAU), tp = melange(pts[Math.min(n, Math.round(lv / 0.84 * n))], pts[Math.min(n, Math.round(lv / 0.84 * n) + 1)], 0.5);
        for (j = 0; j < nb; j++) {
          var az = az0 + j / nb * TAU + R.a(-0.25, 0.25), len = H * (0.36 - li * 0.06) * R.a(0.85, 1.1), dir = norm([Math.cos(az), 0.1, Math.sin(az)]);
          var bp = [tp], br = [H * 0.016 * (1 - li * 0.12)], k, q = tp, dd = dir;
          for (k = 1; k <= 5; k++) { dd = norm(add(dd, [R.a(-0.05, 0.05), 0.03 - 0.02 * k, R.a(-0.05, 0.05)])); q = add(q, mul(dd, len / 5)); bp.push(q); br.push(Math.max(H * 0.004, br[0] * (1 - k * 0.17))); }
          tube(ctx, ctx.geo('ecorce'), bp, br, ctx.cotes, function (t2) { return melange(hex('#6e5a4a'), hex('#7d6a58'), t2); }, { bruit: true });
          var nfeu = Math.max(3, Math.round((11 + li * 2) * ctx.qf)), m;
          for (m = 0; m < nfeu; m++) {
            var an = m / nfeu * TAU + R.a(-0.3, 0.3), od = norm([Math.cos(an) * 0.9 + dd[0] * 0.5, 0.45 + R.a(-0.1, 0.4), Math.sin(an) * 0.9 + dd[2] * 0.5]);
            var rouge = R.u() < 0.12, c = rouge ? bruitCouleur(hex('#b8452a'), R, 0.12) : bruitCouleur(hex('#3b8040'), R, 0.12);
            lame(ctx, G, sub(q, mul(od, H * 0.02)), od, H * R.a(0.15, 0.2), H * R.a(0.09, 0.12), { col: c, col2: rouge ? hex('#d06a3a') : hex('#5a9e4a'), segs: 3, courbe: 0.5, centre: ctx.centre, melangeN: 0.35, tourne: R.a(0, TAU), pli: 0.25 });
          }
          ctx.ancres.push({ p: q, d: dd, k: ctx.ancres.length });
        }
      });
    },
    decor: function (ctx, e) {
      if (!e.fruits) return;
      var G = ctx.geo('fruit');
      ctx.pourAncres(function (a, i, r) {
        if (r.u() > 0.6) return;
        var nb = r.i(2, 4), j, tone = r.u(), c = tone < 0.4 ? '#8fb54a' : tone < 0.75 ? '#b8351f' : '#7a5a34';
        for (j = 0; j < nb; j++) boule(ctx, G, add(a.p, [r.a(-0.08, 0.08), -ctx.H * 0.02 + r.a(-0.05, 0), r.a(-0.08, 0.08)]), 0.05, 0.075, 0.04, bruitCouleur(hex(c), r, 0.1), { k: ctx.H * 0.02, axe: [r.a(-0.3, 0.3), 1, r.a(-0.3, 0.3)] });
        ctx.fruitsPos.push({ i: i, p: a.p, couleur: c });
      });
    }
  });

  espece('boiscouleurs', {
    nom: 'Bois de couleurs des Hauts', latin: 'Weinmannia tinctoria (tan rouge)', famille: 'Cunoniacées', type: 'arbre endémique de montagne', H: 12, origine: 'Endémique de La Réunion et de Maurice', controle: 'recherche',
    fiche: 'Le bois de couleurs des Hauts est d\'abord le nom d\'une forêt primaire de montagne. Le tan rouge en est un arbre typique, jusqu\'à 15 m. Son écorce riche en tanin servait autrefois à travailler le cuir, et ses fleurs donnent le miel vert. Feuilles composées, jeunes pousses rougeâtres.',
    construire: function (ctx) {
      arbreCouronne(ctx, { tronc: 0.38, rayonTronc: 0.036, tortuTronc: 0.05, primaires: 6, elevation: 0.7, longueur: 0.36, rayonPrimaire: 0.55, niveaux: 2, enfants: [3, 3], ouvre: 0.65, reduit: 0.64, tortu: 0.28, photo: 0.14, grav: 0.2, centreCouronne: 0.3, bois: hex('#7a4e3e'), bois2: hex('#9a6c54'),
        feuille: { tex: 'amasTan', amas: true, L: 1.55, W: 1.55, n: 8, col: hex('#3c7843'), col2: hex('#5f9a55'), jeune: hex('#b86a50'), jeunes: 0.22, courbe: 0.2, suit: 0.8, haut: 0.1, melN: 0.6, segs: 2 } });
    },
    decor: function (ctx, e) {
      if (!e.fleurs) return;
      var G = ctx.geo('fleur', 'pompons');
      ctx.pourAncres(function (a, i, r) {
        if (r.u() > 0.7) return;
        carteFleurs(ctx, G, a.p, r, { L: 0.9, col: hex('#f4ecd0'), col2: hex('#fffbe8') });
      });
    }
  });

  /* fougère arborescente : tronc fibreux et couronne de frondes (réglages P) */
  function fougereArbre(ctx, P) {
    var R = ctx.R, H = ctx.H, i, n = 12, pts = [], rad = [], az0 = R.a(0, TAU);
    for (i = 0; i <= n; i++) { var t = i / n; pts.push([Math.cos(az0) * 0.1 * H * t * t, H * 0.72 * t, Math.sin(az0) * 0.1 * H * t * t]); rad.push(H * P.rayon * (1 + 0.5 * Math.pow(1 - t, 5)) * (1 + 0.05 * Math.sin(i * 2.3))); }
    tube(ctx, ctx.geo('ecorce'), pts, rad, ctx.cotes + 2, function (t) { return melange(P.bois, P.bois2, t); }, { bruit: true, anneaux: 0.14, uvy: 8 });
    var top = pts[n]; ctx.centre = top.slice();
    var G = ctx.geo('feuille', P.tex), nf = P.frondes + ctx.q * 3;
    for (i = 0; i < nf; i++) {
      var az = i * 2.399963 + az0, haut = 1 - i / nf, el = P.elMin + P.elDelta * haut * haut, dir = norm([Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)]);
      lame(ctx, G, top, dir, H * R.a(P.long * 0.92, P.long * 1.08), H * P.large, { col: bruitCouleur(P.col, R, 0.08), col2: P.col2, segs: 6, courbe: P.courbe, centre: ctx.centre, melangeN: 0.3, pli: 0.25, courbeExp: true });
    }
    var k; for (i = 0; i < 3; i++) { var az2 = R.a(0, TAU), c = []; for (k = 0; k <= 8; k++) { var u = k / 8, ang = u * 4.6; c.push(add(top, [Math.cos(az2) * (0.05 + 0.1 * u), H * 0.12 * u + 0.04 * Math.sin(ang) * 0.2 + H * 0.02, Math.sin(az2) * (0.05 + 0.1 * u)])); }
      tube(ctx, ctx.geo('ecorce'), c, [0.012, 0.012, 0.011, 0.011, 0.01, 0.009, 0.008, 0.007, 0.006], 4, function (t) { return melange(hex('#6a8a4a'), hex('#9ab060'), t); }, { k: 0 }); }
  }
  espece('fanjanmale', {
    nom: 'Fanjan mâle', latin: 'Alsophila borbonica', famille: 'Cyathéacées', type: 'fougère arborescente', H: 3.6, origine: 'Endémique de La Réunion et de Maurice', controle: 'recherche',
    fiche: 'Fougère arborescente des forêts humides, dans les bas comme dans les Hauts. Son tronc sert de support à d\'autres plantes dont les graines germent mieux sur les fougères qu\'au sol.',
    construire: function (ctx) { fougereArbre(ctx, { rayon: 0.03, bois: hex('#4a3a2e'), bois2: hex('#6b5646'), tex: 'bipenneSoie', frondes: 10, elMin: -0.1, elDelta: 1.0, long: 0.58, large: 0.26, courbe: 0.85, col: hex('#468a46'), col2: hex('#7ab258') }); },
    decor: function () { }
  });

  /* touffe d'une plante épiphyte posée sur une branche moussue */
  function brancheMoussue(ctx, L, y) {
    var G = ctx.geo('ecorce'), i, pts = [], rad = [];
    for (i = 0; i <= 6; i++) { pts.push([(i / 6 - 0.5) * L, y + 0.012 * Math.sin(i * 1.3) * L, 0.01 * Math.cos(i)]); rad.push(L * 0.045 * (1 - 0.15 * Math.abs(i - 3) / 3)); }
    tube(ctx, G, pts, rad, 6, function (t) { return melange(hex('#5a4a3a'), hex('#4a6a3a'), 0.4 + 0.4 * Math.sin(t * 9)); }, { bruit: true, k: 0 });
    return pts;
  }
  espece('nidoiseau', {
    nom: 'Fougère nid d\'oiseau', latin: 'Asplenium nidus', famille: 'Aspléniacées', type: 'fougère épiphyte', H: 0.9, origine: 'Indigène de La Réunion', controle: 'recherche',
    fiche: 'Fougère qui pousse sur les troncs et les branches des arbres de la forêt humide. Ses grandes frondes entières, en rosette, forment un nid qui retient l\'eau et l\'humus.',
    construire: function (ctx) {
      var R = ctx.R, H = ctx.H, c = [0, H * 0.14, 0];
      brancheMoussue(ctx, H * 1.15, H * 0.02);
      ctx.centre = add(c, [0, H * 0.1, 0]);
      boule(ctx, ctx.geo('ecorce'), c, H * 0.1, H * 0.085, H * 0.1, hex('#4a3426'), { col2: hex('#6a4a34'), R: R, bosses: 0.3, k: 0 });
      rosette(ctx, ctx.geo('feuille', 'sabreLisse'), add(c, [0, H * 0.03, 0]), 14 + ctx.q * 4, H * 0.95, H * 0.2, { col: hex('#5aa63e'), col2: hex('#8bc860'), elMax: 1.35, elMin: 0.3, courbe: 0.65, pli: 0.3, centre: ctx.centre, melN: 0.3 });
    },
    decor: function () { }
  });

  espece('faham', {
    nom: 'Faham', latin: 'Jumellea (faham)', famille: 'Orchidacées', type: 'orchidée épiphyte', H: 0.55, origine: 'Endémique des Mascareignes (La Réunion, Maurice)', controle: 'recherche',
    fiche: 'Orchidée épiphyte aromatique, qui vit sur les arbres de la forêt sans les parasiter. Deux espèces proches portent le nom de faham, et leurs feuilles sont utilisées en infusion. Fleurs blanches avec un long éperon.',
    construire: function (ctx) {
      var R = ctx.R, H = ctx.H, i, G = ctx.geo('feuille', 'sabreLisse'), Gr = ctx.geo('ecorce');
      brancheMoussue(ctx, H * 1.1, H * 0.02);
      ctx.centre = [0, H * 0.3, 0];
      for (i = 0; i < 9 + ctx.q * 3; i++) {
        var side = i % 2 ? 1 : -1, x0 = (R.u() - 0.5) * H * 0.4, base = [x0, H * 0.06, R.a(-0.03, 0.03)], az = side * R.a(0.2, 0.9) + (i % 3) * 0.1;
        lame(ctx, G, base, norm([Math.sin(az) * 0.55, 1, Math.cos(az) * 0.2]), H * R.a(0.5, 0.75), H * 0.05, { col: bruitCouleur(hex('#4f8f3e'), R, 0.08), col2: hex('#7ab05a'), segs: 5, courbe: 0.7, centre: ctx.centre, melangeN: 0.3, courbeExp: true, tourne: 0 });
        if (i % 3 === 0) ctx.ancres.push({ p: add(base, [0, H * 0.12, 0]), d: [side, 0.2, 0], k: ctx.ancres.length });
      }
      for (i = 0; i < 5; i++) { var rx = (R.u() - 0.5) * H * 0.7; tube(ctx, Gr, [[rx, H * 0.03, 0.02], [rx + R.a(-0.05, 0.05) * H, -H * 0.1, R.a(-0.08, 0.08) * H], [rx + R.a(-0.1, 0.1) * H, -H * 0.2, R.a(-0.1, 0.1) * H]], [H * 0.012, H * 0.009, H * 0.005], 4, function () { return hex('#a8a89a'); }, { k: H * 0.02 }); }
    },
    decor: function (ctx, e) {
      if (!e.fleurs) return;
      var G = ctx.geo('fleur', 'petale'), Gs = ctx.geo('fruit'), H = ctx.H;
      ctx.pourAncres(function (a, i, r) {
        var j, c = add(a.p, [r.a(-0.02, 0.02), H * 0.03, r.a(-0.02, 0.02)]), an0 = r.a(0, TAU);
        for (j = 0; j < 5; j++) { var an = an0 + j / 5 * TAU; lame(ctx, G, c, [Math.cos(an), 0.3, Math.sin(an)], H * 0.07, H * 0.035, { col: hex('#f4f4ea'), col2: hex('#fffffa'), segs: 1, courbe: 0.2, amp: H * 0.03 }); }
        tube(ctx, Gs, [c, add(c, [0, -H * 0.03, 0]), add(c, [H * 0.015, -H * 0.1, H * 0.01])], [H * 0.006, H * 0.005, H * 0.003], 4, function () { return hex('#d9e6b4'); }, { k: H * 0.03 });
      });
    }
  });

  espece('angraecum', {
    nom: 'Angraecum eburneum', latin: 'Angraecum eburneum', famille: 'Orchidacées', type: 'orchidée épiphyte', H: 1.1, origine: 'Indigène de La Réunion', controle: 'recherche',
    fiche: 'Grande orchidée épiphyte aux feuilles épaisses et rigides, disposées en éventail. Sa longue grappe retombante porte des fleurs vert crème à labelle blanc.',
    construire: function (ctx) {
      var R = ctx.R, H = ctx.H, i, G = ctx.geo('feuille', 'sabreLisse'), nf = 8 + ctx.q * 2;
      ctx.centre = [0, H * 0.3, 0];
      tube(ctx, ctx.geo('ecorce'), [[0, 0, 0], [0, H * 0.12, 0], [0, H * 0.2, 0]], [H * 0.03, H * 0.028, H * 0.022], 6, function () { return hex('#6a7a4a'); }, { bruit: true, k: 0 });
      for (i = 0; i < nf; i++) {
        var side = i % 2 ? 1 : -1, k = Math.floor(i / 2), up = H * (0.04 + k * 0.035), az = side * (0.3 + 0.1 * (k % 2));
        lame(ctx, G, [0, up, 0], norm([Math.sin(az) * 0.55, 0.9 - k * 0.04, Math.cos(az) * 0.12]), H * R.a(0.5, 0.65), H * 0.1, { col: bruitCouleur(hex('#3f7a3a'), R, 0.07), col2: hex('#5c9650'), segs: 5, courbe: 0.55, centre: ctx.centre, melangeN: 0.3, courbeExp: true, tourne: 0 });
      }
    },
    decor: function (ctx, e) {
      if (!e.fleurs) return;
      var R = ctx.RA(0), H = ctx.H, Gp = ctx.geo('fleur', 'pointue'), Gl = ctx.geo('fleur', 'petale'), i, j, n = 7 + ctx.q * 2, pts = [], rad = [];
      var az = R.a(0, TAU), dx = Math.cos(az), dz = Math.sin(az);
      for (i = 0; i <= 8; i++) { var t = i / 8; pts.push([dx * H * 0.5 * t, H * (0.2 + 0.55 * Math.sin(t * 1.9) - 0.1 * t * t), dz * H * 0.5 * t]); rad.push(H * 0.01 * (1 - t * 0.5)); }
      tube(ctx, ctx.geo('ecorce'), pts, rad, 5, function () { return hex('#7a8a52'); }, { k: H * 0.03 });
      for (j = 0; j < n; j++) {
        var u = 0.3 + 0.7 * j / n, k = u * 8, i0 = Math.min(7, Math.floor(k)), p = melange(pts[i0], pts[i0 + 1], k - i0), an0 = j * 2.4, out = norm([dx * 0.4, -0.2, dz * 0.4]), m;
        for (m = 0; m < 5; m++) { var an = an0 + m / 5 * TAU; lame(ctx, Gp, p, [Math.cos(an) * 0.8, Math.sin(an) * 0.8 - 0.1, out[2] + Math.sin(an) * 0.2], H * 0.065, H * 0.028, { col: hex('#dfe6b8'), col2: hex('#f4f4dc'), segs: 1, courbe: 0.15, amp: H * 0.03, haut: out }); }
        lame(ctx, Gl, p, [0, -0.5, 0.5], H * 0.05, H * 0.04, { col: hex('#fbfbf4'), col2: hex('#ffffff'), segs: 1, courbe: 0.2, amp: H * 0.03 });
      }
    }
  });

  /* ------------------------------------------------------------------ fleurs de La Réunion (v1.2) */
  /* corolle : n pétales autour d'un axe, partant du point c ; relev = redressement du pétale (0 à plat, 1 dressé) */
  function corolle(ctx, G, c, ax, n, L, W, col, col2, o) {
    o = o || {}; var p0 = perp(ax), i;
    for (i = 0; i < n; i++) {
      var rad = tourne(p0, ax, i / n * TAU + (o.rot || 0));
      lame(ctx, G, c, norm(add(rad, mul(ax, o.relev == null ? 0.35 : o.relev))), L, W, { col: col, col2: col2, segs: 1, courbe: o.courbe == null ? 0.25 : o.courbe, amp: o.amp == null ? ctx.H * 0.03 : o.amp, haut: ax, tourne: o.tourne || 0 });
    }
  }
  function tigeFleur(ctx, G, a, b, r, coul) { tube(ctx, G, [a, melange(a, b, 0.5), b], [r, r * 0.9, r * 0.8], 4, function () { return coul; }, { k: ctx.H * 0.03 }); }

  espece('bougainvillier', {
    nom: 'Bougainvillier', latin: 'Bougainvillea glabra', famille: 'Nyctaginacées', type: 'fleur : arbuste grimpant', fleuri: true, H: 2, origine: 'Originaire d\'Amérique du Sud, cultivé dans les jardins', controle: 'general',
    fiche: 'Arbuste grimpant aux longues tiges arquées. Ce qu\'on prend pour les pétales sont trois bractées de papier rose violacé qui entourent de minuscules vraies fleurs blanches.',
    construire: function (ctx) {
      var R = ctx.R, H = ctx.H, nb = 7 + ctx.q, i, k, G = ctx.geo('ecorce'), Gf = ctx.geo('feuille', 'limbeRonde');
      ctx.centre = [0, H * 0.5, 0];
      for (i = 0; i < nb; i++) {
        var az = i / nb * TAU + R.a(-0.3, 0.3), s = R.a(0.55, 1), d = [Math.cos(az), 0, Math.sin(az)];
        var pts = [[0, 0, 0], [d[0] * H * 0.1 * s, H * 0.45 * s, d[2] * H * 0.1 * s], [d[0] * H * 0.3 * s, H * 0.85 * s, d[2] * H * 0.3 * s], [d[0] * H * 0.6 * s, H * 0.95 * s, d[2] * H * 0.6 * s], [d[0] * H * 0.85 * s, H * 0.75 * s, d[2] * H * 0.85 * s]];
        tube(ctx, G, pts, [H * 0.016, H * 0.013, H * 0.01, H * 0.007, H * 0.005], 5, function (t) { return melange(hex('#6a5a40'), hex('#7a9a4a'), t); }, { k: H * 0.04 });
        for (k = 1; k < 5; k++) {
          var p = pts[k], k2 = 0; for (; k2 < 5; k2++) { var an = R.a(0, TAU); lame(ctx, Gf, p, norm([Math.cos(an) * 0.8, 0.35, Math.sin(an) * 0.8]), H * R.a(0.12, 0.17), H * R.a(0.09, 0.13), { col: bruitCouleur(hex('#2e7a3a'), R, 0.1), col2: hex('#58a04a'), segs: 2, courbe: 0.4, centre: ctx.centre, melangeN: 0.3 }); }
        }
        ctx.ancres.push({ p: pts[3], d: [0, 1, 0], k: ctx.ancres.length }); ctx.ancres.push({ p: pts[4], d: [0, 1, 0], k: ctx.ancres.length });
      }
    },
    decor: function (ctx, e) {
      if (!e.fleurs) return;
      var G = ctx.geo('fleur', 'petale'), H = ctx.H;
      ctx.pourAncres(function (a, i, r) {
        var j, m; for (j = 0; j < 3; j++) {
          var c = add(a.p, [r.a(-0.07, 0.07) * H, r.a(0.0, 0.07) * H, r.a(-0.07, 0.07) * H]), ax = norm([r.a(-0.4, 0.4), 1, r.a(-0.4, 0.4)]);
          corolle(ctx, G, c, ax, 3, H * 0.08, H * 0.07, hex('#b3126b'), hex('#ee5aa6'), { relev: 0.55, courbe: 0.2, rot: r.a(0, TAU) });
          tigeFleur(ctx, ctx.geo('ecorce'), c, add(c, mul(ax, H * 0.02)), H * 0.003, hex('#f4ecd0'));
        }
      });
    }
  });

  espece('frangipanier', {
    nom: 'Frangipanier', latin: 'Plumeria rubra', famille: 'Apocynacées', type: 'fleur : petit arbre', fleuri: true, H: 3, origine: 'Originaire d\'Amérique tropicale, planté pour son parfum', controle: 'general',
    fiche: 'Petit arbre aux branches épaisses et charnues, qui se divisent en fourches. Les feuilles forment un bouquet au bout de chaque branche, avec des fleurs parfumées à cinq pétales qui se chevauchent.',
    construire: function (ctx) {
      /* d'après cinq photos : tronc court, très épais ; fourches charnues et sans feuilles qui se divisent
         trois fois ; au bout de chaque rameau un bouquet dense de feuilles longues et lustrées (30 cm sur un arbre de 3 m) */
      var R = ctx.R, H = ctx.H, G = ctx.geo('ecorce'), Gf = ctx.geo('feuille', 'limbeLarge'), nb = 3 + (ctx.q > 0 ? 1 : 0), i, s2, s3, k;
      ctx.centre = [0, H * 0.72, 0];
      var tb = [R.a(-0.04, 0.04) * H, H * 0.32, R.a(-0.04, 0.04) * H];
      tube(ctx, G, [[0, 0, 0], [tb[0] * 0.5, H * 0.16, tb[2] * 0.5], tb], [H * 0.095, H * 0.07, H * 0.055], 8, function (t) { return melange(hex('#8c8678'), hex('#7d7a68'), t); }, { bruit: true, k: 0 });
      function branche(p, az, niveau) {
        var d = [Math.cos(az), 0, Math.sin(az)], L = H * (niveau === 0 ? 0.17 : niveau === 1 ? 0.15 : 0.13);
        var q = add(p, [d[0] * L, H * R.a(0.08, 0.13), d[2] * L]), r0 = H * (niveau === 0 ? 0.042 : niveau === 1 ? 0.03 : 0.022);
        tube(ctx, G, [p, melange(p, q, 0.5), q], [r0, r0 * 0.88, r0 * 0.78], 6, function (t) { return melange(hex('#7d7a68'), hex('#8fa275'), (niveau + t) / 3); }, { k: H * 0.03 });
        if (niveau < 2) { branche(q, az - 0.6 + R.a(-0.15, 0.15), niveau + 1); branche(q, az + 0.6 + R.a(-0.15, 0.15), niveau + 1); return; }
        var nl = Math.max(7, Math.round((16 + ctx.q * 5) * Math.min(1, ctx.qf * 1.6)));
        for (k = 0; k < nl; k++) {
          var an = k * 2.399 + az, haut = 0.5 + 0.35 * Math.sin(k * 1.7);
          lame(ctx, Gf, q, norm([Math.cos(an) * 0.85, haut, Math.sin(an) * 0.85]), H * R.a(0.17, 0.23), H * 0.07, { col: bruitCouleur(hex('#2c7a3a'), R, 0.08), col2: hex('#52a456'), segs: 4, courbe: 0.5, haut: [0, 1, 0], centre: ctx.centre, melangeN: 0.3 });
        }
        ctx.ancres.push({ p: q, d: [0, 1, 0], k: ctx.ancres.length });
      }
      for (i = 0; i < nb; i++) branche(tb, i / nb * TAU + R.a(-0.3, 0.3), 0);
    },
    decor: function (ctx, e) {
      if (!e.fleurs) return;
      var G = ctx.geo('fleur', 'petale'), H = ctx.H;
      /* fleurs de 6 à 7 cm : cinq pétales larges, arrondis, qui se recouvrent en vrille ; blanc, gorge jaune ;
         une grappe d'une douzaine dressée au-dessus du bouquet de feuilles */
      ctx.pourAncres(function (a, i, r) {
        var j, n = 11 + ctx.q * 3;
        for (j = 0; j < n; j++) {
          var rr = r.a(0.01, 0.075) * H, th = j * 2.399, c = add(a.p, [Math.cos(th) * rr, H * (0.1 + r.a(0, 0.05) + (0.075 - rr / H) * 0.8), Math.sin(th) * rr]), ax = norm([Math.cos(th) * 0.4, 1, Math.sin(th) * 0.4]);
          corolle(ctx, G, c, ax, 5, H * 0.042, H * 0.034, hex(ctx.esp.gorge || '#f4c640'), hex(ctx.esp.bord || '#ffffff'), { relev: 0.22, courbe: 0.3, tourne: 0.7, rot: r.a(0, TAU) });
        }
      });
    }
  });

  /* trois frangipaniers : même arbre, trois fleurs (le blanc à gorge jaune ci-dessus, le rose, le rouge) */
  [['frangipanierrose', 'Frangipanier rose', '#f2b84a', '#f08aa8', 'Fleurs roses à gorge jaune'], ['frangipanierrouge', 'Frangipanier rouge', '#f5c542', '#c4283c', 'Fleurs rouge vif à gorge jaune']].forEach(function (v) {
    var b = ESPECES.frangipanier, c = {}, k;
    for (k in b) c[k] = b[k];
    c.nom = v[1]; c.gorge = v[2]; c.bord = v[3]; c.fiche = b.fiche + ' ' + v[4] + '.';
    espece(v[0], c);
  });
  ESPECES.frangipanier.gorge = '#f4c640'; ESPECES.frangipanier.bord = '#ffffff';

  espece('roseedouard', {
    nom: 'Rose Édouard', creole: 'rose bourbon', latin: 'Rosa × borboniana', famille: 'Rosacées', type: 'fleur : arbuste', fleuri: true, H: 1.3, origine: 'Rose née sur l\'île Bourbon, devenue La Réunion', controle: 'general',
    fiche: 'Arbuste épineux aux tiges dressées puis arquées, planté en haie. Ses grosses fleurs doubles, rose cerise, en coupe serrée de pétales, sont parfumées : elles sont à l\'origine de la famille des roses de Bourbon, nées sur l\'île au début du XIXe siècle.',
    construire: function (ctx) {
      /* d'après les photos : buisson arrondi et dense, tiges dressées qui s'arquent, feuilles composées de 5 folioles
         ovales, dentées, vert franc mat, et de petites épines rouge brun */
      var R = ctx.R, H = ctx.H, nb = 7 + (ctx.q > 0 ? 3 : 0), i, k, G = ctx.geo('ecorce'), Gf = ctx.geo('feuille', 'limbeRonde');
      var nl = Math.max(3, Math.round((14 + ctx.q * 2) * Math.min(1, ctx.qf * 1.6))), fol = ctx.q > 0 ? 5 : 3, sg = ctx.q > 0 ? 2 : 1;
      ctx.centre = [0, H * 0.5, 0];
      function sur(pts, t) { var u = t * (pts.length - 1), j = Math.min(pts.length - 2, Math.floor(u)); return melange(pts[j], pts[j + 1], u - j); }
      function feuille(p, d, s, r) {
        var Lr = H * 0.13 * s, Lf = H * 0.088 * s, Wf = H * 0.058 * s, side = perp(d), j, t, c1 = bruitCouleur(hex('#2f6c36'), r, 0.1), c2 = hex('#58924a');
        function foliole(q, dir, L, W) { lame(ctx, Gf, q, norm(dir), L, W, { col: c1, col2: c2, segs: sg, courbe: 0.3, centre: ctx.centre, melangeN: 0.3 }); }
        foliole(add(p, mul(d, Lr)), add(d, [0, 0.1, 0]), Lf * 1.15, Wf * 1.1);
        for (j = 0; j < (fol - 1) / 2; j++) {
          t = (j + 1) / ((fol - 1) / 2 + 1) * 0.8; var q = add(p, mul(d, Lr * t));
          foliole(q, add(mul(d, 0.35), mul(side, 0.9)), Lf * (1 - j * 0.08), Wf * (1 - j * 0.08));
          foliole(q, sub(mul(d, 0.35), mul(side, 0.9)), Lf * (1 - j * 0.08), Wf * (1 - j * 0.08));
        }
      }
      for (i = 0; i < nb; i++) {
        var az = i / nb * TAU + R.a(-0.25, 0.25), d = [Math.cos(az), 0, Math.sin(az)], s = R.a(0.62, 1), haut = i % 2 ? 1 : 0.78;
        var pts = [[0, 0, 0], [d[0] * H * 0.07 * s, H * 0.28 * s * haut, d[2] * H * 0.07 * s], [d[0] * H * 0.25 * s, H * 0.55 * s * haut, d[2] * H * 0.25 * s], [d[0] * H * 0.4 * s, H * 0.7 * s * haut, d[2] * H * 0.4 * s]];
        tube(ctx, G, pts, [H * 0.011, H * 0.009, H * 0.007, H * 0.005], 5, function (t) { return melange(hex('#6a4a3a'), hex('#5f8a3a'), t * 1.2); }, { k: H * 0.04 });
        for (k = 0; k < nl; k++) {
          var t0 = 0.1 + 0.9 * k / nl, an = az + k * 2.4 + R.a(-0.3, 0.3), dl = norm([Math.cos(an) * 0.8, 0.95 - t0 * 0.3, Math.sin(an) * 0.8]);
          feuille(sur(pts, t0), dl, 1 - t0 * 0.25, R);
        }
        /* épines : petites pointes rouge brun le long de la tige */
        if (ctx.q > 0) for (k = 0; k < 3; k++) { var pe = sur(pts, 0.15 + k * 0.28), ae = az + k * 2.1; lame(ctx, G, pe, norm([Math.cos(ae), 0.25, Math.sin(ae)]), H * 0.022, H * 0.012, { col: hex('#8a3a2c'), col2: hex('#5a2a22'), segs: 1, amp: 0 }); }
        /* un rameau latéral qui porte une fleur, plus une fleur au bout de la tige */
        var pl = sur(pts, 0.62), al = az + R.a(0.5, 1.3), dl2 = norm([Math.cos(al) * 0.6, 1, Math.sin(al) * 0.6]), tl = add(pl, mul(dl2, H * R.a(0.14, 0.22)));
        tube(ctx, G, [pl, melange(pl, tl, 0.5), tl], [H * 0.007, H * 0.006, H * 0.005], 4, function () { return hex('#5f8a3a'); }, { k: H * 0.03 });
        feuille(melange(pl, tl, 0.5), norm([Math.cos(al + 1.5), 0.5, Math.sin(al + 1.5)]), 0.7, R);
        ctx.ancres.push({ p: add(pts[3], [0, H * 0.01, 0]), d: norm([d[0] * 0.5, 1, d[2] * 0.5]), k: ctx.ancres.length });
        ctx.ancres.push({ p: tl, d: norm([Math.cos(al) * 0.5, 1, Math.sin(al) * 0.5]), k: ctx.ancres.length });
      }
    },
    decor: function (ctx, e) {
      if (!e.fleurs) return;
      /* fleur double en coupe : rangs de pétales de plus en plus serrés et dressés, centre plus sombre ;
         de temps en temps un bouton ovale rouge sombre, serré dans ses sépales verts */
      var G = ctx.geo('fleur', 'petale'), Gs = ctx.geo('fleur', 'pointue'), Gb = ctx.geo('fruit'), H = ctx.H, Gt = ctx.geo('ecorce'), q = ctx.q;
      var rangs = [[8, 0.07, 0.085, '#c42a72', '#e55a9c', 0.18, 0.4], [7, 0.056, 0.07, '#b82068', '#d64a8c', 0.5, 0.5], [6, 0.042, 0.055, '#a41a5c', '#c83e80', 0.95, 0.55], [5, 0.03, 0.04, '#9a1456', '#c23478', 1.5, 0.4], [4, 0.018, 0.025, '#8a0e4c', '#b02a68', 2.4, 0.3]];
      ctx.pourAncres(function (a, i, r) {
        var ax = norm(add(a.d, [r.a(-0.12, 0.12), 0, r.a(-0.12, 0.12)])), c = a.p, nr = q === 0 ? 3 : (q === 1 ? 4 : 5), j;
        if (i % 4 === 3) {   /* bouton */
          var cb = add(c, mul(ax, H * 0.022));
          boule(ctx, Gb, cb, H * 0.022, H * 0.034, H * 0.022, hex('#8a1448'), {});
          for (j = 0; j < 5; j++) lame(ctx, Gs, c, norm(add(tourne(perp(ax), ax, j / 5 * TAU), mul(ax, 1.8))), H * 0.04, H * 0.012, { col: hex('#4a7a3a'), col2: hex('#6a9a4a'), segs: 1, amp: H * 0.004, haut: ax });
          return;
        }
        for (j = 0; j < nr; j++) {
          var g = rangs[j];
          corolle(ctx, G, add(c, mul(ax, H * 0.006 * j)), ax, g[0], H * g[1], H * g[2], hex(g[3]), hex(g[4]), { relev: g[5], courbe: g[6], rot: j * 0.55 + r.a(0, 0.5), amp: H * 0.012, tourne: 0.2 });
        }
        /* sépales verts sous la fleur */
        if (q > 0) for (j = 0; j < 5; j++) lame(ctx, Gs, sub(c, mul(ax, H * 0.004)), norm(add(tourne(perp(ax), ax, j / 5 * TAU), mul(ax, -0.2))), H * 0.034, H * 0.01, { col: hex('#4a7a3a'), col2: hex('#6a9a4a'), segs: 1, amp: H * 0.004, haut: ax });
      });
    }
  });

  espece('hortensia', {
    nom: 'Hortensia', latin: 'Hydrangea macrophylla', famille: 'Hydrangéacées', type: 'fleur : arbuste', fleuri: true, H: 1.3, origine: 'Originaire d\'Asie de l\'Est, cultivé dans les Hauts', controle: 'general',
    fiche: 'Arbuste de climat frais aux grandes feuilles ovales. Chaque boule est faite de dizaines de petites fleurs à quatre sépales colorés, bleues, violettes ou roses.',
    construire: function (ctx) {
      var R = ctx.R, H = ctx.H, nb = 5 + (ctx.q > 0 ? 1 : 0), i, k, G = ctx.geo('ecorce'), Gf = ctx.geo('feuille', 'limbeLarge');
      ctx.centre = [0, H * 0.5, 0];
      for (i = 0; i < nb; i++) {
        var az = i / nb * TAU + R.a(-0.3, 0.3), top = [Math.cos(az) * H * R.a(0.1, 0.32), H * R.a(0.7, 0.9), Math.sin(az) * H * R.a(0.1, 0.32)];
        tube(ctx, G, [[0, 0, 0], melange([0, 0, 0], top, 0.5), top], [H * 0.016, H * 0.014, H * 0.012], 5, function (t) { return melange(hex('#7a6a48'), hex('#6a9a48'), t); }, { k: H * 0.04 });
        for (k = 1; k <= 3; k++) { var p = melange([0, 0, 0], top, 0.3 + k * 0.22), an = az + k * 1.7; [0, PI].forEach(function (o2) { lame(ctx, Gf, p, norm([Math.cos(an + o2) * 0.85, 0.4, Math.sin(an + o2) * 0.85]), H * R.a(0.24, 0.3), H * 0.2, { col: bruitCouleur(hex('#2e7438'), R, 0.08), col2: hex('#52a04a'), segs: 3, courbe: 0.45, centre: ctx.centre, melangeN: 0.3 }); }); }
        ctx.ancres.push({ p: top, d: [0, 1, 0], k: ctx.ancres.length });
      }
    },
    decor: function (ctx, e) {
      if (!e.fleurs) return;
      var G = ctx.geo('fleur', 'petale'), H = ctx.H, teintes = [[hex('#4a62c8'), hex('#9cb0f0')], [hex('#7a58c0'), hex('#c0a8f0')], [hex('#c4568c'), hex('#f4b0d0')]];
      ctx.pourAncres(function (a, i, r) {
        var t = teintes[r.i(0, 2)], n = 26 + ctx.q * 14, j, R0 = H * 0.11, cc = add(a.p, [0, R0 * 0.8, 0]);
        for (j = 0; j < n; j++) {
          var u = Math.acos(1 - r.u() * 0.9), v = r.a(0, TAU), nrm = norm([Math.sin(u) * Math.cos(v), Math.cos(u), Math.sin(u) * Math.sin(v)]), c = add(cc, mul(nrm, R0));
          corolle(ctx, G, c, nrm, 4, H * 0.04, H * 0.035, t[0], t[1], { relev: 0.2, courbe: 0.2, rot: r.a(0, TAU) });
        }
      });
    }
  });

  espece('oiseauparadis', {
    nom: 'Oiseau de paradis', latin: 'Strelitzia reginae', famille: 'Strélitziacées', type: 'fleur cultivée', fleuri: true, H: 1.4, origine: 'Originaire d\'Afrique du Sud', controle: 'general',
    fiche: 'Grandes feuilles en raquette sur de longues tiges. La fleur sort d\'une bractée en forme de bec : trois sépales orange se dressent comme une crête, avec deux pétales bleus.',
    construire: function (ctx) {
      var R = ctx.R, H = ctx.H, nb = 7 + ctx.q, i, G = ctx.geo('ecorce'), Gf = ctx.geo('feuille', 'limbeLarge');
      ctx.centre = [0, H * 0.45, 0];
      for (i = 0; i < nb; i++) {
        var az = i * 2.399, el = 1.0 - (i % 3) * 0.12, d = [Math.cos(az) * Math.cos(el) * 0.5, Math.sin(el), Math.sin(az) * Math.cos(el) * 0.5], top = mul(norm(d), H * R.a(0.5, 0.7));
        tube(ctx, G, [[0, 0, 0], melange([0, 0, 0], top, 0.5), top], [H * 0.014, H * 0.012, H * 0.01], 5, function () { return hex('#5b8a3e'); }, { k: H * 0.04 });
        lame(ctx, Gf, top, norm([d[0], 0.8, d[2]]), H * R.a(0.4, 0.5), H * 0.22, { col: bruitCouleur(hex('#2a6e36'), R, 0.08), col2: hex('#4a964a'), segs: 3, courbe: 0.5, centre: ctx.centre, melangeN: 0.3 });
        if (i < 3) ctx.ancres.push({ p: [Math.cos(az) * H * 0.18, H * R.a(0.95, 1.15), Math.sin(az) * H * 0.18], d: [Math.cos(az), 0.3, Math.sin(az)], k: ctx.ancres.length });
      }
    },
    decor: function (ctx, e) {
      if (!e.fleurs) return;
      var G = ctx.geo('fleur', 'pointue'), Gt = ctx.geo('ecorce'), H = ctx.H;
      ctx.pourAncres(function (a, i, r) {
        var b = [a.p[0] * 0.3, 0, a.p[2] * 0.3], out = norm([a.d[0], 0.15, a.d[2]]), side = perp(out), j;
        tube(ctx, Gt, [b, melange(b, a.p, 0.5), a.p], [H * 0.012, H * 0.011, H * 0.01], 5, function () { return hex('#6a9a48'); }, { k: H * 0.03 });
        lame(ctx, G, a.p, norm(add(out, [0, 0.2, 0])), H * 0.2, H * 0.06, { col: hex('#5a7a3a'), col2: hex('#8a4a58'), segs: 2, courbe: 0.1, amp: H * 0.02, haut: [0, 1, 0] });
        for (j = -1; j <= 1; j++) lame(ctx, G, add(a.p, [0, H * 0.02, 0]), norm(add(add(out, [0, 1.1, 0]), mul(side, j * 0.35))), H * 0.17, H * 0.045, { col: hex('#e86a12'), col2: hex('#ffb82a'), segs: 2, courbe: 0.05, amp: H * 0.02, haut: side });
        for (j = -1; j <= 1; j += 2) lame(ctx, G, add(a.p, [0, H * 0.02, 0]), norm(add(add(out, [0, 0.8, 0]), mul(side, j * 0.12))), H * 0.13, H * 0.04, { col: hex('#1a3ea8'), col2: hex('#4a74d8'), segs: 2, courbe: 0.1, amp: H * 0.02, haut: side });
      });
    }
  });

  espece('roseporcelaine', {
    nom: 'Rose de porcelaine', latin: 'Etlingera elatior', famille: 'Zingibéracées', type: 'fleur : grande plante', fleuri: true, H: 3, origine: 'Originaire d\'Asie du Sud-Est (Indonésie, Malaisie)', controle: 'general',
    fiche: 'Grande plante de la famille du gingembre, aux tiges garnies de longues feuilles. La « fleur » est une torche de bractées épaisses, rouge rose, portée par sa propre tige et ressemblant à une rose de cire.',
    construire: function (ctx) {
      var R = ctx.R, H = ctx.H, nb = 3, i, k, G = ctx.geo('ecorce'), Gf = ctx.geo('feuille', 'limbeLarge'), nf = 12 + ctx.q * 3;
      ctx.centre = [0, H * 0.5, 0];
      for (i = 0; i < nb; i++) {
        var az = i / nb * TAU + R.a(-0.4, 0.4), d = [Math.cos(az), 0, Math.sin(az)], top = [d[0] * H * 0.18, H * R.a(0.75, 0.95), d[2] * H * 0.18], mid = [d[0] * H * 0.08, H * 0.45, d[2] * H * 0.08];
        tube(ctx, G, [[d[0] * H * 0.03, 0, d[2] * H * 0.03], mid, top], [H * 0.017, H * 0.014, H * 0.011], 5, function (t) { return melange(hex('#6a8a3e'), hex('#7aa04a'), t); }, { k: H * 0.04 });
        for (k = 0; k < nf; k++) { var u = 0.3 + 0.7 * k / nf, p = melange(mid, top, (u - 0.45) / 0.55 > 0 ? (u - 0.45) / 0.55 : 0), an = az + k * 2.5; if (u < 0.45) p = melange([d[0] * H * 0.03, 0, d[2] * H * 0.03], mid, u / 0.45); lame(ctx, Gf, p, norm([Math.cos(an) * 0.8, 0.5, Math.sin(an) * 0.8]), H * R.a(0.26, 0.34), H * 0.1, { col: bruitCouleur(hex('#2a6e36'), R, 0.08), col2: hex('#4a964a'), segs: 3, courbe: 0.45, centre: ctx.centre, melangeN: 0.3 }); }
      }
      ctx.ancres.push({ p: [H * 0.34, H * 0.4, H * 0.05], d: [0, 1, 0], k: ctx.ancres.length });
    },
    decor: function (ctx, e) {
      if (!e.fleurs) return;
      var G = ctx.geo('fleur', 'pointue'), Gt = ctx.geo('ecorce'), H = ctx.H;
      ctx.pourAncres(function (a, i, r) {
        var b = [a.p[0] * 0.5, 0, a.p[2] * 0.5], top = add(a.p, [0, H * 0.04, 0]), ring;
        tube(ctx, Gt, [b, melange(b, top, 0.5), top], [H * 0.014, H * 0.012, H * 0.011], 5, function () { return hex('#a8503e'); }, { k: H * 0.03 });
        for (ring = 0; ring < 7; ring++) {
          var c = add(top, [0, ring * H * 0.028, 0]), n = Math.max(5, 12 - ring), L = H * 0.13 * (1 - ring * 0.09), cols = ring < 5 ? [hex('#9e1530'), hex('#e0405a')] : [hex('#e8a040'), hex('#f6d070')];
          corolle(ctx, G, c, [0, 1, 0], n, L, H * 0.085 * (1 - ring * 0.05), cols[0], cols[1], { relev: 0.15 + ring * 0.2, courbe: 0.2, rot: ring * 0.5, amp: H * 0.01 });
        }
      });
    }
  });

  /* ------------------------------------------------------------------ le moteur de flore */
  var SHADER_VENT = {
    en: 'attribute vec2 aVent;\nuniform float uT;\nuniform float uF;\n',
    deb: [
      'vec3 transformed = vec3( position );',
      'float kv = aVent.x;',
      'float phv = aVent.y;',
      '#ifdef USE_INSTANCING',
      '  phv += instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23;',
      '#endif',
      'float rafale = 0.65 + 0.35 * sin( uT * 0.35 + phv * 0.1 );',
      'float bal = sin( uT * 1.7 + phv ) * 0.55 + sin( uT * 3.1 + phv * 1.7 ) * 0.25;',
      'transformed.x += ( bal * 0.5 + uF * 1.6 * rafale ) * kv;',
      'transformed.z += ( cos( uT * 1.35 + phv ) * 0.3 + uF * 0.45 * rafale ) * kv;',
      'transformed.y -= abs( uF * rafale ) * kv * 0.25;'
    ].join('\n')
  };

  /* ------------------------------------------------------------------ performances (acquis du labo botanique) */
  /* profils de paysage : rayon et taille de secteur en mètres, plafond de triangles à l'écran */
  var PROFILS = {
    mobile: { rayon: 128, secteur: 32, maxSecteurs: 48, maxTriangles: 150000, charges: 2 },
    bureau: { rayon: 256, secteur: 64, maxSecteurs: 64, maxTriangles: 600000, charges: 4 }
  };
  /* budgets de triangles par plante et par niveau de détail (0 = le plus beau) pour mobile */
  var BUDGET_PLANTE = [9000, 3500, 900];
  /* niveau de détail selon la distance, avec hystérésis pour qu'une plante ne clignote pas entre deux niveaux */
  function lodPourDistance(d, prec) {
    if (!(d >= 0) || !isFinite(d)) throw new Error('KwFX.flore3d : distance invalide');
    prec = prec == null ? 0 : prec;
    if (prec === 0) return d > 55 ? 2 : d > 22 ? 1 : 0;
    if (prec === 1) return d < 18 ? 0 : d > 55 ? 2 : 1;
    return d < 18 ? 0 : d < 50 ? 1 : 2;
  }

  function Flore(fx, o) {
    var T = o.THREE;
    if (!T || !o.scene) throw new Error('KwFX.flore3d : il faut THREE et scene');
    var self = this;
    this.fx = fx; this.T = T; this.scene = o.scene; this.o = o;
    var q = o.qualite;
    if (q == null || q === 'auto') { var pm = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 4, mob = typeof navigator !== 'undefined' && /iPhone|iPad|Android/i.test(navigator.userAgent || ''); q = mob ? 1 : (pm >= 8 ? 2 : 1); }
    this.q = borne(q | 0, 0, 2); this.qf = [0.55, 0.8, 1][this.q]; this.cotes = [4, 5, 7][this.q];
    this.uni = { uT: { value: 0 }, uF: { value: 0.12 } };
    this.vent01 = 0.12; this.ventCible = 0.12; this.rafale = null;
    this.textures = {}; this.materiaux = {}; this.plantes = []; this.groupes = []; this.anims = []; this.mort = false; this.t = 0;
  }

  Flore.prototype.texture = function (nom) {
    if (!nom) return null;
    if (this.textures[nom] === undefined) this.textures[nom] = fabriquerTexture(this.T, nom);
    return this.textures[nom];
  };
  Flore.prototype.materiau = function (mat, tex) {
    var key = mat + '|' + (tex || ''), T = this.T, self = this;
    if (this.materiaux[key]) return this.materiaux[key];
    var feuille = mat === 'feuille', fleur = mat === 'fleur';
    var m = new T.MeshStandardMaterial({ vertexColors: true, roughness: mat === 'fruit' ? 0.38 : feuille ? 0.62 : fleur ? 0.5 : 0.92, metalness: 0, side: (feuille || fleur) ? T.DoubleSide : T.FrontSide });
    if (tex) { var tx = this.texture(tex); if (tx) { m.map = tx; m.alphaTest = 0.45; m.alphaToCoverage = true; m.transparent = false; } }
    var uni = this.uni;
    var double = feuille || fleur;
    var lift = feuille ? '0.30' : fleur ? '0.42' : mat === 'fruit' ? '0.14' : '0.06';
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uT = uni.uT; sh.uniforms.uF = uni.uF;
      sh.vertexShader = SHADER_VENT.en + sh.vertexShader.replace('#include <begin_vertex>', SHADER_VENT.deb);
      /* le feuillage est éclairé pareil des deux côtés (normales de couronne), sans face arrière noire */
      if (double) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;'));
      /* éclairage de ciel : la couleur propre de la plante reste lisible à l'ombre, comme la lumière qui traverse les feuilles */
      sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * ' + lift + ';\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = function () { return 'kwfx-flore-vent-' + lift; };
    this.materiaux[key] = m;
    return m;
  };

  /* construit les géométries d'une plante (même graine et mêmes options : toujours le même arbre) */
  Flore.prototype.fabriquer = function (id, o) {
    var esp = ESPECES[id]; if (!esp) throw new Error('KwFX.flore3d : espèce inconnue « ' + id + ' »');
    var graine = o.graine == null ? 1 : o.graine, self = this;
    var qq = o.q == null ? this.q : borne(o.q | 0, 0, 2), ctx = { esp: esp, R: alea(graine * 7919 + 13), q: qq, qf: o.qf != null ? o.qf : [0.55, 0.8, 1][qq], cotes: o.cotes != null ? o.cotes : [4, 5, 7][qq], ramMax: o.ramification, fin: o.finesse == null ? 1 : o.finesse, H: esp.H * (o.taille || 1), y0: 0, geos: {}, ancres: [], fruitsPos: [], manque: o.manque || {}, centre: [0, esp.H * 0.5, 0] };
    ctx.geo = function (mat, tex) { var k = mat + '|' + (tex || ''); if (!ctx.geos[k]) { ctx.geos[k] = new Geo(); ctx.geos[k].mat = mat; ctx.geos[k].tex = tex || null; } return ctx.geos[k]; };
    ctx.RA = function (i) { return alea(graine * 104729 + i * 31 + 7); };
    ctx.pourAncres = function (f) { ctx.ancres.forEach(function (a, i) { if (ctx.manque[i]) return; var n0 = ctx.fruitsPos.length; f(a, i, ctx.RA(i)); }); };
    esp.construire(ctx);
    var etat = { fleurs: o.fleurs == null ? (id === 'anthurium' || !!esp.fleuri) : !!o.fleurs, fruits: !!o.fruits };
    if (esp.decor) esp.decor.call(esp, ctx, etat);
    return ctx;
  };

  Flore.prototype.creer = function (id, o) {
    o = o || {}; var T = this.T, self = this, esp = ESPECES[id];
    var opt = { graine: o.graine, taille: o.taille, fleurs: o.fleurs, fruits: o.fruits, manque: {} };
    var groupe = new T.Group(), enfants = [], p = { id: id, esp: esp, objet: groupe, graine: o.graine == null ? 1 : o.graine, etat: { fleurs: opt.fleurs, fruits: opt.fruits }, vivante: true };
    var secoue = { a: 0, v: 0 };
    function bati() {
      enfants.forEach(function (m) { groupe.remove(m); m.geometry.dispose(); }); enfants = [];
      var ctx = self.fabriquer(id, opt); p.ctx = ctx; p.hauteur = ctx.H;
      Object.keys(ctx.geos).forEach(function (k) {
        var g = ctx.geos[k]; if (g.vide()) return;
        var m = new T.Mesh(g.geometrie(T), self.materiau(g.mat, g.tex)); m.castShadow = true; m.receiveShadow = g.mat === 'ecorce' || g.mat === 'fruit'; m.frustumCulled = true;
        enfants.push(m); groupe.add(m);
      });
    }
    bati();
    if (o.position) groupe.position.set(o.position[0], o.position[1], o.position[2]);
    if (o.rotation != null) groupe.rotation.y = o.rotation;
    if (o.echelle) groupe.scale.setScalar(o.echelle);
    p.base = groupe.scale.x;
    this.scene.add(groupe); this.plantes.push(p);
    p.regler = function (e) { e = e || {}; if (e.fleurs != null) opt.fleurs = !!e.fleurs; if (e.fruits != null) opt.fruits = !!e.fruits; if (e.fleurs != null || e.fruits != null) { opt.manque = {}; } bati(); return p; };
    p.fruits = function () {
      var m = groupe.matrixWorld; groupe.updateMatrixWorld(true);
      return p.ctx.fruitsPos.filter(function (f) { return !opt.manque[f.i]; }).map(function (f) { var v = new T.Vector3(f.p[0], f.p[1], f.p[2]).applyMatrix4(groupe.matrixWorld); return { i: f.i, x: v.x, y: v.y, z: v.z, couleur: f.couleur }; });
    };
    p.cueillir = function (i) {
      var l = p.fruits(), f = null; if (i == null) f = l[0]; else for (var k = 0; k < l.length; k++) if (l[k].i === i) f = l[k];
      if (!f) return null; opt.manque[f.i] = true; bati(); p.secouer(0.6); return f;
    };
    p.secouer = function (force) { secoue.v += (force == null ? 1 : force) * 2.2; return p; };
    p.pousser = function (ms) {
      return new Promise(function (ok) { groupe.scale.setScalar(0.001); self.anims.push({ p: p, t: 0, d: (ms || 2500) / 1000, ok: ok, k: p.base }); });
    };
    p._secoue = secoue; p._groupe = groupe;
    p.maj = function () { };
    p.liberer = function () { self.retirer(p); };
    return p;
  };

  Flore.prototype.retirer = function (p) {
    var i = this.plantes.indexOf(p); if (i >= 0) this.plantes.splice(i, 1);
    this.scene.remove(p._groupe); p._groupe.traverse(function (m) { if (m.geometry) m.geometry.dispose(); });
    p.vivante = false;
  };

  Flore.prototype.maj = function (dt) {
    dt = Math.min(dt || 0.016, 0.1); this.t += dt; this.uni.uT.value = this.t;
    /* la force du vent se rapproche de la consigne, avec des rafales */
    var cible = this.ventCible * (1 + 0.35 * Math.sin(this.t * 0.37) * Math.sin(this.t * 0.11));
    this.vent01 += (cible - this.vent01) * Math.min(1, dt * 1.5); this.uni.uF.value = this.vent01 * 0.55;
    var i;
    for (i = this.anims.length - 1; i >= 0; i--) {
      var a = this.anims[i]; a.t += dt; var u = Math.min(1, a.t / a.d), e = 1 + 2.4 * Math.pow(u - 1, 3) + 1.4 * Math.pow(u - 1, 2);
      var s = Math.max(0.001, e) * a.k;
      a.p._groupe.scale.set(s * (0.75 + 0.25 * u), s, s * (0.75 + 0.25 * u));
      if (u >= 1) { a.p._groupe.scale.setScalar(a.k); this.anims.splice(i, 1); a.ok(); }
    }
    for (i = 0; i < this.plantes.length; i++) {
      var p = this.plantes[i], s2 = p._secoue; if (Math.abs(s2.a) < 0.0005 && Math.abs(s2.v) < 0.0005) { if (s2.a !== 0) { s2.a = 0; p._groupe.rotation.z = 0; p._groupe.rotation.x = 0; } continue; }
      s2.v += -s2.a * 90 * dt - s2.v * 3.2 * dt; s2.a += s2.v * dt;
      p._groupe.rotation.z = s2.a * 0.05; p._groupe.rotation.x = s2.a * 0.03;
    }
  };
  Flore.prototype.vent = function (force, duree) { this.ventCible = Math.max(0, force == null ? 0.12 : force); return this; };

  Flore.prototype.especes = function () {
    return Object.keys(ESPECES).map(function (k) { var e = ESPECES[k]; return { id: k, nom: e.nom, creole: e.creole || null, latin: e.latin, famille: e.famille, type: e.type, fleuri: !!e.fleuri, hauteur: e.H, origine: e.origine, fiche: e.fiche, controle: e.controle }; });
  };

  /* forêt : beaucoup d'arbres en instances, avec quelques variantes par espèce */
  Flore.prototype.foret = function (o) {
    o = o || {}; var T = this.T, self = this, R = alea(o.graine == null ? 1 : o.graine), ids = o.especes || [o.espece || 'letchi'];
    var n = o.n || 30, zone = o.zone || { x: 0, z: 0, rayon: 20 }, vars = o.variantes || 3, groupe = new T.Group(), i, j;
    var types = ids.map(function (id) {
      var V = []; for (j = 0; j < vars; j++) { var ctx = self.fabriquer(id, { graine: (o.graine || 1) * 100 + j * 17 + 3, fruits: o.fruits, fleurs: o.fleurs }); V.push({ ctx: ctx, pos: [] }); }
      return { id: id, V: V, ray: Math.max(1, ESPECES[id].H * 0.25) };
    });
    var posees = [], essais = 0, haut = o.hauteurSol || function () { return 0; };
    while (posees.length < n && essais < n * 30) {
      essais++;
      var x, z;
      if (zone.rayon) { var a = R.a(0, TAU), r = Math.sqrt(R.u()) * zone.rayon; x = zone.x + Math.cos(a) * r; z = zone.z + Math.sin(a) * r; }
      else { x = zone.x + R.a(-0.5, 0.5) * zone.l; z = zone.z + R.a(-0.5, 0.5) * zone.p; }
      var ty = types[R.i(0, types.length - 1)], ok = true;
      for (j = 0; j < posees.length; j++) { var dx = posees[j].x - x, dz = posees[j].z - z, mn = (posees[j].r + ty.ray) * (o.espace || 0.7); if (dx * dx + dz * dz < mn * mn) { ok = false; break; } }
      if (ok && o.eviter) o.eviter.forEach(function (e) { var dx = e.x - x, dz = e.z - z; if (dx * dx + dz * dz < (e.r + ty.ray) * (e.r + ty.ray)) ok = false; });
      if (!ok) continue;
      posees.push({ x: x, z: z, r: ty.ray });
      var v = ty.V[R.i(0, vars - 1)], sc = R.a((o.echelle || [0.8, 1.25])[0], (o.echelle || [0.8, 1.25])[1]);
      v.pos.push({ x: x, y: haut(x, z), z: z, ry: R.a(0, TAU), s: sc });
    }
    var meshes = [], m4 = new T.Matrix4(), q4 = new T.Quaternion(), e3 = new T.Euler(), s3 = new T.Vector3(), p3 = new T.Vector3(), up = new T.Vector3(0, 1, 0);
    types.forEach(function (ty) {
      ty.V.forEach(function (v) {
        if (!v.pos.length) return;
        Object.keys(v.ctx.geos).forEach(function (k) {
          var g = v.ctx.geos[k]; if (g.vide()) return;
          var im = new T.InstancedMesh(g.geometrie(T), self.materiau(g.mat, g.tex), v.pos.length); im.frustumCulled = false; im.castShadow = true; im.receiveShadow = g.mat === 'ecorce' || g.mat === 'fruit';
          v.pos.forEach(function (p, i) { q4.setFromAxisAngle(up, p.ry); s3.set(p.s, p.s, p.s); p3.set(p.x, p.y, p.z); m4.compose(p3, q4, s3); im.setMatrixAt(i, m4); });
          im.instanceMatrix.needsUpdate = true; groupe.add(im); meshes.push(im);
        });
      });
    });
    this.scene.add(groupe);
    var res = { objet: groupe, nombre: posees.length, positions: posees, liberer: function () { self.scene.remove(groupe); meshes.forEach(function (m) { m.geometry.dispose(); m.dispose && m.dispose(); }); } };
    this.groupes.push(res);
    return res;
  };

  /* réglages de fabrication par niveau de détail : 0 = le plus beau, 2 = silhouette très simple */
  Flore.prototype.reglagesLod = function (lod) {
    if (lod === 0) return { q: this.q };
    if (lod === 1) return this.q > 0 ? { q: this.q - 1, ramification: 1, finesse: 0.6 } : { q: 0, qf: 0.35, ramification: 1, finesse: 0.6 };
    return { q: 0, qf: 0.12, cotes: 3, ramification: 0, finesse: 0.25 };
  };

  /* triangles de chaque espèce à chaque niveau de détail, comparés au budget par plante */
  Flore.prototype.audit = function (ids) {
    var self = this; ids = ids || Object.keys(ESPECES);
    return ids.map(function (id) {
      var tri = [0, 1, 2].map(function (lod) { var r = self.reglagesLod(lod), c = self.fabriquer(id, { graine: 1, fruits: false, fleurs: false, q: r.q, qf: r.qf, cotes: r.cotes, ramification: r.ramification, finesse: r.finesse }), n = 0; Object.keys(c.geos).forEach(function (k) { n += c.geos[k].i.length / 3; }); return n; });
      return { id: id, triangles: tri, budget: BUDGET_PLANTE.slice(), ok: tri.every(function (n, i) { return n <= BUDGET_PLANTE[i]; }) };
    });
  };

  /* paysage : des milliers de plantes par secteurs chargés autour de la caméra, trois niveaux de détail,
     plafond de triangles, instances regroupées (peu d'appels de dessin). Même graine : même paysage. */
  Flore.prototype.paysage = function (o) {
    o = o || {}; var T = this.T, self = this;
    var ids = o.especes || ['letchi', 'manguier', 'vacoa'];
    ids.forEach(function (id) { if (!ESPECES[id]) throw new Error('KwFX.flore3d : espèce inconnue « ' + id + ' »'); });
    var nomProfil = o.profil || (this.q >= 2 ? 'bureau' : 'mobile'), prof = PROFILS[nomProfil];
    if (!prof) throw new Error('KwFX.flore3d : profil inconnu « ' + nomProfil + ' »');
    var P = { rayon: o.rayon || prof.rayon, secteur: o.secteur || prof.secteur, maxSecteurs: o.maxSecteurs || prof.maxSecteurs, maxTriangles: o.maxTriangles || prof.maxTriangles, charges: o.charges || prof.charges };
    Object.keys(P).forEach(function (k) { if (!isFinite(P[k]) || P[k] <= 0) throw new Error('KwFX.flore3d : réglage invalide « ' + k + ' »'); });
    var graine = o.graine == null ? 1 : o.graine, esp = o.espacement || 4, vars = o.variantes || 3, dens = o.densite == null ? 0.6 : o.densite;
    var echantillon = o.echantillon || function () { return 0; }, poids = o.poids || ids.map(function () { return 1; });
    var pTot = poids.reduce(function (a, b) { return a + b; }, 0);
    var echelle = o.echelle || [0.8, 1.25], intervalle = o.intervalle == null ? 100 : o.intervalle;
    var groupe = new T.Group(); this.scene.add(groupe);
    var secteurs = {}, geoms = {}, seaux = {}, trame = 0, dernier = null, derniereCle = '', tMs = -1e9, stats = {};
    var m4 = new T.Matrix4(), q4 = new T.Quaternion(), s3 = new T.Vector3(), p3 = new T.Vector3(), up = new T.Vector3(0, 1, 0), fr = new T.Frustum(), pv = new T.Matrix4(), sph = new T.Sphere();

    function charger(sx, sz) {
      var S = P.secteur, R = alea(((graine | 0) ^ Math.imul(sx, 73856093) ^ Math.imul(sz, 19349663)) >>> 0), n = Math.max(1, Math.floor(S / esp)), plantes = [], i, j;
      for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
        var x = sx * S + (i + R.u()) * (S / n), z = sz * S + (j + R.u()) * (S / n), tirage = R.u() * pTot, t = 0, acc = 0, v = R.i(0, vars - 1), ry = R.a(0, TAU), sc = R.a(echelle[0], echelle[1]);
        if (R.u() > dens) continue;
        for (t = 0; t < poids.length - 1; t++) { acc += poids[t]; if (tirage < acc) break; }
        var y = echantillon(x, z); if (y == null || !isFinite(y)) continue;
        plantes.push({ x: x, y: y, z: z, ry: ry, s: sc, t: t, v: v, lod: 0, init: false, d: 0 });
      }
      return { id: sx + ',' + sz, sx: sx, sz: sz, plantes: plantes, vu: trame };
    }
    function jeu(t, v, lod) {
      var k = ids[t] + ':' + v + ':' + lod;
      if (!geoms[k]) {
        var r = self.reglagesLod(lod), c = self.fabriquer(ids[t], { graine: graine * 100 + v * 17 + 3, fruits: o.fruits, fleurs: o.fleurs, q: r.q, qf: r.qf, cotes: r.cotes, ramification: r.ramification, finesse: r.finesse }), g = [], tri = 0;
        Object.keys(c.geos).forEach(function (kk) { var G = c.geos[kk]; if (G.vide()) return; tri += G.i.length / 3; g.push({ geom: G.geometrie(T), mat: G.mat, tex: G.tex }); });
        geoms[k] = { g: g, tri: tri };
      }
      return geoms[k];
    }
    function seau(cle, idx, gg, n, lod) {
      var k = cle + '#' + idx, b = seaux[k];
      if (!b || b.cap < n) {
        if (b) { groupe.remove(b.im); b.im.dispose && b.im.dispose(); }
        var cap = Math.max(16, Math.pow(2, Math.ceil(Math.log(n) / Math.LN2)));
        var im = new T.InstancedMesh(gg.geom, self.materiau(gg.mat, gg.tex), cap); im.frustumCulled = false; im.castShadow = lod === 0; im.receiveShadow = gg.mat === 'ecorce' || gg.mat === 'fruit';
        groupe.add(im); b = seaux[k] = { im: im, cap: cap };
      }
      return b;
    }

    function maj(cam, opt) {
      opt = opt || {}; trame++;
      var pos = cam.position || cam, cx = pos.x, cz = pos.z;
      if (!isFinite(cx) || !isFinite(cz)) throw new Error('KwFX.flore3d : caméra invalide');
      var S = P.secteur, cand = [], sx, sz, a0 = Math.floor((cx - P.rayon) / S), a1 = Math.floor((cx + P.rayon) / S), b0 = Math.floor((cz - P.rayon) / S), b1 = Math.floor((cz + P.rayon) / S);
      for (sx = a0; sx <= a1; sx++) for (sz = b0; sz <= b1; sz++) {
        var dx = (sx + 0.5) * S - cx, dz = (sz + 0.5) * S - cz, d = Math.sqrt(dx * dx + dz * dz);
        if (d <= P.rayon + S * 0.71) cand.push({ sx: sx, sz: sz, d: d });
      }
      cand.sort(function (a, b) { return a.d - b.d; }); cand = cand.slice(0, P.maxSecteurs);
      var charges = 0, vus = [], cle = '';
      cand.forEach(function (c) {
        var k = c.sx + ',' + c.sz, sec = secteurs[k];
        if (!sec && charges < P.charges) { sec = secteurs[k] = charger(c.sx, c.sz); charges++; }
        if (sec) { sec.vu = trame; vus.push(sec); cle += k + ';'; }
      });
      var ks = Object.keys(secteurs);
      if (ks.length > P.maxSecteurs) ks.sort(function (a, b) { return secteurs[a].vu - secteurs[b].vu; }).slice(0, ks.length - P.maxSecteurs).forEach(function (k) { delete secteurs[k]; });
      var now = (typeof performance !== 'undefined' ? performance.now() : trame * 16), bougé = !dernier || Math.hypot(cx - dernier.x, cz - dernier.z) > 1.5, tourne = false;
      if (cam.isCamera && dernier && dernier.q) tourne = Math.abs(cam.quaternion.dot(dernier.q)) < 0.9995;
      if (!opt.force && cle === derniereCle && !bougé && !tourne) return stats;
      if (!opt.force && cle === derniereCle && now - tMs < intervalle) return stats;
      tMs = now; derniereCle = cle; dernier = { x: cx, z: cz, q: cam.isCamera ? cam.quaternion.clone() : null };
      if (cam.isCamera) { cam.updateMatrixWorld(); pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pv); }
      /* plantes à portée, niveau de détail avec hystérésis, hors champ écartées */
      var liste = [], cachees = 0, hors = 0;
      vus.forEach(function (sec) { sec.plantes.forEach(function (p) {
        var dx = p.x - cx, dz = p.z - cz, d = Math.sqrt(dx * dx + dz * dz);
        if (d > P.rayon) return;
        if (cam.isCamera) { var h = ESPECES[ids[p.t]].H * p.s; sph.center.set(p.x, p.y + h * 0.5, p.z); sph.radius = h * 0.75 + 1; if (d > 6 && !fr.intersectsSphere(sph)) { hors++; return; } }
        p.d = d; p.lod = lodPourDistance(d, p.init ? p.lod : 0); p.init = true; liste.push(p);
      }); });
      /* plafond de triangles : on dégrade les plus lointaines, puis on retire les plus lointaines */
      var tri = 0; liste.forEach(function (p) { tri += jeu(p.t, p.v, p.lod).tri; });
      if (tri > P.maxTriangles) {
        liste.sort(function (a, b) { return b.d - a.d; });
        for (var i = 0; i < liste.length && tri > P.maxTriangles; i++) { var p = liste[i]; if (p.lod < 2) { tri -= jeu(p.t, p.v, p.lod).tri; p.lod = 2; tri += jeu(p.t, p.v, 2).tri; } }
        var garde = liste.length;
        while (garde > 0 && tri > P.maxTriangles) { var q = liste[liste.length - garde]; tri -= jeu(q.t, q.v, q.lod).tri; garde--; cachees++; }
        liste = liste.slice(liste.length - garde);
      }
      /* regroupement par espèce, variante et niveau de détail, une seule instance par appel de dessin */
      var groupes = {}, lods = [0, 0, 0];
      liste.forEach(function (p) { var k = p.t + ':' + p.v + ':' + p.lod; (groupes[k] = groupes[k] || []).push(p); lods[p.lod]++; });
      Object.keys(seaux).forEach(function (k) { seaux[k].im.count = 0; seaux[k].im.visible = false; });
      var appels = 0;
      Object.keys(groupes).forEach(function (k) {
        var tp = k.split(':'), t = +tp[0], v = +tp[1], lod = +tp[2], L = groupes[k], J = jeu(t, v, lod);
        J.g.forEach(function (gg, idx) {
          var b = seau(ids[t] + ':' + v + ':' + lod, idx, gg, L.length, lod);
          L.forEach(function (p, i) { q4.setFromAxisAngle(up, p.ry); s3.set(p.s, p.s, p.s); p3.set(p.x, p.y, p.z); m4.compose(p3, q4, s3); b.im.setMatrixAt(i, m4); });
          b.im.count = L.length; b.im.visible = true; b.im.instanceMatrix.needsUpdate = true; appels++;
        });
      });
      stats = { secteurs: vus.length, chargesImage: charges, plantes: liste.length, retirees: cachees, horsChamp: hors, triangles: tri, lod: lods, plafond: P.maxTriangles, appelsDeDessin: appels, profil: nomProfil, rayon: P.rayon };
      return stats;
    }

    var res = {
      objet: groupe, config: P, maj: maj, stats: function () { return stats; },
      secteursCharges: function () { return Object.keys(secteurs).length; },
      plantes: function (sx, sz) { var s2 = secteurs[sx + ',' + sz]; return s2 ? s2.plantes.map(function (p) { return { x: p.x, y: p.y, z: p.z, espece: ids[p.t], variante: p.v }; }) : null; },
      liberer: function () { self.scene.remove(groupe); Object.keys(seaux).forEach(function (k) { seaux[k].im.dispose && seaux[k].im.dispose(); }); Object.keys(geoms).forEach(function (k) { geoms[k].g.forEach(function (g) { g.geom.dispose(); }); }); seaux = {}; geoms = {}; secteurs = {}; }
    };
    this.groupes.push(res);
    return res;
  };

  /* herbe : des touffes en instances, qui se couchent au vent */
  Flore.prototype.herbe = function (o) {
    o = o || {}; var T = this.T, R = alea(o.graine == null ? 5 : o.graine), z = o.zone || { x: 0, z: 0, l: 20, p: 20 };
    var n = Math.round((o.densite || 3) * z.l * z.p * [0.4, 0.7, 1][this.q]), G = new Geo(), i, j;
    var ctx = { H: 1, y0: 0 };
    for (j = 0; j < 3; j++) {                   /* trois cartes croisées */
      var an = j / 3 * PI, d = [Math.cos(an), 0, Math.sin(an)], b = mul(d, -0.25), idx = G.p.length / 3;
      var up = [0, 1, 0], bas = add([0, 0, 0], b), top = add([0, 0.5, 0], b), tl = mul(d, 0.5);
      G.v(add(bas, mul(d, 0)), [0, 1, 0], [1, 1, 1], [0, 0], 0, 0); G.v(add(bas, tl), [0, 1, 0], [1, 1, 1], [1, 0], 0, 0);
      G.v(add(top, tl), [0, 1, 0], [1, 1, 1], [1, 1], 0.1, 1); G.v(add(top, [0, 0, 0]), [0, 1, 0], [1, 1, 1], [0, 1], 0.1, 1);
      G.q(idx, idx + 1, idx + 2, idx + 3);
    }
    /* texture : v=0 en bas, la touffe pousse vers le haut ; la couleur vient du sommet */
    var geom = G.geometrie(T), mat = this.materiau('feuille', 'herbe').clone();
    mat.onBeforeCompile = this.materiau('feuille', 'herbe').onBeforeCompile; mat.vertexColors = false; mat.color = new T.Color(o.couleur || '#6a9a42');
    var im = new T.InstancedMesh(geom, mat, n), m4 = new T.Matrix4(), q4 = new T.Quaternion(), s3 = new T.Vector3(), p3 = new T.Vector3(), up3 = new T.Vector3(0, 1, 0), col = new T.Color();
    var haut = o.hauteurSol || function () { return 0; };
    for (i = 0; i < n; i++) {
      var x = z.x + R.a(-0.5, 0.5) * z.l, zz = z.z + R.a(-0.5, 0.5) * z.p, s = R.a(0.5, 1.2) * (o.hauteur || 0.5);
      q4.setFromAxisAngle(up3, R.a(0, TAU)); s3.set(s * 1.6, s * 1.4, s * 1.6); p3.set(x, haut(x, zz), zz); m4.compose(p3, q4, s3); im.setMatrixAt(i, m4);
      im.setColorAt(i, col.setRGB(R.a(0.8, 1.15), R.a(0.85, 1.15), R.a(0.8, 1.1)));
    }
    im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; im.receiveShadow = false;
    this.scene.add(im);
    var res = { objet: im, liberer: function () { im.parent && im.parent.remove(im); geom.dispose(); mat.dispose(); } };
    this.groupes.push(res);
    return res;
  };

  Flore.prototype.liberer = function () {
    var self = this; this.mort = true;
    this.plantes.slice().forEach(function (p) { self.retirer(p); });
    this.groupes.forEach(function (g) { g.liberer(); });
    Object.keys(this.materiaux).forEach(function (k) { self.materiaux[k].dispose(); });
    Object.keys(this.textures).forEach(function (k) { if (self.textures[k]) self.textures[k].dispose(); });
    this.plantes = []; this.groupes = []; this.materiaux = {}; this.textures = {};
  };

  global.KwFX_FLORE3D = {
    version: '1.2',
    creer: function (fx, o) { return new Flore(fx, o || {}); },
    especes: function () { return Flore.prototype.especes.call(); },
    lodPourDistance: lodPourDistance, profils: PROFILS, budgetPlante: BUDGET_PLANTE,
    _test: { Geo: Geo, alea: alea, ESPECES: ESPECES, Flore: Flore }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.KwFX_FLORE3D;
})(typeof window !== 'undefined' ? window : this);
