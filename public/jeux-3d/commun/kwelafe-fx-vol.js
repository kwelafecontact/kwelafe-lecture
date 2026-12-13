/*!
 * KwFX Vol  v1.1 « Paille-en-queue » : le vol d'un oiseau marin au-dessus d'une île, prêt à brancher dans n'importe quel jeu Kwélafé
 * Kwélafé Production · kwelafeproduction.com
 *
 * Module de KwFX, né du jeu « Paille-en-queue, l'île vue du ciel » (6 décembre 2026). Aucune dépendance : de la logique pure.
 * Le jeu garde l'affichage (maillage de l'oiseau, caméra, terrain) et appelle ce module pour décider du mouvement, de la pêche et des découvertes.
 * Règle Kwélafé : jamais de punition ni de minuteur qui culpabilise. Si l'oiseau a faim ou s'épuise, il va moins vite, il ne meurt jamais.
 *
 *   const o = KwFX_VOL.creer({ x, z, y, cap });                         // unités : kilomètres, radians, secondes
 *   KwFX_VOL.pas(o, { vire: -1..1, monte: -1..1, bat: true|false }, dt, (x, z) => altitudeDuSolKm, { limites: { x: 45, z: 36 } });
 *   KwFX_VOL.pecher(o, bancs, dt)           // retourne le banc attrapé (ou null) : plonger près de la surface, au-dessus d'un banc de poissons
 *   KwFX_VOL.decouvrir(o, sites)            // retourne le site découvert (ou null) : survoler à moins de 1 km
 *   KwFX_VOL.vitesseKmh(o)                  // vitesse affichée
 *   KwFX_VOL.savoir                         // ce que KwFX sait du vol (aussi dans KwFX.iakwfx.savoirs)
 */
(function (global) {
  'use strict';

  var V0 = 0.22;            // km/s : vitesse de croisière (une traversée de l'île en quelques minutes, pas en heures)
  var CONST = { V0: V0, HAUT_MIN: 0.0025, HAUT_MAX: 5.2, PECHE_HAUT: 0.006, PECHE_RAYON: 0.012, DECOUV_RAYON: 1.0, COMBO_FENETRE: 14, COMBO_MAX: 5, COURANT_PENTE: 0.09, COURANT_HAUT: 0.35, COURANT_PORTEE: 0.35, SURPLACE_VIT: 0.002, SURPLACE_COUT: 15, SURPLACE_MONTEE: 0.03 };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function creer(o) {
    o = o || {};
    return {
      x: o.x || 0, z: o.z || 0, y: o.y == null ? 0.3 : o.y, cap: o.cap || 0,
      tangage: 0, roulis: 0, vit: V0, elan: 100, faim: 85, bat: 0, temps: 0,
      poissons: 0, frole: 0, distance: 0, decouvertes: [], bord: false,
      combo: 0, comboT: 0, meilleurCombo: 0, points: 0, splash: 0, ralenti: 0, plongeon: 0, courant: 0, courantType: '', dernierGain: 0
    };
  }

  // un pas de simulation. e : état ; ent : entrée ; sol(x,z) : altitude du terrain en km ; opt.limites : demi-largeurs de la carte en km
  function pas(e, ent, dt, sol, opt) {
    opt = opt || {}; ent = ent || {}; dt = Math.min(dt, 0.1);
    var vire = clamp(ent.vire || 0, -1, 1), monte = clamp(ent.monte || 0, -1, 1), bat = !!ent.bat;
    e.temps += dt;
    if (e.pose) {   // posé : on se repose, on peut se tourner doucement, on ne tombe jamais
      // marche : pousser vers l'avant fait avancer à petits pas (jamais dans l'eau, jamais sur une pente trop raide)
      var av = clamp(ent.monte || 0, 0, 1), wk = 0;
      if (av > 0.25 && sol) {
        var pm = POSE.MARCHE * av * dt, nx = e.x + Math.sin(e.cap) * pm, nz = e.z + Math.cos(e.cap) * pm, g0 = Math.max(0, sol(e.x, e.z)), g1 = sol(nx, nz);
        if (g1 > 0 && (g1 - g0) / Math.max(pm, 1e-9) < 1.1) { e.x = nx; e.z = nz; e.y = g1 + (e.hPose || 0.0009); wk = av; }
      }
      e.marche = lerp(e.marche || 0, wk, 1 - Math.exp(-dt * 8)); e.pas = (e.pas || 0) + wk * dt * 7;
      e.cap += clamp(ent.vire || 0, -1, 1) * dt * 0.7; e.vit = 0; e.bat = Math.max(0, e.bat - dt * 4); e.tangage = lerp(e.tangage, 0.3, 1 - Math.exp(-dt * 3)); e.roulis = lerp(e.roulis, 0, 1 - Math.exp(-dt * 4));
      e.elan = Math.min(100, e.elan + 22 * dt); e.faim = Math.max(0, e.faim - 0.08 * dt); e.splash = Math.max(0, e.splash - dt); e.ralenti = Math.max(0, e.ralenti - dt); e.comboT = Math.max(0, e.comboT - dt); if (e.comboT <= 0) e.combo = 0;
      return e;
    }
    // bord de la carte : l'oiseau se laisse ramener doucement vers l'île (aucun mur invisible, aucun blocage)
    var L = opt.limites; e.bord = false;
    if (L) {
      var ox = Math.abs(e.x) - L.x * 0.92, oz = Math.abs(e.z) - L.z * 0.92;
      if (ox > 0 || oz > 0) {
        e.bord = true;
        var vers = Math.atan2(-e.x, -e.z), d = Math.atan2(Math.sin(vers - e.cap), Math.cos(vers - e.cap));
        vire = clamp(vire + clamp(d * 1.2, -1, 1) * 0.9, -1, 1);
      }
    }
    // virage : on s'incline, le cap suit l'inclinaison
    e.roulis = lerp(e.roulis, vire * 0.75, 1 - Math.exp(-dt * 4));
    e.cap += e.roulis * dt * 1.15;
    // élan : battre des ailes pousse, mais fatigue ; planer et descendre reposent
    // vol sur place (ent.surplace) : ailes qui battent vite, corps relevé, quasi immobile. Coûte de l'élan, presque rien dans un courant ascendant (le vrai phaéton « tient » ainsi face à une falaise).
    var veutSurplace = !!ent.surplace && e.elan > 6;
    e.sur = lerp(e.sur || 0, veutSurplace ? 1 : 0, 1 - Math.exp(-dt * 4));
    var peutBattre = (bat || veutSurplace) && e.elan > 2;
    var pitchMax = e.elan < 3 ? 0.12 : 0.55;
    var cible = clamp(monte, -1, 1) * 0.5;
    if (cible > pitchMax) cible = pitchMax;
    cible = lerp(cible, 0.42, e.sur);   // sur place : le corps se redresse, la queue pend
    e.tangage = lerp(e.tangage, cible, 1 - Math.exp(-dt * 3));
    if (veutSurplace && !bat) { e.elan = Math.max(0, e.elan - CONST.SURPLACE_COUT * (1 - 0.85 * (e.courant || 0)) * dt); e.bat = Math.min(1, e.bat + dt * 6); }
    else if (peutBattre) { e.elan = Math.max(0, e.elan - 26 * dt); e.bat = Math.min(1, e.bat + dt * 6); }
    else { e.elan = Math.min(100, e.elan + (e.tangage < -0.1 ? 16 : 9) * dt); e.bat = Math.max(0, e.bat - dt * 3); }
    // courants ascendants : un vent qui rencontre une falaise ou un volcan monte le long de la pente (le vrai phaéton s'en sert pour planer sans effort)
    e.splash = Math.max(0, e.splash - dt); e.ralenti = Math.max(0, e.ralenti - dt);
    e.comboT = Math.max(0, e.comboT - dt); if (e.comboT <= 0) e.combo = 0;
    var g0 = sol ? Math.max(0, sol(e.x, e.z)) : 0, haut = e.y - g0, cour = 0, ctype = '';
    if (sol && opt.courants !== false && haut < CONST.COURANT_HAUT) {
      var P = CONST.COURANT_PORTEE, fx = Math.sin(e.cap), fz = Math.cos(e.cap);
      var pente = Math.max(0, sol(e.x + fx * P, e.z + fz * P)) - g0;
      if (pente > CONST.COURANT_PENTE) { cour = clamp((pente - CONST.COURANT_PENTE) / 0.35, 0, 1) * clamp(1 - haut / CONST.COURANT_HAUT, 0.15, 1); ctype = g0 > 1.2 ? 'montagne' : 'falaise'; }
    }
    e.courant = lerp(e.courant, cour, 1 - Math.exp(-dt * 2.5)); e.courantType = e.courant > 0.08 ? ctype || e.courantType : '';
    if (e.courant > 0.02) { e.y += e.courant * 0.075 * dt; e.elan = Math.min(100, e.elan + e.courant * 14 * dt); }
    // plongeon : tête en bas, bas au-dessus de l'eau
    e.plongeon = (e.tangage < -0.18 && haut < 0.05) ? Math.min(1, e.plongeon + dt * 3) : Math.max(0, e.plongeon - dt * 3);
    // vitesse : la descente accélère, la montée freine, le battement donne un coup d'aile, la faim ralentit (jamais à zéro)
    var fatigue = e.faim < 15 ? 0.7 : e.faim < 35 ? 0.88 : 1;
    var cibleV = V0 * fatigue * (1 - 0.7 * Math.max(0, e.tangage)) * (1 + 0.9 * Math.max(0, -e.tangage)) + (peutBattre ? 0.12 : 0);
    cibleV = lerp(cibleV, CONST.SURPLACE_VIT, e.sur);
    e.vit = lerp(e.vit, cibleV, 1 - Math.exp(-dt * (1.8 + 8 * e.sur)));
    var h = Math.cos(e.tangage) * e.vit;
    e.x += Math.sin(e.cap) * h * dt; e.z += Math.cos(e.cap) * h * dt;
    e.y += Math.sin(e.tangage) * e.vit * dt;
    if (e.sur > 0.05) e.y += (clamp(monte, -1, 1) * CONST.SURPLACE_MONTEE + Math.sin(e.temps * 9) * 0.0004) * e.sur * dt - Math.sin(e.tangage) * e.vit * dt * e.sur;   // l'altitude est tenue : on monte ou descend doucement au doigt
    e.distance += e.vit * dt;
    // sol et plafond : on frôle le relief, on rebondit en douceur
    var g = sol ? sol(e.x, e.z) : 0, bas = Math.max(0, g) + CONST.HAUT_MIN;
    e.frole = 0;
    if (e.y < bas) { e.y = bas; e.frole = 1; if (e.tangage < 0.08) e.tangage = 0.08; e.vit *= 0.985; }
    if (e.y > CONST.HAUT_MAX) { e.y = CONST.HAUT_MAX; if (e.tangage > 0) e.tangage = 0; }
    e.faim = Math.max(0, e.faim - 0.28 * dt);
    return e;
  }

  // pêche : plonger sous 6 m au-dessus d'un banc (distance horizontale < 12 m). Un banc ne se pêche qu'une fois, puis il revient plus tard (le jeu le déplace)
  function pecher(e, bancs, dt) {
    if (!bancs || e.y > CONST.PECHE_HAUT + Math.max(0, 0)) return null;
    for (var i = 0; i < bancs.length; i++) {
      var b = bancs[i]; if (b.pris) continue;
      var dx = b.x - e.x, dz = b.z - e.z;
      if (dx * dx + dz * dz < CONST.PECHE_RAYON * CONST.PECHE_RAYON) {
        b.pris = true; b.retour = e.temps + 50; e.poissons++;
        // série de plongeons : chaque poisson attrapé dans la fenêtre fait monter le combo (x1 à x5)
        e.combo = e.comboT > 0 ? Math.min(CONST.COMBO_MAX, e.combo + 1) : 1; e.comboT = CONST.COMBO_FENETRE;
        if (e.combo > e.meilleurCombo) e.meilleurCombo = e.combo;
        var gain = 10 * e.combo; e.points += gain; e.dernierGain = gain;
        e.faim = Math.min(100, e.faim + 30 + 4 * (e.combo - 1)); e.elan = Math.min(100, e.elan + 20);
        e.splash = 1.2; e.ralenti = 0.55;
        return b;
      }
    }
    return null;
  }

  function decouvrir(e, sites) {
    if (!sites) return null;
    for (var i = 0; i < sites.length; i++) {
      var s = sites[i]; if (e.decouvertes.indexOf(s.id) >= 0) continue;
      var dx = s.x - e.x, dz = s.z - e.z, r = s.r || CONST.DECOUV_RAYON;
      if (dx * dx + dz * dz < r * r) { e.decouvertes.push(s.id); return s; }
    }
    return null;
  }

  function plusProche(e, sites) {
    var best = null, bd = 1e9;
    (sites || []).forEach(function (s) { if (e.decouvertes.indexOf(s.id) >= 0) return; var d = Math.hypot(s.x - e.x, s.z - e.z); if (d < bd) { bd = d; best = { site: s, distance: d, relevement: Math.atan2(s.x - e.x, s.z - e.z) }; } });
    return best;
  }

  function vitesseKmh(e) { return Math.round(e.vit * 3600); }

  var SAVOIR = {
    sujet: 'vol', version: '1.6', date: '2026-12-06', moduleNom: 'kwelafe-fx-vol.js',
    resume: 'Faire voler un oiseau marin au-dessus d\'une île : inclinaison, élan, planer et descendre pour aller plus vite, plonger pour pêcher, survoler pour découvrir, sans jamais punir.',
    sources: [
      { titre: 'Fiche Phaéton à bec jaune (Phaethon lepturus), lycée Vue Belle, La Réunion', url: 'https://etab.ac-reunion.fr/lyc-vue-belle/wp-content/uploads/sites/91/2021/02/FICHE_PHAETON_BEC_JAUNE-2.pdf', apport: 'colonies lâches sur falaises, nid dans une crevasse ou sous une corniche, un seul œuf, parades en vol synchronisées' },
      { titre: 'Oiseau du mois : le Phaéton à bec jaune (Faune-Réunion)', url: 'https://cdnfiles1.biolovision.net/www.faune-reunion.fr/userfiles/news/oiseaudumois/ComPEQaout2025faunerunion.pdf', apport: 'vole à 15 à 20 m de hauteur pour pêcher ; observé à l\'intérieur des terres jusqu\'à 1 400 m d\'altitude' },
      { titre: 'Le paille-en-queue, oiseau emblématique (Réunion Tourisme)', url: 'https://en.reunion.fr/discover/discover-the-wildlife-of-reunion-island/the-most-beautiful-birds-of-reunion-island/tropicbird-the-iconic-bird-of-reunion-island/', apport: 'emblème de l\'île, espèce protégée' }
    ],
    types: [{ id: 'oiseau', nom: 'Phaéton à bec jaune', ou: 'falaises, ravines, mer', altitude: '0 à 1 400 m', regle: 'pêche à 15 à 20 m de hauteur, plonge sur les poissons' }],
    regles: [
      'Un vol agréable se règle par trois sensations : s\'incliner pour tourner, descendre pour aller vite, battre des ailes pour s\'élever, avec une récompense claire à chaque geste.',
      'Cascades et rivières de toute l\'île : VOL.RELIEF.reseau(land, {W,H}) déduit le réseau du relief (remplissage des cuvettes depuis la mer, accumulation de l\'eau amont avec plus de pluie à l\'est, rivières au-dessus d\'un seuil, chutes aux marches de relief). Rien n\'est dessiné à la main, donc rien ne coule dans l\'Enclos du volcan si on le déclare sec. C\'est plausible, pas la carte des vraies rivières.',
      'Vol sur place : entrée « surplace:true » dans VOL.pas. Corps relevé, ailes rapides, vitesse presque nulle, altitude tenue (le doigt monte ou descend doucement). Il coûte de l\'élan (15 par seconde) et presque rien dans un courant ascendant ; sous 6 d\'élan il s\'arrête tout seul. Un vrai phaéton ne fait pas le colibri : il tient sa place face au vent près d\'une falaise.',
      'L\'oiseau ne meurt pas : la faim et la fatigue ralentissent, un bon repas (poisson) redonne de l\'élan.',
      'Aucun mur invisible : au bord de la carte, l\'oiseau est ramené doucement vers l\'île.',
      'Découvrir = survoler : chaque site apprend quelque chose de vrai, en une ou deux phrases, au moment où on le survole.',
      'Respecter la taille réelle pour l\'effet de hauteur : la pêche se fait bas (vers 15 m), les cirques se survolent plus haut.',
      'Plongeon : en rasant l\'eau tête en bas, une éclaboussure et un court ralenti récompensent chaque poisson ; enchaîner les poissons en moins de 14 s monte un combo (jusqu\'à x5), sans jamais punir quand il retombe.',
      'Courants ascendants : le vent qui monte le long d\'une falaise ou d\'un volcan porte l\'oiseau (pente qui monte devant lui, moins de 350 m au-dessus du sol) ; il plane sans battre des ailes et reprend de l\'élan.',
      'Parade : à la saison des amours, deux paille-en-queue volent en parallèle et font des figures synchronisées ; ici, un oiseau t\'invite et tu dois voler à ses côtés, même cap, même hauteur, pendant 8 secondes.',
      'Ciel poétique : la lumière passe doucement de l\'aube dorée au plein jour puis au soir doré (cycle de 8 minutes), pour donner au vol une ambiance calme et contemplative.',
      'Relief : sur les pentes raides, la roche se découpe (bruit en arêtes, bancs de roche en terrasses) pour donner des remparts et des falaises nettes ; les strates et la roche sombre se lisent dans la couleur du sol.',
      'Cascades : des rubans d\'eau suivent la pente (Voile de la Mariée, Bras de Caverne et ravine Mazerin) avec une brume au pied ; les coulées de lave noires sont tracées en suivant la plus forte pente depuis les sources de l\'Enclos jusqu\'à la mer.',
      'Flore : les arbres suivent l\'altitude (palmiers et filaos près de la mer, forêt humide jusqu\'à 1 300 m, tamarins des Hauts à ombrelle plate de 1 300 à 1 900 m, bruyères au-dessus) et ne poussent que là où l\'image satellite est verte ; pas sur la lave, la roche ni les pentes trop raides.',
      'Ciel : un dôme dégradé (zénith plus profond que l\'horizon, qui rejoint la brume pour ne laisser aucune couture), un disque de soleil avec halo et des nuages de bruit qui dérivent ; les couleurs suivent la phase du jour (aube, plein jour, crépuscule). Le dôme suit la caméra et se dessine en premier, sans toucher au z-buffer.',
      'Oiseau réel : phaéton à bec jaune, 70 à 90 cm dont 40 cm de plumes caudales, envergure 92 cm, bec jaune orangé de 4,5 cm, barre noire diagonale sur le dessus de l\'aile interne, bout d\'aile noir, trait noir sur l\'œil. Les mesures sont dans VOL.OISEAU et le modèle se construit à partir d\'elles.',
      'Se poser : le paille-en-queue ne se pose que pour nicher, dans les falaises ; il pond un seul œuf, sans vrai nid, à même la roche. Dans le jeu on peut se poser, puis marcher à petits pas en poussant vers l\'avant, à terre, tout près du sol, pour se reposer (l\'élan remonte vite) ; on ne perd jamais.',
      'Oiseaux de l\'île à l\'échelle réelle : papangue (envergure 125-140 cm), pétrel de Barau (98 cm), merle pays (22 cm), tec-tec (12,5 cm), oiseau blanc (~11 cm), oiseau la vierge (~20 cm). Dans le jeu, 1 cm réel vaut toujours la même longueur pour tous : un tec-tec est donc bien plus petit que toi.',
      'Eau sans scintillement : les petites vagues, la dentelle et les reflets fins s\'effacent avec la distance à la caméra (fondu entre 0,25 et 1,6 km, et jusqu\'à 6 km pour la mousse), sinon ils clignotent quand l\'oiseau avance.',
      'Contrôles tactiles : glisser (haut : monter, côté : tourner) plutôt que viser des boutons précis.'
    ],
    pieges: [
      'Le paille-en-queue de La Réunion est le phaéton à bec jaune ; le phaéton à brins rouges existe dans l\'océan Indien mais ne représente pas l\'oiseau emblème de l\'île.',
      'Les positions des bancs de poissons sont tirées au hasard près des côtes : ce n\'est pas une carte de pêche.',
      'La vitesse du jeu (environ 800 km/h affichés si on les compte en vrai) est volontairement bien plus rapide que le vol réel pour pouvoir explorer l\'île en quelques minutes.',
      'Pas de test sur un vrai iPhone ou iPad : le confort du glisser et la lisibilité des repères restent à valider.'
    ]
  };


  // Le soleil se lève à l'est (x positif), culmine au nord en été austral et se couche à l'ouest (corrigé le 8 déc. 2026 : il était à l'envers).
  // ===== Ciel poétique : la lumière change doucement (aube dorée, plein jour, soir doré), cycle d'environ 8 minutes =====
  var PAL = [
    { fond: [0.97, 0.80, 0.64], brume: [0.98, 0.82, 0.68], soleil: [1, 0.78, 0.52], zen: [0.40, 0.52, 0.78], si: 1.55, hi: 1.15, pos: [74, 9, 14] },
    { fond: [0.624, 0.827, 0.918], brume: [0.663, 0.831, 0.918], soleil: [1, 0.933, 0.831], zen: [0.10, 0.38, 0.82], si: 2.1, hi: 1.65, pos: [8, 70, -30] },
    { fond: [0.98, 0.62, 0.48], brume: [0.95, 0.68, 0.55], soleil: [1, 0.56, 0.30], zen: [0.33, 0.30, 0.60], si: 1.45, hi: 1.2, pos: [-66, 12, 20] }
  ];
  function mixc(a, b, k) { return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; }
  function hex(c) { return (Math.round(clamp(c[0], 0, 1) * 255) << 16) | (Math.round(clamp(c[1], 0, 1) * 255) << 8) | Math.round(clamp(c[2], 0, 1) * 255); }
  function phase(temps) { return (1 - Math.cos(((temps || 0) / 480 + 0.06) * Math.PI * 2)) / 2; }   // 0 = aube, 0,5 = jour, 1 = soir
  function ciel(p) {
    p = clamp(p, 0, 1);
    var a = p < 0.5 ? PAL[0] : PAL[1], b = p < 0.5 ? PAL[1] : PAL[2], k = p < 0.5 ? p * 2 : (p - 0.5) * 2;
    return { fond: hex(mixc(a.fond, b.fond, k)), brume: hex(mixc(a.brume, b.brume, k)), soleil: hex(mixc(a.soleil, b.soleil, k)), zenith: hex(mixc(a.zen, b.zen, k)),
      intensiteSoleil: lerp(a.si, b.si, k), intensiteCiel: lerp(a.hi, b.hi, k),
      pos: [lerp(a.pos[0], b.pos[0], k), lerp(a.pos[1], b.pos[1], k), lerp(a.pos[2], b.pos[2], k)], dore: 1 - Math.abs(p - 0.5) * 2 };
  }

  // ===== Parade nuptiale : un autre paille-en-queue invite le joueur à voler à ses côtés =====
  var PARADE = { DIST: 0.028, HAUT: 0.02, CAP: 0.7, BUT: 8, DUREE: 50 };
  function paradeCreer(e) {
    var c = e.cap + 0.9;
    return { x: e.x + Math.sin(c) * 0.06, z: e.z + Math.cos(c) * 0.06, y: e.y + 0.01, cap: e.cap, vit: 0.2, t: 0, sync: 0, graine: Math.random() * 6.28,
      dist: 0, proche: false, reussie: false, parti: false, fini: false, bat: 0.3 };
  }
  function paradePas(P, e, dt, sol) {
    P.t += dt;
    var dx = e.x - P.x, dz = e.z - P.z, d = Math.sqrt(dx * dx + dz * dz); P.dist = d;
    if (d > 0.5 && !P.parti) { var c0 = e.cap + 0.9; P.x = e.x + Math.sin(c0) * 0.06; P.z = e.z + Math.cos(c0) * 0.06; P.y = e.y + 0.01; P.cap = e.cap; dx = e.x - P.x; dz = e.z - P.z; d = P.dist = Math.sqrt(dx * dx + dz * dz); }
    if (P.parti) { P.y += 0.05 * dt; P.x += Math.sin(P.cap) * P.vit * dt; P.z += Math.cos(P.cap) * P.vit * dt; if (P.t > P.finT) P.fini = true; return null; }
    // il suit à peu près le cap du joueur, avec des ondulations de parade ; s'il s'éloigne trop il revient vers lui
    var voulu = e.cap + 0.55 * Math.sin(P.t * 0.45 + P.graine);
    if (d > 0.09) { var vers = Math.atan2(dx, dz); var ec = Math.atan2(Math.sin(vers - voulu), Math.cos(vers - voulu)); voulu += clamp(ec, -1.2, 1.2) * 0.6; }
    var diff = Math.atan2(Math.sin(voulu - P.cap), Math.cos(voulu - P.cap)); P.cap += clamp(diff, -0.9 * dt, 0.9 * dt);
    P.vit = lerp(P.vit, clamp(e.vit * 0.97, 0.12, 0.3), 1 - Math.exp(-dt * 1.2));
    P.x += Math.sin(P.cap) * P.vit * dt; P.z += Math.cos(P.cap) * P.vit * dt;
    var sol0 = sol ? Math.max(0, sol(P.x, P.z)) : 0, yv = Math.max(e.y + 0.008 * Math.sin(P.t * 0.7 + P.graine), sol0 + 0.03);
    P.y = lerp(P.y, yv, 1 - Math.exp(-dt * 1.5));
    var dc = Math.abs(Math.atan2(Math.sin(e.cap - P.cap), Math.cos(e.cap - P.cap)));
    P.proche = d < PARADE.DIST && Math.abs(e.y - P.y) < PARADE.HAUT && dc < PARADE.CAP;
    P.sync = P.proche ? P.sync + dt : Math.max(0, P.sync - dt * 0.6);
    if (P.sync >= PARADE.BUT) { P.reussie = true; P.parti = true; P.finT = P.t + 6; P.cap += 0.5; e.parades = (e.parades || 0) + 1; e.points += 30; return 'reussie'; }
    if (P.t > PARADE.DUREE) { P.parti = true; P.finT = P.t + 5; return 'fin'; }
    return null;
  }

  // ===== Flore luxuriante : où poussent quels arbres, selon l'altitude, la pente et le vert de l'image satellite =====
  var ZONES = [
    { id: 'littoral', max: 300, nom: 'le littoral', texte: 'Près de la mer, avant l\'arrivée des hommes, la côte est couverte d\'arbres indigènes comme le takamaka et le latanier rouge. Filaos, cocotiers et flamboyants sont venus plus tard.' },
    { id: 'foret', max: 1300, nom: 'la forêt humide', texte: 'Entre quelques centaines de mètres et 1 300 m environ, la forêt est épaisse et humide, pleine de fougères arborescentes et de lianes.' },
    { id: 'tamarins', max: 1900, nom: 'la forêt de tamarins des Hauts', texte: 'Vers 1 300 à 1 900 m, tu survoles les tamarins des Hauts, un arbre endémique de La Réunion, au sommet plat comme une ombrelle.' },
    { id: 'bruyeres', max: 2350, nom: 'les landes de bruyères', texte: 'Au-dessus de 1 900 m, la forêt laisse place aux bruyères et aux petits arbustes, battus par le vent et le froid.' }
  ];
  function zoneFlore(alt) { for (var i = 0; i < ZONES.length; i++) if (alt < ZONES[i].max) return ZONES[i]; return null; }
  // alt en mètres, pente = dénivelé / distance, vert = excès de vert du sol (g - moyenne de r et b), clair = luminosité 0-255, h = hasard 0..1
  // retourne { type, densite } ou null ; types : palmier, takamaka, latanier, feuillu, flamboyant, fanjan, nuxia, montagne, tamarin, bambou, bruyere, ambaville (zonation d'après la végétation étagée de La Réunion : littoral, forêt humide, forêt de montagne, tamarins des Hauts, landes)
  function flore(alt, pente, vert, clair, h) {
    if (alt < 4 || alt > 2350 || pente > 1.5) return null;
    var dens = clamp((vert - 14) / 26, 0, 1);
    if (clair > 125 && alt < 160) dens *= 0.4;                                 // champs de canne et villes : plus clairsemé
    if (dens <= 0.02) return null;
    // 0 = sol sec (sous le vent), 1 = très vert (côté au vent, ravines humides) : décide fougères, tamarins, latanier
    var humide = clamp((vert - 18) / 18, 0, 1);
    function choisir(liste) { var tot = 0, i; for (i = 0; i < liste.length; i++) tot += liste[i][1]; var r = h * tot; for (i = 0; i < liste.length; i++) { r -= liste[i][1]; if (r <= 0) return liste[i][0]; } return liste[liste.length - 1][0]; }
    var type;
    if (alt < 300) type = choisir([['palmier', alt < 80 ? 0.3 : 0.12], ['takamaka', 0.2], ['latanier', 0.16 * (1 - humide)], ['feuillu', 0.5]]);
    else if (alt < 800) type = choisir([['fanjan', 0.06 + 0.24 * humide], ['nuxia', 0.2], ['palmier', 0.08], ['feuillu', 0.46]]);
    else if (alt < 1300) type = choisir([['montagne', 0.38], ['fanjan', 0.06 + 0.24 * humide], ['nuxia', 0.12], ['feuillu', 0.28]]);
    else if (alt < 1900) type = choisir([['tamarin', 0.5 * (1 - 0.6 * humide)], ['montagne', 0.2 + 0.3 * humide], ['bambou', 0.14], ['fanjan', 0.1 * humide], ['feuillu', 0.1]]);
    else type = choisir([['bruyere', 0.55], ['ambaville', 0.28], ['bambou', 0.17]]);
    return { type: type, densite: dens };
  }

  // ===== Anatomie du phaéton à bec jaune (Phaethon lepturus), en cm, d'après Wikipédia, l'USGS, All About Birds et New Zealand Birds Online =====
  // Longueur totale 70-90 cm dont 40-45 cm de longues plumes centrales ; envergure 90-95 cm ; environ 300 g ; bec jaune orangé ;
  // barre noire diagonale sur le dessus de l'aile interne, grandes primaires externes noires, trait noir qui passe sur l'œil.
  var OISEAU = {
    envergure: 92, poids: 300, aile: 42, corde: 10, balayage: 9, coude: 0.45, epaule: { x: 3, y: 1.2, z: 2 },
    paille: 40, bec: 4.6, queue: { z: -16, l: 10, l_x: 3 }, tete: { z: 13.5, l: 9, rx: 1.9, y: 0.8 },
    profil: [[-16, 0.5, 0.5, 0], [-12, 1.5, 1.4, 0], [-6, 2.7, 2.6, 0.1], [0, 3.4, 3.3, 0.2], [5, 3.2, 3.1, 0.3], [8, 2.4, 2.5, 0.5], [11, 2.1, 2.2, 0.7], [14, 1.95, 2.05, 0.8], [16.5, 1.4, 1.5, 0.6], [18.3, 0.5, 0.5, 0.2]]
  };

  // ===== Oiseaux de La Réunion, à l'échelle réelle (cm). Un « ~ » devant un chiffre dit qu'il est approximatif. =====
  // Sources : SEOR et plan national d'actions (papangue : 54-59 cm, envergure 125-140 cm), ONF (merle pays 22 cm ; pétrel de Barau, envergure 98 cm),
  // Wikipédia (pétrel noir de Bourbon 33 cm, envergure 88 cm), Probst 1996, fiches oiseaux.net. Les autres valeurs sont des ordres de grandeur.
  var OISEAUX = {
    paille: { id: 'paille', nom: 'Paille-en-queue', latin: 'Phaethon lepturus', icone: '🐦', longueur: 80, envergure: 92, poids: 300, vol: 'plane', texte: 'Le phaéton à bec jaune mesure 70 à 90 cm avec ses deux longues plumes, pour une envergure de 92 cm. Il ne se pose que pour nicher, dans les falaises.' },
    papangue: { id: 'papangue', nom: 'Papangue', latin: 'Circus maillardi', icone: '🦅', longueur: 57, envergure: 132, poids: 600, vol: 'plane', alt: [250, 2200], haut: 0.12, texte: 'Le papangue, ou busard de Maillard, est le seul rapace qui niche à La Réunion : 54 à 59 cm de long et 125 à 140 cm d\'envergure. Le mâle est gris, noir et blanc ; la femelle est brune tachetée de crème. Il chasse en volant très bas au-dessus de la végétation.', zone: 'terre' },
    petrel: { id: 'petrel', nom: 'Pétrel de Barau', latin: 'Pterodroma baraui', icone: '🌊', longueur: 38, envergure: 98, poids: 400, vol: 'plane', alt: [-1, 400], haut: 0.09, texte: 'Le pétrel de Barau, le « taille-vent », a une envergure de 98 cm. Il niche en terrier près du Piton des Neiges et vole en mer, surtout à la tombée de la nuit. Les lumières des villes peuvent le désorienter : c\'est pourquoi on éteint certains éclairages.', zone: 'mer' },
    merle: { id: 'merle', nom: 'Merle pays', latin: 'Hypsipetes borbonicus', icone: '🎶', longueur: 22, envergure: 31, poids: 40, vol: 'saute', alt: [300, 1700], texte: 'Le merle pays, ou bulbul de La Réunion, mesure environ 22 cm. Ce chanteur de la forêt est peu farouche ; il mange des fruits et des insectes.', zone: 'foret' },
    tectec: { id: 'tectec', nom: 'Tec-tec', latin: 'Saxicola tectes', icone: '🌿', longueur: 12.5, envergure: 19, poids: 15, vol: 'saute', alt: [500, 2500], texte: 'Le tec-tec, ou tarier de La Réunion, mesure environ 12,5 cm. Curieux, il accompagne souvent les randonneurs. On le trouve de la forêt jusqu\'aux landes de bruyères.', zone: 'haut' },
    zoizo: { id: 'zoizo', nom: 'Oiseau blanc', latin: 'Zosterops borbonicus', icone: '👓', longueur: 11, envergure: 17, poids: 7, vol: 'saute', alt: [0, 1700], texte: 'L\'oiseau blanc, ou oiseau-lunettes gris, pèse environ 7 g et mesure à peu près 11 cm. Son anneau blanc autour de l\'œil lui donne l\'air de porter des lunettes. Il existe plusieurs couleurs, une par région de l\'île.', zone: 'partout' },
    vierge: { id: 'vierge', nom: 'Oiseau la vierge', latin: 'Terpsiphone bourbonnensis', icone: '🎀', longueur: 20, envergure: 24, poids: 14, vol: 'saute', alt: [200, 1300], texte: 'L\'oiseau la vierge, ou tchitrec de Bourbon, mesure environ 18 à 20 cm, et le mâle porte de longues plumes à la queue. Il capture des insectes en vol dans la forêt humide. Il est protégé.', zone: 'foret' }
  };
  // rapport d'échelle avec le joueur (envergure)
  function echelle(id) { var o = OISEAUX[id], r = o.envergure / OISEAUX.paille.envergure; return r >= 1.15 ? (r.toFixed(1).replace('.', ',') + ' fois plus grand que toi') : r <= 0.87 ? ((1 / r).toFixed(1).replace('.', ',') + ' fois plus petit que toi') : 'à peu près ta taille'; }
  // ===== Se poser : seulement à terre et tout près du sol, sans jamais perdre =====
  var POSE = { MARCHE: 0.0009, HAUT: 0.03, VIT_MAX: 0.3, CAP_FALAISE: 0.22 };
  function poseCheck(e, sol) {
    if (e.pose) return { ok: false, posé: true };
    var g = sol ? sol(e.x, e.z) : 0; if (g < 0.004) return { ok: false };
    var haut = e.y - Math.max(0, g); if (haut > POSE.HAUT) return { ok: false };
    var p = 0.03, m = Math.max(sol(e.x + p, e.z), sol(e.x - p, e.z), sol(e.x, e.z + p), sol(e.x, e.z - p)), pente = (m - g) / p;
    return { ok: true, falaise: pente > POSE.CAP_FALAISE, pente: pente };
  }
  function poser(e, sol, haut) { var g = Math.max(0, sol ? sol(e.x, e.z) : 0); e.pose = 1; e.hPose = haut || 0.0009; e.marche = 0; e.vit = 0; e.bat = 0; e.tangage = 0; e.roulis = 0; e.plongeon = 0; e.y = g + (haut || 0.0009); return e; }
  function decoller(e) { e.pose = 0; e.vit = V0 * 0.8; e.y += 0.004; e.tangage = 0.3; e.elan = Math.max(e.elan, 60); return e; }

  // ===== Relief : falaises découpées, cascades, coulées de lave (v1.7) =====
  function h2(x, y) { var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }
  function vn(x, y) { var i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; }
  function crete(x, y) { return 1 - Math.abs(vn(x, y) * 2 - 1); }   // bruit « arête » : vallons et crêtes vives
  function lisse(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  var RELIEF = {
    ROCHE: { amp: 70, terrasse: 40, pente: [0.2, 0.8], periode: [7, 3.4] },
    // delta d'altitude en mètres réels pour un point de la carte (px, py), altitude m, pente = montée / distance (0 plat, 1 = 45°)
    roche: function (px, py, m, pente) {
      var R = RELIEF.ROCHE, falaise = lisse(R.pente[0], R.pente[1], pente), haut = lisse(30, 180, m);
      if (haut <= 0) return 0;
      var r = crete(px / R.periode[0], py / R.periode[0]) * 0.62 + crete(px / R.periode[1] + 9.1, py / R.periode[1] + 4.3) * 0.38;
      var d = (r - 0.5) * R.amp * falaise;                                   // remparts découpés
      var t = m / R.terrasse, f = t - Math.floor(t), pal = (Math.floor(t) + lisse(0.25, 0.75, f)) * R.terrasse - m;
      d += pal * 0.4 * falaise;                                               // corniches et bancs de roche
      d += (vn(px / 9, py / 9) - 0.5) * 14 * lisse(150, 700, m);              // relief des pentes douces
      return d * haut;
    },
    // descente d'eau : suit la plus forte pente depuis (px, py) ; land(px,py) donne l'altitude en m ; renvoie [[px,py,m],…]
    descendre: function (land, px, py, max, pasPx) {
      var out = [], x = px, y = py, pas = pasPx || 1;
      for (var i = 0; i < max; i++) {
        var m = land(x, y); out.push([x, y, m]); if (m <= 1) break;
        var gx = land(x + 1, y) - land(x - 1, y), gy = land(x, y + 1) - land(x, y - 1), n = Math.hypot(gx, gy);
        if (n < 0.01) { x += (Math.sin(i * 1.7) * 0.8); y += 0.8; continue; }
        x -= gx / n * pas; y -= gy / n * pas;
      }
      return out;
    },
    /* Réseau hydrographique de toute l'île (7 déc. 2026) : rivières et chutes déduites du relief, pas dessinées à la main.
       Méthode : (1) grille grossière (maille px) ; (2) « priority-flood » depuis la mer : chaque cellule s'écoule vers la voisine par laquelle l'inondation l'a atteinte, ce qui bouche les cuvettes
       et donne un sens d'écoulement partout ; (3) accumulation = somme des surfaces amont, pondérée par la pluie (côte au vent, à l'est, plus arrosée ; `sec(px,py)` = zones où l'eau s'infiltre, ex. l'Enclos du volcan) ;
       (4) rivière = cellules dont l'accumulation dépasse `seuil`, tracées de la source jusqu'à la mer ou jusqu'à un confluent ; (5) chute = marche de relief d'au moins `chuteMin` m sur 2 mailles le long d'une rivière.
       Renvoie { rivieres:[{ pts:[[px,py,m]...], debit }], chutes:[{ px, py, haut, debit }] }. Déterministe. À savoir : c'est de l'hydrographie plausible, pas la carte des vraies rivières. */
    reseau: function (land, o) {
      o = o || {};
      var W = o.W, H = o.H, g = o.maille || 4, seuil = o.seuil || 110, chuteMin = o.chuteMin || 55, maxChutes = o.maxChutes == null ? 34 : o.maxChutes, ecart = o.ecartChutes || 5, sec = o.sec || null;
      var nx = Math.floor(W / g) + 1, ny = Math.floor(H / g) + 1, N = nx * ny, e = new Float32Array(N), f = new Float32Array(N), recv = new Int32Array(N).fill(-1), vu = new Uint8Array(N), ordre = new Int32Array(N), no = 0, i, j, k;
      for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) e[j * nx + i] = land(i * g, j * g);
      // tas binaire (clé = altitude remplie)
      var hk = [], hv = [];
      function push(key, v) { var a = hk.length; hk.push(key); hv.push(v); while (a > 0) { var b = (a - 1) >> 1; if (hk[b] <= hk[a]) break; var tk = hk[a]; hk[a] = hk[b]; hk[b] = tk; var tv = hv[a]; hv[a] = hv[b]; hv[b] = tv; a = b; } }
      function pop() { var v = hv[0], lk = hk.pop(), lv = hv.pop(); if (hk.length) { hk[0] = lk; hv[0] = lv; var a = 0, n = hk.length; for (;;) { var l = 2 * a + 1, r = l + 1, m = a; if (l < n && hk[l] < hk[m]) m = l; if (r < n && hk[r] < hk[m]) m = r; if (m === a) break; var tk = hk[a]; hk[a] = hk[m]; hk[m] = tk; var tv = hv[a]; hv[a] = hv[m]; hv[m] = tv; a = m; } } return v; }
      for (k = 0; k < N; k++) { if (e[k] <= 0) { f[k] = 0; vu[k] = 1; push(0, k); } }
      var DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];
      while (hk.length) {
        var c = pop(), cx = c % nx, cy = (c - cx) / nx; ordre[no++] = c;
        for (var d = 0; d < 8; d++) { var ax = cx + DX[d], ay = cy + DY[d]; if (ax < 0 || ay < 0 || ax >= nx || ay >= ny) continue; var a = ay * nx + ax; if (vu[a]) continue; vu[a] = 1; f[a] = Math.max(e[a], f[c] + 0.001); recv[a] = c; push(f[a], a); }
      }
      var acc = new Float32Array(N);
      for (k = 0; k < N; k++) {
        if (e[k] <= 0) continue; var px = (k % nx) * g, py = Math.floor(k / nx) * g;
        var pluie = 1 + 0.9 * Math.max(0, Math.min(1, (px / W - 0.35) / 0.4));   // l'est reçoit beaucoup plus de pluie que l'ouest
        acc[k] = sec && sec(px, py) ? 0 : pluie;
      }
      for (k = N - 1; k >= 0; k--) { var q = ordre[k], r = recv[q]; if (r >= 0 && e[q] > 0) acc[r] += acc[q]; }
      var riv = new Uint8Array(N), enAmont = new Uint8Array(N);
      for (k = 0; k < N; k++) if (e[k] > 0 && acc[k] >= seuil) { riv[k] = 1; var rr = recv[k]; if (rr >= 0) enAmont[rr] = 1; }
      var trace = new Uint8Array(N), rivieres = [], chutes = [];
      for (k = 0; k < N; k++) {
        if (!riv[k] || enAmont[k]) continue;   // on part des sources
        var pts = [], cells = [], cur = k, nbMer = 0;
        while (cur >= 0 && nbMer++ < 4000) {
          var cx2 = (cur % nx) * g, cy2 = Math.floor(cur / nx) * g; pts.push([cx2, cy2, Math.max(0, e[cur]), acc[cur]]);
          if (e[cur] <= 0 || trace[cur]) break;
          cells.push(cur); cur = recv[cur];
        }
        if (pts.length >= 4) { cells.forEach(function (cc) { trace[cc] = 1; }); rivieres.push({ pts: pts, debit: pts[pts.length - 1][3] }); }
      }
      // chutes : marches de relief sur le cours des rivières, les plus belles d'abord, espacées
      var cand = [];
      rivieres.forEach(function (rv) { var P = rv.pts; for (var t = 0; t + 2 < P.length; t++) { var drop = P[t][2] - P[t + 2][2]; if (drop >= chuteMin && P[t][3] >= seuil * 0.9 && P[t + 2][2] > 5) cand.push({ px: P[t][0], py: P[t][1], haut: Math.min(drop, 220), debit: P[t][3], score: drop * Math.sqrt(P[t][3]) }); } });
      cand.sort(function (a, b) { return b.score - a.score || a.px - b.px || a.py - b.py; });
      cand.forEach(function (c) { if (chutes.length >= maxChutes) return; for (var z = 0; z < chutes.length; z++) if (Math.hypot(chutes[z].px - c.px, chutes[z].py - c.py) < ecart * g * 4) return; chutes.push(c); });
      return { rivieres: rivieres, chutes: chutes, maille: g };
    },
    CASCADES: [
      { id: 'voile', nom: 'Voile de la Mariée', lat: -21.04, lon: 55.5383, haut: 150, large: 22, icone: '💧', texte: 'Le Voile de la Mariée est une ligne de sources qui sortent du rempart de Salazie, entre 1 000 et 1 100 m d\'altitude, sur environ 1,5 km. L\'eau tombe en filets blancs et se jette dans la rivière du Mât.' },
      { id: 'caverne', nom: 'Bras de Caverne (Trou de Fer)', lat: -21.0378, lon: 55.5543, haut: 300, large: 26, icone: '🌊', texte: 'Le Bras de Caverne plonge dans le Trou de Fer, un canyon d\'environ 300 m de profondeur. En comptant tous ses sauts, la chute atteint 725 m : c\'est la plus haute cascade de France.' },
      { id: 'mazerin', nom: 'Ravine Mazerin (Trou de Fer)', lat: -21.042, lon: 55.5575, haut: 270, large: 20, icone: '💦', texte: 'La ravine Mazerin tombe d\'environ 270 m dans le même canyon, et rejoint le Bras de Caverne un peu plus bas. Le Trou de Fer s\'est creusé là où ces deux eaux rongent la montagne.' }
    ],
    // sources approximatives des coulées récentes (on les fait descendre la pente jusqu'à la mer) ; années marquées ~ : à vérifier
    COULEES: [
      { id: 'c1977', nom: 'Coulée de 1977 (~)', lat: -21.162, lon: 55.77, large: 1.6 },
      { id: 'c2004', nom: 'Grand Brûlé (~)', lat: -21.225, lon: 55.745, large: 2.2 },
      { id: 'c2007', nom: 'Coulée d\'avril 2007 (~)', lat: -21.28, lon: 55.76, large: 2.6 },
      { id: 'cenclos', nom: 'Enclos Fouqué (~)', lat: -21.25, lon: 55.735, large: 2.0 }
    ],
    CRATERE: { lat: -21.2444, lon: 55.7083, rayon: 5 }
  };
  var API = { version: '1.9', RELIEF: RELIEF, OISEAUX: OISEAUX, echelle: echelle, pose: { CONST: POSE, peut: poseCheck, poser: poser, decoller: decoller }, OISEAU: OISEAU, flore: flore, zoneFlore: zoneFlore, ZONES: ZONES, ciel: ciel, phase: phase, parade: { CONST: PARADE, creer: paradeCreer, pas: paradePas }, CONST: CONST, creer: creer, pas: pas, pecher: pecher, decouvrir: decouvrir, plusProche: plusProche, vitesseKmh: vitesseKmh, savoir: SAVOIR };
  global.KwFX_VOL = API;
  if (global.KwFX_SAVOIRS && typeof global.KwFX_SAVOIRS.ajouter === 'function') global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
