/*!
 * KW_MONDE : le monde de « Pirates des Mascareignes » (9 décembre 2026), sans aucune dépendance graphique.
 * Il transforme les côtes réelles (Natural Earth, cotes.js) en relief, en fonds marins et en lagons, un carré de 32 km à la fois.
 *
 *   const M = KW_MONDE.creer({ perf: KwFX_PERF, cotes: KW_COTES });
 *   M.xz(lon, lat) / M.lonlat(x, z)        // projection sinusoïdale : 1 unité = 1 km, x vers l'est, z vers le sud
 *   M.chunk(cx, cz)                         // { r, g, b, a } 4 Float32Array de N x N ; r = altitude en mètres (négatif = profondeur de la mer)
 *   M.alt(x, z)                             // altitude en mètres au point (construit le carré s'il manque)
 *   M.nord(x, z)                            // { dist: km jusqu'à la côte (négatif sur terre), ile: id }
 *
 * HONNÊTETÉ : les côtes viennent de données réelles (très simplifiées pour La Réunion : le fichier 10 m n'en a que 84 points, on y ajoute un
 * détail fractal). Le relief est une reconstruction schématique (pitons, cirques, plateaux, hauts de Madagascar) et les profondeurs sont
 * estimées par la distance à la côte et par des bancs placés à la main : ce n'est pas une carte marine et elle ne sert pas à naviguer pour de vrai.
 */
(function (g) {
  'use strict';
  var CH = 32, N = 192, PX = CH / N, MARGE = 22;               // taille d'un carré (km), pixels par côté, km par pixel, marge de calcul (pixels)
  var LON_C = 52.4, KY = 110.6, KX0 = 111.32, LAT_N = -3.2;
  var INF = 1e9, W_ORTH = 1, W_DIAG = 1.4142;
  function bornes(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lisse(a, b, x) { var t = bornes((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function hash2(i, j) { var h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

  /* ───────────── Les îles : repère, altitude, récifs. Valeurs relevées dans des sources publiques (voir LISEZ-MOI.md). ───────────── */
  var ILES = {
    madagascar: { nom: 'Madagascar', c: [46.9, -18.8], R: 38, hmax: 700, sablesombre: 0.1, recif: { d: 1.2, lagon: 3, large: 0.5 }, plateauO: true,
      pics: [[48.95, -14.03, 1900, 11], [47.2, -19.4, 1500, 8], [46.9, -22.2, 1650, 8], [49.75, -14.45, 1400, 7], [49.17, -12.52, 1100, 5], [47.0, -20.0, 500, 25], [47.4, -17.5, 450, 20], [46.5, -24.0, 350, 30]],
      cretes: [[48.95, -14.0], [48.4, -15.2], [47.9, -16.7], [47.5, -18.4], [47.3, -20.0], [47.1, -21.5], [46.9, -22.4], [46.4, -24.2]], hcrete: 850, lcrete: 2.2 },
    reunion: { nom: 'La Réunion', c: [55.54, -21.12], R: 14, hmax: 0, sablesombre: 0.85,
      recif: { d: 0.55, lagon: 2.2, large: 0.45, cote: 'ouest' },
      pics: [[55.4797, -21.099, 3050, 8.5], [55.38, -21.07, 1400, 4], [55.708, -21.244, 2600, 7.5], [55.58, -21.2, 1500, 6], [55.6, -21.1, 900, 7]],
      creux: [[55.42, -21.06, 1500, 2.6], [55.47, -21.14, 1250, 2.1], [55.54, -21.03, 1050, 2.4], [55.77, -21.24, 400, 3]] },
    maurice: { nom: 'Maurice', c: [57.55, -20.25], R: 11, hmax: 300, sablesombre: 0.2, recif: { d: 1.7, lagon: 3.2, large: 0.7 },
      pics: [[57.5, -20.3, 330, 11], [57.38, -20.37, 520, 3.5], [57.57, -20.19, 520, 2.5], [57.6, -20.4, 150, 8]] },
    rodrigues: { nom: 'Rodrigues', c: [63.42, -19.72], R: 3.5, hmax: 150, sablesombre: 0.1, recif: { d: 6.5, lagon: 3, large: 1.4 }, pics: [[63.42, -19.7, 250, 3]] },
    mayotte: { nom: 'Mayotte', c: [45.13, -12.82], R: 7, hmax: 120, sablesombre: 0.5, recif: { d: 6.5, lagon: 32, large: 0.4, double: true, dir: [0.8, -0.55, 0.6] },
      pics: [[45.17, -12.91, 560, 3], [45.14, -12.99, 480, 2.2], [45.08, -12.7, 400, 2.5], [45.19, -12.82, 220, 4]] },
    grandecomore: { nom: 'Grande Comore', c: [43.36, -11.65], R: 12, hmax: 0, sablesombre: 0.95, recif: { d: 0.25, lagon: 3, large: 0.2 }, pics: [[43.35, -11.75, 2300, 8.5], [43.27, -11.45, 950, 4]] },
    anjouan: { nom: 'Anjouan', c: [44.43, -12.22], R: 7, hmax: 0, sablesombre: 0.8, recif: { d: 0.4, lagon: 4, large: 0.3 }, pics: [[44.43, -12.25, 1500, 5.5]] },
    moheli: { nom: 'Mohéli', c: [43.75, -12.3], R: 5, hmax: 0, sablesombre: 0.6, recif: { d: 1.0, lagon: 5, large: 0.4 }, pics: [[43.74, -12.33, 700, 4]] },
    mahe: { nom: 'Mahé', c: [55.45, -4.68], R: 6, hmax: 0, sablesombre: 0.0, recif: { d: 0.8, lagon: 4, large: 0.45 }, pics: [[55.45, -4.68, 800, 3.6], [55.5, -4.62, 350, 4]] },
    praslin: { nom: 'Praslin', c: [55.73, -4.32], R: 2.5, hmax: 150, sablesombre: 0, recif: { d: 1.0, lagon: 3, large: 0.4 }, pics: [] },
    sainte_marie: { nom: 'Sainte-Marie', c: [49.92, -16.89], R: 3, hmax: 90, sablesombre: 0.05, recif: { d: 1.4, lagon: 4, large: 0.5 }, pics: [] },
    nosybe: { nom: 'Nosy Be', c: [48.28, -13.31], R: 5, hmax: 200, sablesombre: 0.3, recif: { d: 1.5, lagon: 6, large: 0.5 }, pics: [[48.25, -13.3, 300, 4]] },
    aldabra: { nom: 'Aldabra', c: [46.37, -9.39], R: 5, hmax: 8, sablesombre: 0, recif: { d: 1.0, lagon: 2, large: 0.5 }, pics: [] },
    europa: { nom: 'Europa', c: [40.36, -22.34], R: 2, hmax: 6, sablesombre: 0, recif: { d: 0.8, lagon: 2, large: 0.4 }, pics: [] },
    juan: { nom: 'Juan de Nova', c: [42.74, -17.07], R: 1, hmax: 8, sablesombre: 0, recif: { d: 1.5, lagon: 3, large: 0.4 }, pics: [] },
    tromelin: { nom: 'Tromelin', c: [54.52, -15.89], R: 0.5, hmax: 6, sablesombre: 0, recif: { d: 0.4, lagon: 2, large: 0.3 }, pics: [] },
    afrique: { nom: 'Afrique', c: [39.5, -10], R: 60, hmax: 150, sablesombre: 0, recif: { d: 1.4, lagon: 3, large: 0.5 }, pics: [] },
    ilot: { nom: 'îlot', c: [0, 0], R: 1.2, hmax: 12, sablesombre: 0.2, recif: { d: 0.8, lagon: 2, large: 0.4 }, pics: [] }
  };
  /* Bancs peu profonds placés à la main (ellipses : centre lon/lat, demi-axes en degrés, profondeur au centre en mètres, profondeur du bord). */
  var BANCS = [
    { nom: 'Saya de Malha', c: [61.0, -10.5], a: [1.55, 1.25], pc: 55, pb: 22, recif: 0.28 },
    { nom: 'Nazareth', c: [59.9, -14.55], a: [0.85, 0.7], pc: 40, pb: 16, recif: 0.3 },
    { nom: 'Cargados Carajos (Saint-Brandon)', c: [59.55, -16.6], a: [0.95, 0.38], pc: 6, pb: 2, recif: 0.7 },
    { nom: 'Banc des Seychelles', c: [55.5, -4.8], a: [1.3, 0.75], pc: 45, pb: 26, recif: 0.12 },
    { nom: 'Plateau ouest de Madagascar', c: [44.0, -19.5], a: [1.25, 4.5], pc: 22, pb: 70, recif: 0.04 },
    { nom: 'Agalega', c: [56.6, -10.4], a: [0.35, 0.16], pc: 14, pb: 4, recif: 0.5 },
    { nom: 'Plateau de Juan de Nova', c: [42.75, -17.05], a: [0.5, 0.4], pc: 28, pb: 10, recif: 0.3 },
    { nom: 'Banc de Ritchie', c: [54.0, -6.2], a: [0.9, 0.5], pc: 38, pb: 22, recif: 0.2 }
  ];

  function creer(opt) {
    var P = opt.perf, C = opt.cotes, bruit = P.bruit(2026), n2 = bruit.simplex2, F2 = bruit.fbm2;
    var B = C.boite, kx = function (lat) { return KX0 * Math.cos(lat * Math.PI / 180); };
    function xz(lon, lat) { return [(lon - LON_C) * kx(lat), (LAT_N - lat) * KY]; }
    function lonlat(x, z) { var lat = LAT_N - z / KY; return [LON_C + x / kx(lat), lat]; }
    var DX = xz(B[0], -15)[0], FX = xz(B[1], -15)[0], FZ = (LAT_N - B[2]) * KY;
    var M = { CH: CH, N: N, PX: PX, xz: xz, lonlat: lonlat, ILES: ILES, BANCS: BANCS, bornes: { x0: DX, x1: FX, z0: 0, z1: FZ } };

    /* ----- polygones : décodage, lissage, détail fractal ----- */
    var polys = [], contours = [];
    function iden(q) {
      var cx = q.c[0], cy = q.c[1], w = q.t[0], h = q.t[1], best = 'ilot', bd = 0.42;
      if (w > 3 && cx > 44 && cx < 50) return 'madagascar'; if (w > 3) return 'afrique';
      for (var k in ILES) { if (k === 'ilot' || k === 'madagascar' || k === 'afrique') continue; var d = Math.hypot(ILES[k].c[0] - cx, ILES[k].c[1] - cy); if (d < bd) { bd = d; best = k; } }
      return best;
    }
    function fractal(pts, seuil, rug) {                          // déplacement du point milieu, graine tirée des extrémités : même segment, même détail
      var out = [];
      function seg(a, b, niv) {
        var dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
        if (L <= seuil || niv > 7) { out.push(a); return; }
        var h = hash2(Math.round(a[0] * 50 + b[0] * 17), Math.round(a[1] * 50 + b[1] * 17)) * 2 - 1, h2 = hash2(Math.round(b[0] * 31 - a[0] * 7), Math.round(b[1] * 31 - a[1] * 7)) * 2 - 1;
        var m = [(a[0] + b[0]) / 2 - dz / L * L * rug * (h + 0.5 * h2) * 0.7, (a[1] + b[1]) / 2 + dx / L * L * rug * (h + 0.5 * h2) * 0.7];
        seg(a, m, niv + 1); seg(m, b, niv + 1);
      }
      for (var i = 0; i < pts.length; i++) seg(pts[i], pts[(i + 1) % pts.length], 0);
      return out;
    }
    function chaikin(pts) { var o = []; for (var i = 0; i < pts.length; i++) { var a = pts[i], b = pts[(i + 1) % pts.length]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } return o; }
    C.poly.forEach(function (q, idx) {
      var x = 0, y = 0, pts = [], brut = [];
      q.p.split(';').forEach(function (t) { var d = t.split(','); x += +d[0]; y += +d[1]; var lon = x * C.unite, lat = y * C.unite, p = xz(lon, lat); pts.push(p); brut.push(p); });
      var id = iden(q), isl = ILES[id], long = 0; for (var i = 1; i < pts.length; i++) long += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      var moy = long / pts.length, hors = id === 'afrique';
      if (!hors && moy > 0.9) { pts = chaikin(pts); if (moy > 2) pts = chaikin(pts); }
      if (!hors) pts = fractal(pts, 0.28, id === 'madagascar' ? 0.2 : 0.22);
      var x0 = INF, x1 = -INF, z0 = INF, z1 = -INF; pts.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); });
      polys.push({ id: id, idx: idx, pts: pts, bb: [x0, z0, x1, z1] }); contours.push({ id: id, pts: brut });
    });
    M.polys = polys; M.contours = contours;
    /* arêtes à plat pour la rastérisation : z1 < z2 toujours (le sens ne compte pas en pair-impair) */
    var AR = [];
    polys.forEach(function (p, k) { var pts = p.pts; for (var i = 0; i < pts.length; i++) { var a = pts[i], b = pts[(i + 1) % pts.length]; if (a[1] === b[1]) continue; AR.push(a[1] < b[1] ? [a[0], a[1], b[0], b[1], k] : [b[0], b[1], a[0], a[1], k]); } });
    M.aretes = AR.length;

    /* ----- rastérisation par lignes de balayage (couverture en fraction de pixel) ----- */
    function remplir(x0, z0, pas, W, H, cov, prop, SS) {
      var zA = z0, zB = z0 + H * pas, ar = [], i, r, s;
      for (i = 0; i < AR.length; i++) { var e = AR[i]; if (e[3] >= zA && e[1] <= zB) ar.push(e); }
      var xs = [];
      for (r = 0; r < H; r++) for (s = 0; s < SS; s++) {
        var z = z0 + (r + (s + 0.5) / SS) * pas; xs.length = 0;
        for (i = 0; i < ar.length; i++) { var q = ar[i]; if (z >= q[1] && z < q[3]) xs.push([q[0] + (z - q[1]) / (q[3] - q[1]) * (q[2] - q[0]), q[4]]); }
        if (xs.length < 2) continue; xs.sort(function (a, b) { return a[0] - b[0]; });
        for (i = 0; i + 1 < xs.length; i += 2) {
          var xa = (xs[i][0] - x0) / pas, xb = (xs[i + 1][0] - x0) / pas; if (xb <= 0 || xa >= W) continue;
          xa = Math.max(xa, 0); xb = Math.min(xb, W); var c0 = Math.floor(xa), c1 = Math.min(W - 1, Math.floor(xb - 1e-9)), pol = xs[i][1];
          for (var c = c0; c <= c1; c++) { var ov = Math.min(xb, c + 1) - Math.max(xa, c); if (ov > 0) { cov[r * W + c] += ov / SS; if (prop) prop[r * W + c] = pol + 1; } }
        }
      }
    }
    /* ----- distance signée (chamfer 3-4 avec décalage sous-pixel aux bords) : positif en mer, négatif sur terre, en km ----- */
    function distance(cov, W, H, pas, prop) {
      var D = new Float32Array(W * H), S = new Int8Array(W * H), L = new Uint8Array(W * H), i, x, y;
      for (i = 0; i < W * H; i++) { var c = cov[i]; if (c > 1) c = 1; if (c > 0.02 && c < 0.98) { D[i] = Math.abs(0.5 - c) * pas; S[i] = c >= 0.5 ? -1 : 1; } else { D[i] = INF; S[i] = c >= 0.5 ? -1 : 1; } L[i] = (c > 0.02 && prop) ? prop[i] : 0; }
      function rel(k, nb, w) { var dn = D[nb]; if (dn >= INF) return; var v = S[nb] === S[k] ? dn + w * pas : Math.max(0, w * pas - dn); if (v < D[k]) { D[k] = v; L[k] = L[nb]; } }
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) { var k = y * W + x; if (x > 0) rel(k, k - 1, W_ORTH); if (y > 0) { rel(k, k - W, W_ORTH); if (x > 0) rel(k, k - W - 1, W_DIAG); if (x < W - 1) rel(k, k - W + 1, W_DIAG); } }
      for (y = H - 1; y >= 0; y--) for (x = W - 1; x >= 0; x--) { var k2 = y * W + x; if (x < W - 1) rel(k2, k2 + 1, W_ORTH); if (y < H - 1) { rel(k2, k2 + W, W_ORTH); if (x < W - 1) rel(k2, k2 + W + 1, W_DIAG); if (x > 0) rel(k2, k2 + W - 1, W_DIAG); } }
      var sd = new Float32Array(W * H); for (i = 0; i < W * H; i++) sd[i] = D[i] >= INF ? S[i] * INF : S[i] * D[i];
      return { sd: sd, lab: L };
    }
    /* ----- champ grossier mondial (pas de 2 km) : distance à la côte et île la plus proche, pour les plateaux et les récifs lointains ----- */
    var GP = 2, GW = Math.ceil((FX - DX) / GP) + 2, GH = Math.ceil(FZ / GP) + 2, grossier = null;
    function champGrossier() {
      if (grossier) return grossier;
      var cov = new Float32Array(GW * GH), prop = new Uint8Array(GW * GH); remplir(DX, 0, GP, GW, GH, cov, prop, 1);
      var dd = distance(cov, GW, GH, GP, prop), sd = dd.sd, lab = dd.lab;
      grossier = { sd: sd, lab: lab }; return grossier;
    }
    function echG(x, z) {                                          // distance signée (km) et île au point, bilinéaire pour la distance
      var G = champGrossier(), u = (x - DX) / GP, v = z / GP; if (u < 0 || v < 0 || u >= GW - 1 || v >= GH - 1) return { d: Math.min(300, 5 + Math.max(0, -u * GP, -v * GP, (u - GW) * GP, (v - GH) * GP)), lab: 0 };
      var i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, k = j * GW + i, s = G.sd;
      var d = mix(mix(s[k], s[k + 1], fu), mix(s[k + GW], s[k + GW + 1], fu), fv);
      return { d: bornes(d, -400, 400), lab: G.lab[Math.round(v) * GW + Math.round(u)] };
    }
    M.nord = function (x, z) { var e = echG(x, z); return { dist: e.d, ile: e.lab ? polys[e.lab - 1].id : null }; };

    /* ----- fonctions de relief ----- */
    var cachePics = {};
    function picsDe(id) {
      if (cachePics[id]) return cachePics[id]; var isl = ILES[id], r = { pics: [], creux: [], cretes: [] };
      (isl.pics || []).forEach(function (p) { var q = xz(p[0], p[1]); r.pics.push([q[0], q[1], p[2], p[3]]); });
      (isl.creux || []).forEach(function (p) { var q = xz(p[0], p[1]); r.creux.push([q[0], q[1], p[2], p[3]]); });
      (isl.cretes || []).forEach(function (p) { r.cretes.push(xz(p[0], p[1])); });
      r.c = xz(isl.c[0], isl.c[1]); return (cachePics[id] = r);
    }
    function hauteurTerre(id, x, z, dIn) {
      var isl = ILES[id], pk = picsDe(id), h = 0, i;
      var base = (isl.hmax || 0) * (1 - Math.exp(-dIn / Math.max(0.5, isl.R * 0.35)));
      h += base;
      for (i = 0; i < pk.pics.length; i++) { var p = pk.pics[i], d2 = (x - p[0]) * (x - p[0]) + (z - p[1]) * (z - p[1]); h += p[2] * Math.exp(-d2 / (2 * p[3] * p[3])); }
      if (pk.cretes.length > 1 && isl.hcrete) {                    // épine dorsale : distance à la ligne brisée des hauts plateaux
        var dm = INF; for (i = 0; i < pk.cretes.length - 1; i++) {
          var a = pk.cretes[i], b = pk.cretes[i + 1], vx = b[0] - a[0], vz = b[1] - a[1], t = bornes(((x - a[0]) * vx + (z - a[1]) * vz) / (vx * vx + vz * vz), 0, 1), dd = Math.hypot(x - (a[0] + vx * t), z - (a[1] + vz * t)); if (dd < dm) dm = dd; }
        h += isl.hcrete * Math.exp(-dm * dm / (2 * (isl.lcrete * 60) * (isl.lcrete * 60)));
      }
      var cr = 0; for (i = 0; i < pk.creux.length; i++) { var q = pk.creux[i], e2 = (x - q[0]) * (x - q[0]) + (z - q[1]) * (z - q[1]); cr += q[2] * Math.exp(-e2 / (2 * q[3] * q[3])) * lisse(1.5, 4, dIn); }
      h -= Math.min(cr, h * 0.8);
      var relief = isl.hmax || pk.pics.length ? 1 : 0;
      if (h > 20 && relief) { var rug = F2(x * 0.42, z * 0.42, 4, 0.5), vall = 1 - Math.abs(F2(x * 0.19 + 7, z * 0.19, 3, 0.5)); h *= 1 + 0.26 * rug - 0.26 * Math.pow(Math.max(0, vall - 0.4) * 1.6, 2); }
      h *= lisse(0, 0.7, dIn);
      return Math.max(h, Math.min(dIn * 28, 5) + 0.3);
    }
    function profondeur(id, d, x, z, lonlatP) {                   // profondeur en mètres en mer, à d km de la côte de l'île id
      var isl = ILES[id] || ILES.ilot, rc = isl.recif, r = rc.d * (1 + 0.35 * n2(x * 0.11, z * 0.11)), prof, reef = 0, herbe = 0;
      if (rc.dir) { var ci = picsDe(id).c, vx = x - ci[0], vz = z - ci[1], nv = Math.hypot(vx, vz) || 1; r *= Math.max(0.35, 1 + rc.dir[2] * (vx / nv * rc.dir[0] + vz / nv * rc.dir[1])); }
      if (rc.cote === 'ouest') { var west = bornes(((isl.c[0] - lonlatP[0]) / 0.25) + 0.3, 0, 1); r = mix(0.06, r, west * west * (3 - 2 * west)); }
      if (d < r) {                                                  // lagon : plage, fond de sable, têtes de corail, herbiers
        var t = d / r; prof = (0.25 + (rc.lagon - 0.25) * Math.pow(Math.sin(Math.min(1, t * 1.15) * Math.PI / 2), 0.8) + Math.max(0, n2(x * 1.4, z * 1.4)) * rc.lagon * 0.4) * (1 - 0.93 * lisse(0.62, 1.0, t)) + 0.3 * lisse(0.62, 1.0, t);
        var tete = n2(x * 2.6 + 11, z * 2.6); reef = tete > 0.45 ? 0.55 + 0.45 * lisse(0.45, 0.8, tete) : 0; if (rc.double && d > r * 0.55) { reef = Math.max(reef, 0.3); }
        herbe = lisse(0.1, 0.5, n2(x * 0.9, z * 0.9 + 5)) * (t < 0.7 ? 1 : 0) * (rc.lagon < 8 ? 1 : 0.4);
      } else if (d < r + rc.large) { prof = 0.4 + (d - r) / rc.large * 4; reef = 1; }   // crête du récif : là où la houle déferle
      else { var q = d - r - rc.large; prof = 6 + 60 * Math.pow(q, 1.15); reef = lisse(1.5, 0, q) * 0.8; }
      return { prof: Math.min(prof, 4200), reef: reef, herbe: herbe };
    }
    function bancProfondeur(lon, lat, prof, d) {                  // les bancs de la plateforme des Mascareignes : un fond de 20 à 60 m sur des dizaines de km
      var out = prof, reef = 0;
      for (var i = 0; i < BANCS.length; i++) {
        var b = BANCS[i], u = (lon - b.c[0]) / b.a[0], v = (lat - b.c[1]) / b.a[1], r = Math.sqrt(u * u + v * v); if (r > 1.35) continue;
        var m = 1 - lisse(0.82, 1.28, r), pb = mix(b.pb, b.pc, 1 - lisse(0.55, 1, r)) * (1 + 0.28 * n2(lon * 18, lat * 18));
        out = mix(out, Math.min(out, pb), m); if (r < 1) reef = Math.max(reef, b.recif * lisse(1, 0.5, r) * (n2(lon * 40, lat * 40) > 0.1 ? 1 : 0.2));
      }
      return { prof: out, reef: reef };
    }

    /* ----- un carré de 32 km ----- */
    var cache = {}, ordre = [];
    M.chunk = function (cx, cz) {
      var cle = cx + ',' + cz; if (cache[cle]) return cache[cle];
      var Wf = N + 2 * MARGE, x0 = cx * CH - MARGE * PX, z0 = cz * CH - MARGE * PX;
      var cov = new Float32Array(Wf * Wf), prop = new Uint8Array(Wf * Wf); remplir(x0, z0, PX, Wf, Wf, cov, prop, 3);
      var dF = distance(cov, Wf, Wf, PX, prop), sdF = dF.sd, labF = dF.lab, r = new Float32Array(N * N), gc = new Float32Array(N * N), b = new Float32Array(N * N), a = new Float32Array(N * N), terre = 0, bas = 0, prem = null;
      for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) {
        var k = j * N + i, kf = (j + MARGE) * Wf + (i + MARGE), x = cx * CH + (i + 0.5) * PX, z = cz * CH + (j + 0.5) * PX, sd = sdF[kf], lab = labF[kf], ll = null;
        if (Math.abs(sd) >= INF * 0.5 || Math.abs(sd) > MARGE * PX * 0.75) { var e = echG(x, z); var raf = e.d; sd = (Math.abs(sdF[kf]) < INF * 0.5 && Math.abs(raf) < 6) ? sd : raf; if (!lab || Math.abs(sdF[kf]) >= INF * 0.5) lab = e.lab; }
        if (sd < 0) {                                              // ───── terre
          var id = lab ? polys[lab - 1].id : 'ilot', isl = ILES[id], dIn = -sd, h = hauteurTerre(id, x, z, dIn);
          var c0 = picsDe(id).c, vent = ((x - c0[0]) * 0.8 + (z - c0[1]) * 0.6) / Math.max(4, isl.R * 2.4), sec = bornes(0.5 - vent * 0.7 + 0.25 * n2(x * 0.08, z * 0.08) - h / 1800, 0, 1);
          var hm = Math.max(1, isl.hmax + (picsDe(id).pics[0] ? picsDe(id).pics[0][2] * 0.6 : 0)), roche = lisse(0.62, 0.95, h / hm) * (h > 400 ? 1 : 0);
          if (id === 'reunion') { var pf = xz(55.708, -21.244); var df = Math.hypot(x - pf[0], z - pf[1]), lave = xz(55.78, -21.27); var dl = Math.hypot(x - lave[0], z - lave[1]); roche = Math.max(roche, lisse(7.5, 2.5, df) * lisse(1700, 2200, h) , lisse(5.5, 1.5, dl) * 0.95); sec = Math.min(sec, 0.35 + lisse(1.5, 0, dl) * 0.5); }
          if (id === 'grandecomore') { var pk = xz(43.35, -11.75); roche = Math.max(roche, lisse(6, 1.5, Math.hypot(x - pk[0], z - pk[1])) * lisse(1200, 1900, h)); }
          r[k] = h; gc[k] = sec; b[k] = roche; a[k] = Math.max(0, 0.5 + 0.5 * n2(x * 3, z * 3)); terre++;
        } else {                                                    // ───── mer
          var idm = lab ? polys[lab - 1].id : 'ilot', ll2 = lonlat(x, z), pr = profondeur(idm, sd, x, z, ll2), bk = bancProfondeur(ll2[0], ll2[1], pr.prof, sd);
          var prof = bk.prof;
          r[k] = -Math.max(0.15, prof); gc[k] = Math.max(pr.reef, bk.reef); b[k] = pr.herbe; a[k] = (ILES[idm] || ILES.ilot).sablesombre * (0.6 + 0.4 * n2(x * 0.7, z * 0.7)); if (prof < 120) bas++;
        }
      }
      var res = { cx: cx, cz: cz, r: r, g: gc, b: b, a: a, terre: terre, bas: bas, n: N };
      cache[cle] = res; ordre.push(cle); if (ordre.length > 80) delete cache[ordre.shift()];
      return res;
    };
    M.alt = function (x, z) {
      var cx = Math.floor(x / CH), cz = Math.floor(z / CH), c = M.chunk(cx, cz), u = (x - cx * CH) / PX - 0.5, v = (z - cz * CH) / PX - 0.5, i = Math.max(0, Math.min(N - 2, Math.floor(u))), j = Math.max(0, Math.min(N - 2, Math.floor(v))), fu = bornes(u - i, 0, 1), fv = bornes(v - j, 0, 1), k = j * N + i, r = c.r;
      return mix(mix(r[k], r[k + 1], fu), mix(r[k + N], r[k + N + 1], fu), fv);
    };
    M.decrire = function (x, z) { var ll = lonlat(x, z), n = M.nord(x, z), al = M.alt(x, z); return { lon: ll[0], lat: ll[1], alt: al, ile: n.ile, dist: n.dist }; };
    M.iles = function () { return ILES; };
    return M;
  }
  var API = { creer: creer, CH: CH, N: N, ILES: ILES, BANCS: BANCS };
  g.KW_MONDE = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
