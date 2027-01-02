/* KwFX Routier 1.4 (26 décembre 2026 ; chaussée abîmée le 2 janvier 2027) : l'ingénieur routier du labo Voirie péi.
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
 *   KwFX_ROUTIER.degats({ graine, etat })    la chaussée abîmée : nids-de-poule, flaches, faïençage et rustines sur l'enrobé ; trous, ornières,
 *        tôle ondulée, ravines et pierres sur la terre ; D.ligne(s, out, n, large) la rend point par point, D.niveau(eau) dit où l'eau reste
 *   KwFX_ROUTIER.structure(trafic)           les couches d'une chaussée, de la plate-forme au roulement
 *
 * Niveaux : « source » (valeur lue dans le texte cité), « calcul » (déduite d'une source par une formule écrite ici),
 * « repère » (valeur courante du métier, sans texte national trouvé : à faire valider). Toute ligne peinte par règle
 * là où la photo aérienne n'en montre pas est de niveau C : la dire déduite du cahier des charges, jamais relevée.
 */
(function (global) {
  'use strict';
  var VERSION = '1.4';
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
        "T'3": { trait: 20, vide: 6, n: 'source', s: IISR + ', art. 113-1 B (rive aux approches des carrefours)' },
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


  // ---------- le marquage d'un réseau entier (version 1.1, 26 décembre 2026, demande de KWélafé : « tous les tracés sont mal réalisés »)
  // Toutes les lignes se calculent sur l'axe des rues, celui-là même qui dessine la chaussée : elles tombent donc à leur place, en courbe comme en pente.
  // rues = [{ X, Z, Y?, largeur (m), sens (0 double, 1 dans le sens du tracé, 2 à l'inverse), voies?, V?, type (0 route, 1 deux chaussées, 2 autoroutier,
  //   3 bretelle, 4 giratoire), importance (1 la plus forte), agglomeration, axe (vrai : la rue reçoit ses lignes longitudinales), velo et bus (bits : 1 droite, 2 gauche, dans le sens du tracé),
  //   bouts: [debut, fin], chacun 'stop' | 'cedez' | 'feu' | null, arrets: [{ s (m), vers (+1 : dans le sens du tracé), type }] (panneaux et feux relevés) }]. Coordonnées dans une même unité ; o.echelle = mètres par unité.
  // o.passages = [[x, z, angle, demiLargeur, longueur(m)]] lus sur la photo aérienne : chacun est recalé sur l'axe de la rue qu'il traverse.
  // Sortie (unité d'entrée) : pieces = [[x1, z1, x2, z2, largeur, code, y1, y2]] (y : seulement si la rue a des Y), symboles = [{ x, z, a, forme, y }], compte.
  var CODES = { axe: 1, voie: 2, rive: 3, stop: 4, cedez: 5, feu: 6, passage: 7, velo: 8, bus: 9, avert: 10 };
  function reseau(rues, o) {
    o = o || {}; var k = o.echelle || 1, M = CDC.marquage, mod = M.modulations, out = [], sym = [];
    var C = { rues: 0, chaines: 0, axes: 0, voies: 0, rives: 0, continus: 0, stop: 0, cedez: 0, feu: 0, passages: 0, passagesRecales: 0, fleches: 0, velo: 0, bus: 0, tourneAGauche: 0, lettresStop: 0, anneaux: 0, rivesApproche: 0 };
    var cle = function (x, z) { return Math.round(x / 0.6) + ',' + Math.round(z / 0.6); };
    function pos(q, s) { // point, direction et hauteur à la distance s (m) le long d'une rue
      var S = q.S, n = S.length, j = 1; s = Math.max(0, Math.min(q.L, s)); while (j < n - 1 && S[j] < s) j++;
      var f = (s - S[j - 1]) / (S[j] - S[j - 1] || 1e-9), dx = q.X[j] - q.X[j - 1], dz = q.Z[j] - q.Z[j - 1], l = Math.hypot(dx, dz) || 1e-9;
      return [q.X[j - 1] + dx * f, q.Z[j - 1] + dz * f, dx / l, dz / l, q.Y ? q.Y[j - 1] + (q.Y[j] - q.Y[j - 1]) * f : null];
    }
    // 1. les nœuds : bouts de rues qui se touchent (à 60 cm près)
    var N = new Map(), R = [];
    rues.forEach(function (r, i) {
      var n = r.X.length; if (n < 2) return;
      var X = r.X.map(function (v) { return v * k; }), Z = r.Z.map(function (v) { return v * k; }), Y = r.Y ? r.Y.map(function (v) { return v * k; }) : null, S = [0];
      for (var j = 1; j < n; j++) S.push(S[j - 1] + Math.max(1e-6, Math.hypot(X[j] - X[j - 1], Z[j] - Z[j - 1])));
      var q = { i: i, r: r, X: X, Z: Z, Y: Y, S: S, L: S[n - 1], w: r.largeur, bouts: [null, null] }; R.push(q);
      [0, 1].forEach(function (b) {
        var a = b ? n - 1 : 0, P = pos(q, b ? Math.max(0, q.L - 6) : Math.min(q.L, 6)), dx = P[0] - X[a], dz = P[1] - Z[a], l = Math.hypot(dx, dz) || 1; // direction en quittant le nœud, prise à 6 m
        var e = { q: q, b: b, x: X[a], z: Z[a], dx: dx / l, dz: dz / l, nk: cle(X[a], Z[a]) }; q.bouts[b] = e;
        (N.get(e.nk) || N.set(e.nk, []).get(e.nk)).push(e);
      });
    });
    // 2. le recul de chaque bout : la moitié de la chaussée croisée, coupée en biais, plus 1 m ; rien si la rue continue simplement
    R.forEach(function (q) {
      q.bouts.forEach(function (e) {
        var L = N.get(e.nk); e.deg = L.length; e.recul = 0.8;
        if (L.length === 2) { e.suite = L[0] === e ? L[1] : L[0]; e.recul = 0; }
        else if (L.length > 2) {
          // rue principale qui traverse : une rue en face, dans l'alignement, et toutes les autres moins importantes (ou nettement plus étroites) : ses lignes continuent
          var imp = function (x) { return x.q.r.importance == null ? 5 : x.q.r.importance; }, face = null;
          L.forEach(function (f) { if (f !== e && e.dx * f.dx + e.dz * f.dz < -0.9 && (!face || f.q.w > face.q.w)) face = f; });
          var regle = function (x) { return (x.q.r.bouts || [])[x.b]; }; // un feu, un STOP ou un CÉDEZ-LE-PASSAGE sur l'un des deux bouts : ce n'est pas une traversée
          if (face && !regle(e) && !regle(face) && q.r.type !== 4 && face.q.r.type !== 4 && L.every(function (f) { return f === e || f === face || imp(f) > imp(e) || (imp(f) === imp(e) && f.q.w < e.q.w - 1.5); }) && imp(face) <= imp(e) + 1) { e.suite = face; e.recul = 0; e.traverse = true; return; }
          var m = 0; L.forEach(function (f) { if (f === e) return; var c = e.dx * f.dx + e.dz * f.dz; if (Math.abs(c) > 0.9) return; m = Math.max(m, f.q.w / 2 / Math.max(0.5, Math.abs(e.dx * f.dz - e.dz * f.dx))); });
          e.recul = Math.min(22, m + 1.0); e.giratoire = q.r.type !== 4 && L.some(function (f) { return f.q.r.type === 4; });
        }
      });
    });
    // 3. les chaînes : une rue qui se continue sans carrefour, de même sens et de largeur voisine, se peint d'un seul tenant (sans saut dans le rythme des traits)
    var vu = new Set(), CH = [];
    var pareil = function (a, b) { return a !== b && a.r.type !== 4 && b.r.type !== 4 && Math.abs(a.w - b.w) < 1.6 && !a.r.sens === !b.r.sens && !!a.r.axe === !!b.r.axe && !!a.r.agglomeration === !!b.r.agglomeration && (a.r.voies || 0) === (b.r.voies || 0); };
    R.forEach(function (q0) {
      if (vu.has(q0)) return;
      var q = q0, b = 0, garde = 0, tour = new Set([q0]); // on remonte au début de la chaîne
      while (garde++ < 400) { var e = q.bouts[b]; if (!e.suite || e.suite.suite !== e || !pareil(q, e.suite.q) || vu.has(e.suite.q) || tour.has(e.suite.q)) break; q = e.suite.q; b = 1 - e.suite.b; tour.add(q); }
      var ch = [], cur = q, deb = b; garde = 0;
      while (cur && !vu.has(cur) && garde++ < 400) {
        vu.add(cur); ch.push({ q: cur, inv: deb === 1 });
        var fin = cur.bouts[1 - deb]; if (!fin.suite || fin.suite.suite !== fin || !pareil(cur, fin.suite.q)) break;
        var sC = cur.r.sens || 0, sN = fin.suite.q.r.sens || 0; if (sC && ((deb === 1 ? 3 - sC : sC) !== (fin.suite.b === 1 ? 3 - sN : sN))) break; // deux sens uniques opposés ne font pas une chaîne
        cur = fin.suite.q; deb = fin.suite.b;
      }
      if (ch.length) CH.push(ch);
    });
    // 4. stations tous les 0,5 m le long de chaque chaîne
    var PAS = 0.5, D = [];
    CH.forEach(function (ch) {
      var P = [], s0 = 0;
      ch.forEach(function (c, ci) {
        var q = c.q, n = Math.max(1, Math.ceil(q.L / PAS));
        for (var t = ci ? 1 : 0; t <= n; t++) { var s = c.inv ? q.L * (1 - t / n) : q.L * t / n, p = pos(q, s); P.push({ x: p[0], z: p[1], y: p[4], w: q.w, s: s0 + q.L * t / n }); }
        s0 += q.L;
      });
      if (P.length < 3 || s0 < 1.5) return;
      var off = [], so = 0; ch.forEach(function (c) { off.push(so); so += c.q.L; });
      for (var i = 0; i < P.length; i++) { var a = P[Math.max(0, i - 4)], b = P[Math.min(P.length - 1, i + 4)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; P[i].dx = dx / l; P[i].dz = dz / l; } // direction lissée sur ±2 m
      D.push({ ch: ch, P: P, L: s0, pass: [], off: off });
    });
    // 5. les passages piétons : chacun va à la chaîne dont il traverse l'axe (direction de la rue à 37° près), au plus près
    if (o.passages && o.passages.length) {
      var G = new Map(), gk = function (x, z) { return Math.floor(x / 12) * 100003 + Math.floor(z / 12); };
      o.passages.forEach(function (p, i) { var x = p[0] * k, z = p[1] * k, c = gk(x, z); (G.get(c) || G.set(c, []).get(c)).push({ i: i, x: x, z: z, ux: Math.sin(p[2]), uz: Math.cos(p[2]), lg: p[4] || 2.5, best: null, bd: 1e9 }); });
      D.forEach(function (d) {
        for (var j = 0; j < d.P.length; j += 2) { var A = d.P[j]; for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) (G.get(gk(A.x, A.z) + a * 100003 + b) || []).forEach(function (p) {
          var ex = p.x - A.x, ez = p.z - A.z, lon = ex * A.dx + ez * A.dz, lat = Math.abs(-ex * A.dz + ez * A.dx); if (Math.abs(lon) > PAS * 1.2 || lat > A.w / 2 + 2) return;
          if (Math.abs(p.ux * A.dx + p.uz * A.dz) < 0.8) return; if (lat < p.bd) { p.bd = lat; p.best = { d: d, s: A.s + lon }; } }); }
      });
      G.forEach(function (L) { L.forEach(function (p) { if (!p.best) return; p.best.d.pass.push({ s: p.best.s, l: Math.max(2.5, Math.min(6, p.lg)) }); C.passagesRecales++; }); });
    }
    // 6. la peinture, chaîne par chaîne
    D.forEach(function (d) {
      var ch = d.ch, P = d.P, L = d.L, premier = ch[0], dernier = ch[ch.length - 1], r0 = premier.q.r;
      var pt = function (s, dc) { // point à la distance s, décalé de dc mètres sur la droite du sens de la chaîne ; [x, z, dx, dz, largeur, y]
        var f = Math.max(0, Math.min(P.length - 1, s / L * (P.length - 1))), j = Math.min(P.length - 2, Math.floor(f)), u = f - j, A = P[j], B = P[j + 1];
        var dx = A.dx + (B.dx - A.dx) * u, dz = A.dz + (B.dz - A.dz) * u, l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
        return [A.x + (B.x - A.x) * u - dz * dc, A.z + (B.z - A.z) * u + dx * dc, dx, dz, A.w + (B.w - A.w) * u, A.y == null ? null : A.y + (B.y - A.y) * u];
      };
      var piece = function (A, B, la, code) { out.push([A[0] / k, A[1] / k, B[0] / k, B[1] / k, la / k, code, A[5] == null ? null : A[5] / k, B[5] == null ? null : B[5] / k]); };
      var trait = function (sa, sb, dfn, la, code) { // bande de sa à sb, en morceaux de 1,5 m au plus pour suivre la courbe et la pente
        if (sb - sa < 0.15) return; var n = Math.max(1, Math.ceil((sb - sa) / 1.5));
        for (var t = 0; t < n; t++) { var u = sa + (sb - sa) * t / n, v = sa + (sb - sa) * (t + 1) / n; piece(pt(u, dfn(pt(u, 0)[4])), pt(v, dfn(pt(v, 0)[4])), la, code); }
      };
      C.chaines++; C.rues += ch.length;
      var agg = !!r0.agglomeration, V = r0.V || (agg ? 50 : 80), typ = r0.type || 0, giro = typ === 4;
      var u = V >= 110 || typ === 2 ? M.unite.autoroute.v : (V >= 70 ? M.unite.grande.v : M.unite.autre.v);
      var sw = function (b) { return premier.inv ? ((b & 1) << 1) | ((b & 2) >> 1) : b; }, velo = sw(r0.velo || 0), bus = sw(r0.bus || 0);
      var sensQ = function (c) { var s = c.q.r.sens || 0; return s && c.inv ? 3 - s : s; }, sens = sensQ(premier);
      var bDeb = premier.q.bouts[premier.inv ? 1 : 0], bFin = dernier.q.bouts[dernier.inv ? 0 : 1];
      var sig = function (c, b, e) { var x = (c.q.r.bouts || [])[b]; return x || (e.giratoire ? 'cedez' : null); };
      var sigDeb = giro ? null : sig(premier, premier.inv ? 1 : 0, bDeb), sigFin = giro ? null : sig(dernier, dernier.inv ? 0 : 1, bFin);
      var s1 = bDeb.recul, s2 = L - bFin.recul, courte = s2 - s1 < 0.8;
      if (courte) { // une rue très courte (entre deux carrefours proches) garde au moins ses lignes transversales, au milieu de ce qui reste
        if (giro || !(sig(premier, premier.inv ? 1 : 0, bDeb) || sig(dernier, dernier.inv ? 0 : 1, bFin) || ch.some(function (c) { return (c.q.r.arrets || []).length; }))) return;
        var mil = Math.max(0.6, Math.min(L - 0.6, (s1 + s2) / 2)); s1 = Math.max(0.15, mil - 0.45); s2 = Math.min(L - 0.15, mil + 0.45); if (s2 - s1 < 0.3) return;
      }
      // panneaux et feux relevés le long des rues (arrets : { s en m le long de la rue, vers +1 dans le sens du tracé, type }) : à moins de 15 m d'un carrefour,
      // la ligne va au bord du carrefour ; plus loin, elle se trace au droit du panneau ou du feu (la limite que donne le code de la route)
      var transv = [];
      if (!giro) ch.forEach(function (c, ci) { (c.q.r.arrets || []).forEach(function (a) {
        var sc = d.off[ci] + (c.inv ? c.q.L - a.s : a.s), vc = c.inv ? -a.vers : a.vers;
        if (vc > 0 && s2 - sc < 15 && bFin.deg >= 3) { if (!sigFin) sigFin = a.type; }
        else if (vc < 0 && sc - s1 < 15 && bDeb.deg >= 3) { if (!sigDeb) sigDeb = a.type; }
        else if (sc > s1 - 15 && sc < s2 + 15) transv.push({ s: Math.max(s1 + 0.6, Math.min(s2 - 0.6, sc)), vers: vc, t: a.type });
      }); });
      if (sigDeb) transv.push({ s: s1, vers: -1, t: sigDeb, bout: true }); if (sigFin) transv.push({ s: s2, vers: 1, t: sigFin, bout: true });
      // bords des voies générales, dans le repère de la chaîne : la voie de bus (3 m) et la bande cyclable (1,5 m) se prennent sur la chaussée
      var bordG = function (w) { return -w / 2 + (bus & 2 ? 3 : velo & 2 ? 1.5 : 0); }, bordD = function (w) { return w / 2 - (bus & 1 ? 3 : velo & 1 ? 1.5 : 0); };
      // passages piétons : bandes de 0,50 m, vides de 0,50 m, en travers de toute la chaussée ; les lignes s'y interrompent
      var trous = d.pass.map(function (p) { return [p.s - p.l / 2 - 0.5, p.s + p.l / 2 + 0.5]; }).sort(function (a, b) { return a[0] - b[0]; });
      d.pass.forEach(function (p) {
        var w = pt(p.s, 0)[4], n = Math.max(2, Math.floor(w - 0.6) + 1);
        for (var t = 0; t < n; t++) { var dc = (t - (n - 1) / 2) * 1.0; piece(pt(p.s - p.l / 2, dc), pt(p.s + p.l / 2, dc), 0.5, CODES.passage); }
        C.passages++;
      });
      var libre = function (sa, sb) { for (var t = 0; t < trous.length; t++) if (sb > trous[t][0] && sa < trous[t][1]) return false; return true; };
      var ligne = function (sa, sb, dfn, la, md, code, plein) { // continue (interrompue aux passages) ou discontinue au rythme md
        if (plein) { var cur = sa; trous.forEach(function (h) { if (h[1] <= cur || h[0] >= sb) return; trait(cur, h[0], dfn, la, code); cur = Math.max(cur, h[1]); }); trait(cur, sb, dfn, la, code); return; }
        var s = sa + 0.3; while (s + 0.2 < sb) { var e = Math.min(sb, s + md.trait); if (libre(s, e)) trait(s, e, dfn, la, code); s += md.trait + md.vide; }
      };
      // visibilité dans les virages (IISR, art. 115-1) : sous la distance demandée pour la vitesse, la ligne axiale devient continue
      var Dmin = visibilite(V), aveugle = function (s) {
        var A = pt(Math.max(0, s - 25), 0), B = pt(Math.min(L, s + 25), 0), ang = Math.abs(Math.atan2(A[2] * B[3] - A[3] * B[2], A[2] * B[2] + A[3] * B[3])), dl = Math.min(L, s + 25) - Math.max(0, s - 25);
        return ang > 1e-3 && Math.sqrt(8 * (dl / ang) * 4) < Dmin;
      };
      var l1 = s1 + (sigDeb ? 0.7 : 0), l2 = s2 - (sigFin ? 0.7 : 0); // les lignes longitudinales s'arrêtent sur la ligne transversale
      // sorties possibles d'un carrefour pour qui y arrive par le bout e : à gauche, à droite, tout droit (les sens uniques qui arrivent ne comptent pas)
      var sorties = function (e) { var dx = -e.dx, dz = -e.dz, o = { G: false, D: false, T: false };
        N.get(e.nk).forEach(function (f) { if (f === e) return; var fs = f.q.r.sens || 0; if (fs && (fs === 1) !== (f.b === 0)) return; var cr = dx * f.dz - dz * f.dx, cs = dx * f.dx + dz * f.dz; if (cs > 0.7) o.T = true; else if (cr > 0) o.D = true; else o.G = true; }); return o; };
      // voie de tourne-à-gauche (IISR art. 114-5 et 115-3) : une route à double sens de trois voies (fiche IGN) devant un carrefour où l'on peut tourner à gauche.
      // La voie du milieu est réservée à ceux qui tournent : séparée du sens inverse par une ligne continue, de la voie directe par une ligne T3, flèches « à gauche » seules.
      var TG = { deb: 0, fin: 0 };
      if (sens === 0 && !giro && r0.axe && (r0.voies || 0) === 3 && P[0].w >= 8.5) {
        var eli = function (e) { return e.deg >= 3 && sorties(e).G; }, nE = (eli(bDeb) ? 1 : 0) + (eli(bFin) ? 1 : 0);
        if (nE) { var Lt = Math.min(45, (l2 - l1) / nE - (nE > 1 ? 4 : 0)); if (Lt >= 12) { if (eli(bDeb)) TG.deb = Lt; if (eli(bFin)) TG.fin = Lt; } }
      }
      // ---- lignes longitudinales
      if (r0.axe && !giro && l2 - l1 > 2) {
        if (sens === 0) {
          if (r0.voies >= 4 && P[0].w >= 12) { // 2 × 2 voies sans terre-plein : axe continu, voies séparées par des lignes T1 (T'1 en ville)
            ligne(l1, l2, function () { return 0; }, 2 * u, mod.T1, CODES.axe, true); C.axes++; C.continus++;
            [-1, 1].forEach(function (sg) { ligne(l1, l2, function (w) { return sg * (sg > 0 ? bordD(w) : -bordG(w)) / 2; }, 2 * u, agg ? mod["T'1"] : mod.T1, CODES.voie, false); C.voies++; });
          } else if (P[0].w >= M.seuilAxe.v) {
            // axe : continu à l'approche d'un STOP, d'un CÉDEZ-LE-PASSAGE ou d'un feu (10 m en ville, 20 m hors agglomération) et dans les virages aveugles,
            // ligne d'avertissement T3 avant (15 m en ville, 50 m hors agglomération), discontinu T'1 en ville et T1 hors agglomération ailleurs
            var mA = agg ? mod["T'1"] : mod.T1, ap = agg ? 10 : 20, av = agg ? 15 : 50;
            var etat = function (s) { var e = aveugle(s) ? 2 : 0; transv.forEach(function (t) { var x = (t.s - s) * t.vers; if (x >= -0.5 && x <= ap) e = 2; else if (x > ap && x <= ap + av && e < 1) e = 1; }); if (!e && !agg && (aveugle(s - av / 2) || aveugle(s + av / 2))) e = 1; return e; };
            var A0 = l1 + (TG.deb ? TG.deb + 8 : 0), B0 = l2 - (TG.fin ? TG.fin + 8 : 0);
            if (B0 - A0 > 1) { var deb = A0, e0 = etat(A0 + 0.1);
              for (var s = A0 + 0.5; ; s += 0.5) { var fin = s >= B0, e1 = fin ? -1 : etat(s); if (e1 !== e0) { ligne(deb, Math.min(s, B0), function () { return 0; }, 2 * u, e0 === 1 ? mod.T3 : mA, e0 === 1 ? CODES.avert : CODES.axe, e0 === 2); if (e0 === 2) C.continus++; deb = s; e0 = e1; } if (fin) break; } }
            C.axes++;
            // les voies de tourne-à-gauche : biseau de 8 m depuis l'axe, puis ligne continue côté sens inverse, ligne T3 côté voie directe, flèches à 15 et 30 m
            [[TG.fin, l2, 1], [TG.deb, l1, -1]].forEach(function (c) {
              var Lt = c[0], sE = c[1], vers = c[2]; if (!Lt) return; var lw = P[0].w / 3, cote = -vers, sZ = sE - vers * Lt, sB = sZ - vers * 8;
              for (var t = 0; t < 6; t++) { var fa = t / 6, fb = (t + 1) / 6; piece(pt(sB + (sZ - sB) * fa, cote * lw / 2 * fa), pt(sB + (sZ - sB) * fb, cote * lw / 2 * fb), 2 * u, CODES.axe); }
              var a = Math.min(sZ, sE), b = Math.max(sZ, sE);
              ligne(a, b, function (w) { return cote * w / 6; }, 2 * u, mod.T1, CODES.axe, true); C.continus++;
              ligne(a, b, function (w) { return -cote * w / 6; }, 2 * u, mod.T3, CODES.voie, false);
              [15, 30].forEach(function (rec) { if (rec > Lt - 3) return; var p = pt(sE - vers * rec, 0); sym.push({ x: p[0] / k, z: p[1] / k, a: Math.atan2(p[2], p[3]) + (vers > 0 ? 0 : Math.PI), forme: 'G', y: p[5] == null ? null : p[5] / k }); C.fleches++; });
              C.tourneAGauche++;
            });
          }
          if (!agg && P[0].w >= 6) { // rives T2 ; à l'approche d'un giratoire, T'3 de 3u (IISR art. 117-2 C) sur les 60 derniers mètres (repère : depuis la flèche de rabattement)
            var aD = bDeb.giratoire ? Math.min(60, (l2 - l1) / 2) : 0, aF = bFin.giratoire ? Math.min(60, (l2 - l1) / 2) : 0;
            [-1, 1].forEach(function (sg) { var df = function (w) { return sg * (w / 2 - 0.25); };
              ligne(l1 + aD, l2 - aF, df, 3 * u, mod.T2, CODES.rive, false);
              if (aD) ligne(l1, l1 + aD, df, 3 * u, mod["T'3"], CODES.rive, false); if (aF) ligne(l2 - aF, l2, df, 3 * u, mod["T'3"], CODES.rive, false); });
            C.rives += 2; if (aD || aF) C.rivesApproche++; }
        } else {
          // sens unique : lignes entre les voies (T'1 en ville, T1 ailleurs) ; chaussée d'une route à deux chaussées ou autoroute : rive gauche continue, rive droite T2
          var nv = r0.voies || Math.max(1, Math.round((bordD(P[0].w) - bordG(P[0].w)) / 3.3)), mV = agg && V <= 50 ? mod["T'1"] : mod.T1;
          for (var v = 1; v < nv; v++) (function (v) { ligne(l1, l2, function (w) { return bordG(w) + (bordD(w) - bordG(w)) * v / nv; }, 2 * u, mV, CODES.voie, false); C.voies++; })(v);
          if (typ >= 1 && typ <= 3 && P[0].w >= 5) {
            var g = sens === 1 ? -1 : 1; ligne(l1, l2, function (w) { return g * (w / 2 - 0.25); }, 3 * u, mod.T1, CODES.rive, true); ligne(l1, l2, function (w) { return -g * (w / 2 - 0.25); }, 3 * u, mod.T2, CODES.rive, false); C.rives += 2;
          }
        }
      }
      // ---- anneau d'un carrefour giratoire (IISR art. 117-2 C) : terre-plein central bordé d'une ligne continue de 3u, sans interruption aux entrées ;
      //      voies de l'anneau séparées par des lignes discontinues de 2u (T'1 en ville, T1 ailleurs) ; rive extérieure continue hors agglomération,
      //      interrompue aux entrées et sorties. En ville, seulement là où l'on sait la rue marquée (r0.axe : la photo ou la fiche IGN le disent).
      if (giro && P[0].w >= 5 && (r0.axe || !agg)) {
        // le terre-plein est du côté creux de l'arc : la corde passe entre l'anneau et le centre (quel que soit le repère de la carte)
        var gA = pt(L * 0.15, 0), gB = pt(L * 0.85, 0), gM = pt(L / 2, 0), gIn = ((gA[0] + gB[0]) / 2 - gM[0]) * -gM[3] + ((gA[1] + gB[1]) / 2 - gM[1]) * gM[2] >= 0 ? 1 : -1;
        ligne(0, L, function (w) { return gIn * (w / 2 - 0.25); }, 3 * u, mod.T1, CODES.rive, true);
        if (!agg) ligne(l1, l2, function (w) { return -gIn * (w / 2 - 0.25); }, 3 * u, mod.T1, CODES.rive, true);
        var nvG = r0.voies || Math.max(1, Math.round((P[0].w - 0.5) / 3.5));
        if (l2 - l1 > 2) for (var vg = 1; vg < nvG; vg++) (function (vg) { ligne(l1, l2, function (w) { return -w / 2 + w * vg / nvG; }, 2 * u, agg ? mod["T'1"] : mod.T1, CODES.voie, false); C.voies++; })(vg);
        C.anneaux++;
      }
      // ---- voies de bus (ligne continue de 25 cm, « BUS » tous les 50 m) et bandes cyclables (ligne T3, vélo tous les 50 m), d'après la fiche IGN de la rue
      if (r0.axe && !giro && l2 - l1 > 10) [[1, 1], [2, -1]].forEach(function (c) {
        var cote = c[1], ang = function (p) { return Math.atan2(p[2], p[3]) + (cote < 0 && sens === 0 ? Math.PI : sens === 2 ? Math.PI : 0); };
        if (bus & c[0] && P[0].w >= 9) { ligne(l1, l2, function (w) { return cote * (w / 2 - 3); }, 0.25, mod.T1, CODES.bus, true); C.bus++; for (var s = l1 + 12; s < l2 - 8; s += 50) { var p = pt(s, cote * (pt(s, 0)[4] / 2 - 1.5)); sym.push({ x: p[0] / k, z: p[1] / k, a: ang(p), forme: 'BUS', y: p[5] == null ? null : p[5] / k }); } }
        else if (velo & c[0] && P[0].w >= 6) { ligne(l1, l2, function (w) { return cote * (w / 2 - 1.5); }, 3 * M.unite.cyclable.v, mod.T3, CODES.velo, false); C.velo++; for (var s = l1 + 10; s < l2 - 6; s += 50) { var p = pt(s, cote * (pt(s, 0)[4] / 2 - 0.75)); sym.push({ x: p[0] / k, z: p[1] / k, a: ang(p), forme: 'VELO', y: p[5] == null ? null : p[5] / k }); } }
      });
      // ---- lignes transversales : STOP (continue, 0,50 m), CÉDEZ-LE-PASSAGE (T'2 : 0,50 m de trait, 0,50 m de vide, 0,50 m de large),
      //      effet des feux (T'2, 0,15 m ; aucune quand un passage piéton précède le feu : c'est lui qui fait la limite) ; seulement sur la moitié de ceux qui arrivent
      transv.forEach(function (c) {
        var sg = c.t, s = c.s, vers = c.vers; if (!sg) return;
        if (sens !== 0 && (sens === 1) !== (vers === 1)) return; // sens unique qui s'éloigne du carrefour : personne n'y arrive
        if (sg === 'feu' && trous.some(function (h) { return vers > 0 ? h[1] > s - 10 : h[0] < s + 10; })) return;
        var la = sg === 'feu' ? M.largeurs.feux.v : 0.5, sr = s - vers * (la / 2 + 0.15), w = pt(sr, 0)[4], m = w / 2 - 0.25;
        var tg = c.bout && (vers > 0 ? TG.fin : TG.deb) ? w / 6 : 0; // avec une voie de tourne-à-gauche, la ligne couvre aussi la voie du milieu
        var d0 = sens !== 0 ? -m : vers > 0 ? 0.1 - tg : -m, d1 = sens !== 0 ? m : vers > 0 ? m : tg - 0.1, A = pt(sr, d0), B = pt(sr, d1), lg = Math.hypot(B[0] - A[0], B[1] - A[1]); if (lg < 0.8) return;
        var mi = function (f) { return [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, 0, 0, 0, A[5] == null ? null : A[5] + (B[5] - A[5]) * f]; };
        if (sg === 'stop') piece(mi(0), mi(1), la, CODES.stop); else { var n = Math.floor(lg); for (var t = 0; t < n; t++) piece(mi((t + 0.25) / lg), mi((t + 0.75) / lg), la, CODES[sg]); }
        C[sg]++;
        // inscription « STOP » en amont de la ligne (IISR art. 118-7) : lettres de 1,50 m de long en ville, 4 m ailleurs (3 m faute de place), au milieu de la voie qui arrive
        if (sg === 'stop' && !courte) {
          var gl = V <= 50 ? 1.6 : 3.2, lv = sens !== 0 ? 2 * m : m - 0.1 + tg, sp = sr - vers * (2 + gl / 2);
          if (lv >= 2.6 && (vers > 0 ? sp - gl / 2 > s1 + 1 : sp + gl / 2 < s2 - 1)) {
            var dc = sens !== 0 ? (d0 + d1) / 2 : (vers > 0 ? (m + 0.1 - tg) / 2 : -(m + 0.1 - tg) / 2), q = pt(sp, dc);
            sym.push({ x: q[0] / k, z: q[1] / k, a: Math.atan2(q[2], q[3]) + (vers > 0 ? 0 : Math.PI), forme: gl > 2 ? 'STOP4' : 'STOP', y: q[5] == null ? null : q[5] / k }); C.lettresStop++;
          }
        }
      });
      // ---- flèches de sélection (IISR, chap. III) devant un carrefour, sur une approche d'au moins deux voies dans le même sens : à 15 m puis à 45 m
      [[bFin, l2, 1], [bDeb, l1, -1]].forEach(function (c) {
        var e = c[0], s = c[1], vers = c[2]; if (giro || e.deg < 3) return; if (sens !== 0 && (sens === 1) !== (vers === 1)) return;
        var nv = sens === 0 ? (r0.voies >= 4 && P[0].w >= 12 ? 2 : 1) : (r0.voies || 1); if (nv < 2 || !r0.axe) return;
        var so = sorties(e), Gc = so.G, Dc = so.D, Tc = so.T;
        if (!Gc && !Dc && !Tc) return;
        [15, 45].forEach(function (rec) {
          if (l2 - l1 < rec + 12) return; var sp = s - vers * rec, w = pt(sp, 0)[4], gL, lw;
          if (sens === 0) { lw = (vers > 0 ? bordD(w) : -bordG(w)) / 2; gL = vers > 0 ? 0 : 0; } else { lw = (bordD(w) - bordG(w)) / nv; }
          for (var v = 0; v < nv; v++) {
            var forme = v === 0 ? (Gc ? (Tc && nv === 2 ? 'TG' : 'G') : 'T') : v === nv - 1 ? (Dc ? (Tc && nv === 2 ? 'TD' : 'D') : 'T') : 'T';
            var dc = sens === 0 ? vers * lw * (v + 0.5) : (vers > 0 ? bordG(w) + lw * (v + 0.5) : bordD(w) - lw * (v + 0.5));
            var p = pt(sp, dc); sym.push({ x: p[0] / k, z: p[1] / k, a: Math.atan2(p[2], p[3]) + (vers > 0 ? 0 : Math.PI), forme: forme, y: p[5] == null ? null : p[5] / k }); C.fleches++;
          }
        });
      });
    });
    return { pieces: out, symboles: sym, compte: C, codes: CODES };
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

  /* ---------------- la chaussée abîmée ----------------
     Une vraie route n'est pas lisse. Formes et profondeurs d'après les manuels d'entretien ; fréquence et place au hasard (toujours le même), à régler par « usure ». */
  var LTPP = 'FHWA, « Distress Identification Manual for the LTPP », 5e édition, 2014 (nids-de-poule : 15 cm au moins ; faible jusqu\'à 25 mm de creux, moyen jusqu\'à 50 mm, fort au-delà)';
  var PASER = 'Université du Wisconsin, « Gravel PASER Manual » (routes en gravier : trous de 5 à 10 cm, ornières de 2,5 à 7,5 cm, tôle ondulée de 2,5 à 5 cm, surtout dans les pentes, les virages et les carrefours)';
  var TOLE = 'arXiv 2007.05109, « Corrugation of an unpaved road surface under vehicle weight » (quelques centimètres de haut, quelques dizaines de centimètres de long)';
  CDC.sources.LTPP = LTPP; CDC.sources.PASER = PASER; CDC.sources.TOLE = TOLE;
  CDC.degats = {
    enrobe: { trou: { v: [0.03, 0.09], u: 'm de creux', n: 'source', s: LTPP }, largeur: { v: [0.4, 1.5], u: 'm', n: 'repère', s: 'au-delà du minimum de 15 cm, choisi pour se voir d\'une caméra haute' } },
    terre: { trou: { v: [0.04, 0.11], u: 'm de creux', n: 'source', s: PASER }, orniere: { v: 0.025, u: 'm', n: 'source', s: PASER }, tole: { v: 0.025, u: 'm de crête à creux', n: 'source', s: PASER }, pas: { v: 0.7, u: 'm', n: 'source', s: TOLE } }
  };
  var CREUX = 0.07; /* ce que l'eau baisse entre « plein » et « sec », en mètres */
  function degats(o) {
    o = o || {}; var graine = (o.graine || 1) | 0, etat = o.etat, B = 12, blocs = new Map();
    function b01(a, b) { var t = Math.imul(a ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul(b + graine * 7919, 0xC2B2AE35); t = Math.imul(t ^ (t >>> 15), 0x2C1B3C6D); t = Math.imul(t ^ (t >>> 12), 0x297A2D39); return ((t ^ (t >>> 15)) >>> 0) / 4294967296; }
    function suite(k) { var n = 0; return function () { return b01(k, ++n); }; }
    function doux(a, b, x) { x = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a); return x * x * (3 - 2 * x); }
    function bruit(x, y) { var i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (b01(i, j) * (1 - a) + b01(i + 1, j) * a) * (1 - b) + (b01(i, j + 1) * (1 - a) + b01(i + 1, j + 1) * a) * b; }
    /* ce qu'il y a dans un tronçon de 12 m */
    function bloc(n) {
      var L = blocs.get(n); if (L) return L; L = []; var h = suite(n), s0 = n * B, E = etat(s0 + B / 2), u = E.usure, T = E.traces, k, m;
      function mets(q) { var e = etat(q.s); if (e.usure * (e.calme == null ? 1 : e.calme) < 0.12 || (e.terre > 0.5) !== (E.terre > 0.5)) return; q.pente = Math.abs(e.pente || 0); q.terre = E.terre > 0.5; q.g = h() * 6.283; q.g2 = h() * 6.283;
        /* dans une pente, l'eau déborde par le bas : le trou en garde moins */
        if (q.p) q.r = q.p * (1 - 0.94 * Math.max(0.5, 1 - q.pente * q.a * 1.3 / q.p)); q.R = q.type === 'rustine' ? Math.hypot(q.a, q.b) : Math.max(q.a, q.b) * 1.75 + (q.halo || 0); L.push(q); }
      function trace() { return T[Math.min(T.length - 1, Math.floor(h() * T.length))]; }
      if (u > 0.02) {
        if (E.terre > 0.5) {
          if (h() < 0.85 * u) { k = 2 + Math.floor(h() * 3.6); m = s0 + h() * 5; var c = h() < 0.5 ? 0 : 1; for (; k > 0; k--) { mets({ type: 'trou', s: m, d: T[(c++) % T.length] + (h() - 0.5) * 0.5, a: 0.36 + h() * 0.5, b: 0.28 + h() * 0.34, p: 0.045 + h() * 0.065 }); m += 0.9 + h() * 1.7; } }
          if (h() < 0.5 * u) mets({ type: 'cuvette', s: s0 + h() * B, d: trace() + (h() - 0.5) * 0.6, a: 0.9 + h() * 1.1, b: 0.45 + h() * 0.4, p: 0.03 + h() * 0.025 });
          if (Math.abs(E.pente || 0) > 0.045 && h() < 0.8 * u) { var d0 = (h() - 0.5) * 1.4, sens = h() < 0.5 ? -1 : 1; mets({ type: 'ravine', s: s0 + h() * B, d: d0, a: 2.4 + h() * 2.6, b: 0.09 + h() * 0.1, p: 0.03 + h() * 0.035, biais: sens * (0.25 + h() * 0.35) }); }
          k = Math.floor(h() * 9 * u); while (k-- > 0) { m = 0.05 + h() * h() * 0.1; mets({ type: 'pierre', s: s0 + h() * B, d: (h() - 0.5) * 4.6, a: m, b: m * (0.6 + h() * 0.4), haut: m * 0.34 }); }
        } else {
          if (h() < 0.9 * u) { k = 1 + Math.floor(h() * h() * 4); m = s0 + h() * 7; var d1 = h() < 0.2 ? (h() < 0.5 ? -1 : 1) * 2.45 : trace(); for (; k > 0; k--) { var a = 0.28 + h() * 0.46; mets({ type: 'trou', s: m, d: d1 + (h() - 0.5) * 0.3, a: a, b: a * (0.66 + h() * 0.34), p: 0.035 + h() * 0.05, halo: 0.3 + h() * 0.6 }); m += 0.8 + h() * 1.3; } }
          if (h() < 0.4 * u) mets({ type: 'cuvette', s: s0 + h() * B, d: trace(), a: 0.8 + h() * 0.9, b: 0.35 + h() * 0.35, p: 0.014 + h() * 0.012 });
          if (h() < 0.55 * u) mets({ type: 'rustine', s: s0 + h() * B, d: trace() + (h() - 0.5) * 0.3, a: 0.5 + h() * 1.5, b: 0.32 + h() * 0.36, haut: (h() - 0.45) * 0.014 });
          if (h() < 0.7 * u) mets({ type: 'fissure', s: s0 + h() * B, d: trace() + (h() - 0.5) * 0.2, a: 1.5 + h() * 4, b: 0.16 + h() * 0.3 });
        }
      }
      if (blocs.size > 400) blocs.clear(); blocs.set(n, L); return L;
    }
    /* une ligne en travers : pour chaque point, la hauteur (m, négative dans un trou), le niveau de débordement, la part fissurée, la rustine ou la pierre */
    function ligne(s, out, n, large, de) {
      de = de || 0; var E = etat(s), u = E.usure * (E.calme == null ? 1 : E.calme), T = E.terre, pas = large / n, j, k, d, nb = Math.floor(s / B), pte = Math.abs(E.pente || 0), cb = Math.abs(E.courbe || 0);
      var tole = T * u * 0.0125 * doux(0.42, 0.75, bruit(s * 0.045, 31) + Math.min(0.35, pte * 2.2 + cb * 6)), NB = 32, bas = ligne.bas || (ligne.bas = new Float64Array(NB + 1)), TR = E.traces;
      for (k = 0; k <= NB; k++) { d = (k / NB - 0.5) * large; var h = 0;
        if (u > 0.01) {
          h = (bruit(s * 0.31, d * 0.34 + 9) - 0.5) * (0.02 + 0.04 * T) + (bruit(s * 0.9, d * 1.1 + 40) - 0.5) * (0.005 + 0.027 * T);
          if (T > 0.01) { var creux = 0; for (j = 0; j < TR.length; j++) creux = Math.max(creux, Math.exp(-Math.pow((d - TR[j]) / 0.3, 2))); h += T * (0.018 * Math.exp(-d * d / 0.12) - 0.024 * creux * (0.55 + 0.6 * bruit(s * 0.19, j + 3)));
            if (tole > 1e-4) h += tole * Math.sin(s * 8.976 + Math.sin(d * 1.3) * 0.9 + bruit(s * 0.2, 7) * 3) * (1 - doux(1.7, 2.4, Math.abs(d))); }
          h *= u * (1 - doux(2.5, 3, Math.abs(d)));
        } bas[k] = h; }
      for (j = 0; j < n; j++) { var x = (j + 0.5) / n * NB, i = Math.min(NB - 1, Math.floor(x)), f = x - i, q = de + j * 4; out[q] = bas[i] * (1 - f) + bas[i + 1] * f; out[q + 1] = 1; out[q + 2] = 0; out[q + 3] = 0; }
      for (var b = nb - 1; b <= nb + 1; b++) { var L = bloc(b); for (k = 0; k < L.length; k++) { var o = L[k], ds = s - o.s; if (Math.abs(ds) > o.R) continue; poser(o, ds, out, n, large, pas, de); } }
      return out;
    }
    function poser(o, ds, out, n, large, pas, de) {
      var dc = o.d + (o.biais ? ds * o.biais : 0), R = o.type === 'ravine' ? o.b * 2.2 : o.R, j0 = Math.max(0, Math.floor((dc - R) / pas + n / 2)), j1 = Math.min(n - 1, Math.ceil((dc + R) / pas + n / 2));
      for (var j = j0; j <= j1; j++) {
        var d = ((j + 0.5) / n - 0.5) * large - dc, q = de + j * 4, v, w;
        if (o.type === 'rustine') { var e = Math.max(Math.abs(ds) - o.a, Math.abs(d) - o.b); if (e > 0.03) continue; w = 1 - doux(-0.01, 0.03, e); out[q] += o.haut * w; out[q + 3] = Math.max(out[q + 3], e > -0.045 ? w : 0.6 * w); continue; }
        if (o.type === 'ravine') { v = Math.abs(d) / o.b; if (v > 2.2) continue; out[q] += -o.p * Math.exp(-v * v * 1.6) * (1 - doux(0.6, 1, Math.abs(ds) / o.a)); continue; }
        if (o.type === 'pierre') { v = Math.hypot(ds / o.a, d / o.b); if (v > 1.15) continue; out[q] += o.haut * Math.sqrt(Math.max(0, 1 - v * v / 1.3)); out[q + 3] = Math.max(out[q + 3], 1 - doux(0.85, 1.1, v)); continue; }
        var t = Math.atan2(d / o.b, ds / o.a), rr = 1 + 0.13 * Math.sin(2 * t + o.g) + 0.1 * Math.sin(3 * t + o.g2) + (o.terre ? 0 : 0.055 * Math.sin(7 * t + o.g * 3) + 0.035 * Math.sin(11 * t + o.g2 * 2)); v = Math.hypot(ds / o.a, d / o.b) / rr;
        if (o.type === 'fissure') { if (v < 1.3) out[q + 2] = Math.max(out[q + 2], 0.75 * (1 - doux(0.5, 1.25, v))); continue; }
        if (o.halo) { w = (Math.hypot(ds, d) - Math.max(o.a, o.b) * 0.8) / o.halo; out[q + 2] = Math.max(out[q + 2], 1 - doux(0.3, 1, w)); }
        if (v > 1.7) continue;
        /* l'enrobé casse net, sur toute son épaisseur ; la terre se creuse en cuvette et fait un bourrelet */
        if (o.type === 'cuvette') w = 1 - doux(0, 1, v); else if (o.terre) w = (1 - doux(0.18, 1, v)) - 0.1 * Math.exp(-Math.pow((v - 1.15) / 0.16, 2)); else w = (1 - doux(0.84, 1, v)) * (0.72 + 0.28 * (1 - v * v));
        out[q] += -o.p * w; if (v < 1.3) out[q + 1] = Math.min(out[q + 1], o.r);
      }
    }
    return { ligne: ligne, bloc: bloc, objets: function (a, b) { var L = []; for (var n = Math.floor(a / B) - 1; n <= Math.floor(b / B) + 1; n++) bloc(n).forEach(function (q) { if (q.s >= a && q.s < b) L.push(q); }); return L; } };
  }
  /* l'eau d'un trou : elle monte avec la pluie (eau de 0 à 1) et baisse partout d'autant ; les trous peu profonds sèchent les premiers. r : niveau de débordement rendu par ligne() */
  degats.niveau = function (r, eau) { return r + (1 - eau) * CREUX; };
  degats.profondeur = function (h, r, eau) { return Math.max(0, -h - degats.niveau(r, eau)); };
  degats.CREUX = CREUX;

  var SAVOIR = {
    sujet: 'routier : l\'ingénieur routier (profil en long, raccords de ponts, marquage)', version: VERSION, date: '2026-12-26', moduleNom: 'kwelafe-fx-routier.js',
    resume: 'Une route se dessine, elle ne se pose pas sur le terrain : pentes droites et raccords paraboliques de grand rayon, terrain taillé ou rapporté pour la porter, raccord en S au bout d\'un pont, marquage au sol selon l\'IISR (largeur unité, modulations T1, T\'1, T2, T3, ligne continue quand la visibilité manque).',
    quand: ['rue ou route posée sur un relief relevé (laser, maille de quelques mètres)', 'chaussée qui arrive sur un pont', 'lignes de marquage absentes de la photo aérienne'],
    regles: [
      'Ne jamais poser une chaussée directement sur le relief : passer par profil(S, G), qui tient la pente et les rayons de la catégorie et borne l\'écart au terrain (tol).',
      'Près d\'un bâtiment, une tolérance faible (30 cm environ) : le pied des façades ne doit pas sortir de terre ni s\'enfoncer.',
      'Un carrefour et le bout d\'un pont sont des points tenus (fixes) : toutes les rues qui s\'y rejoignent y prennent la même hauteur.',
      'La chaussée d\'approche d\'un pont suit raccordPont : courbe en S, jamais une rampe droite qui fait un angle avec le tablier et avec la rue.',
      'Le marquage d\'un réseau se calcule sur l\'axe des rues qui dessine la chaussée (reseau) : jamais des traits lus sur la photo et posés tels quels, ils tombent à côté des voies.',
      'La photo aérienne dit seulement si une petite rue est marquée (couverture) ; les rues principales et hors agglomération reçoivent toujours leurs lignes.',
      'STOP : ligne continue de 0,50 m ; CÉDEZ-LE-PASSAGE : T\'2 de 0,50 m ; effet des feux : T\'2 de 0,15 m, et aucune quand un passage piéton précède le feu. Seulement là où le panneau ou le feu existe (relevé), et sur la moitié de ceux qui arrivent ; en giratoire, à chaque entrée.',
      'Axe continu à l\'approche d\'un STOP, d\'un CÉDEZ-LE-PASSAGE ou d\'un feu (10 m en ville, 20 m hors agglomération), ligne d\'avertissement T3 avant ; les lignes s\'interrompent sur les passages piétons.',
      'Passage piéton recalé sur l\'axe de la rue qu\'il traverse, bandes de 0,50 m et vides de 0,50 m sur toute la largeur de la chaussée ; flèches de sélection seulement sur une approche à deux voies ou plus dans le même sens, selon les sorties qui existent.',
      'Voie de tourne-à-gauche seulement quand la fiche de la route dit trois voies à double sens et qu\'une sortie à gauche existe : ligne continue côté sens inverse, T3 côté voie directe, flèches « à gauche » seules ; sinon rien.',
      'Carrefour giratoire : terre-plein central bordé d\'une ligne continue de 3u, sans coupure aux entrées ; voies de l\'anneau en T\'1 (ville) ou T1 de 2u ; rive extérieure continue hors agglomération ; à l\'approche, rives en T\'3 de 3u (IISR art. 117-2 C). En ville, seulement sur un anneau qu\'on sait marqué.',
      'Hachures et zébras : seulement sur un îlot peint qu\'un relevé montre ; un îlot en bordures (le cas ordinaire, IISR art. 117-2 B) n\'en reçoit pas, et aucun îlot n\'est inventé.',
      'Inscription « STOP » seulement en complément d\'une ligne STOP, à 2 m en amont, au milieu de la voie qui arrive : lettres de 1,50 m de long en ville, 3 à 4 m au-delà de 50 km/h (IISR art. 118-7).',
      'Une rue très courte entre deux carrefours garde ses lignes transversales ; un panneau STOP se rattache au carrefour qui est devant lui, même quand son poteau ne trouve pas de place.',
      'Places de stationnement et lignes jaunes : seulement ce que la photo montre (traits vus au même pas, rien sous un toit) ; ne jamais en poser par règle.',
      'Pas de ligne axiale sous 5,20 m de chaussée ; ligne continue dans un virage où la visibilité est sous la distance de l\'IISR pour la vitesse.',
      'Une chaussée abîmée se calcule par degats : la roue, l\'image et l\'eau lisent les mêmes creux ; les trous sont dans le passage des roues, jamais dans un carrefour, un gué ni sur un passage piéton ; l\'eau baisse partout d\'autant, les trous peu profonds sèchent les premiers ; une pente garde peu d\'eau.',
      'Toute valeur du CDC garde sa source et son niveau ; une valeur « repère » se fait valider avant une vente.'
    ]
  };
  var API = { version: VERSION, CDC: CDC, categorie: categorie, profil: profil, audit: audit, raccordPont: raccordPont, marquage: marquage, tracer: tracer, couverture: couverture, reseau: reseau, CODES: CODES, structure: structure, degats: degats, visibilite: visibilite,
    regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR, etat: function () { return { version: VERSION }; } };
  global.KwFX_ROUTIER = API;
  if (global.KwFX) global.KwFX.routier = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
