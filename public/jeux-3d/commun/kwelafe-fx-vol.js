/*!
 * KwFX Vol  v1.0 « Paille-en-queue » : le vol d'un oiseau marin au-dessus d'une île, prêt à brancher dans n'importe quel jeu Kwélafé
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
  var CONST = { V0: V0, HAUT_MIN: 0.0025, HAUT_MAX: 5.2, PECHE_HAUT: 0.006, PECHE_RAYON: 0.012, DECOUV_RAYON: 1.0 };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function creer(o) {
    o = o || {};
    return {
      x: o.x || 0, z: o.z || 0, y: o.y == null ? 0.3 : o.y, cap: o.cap || 0,
      tangage: 0, roulis: 0, vit: V0, elan: 100, faim: 85, bat: 0, temps: 0,
      poissons: 0, frole: 0, distance: 0, decouvertes: [], bord: false
    };
  }

  // un pas de simulation. e : état ; ent : entrée ; sol(x,z) : altitude du terrain en km ; opt.limites : demi-largeurs de la carte en km
  function pas(e, ent, dt, sol, opt) {
    opt = opt || {}; ent = ent || {}; dt = Math.min(dt, 0.1);
    var vire = clamp(ent.vire || 0, -1, 1), monte = clamp(ent.monte || 0, -1, 1), bat = !!ent.bat;
    e.temps += dt;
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
    var peutBattre = bat && e.elan > 2;
    var pitchMax = e.elan < 3 ? 0.12 : 0.55;
    var cible = clamp(monte, -1, 1) * 0.5;
    if (cible > pitchMax) cible = pitchMax;
    e.tangage = lerp(e.tangage, cible, 1 - Math.exp(-dt * 3));
    if (peutBattre) { e.elan = Math.max(0, e.elan - 26 * dt); e.bat = Math.min(1, e.bat + dt * 6); }
    else { e.elan = Math.min(100, e.elan + (e.tangage < -0.1 ? 16 : 9) * dt); e.bat = Math.max(0, e.bat - dt * 3); }
    // vitesse : la descente accélère, la montée freine, le battement donne un coup d'aile, la faim ralentit (jamais à zéro)
    var fatigue = e.faim < 15 ? 0.7 : e.faim < 35 ? 0.88 : 1;
    var cibleV = V0 * fatigue * (1 - 0.7 * Math.max(0, e.tangage)) * (1 + 0.9 * Math.max(0, -e.tangage)) + (peutBattre ? 0.12 : 0);
    e.vit = lerp(e.vit, cibleV, 1 - Math.exp(-dt * 1.8));
    var h = Math.cos(e.tangage) * e.vit;
    e.x += Math.sin(e.cap) * h * dt; e.z += Math.cos(e.cap) * h * dt;
    e.y += Math.sin(e.tangage) * e.vit * dt;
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
        b.pris = true; b.retour = e.temps + 50; e.poissons++; e.faim = Math.min(100, e.faim + 30); e.elan = Math.min(100, e.elan + 20);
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
    sujet: 'vol', version: '1.0', date: '2026-12-06', moduleNom: 'kwelafe-fx-vol.js',
    resume: 'Faire voler un oiseau marin au-dessus d\'une île : inclinaison, élan, planer et descendre pour aller plus vite, plonger pour pêcher, survoler pour découvrir, sans jamais punir.',
    sources: [
      { titre: 'Fiche Phaéton à bec jaune (Phaethon lepturus), lycée Vue Belle, La Réunion', url: 'https://etab.ac-reunion.fr/lyc-vue-belle/wp-content/uploads/sites/91/2021/02/FICHE_PHAETON_BEC_JAUNE-2.pdf', apport: 'colonies lâches sur falaises, nid dans une crevasse ou sous une corniche, un seul œuf, parades en vol synchronisées' },
      { titre: 'Oiseau du mois : le Phaéton à bec jaune (Faune-Réunion)', url: 'https://cdnfiles1.biolovision.net/www.faune-reunion.fr/userfiles/news/oiseaudumois/ComPEQaout2025faunerunion.pdf', apport: 'vole à 15 à 20 m de hauteur pour pêcher ; observé à l\'intérieur des terres jusqu\'à 1 400 m d\'altitude' },
      { titre: 'Le paille-en-queue, oiseau emblématique (Réunion Tourisme)', url: 'https://en.reunion.fr/discover/discover-the-wildlife-of-reunion-island/the-most-beautiful-birds-of-reunion-island/tropicbird-the-iconic-bird-of-reunion-island/', apport: 'emblème de l\'île, espèce protégée' }
    ],
    types: [{ id: 'oiseau', nom: 'Phaéton à bec jaune', ou: 'falaises, ravines, mer', altitude: '0 à 1 400 m', regle: 'pêche à 15 à 20 m de hauteur, plonge sur les poissons' }],
    regles: [
      'Un vol agréable se règle par trois sensations : s\'incliner pour tourner, descendre pour aller vite, battre des ailes pour s\'élever, avec une récompense claire à chaque geste.',
      'L\'oiseau ne meurt pas : la faim et la fatigue ralentissent, un bon repas (poisson) redonne de l\'élan.',
      'Aucun mur invisible : au bord de la carte, l\'oiseau est ramené doucement vers l\'île.',
      'Découvrir = survoler : chaque site apprend quelque chose de vrai, en une ou deux phrases, au moment où on le survole.',
      'Respecter la taille réelle pour l\'effet de hauteur : la pêche se fait bas (vers 15 m), les cirques se survolent plus haut.',
      'Contrôles tactiles : glisser (haut : monter, côté : tourner) plutôt que viser des boutons précis.'
    ],
    pieges: [
      'Le paille-en-queue de La Réunion est le phaéton à bec jaune ; le phaéton à brins rouges existe dans l\'océan Indien mais ne représente pas l\'oiseau emblème de l\'île.',
      'Les positions des bancs de poissons sont tirées au hasard près des côtes : ce n\'est pas une carte de pêche.',
      'La vitesse du jeu (environ 800 km/h affichés si on les compte en vrai) est volontairement bien plus rapide que le vol réel pour pouvoir explorer l\'île en quelques minutes.',
      'Pas de test sur un vrai iPhone ou iPad : le confort du glisser et la lisibilité des repères restent à valider.'
    ]
  };

  var API = { version: '1.0', CONST: CONST, creer: creer, pas: pas, pecher: pecher, decouvrir: decouvrir, plusProche: plusProche, vitesseKmh: vitesseKmh, savoir: SAVOIR };
  global.KwFX_VOL = API;
  if (global.KwFX_SAVOIRS) global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
