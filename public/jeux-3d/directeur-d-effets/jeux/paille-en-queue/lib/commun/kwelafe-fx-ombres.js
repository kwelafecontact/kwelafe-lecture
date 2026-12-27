/*!
 * KwFX Ombres v1.1 « Lonbraz » (15 décembre 2026)
 * v1.1 : option « recul » du cadrage (terrain pentu), née du branchement dans Kar Péi Tour 2.5D.
 * Kwélafé Production · kwelafeproduction.com
 *
 * Gestion des ombres pour la production des jeux Kwélafé, en 2D (canvas) et en 3D (three.js du Studio, r187).
 * Idée : une ombre juste dit l'heure, pose l'objet au sol et coûte peu. Le module décide à la place du jeu :
 * où est le soleil à La Réunion, quelle longueur, quelle douceur, quelle teinte, quel réglage de carte d'ombres,
 * et quand il est inutile de la recalculer.
 *
 *   const O = KwFX_OMBRES;
 *   const s = O.soleil({ heure: 16.5, jour: 349 });          // azimut, élévation, direction [x, y, z], teinte de l'ombre
 *   O.contact(ctx, x, y, 60, { hauteur: 0 });                 // 2D : ombre de contact sous un objet (s'efface quand il saute)
 *   const sil = O.silhouette(c => dessinerArbre(c), 120, 200);// 2D : silhouette mise en cache, petite, donc douce et peu chère
 *   O.portee(ctx, sil, x, y, s);                               // 2D : ombre portée, couchée au sol selon le soleil
 *   const g = O.configurer3d(THREE, renderer, lumiere, { qualite: 'auto', boite: { min: [-20, 0, -20], max: [20, 8, 20] }, statique: true });
 *   g.soleil(s); g.demander();                                 // 3D : la carte n'est recalculée que sur demande
 *
 * Niveau de preuve : la position du soleil vient de formules d'astronomie simplifiées (déclinaison et angle horaire,
 * heure solaire, sans équation du temps ni réfraction) : c'est un « repère », juste à quelques degrés près, pas une éphéméride.
 * Les réglages de carte d'ombres suivent la documentation de three.js. Rien n'est mesuré sur iPhone ni iPad.
 */
(function (global) {
  'use strict';
  var VERSION = '1.1', RAD = Math.PI / 180, LATITUDE_REUNION = -21.1;
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function lisse(a, b, x) { var t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

  /* ============ 1. Le soleil de La Réunion ============ */
  /* heure : heure solaire (12 = soleil au plus haut). jour : numéro du jour dans l'année (1 à 365). */
  function soleil(o) {
    o = o || {};
    var heure = o.heure == null ? 12 : o.heure, jour = o.jour == null ? 172 : o.jour, lat = (o.latitude == null ? LATITUDE_REUNION : o.latitude) * RAD;
    var decl = -23.44 * RAD * Math.cos(2 * Math.PI * (jour + 10) / 365), H = 15 * (heure - 12) * RAD;
    var sinEl = Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(H), el = Math.asin(borne(sinEl, -1, 1));
    var az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(lat) - Math.tan(decl) * Math.cos(lat)) + Math.PI;   /* depuis le nord, vers l'est */
    az = ((az % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    var ce = Math.cos(el), dir = [Math.sin(az) * ce, Math.sin(el), -Math.cos(az) * ce];   /* x = est, y = haut, z = sud */
    return { heure: heure, jour: jour, azimut: az, elevation: el, direction: dir, jourPlein: el > 0, teinte: teinte(el) };
  }
  /* Couleur et force de l'ombre : jamais noire. Le ciel l'éclaire en bleu ; au ras de l'horizon elle pâlit et s'allonge. */
  function teinte(elevation) {
    var deg = elevation / RAD, f = lisse(-2, 12, deg), haut = lisse(8, 55, deg);
    var force = f * mix(.26, .46, haut);                       /* opacité : douce au lever, franche à midi */
    var r = Math.round(mix(52, 18, haut)), g = Math.round(mix(40, 30, haut)), b = Math.round(mix(74, 64, haut));   /* violet chaud au soir, bleu nuit à midi */
    return { r: r, g: g, b: b, force: +force.toFixed(3), css: 'rgba(' + r + ',' + g + ',' + b + ',' + force.toFixed(3) + ')' };
  }
  /* Longueur de l'ombre d'un objet de hauteur h. Plafonnée : au ras de l'horizon une ombre réelle part à l'infini. */
  function longueur(hauteur, elevation, max) {
    if (elevation <= 0) return 0;
    var l = hauteur / Math.tan(Math.max(elevation, 2 * RAD));
    return Math.min(l, max == null ? hauteur * 6 : max);
  }
  /* Largeur de la pénombre à une distance d du pied de l'objet. Le soleil mesure 0,53° : pénombre = d x 0,0093.
     « exagération » la grossit pour qu'elle se voie sur un petit écran (3 par défaut : choix d'artiste, pas de physique). */
  function penombre(distance, exageration) { return distance * 0.0093 * (exageration == null ? 3 : exageration); }

  /* ============ 2. Profils de qualité ============ */
  var PROFILS = {
    bas:   { id: 'bas',   carte: 0,    type: 'aucune',  rayon: 0,   contact: true, maj: 'jamais',  silhouette: .2,  note: 'Pas de carte d\'ombres : ombres de contact seulement. Pour les appareils anciens.' },
    moyen: { id: 'moyen', carte: 1024, type: 'pcf',     rayon: 1.5, contact: true, maj: 'demande', silhouette: .25, note: 'Carte de 1024, filtrée, recalculée seulement sur demande.' },
    haut:  { id: 'haut',  carte: 2048, type: 'pcf',     rayon: 2.5, contact: true, maj: 'demande', silhouette: .35, note: 'Carte de 2048, filtrée. Pour iPad récent.' },
    cine:  { id: 'cine',  carte: 2048, type: 'douce',   rayon: 4,   contact: true, maj: 'image',   silhouette: .5,  note: 'Ombres très douces (VSM), recalculées à chaque image. Captures et bandes-annonces.' }
  };
  /* « auto » : devine d'après l'appareil. Une devinette, pas une mesure : à confirmer avec le banc d'essai. */
  function profil(qualite, appareil) {
    if (qualite && PROFILS[qualite]) return PROFILS[qualite];
    var a = appareil || {}, nav = global.navigator || {};
    var mem = a.memoire == null ? (nav.deviceMemory || 0) : a.memoire, coeurs = a.coeurs == null ? ((/iPad|iPhone|iPod/.test(nav.userAgent || '') || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1)) ? 8 : nav.hardwareConcurrency || 0) : a.coeurs;
    var petit = a.ecranMin == null ? (global.screen ? Math.min(global.screen.width, global.screen.height) : 800) : a.ecranMin;
    if ((mem && mem <= 2) || (coeurs && coeurs <= 2)) return PROFILS.bas;
    if (petit < 500 || (coeurs && coeurs <= 4)) return PROFILS.moyen;
    return PROFILS.haut;
  }
  /* Mémoire d'une carte d'ombres (profondeur 32 bits), en Mo. */
  function memoire(carte) { return +(carte * carte * 4 / 1048576).toFixed(1); }

  /* ============ 3. Cadrage de la carte d'ombres (3D) ============ */
  /* Le défaut le plus courant : une carte tendue sur une zone trop grande, donc floue et en escalier.
     On cadre la caméra d'ombre au plus juste autour de la boîte utile, et on cale son centre sur la grille des texels
     pour que les bords d'ombre ne tremblent pas quand la zone suivie bouge. */
  function norme(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function croix(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function scal(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  /* recul : distance gardée derrière et devant la boîte (2 par défaut). À grandir en terrain pentu, pour que les objets
     plus hauts que la boîte, entre elle et le soleil, projettent quand même leur ombre. */
  function cadrer(boite, direction, carte, marge, recul) {
    var d = norme(direction), haut = Math.abs(d[1]) > .99 ? [0, 0, 1] : [0, 1, 0];
    var droite = norme(croix(haut, d)), dessus = croix(d, droite);
    var mn = boite.min, mx = boite.max, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9, i, p, x, y, z;
    for (i = 0; i < 8; i++) {
      p = [i & 1 ? mx[0] : mn[0], i & 2 ? mx[1] : mn[1], i & 4 ? mx[2] : mn[2]];
      x = scal(p, droite); y = scal(p, dessus); z = scal(p, d);
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    var cote = Math.max(x1 - x0, y1 - y0) * (1 + (marge == null ? .06 : marge)), taille = carte || 1024, texel = cote / taille;
    var cx = Math.round(((x0 + x1) / 2) / texel) * texel, cy = Math.round(((y0 + y1) / 2) / texel) * texel;   /* calé sur la grille */
    var rc = recul == null ? 2 : recul, cz = z1 + rc, prof = (z1 - z0) + rc * 2;
    var centre = [droite[0] * cx + dessus[0] * cy + d[0] * cz, droite[1] * cx + dessus[1] * cy + d[1] * cz, droite[2] * cx + dessus[2] * cy + d[2] * cz];
    var cible = [centre[0] - d[0] * prof, centre[1] - d[1] * prof, centre[2] - d[2] * prof];
    return { demi: cote / 2, pres: .5, loin: prof + .5, position: centre, cible: cible, texel: texel, biais: biais(texel), cote: cote };
  }
  /* Biais : trop petit, l'objet se fait de l'ombre à lui-même (rayures) ; trop grand, l'ombre se décolle du pied.
     On le règle sur la taille d'un texel au sol : c'est la seule valeur qui suit le cadrage. */
  function biais(texel) { return { bias: -Math.min(.002, texel * .02), normalBias: +(texel * 1.5).toFixed(4) }; }

  /* ============ 4. Ombres 2D (canvas) ============ */
  /* Ombre de contact : l'ellipse sous l'objet. Elle rétrécit et pâlit quand l'objet monte (saut, vol). */
  function contact(ctx, x, y, largeur, o) {
    o = o || {};
    var h = Math.max(0, o.hauteur || 0), k = 1 / (1 + h / (largeur * 1.2)), rx = largeur * .5 * (.55 + .45 * k), ry = rx * (o.aplat == null ? .32 : o.aplat);
    var t = o.teinte || teinte(50 * RAD), a = (o.force == null ? t.force * 1.25 : o.force) * k;
    if (a <= .005 || rx <= 0) return 0;
    ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx);
    var g = ctx.createRadialGradient(0, 0, rx * .15, 0, 0, rx);
    g.addColorStop(0, 'rgba(' + t.r + ',' + t.g + ',' + t.b + ',' + a.toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + t.r + ',' + t.g + ',' + t.b + ',0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    return a;
  }
  /* Silhouette : l'objet est dessiné UNE fois, petit, dans un canevas caché, puis rempli d'une seule couleur.
     Petit = flou gratuit quand on l'agrandit (sans ctx.filter, absent de plusieurs Safari) et très peu de pixels à peindre.
     dessiner(c) dessine l'objet avec les pieds en (l/2, h). */
  function silhouette(dessiner, l, h, o) {
    o = o || {};
    var e = o.echelle == null ? .25 : o.echelle, doc = global.document, cv = o.canevas || (doc && doc.createElement('canvas'));
    if (!cv) return null;
    cv.width = Math.max(2, Math.ceil(l * e)); cv.height = Math.max(2, Math.ceil(h * e));
    var c = cv.getContext('2d'); if (!c) return null;
    c.setTransform(e, 0, 0, e, 0, 0); dessiner(c);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = o.couleur || '#16203f';   /* bleu nuit, jamais noir : la force vient ensuite du soleil */ c.fillRect(0, 0, cv.width, cv.height);
    c.globalCompositeOperation = 'source-over';
    return { canevas: cv, l: l, h: h, echelle: e };
  }
  /* Couchage au sol : de combien l'ombre part de côté (dx) et en profondeur (dy) par unité de hauteur.
     vue : angle de la caméra au-dessus du sol (90° = vue du dessus, 30° = vue de trois quarts). cap : où est le nord à l'écran (0 = en haut). */
  function couchage(s, o) {
    o = o || {};
    if (!s || s.elevation <= 0) return null;
    var k = Math.min(1 / Math.tan(Math.max(s.elevation, 4 * RAD)), o.max == null ? 5 : o.max);
    var a = s.azimut + Math.PI - (o.cap || 0), vue = Math.sin((o.vue == null ? 35 : o.vue) * RAD);   /* l'ombre part à l'opposé du soleil */
    var dx = Math.sin(a) * k, dy = -Math.cos(a) * k * vue, corps = o.corps == null ? .3 : o.corps;
    /* Soleil pile de côté : l'ombre d'un dessin plat serait un trait. On lui garde un peu de corps (choix d'artiste : l'objet a une épaisseur). */
    if (Math.abs(dy) < corps) dy = (dy < 0 ? -1 : 1) * corps;
    return { dx: dx, dy: dy, k: k };
  }
  /* Ombre portée : la silhouette couchée au sol. Une seule drawImage, donc très peu chère. */
  function portee(ctx, sil, x, y, s, o) {
    o = o || {};
    var c = couchage(s, o); if (!c || !sil) return false;
    var t = s.teinte || teinte(s.elevation), a = o.force == null ? t.force : o.force; if (a <= .005) return false;
    ctx.save(); ctx.globalAlpha = (ctx.globalAlpha || 1) * a;
    /* repère : pieds en (x, y) ; l'axe « hauteur » de l'objet (0, -1) est envoyé sur (dx, dy) */
    ctx.transform(1, 0, -c.dx, -c.dy, x, y);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(sil.canevas, -sil.l / 2, -sil.h, sil.l, sil.h);
    ctx.restore();
    return true;
  }

  /* ============ 5. Ombres 3D (three.js r187 du Studio) ============ */
  /* r187 : PCFSoftShadowMap a été retiré (three.js l'annonce dans la console et retombe sur PCFShadowMap).
     On demande donc PCFShadowMap, ou VSMShadowMap pour les ombres très douces. */
  function configurer3d(THREE, renderer, lumiere, o) {
    o = o || {};
    var p = profil(o.qualite, o.appareil), etat = { profil: p.id, rendus: 0, demandes: 0, cadre: null, dernier: null, actif: p.carte > 0 };
    var sm = renderer.shadowMap;
    if (!etat.actif) { sm.enabled = false; lumiere.castShadow = false; }
    else {
      sm.enabled = true; sm.type = p.type === 'douce' ? THREE.VSMShadowMap : THREE.PCFShadowMap;
      lumiere.castShadow = true; lumiere.shadow.mapSize.set(p.carte, p.carte); lumiere.shadow.radius = p.rayon;
      if (p.type === 'douce') lumiere.shadow.blurSamples = 8;
      sm.autoUpdate = !(o.statique && p.maj === 'demande'); sm.needsUpdate = true;
    }
    function cadre(boite, dir) {
      if (!etat.actif || !boite) return null;
      var c = cadrer(boite, dir || etat.dernier || [.4, .8, .3], p.carte, o.marge, o.recul), cam = lumiere.shadow.camera;
      cam.left = -c.demi; cam.right = c.demi; cam.top = c.demi; cam.bottom = -c.demi; cam.near = c.pres; cam.far = c.loin; cam.updateProjectionMatrix();
      lumiere.position.set(c.position[0], c.position[1], c.position[2]); lumiere.target.position.set(c.cible[0], c.cible[1], c.cible[2]); lumiere.target.updateMatrixWorld();
      lumiere.shadow.bias = c.biais.bias; lumiere.shadow.normalBias = c.biais.normalBias;
      etat.cadre = c; return c;
    }
    var G = {
      profil: p, etat: function () { return { profil: etat.profil, actif: etat.actif, rendus: etat.rendus, demandes: etat.demandes, texel: etat.cadre ? etat.cadre.texel : null, memoire: memoire(p.carte) }; },
      /* à appeler quand la zone utile change (caméra qui suit le joueur) */
      cadrer: function (boite) { G._boite = boite || G._boite; var c = cadre(G._boite); if (c) G.demander(); return c; },
      /* à appeler quand l'heure change : la carte n'est refaite que si le soleil a bougé de plus de « seuil » degrés (1 par défaut) */
      soleil: function (s, seuil) {
        var d = s.direction, v = etat.dernier, ecart = v ? Math.acos(borne(scal(norme(d), norme(v)), -1, 1)) / RAD : 999;
        if (ecart < (seuil == null ? 1 : seuil)) return false;
        etat.dernier = d.slice(); lumiere.visible = s.elevation > 0; if (lumiere.intensity != null && o.intensite !== false) lumiere.intensity = (o.intensiteMax || 2.4) * lisse(-2, 14, s.elevation / RAD);
        if (G._boite) cadre(G._boite, d); else lumiere.position.set(d[0] * 40, d[1] * 40, d[2] * 40);
        G.demander(); return true;
      },
      /* quelque chose qui projette une ombre a bougé : refaire la carte à la prochaine image */
      demander: function () { etat.demandes++; if (etat.actif) { sm.needsUpdate = true; etat.rendus++; } },
      detruire: function () { sm.autoUpdate = true; }
    };
    G._boite = o.boite || null; if (G._boite) cadre(G._boite, o.direction);
    return G;
  }
  /* Ombre de contact 3D : un disque dégradé posé au sol. Remplace la carte d'ombres sur le profil « bas », et ancre les objets sur les autres. */
  function contact3d(THREE, o) {
    o = o || {};
    var doc = global.document, cv = doc.createElement('canvas'); cv.width = cv.height = 64;
    var c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 4, 32, 32, 32), t = o.teinte || teinte(50 * RAD);
    g.addColorStop(0, 'rgba(' + t.r + ',' + t.g + ',' + t.b + ',' + (o.force == null ? .5 : o.force) + ')'); g.addColorStop(1, 'rgba(' + t.r + ',' + t.g + ',' + t.b + ',0)');
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    var tex = new THREE.CanvasTexture(cv), mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    var m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); m.rotation.x = -Math.PI / 2; m.scale.setScalar(o.taille || 2); m.renderOrder = 1;
    m.userData.kwOmbre = true; m.userData.suivre = function (objet, sol) { var h = Math.max(0, objet.position.y - (sol || 0)), k = 1 / (1 + h / ((o.taille || 2) * .8)); m.position.set(objet.position.x, (sol || 0) + .02, objet.position.z); m.scale.setScalar((o.taille || 2) * (.55 + .45 * k)); mat.opacity = k; };
    return m;
  }

  /* ============ 6. Conseil pour la production ============ */
  function conseiller(jeu) {
    jeu = jeu || {};
    var p = profil(jeu.qualite, jeu.appareil), l = [];
    l.push(jeu.vue3d ? 'Jeu 3D : KwFX_OMBRES.configurer3d avec une boîte serrée autour de la zone jouée, statique: true si le décor ne bouge pas.' : 'Jeu 2D : une silhouette par type d\'objet (mise en cache), KwFX_OMBRES.portee à chaque image, contact sous tout ce qui touche le sol.');
    l.push('Profil conseillé ici : ' + p.id + '. ' + p.note);
    if (jeu.enfants) l.push('Public enfant : garder des ombres douces et claires (force sous 0,4), jamais de noir pur.');
    if (jeu.heure == null) l.push('Fixer une heure : une ombre sans heure ne raconte rien. 16 h 30 donne des ombres longues et chaudes, 12 h des ombres courtes et lisibles.');
    if (jeu.saute) l.push('Un personnage qui saute garde son ombre de contact au sol : c\'est elle qui dit où il va retomber.');
    l.push('Ne jamais empiler deux systèmes d\'ombres sur le même objet (carte d\'ombres et ombre portée 2D) : l\'ombre double se voit tout de suite.');
    return { profil: p.id, lignes: l, memoire: memoire(p.carte) };
  }

  var SAVOIR = {
    sujet: 'ombres : soleil, contact, portée, carte d\'ombres', version: VERSION, date: '2026-12-15', moduleNom: 'kwelafe-fx-ombres.js',
    resume: 'Gérer les ombres d\'un jeu sans y penser : position du soleil à La Réunion selon l\'heure et le jour, teinte et longueur de l\'ombre, ombre de contact et ombre portée en 2D à partir d\'une silhouette en cache, réglage serré de la carte d\'ombres en 3D (cadrage, biais, calage sur les texels) et recalcul seulement sur demande.',
    sources: ['three.js r187 : WebGLShadowMap, LightShadow (mapSize, bias, normalBias, radius), source jeux/commun/three.module.js du Studio', 'Formules courantes de position du soleil (déclinaison, angle horaire) : repère, à quelques degrés près', 'Diamètre apparent du soleil : environ 0,53°'],
    types: [
      { id: 'contact', nom: 'Ombre de contact', regle: 'Sous tout ce qui touche le sol. Rétrécit et pâlit quand l\'objet monte.' },
      { id: 'portee', nom: 'Ombre portée 2D', regle: 'Silhouette en cache, couchée à l\'opposé du soleil, une seule image dessinée par objet.' },
      { id: 'carte', nom: 'Carte d\'ombres 3D', regle: 'Cadrée au plus juste, biais réglé sur le texel, recalculée sur demande.' }
    ],
    regles: [
      'Une ombre n\'est jamais noire : elle prend le bleu du ciel à midi et un violet chaud au soir.',
      'Toute chose posée au sol a une ombre de contact, même sur le profil le plus bas : sans elle l\'objet flotte.',
      'La carte d\'ombres se cadre sur la zone jouée, pas sur le monde : une carte de 1024 bien cadrée bat une carte de 4096 tendue sur toute l\'île.',
      'Le biais suit la taille du texel : le recalculer à chaque nouveau cadrage.',
      'Décor immobile : la carte d\'ombres se calcule une fois, puis seulement quand un objet qui projette une ombre bouge ou que le soleil a tourné de plus d\'un degré.',
      'Le centre de la caméra d\'ombre se cale sur la grille des texels, sinon les bords d\'ombre tremblent quand la caméra suit le joueur.',
      'En 2D, la silhouette se dessine petite puis s\'agrandit : le flou est gratuit et marche sur tous les Safari.',
      'Fixer l\'heure du jeu avant de dessiner : la longueur et la teinte des ombres en découlent.',
      'Caméra qui suit un véhicule : cadrer la carte sur un pavé plus grand que l\'écran et ne la recadrer que lorsque le véhicule s\'approche du bord du pavé ; le véhicule garde une ombre de contact, il ne projette pas dans la carte.',
      'Terrain pentu : garder la boîte mince en hauteur (texel fin) et donner du recul à la caméra d\'ombre, pour ne pas perdre les objets situés plus haut.'
    ],
    pieges: [
      'three.js r187 a retiré PCFSoftShadowMap : le demander écrit un avertissement et retombe sur PCFShadowMap. Utiliser PCFShadowMap ou VSMShadowMap.',
      'ctx.filter (flou) n\'existe pas sur plusieurs Safari d\'iPhone et d\'iPad : ne pas compter dessus pour adoucir une ombre.',
      'La position du soleil est un repère (heure solaire, sans équation du temps) : ne pas l\'afficher comme une heure exacte de lever ou de coucher.',
      'Ne pas empiler carte d\'ombres et ombre portée 2D sur le même objet : ombre double.',
      'Le profil « auto » devine d\'après l\'appareil : il ne remplace pas une mesure sur iPhone ou iPad, qui n\'a pas été faite.',
      'La pénombre est grossie trois fois par défaut pour se voir sur petit écran : c\'est un choix d\'artiste, pas de la physique.',
      'Un matériau sans éclairage (MeshBasicMaterial, routes peintes) ne reçoit pas d\'ombre : poser par-dessus la même géométrie avec un ShadowMaterial.'
    ]
  };

  var API = { version: VERSION, latitude: LATITUDE_REUNION, soleil: soleil, teinte: teinte, longueur: longueur, penombre: penombre, profil: profil, profils: function () { return Object.keys(PROFILS).map(function (k) { return PROFILS[k]; }); },
    memoire: memoire, cadrer: cadrer, biais: biais, contact: contact, silhouette: silhouette, couchage: couchage, portee: portee, configurer3d: configurer3d, contact3d: contact3d, conseiller: conseiller,
    regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR };
  global.KwFX_OMBRES = API;
  if (global.KwFX) global.KwFX.ombres = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
