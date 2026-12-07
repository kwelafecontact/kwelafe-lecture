/*!
 * KwFX Forêt dense  v1.0 « Forêt éponge » : la forêt tropicale humide de La Réunion (Bébour, Bélouve, forêts de bois de couleurs), dense, étagée, brumeuse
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
    faible: { mult: 0.35, rayons: 5, poussieres: 90, sol: 0.4, vent: false, brume: 1.0 },
    moyen: { mult: 0.7, rayons: 10, poussieres: 220, sol: 0.75, vent: true, brume: 1.0 },
    eleve: { mult: 1.0, rayons: 16, poussieres: 420, sol: 1.0, vent: true, brume: 1.0 }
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
      arbustes: [['fanjan', 6], ['fanjan-male', 2], ['branle-vert', 2], ['mahot', 1]],
      sol: [['fougeresol', 1]], ciel: '#9fb4a6', sousBois: '#2c4a2a'
    },
    belouve: {
      nom: 'Tamarinaie de Bélouve (forêt de tamarins des Hauts)', alt: [1300, 1600], humidite: 0.9, mousse: 0.7,
      canopee: [['tamarin-des-hauts', 6], ['bois-de-couleurs-des-hauts', 2]],
      sous: [['bois-blanc', 2], ['mahot', 2], ['petit-tamarin-des-hauts', 1]],
      arbustes: [['fanjan', 4], ['branle-vert', 3], ['calumet', 1]],
      sol: [['fougeresol', 1]], ciel: '#a7b9ad', sousBois: '#35502e'
    },
    basse: {
      nom: 'Forêt humide de basse altitude (grands natte, palmistes)', alt: [100, 700], humidite: 0.75, mousse: 0.45,
      canopee: [['grand-natte', 4], ['labourdonnaisia', 2], ['bois-blanc', 2]],
      sous: [['palmiste-rouge', 2], ['bois-de-rempart', 2], ['agarista', 1]],
      arbustes: [['fanjan', 1], ['branle-vert', 2], ['mahot', 1]],
      sol: [['fougeresol', 1]], ciel: '#b2c4a8', sousBois: '#2f5230'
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
  function metaEspece(id) {
    var m = MONDE && MONDE.meta && MONDE.meta[id];
    if (m) return m;
    if (id === 'fougeresol') return { forme: 'sol', h: [0.5, 1.2], couleur: '#3f7a3a' };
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
        if (sid === 'canopee' && ouv > 0.5) continue;                       // percée : pas de toit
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
    return { version: '1.0', profil: profil, qualite: qualite, largeur: L, profondeur: Pr, centre: { x: cx, z: cz }, graine: graine, sentier: sentier, instances: instances, parStrate: parStrate, percees: percees, hauteurSol: hauteurSol };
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

  /* ============================================================ le dessin (nécessite THREE, passé en paramètre) */
  function fabriquerGeometrie(T, forme, mousse, couleur) {
    var parts = [], tronc = new T.Color('#5b4a3b').lerp(new T.Color('#4a6b36'), mousse * 0.55), m4 = new T.Matrix4();
    function ajouter(geo, col, x, y, z, sx, sy, sz, rx, rz) {
      var g = geo.index ? geo.toNonIndexed() : geo; m4.compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, 0, rz || 0)), new T.Vector3(sx, sy, sz)); g.applyMatrix4(m4);
      var n = g.attributes.position.count, c = new Float32Array(n * 3), i, y0;
      for (i = 0; i < n; i++) { y0 = g.attributes.position.getY(i); var f = 0.82 + 0.18 * Math.min(1, Math.max(0, y0)); c[i * 3] = col.r * f; c[i * 3 + 1] = col.g * f; c[i * 3 + 2] = col.b * f; }
      g.setAttribute('color', new T.BufferAttribute(c, 3)); parts.push(g);
    }
    var blanc = new T.Color(couleur || '#3f7a48');   // couleur de l'espèce cuite dans la géométrie : le tronc garde sa teinte, seul le feuillage prend celle de la fiche
    var cyl = new T.CylinderGeometry(0.5, 0.5, 1, 6, 1, true), ico = new T.IcosahedronGeometry(0.5, 1), cone = new T.ConeGeometry(0.5, 1, 7, 1, true), pl = new T.PlaneGeometry(1, 1);
    switch (forme) {
      case 'parasol': ajouter(cyl, tronc, 0, 0.35, 0, 0.06, 0.7, 0.06); ajouter(ico, blanc, 0, 0.8, 0, 1.5, 0.3, 1.5); ajouter(ico, blanc, 0.3, 0.72, -0.2, 0.9, 0.26, 0.9); ajouter(ico, blanc, -0.35, 0.74, 0.25, 0.8, 0.24, 0.8); break;
      case 'colonne': ajouter(cyl, tronc, 0, 0.4, 0, 0.06, 0.8, 0.06); ajouter(ico, blanc, 0, 0.84, 0, 1.0, 0.5, 1.0); ajouter(ico, blanc, 0.1, 0.64, 0.05, 1.2, 0.34, 1.2); ajouter(ico, blanc, -0.15, 0.5, -0.1, 0.9, 0.3, 0.9); break;
      case 'fougere': ajouter(cyl, tronc, 0, 0.4, 0, 0.07, 0.8, 0.07);
        for (var f = 0; f < 12; f++) { var a = f / 12 * TAU; ajouter(pl, blanc, Math.cos(a) * 0.4, 0.8, Math.sin(a) * 0.4, 0.22, 0.9, 1, -Math.PI / 2 + 0.95, 0); parts[parts.length - 1].rotateY(-a + Math.PI / 2); }
        break;
      case 'palme': ajouter(cyl, tronc, 0, 0.45, 0, 0.05, 0.9, 0.05);
        for (var p = 0; p < 7; p++) { var b = p / 7 * TAU; ajouter(pl, blanc, Math.cos(b) * 0.3, 0.92, Math.sin(b) * 0.3, 0.1, 0.7, 1, -Math.PI / 2 + 0.9, 0); parts[parts.length - 1].rotateY(-b + Math.PI / 2); }
        break;
      case 'sol':
        for (var s = 0; s < 9; s++) { var c = s / 9 * TAU; ajouter(pl, blanc, Math.cos(c) * 0.2, 0.3, Math.sin(c) * 0.2, 0.3, 0.9, 1, -0.7, 0); parts[parts.length - 1].rotateY(-c + Math.PI / 2); }
        break;
      case 'buisson': case 'touffe': ajouter(cyl, tronc, 0, 0.22, 0, 0.04, 0.44, 0.04); ajouter(ico, blanc, 0, 0.55, 0, 0.7, 0.55, 0.7); break;
      case 'eventail': ajouter(cyl, tronc, 0, 0.4, 0, 0.05, 0.8, 0.05); ajouter(cone, blanc, 0, 0.9, 0, 0.7, 0.3, 0.7); break;
      default: ajouter(cyl, tronc, 0, 0.33, 0, 0.06, 0.66, 0.06); ajouter(ico, blanc, 0, 0.74, 0, 1.15, 0.6, 1.15); ajouter(ico, blanc, 0.3, 0.6, 0.2, 0.85, 0.46, 0.85); ajouter(ico, blanc, -0.3, 0.62, -0.2, 0.8, 0.44, 0.8);
    }
    // fusion à la main : un seul morceau de géométrie par forme (un seul appel de dessin par forme)
    var total = 0, i; parts.forEach(function (g) { total += g.attributes.position.count; });
    var pos = new Float32Array(total * 3), col = new Float32Array(total * 3), off = 0;
    parts.forEach(function (g) { pos.set(g.attributes.position.array, off * 3); col.set(g.attributes.color.array, off * 3); off += g.attributes.position.count; });
    var G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(pos, 3)); G.setAttribute('color', new T.BufferAttribute(col, 3)); G.computeVertexNormals();
    parts.forEach(function (g) { g.dispose(); }); cyl.dispose(); ico.dispose(); cone.dispose(); pl.dispose();
    return G;
  }
  /* largeur d'une forme par rapport à sa hauteur (un tamarin des Hauts s'étale, un grand natte se tient droit) */
  var LARGEUR = { parasol: 0.95, colonne: 0.42, fougere: 0.5, palme: 0.45, sol: 0.7, buisson: 0.55, touffe: 0.5, eventail: 0.45, rond: 0.6 };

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
    plan.instances.forEach(function (it) { var m = metaEspece(it.id), f = m.forme + '|' + m.couleur; (parForme[f] = parForme[f] || []).push(it); });
    var m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), p3 = new T.Vector3(), s3 = new T.Vector3(), coul = new T.Color();
    Object.keys(parForme).forEach(function (forme) {
      var liste = parForme[forme], cle = forme.split('|'), geo = fabriquerGeometrie(T, cle[0], P.mousse, cle[1]), mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, flatShading: true });
      if (Q.vent && o.vent !== false) {   // vent dans le shader : le haut de la plante bouge, le pied reste planté
        mat.onBeforeCompile = function (sh) {
          sh.uniforms.kwT = tempsVent; sh.vertexShader = 'uniform float kwT;\n' + sh.vertexShader.replace('#include <begin_vertex>',
            '#include <begin_vertex>\n float kwH = smoothstep(0.35, 1.0, position.y);\n float kwP = instanceMatrix[3].x * 0.21 + instanceMatrix[3].z * 0.17;\n transformed.x += sin(kwT * 1.4 + kwP) * 0.035 * kwH;\n transformed.z += cos(kwT * 1.1 + kwP * 1.3) * 0.028 * kwH;');
        };
      }
      var im = new T.InstancedMesh(geo, mat, liste.length); im.frustumCulled = false; im.userData.plein = liste.length; im.userData.forme = cle[0];
      liste.forEach(function (it, i) {
        var w = (LARGEUR[cle[0]] || 0.6) * it.h * it.s; q.setFromAxisAngle(up, it.ry); p3.set(it.x, it.y, it.z); s3.set(w, it.h, w); m4.compose(p3, q, s3); im.setMatrixAt(i, m4);
        var v = 0.8 + ((i * 2654435761) % 1000) / 1000 * 0.4; coul.setRGB(v, v, v); im.setColorAt(i, coul);   // seule la clarté varie d'un arbre à l'autre
      });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; groupe.add(im); meshes.push(im); libres.push(geo, mat);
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
    sujet: 'foret-dense', version: '1.0', date: '2026-12-07', moduleNom: 'kwelafe-fx-foret-dense.js',
    resume: 'Une forêt tropicale dense n\'est pas un tas d\'arbres : c\'est des étages (canopée, sous-canopée, fanjans, sol), des percées où la lumière tombe, de la brume et de l\'humidité. On compose les étages, on creuse des trous de lumière, on garde un sentier, et on règle le tout pour le téléphone.',
    sources: [
      { titre: 'Parc national de La Réunion, « Le quatrième cirque du Piton des Neiges » (forêt éponge de Bébour)', url: 'https://reunion-parcnational.fr/sites/reunion-parcnational.fr/files/2025-03/Vol4-4e-cirque-depuis-col-Bebour%20light.pdf', apport: 'forêt éponge dominée par les fanjans, zone à tamarins des Hauts, humidité du lieu par condensation : il « pleut » sur Bébour' },
      { titre: 'Département de La Réunion, espaces naturels sensibles : la forêt des Hauts', url: 'https://www.departement974.fr/nature/wp-content/uploads/2016/06/parution-presse_ENS_foret_hauts.pdf', apport: 'forêt des Hauts de 800 à 1900 m (est) et 1100 à 2000 m (ouest) ; bois de couleurs des Hauts, tamarin des Hauts, fourrés de vacoas ; l\'une des forêts primaires les mieux conservées' },
      { titre: 'Réunion la Première, « Bélouve, une forêt primaire »', url: 'https://en.reunion.fr/our-experiences/belouve-a-primary-forest', apport: 'plateau à 1300 m dans l\'est, royaume du tamarin des Hauts' },
      { titre: 'Collège Élie Wiesel, sortie sur le sentier botanique de Bébour (journal du collège, déc. 2023)', url: 'https://etab.ac-reunion.fr/clg-elie-wiesel/wp-content/uploads/sites/20/2023/12/journal-56-8-dec-2023-partie-2-A.pdf', apport: 'nombreux fanjans (fougères arborescentes) dans la forêt de bois de couleurs des Hauts ; balises tracées sur les arbres ; fanjan mâle et femelle se distinguent par l\'épaisseur du tronc' },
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
      'Un seul appel de dessin par forme (InstancedMesh) ; les plantes les plus nombreuses (fougères du sol) sont les premières à être réduites quand la qualité baisse.',
      'Mélanger les instances une fois pour toutes : réduire le nombre dessiné retire des plantes au hasard, jamais un quartier entier.',
      'Rayons de lumière : faux (plans additifs), placés dans les percées, qui s\'estompent à moins de quelques mètres de la caméra pour ne jamais montrer leur bord.',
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
      'Les silhouettes ne sont pas des portraits botaniques : ne pas les présenter comme des photographies de l\'espèce.'
    ],
    inconnu: ['Vitesse sur iPhone et iPad non mesurée.', 'Ombres portées des arbres non faites (ombre de contact et SSAO à étudier).', 'Pas d\'imposteurs pour les arbres lointains : la tuile reste de 120 m environ.']
  };

  var API = {
    version: '1.0', STRATES: STRATES, PROFILS: PROFILS, QUALITES: QUALITES, METEOS: METEOS,
    planifier: planifier, appliquer: appliquer, lumiereAuSol: lumiereAuSol, ouvertureCiel: ouvertureCiel, positionsRayons: positionsRayons,
    ambiance: ambiance, qualiteAuto: qualiteAuto, distSentier: distSentier, savoir: SAVOIR,
    _test: { alea: alea, bruit: bruit, fbm: fbm }
  };
  global.KwFX_FORET_DENSE = API;
  if (global.KwFX_SAVOIRS) global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (global.KwFX && global.KwFX.iakwfx && global.KwFX.iakwfx.savoirs && !global.KwFX_SAVOIRS) global.KwFX.iakwfx.savoirs.ajouter(SAVOIR, API);
})(typeof window !== 'undefined' ? window : globalThis);
