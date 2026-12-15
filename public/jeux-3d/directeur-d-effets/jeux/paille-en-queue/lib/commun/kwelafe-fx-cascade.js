/*!
 * KwFX Cascade  v1.0 « Cascade péi » : cascades, bassins et rivières de La Réunion (Voile de la Mariée, Langevin, Bassin la Paix, Rivière des Marsouins)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Module de KwFX (7 décembre 2026). Il sait installer dans n'importe quel jeu : une chute d'eau (voile de brins, jet en parabole, plusieurs paliers),
 * son bassin (contour irrégulier, profondeur, ondes, écume), la rivière qui l'alimente et celle qui en repart (méandres, rapides, cascadelles, vasques),
 * les rochers et la paroi, les embruns et la brume, l'arc-en-ciel, le débit selon la météo (étiage, normal, pluie, crue). Tout est fabriqué par le code :
 * aucune image, aucun droit à vérifier. Les fonctions de calcul (hydraulique, profondeur, courant, creusement du terrain, son) servent aussi au gameplay.
 *
 *   <script src="kwelafe-fx-cascade.js"></script>                          (seul ; THREE est fourni par le jeu)
 *   const plan = KwFX_CASCADE.planifier({ profil: 'voile', type: 'complexe', centre: {x:0, z:0}, cap: 0, niveauBas: 0, graine: 7, qualite: 'moyen' });
 *   const eau = KwFX_CASCADE.appliquer(THREE, scene, plan, { meteo: 'normal', heure: 10, metre: 1 });
 *   // dans la boucle EXISTANTE du jeu :  eau.maj(deltaSecondes, camera);
 *   eau.meteo('crue');  eau.regler('faible');  eau.liberer();
 *   KwFX_CASCADE.profondeur(plan, x, z)   // mètres d'eau au point (0 hors de l'eau) : nage, noyade, pêche
 *   KwFX_CASCADE.courant(plan, x, z)      // { vx, vz, vitesse } : l'eau emporte le joueur
 *   KwFX_CASCADE.creusement(plan, x, z)   // mètres à retirer du relief du jeu pour loger bassin et lit
 *   KwFX_CASCADE.niveauEau(plan, x, z)    // niveau de l'eau de l'aval au point : pose le relief du jeu le long de la rivière
 *   KwFX_CASCADE.volumeSon(plan, x, z)    // { volume, grave } : bruit blanc filtré de la sonothèque, jamais de voix
 *   KwFX_CASCADE.risqueCrue(pluieMm)      // 0 à 1 : « ne jamais se baigner pendant ou après la pluie »
 *   KwFX_CASCADE.savoir                   // tout ce que KwFX sait de l'eau qui tombe (aussi dans KwFX.iakwfx.savoirs)
 *
 * HONNÊTETÉ : les hauteurs, largeurs et débits des profils sont des valeurs de jeu inspirées de lieux réels, pas des mesures. Le bassin n'a pas de
 * reflets exacts (ciel simulé par une teinte de Fresnel), pas de simulation de fluide. Le rendu n'a pas été mesuré sur iPhone ni iPad.
 */
(function (global) {
  'use strict';
  var TAU = Math.PI * 2, G = 9.81;

  /* ============================================================ outils : hasard et bruit, toujours reproductibles */
  function alea(s) { var a = (s == null ? 1 : s) >>> 0 || 1; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash(ix, iz, g) { var h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(g | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function lisse(t) { return t * t * (3 - 2 * t); }
  function bruit(x, z, g) { var ix = Math.floor(x), iz = Math.floor(z), fx = lisse(x - ix), fz = lisse(z - iz); var a = hash(ix, iz, g), b = hash(ix + 1, iz, g), c = hash(ix, iz + 1, g), d = hash(ix + 1, iz + 1, g); return (a + (b - a) * fx) * (1 - fz) + (c + (d - c) * fx) * fz; }
  function fbm(x, z, g) { return bruit(x, z, g) * 0.6 + bruit(x * 2.1, z * 2.1, g + 7) * 0.3 + bruit(x * 4.3, z * 4.3, g + 13) * 0.1; }
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function melanger(a, b, t) { return a + (b - a) * t; }

  /* ============================================================ qualités : le budget de chaque niveau (cible 60 i/s iPhone récent, plancher 30 Android d'entrée de gamme) */
  var QUALITES = {
    faible: { brinsPart: 0.4, brume: 70, embruns: 50, rochers: 0.4, pas: 3.0, contour: 20, segments: 8, arc: false },
    moyen: { brinsPart: 0.7, brume: 170, embruns: 120, rochers: 0.75, pas: 2.0, contour: 32, segments: 12, arc: true },
    eleve: { brinsPart: 1.0, brume: 320, embruns: 240, rochers: 1.0, pas: 1.5, contour: 48, segments: 16, arc: true }
  };
  var ORDRE_Q = ['faible', 'moyen', 'eleve'];
  var _memoQ = { bas: 0, haut: 0 };
  /* baisse tout de suite sous 40 i/s, remonte seulement après 3 mesures consécutives au-dessus de 57 : jamais de va-et-vient */
  function qualiteAuto(fps, courante, memo) {
    var m = memo || _memoQ, i = Math.max(0, ORDRE_Q.indexOf(courante));
    if (!(fps > 0)) return { qualite: ORDRE_Q[i], raison: 'pas de mesure' };
    if (fps < 40) { m.haut = 0; m.bas++; if (i > 0) return { qualite: ORDRE_Q[i - 1], raison: 'images par seconde basses (' + Math.round(fps) + ')' }; return { qualite: ORDRE_Q[0], raison: 'déjà au plus bas' }; }
    m.bas = 0;
    if (fps > 57) { m.haut++; if (m.haut >= 3 && i < ORDRE_Q.length - 1) { m.haut = 0; return { qualite: ORDRE_Q[i + 1], raison: 'marge confortable' }; } } else m.haut = 0;
    return { qualite: ORDRE_Q[i], raison: 'stable' };
  }

  /* ============================================================ profils : quelle chute, quel bassin (valeurs de JEU inspirées de lieux réels, voir le savoir) */
  var PROFILS = {
    voile: {
      nom: 'Voile de la Mariée (grande chute en voile, cirque de Salazie)', note: 'long voile ondulant qui tombe de très haut dans un vaste bassin ; végétation luxuriante',
      hauteur: 46, largeur: 7, debit: 0.9, paliers: 1, ondulation: 1.0, brins: 26, bassin: { rayon: 12, profondeur: 4.2, forme: 0.14 },
      eau: { clair: '#8fd6cf', profond: '#17788a', rive: '#5fa089', ecume: '#f4fbfb' }, roche: 'basalte', mousse: 0.8, colonnes: 0, ciel: '#bcd6dc'
    },
    langevin: {
      nom: 'Cascade Langevin (Grand Galet, plusieurs chutes sur une paroi)', note: 'plusieurs petites chutes sur une paroi couverte de végétation, grand bassin d\'eau claire bleu profond (office du tourisme)',
      hauteur: 30, largeur: 18, debit: 1.6, paliers: 3, ondulation: 0.4, brins: 30, bassin: { rayon: 17, profondeur: 6, forme: 0.22 },
      eau: { clair: '#6cc3dd', profond: '#145f9c', rive: '#4f9a86', ecume: '#f4fbfd' }, roche: 'basalte', mousse: 0.65, colonnes: 0, ciel: '#bcd8e6'
    },
    prisme: {
      nom: 'Bassin la Paix (coulée de lave prismée, Rivière des Roches)', note: 'chute courte sur des orgues basaltiques, bassin rond',
      hauteur: 11, largeur: 9, debit: 1.1, paliers: 1, ondulation: 0.25, brins: 18, bassin: { rayon: 9, profondeur: 3.4, forme: 0.07 },
      eau: { clair: '#7fc4b6', profond: '#1c5f5e', rive: '#4a8a6a', ecume: '#f2f8f4' }, roche: 'prisme', mousse: 0.5, colonnes: 46, ciel: '#c0d4d0'
    },
    torrent: {
      nom: 'Rivière des Marsouins à Takamaka (torrent à cascadelles et vasques)', note: 'plusieurs chutes et bassins le long d\'une rivière, canyoning',
      hauteur: 9, largeur: 8, debit: 2.2, paliers: 2, ondulation: 0.3, brins: 20, bassin: { rayon: 8, profondeur: 3, forme: 0.18 },
      eau: { clair: '#86cdd2', profond: '#1f7285', rive: '#5a9a78', ecume: '#f6fbfb' }, roche: 'basalte', mousse: 0.9, colonnes: 0, ciel: '#bcd4d8'
    },
    troudefer: {
      nom: 'Trou de Fer (Bras de Caverne, plusieurs sauts dans un canyon étroit)', note: 'chutes très hautes dans un canyon étroit, en quatre sauts ; valeurs de JEU (hauteur réduite à ce que la caméra peut montrer)',
      hauteur: 120, largeur: 6, debit: 1.3, paliers: 4, ondulation: 0.35, brins: 22, bassin: { rayon: 9, profondeur: 5, forme: 0.12 },
      eau: { clair: '#7fc9d2', profond: '#1b6479', rive: '#4f8f74', ecume: '#f4fafa' }, roche: 'basalte', mousse: 1.0, colonnes: 0, ciel: '#b4ccd2'
    }
  };

  /* météo de l'eau : multiplicateur de débit, trouble, couleur de crue (eau rousse après de fortes pluies : observation à recouper), baignade */
  var METEOS = {
    sec: { nom: 'Étiage', debit: 0.45, trouble: 0.0, crue: 0.0, brume: 0.6, baignade: true },
    normal: { nom: 'Débit normal', debit: 1.0, trouble: 0.0, crue: 0.0, brume: 1.0, baignade: true },
    pluie: { nom: 'Pluie', debit: 1.7, trouble: 0.35, crue: 0.15, brume: 1.3, baignade: false },
    crue: { nom: 'Crue', debit: 3.6, trouble: 0.9, crue: 1.0, brume: 1.8, baignade: false }
  };

  /* ============================================================ hydraulique : pièces de calcul pures (testées sans navigateur) */
  /* Déversoir à seuil épais : Q = 1,7 · b · H^1,5  (b largeur en m, H charge en m, Q en m³/s) ; profondeur critique hc = 2/3 H ; vitesse au seuil = Q / (b · hc).
   * Chute libre : vitesse d'arrivée = √(2 g h), temps de chute = √(2 h / g), portée du jet = vitesse au seuil × temps de chute. */
  function hydraulique(hauteur, debit, largeur) {
    var H = Math.pow(debit / (1.7 * largeur), 2 / 3), hc = H * 2 / 3, u0 = debit / (largeur * hc), t = Math.sqrt(2 * hauteur / G);
    return { epaisseur: H, profondeurSeuil: hc, vitesseSeuil: u0, tempsChute: t, vitesseImpact: Math.sqrt(2 * hauteur * G), portee: u0 * t };
  }
  /* risque de crue : 0 (rien) à 1 (très probable), selon la pluie des dernières heures en mm ; courbe de jeu (les rivières de l'île montent vite) */
  function risqueCrue(pluieMm) { return borne(1 - Math.exp(-Math.max(0, pluieMm || 0) / 45), 0, 1); }
  /* un arc-en-ciel n'existe que si le soleil est entre 0 et 42° au-dessus de l'horizon (rayon de l'arc : 42° autour du point opposé au soleil) */
  function arcEnCielVisible(hauteurSoleilDeg) { return hauteurSoleilDeg > 1 && hauteurSoleilDeg < 42; }
  function hauteurSoleilDeg(heure) { return Math.max(0, Math.sin(Math.PI * (heure - 6) / 12)) * 78; }   // 78° à midi : La Réunion est à 21° de latitude sud

  /* ============================================================ repère local : u = latéral, v = vers l'aval ; cap = direction de l'aval (0 : vers +z) */
  function repere(centre, cap) {
    var s = Math.sin(cap), c = Math.cos(cap);
    return { x: function (u, v) { return centre.x + u * c + v * s; }, z: function (u, v) { return centre.z - u * s + v * c; },
      u: function (x, z) { return (x - centre.x) * c - (z - centre.z) * s; }, v: function (x, z) { return (x - centre.x) * s + (z - centre.z) * c; }, cap: cap };
  }

  /* contour du bassin : N rayons autour du centre, plus ou moins ronds (forme = écart) ; ellipse allongée selon u pour les bassins larges */
  function contourBassin(R, forme, etire, graine, n) {
    var out = [], i;
    for (i = 0; i < n; i++) { var a = i / n * TAU, r = R * (1 + (fbm(Math.cos(a) * 1.4 + 5, Math.sin(a) * 1.4 + 5, graine + 31) - 0.5) * 2 * forme); out.push({ a: a, r: r * (1 + (etire - 1) * Math.pow(Math.abs(Math.sin(a)), 2)) }); }
    return out;
  }
  function rayonContour(contour, a) {   // rayon du contour dans la direction a (interpolation linéaire)
    var n = contour.length, t = ((a % TAU) + TAU) % TAU / TAU * n, i = Math.floor(t) % n, f = t - Math.floor(t);
    return melanger(contour[i].r, contour[(i + 1) % n].r, f);
  }

  /* la paroi suit l'escalier des paliers : un mur derrière chaque chute, une marche (replat) entre deux chutes ; le mur ne dépasse jamais l'amont de la lèvre */
  function parois(chutes, hauteur, niveauBas) {
    var d = [];
    chutes.forEach(function (ch, k) {
      var dernier = k === chutes.length - 1;
      d.push({ genre: 'mur', u: Math.max(ch.largeur * 1.7, 48), v: ch.v0 - 0.5, yBas: ch.yBas - (dernier ? 1 : 0.15), yHaut: ch.yHaut + (k === 0 ? hauteur * 0.12 : 0.4) });
      if (!dernier) d.push({ genre: 'marche', u: Math.max(ch.largeur * 1.7, 48), y: ch.yBas, v0: ch.v0 - 0.5, v1: chutes[k + 1].v0 - 0.5 });
    });
    return d;
  }

  /* planifier : le plan complet d'une chute, d'un bassin, d'une rivière ; déterministe (même graine, même cascade) */
  function planifier(o) {
    o = o || {};
    var profil = PROFILS[o.profil] ? o.profil : 'voile', P = PROFILS[profil], qualite = QUALITES[o.qualite] ? o.qualite : 'moyen', Q = QUALITES[qualite];
    var type = ['complexe', 'cascade', 'bassin', 'riviere'].indexOf(o.type) >= 0 ? o.type : 'complexe', graine = o.graine == null ? 1 : o.graine, R = alea(graine * 6151 + 29);
    var centre = o.centre || { x: 0, z: 0 }, cap = o.cap || 0, rep = repere(centre, cap), niveauBas = o.niveauBas || 0;
    var hauteur = (o.hauteur || P.hauteur) * (type === 'bassin' ? 0.12 : 1), largeur = o.largeur || P.largeur, debit = (o.debit || P.debit);
    if (type === 'riviere') hauteur = 0;
    var avecChute = type !== 'riviere' && hauteur > 0.2, avecBassin = type !== 'riviere', avecLit = type !== 'bassin';
    var paliers = avecChute ? Math.max(1, o.paliers || P.paliers) : 0, hyd = avecChute ? hydraulique(hauteur / paliers, debit, largeur) : null;
    // --- chutes : un palier = une chute avec sa portée ; les paliers hauts s'étalent vers l'amont (le dernier tombe dans le bassin)
    var chutes = [], vasques = [], v = 0, yTop = niveauBas + hauteur, k, j;
    if (avecChute) {
      var parts = [], tot = 0; for (k = 0; k < paliers; k++) { parts.push(0.6 + R() * 0.8); tot += parts[k]; }
      var hautPalier = [], reculs = [], longueurs = [];
      for (k = 0; k < paliers; k++) { hautPalier.push(hauteur * parts[k] / tot); longueurs.push(hydraulique(hautPalier[k], debit, largeur * (1 - 0.1 * k))); }
      // le dernier palier a sa lèvre en v = 0 et tombe dans le bassin ; chaque palier plus haut est reculé vers l'amont de sa portée et d'une marche de 2,5 à 4,5 m
      reculs[paliers - 1] = 0; for (k = paliers - 2; k >= 0; k--) reculs[k] = reculs[k + 1] - longueurs[k].portee - (2.5 + R() * 2);
      var y = yTop;
      for (k = 0; k < paliers; k++) {
        var h = hautPalier[k], hk2 = longueurs[k], lw = largeur * (1 - 0.1 * k), nb = Math.max(4, Math.round(P.brins * (lw / largeur) * Q.brinsPart));
        chutes.push({ palier: k, yHaut: y, yBas: y - h, hauteur: h, v0: reculs[k], portee: hk2.portee, largeur: lw, nbBrins: nb, hyd: hk2 });
        if (k < paliers - 1) vasques.push({ x: rep.x(0, reculs[k] + hk2.portee * 0.7), z: rep.z(0, reculs[k] + hk2.portee * 0.7), u: 0, v: reculs[k] + hk2.portee * 0.7, y: y - h, rayon: lw * 0.55 + 1.2, profondeur: 0.6 + h * 0.05 });
        y -= h;
      }
    }
    // --- bassin : au pied du dernier palier, l'impact tombe vers l'amont du bassin
    var derniere = chutes[chutes.length - 1], portee = derniere ? derniere.portee : 0, vImpact = derniere ? derniere.v0 + portee : 0;
    var rb = P.bassin.rayon * (type === 'bassin' ? 0.8 : 1), etire = largeur > 14 ? 1.25 : 1.0;
    var bassin = null;
    if (avecBassin) {
      var cv = vImpact + rb * 0.42, contour = contourBassin(rb, P.bassin.forme, etire, graine, Q.contour);
      bassin = { u: 0, v: cv, x: rep.x(0, cv), z: rep.z(0, cv), y: niveauBas, rayon: rb, profondeur: P.bassin.profondeur, contour: contour, impact: { u: 0, v: vImpact, x: rep.x(0, vImpact), z: rep.z(0, vImpact) } };
    }
    // --- rivière : amont (arrive à la lèvre de la chute) et aval (repart du bassin) ; méandres, rapides, cascadelles, vasques. L'eau ne remonte jamais.
    var lit = { amont: [], aval: [], vasquesLit: [] };
    function tracer(v0, y0, sens, longueur, larg0, penteMoy, graineLit, monte) {   // sens : +1 vers l'aval, -1 vers l'amont ; monte : le lit s'élève en s'éloignant (amont)
      var pts = [], s = 0, yy = y0, vv = v0, pas = Q.pas, Rr = alea(graineLit);
      while (s < longueur) {
        var nu = (fbm(s / 22, 11, graineLit + 3) - 0.5) * 2 * 4.5, w = larg0 * (0.85 + 0.3 * fbm(s / 17, 9, graineLit + 5));
        var marche = fbm(s / 11, 7, graineLit + 9) > 0.66 && Rr() < 0.35, pente = Math.max(0, penteMoy * (0.4 + 1.2 * fbm(s / 14, 2, graineLit + 11)));
        var chuteLoc = marche ? (0.5 + Rr() * 1.7) : 0, reg = (chuteLoc > 0 || pente > 0.09) ? 2 : pente > 0.035 ? 1 : 0;
        pts.push({ u: nu, v: vv, y: yy, larg: w, reg: reg, pente: pente, s: s });
        yy += (monte ? 1 : -1) * (pas * pente + chuteLoc); vv += sens * pas; s += pas;
        if (chuteLoc > 0.8 && !monte) lit.vasquesLit.push({ u: nu, v: vv, y: yy, rayon: w * 0.75 + 1.5, profondeur: 0.5 + chuteLoc * 0.5 });
      }
      return pts;
    }
    if (avecLit) {
      var longLit = o.longueurLit || 60, longAmont = type === 'cascade' ? 18 : longLit * 0.5, longAval = type === 'cascade' ? 22 : longLit;
      if (avecChute) lit.amont = tracer(chutes[0].v0, chutes[0].yHaut, -1, longAmont, largeur * 0.8, 0.03, graine * 31 + 5, true);
      var vDepart = bassin ? bassin.v + bassin.rayon * 0.92 : 0;
      lit.aval = tracer(vDepart, niveauBas - 0.02, 1, longAval, (type === 'riviere' ? largeur : Math.max(4, largeur * 0.55)), type === 'riviere' ? 0.06 : 0.045, graine * 17 + 3, false);
      for (j = 1; j < lit.aval.length; j++) if (lit.aval[j].y > lit.aval[j - 1].y) lit.aval[j].y = lit.aval[j - 1].y;
      for (j = lit.amont.length - 2; j >= 0; j--) if (lit.amont[j].y > lit.amont[j + 1].y) lit.amont[j].y = lit.amont[j + 1].y;   // amont : indice croissant = plus haut
    }
    // --- rochers : au pied de la paroi, autour du bassin, dans le lit ; colonnes basaltiques pour le profil « prisme »
    var rochers = [], colonnes = [], nbR = Math.round((P.roche === 'prisme' ? 38 : 60) * Q.rochers * (avecBassin ? 1 : 0.5)), r;
    for (r = 0; r < nbR; r++) {
      var ang = R() * TAU, uu2, vv2, yy2, tt = R();
      if (bassin && r % 3 !== 0) { var rc = rayonContour(bassin.contour, ang); uu2 = Math.sin(ang) * rc * (1.0 + tt * 0.45); vv2 = bassin.v + Math.cos(ang) * rc * (1.0 + tt * 0.45); yy2 = niveauBas - 0.1 + R() * 0.5; }
      else if (derniere) { uu2 = (R() - 0.5) * largeur * 1.7; vv2 = derniere.v0 + derniere.portee + (R() - 0.2) * 3; yy2 = niveauBas + R() * 0.8; }
      else { var pl = lit.aval[Math.floor(R() * Math.max(1, lit.aval.length))]; if (!pl) continue; uu2 = pl.u + (R() > 0.5 ? 1 : -1) * (pl.larg * 0.5 + R() * 2); vv2 = pl.v; yy2 = pl.y; }
      rochers.push({ x: rep.x(uu2, vv2), y: yy2, z: rep.z(uu2, vv2), u: uu2, v: vv2, s: 0.5 + R() * R() * 2.2, ry: R() * TAU, m: R() < P.mousse ? 1 : 0 });
    }
    if (P.colonnes) {
      var nbC = Math.round(P.colonnes * Q.rochers), parRang = Math.ceil(nbC / 2);
      for (r = 0; r < nbC; r++) {   // orgues : deux rangs de colonnes hexagonales serrées derrière et autour de la chute, hauteurs inégales, jamais plus hautes que la lèvre
        var rang = r % 2, ua = (((r >> 1) + 0.5 + (R() - 0.5) * 0.3) / parRang - 0.5) * largeur * 3.2, va = -0.8 - rang * 1.1 - R() * 0.4, hc2 = hauteur * (0.5 + R() * 0.45) * (1 - Math.abs(ua) / (largeur * 1.6) * 0.35);
        colonnes.push({ x: rep.x(ua, va + (derniere ? derniere.v0 : 0)), y: niveauBas, z: rep.z(ua, va + (derniere ? derniere.v0 : 0)), u: ua, h: Math.max(1.2, hc2), r: 0.62 + R() * 0.2 });
      }
    }
    return { version: '1.0', profil: profil, type: type, qualite: qualite, graine: graine, centre: centre, cap: cap, niveauBas: niveauBas, hauteur: hauteur, largeur: largeur, debit: debit,
      hyd: hyd, chutes: chutes, vasques: vasques.concat(lit.vasquesLit.map(function (q2) { return { x: rep.x(q2.u, q2.v), z: rep.z(q2.u, q2.v), u: q2.u, v: q2.v, y: q2.y, rayon: q2.rayon, profondeur: q2.profondeur }; })),
      bassin: bassin, lit: lit, rochers: rochers, colonnes: colonnes, rep: rep, paroi: avecChute ? { dalles: parois(chutes, hauteur, niveauBas) } : null, eau: P.eau, ciel: P.ciel, mousse: P.mousse, roche: P.roche, ondulation: P.ondulation };
  }

  /* ============================================================ gameplay : l'eau comme élément du monde (profondeur, courant, creusement, son) */
  function pointLit(plan, x, z) {   // point de lit le plus proche : { d, p, tx, tz } ou null
    var L = plan.lit, best = null, rep = plan.rep, u = rep.u(x, z), v = rep.v(x, z), i, k, lst = [L.amont, L.aval];
    for (k = 0; k < 2; k++) for (i = 0; i < lst[k].length; i++) { var p = lst[k][i], d = Math.hypot(u - p.u, v - p.v); if (!best || d < best.d) { var q = lst[k][Math.min(lst[k].length - 1, i + 1)], r = lst[k][Math.max(0, i - 1)], du = q.u - r.u, dv = q.v - r.v, nn = Math.hypot(du, dv) || 1;
      best = { d: d, p: p, du: du / nn, dv: dv / nn, aval: k === 1 }; } }
    return best;
  }
  function dansBassin(plan, x, z) {
    var b = plan.bassin; if (!b) return null; var u = plan.rep.u(x, z) - b.u, v = plan.rep.v(x, z) - b.v, d = Math.hypot(u, v), a = Math.atan2(u, v), rc = rayonContour(b.contour, a);
    return { d: d, rc: rc, dedans: d < rc, t: d / rc };
  }
  /* niveau de l'eau de l'aval au point (x, z) : moyenne pondérée par la distance du bassin, des vasques et du lit aval ; sert à poser le relief du jeu le long de la rivière */
  function niveauEau(plan, x, z) {
    var sw = 0, sy = 0, rep = plan.rep;
    function ajoute(px, pz, y) { var d2 = (x - px) * (x - px) + (z - pz) * (z - pz), k = 1 / ((d2 + 9) * (d2 + 9)); sw += k; sy += y * k; }
    if (plan.bassin) ajoute(plan.bassin.x, plan.bassin.z, plan.bassin.y);
    plan.vasques.slice(Math.max(0, plan.chutes.length - 1)).forEach(function (q) { ajoute(q.x, q.z, q.y); });   // sans les vasques des paliers (en altitude)
    plan.lit.aval.forEach(function (p) { ajoute(rep.x(p.u, p.v), rep.z(p.u, p.v), p.y); });
    return sw ? sy / sw : plan.niveauBas;
  }
  function profLit(p, d) { var t = d / (p.larg * 0.5); return (p.reg === 0 ? 0.7 : p.reg === 1 ? 0.4 : 0.25) * (1 - t * t); }   // lit : cuvette plus profonde en eau calme
  function profondeur(plan, x, z) {
    var best = 0, b = dansBassin(plan, x, z), i;
    if (b && b.dedans) best = plan.bassin.profondeur * Math.pow(Math.max(0, 1 - b.t * b.t), 0.8);
    for (i = 0; i < plan.vasques.length; i++) { var q = plan.vasques[i], d = Math.hypot(x - q.x, z - q.z); if (d < q.rayon) best = Math.max(best, q.profondeur * (1 - (d / q.rayon) * (d / q.rayon))); }
    var pl = pointLit(plan, x, z); if (pl && pl.d < pl.p.larg * 0.5) best = Math.max(best, profLit(pl.p, pl.d));
    return best;
  }
  function courant(plan, x, z) {
    var pl = pointLit(plan, x, z), b = dansBassin(plan, x, z), vx = 0, vz = 0, rep = plan.rep;
    if (pl && pl.d < pl.p.larg * 0.5) {
      var vit = (pl.p.reg === 0 ? 0.5 : pl.p.reg === 1 ? 1.4 : 2.6) * (0.6 + 0.4 * plan.debit) * (1 - (pl.d / (pl.p.larg * 0.5)) * 0.5), s = Math.sin(rep.cap), c = Math.cos(rep.cap);
      var sg = pl.aval ? 1 : -1, tu = pl.du * sg, tv = pl.dv * sg; vx = (tu * c + tv * s) * vit; vz = (-tu * s + tv * c) * vit;
    } else if (b && b.dedans) {   // le bassin : un lent mouvement vers la sortie (aval), plus vif près de l'impact
      var s2 = Math.sin(rep.cap), c2 = Math.cos(rep.cap), ap = plan.bassin.impact, dd = Math.hypot(x - ap.x, z - ap.z), v0 = 0.25 + 1.2 * Math.exp(-dd / 4); vx = s2 * v0; vz = c2 * v0;
    }
    return { vx: vx, vz: vz, vitesse: Math.hypot(vx, vz) };
  }
  function creusement(plan, x, z) {   // mètres à retirer du relief du jeu pour loger le bassin (cuvette), les vasques et le lit
    var c = 0, b = dansBassin(plan, x, z), i;
    if (b && b.t < 1.35) { var t = b.t / 1.0; c = Math.max(c, t < 1 ? plan.bassin.profondeur * Math.pow(1 - t * t, 0.8) + 0.2 : 0.2 * (1.35 - t) / 0.35); }
    for (i = 0; i < plan.vasques.length; i++) { var q = plan.vasques[i], d = Math.hypot(x - q.x, z - q.z); if (d < q.rayon * 1.2) c = Math.max(c, q.profondeur * Math.max(0, 1 - (d / q.rayon) * (d / q.rayon)) + 0.1); }
    var pl = pointLit(plan, x, z); if (pl && pl.d < pl.p.larg * 0.5) c = Math.max(c, profLit(pl.p, pl.d) + 0.1); else if (pl && pl.d < pl.p.larg * 0.7) c = Math.max(c, 0.1 * (1 - (pl.d - pl.p.larg * 0.5) / (pl.p.larg * 0.2)));   // rive en pente douce
    return c;
  }
  function volumeSon(plan, x, z, meteo) {   // bruit blanc filtré : plus on est loin, plus il est grave et faible
    var ap = plan.bassin ? plan.bassin.impact : { x: plan.centre.x, z: plan.centre.z }, d = Math.hypot(x - ap.x, z - ap.z), M = METEOS[meteo] || METEOS.normal;
    var puissance = Math.min(2.2, Math.sqrt(Math.max(0.05, plan.debit * M.debit)) * (0.5 + Math.min(1, (plan.hauteur || 1) / 40) * 0.8));
    var ech = 7 + (plan.hauteur || 0) * 0.35, vol = borne(puissance * 0.5 / (1 + Math.pow(d / ech, 2)), 0, 1);
    return { volume: vol, grave: Math.round(melanger(9000, 700, borne(d / (ech * 6), 0, 1))) };
  }
  function ambiance(profil, meteo, heure) {
    var P = PROFILS[profil] || PROFILS.voile, M = METEOS[meteo] || METEOS.normal, h = heure == null ? 11 : heure, soleil = Math.max(0, Math.sin(Math.PI * (h - 6) / 12));
    return { debit: M.debit, trouble: M.trouble, crue: M.crue, brume: M.brume, baignade: M.baignade, lumiere: 0.3 + soleil * 0.7, arcEnCiel: arcEnCielVisible(hauteurSoleilDeg(h)) && M.brume >= 0.6 && meteo !== 'crue', hauteurSoleil: hauteurSoleilDeg(h), nom: M.nom, eau: P.eau };
  }

  /* ============================================================ géométrie pure (tableaux typés ; testée sans navigateur) */
  /* la chute : un ruban par brin, qui suit la PARABOLE du jet (portée × s, hauteur × s²) ; on les tire dans le désordre pour que « regler » retire des brins au hasard */
  function donneesChute(plan, qualite) {
    var Q = QUALITES[qualite] || QUALITES[plan.qualite], S = Q.segments, R = alea(plan.graine * 977 + 5), brins = [], c, i;
    plan.chutes.forEach(function (ch) {
      for (i = 0; i < ch.nbBrins; i++) {
        var u0 = ((i + 0.5) / ch.nbBrins - 0.5) * ch.largeur + (R() - 0.5) * (ch.largeur / ch.nbBrins) * 0.5, w = (ch.largeur / ch.nbBrins) * (1.15 + R() * 0.5);
        brins.push({ ch: ch, u0: u0, w: w, ph: R() * TAU, graine: R(), amp: plan.ondulation * (0.2 + R() * 0.5), fr: 0.6 + R() * 0.9 });
      }
    });
    for (i = brins.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)), t = brins[i]; brins[i] = brins[j]; brins[j] = t; }   // mélangés : réduire le nombre de brins dessinés n'ouvre pas un trou
    var D = { p: [], uv: [], g: [], l: [], i: [], brins: brins.length, indicesParBrin: S * 6, sommetsParBrin: (S + 1) * 2 }, rep = plan.rep;
    brins.forEach(function (b, bi) {
      var ch = b.ch, base = D.p.length / 3, k;
      for (k = 0; k <= S; k++) {
        var s = k / S, y = ch.yHaut - ch.hauteur * s * s, v = ch.v0 + ch.portee * s, ond = b.amp * Math.sin(s * TAU * b.fr + b.ph) * Math.min(1, s * 3) * (ch.largeur * 0.12), u = b.u0 * (1 + s * 0.08) + ond, w = b.w * (0.5 + 0.5 * s + 0.35);
        var l = rep.x(u - w / 2, v), l2 = rep.z(u - w / 2, v), r = rep.x(u + w / 2, v), r2 = rep.z(u + w / 2, v);
        D.p.push(l, y, l2, r, y, r2); D.uv.push(0, s, 1, s); D.g.push(b.graine, b.graine); D.l.push(ch.hauteur, ch.hauteur);
        if (k > 0) { var a = base + (k - 1) * 2; D.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
    });
    return D;
  }
  /* bassins : un éventail (centre → contour) par bassin ou vasque, plusieurs anneaux ; aR = 0 au centre, 1 au bord ; aC = point d'impact (origine des ondes) */
  function eventail(D, cx, cz, y, rot, contourFn, n, anneaux, ix, iz) {   // rot : cap du repère local (u, v) dans le monde
    var base = D.p.length / 3, a, r, c = Math.cos(rot), s = Math.sin(rot);
    for (r = 0; r <= anneaux; r++) for (a = 0; a < n; a++) { var ang = a / n * TAU, rc = contourFn(ang), t = r / anneaux, lu = Math.sin(ang) * rc * t, lv = Math.cos(ang) * rc * t; D.p.push(cx + lu * c + lv * s, y, cz - lu * s + lv * c); D.r.push(t); D.c.push(ix, iz); }
    for (r = 0; r < anneaux; r++) for (a = 0; a < n; a++) { var a1 = (a + 1) % n, p0 = base + r * n + a, p1 = base + r * n + a1, p2 = base + (r + 1) * n + a, p3 = base + (r + 1) * n + a1; D.i.push(p0, p2, p1, p1, p2, p3); }
  }
  function donneesBassin(plan, qualite) {
    var Q = QUALITES[qualite] || QUALITES[plan.qualite], D = { p: [], r: [], c: [], i: [] };
    if (plan.bassin) { var b = plan.bassin; eventail(D, b.x, b.z, b.y + 0.02, plan.rep.cap, function (ang) { return rayonContour(b.contour, ang); }, Q.contour, 5, b.impact.x, b.impact.z); }
    plan.vasques.forEach(function (v) { eventail(D, v.x, v.z, v.y + 0.02, 0, function () { return v.rayon; }, 16, 2, v.x, v.z); });
    return D;
  }
  /* le lit : un ruban par tronçon ; aU 0..1 en travers, aS en mètres le long du lit, aReg le régime (0 calme, 1 rapide, 2 cascadelle) */
  function donneesLit(plan) {
    var D = { p: [], u: [], s: [], g: [], i: [] }, rep = plan.rep;
    [plan.lit.amont, plan.lit.aval].forEach(function (L) {
      if (L.length < 2) return; var base = D.p.length / 3, i;
      for (i = 0; i < L.length; i++) {
        var p = L[i], q = L[Math.min(L.length - 1, i + 1)], r = L[Math.max(0, i - 1)], du = q.u - r.u, dv = q.v - r.v, n = Math.hypot(du, dv) || 1, lu = dv / n, lv = -du / n, w = p.larg / 2;
        D.p.push(rep.x(p.u - lu * w, p.v - lv * w), p.y + 0.03, rep.z(p.u - lu * w, p.v - lv * w), rep.x(p.u + lu * w, p.v + lv * w), p.y + 0.03, rep.z(p.u + lu * w, p.v + lv * w));
        D.u.push(0, 1); D.s.push(L === plan.lit.amont ? -p.s : p.s, L === plan.lit.amont ? -p.s : p.s); D.g.push(p.reg, p.reg);   // l'amont s'éloigne de la chute : S négatif pour que le défilement aille vers la chute
        if (i > 0) { var a = base + (i - 1) * 2; D.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
    });
    return D;
  }

  /* ============================================================ le dessin (nécessite THREE, passé en paramètre) */
  var GLSL_BRUIT = 'float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\n' +
    'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}\n';
  var VS_CHUTE = 'attribute vec2 aUV;attribute float aG;attribute float aL;varying vec2 vUV;varying float vG;varying float vL;\n#include <fog_pars_vertex>\nvoid main(){vUV=aUV;vG=aG;vL=aL;vec4 mvPosition=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}';
  var FS_CHUTE = 'uniform float uT;uniform float uDebit;uniform float uComp;uniform float uTrouble;uniform float uCrue;uniform vec3 uEau;uniform vec3 uEcume;uniform vec3 uBoue;varying vec2 vUV;varying float vG;varying float vL;\n#include <fog_pars_fragment>\n' + GLSL_BRUIT +
    'void main(){float across=abs(vUV.x-0.5)*2.0;float edge=1.0-smoothstep(0.45,1.0,across);float sp=uT*(1.4+vUV.y*2.6);\n' +
    'float s1=vn(vec2(vUV.x*6.0+vG*37.0,vUV.y*vL*0.22-sp));float s2=vn(vec2(vUV.x*15.0+vG*11.0,vUV.y*vL*0.5-sp*1.7));float st=s1*0.62+s2*0.38;\n' +
    'float aer=smoothstep(0.1,1.0,vUV.y);vec3 col=mix(uEau,uEcume,clamp(st*0.85+aer*0.55,0.0,1.0));col=mix(col,mix(uBoue,uEcume,clamp(aer*0.45+st*0.25,0.0,0.6)),clamp(uCrue*0.9+uTrouble*0.3,0.0,0.95));\n' +
    'float a=edge*(0.28+0.6*st)*clamp(uDebit,0.0,1.4)*uComp;a*=smoothstep(0.0,0.08,vUV.y);a*=1.0-smoothstep(0.92,1.0,vUV.y)*0.5;\n' +
    'gl_FragColor=vec4(col,clamp(a,0.0,0.95));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}';
  var VS_BASSIN = 'attribute float aR;attribute vec2 aC;varying float vR;varying vec2 vC;varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){vR=aR;vC=aC;vW=(modelMatrix*vec4(position,1.0)).xyz;vec4 mvPosition=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}';
  var FS_BASSIN = 'uniform float uT;uniform float uDebit;uniform float uTrouble;uniform float uCrue;uniform vec3 uRive;uniform vec3 uClair;uniform vec3 uProf;uniform vec3 uEcume;uniform vec3 uCiel;uniform vec3 uBoue;varying float vR;varying vec2 vC;varying vec3 vW;\n#include <fog_pars_fragment>\n' + GLSL_BRUIT +
    'void main(){vec2 d2=vW.xz-vC;float d=length(d2);float rip=sin(d*2.4-uT*3.2)*exp(-d*0.16)*0.5+0.5;float rip2=sin(d*5.1-uT*4.6+1.7)*exp(-d*0.3);\n' +
    'float foam=(1.0-smoothstep(0.0,2.6+uDebit*1.6,d))*(0.45+0.55*vn(vW.xz*2.4+vec2(uT*0.9,-uT*0.6)));float depth=1.0-vR*vR;\n' +
    'vec3 col=mix(uRive,uClair,smoothstep(0.0,0.35,depth));col=mix(col,uProf,smoothstep(0.35,0.95,depth));col+=rip*0.045+rip2*0.03*smoothstep(0.1,0.7,depth);\n' +
    'col=mix(col,uBoue,clamp(uCrue*0.85+uTrouble*0.35,0.0,0.92));col=mix(col,uEcume,clamp(foam*(0.35+0.4*uDebit),0.0,0.9));\n' +
    'vec3 V=normalize(cameraPosition-vW);float fres=pow(1.0-clamp(V.y+rip2*0.03,0.0,1.0),3.0);col=mix(col,uCiel,fres*0.32);\n' +
    'float a=(0.62+0.33*depth)*(1.0-smoothstep(0.88,1.0,vR));gl_FragColor=vec4(col,clamp(a+foam*0.2,0.0,0.97));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}';
  var VS_LIT = 'attribute float aU;attribute float aS;attribute float aG;varying float vU;varying float vS;varying float vG;\n#include <fog_pars_vertex>\nvoid main(){vU=aU;vS=aS;vG=aG;vec4 mvPosition=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}';
  var FS_LIT = 'uniform float uT;uniform float uDebit;uniform float uTrouble;uniform float uCrue;uniform vec3 uClair;uniform vec3 uProf;uniform vec3 uEcume;uniform vec3 uBoue;varying float vU;varying float vS;varying float vG;\n#include <fog_pars_fragment>\n' + GLSL_BRUIT +
    'void main(){float across=abs(vU-0.5)*2.0;float fl=uT*(0.5+vG*1.3)*(0.7+0.3*uDebit);float st=vn(vec2(vU*7.0,vS*1.4-fl))*0.55+vn(vec2(vU*19.0,vS*3.2-fl*1.6))*0.45;\n' +
    'float mousse=smoothstep(0.62,0.86,vn(vec2(vU*11.0,vS*2.4-fl*2.0)))*clamp(vG*0.5,0.0,1.0)*(0.35+0.45*uDebit);vec3 col=mix(uProf,uClair,clamp(0.5+st*0.28-across*0.42,0.0,1.0));\n' +
    'col=mix(col,uBoue,clamp(uCrue*0.85+uTrouble*0.35,0.0,0.92));col=mix(col,uEcume,clamp(mousse,0.0,0.85));float a=(1.0-smoothstep(0.7,1.0,across))*0.88;gl_FragColor=vec4(col,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}';

  function texturePoint(T) {   // petite tache douce, pour la brume et les gouttes
    var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace || t.colorSpace; return t;
  }

  function appliquer(T, scene, plan, o) {
    o = o || {};
    function clair01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    var metre = o.metre || 1, qualite = QUALITES[o.qualite] ? o.qualite : plan.qualite, Q = QUALITES[qualite], libres = [], groupe = new T.Group(), meteoNom = METEOS[o.meteo] ? o.meteo : 'normal', heure = o.heure == null ? 11 : o.heure;
    var amb = ambiance(plan.profil, meteoNom, heure), M = METEOS[meteoNom], E = plan.eau, temps = { v: 0 }, k;
    var rep = plan.rep, couleurs = { eau: new T.Color(E.clair), ecume: new T.Color(E.ecume), prof: new T.Color(E.profond), rive: new T.Color(E.rive), ciel: new T.Color(plan.ciel), boue: new T.Color('#a2653d') };
    function uni(extra) { var u = T.UniformsUtils.merge([T.UniformsLib.fog]); for (var n in extra) u[n] = { value: extra[n] }; return u; }
    groupe.name = 'KwFX-cascade'; groupe.scale.setScalar(metre);
    var uComp = { value: 1 };
    // --- la chute (une seule géométrie, un seul appel de dessin)
    var chute = null, dC = null, idxParBrin = 0, nbBrinsPlein = 0, matChute = null;
    if (plan.chutes.length) {
      dC = donneesChute(plan, plan.qualite); nbBrinsPlein = dC.brins; idxParBrin = dC.indicesParBrin;
      var gC = new T.BufferGeometry(); gC.setAttribute('position', new T.Float32BufferAttribute(dC.p, 3)); gC.setAttribute('aUV', new T.Float32BufferAttribute(dC.uv, 2)); gC.setAttribute('aG', new T.Float32BufferAttribute(dC.g, 1)); gC.setAttribute('aL', new T.Float32BufferAttribute(dC.l, 1)); gC.setIndex(dC.i);
      matChute = new T.ShaderMaterial({ vertexShader: VS_CHUTE, fragmentShader: FS_CHUTE, transparent: true, depthWrite: false, side: T.DoubleSide, fog: true, uniforms: uni({ uT: 0, uDebit: 1, uComp: 1, uTrouble: 0, uCrue: 0, uEau: couleurs.eau, uEcume: couleurs.ecume, uBoue: couleurs.boue }) });
      matChute.uniforms.uComp = uComp; chute = new T.Mesh(gC, matChute); chute.frustumCulled = false; chute.renderOrder = 3; groupe.add(chute); libres.push(gC, matChute);
    }
    // --- bassin et vasques
    var bassinMesh = null, matBassin = null, dB = donneesBassin(plan, plan.qualite);
    if (dB.p.length) {
      var gB = new T.BufferGeometry(); gB.setAttribute('position', new T.Float32BufferAttribute(dB.p, 3)); gB.setAttribute('aR', new T.Float32BufferAttribute(dB.r, 1)); gB.setAttribute('aC', new T.Float32BufferAttribute(dB.c, 2)); gB.setIndex(dB.i);
      matBassin = new T.ShaderMaterial({ vertexShader: VS_BASSIN, fragmentShader: FS_BASSIN, transparent: true, depthWrite: false, side: T.DoubleSide, fog: true,
        uniforms: uni({ uT: 0, uDebit: 1, uTrouble: 0, uCrue: 0, uRive: couleurs.rive, uClair: couleurs.eau, uProf: couleurs.prof, uEcume: couleurs.ecume, uCiel: couleurs.ciel, uBoue: couleurs.boue }) });
      bassinMesh = new T.Mesh(gB, matBassin); bassinMesh.frustumCulled = false; bassinMesh.renderOrder = 1; groupe.add(bassinMesh); libres.push(gB, matBassin);
    }
    // --- le lit
    var litMesh = null, matLit = null, dL = donneesLit(plan);
    if (dL.p.length) {
      var gL = new T.BufferGeometry(); gL.setAttribute('position', new T.Float32BufferAttribute(dL.p, 3)); gL.setAttribute('aU', new T.Float32BufferAttribute(dL.u, 1)); gL.setAttribute('aS', new T.Float32BufferAttribute(dL.s, 1)); gL.setAttribute('aG', new T.Float32BufferAttribute(dL.g, 1)); gL.setIndex(dL.i);
      matLit = new T.ShaderMaterial({ vertexShader: VS_LIT, fragmentShader: FS_LIT, transparent: true, depthWrite: false, side: T.DoubleSide, fog: true,
        uniforms: uni({ uT: 0, uDebit: 1, uTrouble: 0, uCrue: 0, uClair: couleurs.eau, uProf: couleurs.prof, uEcume: couleurs.ecume, uBoue: couleurs.boue }) });
      litMesh = new T.Mesh(gL, matLit); litMesh.frustumCulled = false; litMesh.renderOrder = 2; groupe.add(litMesh); libres.push(gL, matLit);
    }
    // --- la roche : paroi derrière la chute, blocs autour de l'eau, orgues basaltiques pour le profil « prisme »
    var roche = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }); libres.push(roche);
    if (plan.paroi) {
      var pp = [], pc = [], pi = [], nx = 72, ny = 28;
      function grille(nu, nv, f) {   // f(fu, fv) -> { p: [x,y,z], m: 0..1 clair, g: 0..1 mousse }
        var base = pp.length / 3, iu, iv;
        for (iv = 0; iv <= nv; iv++) for (iu = 0; iu <= nu; iu++) { var r = f(iu / nu, iv / nv); pp.push(r.p[0], r.p[1], r.p[2]); pc.push(melanger(0.19 + r.m * 0.1, 0.17, r.g), melanger(0.18 + r.m * 0.1, 0.34, r.g), melanger(0.2 + r.m * 0.1, 0.16, r.g)); }
        for (iv = 0; iv < nv; iv++) for (iu = 0; iu < nu; iu++) { var a0 = base + iv * (nu + 1) + iu; pi.push(a0, a0 + 1, a0 + nu + 1, a0 + 1, a0 + nu + 2, a0 + nu + 1); }
      }
      var gr = plan.graine;
      plan.paroi.dalles.forEach(function (d) {
        if (d.genre === 'mur') grille(nx, ny, function (fu, fy) {
          var uu = melanger(-d.u, d.u, fu), yy = melanger(d.yBas, d.yHaut, fy), pro = -(fbm(uu * 0.35, yy * 0.35, gr + 3) * 3.2 + fbm(uu * 1.3, yy * 1.3, gr + 17) * 1.1 + Math.abs(fu - 0.5) * 4 + fy * 0.8);
          return { p: [rep.x(uu, d.v + pro), yy, rep.z(uu, d.v + pro)], m: clair01(fbm(uu * 0.7, yy * 0.2, gr + 9) * 0.7 + fbm(uu * 2.6, yy * 0.5, gr + 2) * 0.5), g: Math.min(1, plan.mousse * (0.35 + 0.65 * (1 - fy)) * (0.4 + 0.8 * fbm(uu * 0.5 + 9, yy * 0.5, gr + 21))) };
        });
        else grille(nx, 6, function (fu, fv) {   // marche : replat un peu irrégulier, toujours sous l'eau de la vasque (jamais au-dessus du niveau)
          var uu = melanger(-d.u, d.u, fu), rec = Math.abs(fu - 0.5) * 4, vv = melanger(d.v0 - rec, d.v1 - rec, fv), dy = -fbm(uu * 0.4, vv * 0.4, gr + 15) * 0.5;
          return { p: [rep.x(uu, vv), d.y + dy - 0.05, rep.z(uu, vv)], m: clair01(fbm(uu * 0.6, vv * 0.6, gr + 4)), g: Math.min(1, plan.mousse * 0.8) };
        });
      });
      var gP = new T.BufferGeometry(); gP.setAttribute('position', new T.Float32BufferAttribute(pp, 3)); gP.setAttribute('color', new T.Float32BufferAttribute(pc, 3)); gP.setIndex(pi); gP.computeVertexNormals();
      var paroi = new T.Mesh(gP, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide })); groupe.add(paroi); libres.push(gP, paroi.material);
    }
    var blocs = null, nbBlocsPlein = plan.rochers.length;
    if (nbBlocsPlein) {
      var gb = new T.IcosahedronGeometry(1, 1), pos = gb.attributes.position, vq;
      for (vq = 0; vq < pos.count; vq++) { var vx = pos.getX(vq), vy = pos.getY(vq), vz = pos.getZ(vq), nz = 1 + (hash(Math.round(vx * 7), Math.round(vz * 7), Math.round(vy * 7) + 3) - 0.5) * 0.35; pos.setXYZ(vq, vx * nz, vy * nz * 0.7, vz * nz); }
      gb.computeVertexNormals(); blocs = new T.InstancedMesh(gb, new T.MeshLambertMaterial({ flatShading: true }), nbBlocsPlein); libres.push(gb, blocs.material);
      var m4 = new T.Matrix4(), q4 = new T.Quaternion(), p3 = new T.Vector3(), s3 = new T.Vector3(), up = new T.Vector3(0, 1, 0), cc = new T.Color();
      plan.rochers.forEach(function (r, i) { q4.setFromAxisAngle(up, r.ry); p3.set(r.x, r.y + r.s * 0.2, r.z); s3.set(r.s * 1.2, r.s, r.s * 1.0); m4.compose(p3, q4, s3); blocs.setMatrixAt(i, m4);
        var gv = 0.2 + hash(i, 5, plan.graine) * 0.12; if (r.m) cc.setRGB(gv * 0.8, gv * 1.15, gv * 0.7); else cc.setRGB(gv, gv * 0.98, gv * 1.02); blocs.setColorAt(i, cc); });
      blocs.instanceMatrix.needsUpdate = true; blocs.instanceColor.needsUpdate = true; groupe.add(blocs);
    }
    var orgues = null;
    if (plan.colonnes.length) {
      var gc = new T.CylinderGeometry(0.5, 0.5, 1, 6, 1, false); gc.translate(0, 0.5, 0); orgues = new T.InstancedMesh(gc, new T.MeshLambertMaterial({ flatShading: true }), plan.colonnes.length); libres.push(gc, orgues.material);
      var m5 = new T.Matrix4(), q5 = new T.Quaternion(), p5 = new T.Vector3(), s5 = new T.Vector3(), up5 = new T.Vector3(0, 1, 0), c5 = new T.Color();
      plan.colonnes.forEach(function (c, i) { q5.setFromAxisAngle(up5, rep.cap + (hash(i, 2, plan.graine) - 0.5) * 0.15); p5.set(c.x, c.y - 0.2, c.z); s5.set(c.r * 2, c.h, c.r * 2); m5.compose(p5, q5, s5); orgues.setMatrixAt(i, m5);
        var gv = 0.16 + hash(i, 9, plan.graine) * 0.1; c5.setRGB(gv, gv * 1.02, gv * 1.06); orgues.setColorAt(i, c5); });
      orgues.instanceMatrix.needsUpdate = true; orgues.instanceColor.needsUpdate = true; groupe.add(orgues);
    }
    if (o.lumiere === true) groupe.add(new T.HemisphereLight(0xe8f2ee, 0x3a4a3c, 1.4));   // par défaut le jeu fournit ses lumières
    // --- brume (monte du point d'impact) et embruns (gouttes balistiques)
    var impact = plan.bassin ? plan.bassin.impact : (plan.chutes.length ? { x: rep.x(0, plan.chutes[0].v0 + plan.chutes[0].portee), z: rep.z(0, plan.chutes[0].v0 + plan.chutes[0].portee) } : null);
    var yEau = plan.niveauBas, tex = texturePoint(T), nBrume = QUALITES.eleve.brume, nEmb = QUALITES.eleve.embruns, RB = alea(plan.graine + 404);
    var brume = null, embruns = null, bs = null, es = null;
    if (impact && plan.chutes.length) {
      function etat(n) { return { x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), vx: new Float32Array(n), vy: new Float32Array(n), vz: new Float32Array(n), age: new Float32Array(n), vie: new Float32Array(n) }; }
      bs = etat(nBrume); es = etat(nEmb);
      var gBr = new T.BufferGeometry(), pBr = new Float32Array(nBrume * 3), cBr = new Float32Array(nBrume * 3); gBr.setAttribute('position', new T.BufferAttribute(pBr, 3)); gBr.setAttribute('color', new T.BufferAttribute(cBr, 3));
      var mBr = new T.PointsMaterial({ map: tex, size: 2.4 + Math.min(4, (plan.hauteur || 0) * 0.06), vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true, fog: false }); brume = new T.Points(gBr, mBr); brume.frustumCulled = false; brume.renderOrder = 4; groupe.add(brume); libres.push(gBr, mBr);
      var gEm = new T.BufferGeometry(), pEm = new Float32Array(nEmb * 3), cEm = new Float32Array(nEmb * 3); gEm.setAttribute('position', new T.BufferAttribute(pEm, 3)); gEm.setAttribute('color', new T.BufferAttribute(cEm, 3));
      var mEm = new T.PointsMaterial({ map: tex, size: 0.55, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true, fog: false }); embruns = new T.Points(gEm, mEm); embruns.frustumCulled = false; embruns.renderOrder = 4; groupe.add(embruns); libres.push(gEm, mEm);
    }
    var vImp = plan.hyd ? Math.min(plan.chutes[plan.chutes.length - 1].hyd.vitesseImpact, 26) : 4, largeurImpact = plan.largeur * 0.45;
    function naitre(s, i, brumeUne) {
      var a = RB() * TAU, rr = Math.sqrt(RB()) * largeurImpact * (brumeUne ? 1.3 : 0.7);
      s.x[i] = impact.x + Math.sin(a) * rr; s.z[i] = impact.z + Math.cos(a) * rr; s.y[i] = yEau + 0.1; s.age[i] = RB() * 0.5 * (brumeUne ? 4 : 1);
      if (brumeUne) { var vh = 0.6 + RB() * 2.2; s.vx[i] = Math.sin(a) * vh; s.vz[i] = Math.cos(a) * vh; s.vy[i] = 0.5 + RB() * 1.6; s.vie[i] = 2.5 + RB() * 2.5; }
      else { var vh2 = (0.2 + RB() * 0.6) * vImp * 0.18, vv = (0.35 + RB() * 0.65) * vImp * 0.3; s.vx[i] = Math.sin(a) * vh2; s.vz[i] = Math.cos(a) * vh2; s.vy[i] = vv; s.vie[i] = 0.5 + RB() * 0.9; }
    }
    if (bs) { for (k = 0; k < nBrume; k++) { naitre(bs, k, true); bs.age[k] = RB() * bs.vie[k]; } for (k = 0; k < nEmb; k++) { naitre(es, k, false); es.age[k] = RB() * es.vie[k]; } }
    // --- arc-en-ciel : anneau coloré face à la caméra, opposé au soleil, très discret (seulement soleil < 42° et brume)
    var arc = null;
    if (impact && typeof document !== 'undefined') {
      var ga = new T.RingGeometry(0.93, 1.0, 96, 1, Math.PI * 0.04, Math.PI * 0.92), colA = [], pa2 = ga.attributes.position, ca;
      var spec = [[0.92, 0.0, 0.0], [1, 0.6, 0.1], [1, 1, 0.2], [0.2, 0.8, 0.3], [0.2, 0.5, 1], [0.5, 0.2, 0.9]];
      for (ca = 0; ca < pa2.count; ca++) { var rr2 = Math.hypot(pa2.getX(ca), pa2.getY(ca)), t = clair01((rr2 - 0.93) / 0.07) * 5, f = Math.floor(t), c0 = spec[f], c1 = spec[Math.min(5, f + 1)], ff = t - f; colA.push(melanger(c0[0], c1[0], ff), melanger(c0[1], c1[1], ff), melanger(c0[2], c1[2], ff)); }
      ga.setAttribute('color', new T.Float32BufferAttribute(colA, 3));
      var ma = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false }); arc = new T.Mesh(ga, ma); arc.frustumCulled = false; arc.renderOrder = 5; arc.visible = false; groupe.add(arc); libres.push(ga, ma);
    }
    scene.add(groupe);
    // --- réglages vivants
    var etatMeteo = { debit: M.debit, trouble: M.trouble, crue: M.crue, brume: M.brume }, soleilAz = o.azimutSoleil == null ? 0.9 : o.azimutSoleil;
    function appliquerEtat() {
      var d = etatMeteo.debit * (0.7 + 0.3 * plan.debit);   // le débit du profil pèse un peu ; la météo le multiplie
      [matChute && matChute.uniforms, matBassin && matBassin.uniforms, matLit && matLit.uniforms].forEach(function (u) { if (!u) return; if (u.uDebit) u.uDebit.value = Math.min(1.4, 0.35 + 0.65 * d * 0.8); if (u.uTrouble) u.uTrouble.value = etatMeteo.trouble; if (u.uCrue) u.uCrue.value = etatMeteo.crue; });
    }
    function regler(nom) {
      var QQ = QUALITES[nom] || Q; qualite = QUALITES[nom] ? nom : qualite; Q = QUALITES[qualite];
      var QP = QUALITES[plan.qualite] || QUALITES.moyen, part = Math.min(1, QQ.brinsPart / QP.brinsPart), n = Math.max(1, Math.floor(nbBrinsPlein * part));
      if (chute) { chute.geometry.setDrawRange(0, n * idxParBrin); uComp.value = Math.min(1.6, nbBrinsPlein / n); }
      if (blocs) blocs.count = Math.max(1, Math.floor(nbBlocsPlein * Math.min(1, QQ.rochers / QP.rochers)));
      return qualite;
    }
    function meteo(nom) { var Mx = METEOS[nom]; if (!Mx) return meteoNom; meteoNom = nom; etatMeteo = { debit: Mx.debit, trouble: Mx.trouble, crue: Mx.crue, brume: Mx.brume }; amb = ambiance(plan.profil, nom, heure); appliquerEtat(); return nom; }
    function regleHeure(h) { heure = h; amb = ambiance(plan.profil, meteoNom, heure); }
    appliquerEtat(); regler(qualite);
    var cam3 = new T.Vector3(), anti = new T.Vector3(), ctr = new T.Vector3();
    function maj(dt, camera) {
      dt = dt || 0.016; temps.v += dt;
      [matChute, matBassin, matLit].forEach(function (m) { if (m) m.uniforms.uT.value = temps.v; });
      if (bs) {
        var nb = Math.floor(Q.brume * Math.min(1, 0.3 + etatMeteo.debit * 0.45) * etatMeteo.brume * 0.8), ne = Math.floor(Q.embruns * Math.min(1, 0.25 + etatMeteo.debit * 0.5)), i, pa3 = brume.geometry.attributes.position.array, ca3 = brume.geometry.attributes.color.array, cb = 0.028 * amb.lumiere + 0.012;
        nb = Math.min(nb, Q.brume, nBrume); ne = Math.min(ne, Q.embruns, nEmb);
        for (i = 0; i < nb; i++) {
          bs.age[i] += dt; if (bs.age[i] > bs.vie[i]) { naitre(bs, i, true); bs.age[i] = 0; }
          var tt = bs.age[i] / bs.vie[i]; bs.vx[i] *= 1 - dt * 0.35; bs.vz[i] *= 1 - dt * 0.35; bs.vy[i] *= 1 - dt * 0.25;
          bs.x[i] += bs.vx[i] * dt; bs.y[i] += bs.vy[i] * dt; bs.z[i] += bs.vz[i] * dt;
          pa3[i * 3] = bs.x[i]; pa3[i * 3 + 1] = bs.y[i]; pa3[i * 3 + 2] = bs.z[i]; var fa = Math.sin(Math.PI * tt) * cb; ca3[i * 3] = fa * 0.9; ca3[i * 3 + 1] = fa * 0.97; ca3[i * 3 + 2] = fa;
        }
        brume.geometry.setDrawRange(0, nb); brume.geometry.attributes.position.needsUpdate = true; brume.geometry.attributes.color.needsUpdate = true;
        var pe = embruns.geometry.attributes.position.array, ce = embruns.geometry.attributes.color.array;
        for (i = 0; i < ne; i++) {
          es.age[i] += dt; if (es.age[i] > es.vie[i] || es.y[i] < yEau) { naitre(es, i, false); es.age[i] = 0; }
          es.vy[i] -= G * dt; es.x[i] += es.vx[i] * dt; es.y[i] += es.vy[i] * dt; es.z[i] += es.vz[i] * dt;
          pe[i * 3] = es.x[i]; pe[i * 3 + 1] = es.y[i]; pe[i * 3 + 2] = es.z[i]; var fe = Math.sin(Math.PI * Math.min(1, es.age[i] / es.vie[i])) * 0.8; ce[i * 3] = fe; ce[i * 3 + 1] = fe; ce[i * 3 + 2] = fe;
        }
        embruns.geometry.setDrawRange(0, ne); embruns.geometry.attributes.position.needsUpdate = true; embruns.geometry.attributes.color.needsUpdate = true;
      }
      if (arc && camera) {
        var visible = Q.arc && amb.arcEnCiel && impact; arc.visible = !!visible;
        if (visible) {
          cam3.copy(camera.position); var alt = amb.hauteurSoleil * Math.PI / 180;   // le centre de l'arc est le point opposé au soleil, sous l'horizon
          anti.set(-Math.sin(soleilAz) * Math.cos(alt), -Math.sin(alt), -Math.cos(soleilAz) * Math.cos(alt)).normalize();
          var D = 60, rayonArc = D * Math.sin(42 * Math.PI / 180), plan2 = D * Math.cos(42 * Math.PI / 180), dist = Math.hypot(cam3.x - impact.x, cam3.z - impact.z);
          ctr.copy(cam3).addScaledVector(anti, plan2); arc.position.copy(ctr); arc.scale.setScalar(rayonArc); arc.up.set(0, 1, 0); arc.lookAt(cam3);
          arc.material.opacity = 0.2 * Math.max(0, Math.min(1, etatMeteo.brume - 0.3)) * Math.max(0, Math.min(1, 1 - (dist - 25) / 80)) * (plan.hauteur > 6 ? 1 : 0.5);
          if (arc.material.opacity <= 0.001) arc.visible = false;
        }
      }
    }
    return {
      groupe: groupe, plan: plan, maj: maj, regler: regler, meteo: meteo, heure: regleHeure, ambiance: function () { return amb; },
      stats: function () { var np = (brume ? brume.geometry.drawRange.count : 0) + (embruns ? embruns.geometry.drawRange.count : 0); var appels = 0; groupe.traverse(function (x) { if (x.isMesh || x.isPoints) { if (x.visible !== false) appels++; } }); return { brins: chute ? Math.min(nbBrinsPlein, Math.floor(chute.geometry.drawRange.count / idxParBrin)) : 0, particules: np, appels: appels, qualite: qualite, meteo: meteoNom }; },
      liberer: function () { scene.remove(groupe); libres.forEach(function (x) { x && x.dispose && x.dispose(); }); tex.dispose(); }
    };
  }

  /* ============================================================ le savoir (aussi lu par iakwfx : KwFX.iakwfx.savoirs) */
  var SAVOIR = {
    sujet: 'cascade', version: '1.0', date: '2026-12-07', moduleNom: 'kwelafe-fx-cascade.js',
    resume: 'Une cascade n\'est pas une texture qui coule : c\'est un jet (parabole, vitesse √(2gh)), un bassin qui reçoit l\'impact (ondes, écume, brume), une rivière qui arrive et repart (calme, rapide, cascadelles, vasques), une paroi et des rochers. On compose ces cinq éléments, on règle le débit selon la météo, et on garde l\'eau lisible pour le gameplay (profondeur, courant, crue).',
    sources: [
      { titre: 'La Réunion Tourisme, « Top 5 des plus belles cascades et bassins »', url: 'https://en.reunion.fr/discover/pools-and-waterfalls-on-reunion-island/top-5-beautiful-waterfalls-and-pools/', apport: 'Trou de Fer annoncé à 720 m ; La Blanche à 640 m (Salazie) ; Langevin : plusieurs petites chutes sur une paroi végétalisée qui alimentent un grand bassin d\'eau claire bleu profond ; Voile de la Mariée : long voile ondulant visible de la route, végétation abondante ; Takamaka : plusieurs chutes et bassins sur la Rivière des Marsouins' },
      { titre: 'La Réunion Tourisme, « Bassins et cascades de La Réunion »', url: 'https://en.reunion.fr/discover/pools-and-waterfalls-on-reunion-island/', apport: 'noms des sites (Langevin, Voile de la Mariée, Takamaka, Trou Noir, Niagara, Marsouins, Rivière des Roches, Bassin la Mer) ; « renseignez-vous avant de partir »' },
      { titre: 'Visorando, « Grand Bassin par le Bras de la Plaine »', url: 'https://www.visorando.com/randonnee-grand-bassin-par-le-bras-de-la-plaine/', apport: 'Voile de la Mariée de Grand Bassin : cascade haute de plusieurs dizaines de mètres qui alimente un vaste bassin' },
      { titre: 'Visorando, « Voile de la Mariée (Grand Bassin) »', url: 'https://www.visorando.com/randonnee-voile-de-la-mariee-grand-bassin.html', apport: 'à éviter absolument pendant ou après un épisode pluvieux ; il existe une autre cascade du même nom à Salazie' },
      { titre: 'Laurent Michon, « Coulée de lave prismée de la Rivière des Roches » (HAL, Université de La Réunion)', url: 'https://hal.univ-reunion.fr/hal-01583085', apport: 'le Bassin la Mer et le Bassin la Paix sont alimentés par les cascades de la Rivière des Roches, dans une coulée de lave prismée ; la Rivière des Roches draine une partie du flanc est du Piton des Neiges' },
      { titre: 'Laurent Michon, « Trou de Fer » (HAL, Université de La Réunion)', url: 'https://hal.univ-reunion.fr/hal-01588897', apport: 'structure d\'érosion : l\'érosion différentielle régressive le long de la ravine creuse un canyon dans des coulées basaltiques de plusieurs centaines de mètres ; haut lieu du canyoning' },
      { titre: 'Roblox Creator Docs, « Create waterfalls with VFX »', url: 'https://create.roblox.com/docs/tutorials/use-case-tutorials/vfx/create-waterfalls', apport: 'cinq composants : chute (rubans qui défilent à des vitesses et longueurs différentes pour la profondeur), éclaboussures, eau blanche, écume (ondes à plat sur le bassin), brume (qui monte de l\'impact, avec un arc-en-ciel)' },
      { titre: 'Forum three.js, « Unlit water shader with foam »', url: 'https://discourse.threejs.org/t/unlit-water-shader-with-foam/11641', apport: 'chute et écume sans éclairage ; particules d\'écume en InstancedMesh avec un petit shader de dissolution ; écume blanche visible aux points d\'intersection' },
      { titre: 'Hydraulique : déversoir à seuil épais et chute libre', url: 'https://fr.wikipedia.org/wiki/D%C3%A9versoir', apport: 'débit Q = 1,7 · b · H^1,5 ; profondeur critique 2/3 de la charge ; vitesse d\'impact √(2 g h) ; temps de chute √(2h/g)' }
    ],
    types: Object.keys(PROFILS).map(function (k) { var p = PROFILS[k]; return { id: k, nom: p.nom, ou: p.note, altitude: 'hauteur de jeu ' + p.hauteur + ' m', couleur: p.eau.clair, regle: p.paliers + ' palier(s), ' + p.brins + ' brins' }; }),
    regles: [
      'Jeu en canvas 2D (vu de face ou de dessus) : appeler KwFX_CASCADE.dessiner2D (chute) et dessinerRiviere2D (courant), même hydraulique que la 3D, sans THREE ; ne rien tirer au hasard au dessin (graine + temps) ; passer qualiteAuto pour réduire seul. Branché dans Canyoning Trou de Fer (chute et corridor) et Pêche de rivière (habille la chute du jeu, même géométrie).',
      'Composer l\'eau par ÉLÉMENTS : chute (brins), bassin (impact, ondes, écume), rivière amont et aval (calme, rapide, cascadelles, vasques), paroi et rochers, brume. Une cascade sans bassin ni brume est un rideau.',
      'Faire tomber l\'eau sur une PARABOLE : portée = vitesse au seuil × temps de chute, hauteur ∝ s², portée ∝ s. La chute n\'est jamais parfaitement verticale ; elle s\'éloigne de la paroi.',
      'Dessiner la chute en BRINS (rubans) qui défilent plus vite vers le bas, plus blancs vers le bas (eau aérée), avec des bords doux : jamais un plan uni. Des brins plus nombreux et plus larges au débit fort.',
      'Placer l\'impact vers l\'amont du bassin, pas au centre : le bassin est plus profond au milieu, plus clair au bord, avec une écume qui s\'étale à plat autour de l\'impact et des ondes qui s\'estompent.',
      'Un bassin a un contour irrégulier (jamais un cercle parfait) et une profondeur en cuvette ; le terrain du jeu doit être creusé du même contour (creusement) sinon l\'eau flotte ou se perd dans le sol.',
      'Une rivière a des RÉGIMES : calme (vasque profonde), rapide (écume par plaques), cascadelle (marche de 0,5 à 2 m, écume, vasque en aval). L\'eau ne remonte jamais : toujours vérifier que le lit descend.',
      'Le débit dépend de la MÉTÉO : étiage (peu de brins, peu de brume), normal, pluie (plus de débit, eau trouble), crue (eau rousse, brume forte, baignade interdite). Présenter la crue comme un danger réel : rivières qui montent vite, à éviter pendant et après la pluie.',
      'La brume monte de l\'impact et s\'étale ; les embruns sont des gouttes balistiques (gravité 9,81). Les deux sont additifs et s\'éteignent en fin de vie : jamais d\'apparition ni de disparition brutale.',
      'L\'arc-en-ciel n\'existe que si le soleil est à moins de 42° au-dessus de l\'horizon, à l\'opposé du soleil, dans la brume : sinon pas d\'arc.',
      'Le son : bruit blanc filtré par la distance (plus loin = plus grave et plus faible), plus fort avec la hauteur et le débit ; chercher d\'abord dans la sonothèque, jamais de voix.',
      'Un seul appel de dessin par élément (chute, bassins et vasques, lit, paroi, blocs, orgues, brume, embruns) : 8 à 10 appels au total ; regler() retire des brins au hasard, jamais une zone entière.',
      'Même graine, même cascade : le plan est déterministe, donc reproductible, testable et identique d\'un appareil à l\'autre.',
      'Qualité adaptative : baisser tout de suite sous 40 images/s, remonter seulement après trois mesures au-dessus de 57.',
      'Avant un livre ou un jeu final, comparer la cascade à des photos du site réel (Voile de la Mariée, Langevin, Bassin la Paix, Takamaka).'
    ],
    pieges: [
      'Chute verticale sans portée : donne un rideau collé à la paroi ; utiliser le jet en parabole.',
      'Bassin au niveau du sol sans cuvette : l\'eau semble posée sur l\'herbe ; creuser le relief avec creusement().',
      'Eau trop opaque et trop blanche : on ne voit plus la profondeur ; garder le bord clair et le centre sombre.',
      'Brume additive sur ciel clair : se perd ; la régler selon l\'heure (lumière) et le débit.',
      'Mélanger les brins avant de les couper : sinon regler(faible) vide un côté de la chute.',
      'Les valeurs de hauteur, largeur et débit des profils sont des valeurs de JEU, pas des mesures : ne pas les afficher comme des faits (le Voile de la Mariée de Grand Bassin est dit « haut de plusieurs dizaines de mètres », sans chiffre).',
      'Hauteurs annoncées (Trou de Fer 720 m, La Blanche 640 m) : une seule source touristique pour le premier, deux concordantes pour la seconde ; à recouper avant de les imprimer dans un livre.',
      'Eau rousse en crue : observation courante sur les rivières de l\'île après de fortes pluies, non sourcée ici ; à recouper avant de l\'affirmer dans un livre.'
    ],
    inconnu: ['Vitesse sur iPhone et iPad non mesurée.', 'Pas de reflets exacts (teinte de Fresnel simple) ni de simulation de fluide.', 'Pas d\'ombres portées sur l\'eau ; la paroi est un relief simple, pas la roche réelle du site.', 'Pas encore branché dans un jeu : seule la page de démonstration l\'utilise.']
  };

  /* ============================================================ dessin 2D (canvas) : même hydraulique, sans THREE ; pour les jeux vus de face ou de haut
   * Rien n'est aléatoire au dessin (graine + temps) : pas de scintillement d'une image à l'autre. Retourne des mesures pour les tests. */
  var CACHE_HYD = {};
  function hydProfil(profil, meteo) {
    var P = PROFILS[profil] || PROFILS.voile, M = METEOS[meteo] || METEOS.normal, cle = profil + '|' + meteo;
    if (!CACHE_HYD[cle]) CACHE_HYD[cle] = { P: P, M: M, hyd: hydraulique(P.hauteur / P.paliers, P.debit * M.debit, P.largeur) };
    return CACHE_HYD[cle];
  }
  function teinteCrue(hex, crue, trouble) {   // mélange de l'eau claire vers l'eau rousse selon la crue et le trouble
    var k = borne(crue * 0.85 + trouble * 0.35, 0, 0.92), a = [parseInt(hex.substr(1, 2), 16), parseInt(hex.substr(3, 2), 16), parseInt(hex.substr(5, 2), 16)], b = [176, 113, 74];
    return 'rgb(' + Math.round(melanger(a[0], b[0], k)) + ',' + Math.round(melanger(a[1], b[1], k)) + ',' + Math.round(melanger(a[2], b[2], k)) + ')';
  }
  /* o : {x, y, w, h} zone de la chute (haut à bas), profil, meteo, heure, t (s), graine, qualite, sens (+1 ou -1 : côté où le jet s'écarte), arcEnCiel (false pour couper) */
  function dessiner2D(ctx, o) {
    var d = hydProfil(o.profil, o.meteo || 'normal'), P = d.P, M = d.M, hyd = d.hyd, Q = QUALITES[o.qualite] || QUALITES.moyen, t = o.t || 0, g = o.graine == null ? 1 : o.graine, sens = o.sens < 0 ? -1 : 1;
    var x = o.x, y = o.y, w = o.w, h = o.h, amb = ambiance(o.profil, o.meteo || 'normal', o.heure);
    var nappe = borne(0.3 + 0.28 * Math.sqrt(P.debit * M.debit), 0.3, 0.95) * w, n = Math.max(4, Math.round(P.brins * Q.brinsPart)), vit = h * (0.5 + 0.5 * Math.min(1, hyd.vitesseImpact / 45)) * (0.7 + 0.3 * Math.min(1.6, M.debit));
    var ecart = sens * w * 0.12 * Math.min(1, hyd.portee / 8), cx = x + w / 2, eau = teinteCrue(P.eau.clair, M.crue, M.trouble), ecume = P.eau.ecume, i, k, R = alea(g * 31 + 7), tr = 0;
    ctx.save();
    var nap = ctx.createLinearGradient(cx - nappe / 2, 0, cx + nappe / 2, 0);   // la nappe : transparente aux bords, plus dense au centre
    nap.addColorStop(0, 'rgba(255,255,255,0)'); nap.addColorStop(0.5, 'rgba(255,255,255,' + (0.28 + 0.2 * Math.min(1, P.debit * M.debit / 2)) + ')'); nap.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = nap; ctx.fillRect(cx - nappe / 2, y, nappe, h);
    ctx.lineCap = 'round';
    for (i = 0; i < n; i++) {   // les brins : lignes qui descendent en suivant la parabole du jet (déplacement latéral ∝ s²)
      var u = ((i + 0.5) / n - 0.5) * nappe, ph = R() * 1000, fr = 0.6 + R() * 0.9, ep = 1.2 + R() * 2.2 + P.debit * M.debit * 0.6, long = 26 + R() * 60, ond = P.ondulation * (0.3 + R() * 0.7) * nappe * 0.05;
      var dec = ((t * vit * (0.85 + R() * 0.3) + ph) % (h + long)) - long;   // position de la tête du brin (px) : défile vers le bas
      ctx.beginPath();
      for (k = 0; k <= 6; k++) {
        var yy = dec + long * k / 6, s = borne(yy / h, 0, 1); if (yy < 0 || yy > h) continue;
        var xx = cx + u * (1 + s * 0.08) + ecart * s * s + ond * Math.sin(s * TAU * fr + ph + t * 1.3) * Math.min(1, s * 3);
        if (k === 0 || !tr) ctx.moveTo(xx, y + yy); else ctx.lineTo(xx, y + yy); tr = 1;
      }
      tr = 0; ctx.strokeStyle = i % 3 === 0 ? ecume : eau; ctx.globalAlpha = 0.35 + 0.45 * R(); ctx.lineWidth = ep; ctx.stroke();
    }
    ctx.globalAlpha = 1;
    var bx = cx + ecart, by = y + h, rb = nappe * (0.9 + 0.35 * M.brume);   // le pied : écume au point d'impact et brume qui monte
    var br = ctx.createRadialGradient(bx, by, 2, bx, by, rb);
    br.addColorStop(0, 'rgba(255,255,255,' + borne(0.55 * M.brume * (0.6 + 0.4 * Math.min(1, hyd.vitesseImpact / 40)), 0, 0.85) + ')'); br.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = br; ctx.fillRect(bx - rb, by - rb, rb * 2, rb * 2);
    var em = Math.round(Q.embruns / 10);
    for (i = 0; i < em; i++) {   // embruns : courtes gouttes projetées de part et d'autre du point d'impact, retombant sur une parabole
      var ph2 = (t * 0.9 + R()) % 1, dir = R() < 0.5 ? -1 : 1, vx = (0.3 + R() * 0.7) * nappe * 0.5, hh = (0.25 + R() * 0.5) * nappe * 0.6;
      ctx.fillStyle = ecume; ctx.globalAlpha = (1 - ph2) * 0.6; ctx.beginPath(); ctx.arc(bx + dir * vx * ph2, by - hh * 4 * ph2 * (1 - ph2), 1 + R() * 1.6, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    var arc = o.arcEnCiel !== false && Q.arc && amb.arcEnCiel;
    if (arc) {   // arc-en-ciel : seulement si le soleil est entre 1° et 42°, jamais en crue (voir ambiance)
      var cols = ['#e5483e', '#f19a3c', '#f2d93f', '#58b86a', '#3f86d4', '#6a4fb3'], r0 = rb * 1.1;
      for (i = 0; i < cols.length; i++) { ctx.strokeStyle = cols[i]; ctx.globalAlpha = 0.16; ctx.lineWidth = rb * 0.07; ctx.beginPath(); ctx.arc(bx, by + rb * 0.15, r0 + i * rb * 0.07, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    return { brins: n, nappe: nappe, vitesse: vit, ecart: ecart, embruns: em, arcEnCiel: !!arc, vitesseImpact: hyd.vitesseImpact, portee: hyd.portee };
  }
  /* la rivière vue du dessus ou de face : des reflets qui défilent le long du courant. o : {x, y, w, h, profil, meteo, t, graine, qualite, regime (0 calme, 1 rapide, 2 cascadelle), vers (+1 vers le bas, -1 vers le haut)} */
  function dessinerRiviere2D(ctx, o) {
    var d = hydProfil(o.profil, o.meteo || 'normal'), P = d.P, M = d.M, Q = QUALITES[o.qualite] || QUALITES.moyen, reg = o.regime == null ? 1 : o.regime, t = o.t || 0, vers = o.vers < 0 ? -1 : 1;
    var x = o.x, y = o.y, w = o.w, h = o.h, vit = (reg === 0 ? 0.5 : reg === 1 ? 1.4 : 2.6) * (0.6 + 0.4 * P.debit * M.debit), n = Math.round((reg === 0 ? 8 : reg === 1 ? 14 : 22) * (0.5 + Q.brinsPart * 0.7)), R = alea((o.graine == null ? 1 : o.graine) * 53 + 3), i;
    var eau = teinteCrue(P.eau.clair, M.crue, M.trouble), ecume = P.eau.ecume;
    ctx.save(); ctx.lineCap = 'round';
    for (i = 0; i < n; i++) {
      var px = x + R() * w, ph = R() * 1000, long = (8 + R() * 18) * (reg === 2 ? 1.6 : 1), dec = ((t * vit * 26 * (0.8 + R() * 0.4) * vers + ph) % (h + long) + (h + long)) % (h + long) - long, amp = (reg === 0 ? 3 : 5) + R() * 6;
      ctx.strokeStyle = reg === 2 && i % 2 === 0 ? ecume : eau; ctx.globalAlpha = (reg === 2 ? 0.55 : 0.3) * (0.6 + 0.4 * R()); ctx.lineWidth = reg === 2 ? 2.2 : 1.6;
      ctx.beginPath(); ctx.moveTo(px, y + dec); ctx.quadraticCurveTo(px + amp * Math.sin(t * 1.4 + ph), y + dec + long / 2, px, y + dec + long); ctx.stroke();
    }
    if (reg === 2) {   // écume en plaques sur les cascadelles
      var m = Math.round(6 * Q.brinsPart);
      for (i = 0; i < m; i++) { var fx = x + R() * w, fy = y + ((R() * h + t * 20 * vers * vit) % h + h) % h, fr = 3 + R() * 6; ctx.fillStyle = ecume; ctx.globalAlpha = 0.3 + 0.2 * Math.sin(t * 3 + i); ctx.beginPath(); ctx.arc(fx, fy, fr, 0, TAU); ctx.fill(); }
    }
    ctx.restore();
    return { traits: n, vitesse: vit, regime: reg };
  }

  var API = {
    version: '1.0', PROFILS: PROFILS, QUALITES: QUALITES, METEOS: METEOS,
    planifier: planifier, appliquer: appliquer, hydraulique: hydraulique, niveauEau: niveauEau, profondeur: profondeur, courant: courant, creusement: creusement, volumeSon: volumeSon, ambiance: ambiance,
    risqueCrue: risqueCrue, arcEnCielVisible: arcEnCielVisible, hauteurSoleilDeg: hauteurSoleilDeg, qualiteAuto: qualiteAuto, rayonContour: rayonContour,
    donneesChute: donneesChute, donneesBassin: donneesBassin, donneesLit: donneesLit, dessiner2D: dessiner2D, dessinerRiviere2D: dessinerRiviere2D, savoir: SAVOIR,
    _test: { alea: alea, bruit: bruit, fbm: fbm, repere: repere }
  };
  global.KwFX_CASCADE = API;
  if (global.KwFX_SAVOIRS && typeof global.KwFX_SAVOIRS.ajouter === 'function') global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (global.KwFX && global.KwFX.iakwfx && global.KwFX.iakwfx.savoirs && !global.KwFX_SAVOIRS) global.KwFX.iakwfx.savoirs.ajouter(SAVOIR, API);
})(typeof window !== 'undefined' ? window : globalThis);
