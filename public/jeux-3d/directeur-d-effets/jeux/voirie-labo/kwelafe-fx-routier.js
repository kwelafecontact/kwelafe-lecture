/* KwFX Routier 1.0 (26 décembre 2026) : l'ingénieur routier du labo Voirie péi.
 *
 * Demande de KWélafé : « des routes agréables, avec les traits bien dessinés, tout le marquage au sol bien réalisé,
 * qui suivent la réalité », après des bosses, des successions de bosses, des raccords de pont mal faits et des lignes absentes.
 * Une vraie route n'est pas posée sur le terrain : elle est dessinée. Son profil en long enchaîne des pentes droites
 * et des raccords paraboliques de grand rayon ; le terrain est taillé (déblai) ou rapporté (remblai) pour la porter.
 * Ce module fait ce travail d'après un cahier des charges écrit (CDC), avec la source de chaque valeur.
 *
 * Tout est du calcul pur (aucun rendu, aucun réseau) : il se teste sous Node.
 *
 *   KwFX_ROUTIER.CDC                         cahier des charges : valeurs, unité, source, niveau (source, calcul, repère)
 *   KwFX_ROUTIER.categorie(nom | { V })      règles de profil en long pour une catégorie (desserte, urbaine, R2, R1) ou une vitesse
 *   KwFX_ROUTIER.profil(S, G, options)       profil en long dessiné à partir du terrain relevé : { Y, stats }
 *        S : distances le long de l'axe (m, croissantes), G : altitudes du terrain sous l'axe (m)
 *        options : categorie, tol (m, nombre ou tableau : écart permis au terrain), fixes [{ i, y, pente? }], iter
 *   KwFX_ROUTIER.audit(S, Y, options)        bosses, successions de bosses, marches, pente maximale, rayon minimal
 *   KwFX_ROUTIER.raccordPont(h0, options)    chaussée d'approche d'un pont : longueur et forme (pente et rayon tenus)
 *   KwFX_ROUTIER.marquage(rue)               lignes à peindre selon l'IISR (7e partie) pour une rue décrite par ses attributs
 *   KwFX_ROUTIER.tracer(X, Z, S, rue, options) segments de peinture le long d'un axe, trous de la photo seulement si options.couvert
 *   KwFX_ROUTIER.couverture(X, Z, S, couvert, options) part de l'axe où la photo montre déjà une ligne (0 à 1) : une rue sans aucune ligne
 *        sur la photo n'en a sans doute pas en vrai, on n'y peint rien (sauf une rue principale)
 *   KwFX_ROUTIER.structure(trafic)           les couches d'une chaussée, de la plate-forme au roulement
 *
 * Niveaux : « source » (valeur lue dans le texte cité), « calcul » (déduite d'une source par une formule écrite ici),
 * « repère » (valeur courante du métier, sans texte national trouvé : à faire valider). Toute ligne peinte par règle
 * là où la photo aérienne n'en montre pas est de niveau C : la dire déduite du cahier des charges, jamais relevée.
 */
(function (global) {
  'use strict';
  var VERSION = '1.0';
  var IISR = 'Instruction interministérielle sur la signalisation routière, 7e partie « Marques sur chaussée », version consolidée du 4 avril 2025 (Cerema)';
  var ARP = 'Cerema, « Aménagement des routes principales », édition août 2022 (chapitres 3 et 4, tableaux 8, 11 et 12)';
  var VIS = 'Cerema, « Conception des routes et autoroutes. Révision des règles sur la visibilité et sur les rayons en angle saillant du profil en long », octobre 2018';
  var CHAUSSEE = 'Cours de dimensionnement des chaussées (méthode française, catalogue Sétra-LCPC) : couches de forme, fondation, base, roulement';

  var CDC = {
    sources: { IISR: IISR, ARP: ARP, VIS: VIS, CHAUSSEE: CHAUSSEE },
    marquage: {
      unite: { autoroute: { v: 0.075, u: 'm', n: 'source', s: IISR + ', art. 113-1 C' }, grande: { v: 0.06, u: 'm', n: 'source', s: IISR + ', art. 113-1 C' },
        autre: { v: 0.05, u: 'm', n: 'source', s: IISR + ', art. 113-1 C' }, cyclable: { v: 0.03, u: 'm', n: 'source', s: IISR + ', art. 113-1 C' } },
      largeurs: { axe: { v: 2, u: 'u', n: 'source', s: IISR + ', art. 113-2' }, rive: { v: 3, u: 'u', n: 'source', s: IISR + ', art. 113-2 (T2, T\'3)' },
        stop: { v: 0.50, u: 'm', n: 'source', s: IISR + ', art. 113-2' }, cedez: { v: 0.50, u: 'm', n: 'source', s: IISR + ', art. 113-2 (T\'2)' },
        feux: { v: 0.15, u: 'm', n: 'source', s: IISR + ', art. 113-2' } },
      modulations: { T1: { trait: 3, vide: 10, n: 'source', s: IISR + ', art. 113-1 B' }, "T'1": { trait: 1.5, vide: 5, n: 'source', s: IISR + ', art. 113-1 B' },
        T2: { trait: 3, vide: 3.5, n: 'source', s: IISR + ', art. 113-1 B' }, T3: { trait: 3, vide: 1.33, n: 'source', s: IISR + ', art. 113-1 B' },
        "T'2": { trait: 0.5, vide: 0.5, n: 'source', s: IISR + ', art. 113-1 B (lignes transversales)' } },
      seuilAxe: { v: 5.20, u: 'm', n: 'source', s: IISR + ', art. 114 : sous 5,20 m de chaussée, pas de ligne axiale' },
      passage: { bande: 0.50, vide: [0.50, 0.80], longueurVille: 2.50, n: 'source', s: IISR + ', art. 118' },
      visibilite: { v: [[40, 40], [60, 90], [80, 160], [100, 250]], u: 'km/h → m', n: 'source', s: IISR + ', art. 115-1 : sous cette distance de visibilité, ligne continue' },
      couleurs: { blanc: 'marquage général', jaune: 'arrêt ou stationnement interdit, arrêt de bus, marquage temporaire', n: 'source', s: IISR + ', art. 113-1 A' }
    },
    profil: {
      R1: { V: 90, pmax: 0.06, Rs: 3100, Rr: 2100, n: 'source', s: ARP + ', tableau 12' },
      R2: { V: 80, pmax: 0.07, Rs: 1300, Rr: 1300, n: 'source', s: ARP + ', tableau 12 (relief difficile)' },
      urbaine: { V: 50, pmax: 0.10, n: 'calcul', s: 'rayons de R2 rapportés au carré de la vitesse (R ∝ V²) ; pente : repère du métier pour une rue de ville' },
      desserte: { V: 30, pmax: 0.15, n: 'calcul', s: 'rayons de R2 rapportés au carré de la vitesse ; pente : repère, les rues des pentes de l\'île dépassent souvent 12 %' }
    },
    travers: {
      toit: { v: 0.025, u: 'm/m', n: 'source', s: ARP + ', section 4 : chaussée en toit, 2,5 % par sens' },
      deversMax: { v: 0.07, u: 'm/m', n: 'source', s: ARP + ' : dévers de 2,5 % à 7 % selon 1/R' },
      penteMin: { v: 0.01, u: 'm/m', n: 'source', s: ARP + ', section 1.3 : pente résultante d\'au moins 1 % pour l\'écoulement de l\'eau' },
      trottoir: { v: 0.02, u: 'm/m', n: 'repère', s: 'pente courante d\'un trottoir vers le caniveau' },
      bordure: { v: 0.14, u: 'm', n: 'repère', s: 'hauteur vue courante d\'une bordure de trottoir' }
    },
    ouvrage: {
      gabarit: { v: 4.30, u: 'm', n: 'source', s: ARP + ', section 7 : hauteur libre minimale sous un ouvrage (4,50 m sur itinéraire à grand gabarit)' },
      section: { n: 'source', s: ARP + ', section 7 : sur un ouvrage courant, voies et accotements de la section courante sont conservés' },
      raccord: { n: 'calcul', s: 'la chaussée d\'approche quitte le tablier à sa pente et rejoint le terrain par deux raccords paraboliques (pente et rayon de la catégorie)' }
    }
  };

  // ---------- catégories de profil en long
  function rayonsPour(V) { var k = (V / 80) * (V / 80); return { Rs: Math.round(1300 * k), Rr: Math.round(1300 * k) }; }
  function categorie(c) {
    var P = CDC.profil, o;
    if (c && typeof c === 'object') { var r = rayonsPour(c.V || 50); o = { nom: 'V' + (c.V || 50), V: c.V || 50, pmax: c.pmax || (c.V >= 80 ? 0.07 : c.V >= 50 ? 0.10 : 0.15), Rs: c.Rs || r.Rs, Rr: c.Rr || r.Rr, niveau: 'calcul' }; return o; }
    var d = P[c] || P.urbaine;
    if (d.Rs) return { nom: c, V: d.V, pmax: d.pmax, Rs: d.Rs, Rr: d.Rr, niveau: d.n, source: d.s };
    var q = rayonsPour(d.V);
    return { nom: c in P ? c : 'urbaine', V: d.V, pmax: d.pmax, Rs: q.Rs, Rr: q.Rr, niveau: d.n, source: d.s };
  }

  // ---------- profil en long
  // Projection alternée : tension (une route va droit), puis les contraintes une à une, au plus près (moindre déplacement) :
  // courbure en angle saillant et rentrant, pente, écart au terrain, points tenus (pont, carrefour). Le terrain ne sert
  // qu'à borner l'écart : ses creux et ses bosses de quelques mètres ne passent pas dans la chaussée.
  function profil(S, G, o) {
    o = o || {};
    var n = S.length, c = categorie(o.categorie || 'urbaine'), i, it;
    var Y = new Float64Array(n), tol = new Float64Array(n), fix = new Int8Array(n), fy = new Float64Array(n);
    for (i = 0; i < n; i++) { Y[i] = G[i]; tol[i] = typeof o.tol === 'number' ? o.tol : (o.tol && o.tol[i] != null ? o.tol[i] : 1.0); }
    (o.fixes || []).forEach(function (f) { if (f.i >= 0 && f.i < n) { fix[f.i] = 1; fy[f.i] = f.y; Y[f.i] = f.y; } });
    if (n < 3) return { Y: Y, stats: { n: n, iter: 0, categorie: c.nom } };
    // départ : médiane sur 5 points (un point aberrant du relief ne tire pas la route), puis moyenne glissante sur 20 m :
    // c'est vers ce terrain lissé, jamais vers le relief brut, que la chaussée est rappelée
    var Md = new Float64Array(n), M = new Float64Array(n), lis = o.lissage || 20;
    for (i = 0; i < n; i++) { var w = []; for (var j = Math.max(0, i - 2); j <= Math.min(n - 1, i + 2); j++) w.push(G[j]); w.sort(function (a, b) { return a - b; }); Md[i] = w[w.length >> 1]; }
    for (i = 0; i < n; i++) { var sa = 0, sw = 0; for (j = i; j >= 0 && S[i] - S[j] <= lis; j--) { var q = 1 - (S[i] - S[j]) / lis; sa += q * Md[j]; sw += q; } for (j = i + 1; j < n && S[j] - S[i] <= lis; j++) { q = 1 - (S[j] - S[i]) / lis; sa += q * Md[j]; sw += q; } M[i] = fix[i] ? fy[i] : sa / sw; Y[i] = M[i]; }
    var ks = -1 / c.Rs, kr = 1 / c.Rr, pm = c.pmax, N = o.iter || Math.min(900, 120 + n * 3), tir = o.tirage == null ? 0.01 : o.tirage, N2 = Math.round(N * 0.3);
    for (it = 0; it < N + N2; it++) {
      var libre = it < N; // les derniers tours : seulement les contraintes, plus de tension ni de rappel
      // 1. tension (Laplacien pondéré par l'espacement) et léger rappel vers le terrain médian
      for (i = 1; i < n - 1; i++) {
        if (fix[i]) continue;
        var h1 = S[i] - S[i - 1] || 1e-6, h2 = S[i + 1] - S[i] || 1e-6;
        var lin = Y[i - 1] + (Y[i + 1] - Y[i - 1]) * h1 / (h1 + h2);
        if (libre) Y[i] += 0.5 * (lin - Y[i]) + tir * (M[i] - Y[i]);
      }
      // 2. écart au terrain
      for (i = 0; i < n; i++) { if (fix[i]) continue; if (Y[i] > G[i] + tol[i]) Y[i] = G[i] + tol[i]; else if (Y[i] < G[i] - tol[i]) Y[i] = G[i] - tol[i]; }
      // 3. pente
      for (i = 1; i < n; i++) {
        var h = S[i] - S[i - 1] || 1e-6, p = (Y[i] - Y[i - 1]) / h, ex = p > pm ? (p - pm) * h : p < -pm ? (p + pm) * h : 0;
        if (!ex) continue;
        if (fix[i] && fix[i - 1]) continue;
        if (fix[i]) Y[i - 1] += ex; else if (fix[i - 1]) Y[i] -= ex; else { Y[i] -= ex / 2; Y[i - 1] += ex / 2; }
      }
      // 4. courbure (après l'écart : la chaussée reste lisse, quitte à s'écarter de quelques centimètres de plus) : angle saillant (bosse) au plus 1/Rs, angle rentrant (creux) au plus 1/Rr
      for (i = 1; i < n - 1; i++) {
        var a = S[i] - S[i - 1] || 1e-6, b = S[i + 1] - S[i] || 1e-6, m = (a + b) / 2;
        var dp = (Y[i + 1] - Y[i]) / b - (Y[i] - Y[i - 1]) / a, k = dp / m, e = 0;
        if (k > kr) e = (k - kr) * m; else if (k < ks) e = (k - ks) * m;
        if (!e) continue;
        var g0 = fix[i - 1] ? 0 : -1 / a, g1 = fix[i] ? 0 : (1 / a + 1 / b), g2 = fix[i + 1] ? 0 : -1 / b, nn = g0 * g0 + g1 * g1 + g2 * g2;
        if (!nn) continue;
        var l = e / nn; Y[i - 1] += l * g0; Y[i] += l * g1; Y[i + 1] += l * g2;
      }
      // 5. points tenus (en dernier : ils gagnent)
      for (i = 0; i < n; i++) if (fix[i]) Y[i] = fy[i];
    }
    var A = audit(S, Y, { categorie: c }), A0 = audit(S, G, { categorie: c }), dmax = 0, dmoy = 0;
    for (i = 0; i < n; i++) { var d = Math.abs(Y[i] - G[i]); dmax = Math.max(dmax, d); dmoy += d / n; }
    return { Y: Y, stats: { n: n, iter: N + N2, categorie: c.nom, avant: A0, apres: A, ecartMax: +dmax.toFixed(3), ecartMoyen: +dmoy.toFixed(3) } };
  }

  // ---------- contrôle d'un profil
  // bosse : un point qui s'écarte de plus de 8 cm de la corde tirée 6 m avant et 6 m après, en sommet ou en creux (ce qu'on sent en voiture et
  // qu'on voit au ras du sol) ; succession : deux bosses à moins de 30 m ; marche : plus de 15 cm de dénivelé sur 1 m au-delà de la pente permise ;
  // rayonMin : plus petit rayon du profil (m), pour comparer à ceux de la catégorie.
  function audit(S, Y, o) {
    o = o || {}; var c = o.categorie && o.categorie.Rs ? o.categorie : categorie(o.categorie || 'urbaine');
    var n = S.length, demi = o.demi || 6, seuil = o.seuil || 0.08, bosses = 0, succ = 0, derniere = -1e9, pmax = 0, rmin = Infinity, marche = 0, i, a = 0, b = 0;
    for (i = 1; i < n; i++) { var h = S[i] - S[i - 1] || 1e-6, p = Math.abs(Y[i] - Y[i - 1]) / h; pmax = Math.max(pmax, p); if (h <= 3 && Math.abs(Y[i] - Y[i - 1]) - c.pmax * h > 0.15 * h) marche++; }
    for (i = 1; i < n - 1; i++) { var u = S[i] - S[i - 1] || 1e-6, v = S[i + 1] - S[i] || 1e-6, k = ((Y[i + 1] - Y[i]) / v - (Y[i] - Y[i - 1]) / u) / ((u + v) / 2); if (k) rmin = Math.min(rmin, 1 / Math.abs(k)); }
    var enB = false;
    for (i = 0; i < n; i++) {
      while (a < i && S[i] - S[a + 1] >= demi) a++;
      while (b < n - 1 && S[b] - S[i] < demi) b++;
      if (S[i] - S[a] < demi * 0.8 || S[b] - S[i] < demi * 0.8) { enB = false; continue; }
      var f = (S[i] - S[a]) / (S[b] - S[a]), corde = Y[a] + (Y[b] - Y[a]) * f, d = Y[i] - corde, hors = Math.abs(d) > seuil;
      if (hors && !enB) { bosses++; if (S[i] - derniere < 30) succ++; }
      if (hors) derniere = S[i];
      enB = hors;
    }
    return { bosses: bosses, successions: succ, marches: marche, penteMax: +(pmax * 100).toFixed(1), rayonMin: rmin === Infinity ? null : Math.round(rmin) };
  }

  // ---------- raccord d'un pont
  // h0 : hauteur du bout du tablier au-dessus du terrain d'approche (m). La chaussée d'approche descend au plus à pmax,
  // avec un rayon d'au moins Rr à la jonction avec le terrain et Rs au bout du tablier : une courbe en S (deux paraboles).
  function raccordPont(h0, o) {
    o = o || {}; var c = categorie(o.categorie || 'urbaine'), pm = o.pmax || c.pmax, R = o.rayon || Math.min(c.Rs, c.Rr), h = Math.abs(h0);
    // S symétrique : deux paraboles de rayon R, une pente droite au milieu si besoin
    var Lp = R * pm, hc = 2 * (Lp * Lp / (2 * R)); // longueur d'une parabole pour atteindre pm, et dénivelé des deux paraboles
    var L, forme;
    if (h <= hc) { var lp = Math.sqrt(h * R); L = 2 * lp; forme = function (s) { s = Math.max(0, Math.min(L, s)); return s < lp ? h - s * s / (2 * R) : (L - s) * (L - s) / (2 * R); }; }
    else { var ld = (h - hc) / pm; L = 2 * Lp + ld; forme = function (s) { s = Math.max(0, Math.min(L, s)); if (s < Lp) return h - s * s / (2 * R); if (s < Lp + ld) return h - Lp * Lp / (2 * R) - (s - Lp) * pm; var t = L - s; return t * t / (2 * R); }; }
    return { longueur: L, hauteur: h, pente: pm, rayon: R, f: function (s) { return Math.sign(h0 || 1) * forme(s); } };
  }

  // ---------- marquage selon l'IISR
  // rue : { largeur (m), sens: 0 double sens, 1 sens unique, voies, agglomeration (vrai par défaut), V (km/h), cyclable }
  function marquage(rue) {
    rue = rue || {}; var M = CDC.marquage, w = rue.largeur || 0, agg = rue.agglomeration !== false, V = rue.V || (agg ? 50 : 80);
    var u = V >= 110 ? M.unite.autoroute.v : (rue.grande ? M.unite.grande.v : M.unite.autre.v), L = [];
    var voies = rue.voies || (rue.sens ? 1 : (w >= 5.2 ? 2 : 1)); // sens unique : une voie, sauf si le relevé en donne plus (une rue large garde souvent du stationnement)
    var mod = agg ? "T'1" : 'T1';
    if (!rue.sens && w >= M.seuilAxe.v) L.push({ role: 'axe', decalage: 0, largeur: 2 * u, modulation: mod, trait: M.modulations[mod].trait, vide: M.modulations[mod].vide, s: M.modulations[mod].s });
    if (rue.sens && voies >= 2) for (var q = 1; q < voies; q++) L.push({ role: 'voies', decalage: -w / 2 + q * w / voies, largeur: 2 * u, modulation: mod, trait: M.modulations[mod].trait, vide: M.modulations[mod].vide, s: M.modulations[mod].s });
    if (!agg && w >= 6) for (var sg = -1; sg <= 1; sg += 2) L.push({ role: 'rive', decalage: sg * (w / 2 - 0.25), largeur: 3 * u, modulation: 'T2', trait: 3, vide: 3.5, s: M.modulations.T2.s });
    return { lignes: L, unite: u, voies: voies, V: V, visibiliteMin: visibilite(V), niveau: 'C', note: 'Déduit du cahier des charges (IISR), pas lu sur une photo.' };
  }
  function visibilite(V) { var t = CDC.marquage.visibilite.v; if (V <= t[0][0]) return t[0][1]; for (var i = 1; i < t.length; i++) if (V <= t[i][0]) { var a = t[i - 1], b = t[i], f = (V - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * f; } return t[t.length - 1][1]; }

  // Segments de peinture le long d'un axe (X, Z, S dans la même unité ; options.echelle : mètres par unité, 1000 pour une scène en km).
  // options.couvert(x, z, ax, az) -> vrai si la photo aérienne montre déjà une ligne à cet endroit : on n'y peint rien.
  // options.arretDebut / arretFin (m) : la ligne s'arrête avant un carrefour ; options.degagement (m) : obstacle au bord intérieur d'un virage.
  function tracer(X, Z, S, rue, o) {
    o = o || {}; var k = o.echelle || 1, spec = marquage(rue), out = [], n = X.length;
    if (n < 2) return { segments: out, spec: spec, continues: 0 };
    var Ltot = (S[n - 1] - S[0]) * k, a0 = o.arretDebut || 0, a1 = o.arretFin || 0, deg = o.degagement == null ? 4 : o.degagement, Dmin = spec.visibiliteMin, cont = 0;
    var at = function (s) { // position et direction à la distance s (m)
      var u = S[0] + s / k, j = 1; while (j < n - 1 && S[j] < u) j++;
      var l = S[j] - S[j - 1] || 1e-12, f = Math.max(0, Math.min(1, (u - S[j - 1]) / l)), dx = X[j] - X[j - 1], dz = Z[j] - Z[j - 1], dl = Math.hypot(dx, dz) || 1e-12;
      return [X[j - 1] + dx * f, Z[j - 1] + dz * f, dx / dl, dz / dl];
    };
    var rayon = function (s) { // rayon en plan autour de s, sur ±25 m (le bruit du tracé ne fait pas de faux virages)
      var A = at(Math.max(0, s - 25)), B = at(Math.min(Ltot, s + 25)), ang = Math.abs(Math.atan2(A[2] * B[3] - A[3] * B[2], A[2] * B[2] + A[3] * B[3]));
      var d = (Math.min(Ltot, s + 25) - Math.max(0, s - 25)); return ang < 1e-4 ? Infinity : d / ang;
    };
    spec.lignes.forEach(function (Li) {
      var s = a0 + 0.5, pas = Li.trait + Li.vide;
      while (s < Ltot - a1) {
        var Rp = rayon(s), Dv = Rp === Infinity ? Infinity : Math.sqrt(8 * Rp * deg), plein = Dv < Dmin; // visibilité dans un virage (corde) : en dessous, ligne continue
        var lg = plein ? Math.min(2, Ltot - a1 - s) : Math.min(Li.trait, Ltot - a1 - s);
        if (lg > 0.2) {
          var P = at(s), Q = at(s + lg), ox = -P[3] * Li.decalage / k, oz = P[2] * Li.decalage / k, qx = -Q[3] * Li.decalage / k, qz = Q[2] * Li.decalage / k;
          var x1 = P[0] + ox, z1 = P[1] + oz, x2 = Q[0] + qx, z2 = Q[1] + qz, mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
          if (!(o.couvert && o.couvert(mx, mz, P[2], P[3]))) { out.push([x1, z1, x2, z2, Li.largeur / k, Li.role, plein ? 1 : 0]); if (plein) cont++; }
        }
        s += plein ? 2 : pas;
      }
    });
    return { segments: out, spec: spec, continues: cont };
  }

  function couverture(X, Z, S, couvert, o) {
    o = o || {}; var k = o.echelle || 1, n = X.length, pas = (o.pas || 4) / k, vu = 0, tot = 0, j = 1;
    if (n < 2) return 0;
    for (var u = S[0] + pas / 2; u < S[n - 1]; u += pas) {
      while (j < n - 1 && S[j] < u) j++;
      var l = S[j] - S[j - 1] || 1e-12, f = (u - S[j - 1]) / l, dx = X[j] - X[j - 1], dz = Z[j] - Z[j - 1], dl = Math.hypot(dx, dz) || 1e-12;
      tot++; if (couvert(X[j - 1] + dx * f, Z[j - 1] + dz * f, dx / dl, dz / dl)) vu++;
    }
    return tot ? vu / tot : 0;
  }

  // ---------- les couches d'une chaussée (de bas en haut)
  function structure(trafic) {
    var fort = trafic === 'fort';
    return { niveau: 'repère', source: CHAUSSEE, couches: [
      { nom: 'sol support (plate-forme)', role: 'le terrain naturel, terrassé et compacté ; sa portance (PF1 à PF4) fixe l\'épaisseur du reste' },
      { nom: 'couche de forme', ep: [0.40, 0.70], role: 'sol traité ou rapporté qui régularise et porte le chantier' },
      { nom: 'couche de fondation', ep: fort ? [0.20, 0.30] : [0.15, 0.25], role: 'grave non traitée ou traitée : répartit les charges' },
      { nom: 'couche de base', ep: [0.10, 0.25], role: 'grave-bitume ou grave traitée : reprend les efforts du trafic' },
      { nom: 'couche de roulement', ep: fort ? [0.06, 0.08] : [0.04, 0.06], role: 'béton bitumineux (BBSG) : étanche, adhérent, en toit à 2,5 % pour que l\'eau parte' },
      { nom: 'marquage', ep: [0.001, 0.003], role: 'peinture ou produit thermocollé blanc, rétroréfléchissant (billes de verre)' }
    ] };
  }

  var SAVOIR = {
    sujet: 'routier : l\'ingénieur routier (profil en long, raccords de ponts, marquage)', version: VERSION, date: '2026-12-26', moduleNom: 'kwelafe-fx-routier.js',
    resume: 'Une route se dessine, elle ne se pose pas sur le terrain : pentes droites et raccords paraboliques de grand rayon, terrain taillé ou rapporté pour la porter, raccord en S au bout d\'un pont, marquage au sol selon l\'IISR (largeur unité, modulations T1, T\'1, T2, T3, ligne continue quand la visibilité manque).',
    quand: ['rue ou route posée sur un relief relevé (laser, maille de quelques mètres)', 'chaussée qui arrive sur un pont', 'lignes de marquage absentes de la photo aérienne'],
    regles: [
      'Ne jamais poser une chaussée directement sur le relief : passer par profil(S, G), qui tient la pente et les rayons de la catégorie et borne l\'écart au terrain (tol).',
      'Près d\'un bâtiment, une tolérance faible (30 cm environ) : le pied des façades ne doit pas sortir de terre ni s\'enfoncer.',
      'Un carrefour et le bout d\'un pont sont des points tenus (fixes) : toutes les rues qui s\'y rejoignent y prennent la même hauteur.',
      'La chaussée d\'approche d\'un pont suit raccordPont : courbe en S, jamais une rampe droite qui fait un angle avec le tablier et avec la rue.',
      'Ligne relevée sur la photo d\'abord ; une ligne peinte par règle (tracer) seulement dans les trous de la photo, et la dire déduite du cahier des charges (niveau C).',
      'Une rue dont la photo ne montre aucune ligne n\'en a sans doute pas : ne combler que les rues déjà marquées sur une partie de leur longueur (couverture) ou les rues principales.',
      'Pas de ligne axiale sous 5,20 m de chaussée ; ligne continue dans un virage où la visibilité est sous la distance de l\'IISR pour la vitesse.',
      'Toute valeur du CDC garde sa source et son niveau ; une valeur « repère » se fait valider avant une vente.'
    ]
  };
  var API = { version: VERSION, CDC: CDC, categorie: categorie, profil: profil, audit: audit, raccordPont: raccordPont, marquage: marquage, tracer: tracer, couverture: couverture, structure: structure, visibilite: visibilite,
    regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR, etat: function () { return { version: VERSION }; } };
  global.KwFX_ROUTIER = API;
  if (global.KwFX) global.KwFX.routier = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
