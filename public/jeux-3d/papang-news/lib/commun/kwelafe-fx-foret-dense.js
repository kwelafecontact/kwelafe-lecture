/*!
 * KwFX Forêt dense  v1.1 « Forêt éponge » : la forêt tropicale humide de La Réunion (Bébour, Bélouve, forêts de bois de couleurs), dense, étagée, brumeuse
 * Kwélafé Production · kwelafeproduction.com
 *
 * Module de KwFX (7 décembre 2026). Il sait installer une forêt tropicale DENSE dans n'importe quel jeu : strates (canopée, sous-canopée,
 * fanjans et arbustes, fougères du sol), percées de lumière, rayons de lumière, brume, poussières en suspension, sentier dégagé,
 * qualité réglable et qualité adaptative. Tout est fabriqué par le code : aucune image, aucun droit à vérifier.
 *
 *   <script src="kwelafe-fx-foret-dense.js"></script>                 (seul ; s'appuie sur kwelafe-fx-flore-monde.js s'il est chargé)
 *   const plan = KwFX_FORET_DENSE.planifier({ profil: 'bebour', largeur: 120, profondeur: 120, graine: 7, qualite: 'moyen',
 *                                             hauteurSol: (x, z) => 0, sentier: [{x:-50,z:0},{x:0,z:10},{x:50,z:0}] });
 *   const foret = KwFX_FORET_DENSE.appliquer(THREE, scene, plan, { metre: 1, meteo: 'brume' });
 *   // dans la boucle EXISTANTE du jeu :  foret.maj(deltaSecondes, camera);
 *   foret.regler('faible');  foret.liberer();
 *   KwFX_FORET_DENSE.qualiteAuto(fpsMoyen, 'moyen')   // { qualite, raison } : baisse vite, remonte lentement
 *   KwFX_FORET_DENSE.savoir                           // tout ce que KwFX sait de la forêt dense (aussi dans KwFX.iakwfx.savoirs)
 *
 * HONNÊTETÉ : les formes sont des silhouettes simples (couronne, parasol, colonne, fougère arborescente, touffe) teintées par espèce,
 * pas des portraits botaniques ; le placement suit la FORMATION (strates, percées), pas la carte des arbres réels. Le rendu n'a pas
 * été mesuré sur iPhone ni iPad.
 */
(function (global) {
  'use strict';
  var TAU = Math.PI * 2;
  var MONDE = global.KwFX_FLORE_MONDE || null;

  /* ============================================================ outils : hasard et bruit, toujours reproductibles */
  function alea(s) { var a = (s == null ? 1 : s) >>> 0 || 1; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash(ix, iz, g) { var h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(g | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function lisse(t) { return t * t * (3 - 2 * t); }
  function bruit(x, z, g) { var ix = Math.floor(x), iz = Math.floor(z), fx = lisse(x - ix), fz = lisse(z - iz); var a = hash(ix, iz, g), b = hash(ix + 1, iz, g), c = hash(ix, iz + 1, g), d = hash(ix + 1, iz + 1, g); return (a + (b - a) * fx) * (1 - fz) + (c + (d - c) * fx) * fz; }
  function fbm(x, z, g) { return bruit(x, z, g) * 0.6 + bruit(x * 2.1, z * 2.1, g + 7) * 0.3 + bruit(x * 4.3, z * 4.3, g + 13) * 0.1; }
  function melanger(a, b, t) { return a + (b - a) * t; }

  /* ============================================================ qualités : le budget de chaque niveau (cible 60 i/s iPhone récent, plancher 30 Android d'entrée de gamme) */
  var QUALITES = {
    minimal: { mult: 0.15, rayons: 3, poussieres: 40, sol: 0.25, vent: false, brume: 1.0 },
    faible: { mult: 0.35, rayons: 5, poussieres: 90, sol: 0.4, vent: false, brume: 1.0 },
    moyen: { mult: 0.7, rayons: 10, poussieres: 220, sol: 0.75, vent: true, brume: 1.0 },
    eleve: { mult: 1.0, rayons: 16, poussieres: 420, sol: 1.0, vent: true, brume: 1.0 }
  };
  var ORDRE_Q = ['minimal', 'faible', 'moyen', 'eleve'];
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

  /* ============================================================ strates : de la canopée au sol (cellule = côté de la grille de placement, en mètres) */
  var STRATES = {
    canopee: { nom: 'Canopée', haut: [12, 22], cellule: 7.5, ombre: 0.62, note: 'arbres de 12 à 22 m qui font le toit : tamarins des Hauts, bois de couleurs des Hauts, grands natte en bas' },
    sous: { nom: 'Sous-canopée', haut: [5, 12], cellule: 4.6, ombre: 0.2, note: 'arbres moyens et jeunes, sous le toit' },
    arbustes: { nom: 'Fanjans et arbustes', haut: [2, 5], cellule: 3.0, ombre: 0.08, note: 'fougères arborescentes (fanjans), branles, mahots : la strate qui fait « jungle »' },
    sol: { nom: 'Fougères et humus', haut: [0.4, 1.4], cellule: 1.5, ombre: 0.02, note: 'fougères du sol, touffes, mousses ; le plus nombreux et le moins cher à dessiner' }
  };
  var ORDRE_STRATES = ['canopee', 'sous', 'arbustes', 'sol'];

  /* ============================================================ profils : quelle forêt, avec quelles espèces (identifiants de kwelafe-fx-flore-monde.js) */
  var PROFILS = {
    bebour: {
      nom: 'Forêt éponge de Bébour (fanjans et bois de couleurs)', alt: [1200, 1500], humidite: 1.0, mousse: 0.85,
      canopee: [['bois-de-couleurs-des-hauts', 5], ['tamarin-des-hauts', 2], ['agarista', 1]],
      sous: [['bois-blanc', 2], ['bois-de-rempart', 2], ['mahot', 2], ['bois-de-couleurs-des-hauts', 1]],
      arbustes: [['fanjan', 6], ['fanjan-male', 2], ['branle-vert', 2], ['mahot', 1], ['mahot-fleuri', 1], ['foulsapate-marron', 1]],
      sol: [['fougeresol', 5], ['jonc-machaerina', 2], ['herbe-poa', 1]], ciel: '#9fb4a6', sousBois: '#2c4a2a'
    },
    belouve: {
      nom: 'Tamarinaie de Bélouve (forêt de tamarins des Hauts)', alt: [1300, 1600], humidite: 0.9, mousse: 0.7,
      canopee: [['tamarin-des-hauts', 6], ['bois-de-couleurs-des-hauts', 2]],
      sous: [['bois-blanc', 2], ['mahot', 2], ['petit-tamarin-des-hauts', 1]],
      arbustes: [['fanjan', 4], ['branle-vert', 3], ['calumet', 1], ['mahot-fleuri', 1]],
      sol: [['fougeresol', 4], ['herbe-poa', 2], ['jonc-machaerina', 1]], ciel: '#a7b9ad', sousBois: '#35502e'
    },
    basse: {
      nom: 'Forêt humide de basse altitude (grands natte, palmistes)', alt: [100, 700], humidite: 0.75, mousse: 0.45,
      canopee: [['grand-natte', 4], ['labourdonnaisia', 2], ['bois-blanc', 2]],
      sous: [['palmiste-rouge', 2], ['bois-de-rempart', 2], ['agarista', 1]],
      arbustes: [['fanjan', 1], ['branle-vert', 2], ['mahot', 1], ['mahot-fleuri', 1], ['foulsapate-marron', 2]],
      sol: [['fougeresol', 6], ['jonc-machaerina', 1]], ciel: '#b2c4a8', sousBois: '#2f5230'
    }
  };

  /* ============================================================ météo : brume, lumière, rayons (densité de brume en 1/mètre, avant réglage « metre » du jeu) */
  var METEOS = {
    sec: { brume: 0.006, rayons: 0.55, lumiere: 1.0, poussieres: 0.7, couleurLumiere: '#fff1c8' },
    brume: { brume: 0.016, rayons: 1.0, lumiere: 0.85, poussieres: 1.0, couleurLumiere: '#f3efd2' },
    pluie: { brume: 0.024, rayons: 0.25, lumiere: 0.55, poussieres: 1.4, couleurLumiere: '#d6e4e0' }
  };

  /* ============================================================ pièces de calcul pures (testées sans navigateur) */
  function distSegment(px, pz, ax, az, bx, bz) { var dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0, qx = ax + dx * t - px, qz = az + dz * t - pz; return Math.sqrt(qx * qx + qz * qz); }
  function distSentier(sentier, x, z) { if (!sentier || sentier.length < 2) return 1e9; var d = 1e9; for (var i = 0; i < sentier.length - 1; i++) { var s = distSegment(x, z, sentier[i].x, sentier[i].z, sentier[i + 1].x, sentier[i + 1].z); if (s < d) d = s; } return d; }
  function choisirPoids(liste, r) { var tot = 0, i; for (i = 0; i < liste.length; i++) tot += liste[i][1]; var c = 0; r *= tot; for (i = 0; i < liste.length; i++) { c += liste[i][1]; if (r <= c) return liste[i][0]; } return liste[liste.length - 1][0]; }
  /* Teintes de feuillage par espèce : les arbres de la flore commune sont tous d'un vert voisin ; en forêt on veut les distinguer d'un coup d'œil.
   * Appuyé sur des descriptions écrites (tamarin des Hauts bleuté, petit tamarin vert-gris, mahots vert foncé à vert-roussâtre, agarista coriace sombre dessus), pas sur des photos :
   * bois blanc, grand natte, bois de couleurs et fanjan restent des choix de lecture non vérifiés. */
  var FEUILLAGES = {
    'tamarin-des-hauts': '#5f8f98', 'petit-tamarin-des-hauts': '#8f9f86',      // feuillage bleuté (ONF/Département) ; petit tamarin vert-gris
    'bois-de-couleurs-des-hauts': '#2a7f6c',                                   // vert profond bleuté
    'agarista': '#0f4a34', 'benjoin': '#1f6a58',                               // feuilles coriaces, vert très sombre
    'bois-blanc': '#9aa84a', 'bois-de-nefles': '#a8d050',                      // vert citron
    'bois-de-rempart': '#4a9a34', 'mahot': '#7d8a3f', 'calumet': '#5ab04a',
    'fanjan': '#3cc455', 'fanjan-male': '#26883a',                             // frondes fraîches, vert émeraude ; mâle plus sombre
    'branle-vert': '#1f5560', 'branle-filao': '#6a9a5a', 'branle-blanc': '#8ab8a4',
    'grand-natte': '#3c5a22', 'labourdonnaisia': '#6c8a2c',
    'palmiste-rouge': '#2a9a5c', 'palmiste-des-hauts': '#3aa868', 'latanier-rouge': '#78a83a',
    'bois-de-pintade': '#88b83c', 'bois-de-prune-rat': '#9a7a34', 'bois-de-quivi': '#2f8f62', 'bois-de-rongue': '#7a9a38',
    'vacoa-des-hauts': '#82aa44', 'scaevola': '#a8d66a', 'ambaville-blanc': '#7aa89a'
  };

  /* Herbes, joncs et arbustes à fleurs indigènes (la flore commune n'a pas ces formes). Avant la colonisation, les formations d'herbe indigène étaient rares
   * et surtout en altitude (PUI, Plantes natives de La Réunion) : sous la forêt, le sol est surtout fougères, laîches et mousses. D'où des herbes en petit nombre
   * (pelouses à Poa et Festuca borbonica, INPN), des joncs de prairie hygrophile à Machaerina iridifolia (INPN), et les fleurs portées par des arbustes :
   * foulsapate marron (Hibiscus boryanus, fleurs orange à rouge, forêt humide des bas à moyenne altitude), mahots (Dombeya, pétales du blanc pur au rose pâle). */
  var EXTRA = {
    'herbe-poa': { forme: 'herbe', h: [0.25, 0.5], couleur: '#cfc95c' },
    'jonc-machaerina': { forme: 'jonc', h: [0.7, 1.3], couleur: '#4a8c6c' },
    'foulsapate-marron': { forme: 'fleurie', h: [2, 4], couleur: '#3f7a3a', fleur: '#e8571f' },
    'mahot-fleuri': { forme: 'fleurie', h: [2, 4], couleur: '#6f8a58', fleur: '#f4dfe0' },
    'racines-pied': { forme: 'racines', h: [1, 2], couleur: '#4d3d30' },          // racines-contreforts au pied de certains grands arbres
    'liane-pied': { forme: 'liane', h: [3, 9], couleur: '#3f8a3c' }               // liane qui s'enroule sur le tronc
  };
  function metaEspece(id) {
    if (EXTRA[id]) return EXTRA[id];
    var m = MONDE && MONDE.meta && MONDE.meta[id];
    if (m) { if (FEUILLAGES[id] && m.couleur !== FEUILLAGES[id]) { var c = {}; for (var k in m) c[k] = m[k]; c.couleur = FEUILLAGES[id]; return c; } return m; }
    if (id === 'fougeresol') return { forme: 'sol', h: [0.5, 1.2], couleur: '#8ccc3c' };
    return { forme: 'rond', h: [6, 10], couleur: '#3f7a48' };
  }
  function hauteurEspece(id, r) { var m = metaEspece(id); return melanger(m.h[0], m.h[1], r); }

  /* une percée = trou dans la canopée, là où le bruit lent est haut : la lumière tombe jusqu'au sol, le sous-bois y devient plus dense */
  function ouvertureCiel(x, z, graine) { var v = fbm(x / 38, z / 38, (graine | 0) + 101); return Math.max(0, Math.min(1, (v - 0.56) / 0.2)); }

  function listerPercees(largeur, profondeur, cx, cz, graine, sentier) {
    var out = [], pas = 9, x, z;
    for (x = -largeur / 2 + pas / 2; x < largeur / 2; x += pas) for (z = -profondeur / 2 + pas / 2; z < profondeur / 2; z += pas) {
      var X = cx + x, Z = cz + z, o = ouvertureCiel(X, Z, graine);
      if (o > 0.55 && distSentier(sentier, X, Z) > 1.5) out.push({ x: X, z: Z, r: 5 + o * 5, o: o });
    }
    return out;
  }

  /* planifier : le plan complet d'une tuile de forêt, déterministe (même graine, même forêt) */
  function planifier(o) {
    o = o || {};
    var profil = PROFILS[o.profil] ? o.profil : 'bebour', P = PROFILS[profil], qualite = QUALITES[o.qualite] ? o.qualite : 'moyen', Q = QUALITES[qualite];
    var L = o.largeur || 120, Pr = o.profondeur || 120, cx = (o.centre && o.centre.x) || 0, cz = (o.centre && o.centre.z) || 0, graine = o.graine == null ? 1 : o.graine;
    var densite = o.densite == null ? 1 : o.densite, hauteurSol = o.hauteurSol || function () { return 0; }, sentier = o.sentier || null, demiSentier = (o.largeurSentier || 2.4) / 2;
    var eviter = o.eviter || [], R = alea(graine * 7919 + 13), instances = [], parStrate = {}, k;
    var percees = listerPercees(L, Pr, cx, cz, graine, sentier);
    ORDRE_STRATES.forEach(function (sid) {
      var S = STRATES[sid], cel = S.cellule / Math.sqrt(Math.max(0.05, densite * (sid === 'sol' ? Q.sol : Q.mult))), n = 0, gx, gz;
      var x0 = cx - L / 2, z0 = cz - Pr / 2, nx = Math.ceil(L / cel), nz = Math.ceil(Pr / cel);
      for (gx = 0; gx < nx; gx++) for (gz = 0; gz < nz; gz++) {
        var x = x0 + (gx + 0.15 + R() * 0.7) * cel, z = z0 + (gz + 0.15 + R() * 0.7) * cel;
        if (x > cx + L / 2 || z > cz + Pr / 2) continue;
        var ouv = ouvertureCiel(x, z, graine), ds = distSentier(sentier, x, z);
        if (sid === 'canopee' && ouv > 0.5) {                               // percée : pas de toit... sauf le tamarin des Hauts, qui a besoin de lumière et s'installe dans les trouées
          var tam = P.canopee.some(function (e) { return e[0] === 'tamarin-des-hauts'; });
          if (!(tam && ouv < 0.85 && R() < 0.5)) continue;
          instances.push({ strate: sid, id: 'tamarin-des-hauts', x: x, y: hauteurSol(x, z), z: z, h: hauteurEspece('tamarin-des-hauts', R()), s: 0.9 + R() * 0.3, ry: R() * TAU }); n++; continue;
        }
        if (sid === 'sous' && ouv > 0.75 && R() < 0.6) continue;
        if (sid === 'canopee' && ds < demiSentier * 0.5) continue;           // le toit reste, mais pas un tronc sur le chemin
        if (sid !== 'canopee' && ds < demiSentier + (sid === 'sol' ? 0.2 : 0.9)) continue;   // sentier dégagé : seuls quelques brins au bord
        var bloque = false;
        for (k = 0; k < eviter.length; k++) { var dx = eviter[k].x - x, dz = eviter[k].z - z, rr = (eviter[k].r || 2) + 0.8; if (dx * dx + dz * dz < rr * rr) { bloque = true; break; } }
        if (bloque) continue;
        if (sid === 'sol' && R() > 0.55 + ouv * 0.45) continue;              // le sol est plus fourni dans la lumière
        if (sid === 'arbustes' && R() > 0.7 + ouv * 0.3) continue;
        var id = choisirPoids(P[sid], R()), h = hauteurEspece(id, R());
        instances.push({ strate: sid, id: id, x: x, y: hauteurSol(x, z), z: z, h: h, s: 0.85 + R() * 0.35, ry: R() * TAU });
        n++;
      }
      parStrate[sid] = n;
    });
    // mélanger : réduire le nombre d'instances dessinées (regler) retire alors des arbres au hasard, jamais un coin entier
    for (k = instances.length - 1; k > 0; k--) { var j = Math.floor(R() * (k + 1)), t = instances[k]; instances[k] = instances[j]; instances[j] = t; }
    // Le PIED des arbres (v1.1) : sur certains grands arbres, des racines-contreforts apparentes, des fougères en couronne et une liane enroulée sur le tronc.
    // Hasard à part (graine propre) et ajout APRÈS le mélange : les arbres déjà placés restent exactement où ils étaient.
    var pieds = piedDesArbres(instances, { graine: graine, hauteurSol: hauteurSol, sentier: sentier, demiSentier: demiSentier, eviter: eviter, cx: cx, cz: cz, L: L, Pr: Pr });
    parStrate.pied = pieds.length;
    return { version: '1.1', profil: profil, qualite: qualite, largeur: L, profondeur: Pr, centre: { x: cx, z: cz }, graine: graine, sentier: sentier, instances: instances, parStrate: parStrate, percees: percees, hauteurSol: hauteurSol };
  }

  /* Quels arbres ont un pied garni ? Les grands arbres à fût (couronne en parasol, colonne ou dôme), pas les palmes, fanjans ni arbustes.
   * Une racine de contrefort, une liane ou une couronne de fougères se décident par arbre, au hasard reproductible. */
  var SANS_PIED = { palme: 1, fougere: 1, eventail: 1, fleurie: 1, buisson: 1, touffe: 1, sol: 1, herbe: 1, jonc: 1, racines: 1, liane: 1 };
  function piedDesArbres(instances, o) {
    var P = alea((o.graine | 0) * 104729 + 31), sortie = [], arbres = [], k, j, eviter = o.eviter || [];
    function libre(x, z, minSentier) {
      if (distSentier(o.sentier, x, z) < minSentier) return false;
      if (x < o.cx - o.L / 2 || x > o.cx + o.L / 2 || z < o.cz - o.Pr / 2 || z > o.cz + o.Pr / 2) return false;
      for (var e = 0; e < eviter.length; e++) { var dx = eviter[e].x - x, dz = eviter[e].z - z, rr = (eviter[e].r || 2) + 0.8; if (dx * dx + dz * dz < rr * rr) return false; }
      return true;
    }
    for (k = 0; k < instances.length; k++) { var it = instances[k]; if ((it.strate === 'canopee' || it.strate === 'sous') && !SANS_PIED[metaEspece(it.id).forme] && it.h >= 5) arbres.push(it); }
    arbres.forEach(function (t) {
      var r1 = P(), r2 = P(), r3 = P(), r4 = P(), grand = t.h >= 9, sentierOK = libre(t.x, t.z, o.demiSentier * 0.5);
      if (!sentierOK) return;
      if (r1 < (grand ? 0.25 : 0.1)) {   // racines apparentes (les grands arbres surtout)
        var hr = t.h * (0.1 + P() * 0.05);
        sortie.push({ strate: 'pied', id: 'racines-pied', x: t.x, y: t.y - hr * 0.1, z: t.z, h: hr, s: t.s * (0.9 + P() * 0.25), ry: P() * TAU });
      }
      if (r2 < 0.17) {   // liane enroulée sur le fût, jusqu'à près de la moitié de l'arbre
        var hl = t.h * (0.4 + P() * 0.1);
        sortie.push({ strate: 'pied', id: 'liane-pied', x: t.x, y: t.y - 0.05, z: t.z, h: hl, s: t.s, ry: P() * TAU });
      }
      if (r3 < 0.3) {   // couronne de fougères autour du pied
        var nf = 2 + Math.floor(r4 * 2), a0 = P() * TAU;
        for (j = 0; j < nf; j++) {
          var an = a0 + j * (TAU / nf) + (P() - 0.5) * 0.8, d = 0.7 + P() * 1.5, fx = t.x + Math.cos(an) * d, fz = t.z + Math.sin(an) * d;
          if (!libre(fx, fz, o.demiSentier + 0.2)) continue;
          sortie.push({ strate: 'pied', id: 'fougeresol', x: fx, y: o.hauteurSol(fx, fz), z: fz, h: 0.5 + P() * 0.5, s: 0.85 + P() * 0.35, ry: P() * TAU });
        }
      }
    });
    for (k = 0; k < sortie.length; k++) instances.splice(Math.floor(P() * (instances.length + 1)), 0, sortie[k]);   // glissés au hasard : réduire la qualité les retire comme les autres
    return sortie;
  }

  /* lumière qui arrive au sol en un point : 0 (sous la canopée épaisse) à 1 (percée) ; sert au gameplay (plantes, ambiance, effets) */
  function lumiereAuSol(plan, x, z) { var o = ouvertureCiel(x, z, plan.graine); return Math.max(0.06, Math.min(1, 0.1 + o * 0.9)); }

  /* où poser les rayons : au milieu des percées, les plus ouvertes d'abord, jamais deux trop près l'un de l'autre */
  function positionsRayons(plan, n) {
    var l = plan.percees.slice().sort(function (a, b) { return b.o - a.o; }), out = [], i, j;
    for (i = 0; i < l.length && out.length < n; i++) { var ok = true; for (j = 0; j < out.length; j++) { var dx = out[j].x - l[i].x, dz = out[j].z - l[i].z; if (dx * dx + dz * dz < 36) { ok = false; break; } } if (ok) out.push(l[i]); }
    return out;
  }

  function ambiance(profil, meteo, heure) {
    var P = PROFILS[profil] || PROFILS.bebour, M = METEOS[meteo] || METEOS.brume, h = heure == null ? 11 : heure;
    var soleil = Math.max(0, Math.sin(Math.PI * (h - 6) / 12));                 // 0 la nuit, 1 à midi
    return { brumeCouleur: P.ciel, brumeDensite: M.brume * (0.7 + P.humidite * 0.5), lumiereCouleur: M.couleurLumiere, lumiereIntensite: M.lumiere * (0.25 + soleil * 0.75), rayons: M.rayons * soleil, poussieres: M.poussieres, sousBois: P.sousBois };
  }

  /* ============================================================ le dessin (nécessite THREE, passé en paramètre)
   * Les plantes sont dessinées avec un atlas de quatre textures fabriquées par le code (aucune image) :
   *   0 fronde bipinnée (fanjan, palmiste, fougères du sol) · 1 gerbe de phyllodes arqués (tamarin des Hauts) · 2 grappe de feuilles (arbres à feuilles larges) · 3 écorce.
   * Les feuilles sont des rubans courbes et des cartes à fond transparent (alphaTest), pas des blobs : on voit le ciel entre les frondes. */
  var LARGEUR = { parasol: 0.7, colonne: 0.32, fougere: 0.6, palme: 0.45, sol: 0.75, buisson: 0.6, touffe: 0.55, eventail: 0.5, rond: 0.5, herbe: 0.6, jonc: 0.5, fleurie: 0.6, racines: 1.0, liane: 0.3 };

  function dessinerAtlas(doc) {
    var N = 256, c = doc.createElement('canvas'); c.width = c.height = N * 2; var g = c.getContext('2d'), R = alea(4242);
    function tuile(i, f) { var x = (i % 2) * N, y = Math.floor(i / 2) * N; g.save(); g.beginPath(); g.rect(x, y, N, N); g.clip(); g.translate(x, y); g.fillStyle = 'rgba(235,240,230,0.012)'; g.fillRect(0, 0, N, N); f(); g.restore(); }
    function feuille(x, y, ang, L, W, clair) {   // une foliole : lentille effilée
      g.save(); g.translate(x, y); g.rotate(ang); var v = Math.round(clair); g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.45, -W, L, 0); g.quadraticCurveTo(L * 0.45, W, 0, 0); g.fill();
      g.strokeStyle = 'rgba(120,120,120,.55)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(0, 0); g.lineTo(L * 0.95, 0); g.stroke(); g.restore();
    }
    tuile(0, function () {   // fronde bipinnée : rachis droit, pennes obliques vers la pointe qui raccourcissent, pinnules espacées (on voit le jour entre elles)
      var i, k, n = 14, base = Math.PI / 2 + 1.08;
      g.strokeStyle = 'rgb(125,125,125)'; g.lineWidth = 3; g.beginPath(); g.moveTo(N / 2, N - 2); g.lineTo(N / 2, 5); g.stroke();
      for (i = 0; i < n; i++) {
        var t = (i + 0.5) / n, y = N - 10 - t * (N - 22), Lp = 118 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.2 + t * 0.8)), 0.85) + 6;
        [-1, 1].forEach(function (s) {
          g.save(); g.translate(N / 2, y); g.rotate(s < 0 ? -Math.PI / 2 - 1.08 : -Math.PI / 2 + 1.08); g.strokeStyle = 'rgb(140,140,140)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(Lp, 0); g.stroke();
          var np = Math.max(3, Math.round(Lp / 15));
          for (k = 1; k <= np; k++) { var u = k / (np + 0.4), lp = Lp * u, Lf = Math.max(7, Lp * 0.3 * Math.sin(Math.PI * (0.1 + 0.85 * (1 - u * 0.8)))); feuille(lp, 0, -1.0, Lf, Lf * 0.2, 205 + R() * 50); feuille(lp, 0, 1.0, Lf, Lf * 0.2, 205 + R() * 50); }
          feuille(Lp, 0, 0, Math.max(6, Lp * 0.18), 2.6, 225);
          g.restore();
        });
      }
    });
    tuile(1, function () {   // gerbe de phyllodes : longs, étroits, arqués en faucille, plats, nervures longitudinales
      for (var i = 0; i < 11; i++) {
        var a = -0.95 + i / 10 * 1.9 + (R() - 0.5) * 0.12, L = 170 + R() * 70, W = 11 + R() * 5, v = 200 + R() * 55, cx = N / 2, cy = N - 6;
        g.save(); g.translate(cx, cy); g.rotate(a); g.fillStyle = 'rgb(' + Math.round(v) + ',' + Math.round(v) + ',' + Math.round(v) + ')';
        g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-W * 0.5, -L * 0.35, -W * 1.3 - 16 * a, -L * 0.75, 6 * a + 4, -L); g.bezierCurveTo(W * 1.1 - 12 * a, -L * 0.7, W * 0.9, -L * 0.3, 0, 0); g.fill();
        g.strokeStyle = 'rgba(110,110,110,.6)'; g.lineWidth = 1; for (var q = -1; q <= 1; q++) { g.beginPath(); g.moveTo(0, -4); g.quadraticCurveTo(q * W * 0.5 - 6 * a, -L * 0.5, 4 * a + q * 1.5, -L * 0.96); g.stroke(); } g.restore();
      }
    });
    tuile(2, function () {   // grappe de feuilles ovales rayonnant d'un point
      var i; for (i = 0; i < 34; i++) { var a = R() * TAU, d = 20 + R() * 98, x = N / 2 + Math.cos(a) * d * 0.9, y = N / 2 + Math.sin(a) * d * 0.9; feuille(x, y, a + (R() - 0.5) * 0.7, 40 + R() * 22, 12 + R() * 6, 185 + R() * 70); }
      for (i = 0; i < 10; i++) feuille(N / 2, N / 2, R() * TAU, 38 + R() * 18, 11 + R() * 4, 215 + R() * 40);
    });
    tuile(3, function () {   // écorce : fibres verticales sombres et claires, opaque
      g.fillStyle = 'rgb(172,172,172)'; g.fillRect(0, 0, N, N);
      for (var i = 0; i < 520; i++) { var x = R() * N, y = R() * N, l = 10 + R() * 60, v = 70 + R() * 150; g.strokeStyle = 'rgba(' + Math.round(v) + ',' + Math.round(v) + ',' + Math.round(v) + ',' + (0.35 + R() * 0.4) + ')'; g.lineWidth = 1 + R() * 2.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 4, y + l); g.stroke(); }
    });
    return c;
  }
  var _atlas = null;
  function materiau(T) {
    if (_atlas && _atlas.T === T) return _atlas.mat;
    var tex = new T.CanvasTexture(dessinerAtlas(document)); tex.colorSpace = T.SRGBColorSpace || tex.colorSpace; tex.anisotropy = 4; tex.generateMipmaps = true;
    var mat = new T.MeshLambertMaterial({ vertexColors: true, map: tex, alphaTest: 0.42, side: T.DoubleSide });
    _atlas = { T: T, mat: mat, tex: tex }; return mat;
  }

  /* --- petit constructeur de géométrie indexée, sans dépendre de THREE (testé par le navigateur) --- */
  function Malle() { return { p: [], n: [], u: [], c: [], i: [] }; }
  function V(x, y, z) { return [x, y, z]; }
  function sous(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function croix(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function unite(a) { var l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function uvTuile(tuile, u, v) { var tx = tuile % 2, ty = Math.floor(tuile / 2), e = 0.006; return [tx * 0.5 + e + u * (0.5 - 2 * e), (1 - 0.5 * (ty + 1)) + e + v * (0.5 - 2 * e)]; }
  function sommet(M, p, n, uv, col) { M.p.push(p[0], p[1], p[2]); M.n.push(n[0], n[1], n[2]); M.u.push(uv[0], uv[1]); M.c.push(col[0], col[1], col[2]); return M.p.length / 3 - 1; }
  function teinte(hex) { var h = parseInt(String(hex).replace('#', ''), 16) || 0x3f7a48; return [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]; }
  function mixer(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  /* ruban courbe : chemin(t) -> point ; largeur(t) ; latéral : direction horizontale perpendiculaire au chemin ; texture sur une tuile, base en bas */
  function ruban(M, chemin, larg, nSeg, tuile, col0, col1, lateral, rouleau) {
    var s, base = M.p.length / 3, up = [0, 1, 0];
    for (s = 0; s <= nSeg; s++) {
      var t = s / nSeg, p = chemin(t), q = chemin(Math.min(1, t + 0.02)), r = chemin(Math.max(0, t - 0.02)), tg = unite(sous(q, r)), w = larg(t);
      var lat = lateral; if (rouleau) lat = unite([lateral[0] + up[0] * rouleau, lateral[1] + up[1] * rouleau, lateral[2] + up[2] * rouleau]);
      var nr = unite(croix(lat, tg)); if (nr[1] < 0) nr = [-nr[0], -nr[1], -nr[2]]; nr = unite([nr[0], nr[1] + 0.55, nr[2]]);
      var col = mixer(col0, col1, t);
      sommet(M, [p[0] - lat[0] * w, Math.max(0.003, p[1] - lat[1] * w), p[2] - lat[2] * w], nr, uvTuile(tuile, 0, t), col);
      sommet(M, [p[0] + lat[0] * w, Math.max(0.003, p[1] + lat[1] * w), p[2] + lat[2] * w], nr, uvTuile(tuile, 1, t), col);
      if (s > 0) { var a = base + (s - 1) * 2; M.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
  }
  /* tube effilé (tronc, branche) autour d'un chemin de points */
  function tube(M, pts, r0, r1, cotes, col0, col1, boucles) {
    var base = M.p.length / 3, k, j;
    for (k = 0; k < pts.length; k++) {
      var t = k / (pts.length - 1), p = pts[k], q = pts[Math.min(pts.length - 1, k + 1)], r = pts[Math.max(0, k - 1)], tg = unite(sous(q, r));
      var a = Math.abs(tg[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], u1 = unite(croix(tg, a)), u2 = unite(croix(tg, u1)), rad = r0 + (r1 - r0) * t, col = mixer(col0, col1, t);
      for (j = 0; j <= cotes; j++) {
        var an = j / cotes * TAU, nx = Math.cos(an), nz = Math.sin(an), n = [u1[0] * nx + u2[0] * nz, u1[1] * nx + u2[1] * nz, u1[2] * nx + u2[2] * nz];
        sommet(M, [p[0] + n[0] * rad, p[1] + n[1] * rad, p[2] + n[2] * rad], n, uvTuile(3, j / cotes, Math.min(1, t * (boucles || 1))), col);
      }
      if (k > 0) for (j = 0; j < cotes; j++) { var a0 = base + (k - 1) * (cotes + 1) + j, b0 = a0 + cotes + 1; M.i.push(a0, a0 + 1, b0, a0 + 1, b0 + 1, b0); }
    }
  }
  /* carte : un carré à fond transparent, orienté (lacet, assiette), normal tourné vers l'extérieur de la couronne */
  var _lam = 0.5;   // rapport largeur/hauteur de la forme en cours : 1 unité horizontale vaut _lam unités de hauteur (les cartes restent carrées en mètres)
  function carte(M, c, taille, lacet, assiette, tuile, col, centreCouronne, ratio) {
    var cy = Math.cos(lacet), sy = Math.sin(lacet), ca = Math.cos(assiette), sa = Math.sin(assiette);
    var ex = [cy, 0, sy], ey = [-sy * sa, ca, cy * sa], w2 = taille * 0.5 * (ratio || 1), base = M.p.length / 3, k, centre = tuile === 2;
    var no = unite([c[0] - centreCouronne[0], (c[1] - centreCouronne[1]) / _lam + 0.35, c[2] - centreCouronne[2]]);
    var cs = [[-1, 0], [1, 0], [-1, 1], [1, 1]];
    for (k = 0; k < 4; k++) {
      var x = cs[k][0] * w2, yy = centre ? (cs[k][1] - 0.5) * taille : cs[k][1] * taille;
      sommet(M, [c[0] + ex[0] * x + ey[0] * yy, c[1] + ey[1] * yy * _lam, c[2] + ex[2] * x + ey[2] * yy], no, uvTuile(tuile, (cs[k][0] + 1) / 2, cs[k][1]), col);
    }
    M.i.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }
  function courbe(pts) { return function (t) { var f = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), u = f - i; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u, pts[i][2] + (pts[i + 1][2] - pts[i][2]) * u]; }; }
  function troncPts(n, h, pencher, graine, lam) { var R = alea(graine), pts = [], k, dx = (R() - 0.5) * 2 * pencher, dz = (R() - 0.5) * 2 * pencher; for (k = 0; k < n; k++) { var t = k / (n - 1); pts.push([dx * t * t + Math.sin(t * 3 + graine) * 0.012, h * t, dz * t * t + Math.cos(t * 2.4 + graine) * 0.012]); } return pts; }
  /* fronde arquée : part du point, monte puis retombe ; Lm = longueur en fraction de la hauteur ; lam = rapport largeur/hauteur de la forme (mètres → unités) */
  function froncheChemin(o, a, e0, chute, Lm, lam) {
    return function (t) {
      var n = 14, k, r = 0, y = 0, th = e0; for (k = 0; k < Math.round(t * n); k++) { r += Math.cos(th) * Lm / lam / n; y += Math.sin(th) * Lm / n; th -= chute / n; }
      var rest = t * n - Math.floor(t * n); if (rest > 0) { r += Math.cos(th) * Lm / lam / n * rest; y += Math.sin(th) * Lm / n * rest; }
      return [o[0] + Math.cos(a) * r, Math.max(0.01, o[1] + y), o[2] + Math.sin(a) * r];   // une fronde ne passe jamais sous le sol
    };
  }
  function fronde(M, o, a, e0, chute, Lm, lam, largM, tuile, c0, c1, rouleau, nSeg) {
    var lat = [-Math.sin(a), 0, Math.cos(a)], wU = largM / lam;
    ruban(M, froncheChemin(o, a, e0, chute, Lm, lam), function (t) { return wU * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, 0.25 + t * 0.9))) * 0.5; }, nSeg || 7, tuile, c0, c1, lat, rouleau || 0);
  }

  var _geoMemo = {};
  /* données brutes d'une forme (positions, normales, uv, couleurs, index) : testées sans dessiner */
  function donneesForme(forme, mousse, couleur, fleur) {
    var cle = forme + '|' + mousse + '|' + couleur + '|' + (fleur || ''); if (_geoMemo[cle]) return _geoMemo[cle];
    var M = Malle(), lam = _lam = LARGEUR[forme] || 0.5, feuil = teinte(couleur), clair = mixer(feuil, [1, 1, 0.8], 0.22), sombre = mixer(feuil, [0, 0.1, 0], 0.2);
    var bois0 = mixer(teinte('#4d3d30'), teinte('#46663a'), (mousse || 0) * 0.6), bois1 = mixer(bois0, teinte('#33281f'), 0.3), R = alea(forme.length * 977 + 5), k, i;
    var cc = [0, 0.7, 0];
    switch (forme) {
      case 'fougere': {   // fanjan mâle : tronc mince et sombre, bases de frondes persistantes sous la couronne, frondes arquées divisées deux fois
        var tr = troncPts(7, 0.8, 0.05, 3, lam); tube(M, tr, 0.013, 0.011, 5, bois0, bois1, 3);
        var top = tr[tr.length - 1]; tube(M, [[top[0], 0.68, top[2]], [top[0], 0.74, top[2]], [top[0], 0.82, top[2]]], 0.016, 0.026, 6, bois1, bois1, 1);
        for (k = 0; k < 16; k++) { var t = k / 15; fronde(M, top, k * 2.399, 1.2 - t * 0.95, 1.15 + t * 0.7, 0.66 - t * 0.08, lam, 0.6 * (0.9 + R() * 0.2), 0, mixer(sombre, feuil, 0.7), mixer(feuil, clair, 0.6), 0.25, 5); }
        break;
      }
      case 'parasol': {   // tamarin des Hauts : fût, quelques branches maîtresses étalées, gerbes de phyllodes arqués qui pendent
        var tr2 = troncPts(8, 0.56, 0.1, 5, lam); tube(M, tr2, 0.038, 0.022, 6, bois0, bois1, 3); var t2 = tr2[tr2.length - 1];
        for (k = 0; k < 6; k++) {
          var a = k * 1.05 + R() * 0.4, reach = 0.55 + R() * 0.4, yy = 0.62 + R() * 0.16, pts = [t2, [t2[0] + Math.cos(a) * reach * 0.4, t2[1] + 0.12 + R() * 0.05, t2[2] + Math.sin(a) * reach * 0.4], [t2[0] + Math.cos(a) * reach, yy + 0.08, t2[2] + Math.sin(a) * reach]];
          tube(M, [pts[0], pts[1], pts[2]], 0.018, 0.007, 5, bois1, bois1, 1);
          for (i = 0; i < 4; i++) { var u = 0.45 + i * 0.18, cx = t2[0] + (pts[2][0] - t2[0]) * u + (R() - 0.5) * 0.12, cz = t2[2] + (pts[2][2] - t2[2]) * u + (R() - 0.5) * 0.12, cy = t2[1] + (pts[2][1] - t2[1]) * u;
            carte(M, [cx, cy + 0.01, cz], 0.38, a + (R() - 0.5) * 1.4, -0.1 - R() * 0.6, 1, mixer(feuil, clair, R() * 0.5), [0, 0.6, 0], 1.35); carte(M, [cx, cy + 0.02, cz], 0.32, a + 1.4, -0.2 - R() * 0.5, 1, mixer(sombre, feuil, 0.8), [0, 0.6, 0], 1.35); }
        }
        break;
      }
      case 'colonne': {   // grand natte, labourdonnaisia : fût droit et haut, couronne étroite et dense
        var tr3 = troncPts(8, 0.68, 0.03, 7, lam); tube(M, tr3, 0.04, 0.024, 6, bois0, bois1, 4); var t3 = tr3[tr3.length - 1]; cc = [t3[0], 0.84, t3[2]];
        for (k = 0; k < 30; k++) { var an = R() * TAU, rr = Math.sqrt(R()) * 0.85, yv = 0.7 + R() * 0.3 * (1 - rr * 0.6); carte(M, [t3[0] + Math.cos(an) * rr, yv, t3[2] + Math.sin(an) * rr], 0.42 + R() * 0.14, an, 0.2 + R() * 0.6, 2, mixer(sombre, clair, R()), cc, 1); }
        break;
      }
      case 'palme': {   // palmiste : stipe élancé, panache de longues frondes pennées arquées
        var tr4 = troncPts(8, 0.84, 0.03, 11, lam); tube(M, tr4, 0.011, 0.008, 6, mixer(bois0, [0.55, 0.5, 0.42], 0.4), bois1, 5); var t4 = tr4[tr4.length - 1];
        for (k = 0; k < 11; k++) { var tt = k / 10; fronde(M, t4, k * 2.399, 1.05 - tt * 0.85, 1.0 + tt * 0.9, 0.36, lam, 0.36, 0, mixer(sombre, feuil, 0.6), mixer(feuil, clair, 0.5), 0.15); }
        break;
      }
      case 'herbe': case 'jonc': {   // touffe de lames fines et arquées (Poa, Festuca ; jonc de prairie à Machaerina), sans tige ni bois
        var jc = forme === 'jonc', nl = jc ? 9 : 11;
        for (k = 0; k < nl; k++) { var tl = k / (nl - 1); fronde(M, [0, 0.01, 0], k * 2.399 + R() * 0.3, (jc ? 1.32 : 1.2) - tl * 0.25, (jc ? 0.8 : 1.4) + R() * 0.5, (jc ? 0.95 : 0.8) - tl * 0.3 + R() * 0.1, lam, jc ? 0.075 : 0.06, 1, mixer(sombre, feuil, 0.6), mixer(feuil, clair, 0.7), 0.1, 2); }
        break;
      }
      case 'fleurie': {   // arbuste à fleurs : quelques tiges, feuilles en cartes, fleurs à cinq pétales ovales ouvertes au bout des rameaux
        var fl = teinte(fleur || '#f4dfe0'), cf = [0, 0.5, 0];
        for (k = 0; k < 5; k++) { var af = k * 1.26 + R() * 0.3; tube(M, [[0, 0, 0], [Math.cos(af) * 0.1, 0.35, Math.sin(af) * 0.1], [Math.cos(af) * 0.3, 0.72, Math.sin(af) * 0.3]], 0.016, 0.008, 4, bois0, bois1, 1); }
        for (k = 0; k < 18; k++) { var al = R() * TAU, rl = Math.sqrt(R()) * 0.75; carte(M, [Math.cos(al) * rl, 0.3 + R() * 0.55, Math.sin(al) * rl], 0.4 + R() * 0.12, al, 0.3 + R() * 0.7, 2, mixer(sombre, clair, R()), cf, 1); }
        for (k = 0; k < 6; k++) {
          var ag = R() * TAU, rg = 0.25 + Math.sqrt(R()) * 0.55, fc = [Math.cos(ag) * rg, 0.62 + R() * 0.32, Math.sin(ag) * rg], tp = 0.2 + R() * 0.05;
          for (i = 0; i < 5; i++) { var ap = i / 5 * TAU + k; carte(M, [fc[0] + Math.cos(ap) * tp * 0.5, fc[1] + 0.012, fc[2] + Math.sin(ap) * tp * 0.5], tp, ap - Math.PI / 2, 0.55, 2, mixer(fl, [1, 1, 1], 0.12 * (i % 2)), [fc[0], fc[1] - 0.3, fc[2]], 0.9); }
          carte(M, [fc[0], fc[1] + 0.03, fc[2]], tp * 0.5, 0, 1.2, 2, [0.98, 0.8, 0.25], [fc[0], fc[1] - 0.3, fc[2]], 1);
        }
        break;
      }
      case 'racines': {   // racines-contreforts : un renflement au pied du fût et des racines qui partent en arc et s'enfoncent dans le sol
        tube(M, [[0, -0.02, 0], [0, 0.5, 0], [0, 0.95, 0]], 0.2, 0.14, 5, bois0, bois1, 2);
        var nr = 6 + Math.floor(R() * 2);
        for (k = 0; k < nr; k++) {
          var ar = k * (TAU / nr) + (R() - 0.5) * 0.5, lg = 0.95 + R() * 0.45, hy = 0.7 + R() * 0.2, ca = Math.cos(ar), sa = Math.sin(ar);
          tube(M, [[ca * 0.1, hy, sa * 0.1], [ca * lg * 0.3, hy * 0.45, sa * lg * 0.3], [ca * lg * 0.68, 0.1, sa * lg * 0.68], [ca * lg, 0.0, sa * lg]], 0.095, 0.02, 4, bois0, bois1, 2);
        }
        break;
      }
      case 'liane': {   // liane : deux brins qui s'enroulent sur le tronc, des grappes de feuilles le long du brin (le rayon du tronc, en unités de la forme, est d'environ 0,15)
        var brins = 2, feuilLiane = mixer(feuil, [0.2, 0.55, 0.15], 0.25);
        for (var b = 0; b < brins; b++) {
          var ph = b * Math.PI + R() * 0.4, tours = 1.3 + R() * 0.5, pts = [], np = 13;
          for (k = 0; k < np; k++) { var u = k / (np - 1), an2 = ph + u * tours * TAU, rad = 0.18 - u * 0.03 + (R() - 0.5) * 0.008; pts.push([Math.cos(an2) * rad, 0.02 + u * 0.94, Math.sin(an2) * rad]); }
          tube(M, pts, 0.026 - b * 0.007, 0.014, 3, mixer(bois1, teinte('#3b5a2c'), 0.5), mixer(bois1, teinte('#3b5a2c'), 0.7), 5);
          for (k = 1; k < np; k++) {
            if (R() < 0.08) continue;
            var pp = pts[k], an3 = Math.atan2(pp[2], pp[0]);
            carte(M, [pp[0] * 1.2, pp[1], pp[2] * 1.2], 0.11 + R() * 0.05, an3 + (R() - 0.5) * 0.8, 0.1 + R() * 0.6, 2, mixer(sombre, clair, R()), [0, pp[1] - 0.04, 0], 1);
          }
        }
        // quelques brins qui pendent en bas, comme les lianes de sous-bois
        for (k = 0; k < 1; k++) { var ah = R() * TAU; tube(M, [[Math.cos(ah) * 0.2, 0.55, Math.sin(ah) * 0.2], [Math.cos(ah) * 0.32, 0.4, Math.sin(ah) * 0.32], [Math.cos(ah) * 0.36, 0.22, Math.sin(ah) * 0.36]], 0.007, 0.004, 3, mixer(bois1, teinte('#3b5a2c'), 0.6), mixer(bois1, teinte('#3b5a2c'), 0.7), 2); }
        break;
      }
      case 'sol': {   // fougère du sol : rosette de frondes arquées
        for (k = 0; k < 6; k++) { var ts = k / 5; fronde(M, [0, 0.02, 0], k * 2.399 + R() * 0.3, 1.0 - ts * 0.55, 1.1 + ts * 0.5, 0.95 - ts * 0.18, lam, 0.7, 0, mixer(sombre, feuil, 0.7), mixer(feuil, clair, 0.5), 0.3, 3); }
        break;
      }
      case 'eventail': {   // latanier : tronc et frondes en éventail
        var tr5 = troncPts(6, 0.78, 0.04, 13, lam); tube(M, tr5, 0.014, 0.012, 6, bois0, bois1, 4); var t5 = tr5[tr5.length - 1];
        for (k = 0; k < 14; k++) { var a5 = k / 14 * TAU; fronde(M, t5, a5, 0.55 + R() * 0.25, 0.6, 0.3, lam, 0.2, 1, mixer(sombre, feuil, 0.6), mixer(feuil, clair, 0.6), 0); }
        break;
      }
      case 'buisson': case 'touffe': {
        for (k = 0; k < 4; k++) { var as = k * 1.6; tube(M, [[0, 0, 0], [Math.cos(as) * 0.12, 0.3, Math.sin(as) * 0.12], [Math.cos(as) * 0.24, 0.6, Math.sin(as) * 0.24]], 0.012, 0.006, 4, bois0, bois1, 1); }
        cc = [0, 0.55, 0]; for (k = 0; k < 16; k++) { var a6 = R() * TAU, r6 = Math.sqrt(R()) * 0.85; carte(M, [Math.cos(a6) * r6, 0.4 + R() * 0.55, Math.sin(a6) * r6], 0.5, a6, 0.2 + R() * 0.7, 2, mixer(sombre, clair, R()), cc, 1); }
        break;
      }
      default: {   // arbre à feuilles larges : fût qui se divise, couronne en dôme de grappes de feuilles
        var tr6 = troncPts(7, 0.46, 0.06, 17, lam); tube(M, tr6, 0.034, 0.022, 6, bois0, bois1, 3); var t6 = tr6[tr6.length - 1]; cc = [t6[0], 0.62, t6[2]];
        for (k = 0; k < 4; k++) { var a7 = k * 1.7 + R() * 0.5, r7 = 0.4 + R() * 0.35; tube(M, [t6, [t6[0] + Math.cos(a7) * r7 * 0.5, t6[1] + 0.1, t6[2] + Math.sin(a7) * r7 * 0.5], [t6[0] + Math.cos(a7) * r7, t6[1] + 0.18, t6[2] + Math.sin(a7) * r7]], 0.016, 0.007, 5, bois1, bois1, 1); }
        for (k = 0; k < 36; k++) { var a8 = R() * TAU, rr8 = Math.sqrt(R()) * 0.95, y8 = 0.55 + 0.36 * Math.sqrt(Math.max(0, 1 - rr8 * rr8)) + (R() - 0.5) * 0.08; carte(M, [t6[0] + Math.cos(a8) * rr8, y8, t6[2] + Math.sin(a8) * rr8], 0.62 + R() * 0.2, a8, 0.15 + R() * 0.55, 2, mixer(sombre, clair, R()), cc, 1); }
      }
    }
    return (_geoMemo[cle] = M);
  }
  function fabriquerGeometrie(T, forme, mousse, couleur, fleur) {
    var M = donneesForme(forme, mousse, couleur, fleur), G = new T.BufferGeometry();
    G.setAttribute('position', new T.Float32BufferAttribute(M.p, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(M.n, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(M.u, 2)); G.setAttribute('color', new T.Float32BufferAttribute(M.c, 3));
    G.setIndex(M.i.length > 65000 ? new T.Uint32BufferAttribute(M.i, 1) : new T.Uint16BufferAttribute(M.i, 1)); return G;
  }

  function textureRayon(T) {
    var c = document.createElement('canvas'); c.width = 64; c.height = 256; var g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.18, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
    g.globalCompositeOperation = 'destination-in'; var h = g.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(0.5, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = h; g.fillRect(0, 0, 64, 256);
    var t = new T.CanvasTexture(c); return t;
  }

  /* appliquer : crée les objets 3D du plan. À appeler une fois ; maj() à chaque image depuis la boucle existante du jeu. */
  function appliquer(T, scene, plan, o) {
    o = o || {};
    var metre = o.metre || 1, P = PROFILS[plan.profil], Q = QUALITES[o.qualite || plan.qualite] || QUALITES.moyen, qualite = o.qualite || plan.qualite;
    var amb = ambiance(plan.profil, o.meteo || 'brume', o.heure), groupe = new T.Group(); groupe.name = 'kwfx-foret-dense';
    var libres = [], meshes = [], parForme = {}, tempsVent = { v: 0 };
    plan.instances.forEach(function (it) { var m = metaEspece(it.id), f = m.forme + '|' + m.couleur + '|' + (m.fleur || ''); (parForme[f] = parForme[f] || []).push(it); });
    var m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), p3 = new T.Vector3(), s3 = new T.Vector3(), coul = new T.Color();
    Object.keys(parForme).forEach(function (forme) {
      var liste = parForme[forme], cle = forme.split('|'), kc = forme + '|' + P.mousse, geo = (o.cache && o.cache.get(kc)) || fabriquerGeometrie(T, cle[0], P.mousse, cle[1], cle[2]), mat = materiau(T).clone();
      if (o.cache) o.cache.set(kc, geo);
      if (Q.vent && o.vent !== false && cle[0] !== 'racines') {   // vent dans le shader (les racines ne bougent pas) : le haut de la plante bouge, le pied reste planté
        mat.onBeforeCompile = function (sh) {
          sh.uniforms.kwT = tempsVent; sh.vertexShader = 'uniform float kwT;\n' + sh.vertexShader.replace('#include <begin_vertex>',
            '#include <begin_vertex>\n float kwH = smoothstep(0.35, 1.0, position.y);\n float kwP = instanceMatrix[3].x * 0.21 + instanceMatrix[3].z * 0.17;\n transformed.x += sin(kwT * 1.4 + kwP) * 0.035 * kwH;\n transformed.z += cos(kwT * 1.1 + kwP * 1.3) * 0.028 * kwH;');
        };
      }
      var im = new T.InstancedMesh(geo, mat, liste.length); im.frustumCulled = false; im.userData.plein = liste.length; im.userData.forme = cle[0];
      liste.forEach(function (it, i) {
        var w = (LARGEUR[cle[0]] || 0.6) * it.h * it.s; q.setFromAxisAngle(up, it.ry); p3.set(it.x, it.y, it.z); s3.set(w, it.h, w); m4.compose(p3, q, s3); im.setMatrixAt(i, m4);
        var v = 0.8 + ((i * 2654435761) % 1000) / 1000 * 0.4, h = (((i * 40503) % 997) / 997 - 0.5); coul.setRGB(v * (1 + h * 0.22), v, v * (1 - h * 0.28)); im.setColorAt(i, coul);   // clarté et petit glissement jaune/bleu d'un arbre à l'autre
      });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; groupe.add(im); meshes.push(im); libres.push(mat); if (!o.cache) libres.push(geo);
    });
    // rayons de lumière : quelques plans verticaux instanciés, additifs, qui s'estompent près de la caméra (technique publiée, voir les sources)
    var rayons = null, pos = positionsRayons(plan, QUALITES.eleve.rayons), nbRay = 0;
    if (typeof document !== 'undefined' && pos.length) {
      var tex = textureRayon(T), mr = new T.MeshBasicMaterial({ map: tex, color: new T.Color(amb.lumiereCouleur), transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, opacity: 0.55 * amb.rayons });
      rayons = new T.InstancedMesh(new T.PlaneGeometry(1, 1), mr, pos.length); rayons.frustumCulled = false; rayons.userData.pos = pos; groupe.add(rayons); libres.push(rayons.geometry, mr, tex);
    }
    // poussières et gouttelettes en suspension, enroulées autour de la caméra (aucune allocation par image)
    var poussieres = null, nbPou = QUALITES.eleve.poussieres;
    var pg = new T.BufferGeometry(), pp = new Float32Array(nbPou * 3), RR = alea(plan.graine + 5), k;
    for (k = 0; k < nbPou; k++) { pp[k * 3] = (RR() - 0.5) * 24; pp[k * 3 + 1] = RR() * 7; pp[k * 3 + 2] = (RR() - 0.5) * 24; }
    pg.setAttribute('position', new T.BufferAttribute(pp, 3));
    var pm = new T.PointsMaterial({ color: new T.Color(amb.lumiereCouleur), size: 0.028 * metre, transparent: true, opacity: 0.45 * amb.poussieres, depthWrite: false, blending: T.AdditiveBlending });
    poussieres = new T.Points(pg, pm); poussieres.frustumCulled = false; groupe.add(poussieres); libres.push(pg, pm);
    scene.add(groupe);
    var avant = { fond: scene.background, brume: scene.fog };
    if (o.brume !== false) { scene.fog = new T.FogExp2(new T.Color(amb.brumeCouleur), amb.brumeDensite / metre * Q.brume); if (o.fond !== false) scene.background = new T.Color(amb.brumeCouleur); }

    function regler(nom) {
      var QQ = QUALITES[nom] || Q; qualite = QUALITES[nom] ? nom : qualite;
      var QP = QUALITES[plan.qualite] || QUALITES.moyen;   // le plan a été calculé à cette qualité : on ne peut qu'en retirer, jamais en ajouter
      meshes.forEach(function (m) { var sol = m.userData.forme === 'sol', part = sol ? QQ.sol / QP.sol : QQ.mult / QP.mult; m.count = Math.max(1, Math.min(m.userData.plein, Math.floor(m.userData.plein * part))); });
      nbRay = rayons ? Math.min(rayons.userData.pos.length, QQ.rayons) : 0; if (rayons) rayons.count = nbRay;
      poussieres.geometry.setDrawRange(0, QQ.poussieres);
      return qualite;
    }
    var cam3 = new T.Vector3();
    function maj(dt, camera) {
      tempsVent.v += dt || 0.016;
      if (!camera) return;
      cam3.copy(camera.position);
      if (rayons) {
        var i, ps = rayons.userData.pos, H = 26 * metre;
        for (i = 0; i < nbRay; i++) {
          var r = ps[i], dx = cam3.x - r.x, dz = cam3.z - r.z, d = Math.sqrt(dx * dx + dz * dz), ang = Math.atan2(dx, dz), w = (3 + r.o * 4) * metre;
          p3.set(r.x, (plan.hauteurSol ? plan.hauteurSol(r.x, r.z) : 0) + H * 0.5, r.z); q.setFromAxisAngle(up, ang); s3.set(w, H, 1); m4.compose(p3, q, s3); rayons.setMatrixAt(i, m4);
          var f = Math.max(0, Math.min(1, (d - 3 * metre) / (9 * metre))) * (0.75 + 0.25 * Math.sin(tempsVent.v * 0.6 + i * 1.7)); coul.setRGB(f, f, f); rayons.setColorAt(i, coul);   // s'estompent à l'approche : on ne voit jamais le bord du plan
        }
        rayons.instanceMatrix.needsUpdate = true; if (rayons.instanceColor) rayons.instanceColor.needsUpdate = true;
      }
      var a = poussieres.geometry.attributes.position, arr = a.array, n = QUALITES[qualite].poussieres, j;
      for (j = 0; j < n; j++) {   // dérive lente ; chaque grain qui sort de la boîte de 24 m revient de l'autre côté
        arr[j * 3 + 1] -= (0.05 + (j % 7) * 0.012) * (dt || 0.016); arr[j * 3] += Math.sin(tempsVent.v * 0.4 + j) * 0.002;
        if (arr[j * 3 + 1] < 0) arr[j * 3 + 1] += 7;
      }
      a.needsUpdate = true; poussieres.position.set(Math.round(cam3.x / 24) * 24, cam3.y - 3, Math.round(cam3.z / 24) * 24);
    }
    regler(qualite);
    return {
      groupe: groupe, ambiance: amb, maj: maj, regler: regler,
      stats: function () { var n = 0; meshes.forEach(function (m) { n += m.count; }); return { instances: n, appels: meshes.length + (rayons ? 1 : 0) + 1, qualite: qualite }; },
      liberer: function () { scene.remove(groupe); libres.forEach(function (x) { x.dispose && x.dispose(); }); meshes.forEach(function (m) { m.dispose && m.dispose(); }); scene.fog = avant.brume; scene.background = avant.fond; }
    };
  }

  /* ============================================================ le savoir (aussi lu par iakwfx : KwFX.iakwfx.savoirs) */
  var SAVOIR = {
    sujet: 'foret-dense', version: '1.1', date: '2026-12-07', moduleNom: 'kwelafe-fx-foret-dense.js',
    resume: 'Une forêt tropicale dense n\'est pas un tas d\'arbres : c\'est des étages (canopée, sous-canopée, fanjans, sol), des percées où la lumière tombe, de la brume et de l\'humidité. On compose les étages, on creuse des trous de lumière, on garde un sentier, et on règle le tout pour le téléphone.',
    sources: [
      { titre: 'Parc national de La Réunion, « Le quatrième cirque du Piton des Neiges » (forêt éponge de Bébour)', url: 'https://reunion-parcnational.fr/sites/reunion-parcnational.fr/files/2025-03/Vol4-4e-cirque-depuis-col-Bebour%20light.pdf', apport: 'forêt éponge dominée par les fanjans, zone à tamarins des Hauts, humidité du lieu par condensation : il « pleut » sur Bébour' },
      { titre: 'Département de La Réunion, espaces naturels sensibles : la forêt des Hauts', url: 'https://www.departement974.fr/nature/wp-content/uploads/2016/06/parution-presse_ENS_foret_hauts.pdf', apport: 'forêt des Hauts de 800 à 1900 m (est) et 1100 à 2000 m (ouest) ; bois de couleurs des Hauts, tamarin des Hauts, fourrés de vacoas ; l\'une des forêts primaires les mieux conservées' },
      { titre: 'Réunion la Première, « Bélouve, une forêt primaire »', url: 'https://en.reunion.fr/our-experiences/belouve-a-primary-forest', apport: 'plateau à 1300 m dans l\'est, royaume du tamarin des Hauts' },
      { titre: 'Collège Élie Wiesel, sortie sur le sentier botanique de Bébour (journal du collège, déc. 2023)', url: 'https://etab.ac-reunion.fr/clg-elie-wiesel/wp-content/uploads/sites/20/2023/12/journal-56-8-dec-2023-partie-2-A.pdf', apport: 'nombreux fanjans (fougères arborescentes) dans la forêt de bois de couleurs des Hauts ; balises tracées sur les arbres ; fanjan mâle et femelle se distinguent par l\'épaisseur du tronc' },
      { titre: 'Presses universitaires de La Réunion, « Plantes natives de La Réunion » (extrait)', url: 'https://pui.univ-reunion.fr/fileadmin/Fichiers/PUI/Ouvrages/Plantes_natives/Plantes-natives-Extrait.pdf', apport: 'avant l\'arrivée de l\'Homme l\'île était essentiellement forestière ; les formations herbacées indigènes sont rares et limitées à de petites surfaces, surtout en haute altitude' },
      { titre: 'INPN, Festuca borbonica (habitats)', url: 'https://inpn.mnhn.fr/espece/cd_nom/706289/tab/habitats', apport: 'pelouses fraîches à Poa borbonica et Festuca borbonica (herbes indigènes)' },
      { titre: 'INPN, Machaerina iridifolia (habitats)', url: 'https://inpn.mnhn.fr/espece/cd_nom/966648/tab/habitats', apport: 'prairie indigène hygrophile de moyenne altitude à Machaerina iridifolia (jonc), fougeraies à Dicranopteris' },
      { titre: 'Hibiscus boryanus (foulsapate marron), fiche et photographies', url: 'https://hibiscus-malvaceae.blogspot.com/2008/12/hibiscus-boryanus.html', apport: 'petit arbre jusqu\'à 8 m, endémique de La Réunion et Maurice, fleurs d\'orange à rouge ; forêt humide, basse et moyenne altitude (fiche du lycée de Rontaunay)' },
      { titre: 'Dombeya pilosa (mahot bleu), fiche de description', url: 'https://dombeya.myspecies.info/en/taxonomy/term/252/descriptions', apport: 'pétales du blanc pur au rose pâle ; feuillage vert foncé et duveteux ; les autres mahots vont du vert-roussâtre au vert rougeâtre' },
      { titre: 'Janssen, Thomas et Rakotondrainibe, Cyathea borbonica var. borbonica (Plazi, 2006)', url: 'https://publication.plazi.org/GgServer/html/03E387C88857FFE0FF38FA9502CC6CE7', apport: 'fanjan mâle : tronc de 1 à 6 (8) m, 4 à 7 cm de diamètre, rarement ramifié, brun sombre, bases de frondes persistantes sur les 30 cm du haut ; base non élargie par des racines adventives' },
      { titre: 'Wikipedia, Alsophila borbonica', url: 'https://en.wikipedia.org/wiki/Alsophila_borbonica', apport: 'frondes divisées deux fois (bipinnées), petit pétiole, couronne en gerbe' },
      { titre: 'Wikipedia, Acacia heterophylla (tamarin des Hauts)', url: 'https://en.wikipedia.org/wiki/Acacia_heterophylla', apport: 'phyllodes épais, aplatis, allongés et arqués, nervures longitudinales ; fleurs en boules jaune pâle ; à l\'état jeune, petites feuilles pennées' },
      { titre: 'Techno-Science, « Tamarin des Hauts »', url: 'https://www.techno-science.net/fr/definitions/tamarin-des-hauts', apport: 'endémique, de 1 200 à 2 200 m ; a besoin de beaucoup de lumière : s\'épanouit dans les trouées et les endroits dégagés, souvent le plus grand arbre du secteur' },
      { titre: 'Forum three.js, « Forest Environment Built with Three.js and WebGPU » (30 oct. 2026)', url: 'https://discourse.threejs.org/t/forest-environment-built-with-three-js-and-webgpu/96126', apport: 'faux rayons de lumière (pas de volumétrique exact) placés autour des trouées, qui s\'estompent à l\'approche, tous dans un seul InstancedMesh' },
      { titre: 'Forum three.js, « Procedural Instanced Forest - High Performance Real Trees »', url: 'https://discourse.threejs.org/t/procedural-instanced-forest-high-performance-real-trees/88610', apport: 'forêt instanciée, très peu d\'appels de dessin ; l\'élimination sur mesure ne vaut que pour les forêts clairsemées, pas pour les forêts denses' },
      { titre: 'keaukraine, « Efficient WebGL vegetation rendering » (DEV Community)', url: 'https://dev.to/keaukraine/efficient-webgl-vegetation-rendering-4g2g', apport: 'sur les téléphones d\'entrée de gamme le goulot est le vertex shader des instances : garder la géométrie légère' },
      { titre: 'Forum three.js, « A forest of octahedral impostors »', url: 'https://discourse.threejs.org/t/a-forest-of-octahedral-impostors/85735', apport: 'imposteurs pour les arbres lointains ; renvoie à Bruneton et Neyret (2011), rendu et éclairage réalistes de forêts (piste pour la suite)' }
    ],
    types: Object.keys(STRATES).map(function (k) { var s = STRATES[k]; return { id: k, nom: s.nom, ou: s.note, altitude: s.haut[0] + ' à ' + s.haut[1] + ' m de haut', couleur: null, regle: 'cellule de placement ' + s.cellule + ' m' }; }),
    regles: [
      'Composer la forêt par ÉTAGES (canopée, sous-canopée, fanjans et arbustes, fougères du sol) : une forêt dense se lit par ses couches, pas par le nombre d\'arbres.',
      'Creuser des percées avec un bruit lent : la canopée s\'ouvre, le sous-bois y devient plus fourni, les rayons de lumière s\'y posent. Sans percées, la forêt est un mur gris.',
      'Toujours garder un sentier : le joueur doit voir où aller. Le toit reste au-dessus, mais le sous-bois est dégagé le long du chemin.',
      'Une forêt de La Réunion des Hauts est HUMIDE : brume exponentielle, vert froid, troncs moussus, poussières et gouttes en suspension ; jamais le jaune chaud d\'une forêt sèche.',
      'Fanjans (fougères arborescentes) et tamarins des Hauts caractérisent Bébour et Bélouve ; grands natte et palmistes la basse altitude : choisir le PROFIL avant de planter.',
      'Île d\'avant la colonisation : peu d\'herbe indigène (surtout en altitude), donc sous la forêt des fougères, des joncs et quelques touffes de Poa ou de Festuca ; les fleurs viennent des arbustes (foulsapate marron orange à rouge, mahots blancs à rose pâle), jamais de plantes introduites (pas de canne, de letchi, de manguier, de goyavier ni de filao).',
      'Le tamarin des Hauts aime la lumière : le placer au bord et dans les percées, pas sous un toit fermé. Fanjan mâle : tronc mince et sombre (4 à 7 cm), couronne de frondes arquées divisées deux fois.',
      'Dessiner le feuillage en cartes et rubans à fond transparent (frondes bipinnées, gerbes de phyllodes arqués, grappes de feuilles), jamais en boules pleines : on doit voir le jour entre les feuilles. Atlas de 4 textures fabriqué par le code.',
      'Rester isotrope en mètres : une forme est mise à l\'échelle plus haut que large, donc les cartes et les frondes convertissent leurs tailles (largeur/hauteur de la forme) pour ne pas être étirées.',
      'Un seul appel de dessin par forme (InstancedMesh) ; les plantes les plus nombreuses (fougères du sol) sont les premières à être réduites quand la qualité baisse.',
      'Mélanger les instances une fois pour toutes : réduire le nombre dessiné retire des plantes au hasard, jamais un quartier entier.',
      'Rayons de lumière : faux (plans additifs), placés dans les percées, qui s\'estompent à moins de quelques mètres de la caméra pour ne jamais montrer leur bord.',
      'Le PIED des arbres compte autant que leur tête : sur certains grands arbres, des racines-contreforts qui sortent du sol, une couronne de fougères autour du tronc et parfois une liane enroulée. Pas sur tous : un arbre sur trois environ, pour que la forêt reste lisible.',
      'Même graine, même forêt : le plan est déterministe, donc reproductible, testable et identique d\'un appareil à l\'autre.',
      'Qualité adaptative : baisser tout de suite sous 40 images/s, remonter seulement après trois mesures au-dessus de 57. Cible 60 i/s sur iPhone récent, plancher 30 sur Android d\'entrée de gamme.',
      'Tout est fabriqué par le code : aucun droit d\'image à vérifier. Avant un livre ou un jeu final, comparer les silhouettes à des photos de Bébour et de Bélouve.'
    ],
    pieges: [
      'Densité uniforme : donne un parc, pas une jungle. Il faut des étages ET des trous.',
      'Brume trop épaisse : cache le travail et les perfs, mais aussi le gameplay ; régler la densité en 1/mètre selon l\'unité du jeu (paramètre « metre »).',
      'Plans de rayons visibles de profil : toujours les tourner vers la caméra et les estomper de près.',
      'Beaucoup de petites plantes de sol = beaucoup de sommets : c\'est elles qu\'on coupe d\'abord sur téléphone.',
      'Le vent dans le shader utilise l\'instanceMatrix : à vérifier sur appareil réel ; il est coupé en qualité faible.',
      'Les formes suivent la description botanique (port, tronc, feuillage) mais ne sont pas des portraits : ne pas les présenter comme des photographies de l\'espèce. Pas de comparaison côte à côte avec des photos faite.',
      'Racines, fougères et lianes du pied : les ajouter avec un hasard à part et APRÈS le mélange, sinon toute la forêt déjà placée change de place. Les garder hors du sentier et des zones à éviter.',
      'Cartes à fond transparent avec alphaTest : à distance les bords scintillent un peu ; les mipmaps et la brume le cachent en grande partie.'
    ],
    inconnu: ['Vitesse sur iPhone et iPad non mesurée.', 'Les racines suivent mal une forte pente (elles peuvent flotter côté aval) ; la liane suit un tronc droit, pas le léger penchant des fûts.', 'Ombres portées des arbres non faites (ombre de contact et SSAO à étudier).', 'Pas d\'imposteurs pour les arbres lointains : la tuile reste de 120 m environ.']
  };

  /* Forêt qui suit l'oiseau (Paille-en-queue, 7 déc. 2026) : une seule tuile de forêt dense, réduite à l'échelle du monde du jeu, recentrée sous le joueur.
     Règles apprises : (1) le plan se calcule en mètres de forêt, le groupe est ensuite mis à l'échelle `metre` (unités du jeu par mètre) et posé au centre de la tuile ;
     (2) la caméra passée à maj() doit être exprimée dans ce repère local, sinon rayons et poussières sont mal placés ; (3) les centres de tuile sont calés sur une grille et
     la graine dépend de la case : revenir au même endroit redonne la même forêt ; (4) les géométries sont mises en cache (sinon chaque changement de tuile saccade) ;
     (5) on retire les plantes posées dans la mer ; (6) la forêt ne s'installe qu'entre `altMin` et `altMax` (mètres réels) et son profil suit l'altitude ;
     (7) on ne reconstruit pas plus d'une fois toutes les `intervalle` secondes, et jamais tant que le joueur reste près du centre. */
  function profilPourAltitude(altM, altMin, altMax) {
    if (altM == null || altM < (altMin == null ? 30 : altMin) || altM > (altMax == null ? 1850 : altMax)) return null;
    return altM < 900 ? 'basse' : altM < 1450 ? 'bebour' : 'belouve';
  }
  function centreTuile(x, z, pas) { return { x: Math.round(x / pas) * pas, z: Math.round(z / pas) * pas }; }
  function graineTuile(c, pas, base) { var i = Math.round(c.x / pas), j = Math.round(c.z / pas); return ((base || 7) * 73856093 ^ i * 19349663 ^ j * 83492791) >>> 0; }
  /* Falaises intérieures (Paille-en-queue, 7 déc. 2026) : la forêt dense ne couvre que les parois raides qui regardent l'intérieur des terres (remparts des cirques de Mafate, Salazie, Cilaos),
     pas les pentes douces ni les flancs qui plongent vers la mer. Règles : (1) pente = gradient du relief sur 2 x `pas` ; (2) « intérieur » = loin de la mer : on calcule une fois une carte de distance
     à la côte (transformée en distance 3-4 sur une grille grossière), puis on garde les points à plus de `coteMin` de la mer ; (3) altitude minimale pour écarter les ravines basses.
     Renvoie une fonction (x, z) -> vrai si la forêt peut y pousser, avec .fraction (part de la carte couverte, pour contrôler) et .coteDe(x,z). */
  function masqueFalaisesInterieures(sol, o) {
    o = o || {};
    var X = o.demiX || 45, Z = o.demiZ || 36, g = o.maille || 0.5, pas = o.pas || 0.06, penteMin = o.penteMin == null ? 0.7 : o.penteMin, altMin = o.altMin == null ? 0.5 : o.altMin,
      coteMin = o.coteMin == null ? 5 : o.coteMin, nx = Math.ceil(2 * X / g) + 1, nz = Math.ceil(2 * Z / g) + 1, d = new Float32Array(nx * nz), i, j, k;
    for (i = 0; i < nx; i++) for (j = 0; j < nz; j++) d[i * nz + j] = sol(-X + i * g, -Z + j * g) <= 0 ? 0 : 1e9;
    function relax(a, b, aa, bb, c) { if (aa < 0 || bb < 0 || aa >= nx || bb >= nz) return; var v = d[aa * nz + bb] + c; if (v < d[a * nz + b]) d[a * nz + b] = v; }
    for (i = 0; i < nx; i++) for (j = 0; j < nz; j++) { relax(i, j, i - 1, j, 3); relax(i, j, i, j - 1, 3); relax(i, j, i - 1, j - 1, 4); relax(i, j, i + 1, j - 1, 4); }
    for (i = nx - 1; i >= 0; i--) for (j = nz - 1; j >= 0; j--) { relax(i, j, i + 1, j, 3); relax(i, j, i, j + 1, 3); relax(i, j, i + 1, j + 1, 4); relax(i, j, i - 1, j + 1, 4); }
    function coteDe(x, z) { var a = Math.max(0, Math.min(nx - 1, Math.round((x + X) / g))), b = Math.max(0, Math.min(nz - 1, Math.round((z + Z) / g))); return d[a * nz + b] / 3 * g; }
    function pente(x, z) { return Math.hypot(sol(x + pas, z) - sol(x - pas, z), sol(x, z + pas) - sol(x, z - pas)) / (2 * pas); }
    function ok(x, z) { var h = sol(x, z); return h >= altMin && coteDe(x, z) >= coteMin && pente(x, z) >= penteMin; }
    var n = 0, t = 0; for (i = 0; i < nx; i += 2) for (j = 0; j < nz; j += 2) { var px = -X + i * g, pz = -Z + j * g; if (sol(px, pz) > 0) { t++; if (ok(px, pz)) n++; } }
    ok.fraction = t ? n / t : 0; ok.coteDe = coteDe; ok.pente = pente;
    return ok;
  }

  function suiveur(T, scene, o) {
    o = o || {};
    var metre = o.metre || 0.006, tuile = o.tuile || 190, C = tuile * metre, rayon = o.rayon == null ? 2.1 : o.rayon, garde = rayon + 1.2, proche = o.proche == null ? 1.5 : o.proche,
      pause = o.pause == null ? 0.07 : o.pause, duree = o.fondu == null ? 0.9 : o.fondu, fonduProche = o.fonduProche == null ? 1.1 : o.fonduProche;
    var cache = new Map(), cases = new Map(), depuis = 1e9, local = { position: new T.Vector3() }, frustum = new T.Frustum(), pv = new T.Matrix4(), sph = new T.Sphere(), montre = true, rCase = C * 0.72 + (o.reliefMax == null ? 0.9 : o.reliefMax), etat = { cases: 0, instances: 0, constructions: 0 };
    function cle(i, j) { return i + ',' + j; }
    function casePossible(cx, cz) { var h = C / 2, k = 4; for (var a = -k; a <= k; a++) for (var b = -k; b <= k; b++) if (o.masque(cx + a * h / k, cz + b * h / k)) return true; return false; }
    function construire(i, j, d, instant) {
      var cx = i * C, cz = j * C, altM = o.altitudeM ? o.altitudeM(cx, cz) : 0, profil = profilPourAltitude(altM, o.altMin, o.altMax), c = { i: i, j: j, cx: cx, cz: cz, f: null, t: 0 };
      cases.set(cle(i, j), c); etat.constructions++;
      c.t = (instant || d > fonduProche) ? 1 : 0; c.dens = d > (o.loinLoin == null ? 2.6 : o.loinLoin) ? (o.densiteTresLoin == null ? 0.18 : o.densiteTresLoin) : d > 1.2 ? (o.densiteLoin == null ? 0.38 : o.densiteLoin) : 1;   // loin du joueur : posée d'un coup, déjà en place quand on arrive (jamais de fondu visible de loin)
      if (!profil) return false;
      if (o.masque && !casePossible(cx, cz)) return false;
      var plan = planifier({ profil: profil, largeur: tuile, profondeur: tuile, graine: graineTuile({ x: cx, z: cz }, C, o.graine), qualite: o.qualite || 'moyen',
        densite: c.dens,
        hauteurSol: function (lx, lz) { return o.solKm(cx + lx * metre, cz + lz * metre) / metre; } });
      plan.instances = plan.instances.filter(function (it) { return it.y * metre > (o.niveauMer == null ? 0.0009 : o.niveauMer) && (!o.masque || o.masque(cx + it.x * metre, cz + it.z * metre)); });
      if (!plan.instances.length) return false;
      c.f = appliquer(T, scene, plan, { metre: metre, brume: false, fond: false, qualite: o.qualite || 'moyen', cache: cache, meteo: o.meteo || 'sec', heure: o.heure });
      c.f.groupe.position.set(cx, 0, cz); c.f.groupe.scale.setScalar(metre * (c.t >= 1 ? 1 : 0.02));
      return true;
    }
    function retirer(c) { if (c.f) c.f.liberer(); cases.delete(cle(c.i, c.j)); }
    return {
      etat: etat,
      maj: function (dt, camera, x, z) {
        dt = dt || 0.016; depuis += dt;
        var ci = Math.round(x / C), cj = Math.round(z / C), n = 0, ins = 0;
        // cases manquantes autour du joueur, la plus proche d'abord ; une construction à la fois (pas de saccade)
        if (depuis > pause) {
          // les cases vides (mer, plaine) se règlent à la chaîne ; on s'arrête après une case de forêt construite (pas de saccade)
          for (var essai = 0; essai < 12; essai++) {
            var best = null, bd = 1e9, R = Math.ceil(rayon);
            for (var di = -R; di <= R; di++) for (var dj = -R; dj <= R; dj++) {
              var d = Math.hypot(di + (ci * C - x) / C, dj + (cj * C - z) / C);
              if (d <= rayon && !cases.has(cle(ci + di, cj + dj)) && d < bd) { bd = d; best = [ci + di, cj + dj]; }
            }
            if (!best) break;
            if (construire(best[0], best[1], bd)) { depuis = 0; break; }
          }
        }
        // coupe par case : on ne dessine pas les cases hors du champ de la caméra (les maillages instanciés ne se coupent pas seuls)
        var coupe = !!camera && o.coupe !== false;
        if (coupe) { if (o.coupeur) o.coupeur.maj(camera); else { pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pv); } }
        etat.cachees = 0;
        cases.forEach(function (c) {
          var d = Math.hypot(c.cx - x, c.cz - z) / C;
          if (d > garde) { retirer(c); return; }
          // case bâtie clairsemée de loin : on la regarnit d'un coup quand l'oiseau s'approche (une à la fois)
          if (c.f && c.dens < 1 && d < 1.5 && depuis > pause) { var ci2 = c.i, cj2 = c.j; retirer(c); construire(ci2, cj2, 0, true); depuis = 0; c = cases.get(cle(ci2, cj2)); if (!c) return; }
          if (!c.f) return;
          if (coupe) { sph.center.set(c.cx, c.h == null ? (c.h = o.solKm ? o.solKm(c.cx, c.cz) : 0) : c.h, c.cz); sph.radius = rCase; var vu = d < 1.2 || (o.coupeur ? o.coupeur.voit(sph.center, rCase, camera) : frustum.intersectsSphere(sph)); c.f.groupe.visible = vu && montre; if (!vu) { etat.cachees++; return; } }
          n++; ins += c.f.stats().instances;
          if (c.t < 1) { c.t = Math.min(1, c.t + dt / duree); var e = c.t * c.t * (3 - 2 * c.t); c.f.groupe.scale.setScalar(metre * (0.02 + 0.98 * e)); }
          if (camera && d < proche) { local.position.set((camera.position.x - c.cx) / metre, camera.position.y / metre, (camera.position.z - c.cz) / metre); c.f.maj(dt, local); }
        });
        etat.cases = n; etat.instances = ins;
      },
      regler: function (q) { o.qualite = q; cases.forEach(function (c) { if (c.f) c.f.regler(q); }); },
      visible: function (v) { montre = !!v; cases.forEach(function (c) { if (c.f) c.f.groupe.visible = montre; }); },
      stats: function () { var a = 0, ap = 0; cases.forEach(function (c) { if (c.f) { var s2 = c.f.stats(); a += s2.instances || 0; ap += s2.appels || 0; } }); return { instances: a, appels: ap, cases: etat.cases }; },
      /* vrai si la forêt couvre ce point (le jeu y retire ses arbres génériques) */
      couvre: function (x, z) { var c = cases.get(cle(Math.round(x / C), Math.round(z / C))); return !!(c && c.f) && (!o.masque || o.masque(x, z)); },
      zone: function () { return null; },
      liberer: function () { cases.forEach(function (c) { if (c.f) c.f.liberer(); }); cases.clear(); cache.forEach(function (g) { g.dispose && g.dispose(); }); cache.clear(); }
    };
  }

  var API = {
    version: '1.1', STRATES: STRATES, PROFILS: PROFILS, QUALITES: QUALITES, METEOS: METEOS,
    planifier: planifier, appliquer: appliquer, suiveur: suiveur, masqueFalaisesInterieures: masqueFalaisesInterieures, profilPourAltitude: profilPourAltitude, centreTuile: centreTuile, graineTuile: graineTuile, lumiereAuSol: lumiereAuSol, ouvertureCiel: ouvertureCiel, positionsRayons: positionsRayons,
    ambiance: ambiance, qualiteAuto: qualiteAuto, distSentier: distSentier, couleurEspece: function (id) { return metaEspece(id).couleur; }, formeEspece: function (id) { return metaEspece(id).forme; }, fleurEspece: function (id) { return metaEspece(id).fleur || null; }, savoir: SAVOIR,
    materiau: materiau, geometrie: fabriquerGeometrie, donneesForme: donneesForme, LARGEUR: LARGEUR,
    _test: { alea: alea, bruit: bruit, fbm: fbm }
  };
  global.KwFX_FORET_DENSE = API;
  if (global.KwFX_SAVOIRS && typeof global.KwFX_SAVOIRS.ajouter === 'function') global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (global.KwFX && global.KwFX.iakwfx && global.KwFX.iakwfx.savoirs && !global.KwFX_SAVOIRS) global.KwFX.iakwfx.savoirs.ajouter(SAVOIR, API);
})(typeof window !== 'undefined' ? window : globalThis);
