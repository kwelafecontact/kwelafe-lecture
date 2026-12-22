/* KwFX Cuisson 1.0 (22 décembre 2026) · Kwélafé Production
 * La cuisine péi en calcul pur : couper un aliment plein, piler au kalou, cuire dans la marmite.
 *
 *   const { a, b } = KwFX_CUISSON.trancher(solide, [nx, ny, nz], d);      // deux morceaux fermés ; a + b = l'entier
 *   KwFX_CUISSON.mesurer(solide)                                          // { volume (cm3), masse (g), taille (cm), centre }
 *   const P = KwFX_CUISSON.pilon(); P.mettre('ail', 12); P.coup(1); P.etat();
 *   const M = KwFX_CUISSON.marmite(); M.feu(.9); M.huile(40); M.mettre('poulet', { masse: 1200, morceaux: 9 }); M.remuer(); M.pas(dt); M.etat();
 *   KwFX_CUISSON.recettes.cari                                            // étapes, quantités, sources
 *
 * Unités : un solide est donné en décimètres (1 = 10 cm, comme les modèles Blender) ; la marmite compte en grammes, secondes, degrés et watts.
 * Chaque valeur est « source » ou « repère » (voir `valeurs`). Ce n'est pas un thermomètre : pour la volaille, on vérifie toujours en vrai que le jus est clair.
 * L'image, si on la veut (three.js, WebGLRenderer) : matiere(THREE, 'tomate') calcule la peau et le dedans, geometrie(THREE, solide), sauce(THREE).maj(dt, M.etat()).
 * Le module ne joue aucun son. */
(function (G) {
  'use strict';
  var VERSION = '1.0';
  var valeurs = {
    marmite: { preuve: 'source', texte: 'Fonte d\'aluminium de 5 mm, 28 cm de large, 12,5 cm de haut, 6,7 litres (Rougail Factory, marmite créole « tradition »).' },
    contactHuile: { v: 512, unite: 'W/m²/K', preuve: 'source', texte: 'Échange entre le fond et l\'aliment avec un film d\'huile, mesuré sur des tranches de pomme de terre (Viné et al., 2019, INRAE).' },
    contactSec: { v: 197, unite: 'W/m²/K', preuve: 'source', texte: 'Le même échange sans huile (Viné et al., 2019, INRAE).' },
    recetteCari: { preuve: 'source', texte: 'Quantités, ordre et durées du cari poulet : Île de La Réunion Tourisme.' },
    foyer: { v: 2600, unite: 'W', preuve: 'repère', texte: 'Chaleur que le feu de bois donne à la marmite quand il est vif.' },
    brunir: { preuve: 'repère', texte: 'Vitesse à laquelle l\'aliment roussit : une loi d\'Arrhenius, réglée pour qu\'un poulet dore en cinq à huit minutes à feu vif.' },
    coeur: { v: 74, unite: '°C', preuve: 'repère', texte: 'Température au cœur retenue pour un poulet cuit.' },
    pilon: { preuve: 'repère', texte: 'Ce que casse un coup de kalou, et l\'aide du gros sel qui râpe.' }
  };

  /* ---------- couper un solide ----------
   * solide = { p: Float32Array (9 nombres par triangle), o: position d'origine dans l'aliment entier, n: normales, u: uv (6 par triangle), c: Uint8Array (1 = face coupée) } */
  function depuis(p, n, u) { var t = p.length / 9; return { p: Float32Array.from(p), o: Float32Array.from(p), n: n ? Float32Array.from(n) : normales(p), u: u ? Float32Array.from(u) : new Float32Array(t * 6), c: new Uint8Array(t) }; }
  function normales(p) { var n = new Float32Array(p.length); for (var i = 0; i < p.length; i += 9) { var ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z) || 1; for (var k = 0; k < 9; k += 3) { n[i + k] = x / l; n[i + k + 1] = y / l; n[i + k + 2] = z / l; } } return n; }
  function mesurer(s, densite) {
    var p = s.p, v = 0, cx = 0, cy = 0, cz = 0, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (var i = 0; i < p.length; i += 9) {
      var d = (p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7]) - p[i + 1] * (p[i + 3] * p[i + 8] - p[i + 5] * p[i + 6]) + p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6])) / 6;
      v += d; cx += d * (p[i] + p[i + 3] + p[i + 6]) / 4; cy += d * (p[i + 1] + p[i + 4] + p[i + 7]) / 4; cz += d * (p[i + 2] + p[i + 5] + p[i + 8]) / 4;
    }
    for (i = 0; i < p.length; i++) { var k = i % 3; if (p[i] < lo[k]) lo[k] = p[i]; if (p[i] > hi[k]) hi[k] = p[i]; }
    var V = Math.max(0, v), q = v > 1e-9 ? v : 1, c = v > 1e-9 ? [cx / q, cy / q, cz / q] : [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
    return { volume: V * 1000, masse: V * 1000 * (densite || .97), taille: Math.cbrt(V * 1000), centre: c, bas: lo, haut: hi };
  }
  function trancher(s, N, D) {
    var A = { p: [], o: [], n: [], u: [], c: [] }, B = { p: [], o: [], n: [], u: [], c: [] }, seg = [], p = s.p, o = s.o, n = s.n, u = s.u, T = p.length / 9, i, k;
    function pt(t, j) { var a = t * 9 + j * 3, b = t * 6 + j * 2; return [p[a], p[a + 1], p[a + 2], o[a], o[a + 1], o[a + 2], n[a], n[a + 1], n[a + 2], u[b], u[b + 1], p[a] * N[0] + p[a + 1] * N[1] + p[a + 2] * N[2] - D]; }
    function mettre(S, a, b, c, cap) { [a, b, c].forEach(function (v) { S.p.push(v[0], v[1], v[2]); S.o.push(v[3], v[4], v[5]); S.n.push(v[6], v[7], v[8]); S.u.push(v[9], v[10]); }); S.c.push(cap); }
    function plus(a, b) { return a[0] - b[0] || a[1] - b[1] || a[2] - b[2]; }
    /* le point de coupe d'une arête se calcule toujours dans le même sens : les deux triangles qui la partagent trouvent le même point */
    function inter(a, b) { if (plus(a, b) > 0) { var q = a; a = b; b = q; } var t = a[11] / (a[11] - b[11]), r = []; for (var j = 0; j < 11; j++) r.push(a[j] + (b[j] - a[j]) * t); r.push(0); return r; }
    for (i = 0; i < T; i++) {
      var v = [pt(i, 0), pt(i, 1), pt(i, 2)], cp = s.c[i], h = v.map(function (x) { return x[11] >= 0; }), nb = h[0] + h[1] + h[2];
      if (nb === 3) { mettre(A, v[0], v[1], v[2], cp); continue; } if (nb === 0) { mettre(B, v[0], v[1], v[2], cp); continue; }
      var seul = nb === 1 ? h.indexOf(true) : h.indexOf(false), a = v[seul], b = v[(seul + 1) % 3], c = v[(seul + 2) % 3], x = inter(a, b), y = inter(a, c), U = nb === 1 ? A : B, W = nb === 1 ? B : A;
      mettre(U, a, x, y, cp); mettre(W, x, b, c, cp); mettre(W, x, c, y, cp); seg.push(nb === 1 ? [x, y] : [y, x]);
    }
    if (!A.c.length || !B.c.length) return null;
    boucles(seg).forEach(function (L) {
      var ax = Math.abs(N[0]) > .8 ? [0, 1, 0] : [1, 0, 0], e = croix(N, ax), l = Math.hypot(e[0], e[1], e[2]); e = [e[0] / l, e[1] / l, e[2] / l]; var f = croix(N, e);
      var P = L.map(function (q) { return [q[0] * e[0] + q[1] * e[1] + q[2] * e[2], q[0] * f[0] + q[1] * f[1] + q[2] * f[2]]; }), tri = oreilles(P);
      tri.forEach(function (t) {
        var q = t.map(function (j) { return L[j]; }), face = croix([q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]], [q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2]]), sens = face[0] * N[0] + face[1] * N[1] + face[2] * N[2] > 0;
        function avec(w, s2) { return [w[0], w[1], w[2], w[3], w[4], w[5], N[0] * s2, N[1] * s2, N[2] * s2, w[9], w[10], 0]; }
        var g = sens ? [q[0], q[1], q[2]] : [q[0], q[2], q[1]];
        mettre(B, avec(g[0], 1), avec(g[1], 1), avec(g[2], 1), 1); mettre(A, avec(g[0], -1), avec(g[2], -1), avec(g[1], -1), 1);
      });
    });
    function fini(S) { return { p: Float32Array.from(S.p), o: Float32Array.from(S.o), n: Float32Array.from(S.n), u: Float32Array.from(S.u), c: Uint8Array.from(S.c) }; }
    return { a: fini(A), b: fini(B) };
  }
  function croix(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function cle(q) { return Math.round(q[0] * 2e4) + ',' + Math.round(q[1] * 2e4) + ',' + Math.round(q[2] * 2e4); }
  function boucles(seg) {
    var de = {}, out = []; seg.forEach(function (s) { var a = cle(s[0]), b = cle(s[1]); if (a === b) return; (de[a] = de[a] || []).push({ b: b, q: s[0], pris: false }); });
    Object.keys(de).forEach(function (k0) { de[k0].forEach(function (d) { if (d.pris) return; var L = [], cur = d; while (cur && !cur.pris) { cur.pris = true; L.push(cur.q); cur = (de[cur.b] || []).filter(function (x) { return !x.pris; })[0]; } if (L.length > 2) out.push(L); }); });
    return out;
  }
  function oreilles(P) {
    var n = P.length, I = [], S = 0, i, out = []; for (i = 0; i < n; i++) { var q = P[(i + 1) % n]; S += P[i][0] * q[1] - q[0] * P[i][1]; I.push(i); } if (S < 0) I.reverse();
    function aire(a, b, c) { return (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]); }
    var garde = 0; while (I.length > 3 && garde++ < 4000) {
      var ok = false; for (i = 0; i < I.length; i++) {
        var a = I[(i + I.length - 1) % I.length], b = I[i], c = I[(i + 1) % I.length], s = aire(a, b, c); if (s <= 0) { if (s > -1e-12) { I.splice(i, 1); ok = true; break; } continue; }
        var dedans = false; for (var j = 0; j < I.length && !dedans; j++) { var d = I[j]; if (d === a || d === b || d === c) continue; if (aire(a, b, d) > 0 && aire(b, c, d) > 0 && aire(c, a, d) > 0) dedans = true; }
        if (!dedans) { out.push([a, b, c]); I.splice(i, 1); ok = true; break; }
      }
      if (!ok) { for (i = 1; i < I.length - 1; i++) out.push([I[0], I[i], I[i + 1]]); return out; }
    }
    if (I.length === 3) out.push([I[0], I[1], I[2]]); return out;
  }
  /* la régularité d'une découpe : 100 si tous les morceaux ont la même taille */
  function regularite(T) { if (T.length < 2) return 100; var m = T.reduce(function (a, b) { return a + b; }, 0) / T.length, e = Math.sqrt(T.reduce(function (a, b) { return a + (b - m) * (b - m); }, 0) / T.length); return Math.round(100 * Math.max(0, 1 - e / m)); }

  /* ---------- le pilon ---------- : la matière est rangée par grosseur ; un coup casse surtout les gros morceaux, une part passe dans les classes plus fines */
  var CLASSES = [2, 1, .5, .25, .12, .06, .03], DURETE = { ail: .8, gingembre: .55, piment: .7, sel: 1, poivre: .6, oignon: .9, combava: .5, curcuma: .5, tomate: 1.2 };
  function pilon() {
    var C = {}, coups = 0;
    function mettre(id, g, taille) { var k = 0; taille = taille || (id === 'sel' || id === 'poivre' ? .3 : 1.6); for (var i = 0; i < CLASSES.length; i++) if (CLASSES[i] >= taille * .8) k = i; C[id] = C[id] || CLASSES.map(function () { return 0; }); C[id][k] += g; return E; }
    function coup(f) {
      f = f == null ? 1 : f; coups++; var sel = C.sel ? 1.45 : 1, tot = total() || 1, plein = Math.min(1, 60 / tot);
      Object.keys(C).forEach(function (id) { var L = C[id], N = L.slice(); for (var i = 0; i < CLASSES.length - 1; i++) { var part = Math.min(.8, .19 * f * (DURETE[id] || .7) * (id === 'sel' ? 1 : sel) * plein * Math.pow(CLASSES[i], .33)) * L[i]; N[i] -= part; N[i + 1] += part * .62; if (i + 2 < CLASSES.length) N[i + 2] += part * .38; else N[i + 1] += part * .38; } C[id] = N; });
      return E;
    }
    function total() { var t = 0; for (var k in C) t += C[k].reduce(function (a, b) { return a + b; }, 0); return t; }
    function mediane(L) { var t = L.reduce(function (a, b) { return a + b; }, 0) / 2, s = 0; for (var i = CLASSES.length - 1; i >= 0; i--) { s += L[i]; if (s >= t) return CLASSES[i]; } return CLASSES[0]; }
    function etat() { var t = total(), S = CLASSES.map(function (_, i) { var s = 0; for (var k in C) if (k !== 'sel') s += C[k][i]; return s; }), q = S.reduce(function (a, b) { return a + b; }, 0) || 1, fin = (S[4] + S[5] + S[6]) / q, I = {}; for (var k in C) I[k] = { masse: C[k].reduce(function (a, b) { return a + b; }, 0), taille: mediane(C[k]) }; return { masse: t, coups: coups, taille: t ? mediane(S) : 0, pate: t ? fin : 0, classes: S.map(function (x) { return x / q; }), ingredients: I }; }
    var E = { mettre: mettre, coup: coup, etat: etat, vider: function () { C = {}; coups = 0; } }; return E;
  }

  /* ---------- la marmite ---------- */
  var ALIM = {   /* rayon (m) d'un morceau, part d'eau, contact (m² par kg), fin = tranche mince que la chaleur traverse d'un coup */
    poulet: { nom: 'Poulet', rayon: .021, eau: .7, aire: .034, cp: 3500 }, saucisse: { nom: 'Saucisse', rayon: .014, eau: .55, aire: .05, cp: 3200 },
    oignon: { nom: 'Oignon', fin: 1, eau: .89, aire: .19, cp: 3900, roussit: 5 }, epices: { nom: 'Épices pilées', fin: 1, eau: .62, aire: .3, cp: 3400, roussit: 2.3 }, tomate: { nom: 'Tomate', fin: 1, eau: .94, aire: .1, cp: 4000, fond: 1, roussit: .8 },
    carotte: { nom: 'Carotte', fin: 1, eau: .88, aire: .16, cp: 3900, roussit: .8 }, chou: { nom: 'Chou', fin: 1, eau: .92, aire: .2, cp: 3950, roussit: .8 }, haricot: { nom: 'Haricot vert', fin: 1, eau: .9, aire: .14, cp: 3900, roussit: .7 }
  };
  var CP = 4186, LV = 2.257e6, NC = 7;
  function marmite(o) {
    o = Object.assign({ diametre: .28, hauteur: .125, epaisseur: .005, air: 25, puissance: valeurs.foyer.v }, o);
    var fond = Math.PI * o.diametre * o.diametre / 4, paroi = fond + Math.PI * o.diametre * o.hauteur, masse = paroi * o.epaisseur * 2700, Cm = masse * 900;
    var S = { t: 0, Tm: o.air, feu: 0, huile: 0, eau: 0, Tl: o.air, couvercle: false, curcuma: 0, sel: 0, vinaigre: 0, thym: 0, remue: 99, attache: 0, evapore: 0, ebul: 0, gres: 0, tomate: 0, sucs: 0 }, I = [], ev = {};
    function dire(n, d) { (ev[n] || []).forEach(function (f) { f(d || {}); }); }
    var dit = {}; function une(n, d) { if (!dit[n]) { dit[n] = 1; dire(n, d); } }
    function mettre(id, q) {
      if (typeof q === 'number') q = { masse: q }; var a = ALIM[id]; if (!a) throw new Error('KwFX_CUISSON : aliment inconnu ' + id); var m = q.masse / 1000, k = { id: id, a: a, m0: m, sec: m * (1 - a.eau), w: m * a.eau, brun: 0, brule: 0, fondu: 0, t: 0, morceaux: q.morceaux || 1 };
      k.r = q.rayon ? q.rayon : a.rayon; k.T = []; for (var i = 0; i < (a.fin ? 1 : NC); i++) k.T.push(q.T == null ? o.air : q.T); k.peau = a.fin ? 0 : 1.5 * a.aire * m; I.push(k); dire('mettre', k); return E;
    }
    /* coefficient d'échange du fond : l'huile fait le contact ; une sauce mouille tout */
    function pasUn(dt) {
      S.t += dt; S.remue += dt; var P = S.feu * o.puissance, pertes = 14 * paroi * (S.Tm - o.air) + 5.67e-8 * .55 * paroi * .5 * (Math.pow(S.Tm + 273, 4) - Math.pow(o.air + 273, 4)), qs = 0, liquide = S.eau / 1000, h = S.huile > 4 ? valeurs.contactHuile.v : valeurs.contactSec.v + (valeurs.contactHuile.v - valeurs.contactSec.v) * S.huile / 4;
      var besoin = 0; I.forEach(function (k) { besoin += k.a.aire * k.m0 * (k.a.fin ? Math.max(.25, 1 - k.fondu) : 1); }); var place = besoin > 0 ? Math.min(1, fond / besoin) : 0, noye = Math.min(1, S.eau / 220), vap = 0;
      /* la sauce : le fond la chauffe, elle bout à 100 °C, la vapeur part (le couvercle en rend la plus grande part) */
      if (S.eau > 1) { var hl = 1400 * fond * noye, ql = hl * (S.Tm - S.Tl); qs += ql; var Cl = liquide * CP; S.Tl += ql * dt / Math.max(120, Cl); var perdu = (S.couvercle ? 2.5 : 11) * fond * Math.max(0, S.Tl - o.air) + (S.couvercle ? .15 : 1) * fond * 60 * Math.pow(Math.max(0, S.Tl - 40) / 60, 3); S.Tl -= perdu * dt / Math.max(120, Cl); if (S.Tl > 100) { vap = (S.Tl - 100) * Cl / LV; S.Tl = 100; } vap += perdu * .7 * dt / LV * (S.Tl > 40 ? 1 : 0); }
      else S.Tl += (S.Tm - S.Tl) * Math.min(1, dt * .5);
      I.forEach(function (k) {
        k.t += dt; var A = k.a.aire * k.m0 * place, dans = noye;
        if (k.a.fin) {
          var wr = Math.max(0, k.w / (k.m0 * k.a.eau)), C = (k.w * CP + k.sec * 1700) || 1, sec = Math.pow(1 - wr, 1.7), Tmax = 100 + Math.max(0, S.Tm - 100) * sec * .86, q = h * A * (1 - dans) * (S.Tm - k.T[0]) + 700 * A * dans * (S.Tl - k.T[0]); qs += h * A * (1 - dans) * (S.Tm - k.T[0]);
          if (dans > 0 && S.eau > 1) S.Tl -= 700 * A * dans * (S.Tl - k.T[0]) * dt / Math.max(120, liquide * CP);
          k.T[0] += q * dt / C; if (k.T[0] > Tmax) { var e = (k.T[0] - Tmax) * C / LV; e = Math.min(e, k.w); k.w -= e; k.T[0] = Tmax; S.vapeurI = (S.vapeurI || 0) + e; }
          if (k.a.fond && k.T[0] > 70) { var f = Math.min(1 - k.fondu, dt / 210 * (k.T[0] - 70) / 25); k.fondu += f; var j = Math.min(k.w, k.m0 * k.a.eau * f * .62); k.w -= j; S.eau += j * 1000; S.tomate += k.m0 * f * 1000; }
          else if (!k.a.fond && k.T[0] > 65) k.fondu = Math.min(.6, k.fondu + dt / 900);
          roussir(k, k.T[0], (1 - dans * .96) * k.a.roussit * Math.sqrt(place), dt);
        } else {
          /* morceau épais : la chaleur entre couche par couche, comme dans un rondin */
          var dr = k.r / (NC - .5), rho = 1050, al = .48 / (rho * k.a.cp), Ts = k.T[NC - 1], contact = h * (1 - dans), Aext = 2 / k.r / rho * k.m0, q1 = contact * A * (S.Tm - Ts), q2 = Aext * .8 * dans * 420 * (S.Tl - Ts) + (S.couvercle ? 26 : 9) * Aext * (1 - dans * .8) * ((S.couvercle ? Math.max(S.Tl, 80) : o.air + 20) - Ts); qs += q1;
          if (S.eau > 1) S.Tl -= Aext * .8 * dans * 420 * (S.Tl - Ts) * dt / Math.max(120, liquide * CP);
          var T = k.T.slice(); for (var i = 0; i < NC; i++) { var ri = i * dr, g = i === 0 ? 4 * (T[1] - T[0]) / (dr * dr) : i < NC - 1 ? ((ri + dr / 2) * (T[i + 1] - T[i]) - (ri - dr / 2) * (T[i] - T[i - 1])) / (ri * dr * dr) : 0; k.T[i] += al * g * dt; }
          var re = k.r, ri2 = re - dr / 2, vs = (re * re - ri2 * ri2) / (re * re) * k.m0 * k.a.cp, qc = .48 * (T[NC - 1] - T[NC - 2]) / dr * 2 / re * (ri2 / re) / rho * k.m0; k.T[NC - 1] += (q1 + q2 - qc) * dt / vs;
          if (k.T[NC - 1] > 100) { if (k.peau > 0) { var ee = Math.min(k.peau, (k.T[NC - 1] - 100) * vs / LV); k.peau -= ee; k.w -= ee; S.vapeurI = (S.vapeurI || 0) + ee; k.T[NC - 1] = 100 + Math.max(0, k.T[NC - 1] - 100 - ee * LV / vs); } }
          /* à l'intérieur l'eau reste : la chair ne dépasse pas 100 °C, le surplus sort en vapeur */
          for (i = 0; i < NC - 1; i++) if (k.T[i] > 99.5) { var vi = (2 * i + 1) / (NC * NC) * k.m0 * k.a.cp * (k.T[i] - 99.5) / LV; k.T[i] = 99.5; vi = Math.min(vi, k.w); k.w -= vi; S.vapeurI = (S.vapeurI || 0) + vi; }
          /* la chair rend du jus quand elle dépasse 60 °C */
          var chaud = 0; for (i = 0; i < NC; i++) chaud += Math.max(0, Math.min(1, (k.T[i] - 55) / 25)) * (2 * i + 1) / (NC * NC); var but = k.m0 * k.a.eau * (1 - .22 * chaud); if (k.w > but) { var jus = Math.min(k.w - but, k.m0 * .0004 * dt); k.w -= jus; if (dans > .05) S.eau += jus * 1000; else S.sucs += jus * 1000; }
          roussir(k, (k.T[NC - 1] * .35 + S.Tm * .65 * (k.peau > 0 ? .62 : .93)), (1 - dans) * place, dt);
        }
      });
      if (S.vapeurI) { vap += S.vapeurI; S.vapeurI = 0; }
      var part = Math.min(S.eau / 1000, vap * (S.couvercle ? .18 : 1)); if (S.eau > 0) S.eau = Math.max(0, S.eau - part * 1000); S.evapore += part * 1000; S.ebul += ((S.eau > 8 && S.Tl > 95 ? Math.min(1, vap / dt * LV / 1500) : 0) - S.ebul) * Math.min(1, dt * .8); S.vap = vap / dt;
      S.Tm += (P - pertes - qs) * dt / (Cm + S.huile * 2);
      /* ça attache : une matière mince et sèche, un fond très chaud, et personne ne remue */
      var mince = I.some(function (k) { return k.a.fin && k.fondu < .9; }), risque = mince && S.eau < 60 && S.Tm > 165 && S.remue > 25; S.attache = Math.max(0, Math.min(1, S.attache + (risque ? dt / 60 : -dt / 200))); if (risque && S.attache > .25) une('attache');
      if (S.Tm > 165 && S.huile > 0) une('chaude'); if (S.eau > 100 && S.Tl > 98) une('bout'); if (S.huile > 0 && S.Tm > 232) une('fume');
    }
    function roussir(k, T, part, dt) { if (T < 105 || part <= 0) return; var v = Math.exp(-5500 * (1 / (T + 273) - 1 / 433)) / 400 * part * dt * (1 + S.attache); k.brun = Math.min(2.4, k.brun + v); if (k.brun > .95 && k.brun - v <= .95) dire('dore', k); if (k.brun > 1.75 && k.brun - v <= 1.75) dire('brule', k); }
    function pas(dt) { var n = Math.max(1, Math.ceil(dt / .5)); for (var i = 0; i < n; i++) pasUn(dt / n); return E; }
    function coeur() { var k = I.filter(function (x) { return !x.a.fin; })[0]; return k ? k.T[0] : null; }
    function etat() {
      var ep = I.filter(function (x) { return !x.a.fin; })[0]; return { t: S.t, feu: S.feu, fond: S.Tm, sauce: S.eau > 5 ? S.Tl : null, eau: S.eau, huile: S.huile, ebullition: S.ebul, vapeur: S.vap || 0, couvercle: S.couvercle, coeur: coeur(), cuit: ep ? ep.T[0] >= valeurs.coeur.v : null, attache: S.attache, remue: S.remue, curcuma: S.curcuma, tomate: S.tomate, evapore: S.evapore, thym: S.thym, vinaigre: S.vinaigre,
        aliments: I.map(function (k) { return { id: k.id, nom: k.a.nom, masse: (k.sec + k.w) * 1000, depart: k.m0 * 1000, T: k.T[k.T.length - 1], coeur: k.T[0], brun: k.brun, fondu: k.fondu, eau: k.w / (k.m0 * k.a.eau), t: k.t, morceaux: k.morceaux }; }) };
    }
    var E = { feu: function (f) { S.feu = Math.max(0, Math.min(1, f)); return E; }, huile: function (g) { S.huile += g; return E; }, eau: function (g, T) { var a = S.eau; S.Tl = (S.Tl * a + (T == null ? o.air : T) * g) / Math.max(1, a + g); S.eau += g; return E; }, curcuma: function (g) { S.curcuma += g; return E; }, thym: function () { S.thym++; return E; }, vinaigre: function (g) { S.vinaigre += g; return E.eau(g); }, couvrir: function (v) { S.couvercle = !!v; return E; },
      remuer: function () { S.remue = 0; S.attache *= .8; dit.attache = 0; return E; }, mettre: mettre, pas: pas, etat: etat, sur: function (n, f) { (ev[n] = ev[n] || []).push(f); return E; }, corps: { masse: masse, chaleur: Cm, fond: fond, litres: 6.7 } };
    return E;
  }

  /* ---------- les recettes ---------- : quantités et ordre sourcés ; fait(X) dit si l'étape est accomplie, X = { planche, pilon, marmite, bol } */
  var recettes = {
    rougail: { nom: 'Rougail tomat', titre: 'Rougail tomate', source: 'Dubocalalassiette et Île aux épices (rougail tomate de La Réunion)', texte: 'Tout reste cru. Le gros sel râpe le piment dans le pilon, et la tomate se coupe fin.',
      etapes: [{ id: 'couper', ou: 'planche', texte: 'Coupe la tomate en petits dés.', aliment: 'tomate', morceaux: 24 }, { id: 'oignon', ou: 'planche', texte: 'Émince l\'oignon, bien fin.', aliment: 'oignon', morceaux: 16 }, { id: 'piler', ou: 'pilon', texte: 'Pile le piment et le gingembre avec le gros sel.', pate: .72, dans: { piment: 6, gingembre: 8, sel: 6 } }, { id: 'meler', ou: 'bol', texte: 'Mets tout dans le bol et mélange.' }] },
    cari: { nom: 'Cari poulé', titre: 'Cari poulet', source: 'Île de La Réunion Tourisme (recette du cari poulet)', texte: 'On fait d\'abord dorer la viande, puis roussir l\'oignon, et chaque chose arrive à son tour dans la marmite.',
      etapes: [{ id: 'oignon', ou: 'planche', texte: 'Coupe l\'oignon en petits morceaux.', aliment: 'oignon', morceaux: 16 }, { id: 'tomate', ou: 'planche', texte: 'Coupe la tomate en dés.', aliment: 'tomate', morceaux: 16 }, { id: 'piler', ou: 'pilon', texte: 'Pile l\'ail et le gingembre avec le sel et le poivre.', pate: .72, dans: { ail: 14, gingembre: 14, sel: 8, poivre: 2 } },
        { id: 'dorer', ou: 'marmite', texte: 'Fais dorer le poulet dans l\'huile, à feu très vif.', mettre: 'poulet', dore: .9 }, { id: 'roussir', ou: 'marmite', texte: 'Ajoute l\'oignon et remue une minute.', mettre: 'oignon', duree: 60 }, { id: 'epices', ou: 'marmite', texte: 'Ajoute le pilé et remue deux minutes.', mettre: 'epices', duree: 120 }, { id: 'tomater', ou: 'marmite', texte: 'Ajoute la tomate et le thym, deux minutes encore.', mettre: 'tomate', duree: 120 }, { id: 'mouiller', ou: 'marmite', texte: 'Safran péi, puis de l\'eau à mi-hauteur. Baisse le feu dès que ça bout.', mettre: 'eau', bout: 1 }, { id: 'mijoter', ou: 'marmite', texte: 'Laisse mijoter un quart d\'heure, à feu moyen.', duree: 900, coeur: 74 }] },
    achard: { nom: 'Zachar légim', titre: 'Achards de légumes', source: 'Île aux épices (achards de légumes) et Accueil des Villes Françaises', texte: 'Les légumes passent vite dans la marmite : ils doivent rester croquants.',
      etapes: [{ id: 'carotte', ou: 'planche', texte: 'Coupe la carotte en bâtonnets.', aliment: 'carotte', morceaux: 16 }, { id: 'chou', ou: 'planche', texte: 'Émince le chou.', aliment: 'chou', morceaux: 16 }, { id: 'piler', ou: 'pilon', texte: 'Pile l\'ail, le gingembre et le piment avec le sel.', pate: .72, dans: { ail: 12, gingembre: 14, piment: 6, sel: 8 } }, { id: 'epices', ou: 'marmite', texte: 'Fais chauffer l\'huile, puis mets le pilé et le safran péi.', mettre: 'epices', duree: 30 }, { id: 'legumes', ou: 'marmite', texte: 'Ajoute les légumes et remue trois minutes.', mettre: 'legumes', duree: 180 }, { id: 'vinaigre', ou: 'marmite', texte: 'Verse le vinaigre et retire du feu.', mettre: 'vinaigre' }] }
  };
  /* ---------- l'image (three.js, WebGLRenderer) ---------- : la peau et la chair sont calculées au point d'origine de l'aliment,
   * donc une coupe, puis une coupe dans la coupe, montrent toujours le vrai dedans : loges de la tomate, couches de l'oignon, cœur de la carotte. */
  var ESPECES = ['tomate', 'oignon', 'ail', 'gingembre', 'piment', 'carotte', 'chou', 'haricot', 'poulet', 'epices'];
  var BRUITS = 'float kh(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}' +
    'float kn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z);}' +
    'float kf(vec3 p){return kn(p)*.5+kn(p*2.03+7.)*.28+kn(p*4.1+3.)*.15+kn(p*8.3)*.07;}' +
    'vec2 kg(vec3 p,float d){vec3 i=floor(p),f=fract(p);float m=9.;float q=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z);float h=kh(i+g+d);vec3 o=vec3(h,kh(i+g+d+31.7),kh(i+g+d+57.3));float l=length(g+o-f);if(l<m){m=l;q=h;}}return vec2(m,q);}';
  var MATIERES = [
    /* tomate */ 'if(cap<.5){float g=smoothstep(.12,.3,O.y)*smoothstep(.3,.05,length(O.xz));c=mix(vec3(.62,.028,.014),vec3(.74,.085,.02),kf(O*7.));c=mix(c,vec3(.52,.26,.035),g*.5);r=.2;b=kn(O*90.)*.05;}' +
    'else{float R=length(O*vec3(1.,1.24,1.))/.375;float a=atan(O.z,O.x)+1.1*(kn(O*4.5)-.5)+O.y*.8;float s=abs(sin(a*2.5+.4));float n=kf(O*18.);float mur=smoothstep(.76,.8,R+n*.05-.025);float coeur=1.-smoothstep(.2,.3,R+n*.12);float cloison=1.-smoothstep(.1,.2,s*R*1.15+n*.05);float chair=max(max(mur,coeur),cloison);' +
    'vec3 ch=mix(vec3(.66,.11,.05),vec3(.78,.27,.15),coeur*.8+n*.25);vec3 gel=mix(vec3(.5,.07,.012),vec3(.62,.2,.03),kf(O*26.));vec2 gr=kg(O*17.,2.);float gn=(1.-chair)*smoothstep(.3,.24,gr.x)*step(.45,gr.y);gel=mix(gel,vec3(.78,.62,.3),gn);c=mix(gel,ch,chair);c=mix(c,vec3(.6,.03,.012),smoothstep(.955,.975,R));r=mix(.12,.34,chair);b=chair*.25+gn*.3+kn(O*70.)*.1;}',
    /* oignon */ 'float R=length(O*vec3(1.,1.12,1.)-vec3(0.,.02,0.))/.385;float a=atan(O.z,O.x);if(cap<.5){float v=pow(abs(sin(a*15.+kn(O*6.)*1.5)),14.);c=mix(vec3(.6,.53,.33),vec3(.5,.46,.24),v*.6+kf(O*5.)*.4);c=mix(c,vec3(.6,.62,.32),smoothstep(.22,.42,O.y)*.6);r=.26;b=v*.15;}' +
    'else{float w=R*7.2+(kn(O*5.)-.5)*.7;float f=fract(w);float fw=fwidth(w);float m=(1.-smoothstep(.02,.09+fw*1.6,min(f,1.-f)))*(1.-smoothstep(.25,.8,fw)*.6);c=mix(vec3(.63,.6,.43),vec3(.55,.55,.34),f*.6+kn(O*40.)*.12);c=mix(c,vec3(.44,.46,.24),m*.75);c=mix(c,vec3(.62,.68,.34),smoothstep(.24,.05,R)*.7);r=.2+m*.2;b=-m*.12+kn(O*vec3(22.,6.,22.))*.12;}',
    /* ail */ 'c=mix(vec3(.62,.54,.36),vec3(.52,.43,.24),kf(O*14.)*.6);if(cap>.5){float R=length(O.xz)/.1;c=mix(c,vec3(.72,.76,.42),smoothstep(.3,.1,R)*.6);}r=.34;b=kn(O*50.)*.1;',
    /* gingembre */ 'if(cap<.5){float a=fract(O.x*13.+kn(O*6.)*1.4);float an=smoothstep(.12,0.,a);c=mix(vec3(.5,.34,.17),vec3(.36,.22,.1),kf(O*16.));c=mix(c,vec3(.24,.14,.07),an*.7);r=.72;b=kf(O*30.)*.5-an*.4;}else{vec2 g=kg(O*42.,1.);c=mix(vec3(.72,.56,.2),vec3(.6,.44,.13),kf(O*20.));c=mix(c,vec3(.42,.3,.08),smoothstep(.24,.1,g.x)*.6);r=.36;b=-smoothstep(.24,.1,g.x)*.3;}',
    /* piment */ 'if(cap<.5){c=mix(vec3(.6,.012,.01),vec3(.72,.05,.012),kf(O*12.));r=.16;b=kn(O*30.)*.06;}else{vec2 g=kg(O*46.,4.);c=mix(vec3(.74,.18,.07),vec3(.8,.66,.36),smoothstep(.42,.3,g.x));r=.3;b=smoothstep(.4,.3,g.x)*.5;}',
    /* carotte */ 'float R=length(O.yz-vec2(.03*sin((O.x/1.75+.5)*4.),.035*sin((O.x/1.75+.5)*3.+1.)))/(.175*(1.-.72*(O.x/1.75+.5)));if(cap<.5){float l=smoothstep(.72,.8,kn(vec3(O.x*46.,atan(O.z,O.y)*2.,3.)));c=mix(vec3(.72,.2,.018),vec3(.62,.13,.01),kf(O*vec3(20.,6.,6.)));c=mix(c,vec3(.42,.1,.012),l*.55);r=.44;b=-l*.5+kn(O*vec3(80.,10.,10.))*.2;}' +
    'else{float a=atan(O.z,O.y);float ray=pow(abs(sin(a*13.+kn(O*9.)*2.)),6.);float co=smoothstep(.52,.44,R+kn(O*24.)*.06);c=mix(vec3(.74,.2,.02),vec3(.8,.34,.05),co);c=mix(c,vec3(.84,.42,.09),smoothstep(.06,.0,abs(R-.5))*.6);c=mix(c,c*.8,ray*.4*(1.-co));r=.3;b=ray*.15;}',
    /* chou */ 'float R=length(O*vec3(1.,1.22,1.))/.76;float a=atan(O.z,O.x);if(cap<.5){float ne=pow(1.-abs(sin(a*2.5+O.y*1.6)),18.);float n2=pow(1.-abs(sin(a*14.+O.y*13.+kn(O*5.)*3.)),10.);c=mix(vec3(.3,.46,.13),vec3(.45,.58,.24),kf(O*5.));c=mix(c,vec3(.62,.67,.45),clamp(ne+n2*.4,0.,1.));r=.38;b=ne*.8+n2*.3+kf(O*16.)*.3;}' +
    'else{float w=R*11.+(kf(O*3.4)-.5)*7.*R+(kn(O*13.)-.5)*.6;float f=fract(w);float fw=fwidth(w)+.02;float vide=(1.-smoothstep(.03,.13+fw*1.5,min(f,1.-f)))*(1.-smoothstep(.3,.9,fw)*.6)*smoothstep(.12,.3,R)*(.45+.55*kn(O*9.));c=mix(vec3(.6,.64,.4),vec3(.42,.55,.19),R*R*.9+f*.2);c=mix(c,vec3(.17,.27,.06),vide*.9);float tr=smoothstep(.2,.14,length(O.xz)+max(0.,O.y)*.4);c=mix(c,vec3(.64,.64,.45),tr);r=.34;b=-vide*(1.-tr)*.2;}',
    /* haricot */ 'if(cap<.5){c=mix(vec3(.1,.27,.035),vec3(.17,.36,.06),kf(O*vec3(9.,30.,30.)));r=.36;b=kn(O*vec3(20.,60.,60.))*.12;}else{c=mix(vec3(.4,.56,.18),vec3(.62,.72,.38),smoothstep(.025,.01,length(O.yz-vec2(.1*O.x*O.x*1.4,0.))));r=.3;}',
    /* poulet */ 'vec2 pr=kg(O*34.,3.);float po=smoothstep(.36,.12,pr.x)*step(.35,pr.y);float ta=kf(O*3.4);float pl=kf(O*vec3(3.,9.,9.)+2.);if(cap<.5){c=mix(vec3(.66,.38,.23),vec3(.7,.48,.25),ta);c=mix(c,vec3(.62,.2,.14),smoothstep(.52,.72,kf(O*4.+9.))*.6);r=.36;b=po*.16+pl*1.3;}else{c=mix(vec3(.6,.16,.12),vec3(.7,.3,.23),kn(O*vec3(40.,9.,40.)));r=.3;b=kn(O*vec3(50.,8.,50.))*.4;}' +
    'c=mix(c,mix(vec3(.6,.44,.27),vec3(.5,.33,.18),ta)*(.82+.3*pl),uCuit*.94);',
    /* épices pilées */ 'c=mix(vec3(.62,.5,.2),vec3(.44,.32,.1),kf(O*30.));vec2 g=kg(O*34.,6.);c=mix(c,vec3(.78,.72,.5),smoothstep(.3,.2,g.x)*step(.6,g.y));c=mix(c,vec3(.6,.05,.02),smoothstep(.34,.2,g.x)*step(g.y,uRouge));r=.42;b=kf(O*38.)*1.2;'
  ];
  function matiere(T, id, o) {
    o = o || {}; var e = ESPECES.indexOf(id); if (e < 0) e = 0; var m = new T.MeshPhysicalMaterial({ roughness: .4, specularIntensity: .62 }), U = { uBrun: { value: 0 }, uCuit: { value: 0 }, uJaune: { value: 0 }, uSauce: { value: 0 }, uRouge: { value: o.rouge == null ? 0 : o.rouge }, uTeinte: { value: new T.Color(.5, .16, .03) }, uMouille: { value: .35 } };
    m.customProgramCacheKey = function () { return 'kwfx-cuisson-' + e; }; m.userData.u = U; m.side = T.DoubleSide;
    m.onBeforeCompile = function (s) {
      Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aO;attribute float aCap;varying vec3 vO;varying float vCap;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=aO;vCap=aCap;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;varying float vCap;uniform float uBrun,uCuit,uJaune,uSauce,uRouge,uMouille;uniform vec3 uTeinte;float kR,kB;' + BRUITS +
        'vec3 kwChair(vec3 O,float cap){vec3 c=vec3(.5);float r=.5,b=0.;' + MATIERES[e] +
        /* ce que la marmite fait à la matière : le safran péi, le roux, puis le brûlé, par taches */
        'float n=kf(O*6.+4.)+.35*(kn(O*22.)-.5);float br=clamp(uBrun*(.55+n*.95),0.,2.6);c=mix(c,c*vec3(1.08,.74,.16)+vec3(.05,.022,0.),uJaune*(.55+.45*n));c=mix(c,vec3(.47,.17,.024),smoothstep(.1,.75,br)*.88);c=mix(c,vec3(.2,.052,.011),smoothstep(.6,1.35,br)*.88);c=mix(c,vec3(.018,.012,.01),smoothstep(1.5,2.2,br));c=mix(c,uTeinte,uSauce*(.35+.3*n));r=mix(r,.24,uSauce*.6);r=mix(r,.62,smoothstep(1.4,2.,br));kR=r;kB=b;return c;}')
        .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=kwChair(vO,vCap);')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(kR-uMouille*.12,.16,1.);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);vec3 r1=cross(py,normal),r2=cross(normal,px);float dt=dot(px,r1);vec3 g=sign(dt)*(dFdx(kB)*r1+dFdy(kB)*r2);normal=normalize(abs(dt)*normal-g*.011);}');
    };
    return m;
  }
  /* un solide <-> une géométrie three.js, recentrée sur le morceau (le centre rendu sert au corps physique) */
  function solideDe(geo) { var g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal, p = [], n = []; for (var i = 0; i < P.count; i++) { p.push(P.getX(i), P.getY(i), P.getZ(i)); n.push(N.getX(i), N.getY(i), N.getZ(i)); } return depuis(p, n); }
  function geometrie(T, s, centre) {
    var c = centre || [0, 0, 0], p = new Float32Array(s.p.length), k = new Float32Array(s.p.length / 3); for (var i = 0; i < p.length; i++) p[i] = s.p[i] - c[i % 3]; for (i = 0; i < k.length; i++) k[i] = s.c[(i / 3) | 0];
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(s.n, 3)); g.setAttribute('aO', new T.BufferAttribute(s.o, 3)); g.setAttribute('aCap', new T.BufferAttribute(k, 1)); g.computeBoundingSphere(); return g;
  }
  /* la sauce : un disque dans la marmite ; ses bulles, sa couleur et son niveau viennent de l'état de la marmite */
  function sauce(T, o) {
    o = Object.assign({ rayon: 1.3, seg: 64 }, o); var g = new T.CircleGeometry(1, o.seg, 0); g = anneaux(T, o.seg, 26); var U = { uT: { value: 0 }, uEb: { value: 0 }, uC: { value: new T.Color() }, uH: { value: 0 }, uOp: { value: 0 }, uThym: { value: 0 } };
    var m = new T.MeshPhysicalMaterial({ roughness: .14, transparent: true, clearcoat: .5, clearcoatRoughness: .12 }); m.customProgramCacheKey = function () { return 'kwfx-cuisson-sauce'; };
    var F = 'uniform float uT,uEb,uH,uOp;uniform vec3 uC;varying vec2 vQ;' + BRUITS + 'float kb(vec2 p){float h=0.;for(int k=0;k<3;k++){float fk=float(k);vec2 q=p*(3.2+fk*2.4)+fk*7.3;vec2 i=floor(q),f=fract(q);for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 g=vec2(x,y);float e=kh(vec3(i+g,fk+3.));float ti=uT*(.8+e*.9)+e*9.;float ph=fract(ti);vec2 o=vec2(kh(vec3(i+g,floor(ti)+.5)),kh(vec3(i+g,floor(ti)+9.5)));float R=.42*smoothstep(0.,.55,ph)*(1.-smoothstep(.9,.96,ph))*step(1.-uEb*.95,e);float d=length(g+.2+o*.6-f);h=max(h,sqrt(max(0.,R*R-d*d))/(3.2+fk*2.4)*1.3);}}return h;}';
    m.onBeforeCompile = function (s) {
      Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + F).replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=position.xz;transformed.y+=(kn(vec3(position.xz*3.,uT*1.6))-.5)*.05*uEb;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + F).replace('#include <map_fragment>', '#include <map_fragment>\nfloat hb=kb(vQ);float n=kf(vec3(vQ*4.,uT*.12));vec2 gt=kg(vec3(vQ*9.,uT*.05),3.);float gras=smoothstep(.34,.28,gt.x)*step(.5,gt.y);diffuseColor.rgb=uC*(.72+.6*n)*(1.+hb*1.1);diffuseColor.rgb=mix(diffuseColor.rgb,uC*vec3(1.7,1.25,.7),gras*.5);diffuseColor.a=uOp*(1.-smoothstep(.97,1.,length(vQ))*.3);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{float e=.012;float h0=kb(vQ)+gras*.006+kn(vec3(vQ*7.,uT*.9))*.012*(1.+uEb*2.);float hx=kb(vQ+vec2(e,0.))+gras*.006+kn(vec3((vQ+vec2(e,0.))*7.,uT*.9))*.012*(1.+uEb*2.);float hz=kb(vQ+vec2(0.,e))+gras*.006+kn(vec3((vQ+vec2(0.,e))*7.,uT*.9))*.012*(1.+uEb*2.);vec3 nn=normalize(vec3(-(hx-h0)/e,1.,-(hz-h0)/e));normal=normalize((viewMatrix*vec4(nn,0.)).xyz);}');
    };
    var me = new T.Mesh(g, m), niveau = 0; me.visible = false; me.renderOrder = 2;
    return { objet: me, niveau: function () { return niveau; }, maj: function (dt, e) {
      /* 6,7 l dans la marmite : le fond est rond, le niveau monte vite puis lentement. Les morceaux prennent de la place. */
      var plein = e.eau + e.huile + e.aliments.reduce(function (a, k) { return a + k.masse * (e.eau > 20 ? .8 : 0); }, 0), y = .055 + Math.pow(plein / 6700, .74) * 1.18; niveau += (y - niveau) * Math.min(1, dt * 2.5); var r = o.rayon * Math.min(1, Math.sqrt(1 - Math.pow(Math.max(0, 1 - niveau / .62), 2)) * .97 + .03);
      U.uT.value += dt * (e.ebullition > .05 ? 1.6 : .5); U.uEb.value += (Math.max(e.ebullition, e.eau < 30 && e.fond > 130 && e.vapeur > 0 ? .55 : 0) - U.uEb.value) * Math.min(1, dt * 1.5); var to = Math.min(1, e.tomate / 260), cu = Math.min(1, e.curcuma / 2.5), ea = Math.min(1, e.eau / 60);
      var c = U.uC.value, base = [.2, .11, .035], h = [.34, .24, .05]; c.setRGB(h[0] * (1 - ea) + ea * (base[0] + to * .2 + cu * .17), h[1] * (1 - ea) + ea * (base[1] + to * -.045 + cu * .075), h[2] * (1 - ea) + ea * (base[2] - to * .015 - cu * .022)); U.uOp.value = Math.min(.96, (e.huile > 0 ? .4 : 0) + ea * .52); me.visible = e.huile > 0 || e.eau > 2; me.position.y = niveau; me.scale.set(r, 1, r);
    } };
  }
  function anneaux(T, n, m) { var p = [0, 0, 0], N = [0, 1, 0], I = []; for (var j = 1; j <= m; j++) for (var k = 0; k < n; k++) { var a = 6.283185307 * k / n, r = j / m; p.push(Math.cos(a) * r, 0, Math.sin(a) * r); N.push(0, 1, 0); } for (k = 0; k < n; k++) I.push(0, 1 + (k + 1) % n, 1 + k); for (j = 0; j < m - 1; j++) for (k = 0; k < n; k++) { var q = 1 + j * n + k, w = 1 + j * n + (k + 1) % n; I.push(q, w, w + n, q, w + n, q + n); } var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; }
  var SAVOIR = { sujet: 'cuisson : couper, piler et cuire à la façon péi', version: VERSION, date: '2026-12-22', moduleNom: 'kwelafe-fx-cuisson.js',
    resume: 'La cuisine péi en calcul pur : un aliment est un solide plein qu\'on tranche par un plan, le pilon range la matière par grosseur, la marmite de fonte d\'aluminium échange sa chaleur avec l\'huile, la sauce et la viande couche par couche. L\'image three.js suit : peau et chair calculées, sauce qui bout, roux.',
    sources: ['Île de La Réunion Tourisme : recette du cari poulet (quantités, ordre, durées, eau à mi-hauteur)', 'Rougail Factory : marmite créole en fonte d\'aluminium, 28 cm, 12,5 cm, 5 mm, 6,7 litres', 'Viné, Flick, Bernuau, Broyart, 2019 (INRAE) : échange de chaleur à la poêle, 512 W/m²/K avec huile, 197 sans huile', 'Albert Jauze, « Le repas à Bourbon du temps de la Compagnie des Indes », Revue historique de l\'océan Indien n° 5, 2009 : cuisine séparée, foyer, trépieds, marmites de fer', 'Île aux épices et Dubocalalassiette : rougail tomate et achards de légumes'],
    quand: 'Un jeu ou un atelier de cuisine en 3D : un aliment qu\'on coupe vraiment, un pilon, une marmite sur le feu.',
    regles: [
      'L\'aliment est plein : la coupe se calcule sur le volume, et la somme des morceaux redonne l\'aliment entier. Le tester sous Node avant l\'image.',
      'Le dedans se calcule au point d\'origine de l\'aliment : une coupe dans une coupe montre encore les loges de la tomate et les couches de l\'oignon.',
      'Le modèle à couper sort de Blender fermé et sans couture (un seul sommet à chaque pôle).',
      'À La Réunion, le pilon est le bol et le kalou est ce qui écrase ; ils sont en basalte.',
      'Le cari dans l\'ordre : dorer la viande, roussir l\'oignon, les épices pilées, la tomate et le thym, puis le safran péi et l\'eau à mi-hauteur.',
      'La couleur suit le brunissement calculé, le niveau et les bulles suivent la sauce calculée : ne jamais peindre une cuisson à la main.',
      'Dire à l\'écran que le temps est accéléré, que les températures sont calculées, et qu\'un poulet se vérifie en vrai au jus clair.',
      'Feu, couteau et huile chaude : rappeler qu\'on cuisine avec un adulte. Ni score, ni minuteur, ni punition dans un atelier.',
      'Les sons ne sont pas dans le module : le labo les demande par un événement (labos/friture, labos/pilon, labos/versement de la sonothèque).'
    ],
    pieges: [
      'Force du foyer, vitesse à laquelle ça roussit et effet d\'un coup de kalou sont des repères : à faire relire par une cuisinière ou un cuisinier de l\'île.',
      'Beaucoup de petits morceaux coûtent cher à la physique : moins de 150 à la fois.',
      'fwidth pour les traits fins (couches de l\'oignon, feuilles du chou), sinon ils se crénellent de loin.',
      'Rien n\'est mesuré sur iPhone ou iPad ; rendu vérifié dans Chromium seulement.'
    ] };
  var API = { version: VERSION, savoir: SAVOIR, regles: function () { return SAVOIR.regles.slice(); }, valeurs: valeurs, depuis: depuis, normales: normales, mesurer: mesurer, trancher: trancher, regularite: regularite, pilon: pilon, marmite: marmite, aliments: ALIM, recettes: recettes, especes: ESPECES, matiere: matiere, geometrie: geometrie, solideDe: solideDe, sauce: sauce };
  G.KwFX_CUISSON = API; if (G.KwFX) G.KwFX.cuisson = API;
  if (G.KwFX_SAVOIRS) { try { G.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
