/*! KwFX Ombres de l'île 1.0 (22 décembre 2026) : le vrai soleil de La Réunion et l'ombre qu'il fait, des remparts à la varangue.
 *
 *  Deux parties, comme KwFX_LAVE, KwFX_HOULE et KwFX_METEO_ILE :
 *  1. le calcul (sans image, testable sous Node) : la place du soleil à la minute, les deux jours de l'année où il passe au-dessus des
 *     têtes, l'ombre d'un bâton, la pénombre, la part du ciel dans l'ombre, l'ombre du relief sur tout le relief (les remparts cachent
 *     le soleil aux cirques), les heures de soleil d'un lieu, l'ombre d'un auvent et d'une varangue ;
 *  2. le rendu three.js (creer) : l'île ou un cirque avec ses vraies ombres, leur bord flou, leur fond bleu, l'ombre portée dans la brume.
 *     L'image ne décide de rien : elle montre ce que le calcul trouve.
 *
 *    const K = KwFX_OMBRES_ILE;
 *    const s = K.soleil({ mois: 6, jour: 21, heure: 16.5 });              // heure de La Réunion (UTC+4)
 *    K.journee({ mois: 6, jour: 21 }, K.lieu(KW_LIEUX_OMBRES, 'cilaos'));  // { premier, dernier, soleil, lever, coucher, midi... }
 *    const O = K.ombrage(relief); O.calculer(s); O.part(x, y);            // 0 : ombre, 1 : plein soleil, entre les deux : pénombre
 *
 *  Le module KwFX_OMBRES (ombre de contact, silhouette, carte d'ombres d'un jeu) n'est pas remplacé : il règle les ombres d'un jeu,
 *  celui-ci dit où elles tombent vraiment sur l'île. */
(function (global) {
  'use strict';
  var VERSION = '1.0', RAD = Math.PI / 180, TERRE = 6371000, RAYON_SOLEIL = 0.2666, LAT = -21.1255, LON = 55.5249, FUSEAU = 4;
  function borne(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lisse(a, b, x) { var t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function tour(x) { return ((x % 360) + 360) % 360; }
  function octets(b64) { if (typeof Buffer !== 'undefined' && Buffer.from) return new Uint8Array(Buffer.from(b64, 'base64')); var s = global.atob(b64), n = s.length, o = new Uint8Array(n), i; for (i = 0; i < n; i++) o[i] = s.charCodeAt(i); return o; }

  /* ============ 1. Le soleil, à la minute ============ */
  /* q : { annee, mois (1 à 12), jour, heure } ou { annee, n (jour de l'année), heure }. heure : heure de La Réunion, 0 à 24. */
  function quand(q) {
    q = q || {}; var a = q.annee || 2026, h = q.heure == null ? 12 : q.heure, d = q.n != null ? new Date(Date.UTC(a, 0, 1) + (q.n - 1) * 864e5) : new Date(Date.UTC(a, (q.mois || 1) - 1, q.jour || 1));
    var m = d.getUTCMonth() + 1, j = d.getUTCDate(); return { annee: d.getUTCFullYear(), mois: m, jour: j, heure: h, n: Math.round((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5) + 1, jj: d.getTime() / 864e5 + 2440587.5 + (h - FUSEAU) / 24 };
  }
  /* formules courtes de l'Astronomical Almanac : le centième de degré, largement assez pour une ombre */
  function astre(jj) {
    var n = jj - 2451545, L = tour(280.460 + 0.9856474 * n), g = tour(357.528 + 0.9856003 * n) * RAD, lam = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * RAD, ob = (23.439 - 4e-7 * n) * RAD;
    var ra = Math.atan2(Math.cos(ob) * Math.sin(lam), Math.cos(lam)) / RAD, eq = tour(L - ra + 180) - 180; return { dec: Math.asin(Math.sin(ob) * Math.sin(lam)), ra: tour(ra), equation: eq * 4, gmst: tour(280.46062 + 360.98564737 * n) };
  }
  function refraction(e) { return e < -1.2 ? 0 : 1.02 / Math.tan((e + 10.3 / (e + 5.11)) * RAD) / 60; }      /* l'air relève le soleil d'un demi-degré à l'horizon (Bennett) */
  function soleil(q) {
    var t = quand(q), la = (q && q.lat != null ? q.lat : LAT) * RAD, lo = q && q.lon != null ? q.lon : LON, A = astre(t.jj), H = (tour(A.gmst + lo - A.ra + 180) - 180) * RAD, cd = Math.cos(A.dec), sd = Math.sin(A.dec);
    var est = -cd * Math.sin(H), nord = Math.cos(la) * sd - Math.sin(la) * cd * Math.cos(H), haut = Math.sin(la) * sd + Math.cos(la) * cd * Math.cos(H), v = Math.asin(borne(haut, -1, 1)) / RAD, e = v + refraction(v), ce = Math.cos(e * RAD), hz = Math.hypot(est, nord) || 1e-9;
    return { heure: t.heure, date: t, elevation: e, vraie: v, azimut: tour(Math.atan2(est, nord) / RAD), direction: [est / hz * ce, Math.sin(e * RAD), -nord / hz * ce], declinaison: A.dec / RAD, equation: A.equation, horaire: H / RAD / 15, lumiere: lumiere(e) };
  }
  /* la lumière d'un ciel clair (formules de l'IES, en milliers de lux) : ce que le soleil envoie, ce que le ciel envoie, et donc la part qui reste dans l'ombre */
  function lumiere(e) {
    var s = Math.sin(Math.max(e, 0) * RAD), m = 1 / (s + 0.50572 * Math.pow(Math.max(e, 0) + 6.07995, -1.6364)), dn = 127.5 * Math.exp(-0.21 * m) * lisse(-1.1, 0.4, e), ciel = e <= 0 ? 0.8 * Math.exp(Math.max(e, -9) * 0.9) : 0.8 + 15.5 * Math.sqrt(s), sol = dn * s + ciel, bas = 1 - lisse(1, 26, e);
    return { directe: dn, ciel: ciel, sol: sol, ombre: ciel / sol, couleur: [1, mix(0.965, 0.56, bas), mix(0.9, 0.26, bas)] };
  }
  /* l'heure où une fonction de l'heure change de signe entre a et b */
  function zero(f, a, b) { var fa = f(a), m, i; for (i = 0; i < 40; i++) { m = (a + b) / 2; var fm = f(m); if ((fm > 0) === (fa > 0)) { a = m; fa = fm; } else b = m; } return (a + b) / 2; }
  function lieu(L, id) { L = L && L.lieux ? L.lieux : (L || []); for (var i = 0; i < L.length; i++) if (L[i].id === id) return decoder(L[i]); return null; }
  function decoder(l) { if (l && l.hz && !l.horizon) { var o = octets(l.hz), h = new Float32Array(o.length >> 1), i; for (i = 0; i < h.length; i++) h[i] = (o[2 * i] | (o[2 * i + 1] << 8)) / 100 - 2; l.horizon = h; } return l; }
  /* hauteur du relief dans une direction (degrés), vue d'un lieu ; sans tour d'horizon : la mer */
  function masque(l, az) { if (!l || !l.horizon) return 0; var h = l.horizon, n = h.length, p = tour(az) / 360 * n, i = Math.floor(p); return mix(h[i % n], h[(i + 1) % n], p - i); }
  /* le tour d'horizon d'un point quelconque du relief F (x, y : ses points) : 360 directions, œil à 2 m, rondeur de la Terre comptée.
     Même calcul que outils/kwfx-ombres-ile/fabriquer-lieux.py, qui l'a fait d'avance pour vingt lieux. centre : [latitude, longitude] du milieu du relief */
  function horizon(F, x, y, o) {
    o = o || {}; var h = new Float32Array(360), a, z0 = bili(F.z, F.l, F.h, x, y), e = z0 + (o.oeil == null ? 2 : o.oeil), c = o.centre || [LAT, LON];
    for (a = 0; a < 360; a++) { var ux = Math.sin(a * RAD), uy = -Math.cos(a * RAD), d = F.pas * 1.5, m = -90, p; while (d < 75000) { p = d / F.pas; var px = x + ux * p, py = y + uy * p; if (px < 0 || py < 0 || px > F.l - 1 || py > F.h - 1) break; var v = (bili(F.z, F.l, F.h, px, py) - e) / d - d / (2 * TERRE); if (v > m) m = v; d += Math.max(F.pas * 0.9, d * 0.004); } h[a] = Math.max(-2, m <= -90 ? -Math.sqrt(2 * e / TERRE) / RAD : Math.max(Math.atan(m) / RAD, -Math.sqrt(2 * e / TERRE) / RAD)); }
    return { lat: c[0] + ((F.h - 1) / 2 - y) * F.pas / 110700, lon: c[1] + (x - (F.l - 1) / 2) * F.pas / (111320 * Math.cos(c[0] * RAD)), alt: Math.round(z0), x: x, y: y, mer: z0 < 0.6, horizon: h };
  }
  /* la journée d'un lieu. lever et coucher : bord haut du soleil à l'horizon de la mer. premier et dernier : premier et dernier rayon reçu, relief compté. */
  function journee(q, l) {
    if (l) decoder(l); var la = l && l.lat != null ? l.lat : (q.lat != null ? q.lat : LAT), lo = l && l.lon != null ? l.lon : (q.lon != null ? q.lon : LON), t = quand(q);
    function S(h) { return soleil({ annee: t.annee, mois: t.mois, jour: t.jour, heure: h, lat: la, lon: lo }); }
    var midi = zero(function (h) { return S(h).horaire; }, 9, 15), sm = S(midi), nu = function (h) { return S(h).vraie + 0.833; }, lever = zero(nu, 3, midi), coucher = zero(nu, midi, 21), r = { date: t, lat: la, lon: lo, lever: lever, coucher: coucher, midi: midi, duree: coucher - lever, hauteur: sm.elevation, cote: sm.elevation > 89 ? 'au-dessus' : (sm.direction[2] < 0 ? 'nord' : 'sud'), equation: sm.equation };
    var visible = function (h) { var s = S(h); return s.elevation + RAYON_SOLEIL - masque(l, s.azimut); }, pas = 1 / 30, h, v, av = l && l.horizon ? visible(lever - 0.05) : -1, plages = [], deb = null;
    if (!(l && l.horizon)) plages = [[lever, coucher]];
    else { if (av > 0) deb = lever; for (h = lever - 0.05 + pas; h < coucher + 0.05 + pas; h += pas) { v = visible(h); if (v > 0 && av <= 0) deb = zero(visible, h - pas, h); if (v <= 0 && av > 0 && deb != null) { plages.push([deb, zero(visible, h - pas, h)]); deb = null; } av = v; } if (deb != null) plages.push([deb, coucher]); plages = plages.filter(function (p) { return p[1] - p[0] > 1 / 60; }); }
    r.plages = plages; r.premier = plages.length ? plages[0][0] : null; r.dernier = plages.length ? plages[plages.length - 1][1] : null; r.soleil = plages.reduce(function (s, p) { return s + p[1] - p[0]; }, 0); r.cache = Math.max(0, r.duree - r.soleil); return r;
  }
  /* les jours où le soleil de midi passe au plus près du zénith : deux par an entre l'équateur et le tropique */
  function zenith(q) {
    q = q || {}; var a = q.annee || 2026, la = q.lat != null ? q.lat : LAT, lo = q.lon != null ? q.lon : LON, V = [], n, r = [];
    for (n = 1; n <= 366; n++) { var t = quand({ annee: a, n: n }); if (t.annee !== a) break; if (t.mois > 2 && t.mois < 10) { V.push(9); continue; } var j = journee({ annee: a, mois: t.mois, jour: t.jour, lat: la, lon: lo }); V.push(Math.abs(soleil({ annee: a, mois: t.mois, jour: t.jour, heure: j.midi, lat: la, lon: lo }).declinaison - la)); }
    for (n = 1; n < V.length - 1; n++) if (V[n] <= V[n - 1] && V[n] < V[n + 1] && V[n] < 1) { var d = quand({ annee: a, n: n + 1 }), k = journee({ annee: a, mois: d.mois, jour: d.jour, lat: la, lon: lo }); r.push({ mois: d.mois, jour: d.jour, n: n + 1, heure: k.midi, hauteur: k.hauteur, ecart: V[n] }); }
    return r;
  }

  /* ============ 2. L'ombre d'un bâton, d'un auvent, d'une varangue ============ */
  /* pénombre : le soleil n'est pas un point, il mesure un demi-degré. À d mètres, le bord de l'ombre s'étale sur d / 107. */
  function penombre(d) { return 2 * Math.tan(RAYON_SOLEIL * RAD) * d; }
  /* un petit trou entre deux feuilles dessine un rond de soleil, pas un trou : diamètre à d mètres */
  function tache(trou, d) { return (trou || 0) + penombre(d); }
  function baton(h, s) { if (!s || s.elevation <= 0) return null; var t = 1 / Math.tan(s.elevation * RAD), hz = Math.hypot(s.direction[0], s.direction[2]) || 1e-9, l = h * t; return { longueur: l, est: -s.direction[0] / hz * l, sud: -s.direction[2] / hz * l, azimut: tour(s.azimut + 180), penombre: penombre(h / Math.sin(s.elevation * RAD)) / Math.sin(s.elevation * RAD), fois: t }; }
  /* la course du bout de l'ombre pendant un jour : points { heure, est, sud } */
  function trace(h, q, max) { var j = journee(q), r = [], t; max = max || h * 8; for (t = Math.ceil(j.lever * 12) / 12; t < j.coucher; t += 1 / 12) { var b = baton(h, soleil({ annee: j.date.annee, mois: j.date.mois, jour: j.date.jour, heure: t, lat: j.lat, lon: j.lon })); if (b && b.longueur < max) r.push({ heure: t, est: b.est, sud: b.sud }); } return r; }
  /* le soleil vu d'une façade. facade : direction que regarde le mur (0 nord, 90 est, 180 sud, 270 ouest).
     profil : hauteur du soleil ramenée dans le plan qui coupe le mur ; un auvent sans fin qui cache à partir de A degrés fait de l'ombre sur tout le mur quand profil >= A. */
  function facade(s, az) { var d = (s.azimut - az) * RAD, c = Math.cos(d); if (s.elevation <= 0) return { face: false, profil: 0, ecart: d / RAD }; return { face: c > 1e-6, profil: c > 1e-6 ? Math.atan(Math.tan(s.elevation * RAD) / c) / RAD : 90, ecart: ((d / RAD + 540) % 360) - 180, force: Math.max(0, c) * Math.cos(s.elevation * RAD) }; }
  function auvent(s, az, angle) { var f = facade(s, az); return !f.face || f.profil >= angle; }
  /* la varangue : un toit devant une façade. v : { largeur, profondeur, hauteur (sous le toit), facade, encastree (murs sur les côtés), retombee (lambrequin, m) }.
     Rend la part du plancher à l'ombre (0 à 1) et jusqu'où le soleil entre. */
  function varangue(v, s) {
    if (!s || s.elevation <= 0) return { ombre: 1, entre: 0, face: false }; var d = (s.azimut - v.facade) * RAD, t = 1 / Math.tan(s.elevation * RAD), dv = Math.cos(d), la = Math.sin(d), H = v.hauteur - (v.retombee || 0), L = v.largeur, P = v.profondeur, nx = 48, ny = 32, i, j, n = 0, entre = 0;
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) {
      var x = (i + 0.5) / nx * L, y = (j + 0.5) / ny * P;      /* y : distance au mur ; le rayon part du plancher vers le soleil */
      if (dv <= 0) { n++; continue; }                             /* soleil derrière la maison : elle fait toute l'ombre */
      var df = (P - y) / dv, dl = la > 1e-9 ? (L - x) / la : la < -1e-9 ? x / -la : 1e9, z = Math.min(df, dl) / t;      /* hauteur du rayon quand il sort de la varangue */
      if (dl < df && v.encastree) n++; else if (z >= (dl < df ? v.hauteur : H)) n++; else entre = Math.max(entre, P - y);
    }
    return { ombre: n / (nx * ny), entre: entre, face: dv > 0 };
  }

  /* ============ 3. L'ombre du relief sur le relief ============ */
  /* R : relief de KwFX_METEO_ILE.relief, ou { l, h, pas, z }. On balaie le relief en partant du soleil, un rayon par rang : chaque rayon porte la
     hauteur de l'ombre, qui descend selon la pente du soleil et remonte quand une crête la dépasse. Deux fois : pour le bord bas et le bord haut
     du soleil. Entre les deux, c'est la pénombre. La Terre est ronde : d'un bout à l'autre de l'île, le soleil n'est pas à la même hauteur.
     o.bord(x, y, W) : ce que vaut l'ombre au bord (écrit W[0] haute, W[1] basse), pour poser un relief fin dans un relief large. */
  function ombrage(R, o) {
    o = o || {}; var l = R.l, h = R.h, pas = R.pas, z = R.z, n = l * h, H = new Float32Array(n), B = new Float32Array(n), M = Math.max(l, h) * 2 + 8, sh = new Float32Array(M), sb = new Float32Array(M), za = new Float32Array(M), xc = o.xc == null ? (l - 1) / 2 : o.xc, yc = o.yc == null ? (h - 1) / 2 : o.yc, fait = null, bord = o.bord || null;
    /* sans rien devant : si le soleil est couché, c'est l'ombre de la Terre elle-même qui monte dans le ciel */
    function libre(e) { return e >= 0 ? -1e4 : TERRE * (1 / Math.cos(e * RAD) - 1); }
    function balayer(ux, uy, e, seul) {
      var hz = Math.hypot(ux, uy) || 1e-9; ux /= hz; uy /= hz; var majX = Math.abs(ux) >= Math.abs(uy), a = majX ? ux : uy, b = majX ? uy : ux, na = majX ? l : h, nb = majX ? h : l, sg = a > 0 ? 1 : -1, k = b / Math.abs(a), ds = pas / Math.abs(a), glis = k * (na - 1), r0 = Math.floor(Math.min(0, glis)) - 1, nr = nb + Math.ceil(Math.abs(glis)) + 4, r, c, rs = RAYON_SOLEIL, dT = ds / TERRE / RAD, sa = majX ? 1 : l, sbb = majX ? l : 1;
      var e0 = e + ((sg > 0 ? na - 1 : 0) - (majX ? xc : yc)) * a * pas / TERRE / RAD, q2 = b * pas / TERRE / RAD, cb = majX ? yc : xc, W = [0, 0], mg = Math.abs(k) + 1.5, dessus = seul ? 0 : rs;
      for (c = 0; c < na; c++) {
        /* la rangée suivante, en s'éloignant du soleil. dec : de combien les rayons ont glissé de côté */
        var pa = sg > 0 ? na - 1 - c : c, base = pa * sa, dec = k * c, f0 = Math.floor(dec), fr = dec - f0, eA = e0 - c * dT * a * a - dec * q2;
        /* la hauteur du soleil change à peine d'un rayon à l'autre : la tangente se prolonge en ligne droite */
        var em = eA + (nr / 2 + r0 - cb) * q2, th = Math.tan((em - dessus) * RAD), tb = Math.tan((em + rs) * RAD), gh = (1 + th * th) * q2 * RAD, gb = (1 + tb * tb) * q2 * RAD, dh = ds * (th - gh * nr / 2), db = ds * (tb - gb * nr / 2), ih = ds * gh, ib = ds * gb;
        var d0 = Math.max(0, Math.ceil(dec - r0)), d1 = Math.min(nr - 1, Math.floor(nb - 1 + dec - r0)), zp, p;      /* rayons au-dessus du relief */
        if (c === 0) { for (r = 0; r < nr; r++) entrer(r); }
        else {
          for (r = Math.max(0, Math.floor(d0 - mg)); r < d0; r++) entrer(r); for (r = d1 + 1; r <= Math.min(nr - 1, Math.ceil(d1 + mg)); r++) entrer(r);
          for (r = d0; r <= d1; r++) { zp = za[r]; p = sh[r]; sh[r] = (p > zp ? p : zp) - dh - ih * r; }
          if (!seul) for (r = d0; r <= d1; r++) { zp = za[r]; p = sb[r]; sb[r] = (p > zp ? p : zp) - db - ib * r; }
        }
        var f1 = r0 - dec, j0 = Math.floor(d0 + f1 + 1e-9), g1 = d0 + f1 - j0, j, i0; if (g1 < 1e-6) g1 = 0;
        for (r = d0, j = j0; r <= d1; r++, j++) { i0 = base + j * sbb; za[r] = g1 && j < nb - 1 ? z[i0] * (1 - g1) + z[i0 + sbb] * g1 : z[i0]; }
        var y, ra = f0 - r0, i = base, g = 1 - fr; for (y = 0; y < nb; y++, ra++, i += sbb) H[i] = sh[ra] * g + sh[ra + 1] * fr; if (!seul) { ra = f0 - r0; i = base; for (y = 0; y < nb; y++, ra++, i += sbb) B[i] = sb[ra] * g + sb[ra + 1] * fr; }
      }
      /* un rayon entre dans le relief : il apporte l'ombre du relief large, ou rien */
      function entrer(r) {
        var pb = borne(r + r0 - dec, 0, nb - 1); za[r] = 0;
        if (bord) { bord(majX ? pa : pb, majX ? pb : pa, W); sh[r] = W[0]; sb[r] = W[1]; } else { var el = eA + (r + r0 - cb) * q2; sh[r] = libre(el - dessus); sb[r] = libre(el + rs); }
      }
    }
    /* part du soleil vue d'un point : 0 à l'ombre, 1 en plein soleil. z0 : altitude, celle du sol si on ne dit rien */
    function part(x, y, z0) { if (!fait) return 1; x = borne(x, 0, l - 1.001); y = borne(y, 0, h - 1.001); var a = x | 0, b = y | 0, fx = x - a, fy = y - b, i = b * l + a, w = [(1 - fx) * (1 - fy), fx * (1 - fy), (1 - fx) * fy, fx * fy], q = [i, i + 1, i + l, i + l + 1], s1 = 0, s2 = 0, zz = 0, k; for (k = 0; k < 4; k++) { s1 += H[q[k]] * w[k]; s2 += B[q[k]] * w[k]; zz += z[q[k]] * w[k]; } return disque((z0 == null ? zz : z0) - s2, s1 - s2); }
    /* aire du disque au-dessus d'une ligne : la moitié du soleil sort à mi-hauteur */
    function disque(d, larg) { var t = borne(d / Math.max(larg, 1e-3), 0, 1), u = 2 * t - 1; return borne(0.5 + (u * Math.sqrt(Math.max(0, 1 - u * u)) + Math.asin(u)) / Math.PI, 0, 1); }
    var O = {
      l: l, h: h, pas: pas, haute: H, basse: B,
      calculer: function (s) { balayer(s.direction[0], s.direction[2], s.elevation, false); fait = s; return O; },
      direction: function (ux, uy, e) { balayer(ux, uy, e, true); return H; },
      part: part, disque: disque,
      /* une image du jour : heures de soleil de chaque point, ciel clair. minutes : pas du calcul */
      heures: function (q, minutes, avant) {
        var j = journee(q), p = (minutes || 10) / 60, r = new Float32Array(n), t, i, av = fait; for (t = j.lever + p / 2; t < j.coucher; t += p) { var ss = soleil({ annee: j.date.annee, mois: j.date.mois, jour: j.date.jour, heure: t, lat: j.lat, lon: j.lon }); if (avant) avant(ss); O.calculer(ss); for (i = 0; i < n; i++) { var d = z[i] - B[i]; if (d > 0) { var w = H[i] - B[i]; r[i] += d >= w ? p : p * d / w; } } } if (av) O.calculer(av); return r;
      },
      /* part du ciel vue de chaque point : au fond d'un cirque, l'ombre reçoit moins de ciel */
      ciel: function (na, avant) { na = na || 12; var r = new Float32Array(n), E = [2, 7, 13, 20, 29, 40, 55], P = [], i, k, a; for (k = 0; k < E.length; k++) { var b0 = k ? (E[k - 1] + E[k]) / 2 : 0, b1 = k < E.length - 1 ? (E[k] + E[k + 1]) / 2 : 75; P.push((Math.pow(Math.sin(b1 * RAD), 2) - Math.pow(Math.sin(b0 * RAD), 2)) / na); } var reste = 1 - Math.pow(Math.sin(75 * RAD), 2); r.fill(reste);
        for (a = 0; a < na; a++) for (k = 0; k < E.length; k++) { var cu = Math.sin(a / na * 6.2832), cv = -Math.cos(a / na * 6.2832); if (avant) avant(cu, cv, E[k]); balayer(cu, cv, E[k], true); for (i = 0; i < n; i++) { var d = z[i] + 1.5 - H[i]; if (d > 0) r[i] += P[k]; } } if (fait) O.calculer(fait); return r; }
    };
    return O;
  }
  /* ---- le relief fin (un point tous les 35,7 m) : lu dans l'image de la carte 3D du Studio, altitude = (rouge x 256 + vert) / 65535 x 3471 - 400 ---- */
  function reliefFin(p, l, h, pas) { var n = l * h, z = new Float32Array(n), i; for (i = 0; i < n; i++) { var v = (p[i * 4] * 256 + p[i * 4 + 1]) / 65535 * 3471 - 400; z[i] = v > 0.5 ? v : 0; } return { l: l, h: h, pas: pas || 35.656, z: z }; }
  /* le relief large : moyenne par carrés de k points du relief fin (4 : un point tous les 143 m, la grille de KwFX_METEO_ILE) */
  function reduire(F, k) { k = k || 4; var l = F.l / k | 0, h = F.h / k | 0, z = new Float32Array(l * h), x, y, i, j; for (y = 0; y < h; y++) for (x = 0; x < l; x++) { var s = 0; for (j = 0; j < k; j++) for (i = 0; i < k; i++) s += F.z[(y * k + j) * F.l + x * k + i]; s /= k * k; z[y * l + x] = s < 0.5 ? 0 : s; } return { l: l, h: h, pas: F.pas * k, z: z }; }
  /* un carré de n points autour d'un point du relief large, recousu au relief large sur son bord. Rend un relief avec sa place : x0, y0 (coin, en points du relief large) et f (combien de points fins dans un large) */
  function decouper(F, R, xc, yc, n) {
    var f = F.l / R.l, x0 = Math.round(borne((xc + 0.5) * f - 0.5 - n / 2, 0, F.l - n)), y0 = Math.round(borne((yc + 0.5) * f - 0.5 - n / 2, 0, F.h - n)), z = new Float32Array(n * n), x, y, i = 0;
    var X0 = (x0 + 0.5) / f - 0.5, Y0 = (y0 + 0.5) / f - 0.5;
    for (y = 0; y < n; y++) for (x = 0; x < n; x++, i++) { var b = Math.min(x, y, n - 1 - x, n - 1 - y) / n, k = lisse(0.005, 0.06, b), v = F.z[(y0 + y) * F.l + x0 + x]; z[i] = k >= 1 ? v : mix(bili(R.z, R.l, R.h, X0 + x / f, Y0 + y / f), v, k); }
    return { l: n, h: n, pas: F.pas, z: z, x0: X0, y0: Y0, f: f, xc: ((R.l - 1) / 2 - X0) * f, yc: ((R.h - 1) / 2 - Y0) * f };
  }
  function bili(z, l, h, x, y) { x = borne(x, 0, l - 1.001); y = borne(y, 0, h - 1.001); var x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, i = y0 * l + x0; return (z[i] * (1 - fx) + z[i + 1] * fx) * (1 - fy) + (z[i + l] * (1 - fx) + z[i + l + 1] * fx) * fy; }

  /* ============ 4. Le rendu three.js : l'île, ou un cirque de près ============ */
  function param(nom) { try { var m = new RegExp('[?&]' + nom + '=([^&]*)').exec((global.location && global.location.search) || ''); return m ? decodeURIComponent(m[1]) : null; } catch (e) { return null; } }
  function voulu() { return param('ombresile') !== '0'; }

  var G_COMMUN = [
    'uniform highp sampler2D tOI, tOC, tOL; uniform vec2 uEmprise; uniform vec4 uCadre; uniform vec3 uSoleilDir, uSoleilCol, uCielHaut, uCielBas; uniform float uM, uGain, uAvecC, uDoux, uTerre, uDip; uniform sampler2D tVoute;',
    /* la hauteur de l'ombre au-dessus d'un point, pour le bord bas (x) et le bord haut (y) du soleil : relief fin s'il y en a un, sinon l'île, sinon le large */
    'vec2 kwOmbre(vec2 xz){ vec2 a = xz/uEmprise + .5, b = xz/(uEmprise*2.) + .5; float dI = max(abs(a.x - .5), abs(a.y - .5))*2.; vec2 s = texture2D(tOL, clamp(b, 0., 1.)).rg; if (dI < 1.) s = mix(texture2D(tOI, a).rg, s, smoothstep(.96, 1., dI));',
    '  if (uAvecC > .5){ vec2 c = (xz - uCadre.xy)/uCadre.zw; float dC = max(abs(c.x - .5), abs(c.y - .5))*2.; if (dC < 1.) s = mix(texture2D(tOC, c).rg, s, smoothstep(.95, 1., dC)); } return s + 1200.; }',
    /* part du soleil qu'on voit d'un point à cette altitude (m) : l'aire du disque au-dessus de la crête */
    'float kwSoleil(vec2 xz, float alt, float doux){ vec2 s = kwOmbre(xz); float t = clamp((alt - s.y)/max(s.x - s.y, doux), 0., 1.); return t*t*(3. - 2.*t)*uTerre; }',
    /* la couleur du ciel dans une direction, lue dans la carte du ciel. L'horizon de la mer est plus bas que l'horizontale quand on est haut (uDip). */
    'vec3 kwCiel(vec3 r){ float e = asin(clamp(r.y, -1., 1.)) + uDip, a = atan(r.x, -r.z)/6.2831853; float v = .5 + .5*sign(e)*sqrt(min(abs(e)/1.6, 1.)); return texture2D(tVoute, vec2(a, v)).rgb; }'
  ].join('\n');

  /* le ciel, calculé une fois pour chaque place du soleil : l'air diffuse le bleu (Rayleigh), l'humidité et les embruns diffusent le blanc (Mie),
     l'ozone garde le bleu du crépuscule. Au ras de l'horizon la lumière traverse trente fois plus d'air : il ne reste que l'orange. */
  var FS_VOUTE = [
    'precision highp float; varying vec2 vUv; uniform vec3 uSoleilDir; uniform float uAlt;', 'const float RT = 6371000., RA = 6461000.; const vec3 BR = vec3(5.8, 13.5, 33.1)*1e-6, BO = vec3(.65, 1.88, .085)*1e-6; const float BM = 5.5e-6;',
    'float sortie(vec3 o, vec3 d, float r){ float b = dot(o, d), c = dot(o, o) - r*r, q = b*b - c; return q < 0. ? -1. : -b + sqrt(q); }',
    'vec3 dens(float h){ return vec3(exp(-h/8000.), exp(-h/1300.), max(0., 1. - abs(h - 25000.)/15000.)); }',
    'vec3 passe(vec3 o){ float q = dot(o, uSoleilDir), m2 = dot(o, o) - q*q; float terre = q < 0. ? smoothstep(RT - 9000., RT + 1500., sqrt(m2)) : 1.; if (terre <= 0.) return vec3(0.); float t = sortie(o, uSoleilDir, RA); vec3 s = vec3(0.); for (int i = 0; i < 10; i++){ float x = (float(i) + .5)/10., u = x*x*t; s += dens(max(length(o + uSoleilDir*u) - RT, 0.))*2.*x*t/10.; } return exp(-(BR*s.x + BM*1.1*s.y + BO*s.z))*terre; }',
    'void main(){ float a = (vUv.x)*6.2831853, k = (vUv.y - .5)*2., e = sign(k)*k*k*1.6; vec3 rd = vec3(sin(a)*cos(e), sin(e), -cos(a)*cos(e)); vec3 o = vec3(0., RT + uAlt, 0.); float dip = acos(RT/(RT + uAlt)); { float e2 = max(e, 0.) - dip + .0006; rd = vec3(sin(a)*cos(e2), sin(e2), -cos(a)*cos(e2)); }',
    '  float t = sortie(o, rd, RA), mu = dot(rd, uSoleilDir), pr = .0596831*(1. + mu*mu), g = .78, pm = .1193662*((1. - g*g)*(1. + mu*mu))/((2. + g*g)*pow(1. + g*g - 2.*g*mu, 1.5)); vec3 od = vec3(0.), L = vec3(0.); float n = 32.;',
    '  for (int i = 0; i < 32; i++){ float x = (float(i) + .5)/n, u = x*x*t, dt = 2.*x*t/n; vec3 p = o + rd*u; float h = max(length(p) - RT, 0.); vec3 d = dens(h)*dt; od += d*.5; vec3 T = exp(-(BR*od.x + BM*1.1*od.y + BO*od.z)), S = passe(p); od += d*.5; vec3 pz = vec3(0., RT + h, 0.); L += T*(S*(BR*d.x*pr + BM*d.y*pm) + (BR*d.x + BM*d.y)*S*.045 + (BR*d.x + BM*.6*d.y)*vec3(.62, .82, 1.)*.0042*smoothstep(-.16, .12, uSoleilDir.y)); }',
    /* sous l'horizon : la couleur de l'horizon, qui sert de lointain */
    '  gl_FragColor = vec4(L*1.28*3.1415927 + vec3(.0016, .0026, .0064), 1.); }'
  ].join('\n');
  var FS_DOME = ['uniform mat4 uInvPV; uniform vec3 uOeil, uSoleilVu; varying vec2 vUv;', 'GCOMMUN', 'void main(){ vec4 h = uInvPV*vec4(vUv*2. - 1., 1., 1.); vec3 rd = normalize(h.xyz/h.w - uOeil); vec3 c = kwCiel(rd); float a = acos(clamp(dot(rd, uSoleilDir), -1., 1.))*57.29578; float d = smoothstep(.31, .235, a); c += uSoleilVu*(d*26.*(.45 + .55*sqrt(max(0., 1. - a*a/.0711))) + .10*exp(-a*a/2.) + .035*exp(-a/3.5)); gl_FragColor = vec4(c*uGain, 1.);', '#include <tonemapping_fragment>', '#include <colorspace_fragment>', '}'].join('\n').replace('GCOMMUN', G_COMMUN);

  var VS_SOL = 'uniform vec4 uCadre; uniform vec2 uEmprise; uniform float uAvecC, uFin, uBord; varying vec3 vP; varying vec2 vUv;\n#include <fog_pars_vertex>\nvoid main(){ vUv = uv; vec4 w = modelMatrix*vec4(position, 1.); if (uFin < .5 && uAvecC > .5){ vec2 c = (w.xz - uCadre.xy)/uCadre.zw; if (min(min(c.x, c.y), min(1. - c.x, 1. - c.y)) > uBord) w.y -= 2.4; } vP = w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;\n#include <fog_vertex>\n}';
  var FS_SOL = [
    'uniform sampler2D tSol, tFin, tNorm, tCiel, tLum, tHeur, tAir, tAirD; uniform vec2 uEcran, uPetit; uniform float uVif, uFin, uMode, uAvecAir, uTemps, uVoile, uNuit, uTeinte; varying vec3 vP; varying vec2 vUv;', G_COMMUN, '#include <fog_pars_fragment>',
    'float h2(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }',
    'float h3(vec3 p){ p = fract(p*vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y)*p.z); } float vn3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }',
    /* les heures de soleil d'une journée, de l'ombre (0 h) au grand soleil (13 h) */
    'vec3 rampe(float h){ vec3 a = vec3(.07, .06, .20), b = vec3(.22, .16, .48), c = vec3(.16, .40, .60), d = vec3(.34, .66, .50), e = vec3(.96, .76, .30), f = vec3(1., .95, .72); float x = clamp(h/2.6, 0., 5.); return x < 1. ? mix(a, b, x) : x < 2. ? mix(b, c, x - 1.) : x < 3. ? mix(c, d, x - 2.) : x < 4. ? mix(d, e, x - 3.) : mix(e, f, x - 4.); }',
    'void main(){ vec2 uv = clamp(vP.xz/uEmprise + .5, 0., 1.); vec4 fin = texture2D(tFin, uv); vec3 al = texture2D(tSol, uv).rgb; vec3 vue = normalize(cameraPosition - vP); float dist = length(cameraPosition - vP), alt = vP.y*uM; vec2 q = vP.xz*uM;',
    '  vec3 N; float ciel = 1., terre = smoothstep(.10, .2, fin.b); if (uFin > .5){ vec4 n4 = texture2D(tNorm, vUv); vec2 nn = (n4.rg - .5)*2.; N = vec3(nn.x, sqrt(max(.0, 1. - dot(nn, nn))), nn.y); } else { vec2 nn = (fin.rg - .5)*2.; N = vec3(nn.x, sqrt(max(.02, 1. - dot(nn, nn))), nn.y); } ciel = texture2D(tCiel, vUv).r;',
    '  float pres = 1. - smoothstep(20., 130., dist), pente = 1. - N.y;',
    /* le détail que le relief ne donne pas : bosses de la végétation, coulées empilées dans les remparts */
    '  vec3 Pm = vP*uM; float n1 = vn3(Pm/64.), n2 = vn3(Pm/23.), n3 = vn3(Pm/9.5), fines = pres > .01 ? vn3(Pm/4.1) : .5; if (pres > .01){ float hb = (n1*15. + n2*7. + n3*3.6)*pres*terre; vec3 dx = dFdx(Pm), dy = dFdy(Pm), r1 = cross(dy, N), r2 = cross(N, dx); float de = dot(dx, r1); N = normalize(abs(de)*N - sign(de)*(dFdx(hb)*r1 + dFdy(hb)*r2)*.8); }',
    '  float grain = n1*.42 + n2*.3 + n3*.28, roc = smoothstep(.30, .56, pente + (vn(q/70.) - .5)*.30)*terre; al = mix(al, vec3(dot(al, vec3(.3, .5, .2))), .10); al = mix(al, mix(vec3(.10, .125, .052), al*1.25, .62), terre); al *= mix(1., (.55 + .90*grain)*(.80 + .40*fines), pres*.85);',
    '  if (roc > .01){ float la = vn(vec2(alt/26. + n1*3.4, dot(q, vec2(.0021, .0017)))), ve = smoothstep(.40, .66, n1*.5 + n2*.3 + n3*.2); vec3 r = mix(vec3(.082, .074, .068), vec3(.185, .162, .140), la*.6 + grain*.4); r = mix(r, vec3(.060, .086, .036), ve*.75); al = mix(al, r, roc*mix(.35, .85, pres)); }',
    /* la lumière : le soleil là où il passe, le ciel partout où on le voit, et ce que les pentes éclairées renvoient dans l'ombre */
    '  float nl = max(dot(N, uSoleilDir), 0.), pa = kwSoleil(vP.xz, alt + 1., uDoux); vec3 so = uSoleilCol*pa; vec3 lum = texture2D(tLum, uFin > .5 ? vUv : uv).rgb*uGainL(); vec3 voute = mix(uCielBas, uCielHaut, .35 + .5*N.y); vec3 ambi = voute*ciel*(.45 + .55*N.y);',
    '  vec3 c = al*(so*nl + ambi + lum*(1.25 - ciel)*(.7 + .3*(1. - N.y)));',
    '  float vil = max(fin.b - .3, 0.)*1.45; vil *= .35 + 1.5*smoothstep(.45, .8, vn(q/62.)); c += vec3(1., .60, .25)*vil*vil*uNuit*.42;',
    /* la mer */
    '  vec3 Nm = normalize(vec3((vn(q/47. + uTemps*.7) - .5)*.10*pres + (vn(q/410. + uTemps*.11) - .5)*.05, 1., (vn(q/47. + 9. - uTemps*.6) - .5)*.10*pres + (vn(q/410. + 5.) - .5)*.05)); float fr = .02 + .98*pow(1. - max(dot(Nm, vue), 0.), 5.); fr *= .62; vec3 rf = reflect(-vue, Nm); rf.y = abs(rf.y); float ndh = max(normalize(vue + uSoleilDir).y, 0.), m2 = .016 + .02*pres, ec = exp((ndh*ndh - 1.)/(m2*max(ndh*ndh, .02)))/(12.6*m2*pow(max(ndh, .1), 4.));',
    '  vec3 mer = al*(so*max(uSoleilDir.y, 0.)*.9 + voute*.7) + kwCiel(rf)*fr + so*min(ec, 30.)*(.02 + fr)*.5; c = mix(mer, c, terre);',
    '  if (uMode > .5){ float h = texture2D(tHeur, uFin > .5 ? vUv : uv).r*14.; vec3 r = rampe(h); float iso = 1. - smoothstep(0., 1.3, abs(fract(h + .5) - .5)/max(fwidth(h), 1e-4)); float mo = .62 + .38*clamp(dot(N, normalize(vec3(-.5, .75, -.45))), 0., 1.); vec3 pe = mix(r, vec3(1.), iso*.4)*r*mo*(.6 + .4*ciel)*uVif/uGain; c = mix(c, pe, terre*.94*uMode); c = mix(c, c*.45, (1. - terre)*uMode); }',
    '  if (uTeinte > .01) c = mix(c, c*mix(vec3(.55, .72, 1.6), vec3(1.25, 1.1, .8), pa), uTeinte*terre);',
    '  gl_FragColor = vec4(c*uGain, 1.);', '  #include <fog_fragment>', '  if (uMode < .5){ vec3 vh = -vue; vh.y = -uDip + .002; vh = normalize(vh); float hd = max(abs(cameraPosition.y - vP.y)*uM/4500., .001), lo = 1. - exp(-max(dist*uM*(1. - exp(-hd))/hd - 20000., 0.)*uVoile*4.5e-6); gl_FragColor.rgb = mix(gl_FragColor.rgb, kwCiel(vh)*uGain, lo); }',
    '  if (uAvecAir > .5 && uMode < .5){ vec2 s = gl_FragCoord.xy/uEcran*uPetit, i = floor(s) + .5; vec4 a = vec4(0.); float p = 0.; for (int k = 0; k < 9; k++){ vec2 o = vec2(float(k%3) - 1., float(k/3) - 1.), u = i + o, e = u - s; float w = exp(-dot(e, e)*1.05); float dd = texture2D(tAirD, u/uPetit).g; w *= 1./(.004 + abs(dd - dist)/dist) + .001; a += texture2D(tAir, u/uPetit)*w; p += w; } a /= p; gl_FragColor.rgb = gl_FragColor.rgb*a.a + a.rgb; }',
    '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>', '}'
  ].join('\n').replace('uGainL()', '1.');

  var VS_PLEIN = 'out vec2 vUv; void main(){ vUv = position.xy*.5 + .5; gl_Position = vec4(position.xy, 1., 1.); }';
  /* l'air : une brume légère, plus dense en bas. Là où le relief fait de l'ombre, elle ne brille pas : l'ombre se voit dans l'air. */
  var FS_AIR = [
    'precision highp float; precision highp int; layout(location = 0) out vec4 oC; layout(location = 1) out vec4 oD; in vec2 vUv;',
    'uniform sampler2D tProf, tAvC, tAvD; uniform mat4 uInvPV, uAvPV; uniform vec3 uOeil; uniform float uGrain, uMemoire, uBrume, uPlafond, uPortee;', G_COMMUN.replace(/texture2D/g, 'texture'),
    'float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056, .00583715)))); } float hg(float c, float g){ float g2 = g*g; return (1. - g2)/pow(1. + g2 - 2.*g*c, 1.5); }',
    'void main(){ vec4 h = uInvPV*vec4(vUv*2. - 1., 1., 1.); vec3 rd = normalize(h.xyz/h.w - uOeil), ro = uOeil; float fond = texture(tProf, vUv).r; if (fond < .001) fond = 1e5; float haut = uPlafond*3.2/uM, t0 = ro.y > haut && rd.y < -1e-5 ? (ro.y - haut)/-rd.y : 0., t1 = min(fond, t0 + uPortee); if (rd.y < -1e-4) t1 = min(t1, -ro.y/rd.y); if (rd.y > 1e-4) t1 = min(t1, max(.01, (haut - ro.y)/rd.y)); t1 = max(t1, t0 + .001);',
    '  float cs = dot(rd, uSoleilDir), ph = hg(cs, .72)*.62 + .22*(1. + cs*cs) + .16; vec3 col = vec3(0.); float T = 1., x = ign(gl_FragCoord.xy + uGrain)/float(__N__), dm = 0., pm = 0.; vec3 am = mix(uCielBas, uCielHaut, .35)*.55;',
    '  for (int i = 0; i < __N__; i++){ float xx = x + float(i)/float(__N__), t = t0 + (t1 - t0)*xx*mix(1., xx, .55), dt = (t1 - t0)*(mix(1., 2.*xx, .55))/float(__N__)*uM; vec3 p = ro + rd*t; float alt = max(p.y*uM, 0.), d = uBrume*(exp(-alt/uPlafond) + .10*exp(-alt/5200.)); float s = kwSoleil(p.xz, alt, 25.); vec3 S = uSoleilCol*ph*s*.30 + am; float a = exp(-d*dt); col += T*(1. - a)*S; dm += T*(1. - a)*t; pm += T*(1. - a); T *= a; }',
    '  vec4 c = vec4(col*uGain, T); float mo = pm > .001 ? dm/pm : min(fond, 900.);',
    '  if (uMemoire > .001){ vec4 a = uAvPV*vec4(ro + rd*mo, 1.); vec2 u = a.xy/a.w*.5 + .5; if (a.w > 0. && all(greaterThan(u, vec2(0.))) && all(lessThan(u, vec2(1.)))){ vec4 d0 = texture(tAvD, u); float k = uMemoire*(1. - smoothstep(.02, .08, abs(d0.g - min(fond, 9e4))/max(min(fond, 9e4), 1.))); c = mix(c, texture(tAvC, u), k); } }',
    '  oC = c; oD = vec4(mo, min(fond, 9e4), 0., 1.); }'
  ].join('\n');
  var FS_FOND = 'uniform sampler2D tAir, tAirD; uniform vec2 uPetit; varying vec2 vUv;\nvoid main(){ vec2 s = vUv*uPetit, i = floor(s) + .5; vec4 a = vec4(0.); float p = 0.; for (int k = 0; k < 9; k++){ vec2 o = vec2(float(k%3) - 1., float(k/3) - 1.), u = i + o, e = u - s; float w = exp(-dot(e, e)*1.05)*(texture2D(tAirD, u/uPetit).g > 5e4 ? 1. : .002); a += texture2D(tAir, u/uPetit)*w; p += w; } a /= p; gl_FragColor = vec4(a.rgb, 1. - a.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
  var VS_FOND = 'varying vec2 vUv; void main(){ vUv = position.xy*.5 + .5; gl_Position = vec4(position.xy, .999999, 1.); }';

  /* o : { THREE, renderer, scene, camera, relief (l'île), sol: texture, fin: texture, echelle: 0.004, qualite: 0 à 2 } */
  function creer(o) {
    o = o || {}; var T3 = o.THREE, R = o.relief, rd = o.renderer; if (!voulu() || !T3 || !R || !o.scene || !rd || rd.isWebGPURenderer) return null;
    var l = R.l, h = R.h, pas = R.pas, ech = o.echelle || 0.004, qual = o.qualite == null ? 1 : borne(o.qualite | 0, 0, 2), libere = [], grp = new T3.Group(), EX = l * pas * ech, EZ = h * pas * ech, i, x, y, k; o.scene.add(grp);
    /* hauteurs d'ombre en demi-précision, autour de 1 200 m : une table évite de convertir point par point */
    var TB = new Uint16Array(48001); for (i = 0; i < TB.length; i++) TB[i] = T3.DataUtils.toHalfFloat(i / 2 - 12000);
    function verser(O, b) { var a = O.haute, c = O.basse, n = a.length, j; for (j = 0; j < n; j++) { var p = a[j] - 1200, q = c[j] - 1200; b[2 * j] = TB[p < -11999 ? 0 : p > 11999 ? 48000 : (p + 12000) * 2 + 0.5 | 0]; b[2 * j + 1] = TB[q < -11999 ? 0 : q > 11999 ? 48000 : (q + 12000) * 2 + 0.5 | 0]; } }
    function tex(buf, L, H, f, ty, garde) { var t = new T3.DataTexture(buf, L, H, f || T3.RGBAFormat, ty || T3.UnsignedByteType); t.magFilter = t.minFilter = T3.LinearFilter; t.wrapS = t.wrapT = T3.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; if (!garde) libere.push(t); return t; }
    function unie(r, g, b, srgb) { var t = tex(new Uint8Array([r, g, b, 255]), 1, 1); if (srgb) t.colorSpace = T3.SRGBColorSpace; return t; }
    /* le large : la même île, deux fois plus de mer autour, quatre fois plus gros. On garde les sommets, sinon l'ombre du piton raccourcit. */
    var K = 4, ll = l / K * 2, lh = h / K * 2, zl = new Float32Array(ll * lh); for (y = 0; y < h; y++) for (x = 0; x < l; x++) { k = ((y / K | 0) + lh / 4) * ll + (x / K | 0) + ll / 4; if (R.z[y * l + x] > zl[k]) zl[k] = R.z[y * l + x]; }
    var OI = ombrage(R), OL = ombrage({ l: ll, h: lh, pas: pas * K, z: zl }), OC = null, C = null, bI = new Uint16Array(l * h * 2), bL = new Uint16Array(ll * lh * 2), bC = null, tI = tex(bI, l, h, T3.RGFormat, T3.HalfFloatType), tL = tex(bL, ll, lh, T3.RGFormat, T3.HalfFloatType), tC = null;
    /* la part du ciel vue de chaque point : le fond des cirques en voit moins */
    function versCiel(A) { var b = new Uint8Array(A.length), j; for (j = 0; j < b.length; j++) b[j] = A[j] * 255; return b; }
    var tCi = tex(versCiel(OI.ciel(qual ? 12 : 8)), l, h, T3.RedFormat), noir = unie(0, 0, 0);
    var LB = 68, HB = 64, bB = new Uint16Array(LB * HB * 4), tB = tex(bB, LB, HB, T3.RGBAFormat, T3.HalfFloatType), fB = new Float32Array(LB * HB), gB = new Float32Array(LB * HB), bBC = null, tBC = null;
    var bH = new Uint8Array(l * h), tH = tex(bH, l, h, T3.RedFormat), bHC = null, tHC = null;
    var U = { tOI: { value: tI }, tOC: { value: tI }, tOL: { value: tL }, uEmprise: { value: new T3.Vector2(EX, EZ) }, uCadre: { value: new T3.Vector4(0, 0, 1, 1) }, uSoleilDir: { value: new T3.Vector3(0.4, 0.8, 0.3).normalize() }, uSoleilCol: { value: new T3.Color(1, 1, 1) }, uCielHaut: { value: new T3.Color(0.13, 0.32, 0.72) }, uCielBas: { value: new T3.Color(0.6, 0.75, 0.92) }, uM: { value: 1 / ech }, uGain: { value: 1 }, uAvecC: { value: 0 }, uDoux: { value: 14 }, uTerre: { value: 1 }, uDip: { value: 0 }, tVoute: { value: null } };
    function avec(q) { return Object.assign(q, U); }
    var cibles = null, petit = new T3.Vector2(2, 2), ecran = new T3.Vector2(2, 2), vise = new T3.Vector2(2, 2), echN = [0.3, 0.38, 0.5][qual], tN = { value: null }, tD = { value: null }, uAA = { value: 0 }, uMode = { value: 0 }, uTemps = { value: 0 }, uVoile = { value: 1 }, uNuit = { value: 0 }, uTeinte = { value: 0 };
    /* la taille de l'image où l'on dessine vraiment : une chaîne de rendu peut travailler dans une image plus petite que l'écran */
    function viser() { var t = rd.getRenderTarget(); if (t) vise.set(t.width, t.height); else rd.getDrawingBufferSize(vise); }
    /* le maillage : un rang de plus tout autour prolonge la mer jusqu'à l'horizon */
    function maillage(z, L, H, p, saut, cx0, cz0, loin) {
      var gl = Math.floor((L - 1) / saut), gh = Math.floor((H - 1) / saut), b = loin ? 1 : 0, geo = new T3.PlaneGeometry(1, 1, gl + 2 * b, gh + 2 * b), pos = geo.attributes.position, uv = geo.attributes.uv, n = 0, X, Y;
      for (Y = 0; Y <= gh + 2 * b; Y++) for (X = 0; X <= gl + 2 * b; X++, n++) { var cx = Math.min(gl, Math.max(0, X - b)) * saut, cy = Math.min(gh, Math.max(0, Y - b)) * saut; pos.setXYZ(n, cx0 + cx * p * ech + (loin && X === 0 ? -loin : loin && X === gl + 2 ? loin : 0), z[cy * L + cx] * ech, cz0 + cy * p * ech + (loin && Y === 0 ? -loin : loin && Y === gh + 2 ? loin : 0)); uv.setXY(n, (cx + 0.5) / L, (cy + 0.5) / H); }
      pos.needsUpdate = uv.needsUpdate = true; geo.deleteAttribute('normal'); return geo;
    }
    function materiau(fin) {
      var u = avec(T3.UniformsUtils.merge([T3.UniformsLib.fog, { uFin: { value: fin ? 1 : 0 }, uBord: { value: 0.045 }, uVif: { value: 3.4 } }])); u.tSol = { value: o.sol || unie(90, 104, 70, true) }; u.tFin = { value: o.fin || unie(128, 128, 90) }; u.tNorm = { value: noir }; u.tCiel = { value: tCi }; u.tLum = { value: tB }; u.tHeur = { value: tH }; u.tAir = tN; u.tAirD = tD; u.uEcran = { value: vise }; u.uPetit = { value: petit }; u.uAvecAir = uAA; u.uMode = uMode; u.uTemps = uTemps; u.uVoile = uVoile; u.uNuit = uNuit; u.uTeinte = uTeinte;
      var m = new T3.ShaderMaterial({ uniforms: u, vertexShader: VS_SOL, fragmentShader: FS_SOL, fog: true }); libere.push(m); return m;
    }
    var matI = materiau(false), geoI = null, meI = new T3.Mesh(new T3.BufferGeometry(), matI), matC = null, meC = null, x00 = -(l - 1) / 2 * pas * ech, z00 = -(h - 1) / 2 * pas * ech; meI.frustumCulled = false; meI.name = 'kw-ile'; meI.onBeforeRender = viser; grp.add(meI);
    function ile(saut) { if (geoI) geoI.dispose(); geoI = maillage(R.z, l, h, pas, saut, x00, z00, 8000); meI.geometry = geoI; if (mesP) mesP.geometry = geoI; }
    var mP = new T3.ShaderMaterial({ uniforms: { uCadre: U.uCadre, uEmprise: U.uEmprise, uAvecC: U.uAvecC, uFin: { value: 0 }, uBord: { value: 0.045 } }, vertexShader: VS_SOL.replace('#include <fog_pars_vertex>', '').replace('#include <fog_vertex>', ''), fragmentShader: 'varying vec3 vP; void main(){ gl_FragColor = vec4(distance(cameraPosition, vP), 0., 0., 1.); }' }), mPC = mP.clone(), scP = new T3.Scene(), mesP = new T3.Mesh(new T3.BufferGeometry(), mP), mesPC = new T3.Mesh(new T3.BufferGeometry(), mPC); mPC.uniforms.uFin.value = 1; mesP.frustumCulled = mesPC.frustumCulled = false; mesPC.visible = false; scP.add(mesP, mesPC); libere.push(mP, mPC);
    var sautI = [2, 1, 1][qual]; ile(sautI);
    /* l'air, calculé en petit */
    var pl = new T3.BufferGeometry(); pl.setAttribute('position', new T3.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); libere.push(pl);
    var uN = avec({ tProf: { value: null }, tAvC: { value: null }, tAvD: { value: null }, uInvPV: { value: new T3.Matrix4() }, uAvPV: { value: new T3.Matrix4() }, uOeil: { value: new T3.Vector3() }, uGrain: { value: 0 }, uMemoire: { value: 0 }, uBrume: { value: 0.000034 }, uPlafond: { value: 1300 }, uPortee: { value: 620 } });
    var mN = new T3.ShaderMaterial({ glslVersion: T3.GLSL3, uniforms: uN, vertexShader: VS_PLEIN, fragmentShader: FS_AIR.replace(/__N__/g, [18, 28, 44][qual]), depthTest: false, depthWrite: false }), scN = new T3.Scene(), qN = new T3.Mesh(pl, mN), camN = new T3.Camera(); qN.frustumCulled = false; scN.add(qN); libere.push(mN);
    var mF = new T3.ShaderMaterial({ uniforms: { tAir: tN, tAirD: tD, uPetit: { value: petit } }, vertexShader: VS_FOND, fragmentShader: FS_FOND, transparent: true, premultipliedAlpha: true, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor, blendEquation: T3.AddEquation, depthWrite: false, depthTest: true }), qF = new T3.Mesh(pl, mF); qF.frustumCulled = false; qF.renderOrder = 3; qF.visible = false; grp.add(qF); libere.push(mF);
    /* la carte du ciel et le fond de ciel */
    var cV = new T3.WebGLRenderTarget(192, 96, { type: T3.HalfFloatType, format: T3.RGBAFormat, minFilter: T3.LinearFilter, magFilter: T3.LinearFilter, wrapS: T3.RepeatWrapping, wrapT: T3.ClampToEdgeWrapping, depthBuffer: false, generateMipmaps: false }), mV = new T3.ShaderMaterial({ uniforms: { uSoleilDir: U.uSoleilDir, uAlt: { value: 10 } }, vertexShader: VS_FOND, fragmentShader: FS_VOUTE, depthTest: false, depthWrite: false }), scV = new T3.Scene(), qV = new T3.Mesh(pl, mV), vFait = new T3.Vector4(0, 9, 0, -1); qV.frustumCulled = false; scV.add(qV); U.tVoute.value = cV.texture; libere.push(cV, mV);
    var mD = new T3.ShaderMaterial({ uniforms: avec({ uInvPV: uN.uInvPV, uOeil: uN.uOeil, uSoleilVu: { value: new T3.Color(1, 1, 1) } }), vertexShader: VS_FOND, fragmentShader: FS_DOME, depthWrite: false, depthTest: true }), qD = new T3.Mesh(pl, mD); qD.frustumCulled = false; qD.renderOrder = 1; grp.add(qD); libere.push(mD);
    function cible(L, H, nb) { return new T3.WebGLRenderTarget(L, H, { count: nb, type: T3.HalfFloatType, format: T3.RGBAFormat, minFilter: T3.NearestFilter, magFilter: T3.NearestFilter, depthBuffer: nb === 1, generateMipmaps: false }); }
    function taille(L, H) { L = Math.max(16, Math.round(L)); H = Math.max(16, Math.round(H)); if (cibles && ecran.x === L && ecran.y === H && cibles.e === echN) return; ecran.set(L, H); if (cibles) [cibles.p, cibles.a, cibles.b].forEach(function (t) { t.dispose(); }); var a = Math.max(8, Math.round(L * echN)), b = Math.max(8, Math.round(H * echN)); petit.set(a, b); cibles = { p: cible(a, b, 1), a: cible(a, b, 2), b: cible(a, b, 2), e: echN, neuf: true }; [cibles.a.textures[0], cibles.b.textures[0]].forEach(function (t) { t.minFilter = t.magFilter = T3.LinearFilter; }); }

    /* --- le soleil : la lumière, puis les ombres, refaites seulement quand il a bougé --- */
    var sol = null, fait = new T3.Vector3(0, 2, 0), temps = 0, tOmbre = 9, sale = true, heuresN = 0;
    function poserSoleil(s) {
      sol = s; U.uSoleilDir.value.set(s.direction[0], s.direction[1], s.direction[2]); var L = s.lumiere, f = L.directe / 100 * lisse(-1.2, 1.2, s.elevation), j = lisse(-6, 6, s.elevation), ras = 1 - lisse(1, 24, s.elevation), cg = L.ciel / 100 / Math.PI * 3.6;
      U.uSoleilCol.value.setRGB(f * L.couleur[0], f * L.couleur[1], f * L.couleur[2]); { var fv = Math.max(f, 0.02) * lisse(-1.4, -0.2, s.elevation); mD.uniforms.uSoleilVu.value.setRGB(fv * L.couleur[0], fv * L.couleur[1], fv * L.couleur[2]); } U.uTerre.value = s.elevation > -1.2 ? 1 : 0;
      /* le ciel éclaire l'ombre en bleu ; au ras de l'horizon, le bas du ciel tourne à l'orange */
      U.uCielHaut.value.setRGB(cg * mix(0.62, 0.70, ras) + 0.0016, cg * mix(1.0, 0.86, ras) + 0.0024, cg * mix(1.72, 1.34, ras) + 0.0062); U.uCielBas.value.setRGB(cg * mix(1.0, 1.55, ras * j) + 0.002, cg * mix(1.12, 1.02, ras * j) + 0.003, cg * mix(1.26, 0.70, ras * j) + 0.006); uNuit.value = 1 - j;
      if (fait.distanceTo(U.uSoleilDir.value) > 4e-4) sale = true;
    }
    function ombres(force) {
      if (!sol || !(sale || force)) return false; sale = false; fait.copy(U.uSoleilDir.value); OL.calculer(sol); verser(OL, bL); tL.needsUpdate = true; OI.calculer(sol); verser(OI, bI); tI.needsUpdate = true;
      if (OC) { OC.calculer(sol); verser(OC, bC); tC.needsUpdate = true; } rebond(); return true;
    }
    /* ce que les pentes éclairées renvoient : une image toute petite de la lumière reçue, étalée */
    function rebond() { etaler(R, OI, bB, tB, LB, HB, 1); if (OC) etaler(C, OC, bBC, tBC, 64, 64, 2); }
    function etaler(Q, O, b, t, a, c, r) {
      var sx = Q.l / a, sy = Q.h / c, d = sol.direction, n = a * c, X, Y, j, e = U.uSoleilCol.value, H = O.haute, B = O.basse, z = Q.z, L = Q.l, p2 = 2 * Q.pas, F = n === fB.length ? fB : new Float32Array(n), G = n === gB.length ? gB : new Float32Array(n);
      for (Y = 0; Y < c; Y++) for (X = 0; X < a; X++) { var v = 0, m = 0, u, w; for (w = 0.25; w < 1; w += 0.5) for (u = 0.25; u < 1; u += 0.5) { var gx = borne((X + u) * sx | 0, 1, L - 2), gy = borne((Y + w) * sy | 0, 1, Q.h - 2), q = gy * L + gx, zz = z[q]; m++; if (zz <= B[q] || zz <= 0) continue; var nx = (z[q - 1] - z[q + 1]) / p2, nz = (z[q - L] - z[q + L]) / p2, nn = Math.sqrt(nx * nx + nz * nz + 1), nl = (nx * d[0] + d[1] + nz * d[2]) / nn; if (nl > 0) v += nl * O.disque(zz - B[q], H[q] - B[q]); } F[Y * a + X] = v / m; }
      for (var g = 0; g < 2; g++) { for (Y = 0; Y < c; Y++) for (X = 0; X < a; X++) { var s = 0, k2 = 0, i2, j2; for (j2 = -r; j2 <= r; j2++) for (i2 = -r; i2 <= r; i2++) { var xx = borne(X + i2, 0, a - 1), yy = borne(Y + j2, 0, c - 1); s += F[yy * a + xx]; k2++; } G[Y * a + X] = s / k2; } var tmp = F; F = G; G = tmp; }
      for (j = 0; j < n; j++) { var f = F[j] * 0.17; b[4 * j] = T3.DataUtils.toHalfFloat(f * e.r * 1.0); b[4 * j + 1] = T3.DataUtils.toHalfFloat(f * e.g * 0.98); b[4 * j + 2] = T3.DataUtils.toHalfFloat(f * e.b * 0.62); b[4 * j + 3] = 15360; } t.needsUpdate = true;
    }

    /* --- le relief fin, posé dans l'île --- */
    function plonger(c) {
      if (meC) { grp.remove(meC); meC.geometry.dispose(); [tC, tBC, tHC, matC.uniforms.tNorm.value, matC.uniforms.tCiel.value].forEach(function (t) { if (t && t !== noir && t !== tCi) t.dispose(); }); meC = null; }
      C = c || null; OC = null; U.uAvecC.value = C ? 1 : 0; mesPC.visible = !!C; uMode.value = 0; heuresN = 0; var veut = C ? 2 : [2, 1, 1][qual]; if (veut !== sautI) { sautI = veut; ile(sautI); } if (cibles) cibles.neuf = true; sale = true; if (!C) { U.tOC.value = tI; return; }
      var n = C.l, p = C.pas * ech, X0 = x00 + C.x0 * pas * ech, Z0 = z00 + C.y0 * pas * ech, a, b, q = 0, w = 1 / C.f, W = [0, 0];
      U.uCadre.value.set(X0 - p / 2, Z0 - p / 2, n * p, n * p);
      function bord(px, py, r) { r[0] = bili(OI.haute, l, h, C.x0 + px * w, C.y0 + py * w); r[1] = bili(OI.basse, l, h, C.x0 + px * w, C.y0 + py * w); }
      OC = ombrage(C, { bord: bord, xc: C.xc, yc: C.yc }); bC = new Uint16Array(n * n * 2); tC = tex(bC, n, n, T3.RGFormat, T3.HalfFloatType, true); U.tOC.value = tC;
      var nb = new Uint8Array(n * n * 4), z = C.z, d2 = 2 * C.pas; for (b = 0; b < n; b++) for (a = 0; a < n; a++, q += 4) { var xm = Math.max(0, a - 1), xp = Math.min(n - 1, a + 1), ym = Math.max(0, b - 1), yp = Math.min(n - 1, b + 1), nx = (z[b * n + xm] - z[b * n + xp]) / d2, nz = (z[ym * n + a] - z[yp * n + a]) / d2, nn = Math.sqrt(1 + nx * nx + nz * nz); nb[q] = (nx / nn * 0.5 + 0.5) * 255; nb[q + 1] = (nz / nn * 0.5 + 0.5) * 255; nb[q + 2] = 0; nb[q + 3] = 255; }
      if (!matC) matC = materiau(true); var u = matC.uniforms; u.tNorm.value = tex(nb, n, n, null, null, true); u.tCiel.value = tex(versCiel(OC.ciel(qual ? 12 : 8, function (ux, uy, e) { OI.direction(ux, uy, e); })), n, n, T3.RedFormat, null, true);
      bBC = new Uint16Array(64 * 64 * 4); tBC = tex(bBC, 64, 64, T3.RGBAFormat, T3.HalfFloatType, true); u.tLum.value = tBC; bHC = new Uint8Array(n * n); tHC = tex(bHC, n, n, T3.RedFormat, null, true); u.tHeur.value = tHC;
      meC = new T3.Mesh(maillage(z, n, n, C.pas, [2, 1, 1][qual], X0, Z0, 0), matC); meC.frustumCulled = false; meC.name = 'kw-cirque'; meC.onBeforeRender = viser; grp.add(meC); mesPC.geometry = meC.geometry; if (sol) ombres(true);
    }
    /* les heures de soleil d'une journée, partout : le même calcul, refait toutes les dix minutes du jour */
    function heures(q, minutes) {
      var A = OI.heures(q, minutes || 10), j; for (j = 0; j < A.length; j++) bH[j] = borne(A[j] / 14, 0, 1) * 255; tH.needsUpdate = true;
      if (OC) { var B = OC.heures(q, minutes || 10, function (s) { OI.calculer(s); }); for (j = 0; j < B.length; j++) bHC[j] = borne(B[j] / 14, 0, 1) * 255; tHC.needsUpdate = true; } heuresN = 1; if (sol) ombres(true); return A;
    }

    /* --- la course du soleil dans le ciel : un trait pour la journée, une perle par heure --- */
    var gCo = new T3.Group(), mL = new T3.LineBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.55, depthWrite: false, fog: false, toneMapped: false }), mPt = new T3.PointsMaterial({ color: 0xffe9b8, size: 5, sizeAttenuation: false, transparent: true, opacity: 0.9, depthWrite: false, fog: false, toneMapped: false }); gCo.visible = false; gCo.renderOrder = 5; o.scene.add(gCo); libere.push(mL, mPt);
    function course(q, centre, rayon) {
      gCo.traverse(function (m) { if (m.geometry) m.geometry.dispose(); }); gCo.clear(); if (!q) { gCo.visible = false; return; }
      var j = journee(q), a = [], p = [], t; for (t = j.lever; t <= j.coucher + 1e-6; t += (j.coucher - j.lever) / 72) { var s = soleil({ annee: j.date.annee, mois: j.date.mois, jour: j.date.jour, heure: t }).direction; a.push(s[0] * rayon, Math.max(0, s[1]) * rayon, s[2] * rayon); } for (t = Math.ceil(j.lever); t < j.coucher; t++) { var s2 = soleil({ annee: j.date.annee, mois: j.date.mois, jour: j.date.jour, heure: t }).direction; p.push(s2[0] * rayon, s2[1] * rayon, s2[2] * rayon); }
      function g(b) { var e = new T3.BufferGeometry(); e.setAttribute('position', new T3.BufferAttribute(new Float32Array(b), 3)); return e; } var li = new T3.Line(g(a), mL), pt = new T3.Points(g(p), mPt); li.frustumCulled = pt.frustumCulled = false; li.renderOrder = pt.renderOrder = 5; gCo.add(li, pt); if (centre) gCo.position.copy(centre); gCo.visible = true;
    }

    var img = 0, avPV = new T3.Matrix4(), PV = new T3.Matrix4(), GV = { t: 0, n: 0, niveau: 0 };
    var V = {
      echelle: ech, groupe: grp, ombrageIle: OI, get ombrageFin() { return OC; }, get cirque() { return C; },
      soleil: poserSoleil, plonger: plonger, heures: heures, course: course,
      regler: function (q) { q = q || {}; if (q.gain != null) U.uGain.value = +q.gain; if (q.brume != null) uN.uBrume.value = +q.brume; if (q.plafond != null) uN.uPlafond.value = +q.plafond; if (q.carte != null) uMode.value = q.carte ? 1 : 0; if (q.voile != null) uVoile.value = +q.voile; if (q.teinte != null) uTeinte.value = +q.teinte; if (q.memoire != null) V.memoire = +q.memoire; if (q.doux != null) U.uDoux.value = +q.doux; return V; },
      memoire: 0.9,
      /* l'ombre suit le soleil au plus une fois tous les trente millièmes : c'est un calcul sur tout le relief */
      maj: function (dt) { temps += dt || 0; uTemps.value = temps; tOmbre += dt || 0; if (sale && tOmbre > 0.03) { tOmbre = 0; ombres(); } },
      poser: function () { if (cibles) cibles.neuf = true; ombres(true); },
      preparer: function (camera) {
        var s = rd.getDrawingBufferSize(new T3.Vector2()); taille(s.x, s.y); camera.updateMatrixWorld(); PV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); uN.uInvPV.value.copy(PV).invert(); uN.uOeil.value.setFromMatrixPosition(camera.matrixWorld); var altO = Math.max(10, uN.uOeil.value.y / ech); U.uDip.value = Math.acos(TERRE / (TERRE + altO)); var dv = U.uSoleilDir.value, refV = Math.abs(dv.x - vFait.x) + Math.abs(dv.y - vFait.y) + Math.abs(dv.z - vFait.z) > 0.0008 || Math.abs(altO - vFait.w) > 30 + vFait.w * 0.12;
        var av = rd.getRenderTarget(), ac = rd.autoClear, tm = rd.toneMapping, cl = new T3.Color(), al = rd.getClearAlpha(); rd.getClearColor(cl); rd.toneMapping = T3.NoToneMapping; rd.autoClear = true; rd.setClearColor(0, 0); if (refV) { vFait.set(dv.x, dv.y, dv.z, altO); mV.uniforms.uAlt.value = Math.min(altO, 4500); rd.setRenderTarget(cV); rd.render(scV, camN); } rd.setRenderTarget(cibles.p); rd.render(scP, camera);
        var ici = img++ % 2 ? cibles.a : cibles.b, avant = ici === cibles.a ? cibles.b : cibles.a; uN.tProf.value = cibles.p.texture; uN.tAvC.value = avant.textures[0]; uN.tAvD.value = avant.textures[1]; uN.uAvPV.value.copy(avPV); uN.uMemoire.value = cibles.neuf ? 0 : V.memoire; uN.uGrain.value = (img % 64) * 5.588238; cibles.neuf = false; rd.setRenderTarget(ici); rd.render(scN, camN); avPV.copy(PV);
        rd.setRenderTarget(av); rd.autoClear = ac; rd.toneMapping = tm; rd.setClearColor(cl, al); tN.value = ici.textures[0]; tD.value = ici.textures[1]; uAA.value = 1; qF.visible = uMode.value < 0.5;
      },
      monde: function (px, py, alt) { return new T3.Vector3(x00 + px * pas * ech, (alt || 0) * ech, z00 + py * pas * ech); },
      place: function (v) { return { x: (v.x - x00) / (pas * ech), y: (v.z - z00) / (pas * ech), alt: v.y / ech }; },
      sol: function (px, py) { if (C) { var a = (px - C.x0) * C.f, b = (py - C.y0) * C.f; if (a > 1 && b > 1 && a < C.l - 2 && b < C.h - 2) return bili(C.z, C.l, C.h, a, b); } return bili(R.z, l, h, px, py); },
      /* part du soleil reçue en un point, relief fin compris */
      part: function (px, py, plus) { if (C) { var a = (px - C.x0) * C.f, b = (py - C.y0) * C.f; if (a > 1 && b > 1 && a < C.l - 2 && b < C.h - 2) return OC.part(a, b, plus ? bili(C.z, C.l, C.h, a, b) + plus : null); } return OI.part(px, py, plus ? bili(R.z, l, h, px, py) + plus : null); },
      /* le point touché par un rayon de l'œil */
      pointer: function (origine, dir) { var t = 0, p = new T3.Vector3(), a, i3, av = 1, pr; for (i3 = 0; i3 < 900; i3++) { p.copy(dir).multiplyScalar(t).add(origine); a = V.place(p); pr = p.y - V.sol(a.x, a.y) * ech; if (pr < 0.002) break; if (t > 2500 || p.y > 40 && dir.y > 0) return null; av = pr; t += Math.max(0.01, pr * 0.45); } a = V.place(p); if (a.x < 0 || a.y < 0 || a.x > l - 1 || a.y > h - 1) return { x: a.x, y: a.y, alt: 0, mer: true }; var z = V.sol(a.x, a.y); return { x: a.x, y: a.y, alt: z, mer: z < 0.6 }; },
      /* un point est-il visible de l'œil, ou caché par une montagne ? */
      visible: function (v, camera) { var a = camera.position, n = 40, i4, p = new T3.Vector3(), q; for (i4 = 1; i4 < n; i4++) { p.lerpVectors(v, a, Math.pow(i4 / n, 1.6)); q = V.place(p); if (p.y > 14) return true; if (V.sol(q.x, q.y) * ech > p.y + 0.02) return false; } return true; },
      etat: function () { return { version: VERSION, qualite: qual, cirque: C ? { l: C.l, x0: C.x0, y0: C.y0 } : null, elevation: sol ? sol.elevation : null, air: [petit.x, petit.y], carte: uMode.value > 0.5, heures: heuresN, images: img }; },
      liberer: function () { plonger(null); o.scene.remove(grp, gCo); gCo.traverse(function (m) { if (m.geometry) m.geometry.dispose(); }); if (geoI) geoI.dispose(); if (cibles) [cibles.p, cibles.a, cibles.b].forEach(function (t) { t.dispose(); }); libere.forEach(function (t) { t.dispose(); }); }
    };
    return V;
  }

  /* ============ 5. La pose longue : une pénombre juste pour n'importe quelle scène three.js ============ */
  /* Le soleil est un disque. À chaque image on place la lampe sur un autre point du disque et on accumule les images : l'ombre dure d'une
     carte d'ombres devient l'ombre vraie, nette au pied, floue au loin, avec des ronds de soleil sous le feuillage.
     P = poseLongue({ images: 64 }); à chaque image : P.direction(s, rang) → [x, y, z] ; à accumuler avec KwFX_CINEMA (taaBoite: 99, taaPoids: 0.99). */
  function poseLongue(o) {
    o = o || {}; var n = o.images || 64, r = Math.tan((o.rayon || RAYON_SOLEIL) * RAD), OR = Math.PI * (3 - Math.sqrt(5));
    return { images: n, direction: function (s, k) { var d = s.direction || s, m = k % n, q = r * Math.sqrt((m + 0.5) / n), a = m * OR, hz = Math.hypot(d[0], d[2]) || 1e-9, ux = -d[2] / hz, uz = d[0] / hz, vx = -d[0] * d[1] / hz, vy = hz, vz = -d[2] * d[1] / hz, c = Math.cos(a) * q, e = Math.sin(a) * q, x = d[0] + ux * c + vx * e, y = d[1] + vy * e, z = d[2] + uz * c + vz * e, L = Math.hypot(x, y, z); return [x / L, y / L, z / L]; } };
  }

  var SAVOIR = {
    sujet: 'ombres de l\'île : le vrai soleil de La Réunion, des remparts à la varangue', version: VERSION, date: '2026-12-22', moduleNom: 'kwelafe-fx-ombres-ile.js',
    resume: 'Où tombe l\'ombre à La Réunion, en deux parties : un calcul pur (place du soleil à la minute, jours où il passe au-dessus des têtes, ombre d\'un bâton, pénombre, ombre du relief sur tout le relief, premier et dernier rayon d\'un lieu, heures de soleil, auvent et varangue) et un rendu three.js (l\'île ou un cirque de près, ciel calculé, ombre des montagnes dans la brume, carte des heures de soleil), plus la pose longue, qui donne à l\'ombre d\'une scène three.js son vrai bord.',
    quand: ['jeu ou atelier où l\'heure compte (matin dans un cirque, sieste sous la varangue, cadran solaire)', 'expliquer pourquoi Cilaos perd le soleil avant la côte', 'éclairer une scène à l\'heure et au jour voulus', 'savoir de quel côté mettre une varangue, une treille, un panneau solaire (repère)'],
    sources: [
      'C. Declercq, INSPE et IREMI de La Réunion, 2021 : passages du soleil au zénith, dates et heures par commune, bâton sans ombre',
      'J.-L. Izard, « Construire avec le climat réunionnais », ENSA de Marseille : hauteurs du soleil, auvents, varangue encastrée ou accolée, trois quarts du sol à l\'ombre',
      'Magazine de cadrans-solaires.info, n° 5 : ombre d\'un bâton à La Réunion, courbes de juin et de décembre, droite de l\'équinoxe',
      'Météo-France, bulletin climatique annuel 2021 de La Réunion et fiche de Gillot-Aéroport : durée d\'insolation',
      'Relief : tuiles Terrarium, un point tous les 35,7 m, reprises de la carte 3D du Studio ; lieux : OpenStreetMap'
    ],
    regles: [
      'Le soleil de midi est au nord presque toute l\'année ; il passe au sud de fin novembre à mi-janvier. Deux jours par an, vers le 27 novembre et le 15 janvier, un bâton droit n\'a pas d\'ombre à midi.',
      'Il va de droite à gauche quand on regarde vers le nord : ne pas copier la course du soleil d\'un jeu fait pour l\'Europe.',
      'Au fond des cirques, c\'est le rempart qui fait le matin et le soir : prendre journee(jour, lieu), pas l\'heure du lever sur la mer.',
      'Le bord d\'une ombre s\'élargit avec la distance : un centimètre par mètre environ. Net au pied du bâton, flou sous l\'arbre.',
      'Sous un feuillage, les taches de lumière sont rondes : ce sont des images du soleil, pas la forme des trous.',
      'L\'ombre n\'est pas noire : elle reçoit le ciel (bleu) et ce que les pentes et la terre éclairées renvoient (chaud).',
      'Pose longue : scène immobile, lampe déplacée à chaque image sur le disque du soleil, images additionnées. Dès que quelque chose bouge, reprendre l\'ombre ordinaire.',
      'Une seule place du soleil par jeu : donner la direction de soleil() à la lampe, au ciel (KwFX_CHAINE.regler) et au texte.',
      'Dire à l\'écran que ce sont des heures de soleil possibles : ni les nuages, ni les arbres, ni les maisons ne sont comptés.'
    ],
    pieges: [
      'KwFX_PLATEAU.soleilDe ne connaît ni le nord ni la saison : dans ce module, le soleil est donné en est, haut, sud.',
      'Un relief lissé fait des crêtes plus basses : au fond d\'une gorge, le premier ou le dernier rayon peut se tromper d\'un quart d\'heure ou plus.',
      'Une chaîne de rendu peut dessiner dans une image plus petite que l\'écran : lire la taille de la cible en cours, pas celle du canevas, pour relire une image calculée à part.',
      'L\'heure solaire et l\'heure de la montre diffèrent de deux à trente-deux minutes à La Réunion selon le jour : vérifier laquelle une source emploie.',
      'Deux chaînes de rendu sur un même canevas : mettre la première en pause avant de réveiller la seconde, sinon les ombres portées restent éteintes.',
      'Ne pas empiler avec KwFX_OMBRES sur la même lampe : KwFX_OMBRES règle les ombres d\'un jeu qui bouge, la pose longue une scène posée.'
    ]
  };
  var API = { version: VERSION, soleil: soleil, lumiere: lumiere, quand: quand, lieu: lieu, masque: masque, horizon: horizon, journee: journee, zenith: zenith, penombre: penombre, tache: tache, baton: baton, trace: trace, facade: facade, auvent: auvent, varangue: varangue, ombrage: ombrage, reliefFin: reliefFin, reduire: reduire, decouper: decouper, creer: creer, poseLongue: poseLongue, voulu: voulu, RAYON_SOLEIL: RAYON_SOLEIL, regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; global.KwFX_OMBRES_ILE = API;
  if (global.KwFX_SAVOIRS) global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
})(typeof window !== 'undefined' ? window : globalThis);
