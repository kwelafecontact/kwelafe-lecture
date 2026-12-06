/* =====================================================================
 * KWÉLAFÉ FX · iakwfx Atelier · la flore (v4.1)
 * Apprend à l'Atelier à modéliser la végétation de La Réunion en 3D : cultures à plusieurs stades de croissance (24 espèces),
 * arbres, herbe et mauvaises herbes. Trois recettes : 'plante', 'arbre', 'herbe'. Un seul maillage par objet (couleurs de sommets,
 * un seul appel de dessin), puis l'Atelier l'enrichit (occlusion cuite, variation de matière) comme n'importe quel objet.
 *   const at = fx.iakwfx({ jeu }).atelier({ THREE })
 *   const mais = at.fabriquer('plante', { graine: 2, reglages: KwFX.atelier.flore.reglagesPlante('mayi', 3) })   // stade 0..3 (3 = mûr)
 *   const cocotier = at.fabriquer('arbre', { reglages: { type: 'cocotier' } })
 *   KwFX.atelier.flore.especes   → la table des espèces ; KwFX.atelier.flore.arbres → les arbres connus
 * Les hauteurs sont en unités : plante mûre = 1, arbres = hauteur en pixels du jeu / 100.
 * ===================================================================== */
(function (global) {
  'use strict';
  var KwFX = global.KwFX;
  if (!KwFX || !KwFX.atelier || !KwFX.atelier.ajouterRecette || KwFX.atelier.flore) return;
  var O = KwFX.atelier.outils, alea = O.alea, fbm3 = O.fbm3, hexLin = O.hexLin;
  var PI = Math.PI;
  function C(h) { return hexLin(h); }
  function mix(a, b, t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function clair(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }

  /* ------------------------------------------------------------ le constructeur de maillage */
  function Maille(T) { this.T = T; this.p = []; this.c = []; this.i = []; this.uv = []; }
  Maille.prototype.v = function (x, y, z, c, u, w) { var n = this.p.length / 3; this.p.push(x, y, z); this.c.push(c[0], c[1], c[2]); this.uv.push(u == null ? 0.5 : u, w == null ? 0.02 : w); return n; };
  Maille.prototype.quad = function (a, b, c, d) { this.i.push(a, b, c, a, c, d); };
  Maille.prototype.geo = function () {
    var T = this.T, g = new T.BufferGeometry(), n = this.p.length / 3;
    g.setAttribute('position', new T.BufferAttribute(Float32Array.from(this.p), 3)); g.setAttribute('color', new T.BufferAttribute(Float32Array.from(this.c), 3)); g.setAttribute('uv', new T.BufferAttribute(Float32Array.from(this.uv), 2));
    g.setIndex(new T.BufferAttribute(n > 65535 ? Uint32Array.from(this.i) : Uint16Array.from(this.i), 1)); g.computeVertexNormals(); return g;
  };
  /* hasard stable tiré d'une position : chaque feuille a sa propre teinte, comme dans la nature */
  function hs(a, b, c) { var h = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return h - Math.floor(h); }
  /* une feuille : colonne vertébrale qui se courbe (droop), largeur qui suit le profil, pli au milieu */
  Maille.prototype.lame = function (o) {
    var seg = o.seg || 6, hx = Math.cos(o.az), hz = Math.sin(o.az), rx = -hz, rz = hx, fold = o.fold == null ? 0.18 : o.fold, tw = o.twist || 0, ruf = o.ruf == null ? 0.06 : o.ruf, nerv = o.nerv || 0, jit = o.jit == null ? 0.12 : o.jit;
    var h1 = hs(o.x, o.y, o.z + o.az), h2 = hs(o.z, o.az, o.y), kj = 1 + jit * (h1 - 0.5) * 2, tj = [1 + jit * 0.5 * (h2 - 0.5), kj, 1 - jit * 0.5 * (h2 - 0.5)];
    var S = [-1, -0.5, 0, 0.5, 1], x = o.x, y = o.y, z = o.z, rows = [], step = o.len / seg;
    for (var i = 0; i <= seg; i++) {
      var t = i / seg, pitch = o.pitch - (o.droop || 0) * t * t;
      if (i > 0) { var dh = Math.cos(pitch) * step; x += hx * dh; z += hz * dh; y += Math.sin(pitch) * step; }
      var wt = o.ovale ? o.w * (Math.sin(PI * Math.pow(t, 0.7)) * 0.5 + 0.03) : o.w * Math.pow(1 - t, 0.85) * (0.35 + 0.65 * Math.min(1, t * 6)) * 0.5 + 0.0015;
      var ca = Math.cos(tw * t), sa = Math.sin(tw * t), lx = rx * ca, ly = sa, lz = rz * ca, base = mix(o.c0, o.c1, t), row = [];
      for (var k = 0; k < 5; k++) {
        var s0 = S[k], as = Math.abs(s0), cur = fold * wt * (1 - as), vag = ruf * wt * Math.sin(t * 9 + s0 * 2 + o.az * 3) * as, sh = 0.84 + 0.26 * (1 - as * as) + 0.06 * t;
        var col = [base[0] * sh * tj[0], base[1] * sh * tj[1], base[2] * sh * tj[2]];
        row.push(this.v(x + lx * wt * s0, y + ly * wt * s0 + cur + vag, z + lz * wt * s0, col, (nerv + (s0 + 1) / 2 * 0.96 + 0.02) / 3, 0.06 + 0.9 * t));
      }
      rows.push(row);
    }
    for (var j = 0; j < seg; j++) for (var k2 = 0; k2 < 4; k2++) { var a = rows[j], b = rows[j + 1]; this.quad(a[k2], a[k2 + 1], b[k2 + 1], b[k2]); }
  };
  /* un tube (tige, tronc) le long d'une suite de points */
  Maille.prototype.tube = function (pts, r0, r1, sides, c0, c1, anneaux, evase) {
    sides = sides || 7; var rings = [], n = pts.length;
    for (var i = 0; i < n; i++) {
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2], tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      var ux = Math.abs(ty) < 0.9 ? 0 : 1, uy = Math.abs(ty) < 0.9 ? 1 : 0, sx = uy * tz - 0 * ty, sy = 0 * tx - ux * tz, sz = ux * ty - uy * tx, sl = Math.hypot(sx, sy, sz) || 1; sx /= sl; sy /= sl; sz /= sl;
      var qx = ty * sz - tz * sy, qy = tz * sx - tx * sz, qz = tx * sy - ty * sx, t = i / (n - 1), r = r0 + (r1 - r0) * t + (evase || 0) * Math.pow(1 - t, 4), col = mix(c0, c1, t);
      if (anneaux) col = clair(col, 0.82 + 0.28 * (0.5 + 0.5 * Math.sin(t * anneaux * PI * 2)));
      var ring = []; for (var k = 0; k < sides; k++) { var an = k / sides * PI * 2, ca = Math.cos(an), sa = Math.sin(an); var ec = 0.8 + 0.4 * fbm3(k * 3.1, pts[i][1] * 14, pts[i][0] * 5 + 7, 5, 2), rr = r * (1 + (evase ? 0.06 * (ec - 1) : 0)); ring.push(this.v(pts[i][0] + (sx * ca + qx * sa) * rr, pts[i][1] + (sy * ca + qy * sa) * rr, pts[i][2] + (sz * ca + qz * sa) * rr, clair(col, (0.84 + 0.2 * ca) * ec))); }
      rings.push(ring);
    }
    for (var i2 = 0; i2 < n - 1; i2++) for (var k2 = 0; k2 < sides; k2++) { var k3 = (k2 + 1) % sides; this.quad(rings[i2][k2], rings[i2][k3], rings[i2 + 1][k3], rings[i2 + 1][k2]); }
    var top = pts[n - 1], ct = this.v(top[0], top[1], top[2], clair(mix(c0, c1, 1), 1.08)); for (var k4 = 0; k4 < sides; k4++) this.i.push(rings[n - 1][k4], rings[n - 1][(k4 + 1) % sides], ct);
  };
  /* une masse arrondie et irrégulière (feuillage, fruit) ; o.col(nx, ny, nz, couleur) permet un motif */
  Maille.prototype.blob = function (cx, cy, cz, rx, ry, rz, o) {
    o = o || {}; var lat = o.lat || 9, lon = o.lon || 13, amp = o.amp == null ? 0.12 : o.amp, fr = o.freq || 2.2, s = o.seed || 1, c0 = o.c0, c1 = o.c1, rows = [];
    for (var a = 0; a <= lat; a++) {
      var th = a / lat * PI, row = [];
      for (var b = 0; b <= lon; b++) {
        var ph = (b % lon) / lon * PI * 2, nx = Math.sin(th) * Math.cos(ph), ny = Math.cos(th), nz = Math.sin(th) * Math.sin(ph);
        var no = 1 + (amp ? amp * (fbm3(nx * fr + cx * 3 + 40, ny * fr + cy * 3 + 40, nz * fr + cz * 3 + 40, s, 3) - 0.5) * 2 : 0);
        var col = mix(c0, c1, 0.5 + 0.55 * ny + (no - 1) * 1.6 + (o.eclat || 0) * nx * 0.2), vj = 1 + 0.16 * (fbm3(nx * 4 + cx * 9, ny * 4 + cy * 9, nz * 4 + cz * 9, s + 99, 2) - 0.5); col = [col[0] * vj, col[1] * vj, col[2] * (2 - vj)]; if (o.col) col = o.col(nx, ny, nz, col, a, b);
        row.push(this.v(cx + nx * rx * no, cy + ny * ry * no, cz + nz * rz * no, col));
      }
      rows.push(row);
    }
    for (var a2 = 0; a2 < lat; a2++) for (var b2 = 0; b2 < lon; b2++) this.quad(rows[a2][b2], rows[a2][b2 + 1], rows[a2 + 1][b2 + 1], rows[a2 + 1][b2]);
  };

  /* ------------------------------------------------------------ les espèces (les 24 cultures du jeu) */
  var ESPECES = {
    mayi:      { famille: 'epi', tiges: 1, h: 0.95, tige: '#5f9c3a', tigeHaut: '#8cc64a', f0: '#4c9a30', f1: '#86cc48', nf: 8, lf: 0.52, wf: 0.11, r: 0.026, epi: true },
    kann:      { famille: 'epi', tiges: 4, h: 1.0, tige: '#8a9a3a', tigeHaut: '#b4c85a', f0: '#5a9a34', f1: '#9ad04c', nf: 9, lf: 0.5, wf: 0.06, r: 0.022, plume: true, noeuds: true },
    fouraj:    { famille: 'touffe', nb: 22, lf: 0.62, wf: 0.07, f0: '#4a9a34', f1: '#98d04c' },
    vetiver:   { famille: 'touffe', nb: 26, lf: 0.8, wf: 0.05, f0: '#5a9a3c', f1: '#a8cc58' },
    bred:      { famille: 'touffe', nb: 12, lf: 0.34, wf: 0.17, f0: '#3f9a4a', f1: '#7ccc58', large: true },
    lentil:    { famille: 'touffe', nb: 16, lf: 0.34, wf: 0.1, f0: '#6aa83e', f1: '#a4d85a', large: true, fleur: '#e8d8f0' },
    geranium:  { famille: 'touffe', nb: 12, lf: 0.4, wf: 0.19, f0: '#4a9a50', f1: '#8ccc6a', large: true, fleur: '#f08ab8' },
    anana:     { famille: 'rosette' },
    patat:     { famille: 'rampante', feuille: '#4f9a42', feuille1: '#86c85a', fleur: '#c8a0e0', tubercule: '#a8508a' },
    giraumon:  { famille: 'rampante', feuille: '#3f8a3a', feuille1: '#74b84e', fleur: '#f4c43a', fruit: '#e8892a', fruit1: '#f6b04a', rfruit: 0.14 },
    frez:      { famille: 'buisson', sous: 'frez' },
    tomat:     { famille: 'buisson', sous: 'tomat' },
    piman:     { famille: 'buisson', sous: 'piman' },
    manyok:    { famille: 'buisson', sous: 'manyok' },
    vanilie:   { famille: 'liane', sous: 'vanilie' },
    kristofin: { famille: 'liane', sous: 'kristofin' },
    pwav:      { famille: 'liane', sous: 'pwav' },
    kafecerize:{ famille: 'arbuste', forme: 'ovale', h: 0.9, tronc: '#6a4a30', f0: '#2f7a34', f1: '#62b04a', fruit: '#d8242c', nfruit: 36, rfruit: 0.034 },
    mizkad:    { famille: 'arbuste', forme: 'ovale', h: 1.0, tronc: '#6a4a2e', f0: '#2a6e30', f1: '#58a846', fruit: '#e8a43a', nfruit: 9, rfruit: 0.07 },
    jirof:     { famille: 'arbuste', forme: 'pyramide', h: 1.0, tronc: '#6e4e34', f0: '#2a7436', f1: '#5eac4e', fruit: '#c4343a', nfruit: 34, rfruit: 0.03 },
    kanel:     { famille: 'arbuste', forme: 'ovale', h: 0.95, tronc: '#8a5a38', f0: '#3a8038', f1: '#78b850', fruit: '#8a4a6a', nfruit: 5, rfruit: 0.028 },
    ylang:     { famille: 'arbuste', forme: 'retombant', h: 1.0, tronc: '#7a5a3a', f0: '#3a8a3e', f1: '#74c050', fruit: '#f2dc3a', nfruit: 14, rfruit: 0.03 },
    baierose:  { famille: 'arbuste', forme: 'ovale', h: 0.9, tronc: '#7a5232', f0: '#3a8a3c', f1: '#78c050', fruit: '#e8506e', nfruit: 38, rfruit: 0.03 },
    letchi:    { famille: 'letchi' }
  };
  var HAUTEURS = [0.16, 0.34, 0.6, 0.85, 1];   /* stade -1 (pousse), 0, 1, 2, 3 (mûr) */
  function haut(st) { return HAUTEURS[Math.max(-1, Math.min(3, st)) + 1]; }

  /* ------------------------------------------------------------ les familles de plantes */
  var FAM = {};
  FAM.epi = function (M, P, R, st, H) {
    var n = P.tiges, t0 = C(P.tige), t1 = C(P.tigeHaut), f0 = C(P.f0), f1 = C(P.f1);
    for (var k = 0; k < n; k++) {
      var ox = n > 1 ? (k - (n - 1) / 2) * 0.17 + R.a(-0.03, 0.03) : 0, oz = n > 1 ? R.a(-0.1, 0.1) : 0, h = H * P.h * (n > 1 ? R.a(0.8, 1.05) : 1), pts = [];
      for (var i = 0; i <= 6; i++) pts.push([ox + 0.02 * Math.sin(i * 0.9 + k), h * i / 6, oz]);
      M.tube(pts, P.r, P.r * 0.55, 7, t0, t1, P.noeuds ? 6 : 0);
      var nf = Math.max(3, Math.round(P.nf * (0.4 + 0.6 * H)));
      for (var j = 0; j < nf; j++) { var t = 0.2 + 0.72 * j / Math.max(1, nf - 1); M.lame({ x: ox, y: h * t, z: oz, az: j * 2.4 + k * 1.1, pitch: 1.0 - 0.35 * t, len: P.lf * (0.55 + 0.45 * H) * (1 - 0.25 * t), w: P.wf, droop: 1.1 + 0.5 * t, c0: f0, c1: f1, seg: 6, fold: 0.3, ruf: 0.22, nerv: 1 }); }
      if (st >= 3 && P.epi) {
        var az = k * 1.7 + 0.6, ex = ox + Math.cos(az) * 0.075, ez = oz + Math.sin(az) * 0.075, ey = h * 0.52;
        M.blob(ex, ey, ez, 0.05, 0.15, 0.05, { amp: 0.04, c0: C('#d89a1c'), c1: C('#ffe46a'), lat: 8, lon: 10, col: function (nx, ny, nz, c, a, b) { return ((a + b) % 2) ? clair(c, 0.9) : c; } });
        for (var q = 0; q < 4; q++) M.lame({ x: ex, y: ey - 0.1, z: ez, az: az + q * 1.57, pitch: 1.35, len: 0.26, w: 0.07, droop: 0.5, c0: C('#5aa238'), c1: C('#9ad45a'), seg: 4 });
        for (var q2 = 0; q2 < 7; q2++) M.lame({ x: ox, y: h, z: oz, az: q2 * 0.9, pitch: 1.2, len: 0.22, w: 0.02, droop: 0.9, c0: C('#b89a52'), c1: C('#ecd890'), seg: 4 });
      }
      if (st >= 3 && P.plume) for (var q3 = 0; q3 < 10; q3++) M.lame({ x: ox, y: h, z: oz, az: q3 * 0.65, pitch: 1.2 - (q3 % 3) * 0.2, len: 0.3, w: 0.04, droop: 0.7, c0: C('#9a8aa8'), c1: C('#f0e8f4'), seg: 4 });
    }
  };
  FAM.touffe = function (M, P, R, st, H) {
    var nb = Math.max(5, Math.round(P.nb * (0.3 + 0.7 * H))), f0 = C(P.f0), f1 = C(P.f1);
    for (var i = 0; i < nb; i++) M.lame({ x: R.a(-0.04, 0.04), y: 0, z: R.a(-0.04, 0.04), az: i * 2.4 + R.a(-0.3, 0.3), pitch: R.a(P.large ? 0.9 : 1.1, 1.45), len: P.lf * H * R.a(0.7, 1.1) + 0.06, w: P.wf, droop: R.a(0.3, P.large ? 0.9 : 1.2), c0: f0, c1: f1, seg: 6, ovale: !!P.large, fold: 0.25, nerv: P.large ? 0 : 1, ruf: 0.1 });
    if (st >= 3 && P.fleur) for (var k = 0; k < 7; k++) {
      var az = k * 2.4, d = R.a(0.06, 0.2), fy = 0.5 * H + R.a(0, 0.14), fx = Math.cos(az) * d, fz = Math.sin(az) * d;
      M.tube([[fx * 0.3, 0.1, fz * 0.3], [fx * 0.7, fy * 0.6, fz * 0.7], [fx, fy, fz]], 0.007, 0.005, 4, C('#4a8a3a'), C('#6aaa4a'));
      M.blob(fx, fy + 0.02, fz, 0.035, 0.025, 0.035, { amp: 0.15, c0: clair(C(P.fleur), 0.8), c1: C(P.fleur), lat: 5, lon: 7 });
    }
  };
  FAM.rosette = function (M, P, R, st, H) {
    var nf = Math.max(8, Math.round(22 * (0.4 + 0.6 * H))), f0 = C('#4f8a50'), f1 = C('#a8c878');
    for (var i = 0; i < nf; i++) { var u = i / nf; M.lame({ x: 0, y: 0.04 + 0.1 * u, z: 0, az: i * 2.4, pitch: 1.25 - 0.85 * (1 - u * 0.5) * (0.6 + 0.4 * (i % 3) / 2), len: (0.36 + 0.2 * u) * (0.5 + 0.5 * H), w: 0.1, droop: 0.55, c0: f0, c1: f1, seg: 6, fold: 0.5, nerv: 1, ruf: 0.04 }); }
    if (st >= 3) {
      M.blob(0, 0.26, 0, 0.15, 0.23, 0.15, { amp: 0.04, lat: 10, lon: 14, c0: C('#c8841c'), c1: C('#f6c43a'), col: function (nx, ny, nz, c, a, b) { var d = ((a + (b >> 1)) % 2) ? 0.82 : 1.05; return clair(c, d); } });
      for (var k = 0; k < 9; k++) M.lame({ x: 0, y: 0.46, z: 0, az: k * 0.7, pitch: 1.1 + (k % 3) * 0.15, len: 0.2, w: 0.06, droop: 0.4, c0: C('#4f8a50'), c1: C('#9ac870'), seg: 4 });
    }
  };
  FAM.rampante = function (M, P, R, st, H) {
    var nv = 3 + (H > 0.5 ? 2 : 0), f0 = C(P.feuille), f1 = C(P.feuille1);
    for (var v = 0; v < nv; v++) {
      var az = v * 1.4 + 0.4, len = 0.55 * (0.4 + 0.6 * H), pts = []; for (var i = 0; i <= 5; i++) { var t = i / 5; pts.push([Math.cos(az + 0.5 * t) * len * t, 0.03 + 0.02 * Math.sin(t * PI), Math.sin(az + 0.5 * t) * len * t]); }
      M.tube(pts, 0.012, 0.006, 4, C('#6a8a3a'), C('#8aaa4a'));
      for (var j = 1; j <= 4; j++) { var p = pts[j]; M.lame({ x: p[0], y: p[1], z: p[2], az: az + (j % 2 ? 1.2 : -1.2) + 0.4, pitch: 0.75, len: 0.21 * (0.6 + 0.4 * H), w: 0.2, droop: 0.4, c0: f0, c1: f1, seg: 5, ovale: true, fold: 0.25 }); }
    }
    if (st >= 3) {
      if (P.fruit) { for (var f = 0; f < 2; f++) { var r = P.rfruit, fx = (f ? 0.2 : -0.1), fz = f ? 0.1 : 0.16; M.blob(fx, r * 0.75, fz, r * 1.15, r * 0.85, r * 1.15, { amp: 0.03, lat: 9, lon: 16, c0: C(P.fruit), c1: C(P.fruit1), col: function (nx, ny, nz, c, a, b) { return (b % 2) ? clair(c, 0.86) : c; } }); } }
      if (P.tubercule) M.blob(0.12, 0.03, 0.13, 0.11, 0.05, 0.07, { amp: 0.08, c0: clair(C(P.tubercule), 0.7), c1: C(P.tubercule) });
      for (var k = 0; k < 3; k++) M.blob(Math.cos(k * 2.1) * 0.2, 0.09, Math.sin(k * 2.1) * 0.2, 0.04, 0.03, 0.04, { amp: 0.15, lat: 5, lon: 7, c0: clair(C(P.fleur), 0.8), c1: C(P.fleur) });
    }
  };
  FAM.buisson = function (M, P, R, st, H) {
    var s = P.sous;
    if (s === 'frez') {
      var nf = Math.max(4, Math.round(9 * (0.4 + 0.6 * H)));
      for (var i = 0; i < nf; i++) { var az = i * 2.4, pt = [Math.cos(az) * 0.04, 0.08, Math.sin(az) * 0.04]; M.lame({ x: pt[0], y: 0, z: pt[2], az: az, pitch: 1.1, len: 0.12 * H + 0.06, w: 0.012, droop: 0.4, c0: C('#6a8a3a'), c1: C('#6a8a3a'), seg: 3 });
        for (var l = -1; l <= 1; l++) M.lame({ x: Math.cos(az) * 0.1 * (0.5 + H * 0.6), y: 0.12 + 0.1 * H, z: Math.sin(az) * 0.1 * (0.5 + H * 0.6), az: az + l * 0.7, pitch: 0.5, len: 0.15 * (0.5 + 0.5 * H), w: 0.13, droop: 0.2, c0: C('#3f8a3a'), c1: C('#7cc050'), seg: 4, ovale: true, fold: 0.25 }); }
      if (st >= 3) for (var k = 0; k < 7; k++) { var a2 = k * 2.4 + 0.5, d = 0.1 + 0.07 * (k % 3); M.blob(Math.cos(a2) * d, 0.05, Math.sin(a2) * d, 0.035, 0.05, 0.035, { amp: 0.04, lat: 6, lon: 8, c0: C('#c4202c'), c1: C('#f2505a'), col: function (nx, ny, nz, c, a, b) { return (a % 2 && b % 3 == 0) ? C('#f6e8a0') : c; } }); }
    } else if (s === 'tomat') {
      var h = H * 1.0, pole = []; for (var q = 0; q <= 5; q++) pole.push([0.07, h * 1.05 * q / 5, 0.03]); M.tube(pole, 0.011, 0.009, 5, C('#9a7448'), C('#b89060'));
      var stem = []; for (var q2 = 0; q2 <= 6; q2++) stem.push([0.02 * Math.sin(q2), h * q2 / 6, 0]); M.tube(stem, 0.014, 0.008, 5, C('#5a8a34'), C('#7aaa44'));
      var nb = Math.max(3, Math.round(8 * (0.4 + 0.6 * H)));
      for (var i2 = 0; i2 < nb; i2++) { var t = 0.15 + 0.8 * i2 / Math.max(1, nb - 1), az2 = i2 * 2.1, y = h * t, bx = Math.cos(az2) * 0.12, bz = Math.sin(az2) * 0.12;
        M.tube([[0.0, y, 0], [bx * 0.5, y + 0.02, bz * 0.5], [bx, y - 0.01, bz]], 0.007, 0.004, 4, C('#5a8a34'), C('#6a9a40'));
        for (var l2 = 0; l2 < 3; l2++) M.lame({ x: bx * (0.35 + l2 * 0.3), y: y + 0.015, z: bz * (0.35 + l2 * 0.3), az: az2 + (l2 - 1) * 0.9, pitch: 0.5, len: 0.19, w: 0.09, droop: 0.5, c0: C('#3a7a32'), c1: C('#74b44c'), seg: 4, ovale: true });
        if (st >= 3 && i2 % 2 === 0) M.blob(bx * 1.1, y - 0.07, bz * 1.1, 0.06, 0.055, 0.06, { amp: 0.03, lat: 8, lon: 11, c0: C('#c0202a'), c1: C('#f2483a') }); }
    } else if (s === 'piman') {
      var nb2 = Math.max(4, Math.round(10 * (0.4 + 0.6 * H)));
      var st1 = []; for (var q3 = 0; q3 <= 4; q3++) st1.push([0, 0.55 * H * q3 / 4, 0]); M.tube(st1, 0.016, 0.01, 5, C('#6a7a3a'), C('#7a9a44'));
      for (var i3 = 0; i3 < nb2; i3++) { var az3 = i3 * 2.4, y3 = 0.1 + 0.5 * H * (i3 / nb2); M.lame({ x: 0, y: y3, z: 0, az: az3, pitch: 0.8, len: 0.2 + 0.1 * H, w: 0.025, droop: 0.2, c0: C('#5a8a3a'), c1: C('#5a8a3a'), seg: 3 });
        M.lame({ x: Math.cos(az3) * 0.14, y: y3 + 0.09, z: Math.sin(az3) * 0.14, az: az3 + 0.3, pitch: 0.4, len: 0.18, w: 0.1, droop: 0.4, c0: C('#2f7a34'), c1: C('#62b048'), seg: 4, ovale: true });
        if (st >= 3 && i3 % 2 === 0) M.blob(Math.cos(az3) * 0.16, y3 - 0.03, Math.sin(az3) * 0.16, 0.022, 0.07, 0.022, { amp: 0.04, lat: 6, lon: 7, c0: C('#c4141c'), c1: C('#f23a30') }); }
    } else { /* manyok : tige ligneuse et feuilles en main ouverte */
      var h4 = H * 0.9, ts = []; for (var q4 = 0; q4 <= 6; q4++) ts.push([0.025 * Math.sin(q4 * 1.7), h4 * q4 / 6, 0.02 * Math.cos(q4 * 1.3)]); M.tube(ts, 0.026, 0.016, 6, C('#8a6a48'), C('#a8845a'));
      var nl = Math.max(3, Math.round(6 * (0.4 + 0.6 * H)));
      for (var i4 = 0; i4 < nl; i4++) { var t4 = 0.35 + 0.65 * i4 / Math.max(1, nl - 1), az4 = i4 * 2.4, y4 = h4 * t4, px = Math.cos(az4) * 0.18 * (0.6 + 0.4 * H), pz = Math.sin(az4) * 0.18 * (0.6 + 0.4 * H);
        M.tube([[0, y4, 0], [px * 0.5, y4 + 0.05, pz * 0.5], [px, y4 + 0.03, pz]], 0.008, 0.005, 4, C('#a8643a'), C('#c07848'));
        for (var l3 = 0; l3 < 7; l3++) M.lame({ x: px, y: y4 + 0.03, z: pz, az: az4 + (l3 - 3) * 0.42, pitch: 0.35, len: 0.2 * (0.6 + 0.4 * H), w: 0.05, droop: 0.5, c0: C('#2f7a34'), c1: C('#68ae48'), seg: 4, fold: 0.25 }); }
    }
  };
  FAM.liane = function (M, P, R, st, H) {
    var s = P.sous, h = H * 1.0, pole = []; for (var q = 0; q <= 5; q++) pole.push([0, h * 1.05 * q / 5, 0]);
    M.tube(pole, s === 'pwav' ? 0.03 : 0.022, 0.018, 6, C('#7a5a3a'), C('#9a7a52'));
    var pts = [], nt = 14; for (var i = 0; i <= nt; i++) { var t = i / nt, an = t * PI * 6 + 0.5; pts.push([Math.cos(an) * 0.06, h * t, Math.sin(an) * 0.06]); }
    M.tube(pts, 0.011, 0.008, 4, C('#5a8a34'), C('#78a844'));
    var nl = Math.max(4, Math.round(12 * (0.4 + 0.6 * H)));
    for (var j = 0; j < nl; j++) { var p = pts[Math.min(nt, 1 + Math.round(j / nl * (nt - 1)))], az = j * 2.4;
      if (s === 'vanilie') M.lame({ x: p[0], y: p[1], z: p[2], az: az, pitch: 0.55, len: 0.3, w: 0.13, droop: 0.6, c0: C('#3a8a3c'), c1: C('#7cc458'), seg: 5, ovale: true, fold: 0.4, nerv: 1 });
      else if (s === 'kristofin') M.lame({ x: p[0], y: p[1], z: p[2], az: az, pitch: 0.5, len: 0.26, w: 0.27, droop: 0.5, c0: C('#4a9a42'), c1: C('#88cc5e'), seg: 5, ovale: true, fold: 0.2 });
      else M.lame({ x: p[0], y: p[1], z: p[2], az: az, pitch: 0.6, len: 0.2, w: 0.1, droop: 0.5, c0: C('#1f6a30'), c1: C('#4a9a48'), seg: 4, ovale: true }); }
    if (st >= 3) for (var k = 0; k < 4; k++) { var pk = pts[3 + k * 2], ak = k * 1.9;
      if (s === 'vanilie') for (var u = 0; u < 3; u++) M.tube([[pk[0] + 0.03, pk[1] - 0.02, pk[2] + u * 0.012], [pk[0] + 0.08, pk[1] - 0.12, pk[2] + u * 0.016], [pk[0] + 0.09, pk[1] - 0.26, pk[2] + u * 0.016]], 0.011, 0.008, 5, C('#5a9a38'), C('#a8cc5a'));
      else if (s === 'kristofin') M.blob(Math.cos(ak) * 0.12, pk[1] - 0.1, Math.sin(ak) * 0.12, 0.06, 0.09, 0.055, { amp: 0.05, c0: C('#9cc468'), c1: C('#d8ec9a') });
      else for (var b = 0; b < 6; b++) M.blob(pk[0] + 0.1 + (b % 2) * 0.01, pk[1] - 0.03 - b * 0.03, pk[2] + (b % 3) * 0.01, 0.014, 0.014, 0.014, { amp: 0, lat: 4, lon: 6, c0: C('#5a9a38'), c1: C('#a4d05a') }); }
  };
  /* un feuillage : couronne de masses arrondies + feuilles brillantes en surface + fruits ou fleurs */
  function couronne(M, R, cx, cy, cz, rx, ry, rz, f0, f1, n, seed, nfeuilles, graine) {
    var b0 = clair(f0, 0.62), b1 = clair(f1, 0.78);   /* la masse intérieure est à l'ombre : les feuilles du dessus la couvrent */
    for (var i = 0; i < n; i++) { var a = i * 2.4 + seed, d = i === 0 ? 0 : 0.45 + 0.2 * R.u(), hy = i === 0 ? 0.1 : R.a(-0.3, 0.3); M.blob(cx + Math.cos(a) * rx * d, cy + hy * ry, cz + Math.sin(a) * rz * d, rx * R.a(0.45, 0.62), ry * R.a(0.5, 0.66), rz * R.a(0.45, 0.62), { amp: 0.16, freq: 2.8, seed: seed + i, c0: b0, c1: b1, lat: 8, lon: 12 }); }
    feuillage(M, R, cx, cy, cz, rx, ry, rz, f0, f1, nfeuilles || 0);
  }
  function feuillage(M, R, cx, cy, cz, rx, ry, rz, f0, f1, n) {
    for (var k = 0; k < n; k++) { var u = R.a(0, PI * 2), v = R.a(0.05, 1.5), nx = Math.cos(u) * Math.sin(v), ny = Math.cos(v) * 0.9 + 0.1, nz = Math.sin(u) * Math.sin(v), L = R.a(0.13, 0.23), ra = R.a(0.8, 1.02);
      M.lame({ x: cx + nx * rx * ra, y: cy + ny * ry * ra * 0.9, z: cz + nz * rz * ra, az: u + R.a(-0.6, 0.6), pitch: 0.5 * Math.cos(v) + R.a(-0.2, 0.35), len: L, w: L * 0.5, droop: R.a(0.3, 1.0), c0: clair(f0, 0.9), c1: clair(f1, R.a(0.95, 1.25)), seg: 3, ovale: true, fold: 0.3, ruf: 0.05, nerv: 0 }); }
  }
  function surFace(R, cx, cy, cz, rx, ry, rz, k) { k = k || 1.0; var u = R.a(0, PI * 2), v = R.a(0.35, 1.5); return [cx + Math.cos(u) * Math.sin(v) * rx * 0.9 * k, cy + Math.cos(v) * ry * 0.85 * k - ry * 0.05, cz + Math.sin(u) * Math.sin(v) * rz * 0.9 * k]; }
  FAM.arbuste = function (M, P, R, st, H) {
    var h = H * P.h, f0 = C(P.f0), f1 = C(P.f1), tr = C(P.tronc), cy = h * 0.62, rx = 0.3 * (0.45 + 0.55 * H), ry = h * 0.3, nf = Math.round(230 * (0.4 + 0.6 * H));
    var pts = []; for (var i = 0; i <= 4; i++) pts.push([0.015 * Math.sin(i), h * 0.55 * i / 4, 0]); M.tube(pts, 0.04 * (0.5 + H * 0.5), 0.028, 6, clair(tr, 0.8), tr);
    if (P.forme === 'pyramide') { for (var t = 0; t < 4; t++) { var f = t / 3; M.blob(0, h * (0.3 + 0.2 * t), 0, rx * (1 - 0.55 * f) * 1.15, ry * 0.62, rx * (1 - 0.55 * f) * 1.15, { amp: 0.12, seed: 5 + t, c0: clair(f0, 0.62), c1: clair(f1, 0.78), lat: 8, lon: 12 }); feuillage(M, R, 0, h * (0.3 + 0.2 * t), 0, rx * (1 - 0.55 * f) * 1.1, ry * 0.6, rx * (1 - 0.55 * f) * 1.1, f0, f1, 70); } }
    else couronne(M, R, 0, cy, 0, rx, ry, rx, f0, f1, Math.max(3, Math.round(6 * (0.5 + 0.5 * H))), 3, nf, 0);
    if (P.forme === 'retombant') for (var k = 0; k < 10; k++) { var a = k * 2.4; M.lame({ x: Math.cos(a) * rx * 0.6, y: cy, z: Math.sin(a) * rx * 0.6, az: a, pitch: 0.2, len: 0.3, w: 0.07, droop: 1.9, c0: f0, c1: f1, seg: 5, ovale: true }); }
    if (st >= 3) for (var j = 0; j < P.nfruit; j++) { var p = surFace(R, 0, P.forme === 'pyramide' ? h * 0.5 : cy, 0, P.forme === 'pyramide' ? rx * 0.8 : rx, P.forme === 'pyramide' ? h * 0.35 : ry, P.forme === 'pyramide' ? rx * 0.8 : rx, 1.12); M.blob(p[0], p[1], p[2], P.rfruit, P.rfruit * 1.1, P.rfruit, { amp: 0.04, lat: 6, lon: 8, c0: clair(C(P.fruit), 0.75), c1: clair(C(P.fruit), 1.15) }); }
  };
  FAM.letchi = function (M, P, R, st, H) {
    var h = 0.7 * H, f0 = C('#2a6a2e'), f1 = C('#5cb040'), pts = []; for (var i = 0; i <= 4; i++) pts.push([0.01 * Math.sin(i * 1.5), h * 0.55 * i / 4, 0]);
    M.tube(pts, 0.06 * (0.5 + H * 0.5), 0.04, 7, C('#6a4a2c'), C('#8a6034'));
    var rx = 0.4 * (0.45 + 0.55 * H), ry = 0.32 * (0.5 + 0.5 * H), cy = h * 0.88;
    couronne(M, R, 0, cy, 0, rx, ry, rx, f0, f1, Math.max(3, Math.round(6 * (0.5 + 0.5 * H))), 11, Math.round(300 * (0.4 + 0.6 * H)), 0);
    if (st >= 3) for (var g = 0; g < 7; g++) { var c = surFace(R, 0, cy, 0, rx, ry, rx), rr = 0.034; M.tube([[c[0], c[1] + 0.04, c[2]], [c[0], c[1] + 0.02, c[2]]], 0.004, 0.004, 3, C('#6a8a3a'), C('#6a8a3a'));
      M.blob(c[0], c[1] - 0.01, c[2], rr, rr, rr, { amp: 0.05, lat: 7, lon: 9, c0: C('#b01824'), c1: C('#f2505a'), col: function (nx, ny, nz, c2, a, b) { return ((a + b) % 2) ? clair(c2, 0.9) : c2; } }); }
  };
  FAM.pousse = function (M, P, R) {
    M.tube([[0, 0, 0], [0.005, 0.1, 0], [0, 0.19, 0]], 0.012, 0.007, 5, C('#4a8a2a'), C('#78b840'));
    for (var i = 0; i < 2; i++) M.lame({ x: 0, y: 0.18, z: 0, az: i * PI + R.a(-0.3, 0.3) + 0.4, pitch: 0.5, len: 0.15, w: 0.1, droop: 0.5, c0: C('#5aaa3a'), c1: C('#96dc5a'), seg: 4, ovale: true });
  };

  /* ------------------------------------------------------------ les arbres */
  var ARBRES = {
    cocotier: 1.18, manguier: 0.98, bananier: 0.84, filao: 1.0, buisson: 0.36, tamarin: 1.5, couleur: 1.18, eucalyptus: 1.04, pousse: 0.26, souche: 0.18
  };
  /* une palme : nervure centrale courbe et deux rangées de folioles qui pendent */
  function palme(M, o) {
    var n = o.n || 16, hx = Math.cos(o.az), hz = Math.sin(o.az), x = o.x, y = o.y, z = o.z, step = o.len / n, pts = [[x, y, z]], rx = -hz, rz = hx;
    for (var i = 1; i <= n; i++) { var t = i / n, pitch = o.pitch - o.droop * t * t, dh = Math.cos(pitch) * step; x += hx * dh; z += hz * dh; y += Math.sin(pitch) * step; pts.push([x, y, z]); }
    M.tube(pts, 0.011, 0.004, 4, C('#6a7a3a'), C('#8aa24a'));
    for (var k = 2; k <= n; k++) { var u = k / n, L = o.fol * Math.pow(Math.sin(PI * (0.08 + 0.9 * u)), 0.7), p = pts[k - 1];
      for (var sd = -1; sd <= 1; sd += 2) M.lame({ x: p[0], y: p[1], z: p[2], az: o.az + sd * (1.25 - 0.5 * u), pitch: -0.15 - 0.3 * u, len: L, w: 0.034, droop: 1.0 + 0.5 * u, c0: o.c0, c1: o.c1, seg: 3, nerv: 1, fold: 0.5, ruf: 0, jit: 0.1 }); }
  }
  var ARB = {};
  ARB.cocotier = function (M, R) {
    var pts = []; for (var i = 0; i <= 12; i++) { var t = i / 12; pts.push([-0.05 * (1 - t) * (1 - t) + 2 * 0.12 * (1 - t) * t + 0.04 * t * t, 1.15 * t, 0.0]); }
    M.tube(pts, 0.05, 0.03, 9, C('#8a7456'), C('#b09a76'), 22, 0.035);
    var top = pts[12];
    for (var f = 0; f < 11; f++) { var az = f * 2.4 + 0.3, up = f % 3; palme(M, { x: top[0], y: top[1] + 0.01, z: top[2], az: az, pitch: 0.95 - up * 0.3, len: 0.62 + 0.08 * (f % 2), droop: 1.7 + up * 0.25, fol: 0.2, n: 15, c0: C('#2c7432'), c1: C('#6cb048') }); }
    for (var c = 0; c < 4; c++) M.blob(top[0] + (c - 1.5) * 0.035, top[1] - 0.04, top[2] + 0.03 * (c % 2), 0.045, 0.05, 0.045, { amp: 0.04, lat: 7, lon: 9, c0: C('#4a7a2a'), c1: C('#8ab04a') });
  };
  /* ---- arbres lus sur la fiche de référence : couleurs du feuillage et rapport largeur / hauteur mesurés sur les photos (références.js) ----
   * fidélité 0 = recette d'origine, 1 = mesures de la fiche ; 0,3 par défaut : les photos sont prises de loin, souvent à l'ombre, et il n'y en a qu'une par sujet. */
  var FID_ARBRE = 0.3;
  function fidArbre(P, sujet, ratioBase) {
    var fid = P && P.fidelite != null ? Math.max(0, Math.min(1, +P.fidelite)) : FID_ARBRE, f = fid > 0 && KwFX.atelier.fiche ? KwFX.atelier.fiche(sujet) : null, c = f && f.couleursCles, fo = f && f.forme, r = { fid: fid, sombre: null, claire: null, k: 1, lue: !!(c || fo) };
    if (c && c.sombre && c.claire) { r.sombre = C(c.sombre); r.claire = C(c.claire); }
    if (fo && fo.ratioLargHaut > 0 && ratioBase > 0) r.k = Math.max(0.6, Math.min(1.8, Math.pow(fo.ratioLargHaut / ratioBase, fid)));
    return r;
  }
  function teinte(F, base, mesure) { return mesure ? mix(base, mesure, F.fid) : base; }
  ARB.manguier = function (M, R, P) {
    var F = fidArbre(P, 'manguier', 1.22), k = F.k;
    var pts = []; for (var i = 0; i <= 4; i++) pts.push([0.01 * Math.sin(i * 1.3), 0.34 * i / 4, 0]); M.tube(pts, 0.06, 0.042, 9, C('#5e4a38'), C('#7a6244'), 0, 0.03);
    couronne(M, R, 0, 0.64, 0, 0.5 * k, 0.37, 0.5 * k, teinte(F, C('#256a2c'), F.sombre), teinte(F, C('#58a83e'), F.claire), 7, 21, 420, 0);
    for (var j = 0; j < 6; j++) { var p = surFace(R, 0, 0.64, 0, 0.5 * k, 0.37, 0.5 * k); M.blob(p[0], p[1] - 0.04, p[2], 0.05, 0.062, 0.05, { amp: 0.03, lat: 7, lon: 9, c0: C('#e07a1c'), c1: C('#f8c04a') }); }
  };
  /* le vacoa : tronc mince appuyé sur des racines-échasses, branches fourchues, touffes de longues feuilles en lames au bout, fruits ronds en boule (ananas de vacoa) */
  ARB.vacoa = function (M, R, P) {
    var F = fidArbre(P, 'vacoa', 1.1), k = F.k, v0 = teinte(F, C('#3c8a32'), F.sombre), v1 = teinte(F, C('#6aa842'), F.claire), bois0 = C('#6a5a4a'), bois1 = C('#8a7a68'), i, a;
    var tr = []; for (i = 0; i <= 5; i++) tr.push([0.03 * Math.sin(i * 1.1), 0.62 * i / 5, 0.02 * Math.cos(i)]);
    M.tube(tr, 0.06, 0.04, 8, bois0, bois1, 0, 0.02);
    for (i = 0; i < 5; i++) { a = i * 1.26 + 0.4; var rr = 0.15 * k; M.tube([[0.01 * Math.cos(a), 0.24, 0.01 * Math.sin(a)], [Math.cos(a) * rr * 0.55, 0.12, Math.sin(a) * rr * 0.55], [Math.cos(a) * rr, 0, Math.sin(a) * rr]], 0.018, 0.012, 5, C('#7a5a40'), C('#5a4030')); }
    function touffe(cx, cy, cz, n, L) { for (var f = 0; f < n; f++) M.lame({ x: cx, y: cy, z: cz, az: f * 2.4 + R.a(-0.2, 0.2), pitch: 0.95 - (f % 3) * 0.28, len: L * R.a(0.85, 1.1), w: 0.1, droop: 1.5 + (f % 2) * 0.3, c0: v0, c1: v1, seg: 6, fold: 0.5, jit: 0.1 }); }
    var top = tr[5];
    for (i = 0; i < 4; i++) {
      a = i * 1.57 + 0.5 + R.a(-0.2, 0.2);
      var bx = Math.cos(a) * 0.3 * k, bz = Math.sin(a) * 0.3 * k, by = 0.86 + 0.07 * (i % 2);
      M.tube([[top[0], top[1] - 0.02, top[2]], [bx * 0.5, top[1] + 0.12, bz * 0.5], [bx, by, bz]], 0.028, 0.016, 6, bois0, bois1);
      touffe(bx, by, bz, 9, 0.4);
      if (i % 2 === 0) { M.tube([[bx, by - 0.02, bz], [bx * 1.02, by - 0.1, bz * 1.02]], 0.007, 0.007, 4, C('#6a5a3a'), C('#6a5a3a')); M.blob(bx * 1.02, by - 0.17, bz * 1.02, 0.055, 0.065, 0.055, { amp: 0.04, lat: 7, lon: 9, c0: C('#7a8a2a'), c1: C('#d0702a') }); }
    }
    touffe(top[0], top[1] + 0.02, top[2], 10, 0.44);
  };
  ARB.bananier = function (M, R) {
    var pts = []; for (var i = 0; i <= 5; i++) pts.push([-0.06 * (i / 5) + 0.02, 0.84 * i / 5, 0]); M.tube(pts, 0.075, 0.05, 8, C('#98ae58'), C('#bccf74'));
    var top = pts[5];
    for (var f = 0; f < 7; f++) M.lame({ x: top[0], y: top[1], z: top[2], az: f * 2.4 + 0.2, pitch: 1.0 - (f % 3) * 0.3, len: 0.68, w: 0.34, droop: 1.3 + (f % 2) * 0.3, c0: C('#3a8a38'), c1: C('#78c452'), seg: 8, ovale: true, fold: 0.35, nerv: 2, ruf: 0.12 });
    M.tube([[top[0], top[1] - 0.04, top[2]], [top[0] + 0.14, top[1] - 0.08, 0.04], [top[0] + 0.2, top[1] - 0.24, 0.05]], 0.012, 0.01, 5, C('#7a5a30'), C('#7a5a30'));
    for (var r = 0; r < 3; r++) for (var k = 0; k < 4 - r; k++) M.blob(top[0] + 0.16 + k * 0.032 - r * 0.012, top[1] - 0.14 + r * -0.05, 0.05 + k * 0.004, 0.026, 0.07, 0.026, { amp: 0.03, lat: 6, lon: 7, c0: C('#d8a81c'), c1: C('#ffe05a') });
    M.blob(top[0] + 0.22, top[1] - 0.3, 0.05, 0.04, 0.06, 0.04, { amp: 0.03, c0: C('#7a2a4a'), c1: C('#b8506e') });
  };
  ARB.filao = function (M, R) {
    var pts = []; for (var i = 0; i <= 4; i++) pts.push([0.01 * Math.sin(i), 0.5 * i / 4, 0]); M.tube(pts, 0.045, 0.028, 6, C('#7a5a38'), C('#9a7a50'));
    for (var t = 0; t < 5; t++) { var w = 0.3 - t * 0.045, y = 0.52 + t * 0.16; M.blob(0, y, 0, w, 0.07, w, { amp: 0.1, seed: 40 + t, c0: C('#3a7a42'), c1: C('#6aaa5a'), lat: 6, lon: 12 });
      for (var k = 0; k < 46; k++) { var a = k / 46 * PI * 2 + t, rr = w * R.a(0.5, 1.0); M.lame({ x: Math.cos(a) * rr, y: y + R.a(-0.03, 0.04), z: Math.sin(a) * rr, az: a, pitch: R.a(-0.1, 0.4), len: R.a(0.14, 0.24), w: 0.022, droop: R.a(0.9, 1.6), c0: C('#3a7a42'), c1: C('#8cc070'), seg: 3, nerv: 1, fold: 0.4, ruf: 0 }); } }
  };
  ARB.buisson = function (M, R) {
    couronne(M, R, 0, 0.17, 0, 0.3, 0.2, 0.3, C('#2f7a34'), C('#62b048'), 4, 61, 160, 0);
    for (var k = 0; k < 5; k++) { var p = surFace(R, 0, 0.17, 0, 0.3, 0.2, 0.3); M.blob(p[0], p[1], p[2], 0.032, 0.026, 0.032, { amp: 0.15, lat: 5, lon: 7, c0: C('#d8386a'), c1: C('#ff8aaa') }); }
  };
  ARB.tamarin = function (M, R, P) {
    var F = fidArbre(P, 'tamarin-des-hauts', 0.59), k = F.k;
    var pts = []; for (var i = 0; i <= 5; i++) pts.push([0.02 * Math.sin(i), 0.75 * i / 5, 0]); M.tube(pts, 0.075, 0.045, 8, C('#6a5038'), C('#8a6a48'));
    var cs = teinte(F, C('#2a6a36'), F.sombre);
    for (var t = 0; t < 4; t++) { var sx = (t % 2 ? 0.14 : -0.14) * k; M.blob(sx, 0.9 + t * 0.14, 0.02 * t, (0.34 - t * 0.035) * k, 0.12, (0.3 - t * 0.03) * k, { amp: 0.14, seed: 70 + t, c0: cs, c1: teinte(F, t % 2 ? C('#4a9a52') : C('#58aa5a'), F.claire), lat: 7, lon: 12 }); }
    M.blob(0, 1.42, 0, 0.22 * k, 0.11, 0.2 * k, { amp: 0.12, seed: 79, c0: teinte(F, C('#3a8044'), F.sombre), c1: teinte(F, C('#68b86a'), F.claire) });
  };
  ARB.couleur = function (M, R) {
    var pts = []; for (var i = 0; i <= 4; i++) pts.push([0.01 * Math.sin(i), 0.56 * i / 4, 0]); M.tube(pts, 0.065, 0.045, 8, C('#6a4a2c'), C('#8a6a40'));
    couronne(M, R, 0, 0.86, 0, 0.42, 0.34, 0.42, C('#2a6a34'), C('#5aaa4c'), 6, 81, 340, 0);
    for (var k = 0; k < 7; k++) { var p = surFace(R, 0, 0.86, 0, 0.42, 0.34, 0.42); M.blob(p[0], p[1], p[2], 0.04, 0.03, 0.04, { amp: 0.15, lat: 5, lon: 7, c0: C('#e090b0'), c1: C('#fcc8dc') }); }
  };
  ARB.eucalyptus = function (M, R) {
    var pts = []; for (var i = 0; i <= 8; i++) pts.push([0.04 * Math.sin(i * 0.5), 1.0 * i / 8, 0]); M.tube(pts, 0.052, 0.024, 8, C('#c8c0b0'), C('#e4dccb'));
    var top = pts[8]; for (var f = 0; f < 12; f++) M.lame({ x: top[0], y: top[1] - 0.04 * (f % 3), z: top[2], az: f * 2.4, pitch: 0.55 + (f % 3) * 0.12, len: 0.54, w: 0.1, droop: 1.35, c0: C('#5a8a5c'), c1: C('#98b890'), seg: 7, fold: 0.3, nerv: 1 });
  };
  ARB.pousse = function (M, R) { FAM.pousse(M, {}, R); };
  ARB.souche = function (M, R) {
    M.tube([[0, 0, 0], [0, 0.07, 0], [0, 0.12, 0]], 0.17, 0.14, 12, C('#6a4a2c'), C('#8a6a40'), 0);
    M.blob(0, 0.125, 0, 0.145, 0.012, 0.145, { amp: 0, lat: 3, lon: 14, c0: C('#c8a068'), c1: C('#e6c88e'), col: function (nx, ny, nz, c) { var r = Math.hypot(nx, nz); return clair(c, 0.88 + 0.16 * Math.sin(r * 22)); } });
    for (var k = 0; k < 3; k++) { var a = k * 2.1 + 0.6; M.lame({ x: Math.cos(a) * 0.12, y: 0.02, z: Math.sin(a) * 0.12, az: a, pitch: 0.2, len: 0.1, w: 0.07, droop: 0.8, c0: C('#6a4a2c'), c1: C('#5a3a20'), seg: 3 }); }
  };

  /* ------------------------------------------------------------ l'herbe et les mauvaises herbes */
  function herbe(M, P, R) {
    var zer = !!P.zerbaz;
    if (zer) {
      for (var i = 0; i < 90; i++) { var x = R.a(-0.5, 0.5), z = R.a(-0.36, 0.36), h = R.a(0.15, 0.4); M.lame({ x: x, y: 0, z: z, az: R.a(0, PI * 2), pitch: R.a(1.1, 1.5), len: h, w: 0.05, droop: R.a(0.3, 1.2), c0: C('#2a6a2c'), c1: i % 3 ? C('#5a9a3a') : C('#7ab04a'), seg: 4, nerv: 1 }); }
      for (var k = 0; k < 8; k++) M.blob(R.a(-0.4, 0.4), 0.2, R.a(-0.25, 0.25), 0.03, 0.025, 0.03, { amp: 0.15, lat: 5, lon: 6, c0: C('#c8a020'), c1: C('#f2d24a') });
      return;
    }
    var g = P.g == null ? 1 : P.g, n = 10 + Math.round(14 * g), h = 0.08 + 0.26 * g;
    for (var j = 0; j < n; j++) M.lame({ x: R.a(-0.13, 0.13), y: 0, z: R.a(-0.07, 0.07), az: R.a(0, PI * 2), pitch: R.a(1.1, 1.5), len: h * R.a(0.7, 1.1), w: 0.045, droop: R.a(0.3, 1.1) * (0.4 + g), c0: C('#3f8a2a'), c1: j % 3 ? C('#78bc40') : C('#9ed458'), seg: 4, nerv: 1 });
  }

  /* ------------------------------------------------------------ les recettes */
  function reglagesPlante(id, stade) { var e = ESPECES[id]; if (!e) return null; var o = {}; for (var k in e) o[k] = e[k]; o.id = id; o.stade = stade; return o; }
  /* texture des feuilles : nervures et grain, en trois motifs côte à côte (penné, parallèle, presque perpendiculaire) ; une bande blanche en bas pour tout ce qui n'est pas une feuille */
  var TEX = null;
  function texFeuille(T) {
    if (TEX || typeof document === 'undefined' || !T.CanvasTexture) return TEX;
    var W = 510, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var c = cv.getContext('2d'), rw = W / 3;
    c.fillStyle = '#ebebeb'; c.fillRect(0, 0, W, H);
    for (var i = 0; i < 5000; i++) { var a = hs(i, 1.3, 7.7), b = hs(i, 4.1, 2.9), g = Math.round(150 + 105 * hs(i, 8.8, 1.1)); c.fillStyle = 'rgba(' + g + ',' + g + ',' + g + ',' + (0.1 + 0.18 * hs(i, 2, 3)) + ')'; c.fillRect(a * W, b * H, 1 + 2 * hs(i, 5, 5), 1 + 3 * hs(i, 6, 6)); }
    for (var r = 0; r < 3; r++) {
      var x0 = r * rw, cx = x0 + rw / 2; c.lineCap = 'round';
      if (r === 1) { for (var x = x0 + 4; x < x0 + rw - 3; x += 5) { c.beginPath(); c.moveTo(x, H * 0.95); c.lineTo(cx + (x - cx) * 0.55, H * 0.05); c.strokeStyle = (Math.round(x) % 10 < 5) ? 'rgba(0,0,0,.13)' : 'rgba(255,255,255,.55)'; c.lineWidth = 1.3; c.stroke(); } }
      else { var pas = r === 0 ? 34 : 12, dy = rw / 2 * (r === 0 ? 0.72 : 0.2);
        for (var y = H * 0.93; y > H * 0.08; y -= pas) for (var sd = -1; sd <= 1; sd += 2) { c.beginPath(); c.moveTo(cx, y); c.quadraticCurveTo(cx + sd * rw * 0.25, y - dy * 0.35, cx + sd * (rw / 2 - 3), y - dy); c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = r === 0 ? 1.8 : 1.1; c.stroke(); c.beginPath(); c.moveTo(cx, y + 2); c.quadraticCurveTo(cx + sd * rw * 0.25, y - dy * 0.35 + 2, cx + sd * (rw / 2 - 3), y - dy + 2); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1; c.stroke(); } }
      c.beginPath(); c.moveTo(cx, H * 0.95); c.lineTo(cx, H * 0.04); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = r === 1 ? 4 : 5; c.stroke();
      c.beginPath(); c.moveTo(cx - 4, H * 0.95); c.lineTo(cx - 4, H * 0.04); c.moveTo(cx + 4, H * 0.95); c.lineTo(cx + 4, H * 0.04); c.strokeStyle = 'rgba(0,0,0,.14)'; c.lineWidth = 1.5; c.stroke();
    }
    c.fillStyle = '#ffffff'; c.fillRect(0, H * 0.96, W, H * 0.04);
    var t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; TEX = t; return t;
  }
  function materiau(T) { return new T.MeshStandardMaterial({ vertexColors: true, map: texFeuille(T) || null, roughness: 0.6, metalness: 0, side: T.DoubleSide }); }
  function monter(T, M, nom) { var g = M.geo(), m = new T.Mesh(g, materiau(T)), o = new T.Group(); m.name = nom; o.add(m); return o; }

  KwFX.atelier.ajouterRecette('plante', {
    nom: 'Plante cultivée (24 espèces, stades 0 à 3)', role: 'decor', defaut: [{}, {}, {}], grille: function () { return []; },
    construire: function (T, P, graine) {
      var R = alea(graine * 131 + 7), M = new Maille(T), st = P.stade == null ? 3 : P.stade, H = haut(st), fam = P.famille || 'touffe';
      if (st < 0) FAM.pousse(M, P, R); else (FAM[fam] || FAM.touffe)(M, P, R, st, H);
      return monter(T, M, 'plante-' + (P.id || fam));
    }
  });
  KwFX.atelier.ajouterRecette('arbre', {
    nom: 'Arbre (cocotier, manguier, bananier, filao, tamarin…)', role: 'decor', defaut: [{}, {}, {}], grille: function () { return []; },
    construire: function (T, P, graine) {
      var R = alea(graine * 193 + 5), M = new Maille(T), f = ARB[P.type] || ARB.buisson; f(M, R, P);
      return monter(T, M, 'arbre-' + P.type);
    }
  });
  KwFX.atelier.ajouterRecette('herbe', {
    nom: 'Herbe et mauvaises herbes', role: 'decor', defaut: [{}, {}, {}], grille: function () { return []; },
    construire: function (T, P, graine) { var R = alea(graine * 71 + 3), M = new Maille(T); herbe(M, P, R); return monter(T, M, P.zerbaz ? 'zerbaz' : 'herbe'); }
  });

  KwFX.atelier.flore = { version: '4.1', especes: ESPECES, arbres: ARBRES, hauteurs: HAUTEURS, reglagesPlante: reglagesPlante };
  if (typeof module !== 'undefined' && module.exports) module.exports = KwFX.atelier.flore;
})(typeof window !== 'undefined' ? window : this);
