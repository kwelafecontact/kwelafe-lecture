/* KwFX Caméra 1.1 : le chef opérateur. La caméra et la mise en scène des jeux Kwélafé.
 *
 * Un jeu ne « pose » pas sa caméra : il choisit un PLAN, comme au cinéma (plan d'ensemble, plan moyen, gros plan, plongée, suivi,
 * travelling, grue...). Ce module calcule où se met la caméra et ce qu'elle regarde pour que le sujet soit à la bonne taille et au bon
 * endroit de l'image (la règle des tiers), en paysage comme en portrait. Il passe d'un plan à l'autre par une coupe ou un fondu, suit
 * le sujet sans à-coup, ne traverse pas le sol, et secoue l'image quand le jeu le demande.
 *
 * Deux parties. Le calcul est pur (il se teste sans navigateur) ; C.appliquer(camera) pose le résultat sur une caméra three.js.
 *
 *   const C = KwFX_CAMERA.creer({ sujet: () => ({ p: [x, y, z], r: 0.4, cap: angle }), sol: (x, z) => 0, aspect: largeur / hauteur });
 *   C.plan('suivi');                                  // ou 'ensemble', 'moyen', 'gros', 'plongee', 'contre', 'orbite', 'travelling', 'grue', 'compense', 'epaule', 'deux'
 *   C.maj(dt); C.appliquer(camera);                   // à chaque image, avant le rendu
 *   C.plan('gros', { vers: 'fondu', fondu: 1.2 });    // on change de plan en 1,2 seconde ; sans « vers », c'est une coupe
 *   C.secousse(0.5);                                  // un choc : la secousse vaut le carré du trauma et s'éteint toute seule
 *   C.sequence([{ plan: 'ensemble', duree: 4 }, { plan: 'grue', duree: 5, vers: 'fondu' }, { plan: 'suivi', duree: 6, vers: 'fondu' }], { boucle: true });
 *   C.etat(); C.cadre([x, y, z]); C.code();
 *
 *   v1.1 (29 déc. 2026), sans sujet à suivre :
 *   const J = KwFX_CAMERA.trajet([{ cible: [0, 2, 0], azimut: 30, elevation: 15, distance: 20, focale: 35 }, ...], { duree: 4 });   // des positions posées à la main, 4 s entre deux
 *   J.appliquer(camera, t);                           // la caméra passe par chacune, sans à-coup ; J.duree : la durée totale
 *   KwFX_CAMERA.parallele({ cible, azimut: 45, elevation: 30, hauteur: 18 }, aspect);   // la vue 2,5D : projection parallèle, à poser sur une OrthographicCamera (poserParallele)
 *
 * Unités : le mètre, la seconde, le degré pour les angles donnés par la personne. Y vers le haut. Le cap du sujet est un angle en radians :
 * 0 quand il regarde vers +Z, il grandit quand il tourne vers +X. La focale se compte comme sur un appareil 24 x 36 (convention de three.js).
 * Les tailles, les focales et les vitesses des plans sont des REPÈRES de mise en scène, pas des mesures. Mesuré dans Chromium seulement.
 * Non testé sur iPhone ni iPad.
 */
(function (global) {
  'use strict';
  var VERSION = '1.1', RAD = Math.PI / 180, PELLICULE = 35;
  function borne(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lisse(t) { t = borne(t, 0, 1); return t * t * (3 - 2 * t); }
  function mel(a, b, t) { return a + (b - a) * t; }
  function v3(a) { return [a[0], a[1], a[2]]; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function mul(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function long(a) { return Math.sqrt(dot(a, a)); }
  function norm(a) { var l = long(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function mel3(a, b, t) { return [mel(a[0], b[0], t), mel(a[1], b[1], t), mel(a[2], b[2], t)]; }

  /* ---- le ressort critique exact (Daniel Holden, « Spring-It-On », 2021) : stable pour tout dt ; celui de KwFX_UNREAL s'il est chargé ---- */
  function ressort(x, v, but, demiVie, dt) {
    var U = global.KwFX_UNREAL; if (U && U.ressort && U.ressort.critique) return U.ressort.critique(x, v, but, demiVie, dt);
    var y = (4 * 0.6931471805599453) / Math.max(demiVie, 1e-5) / 2, j0 = x - but, j1 = v + j0 * y, e = Math.exp(-y * dt);
    return [e * (j0 + j1 * dt) + but, e * (v - j1 * y * dt)];
  }
  /* ---- un bruit doux à une dimension, entre -1 et 1 : il continue d'une image à l'autre, à la différence d'un tirage au hasard ---- */
  function grain(i, g) { var x = Math.sin(i * 127.1 + g * 311.7) * 43758.5453123; return x - Math.floor(x); }
  function bruit(t, g) { var i = Math.floor(t), f = t - i, u = f * f * f * (f * (f * 6 - 15) + 10); return (mel(grain(i, g || 0), grain(i + 1, g || 0), u) * 2 - 1); }
  /* ---- un rail : une courbe de Catmull-Rom qui passe par ses points ; u de 0 à 1 ---- */
  function rail(points, u, ferme) {
    var n = points.length; if (n === 1) return v3(points[0]); var seg = ferme ? n : n - 1, x = borne(u, 0, 1) * seg, i = Math.min(seg - 1, Math.floor(x)), t = x - i;
    function P(k) { return ferme ? points[((k % n) + n) % n] : points[borne(k, 0, n - 1)]; }
    var a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), r = [0, 0, 0];
    for (var k = 0; k < 3; k++) r[k] = 0.5 * ((2 * b[k]) + (-a[k] + c[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * t * t * t);
    return r;
  }
  function longueurRail(points, ferme) { var l = 0, a = rail(points, 0, ferme), N = 64; for (var i = 1; i <= N; i++) { var b = rail(points, i / N, ferme); l += long(sub(b, a)); a = b; } return l; }

  /* ---- l'optique : focale d'un 24 x 36 (le grand côté de l'image vaut 35 mm, comme dans three.js), champ vertical en degrés ---- */
  var optique = {
    champ: function (focale, aspect) { aspect = aspect || 16 / 9; return 2 * Math.atan((PELLICULE / Math.max(aspect, 1)) / (2 * focale)) / RAD; },
    focale: function (champ, aspect) { aspect = aspect || 16 / 9; return (PELLICULE / Math.max(aspect, 1)) / (2 * Math.tan(champ * RAD / 2)); },
    tangentes: function (champ, aspect) { var tv = Math.tan(champ * RAD / 2); return [tv * (aspect || 16 / 9), tv]; },
    /* à quelle distance se mettre pour qu'un sujet de ce rayon occupe cette part du petit côté de l'image */
    distance: function (rayon, taille, champ, aspect) { var t = optique.tangentes(champ, aspect); return rayon / (Math.max(0.02, taille) * Math.min(t[0], t[1])); }
  };

  /* ---- la base de la caméra et la projection d'un point : [x, y] entre -1 et 1 dans l'image, z = distance devant la caméra ---- */
  function base(pose) {
    var f = norm(sub(pose.cible, pose.position)), haut = Math.abs(f[1]) > 0.9995 ? [0, 0, -1] : [0, 1, 0], r = norm(cross(f, haut)), u = cross(r, f), ro = pose.roulis || 0;
    if (ro) { var c = Math.cos(ro), s = Math.sin(ro), r2 = add(mul(r, c), mul(u, s)), u2 = add(mul(r, -s), mul(u, c)); r = r2; u = u2; }
    return { f: f, r: r, u: u };
  }
  function projeter(pose, point, aspect) {
    var B = base(pose), t = optique.tangentes(pose.fov, aspect || pose.aspect), v = sub(point, pose.position), z = dot(v, B.f);
    return [dot(v, B.r) / (z * t[0]), dot(v, B.u) / (z * t[1]), z];
  }
  /* ---- cadrer : la caméra est à « position » ; où doit-elle regarder pour que « sujet » tombe à la place voulue de l'image ? ---- */
  function viser(position, sujet, place, champ, aspect) {
    var t = optique.tangentes(champ, aspect), tx = (place ? place[0] : 0) * t[0], ty = (place ? place[1] : 0) * t[1], v = sub(sujet, position), d = long(v), f = norm(v), L = f, i, B, cx, cy;
    for (i = 0; i < 8; i++) { B = base({ position: position, cible: add(position, L) }); cx = dot(f, B.r) / dot(f, B.f); cy = dot(f, B.u) / dot(f, B.f); L = norm(add(L, add(mul(B.r, cx - tx), mul(B.u, cy - ty)))); }
    return add(position, mul(L, d));
  }
  /* le calcul complet d'un cadre fixe : sujet { p, r }, d'où on le regarde (azimut et élévation en degrés, autour du sujet), sa taille et sa place dans l'image */
  function cadrer(o) {
    var aspect = o.aspect || 16 / 9, champ = o.champ != null ? o.champ : optique.champ(o.focale || 35, aspect), A = (o.azimut || 0) * RAD + (o.cap || 0), e = (o.elevation == null ? 10 : o.elevation) * RAD;
    var d = o.distance != null ? o.distance : optique.distance(o.sujet.r || 0.5, o.taille == null ? 0.5 : o.taille, champ, aspect);
    var position = add(o.sujet.p, [Math.sin(A) * Math.cos(e) * d, Math.sin(e) * d, Math.cos(A) * Math.cos(e) * d]);
    return { position: position, cible: viser(position, o.sujet.p, o.place, champ, aspect), fov: champ, distance: d, aspect: aspect };
  }

  /* ---- les plans. Une caméra placée à la gauche du sujet (azimut positif) le voit regarder vers la gauche de l'image : il se range alors sur le tiers de droite,
     pour garder de l'air devant lui. Chaque plan dit où il veut la caméra ; taille : part du petit côté de l'image que prend le sujet ; place : où il tombe dans l'image
     (les tiers : -1/3 ou 1/3) ; azimut : d'où on le regarde, 0 = de face, 180 = de dos, compté depuis son cap ; souple : demi-vie du suivi, en secondes ---- */
  var T = 1 / 3;
  var PLANS = {
    ensemble: { nom: 'Plan d\'ensemble', phrase: 'On montre le lieu : le sujet est petit dans son décor. Pour ouvrir une scène ou situer l\'action.', focale: 24, taille: 0.16, place: [T, -T], azimut: 40, elevation: 16, derive: 4, monde: true, souple: 0.5, flou: 0 },
    moyen: { nom: 'Plan moyen', phrase: 'Le sujet en entier, avec un peu d\'air autour. Le plan de tous les jours.', focale: 35, taille: 0.46, place: [T, -0.1], azimut: 32, elevation: 8, souple: 0.3, flou: 0.25 },
    gros: { nom: 'Gros plan', phrase: 'Le sujet remplit l\'image, le fond devient flou. Pour un détail, une émotion, une récompense.', focale: 85, taille: 0.82, place: [T * 0.6, 0], azimut: 28, elevation: 4, souple: 0.22, flou: 1 },
    plongee: { nom: 'Plongée', phrase: 'La caméra regarde d\'en haut : on lit le terrain et les trajets. Pour un jeu de gestion ou un labyrinthe.', focale: 35, taille: 0.3, place: [0, 0], azimut: 0, elevation: 62, monde: true, souple: 0.35, flou: 0 },
    contre: { nom: 'Contre-plongée', phrase: 'La caméra est près du sol et regarde vers le haut : le sujet paraît grand. Pour une arrivée, un héros.', focale: 24, taille: 0.62, place: [0, -0.12], azimut: 24, elevation: -9, souple: 0.3, flou: 0.15 },
    suivi: { nom: 'Suivi', phrase: 'La caméra suit le sujet par derrière, avec un petit retard, et regarde un peu devant lui. Pour un jeu où l\'on se déplace.', focale: 28, taille: 0.3, place: [0, -0.22], azimut: 180, elevation: 17, souple: 0.28, retard: 0.16, avance: 0.5, flou: 0 },
    orbite: { nom: 'Tour du sujet', phrase: 'La caméra tourne doucement autour du sujet. Pour présenter un objet, une kaz, un personnage.', focale: 35, taille: 0.5, place: [0, -0.05], azimut: 0, elevation: 12, derive: 18, monde: true, souple: 0.3, flou: 0.2 },
    travelling: { nom: 'Travelling', phrase: 'La caméra glisse sur un rail, à côté du sujet, sans le quitter des yeux. Pour accompagner une marche.', focale: 40, taille: 0.4, place: [T, -0.08], cote: 1, elevation: 6, souple: 0.35, flou: 0.3 },
    grue: { nom: 'Grue', phrase: 'La caméra part du sol et s\'élève : le décor se découvre. Pour révéler un lieu ou finir une scène.', focale: 28, taille: 0.3, place: [0, -T], azimut: 20, bas: 0.5, haut: 7.5, duree: 7, souple: 0.4, flou: 0 },
    compense: { nom: 'Travelling compensé', phrase: 'La caméra recule pendant que la focale s\'allonge : le sujet garde sa taille, le fond se rapproche. Pour un moment de surprise.', focale: 20, versFocale: 90, taille: 0.5, place: [0, -0.05], azimut: 20, elevation: 5, duree: 5, souple: 0.2, flou: 0.4 },
    epaule: { nom: 'Caméra à l\'épaule', phrase: 'Un plan moyen qui respire et tremble un peu, comme tenu à la main. Pour une scène vivante, une poursuite.', focale: 35, taille: 0.44, place: [-T * 0.6, -0.08], azimut: -30, elevation: 7, souple: 0.26, retard: 0.1, main: 1, flou: 0.25 },
    deux: { nom: 'Deux sujets', phrase: 'Les deux sujets restent dans l\'image, la caméra garde toujours le même côté. Pour une rencontre, un dialogue.', focale: 35, taille: 0.74, place: [0, -0.08], elevation: 9, souple: 0.4, flou: 0.1 }
  };
  function plans() { return Object.keys(PLANS).map(function (k) { var P = PLANS[k], r = { id: k }; Object.keys(P).forEach(function (c) { r[c] = Array.isArray(P[c]) ? P[c].slice() : P[c]; }); return r; }); }

  /* ---- le chef opérateur ---- */
  function creer(o) {
    o = o || {};
    var R = { aspect: o.aspect || 16 / 9, sol: o.sol || null, garde: o.garde == null ? 0.3 : o.garde, tiers: o.tiers !== false, vitesse: 1, focale: null, main: 0, secousseMax: o.secousseMax == null ? 1 : o.secousseMax, retour: 1.15 };
    var sujetFn = o.sujet || function () { return { p: [0, 0.5, 0], r: 0.5, cap: 0 }; }, autreFn = o.autre || null, graine = o.graine == null ? 7 : o.graine;
    var nom = null, P = null, tPlan = 0, temps = 0, snap = true, pos = [0, 2, 6], cib = [0, 0, 0], fov = 40, vfov = 0, cote = 1, railS = null;
    var anc = [0, 0, 0], vanc = [0, 0, 0], rel = [0, 2, 6], vrel = [0, 0, 0], relC = [0, 0, 0], vrelC = [0, 0, 0];   /* l'ancre suit le sujet ; la caméra et son point de visée se rangent autour d'elle */
    var depart = null, tFondu = 0, dFondu = 0, trauma = 0, sortie = null, seq = null, iSeq = -1, tSeq = 0, mise = 5, capRef = 0;
    function sujet() { var s = sujetFn() || {}; return { p: v3(s.p || [0, 0, 0]), r: s.r || 0.5, cap: s.cap || 0, v: s.v ? v3(s.v) : null }; }
    function reglage(c) { return P && P[c] != null ? P[c] : undefined; }
    function focaleDe() { return R.focale || reglage('focale') || 35; }
    function auSol(p) { if (!R.sol) return p; var y = R.sol(p[0], p[2]); return p[1] < y + R.garde ? [p[0], y + R.garde, p[2]] : p; }
    /* ce que veut le plan, à cet instant : position, cible, champ */
    function voulu() {
      var s = sujet(), place = R.tiers ? (reglage('place') || [0, 0]) : [0, 0], f = focaleDe(), champ, u, A, e, d, position, autre, c, l, n, r;
      if (nom === 'compense') { u = lisse(tPlan * R.vitesse / (reglage('duree') || 5)); f = mel(focaleDe(), reglage('versFocale') || 90, u); }
      champ = optique.champ(f, R.aspect); mise = 0;
      if (nom === 'deux' && autreFn) {
        autre = autreFn() || {}; autre = { p: v3(autre.p || [2, 0, 0]), r: autre.r || 0.5 };
        c = mul(add(s.p, autre.p), 0.5); l = sub(autre.p, s.p); r = long(l) / 2 + Math.max(s.r, autre.r); n = norm([-l[2], 0, l[0]]); if (!long([l[0], 0, l[2]])) n = [0, 0, 1];
        e = (reglage('elevation') || 0) * RAD; d = optique.distance(r, reglage('taille'), champ, R.aspect);
        position = add(c, add(mul(n, cote * d * Math.cos(e)), [0, Math.sin(e) * d, 0]));   /* toujours du même côté de la ligne qui joint les deux sujets */
        position = auSol(position); return { position: position, cible: viser(position, c, place, champ, R.aspect), fov: champ, sujet: c, rayon: r };
      }
      d = optique.distance(s.r, reglage('taille') || 0.5, champ, R.aspect);
      if (nom === 'travelling') {
        var pts = reglage('rail'), ferme = !!reglage('ferme');
        if (!pts) { var lat = [Math.cos(capRef) * cote, 0, -Math.sin(capRef) * cote], av = [Math.sin(capRef), 0, Math.cos(capRef)], h = Math.max(0.4, s.p[1] + Math.tan((reglage('elevation') || 0) * RAD) * d), o0 = add(railS.origine, mul(lat, d)); pts = [add(o0, mul(av, -40)), add(o0, mul(av, 40))]; pts[0][1] = pts[1][1] = h; }
        /* la caméra reste à la hauteur du sujet sur son rail : on cherche le point du rail le plus proche de lui */
        var meilleur = 0, dm = 1e30, k, q, dd, pas = 1 / 48, centre = 0.5, tour; for (tour = 0; tour < 4; tour++) { var c0 = centre; for (k = -24; k <= 24; k++) { var uu = borne(c0 + k * pas, 0, 1); q = rail(pts, uu, ferme); dd = long(sub([q[0], 0, q[2]], [s.p[0], 0, s.p[2]])); if (dd < dm) { dm = dd; meilleur = uu; } } centre = meilleur; pas /= 12; }
        railS.u = meilleur; position = auSol(rail(pts, meilleur, ferme));
        return { position: position, cible: viser(position, s.p, place, champ, R.aspect), fov: champ, sujet: s.p, rayon: s.r };
      }
      A = (reglage('monde') ? 0 : s.cap) + ((reglage('azimut') || 0) + (reglage('derive') || 0) * tPlan * R.vitesse) * RAD; e = (reglage('elevation') == null ? 10 : reglage('elevation')) * RAD;
      if (nom === 'grue') { u = lisse(tPlan * R.vitesse / (reglage('duree') || 7)); var hz = Math.max(d * 0.9, 2), hy = mel(reglage('bas'), reglage('haut'), u); position = add(s.p, [Math.sin(A) * hz, hy - s.p[1] + (R.sol ? R.sol(s.p[0], s.p[2]) : 0), Math.cos(A) * hz]); }
      else position = add(s.p, [Math.sin(A) * Math.cos(e) * d, Math.sin(e) * d, Math.cos(A) * Math.cos(e) * d]);
      position = auSol(position);
      var vise = s.p; if (reglage('avance') && s.v) vise = add(s.p, mul(s.v, reglage('avance')));   /* le suivi regarde un peu devant le sujet */
      return { position: position, cible: viser(position, vise, place, champ, R.aspect), fov: champ, sujet: s.p, rayon: s.r };
    }
    var C = {
      /* choisir un plan. o.vers : 'coupe' (par défaut) ou 'fondu' ; o.fondu : durée du fondu ; les autres clés remplacent les réglages du plan */
      plan: function (n, opt) {
        if (!PLANS[n]) return C; opt = opt || {};
        var s = sujet(), a; if (opt.vers === 'fondu' && sortie) { depart = { position: v3(sortie.position), cible: v3(sortie.cible), fov: sortie.fov }; dFondu = opt.fondu == null ? 1.2 : Math.max(0.05, opt.fondu); tFondu = 0; } else { depart = null; dFondu = 0; }
        nom = n; P = {}; Object.keys(PLANS[n]).forEach(function (k) { P[k] = PLANS[n][k]; }); Object.keys(opt).forEach(function (k) { if (k !== 'vers' && k !== 'fondu') P[k] = opt[k]; });
        tPlan = 0; snap = true; capRef = s.cap; railS = { origine: v3(s.p), u: 0.5 };
        if (n === 'travelling') cote = P.cote >= 0 ? 1 : -1;
        if (n === 'deux' && autreFn && sortie) { a = autreFn(); if (a && a.p) { var l = sub(a.p, s.p), nn = [-l[2], 0, l[0]], c = mul(add(s.p, a.p), 0.5); cote = dot(sub(sortie.position, c), nn) >= 0 ? 1 : -1; } }   /* la caméra reste du côté où elle était : la règle des 180 degrés */
        else if (n === 'deux') cote = 1;
        return C;
      },
      sujet: function (f) { sujetFn = f; return C; },
      autre: function (f) { autreFn = f; return C; },
      regler: function (r) { r = r || {}; ['aspect', 'sol', 'garde', 'tiers', 'vitesse', 'focale', 'main', 'secousseMax', 'retour'].forEach(function (k) { if (r[k] !== undefined) R[k] = r[k]; }); return C; },
      /* un choc : le trauma monte (0 à 1), la secousse vaut son carré et retombe toute seule (Squirrel Eiserloh, GDC 2016) */
      secousse: function (f) { trauma = borne(trauma + (f == null ? 0.5 : f), 0, R.secousseMax); return C; },
      /* une suite de plans : [{ plan, duree, vers, fondu, ...réglages }], { boucle } ; sequence(null) rend la main */
      sequence: function (liste, opt) { if (!liste || !liste.length) { seq = null; iSeq = -1; return C; } seq = { liste: liste, boucle: !opt || opt.boucle !== false }; iSeq = 0; tSeq = 0; C.plan(liste[0].plan, liste[0]); if (!sortie) { depart = null; dFondu = 0; } return C; },
      maj: function (dt, aspect) {
        dt = Math.max(0, Math.min(dt || 0, 0.25)); if (aspect) R.aspect = aspect; if (!nom) C.plan('moyen');
        if (seq) { tSeq += dt; var et = seq.liste[iSeq]; if (tSeq >= (et.duree || 4)) { if (iSeq + 1 < seq.liste.length || seq.boucle) { iSeq = (iSeq + 1) % seq.liste.length; tSeq = 0; C.plan(seq.liste[iSeq].plan, seq.liste[iSeq]); } else { seq = null; iSeq = -1; } } }
        temps += dt; tPlan += dt;
        var V = voulu(), d = reglage('souple') || 0.3, dr = reglage('retard') == null ? 0.06 : reglage('retard'), k, r, bp = sub(V.position, V.sujet), bc = sub(V.cible, V.sujet);
        /* l'ancre colle au sujet (avec le petit retard du plan) : la caméra l'accompagne sans traîner ; autour d'elle, la place de la caméra change en douceur */
        if (snap) { anc = v3(V.sujet); vanc = [0, 0, 0]; rel = bp; vrel = [0, 0, 0]; relC = bc; vrelC = [0, 0, 0]; fov = V.fov; vfov = 0; snap = false; }
        else { for (k = 0; k < 3; k++) { r = ressort(anc[k], vanc[k], V.sujet[k], Math.max(dr, 1e-3), dt); anc[k] = r[0]; vanc[k] = r[1]; r = ressort(rel[k], vrel[k], bp[k], d, dt); rel[k] = r[0]; vrel[k] = r[1]; r = ressort(relC[k], vrelC[k], bc[k], d * 0.8, dt); relC[k] = r[0]; vrelC[k] = r[1]; } r = ressort(fov, vfov, V.fov, 0.12, dt); fov = r[0]; vfov = r[1]; }
        pos = auSol(add(anc, rel)); cib = add(anc, relC);
        var S = { position: v3(pos), cible: v3(cib), fov: fov }, u = null;
        if (depart) { tFondu += dt; u = lisse(tFondu / dFondu); S = { position: mel3(depart.position, pos, u), cible: mel3(depart.cible, cib, u), fov: mel(depart.fov, fov, u) }; if (tFondu >= dFondu) { depart = null; u = null; } }
        /* la main qui tient la caméra, et la secousse : des rotations et un petit déplacement tirés d'un bruit doux */
        trauma = Math.max(0, trauma - R.retour * dt);
        /* les écarts se comptent en parts de l'image (et non en degrés) : la secousse a la même force en paysage, en portrait, au grand angle et au téléobjectif */
        var main = Math.max(R.main, reglage('main') || 0), sec = trauma * trauma, tg = optique.tangentes(S.fov, R.aspect), ex = 0, ey = 0, roulis = 0, dx = 0, dy = 0;
        if (main > 0) { ex += 0.011 * main * bruit(temps * 0.9, graine + 1); ey += 0.011 * main * bruit(temps * 1.1, graine + 2); roulis += 0.2 * RAD * main * bruit(temps * 0.7, graine + 3); dx += 0.02 * main * bruit(temps * 0.6, graine + 4); dy += 0.016 * main * (bruit(temps * 0.8, graine + 5) + 0.6 * Math.sin(temps * 1.7)); }
        if (sec > 0) { ex += 0.045 * sec * bruit(temps * 11, graine + 11); ey += 0.045 * sec * bruit(temps * 11, graine + 12); roulis += 1.4 * RAD * sec * bruit(temps * 11, graine + 13); dx += 0.04 * sec * bruit(temps * 9, graine + 14); dy += 0.04 * sec * bruit(temps * 9, graine + 15); }
        if (ex || ey || dx || dy) { var B = base(S), dist = long(sub(S.cible, S.position)); S.position = add(S.position, add(mul(B.r, dx), mul(B.u, dy))); S.position = auSol(S.position); S.cible = add(S.position, mul(norm(add(B.f, add(mul(B.r, ex * tg[0]), mul(B.u, ey * tg[1])))), dist)); }
        mise = long(sub(V.sujet, S.position));
        sortie = { position: S.position, cible: S.cible, fov: S.fov, roulis: roulis, aspect: R.aspect, focale: optique.focale(S.fov, R.aspect), mise: mise, flou: reglage('flou') || 0, plan: nom, t: tPlan, fondu: u, sujet: V.sujet, rayon: V.rayon, trauma: trauma, secousse: sec };
        return sortie;
      },
      pose: function () { return sortie; },
      /* où tombe un point dans l'image : [x, y] entre -1 et 1, z = distance devant la caméra */
      cadre: function (point) { return sortie ? projeter(sortie, point, R.aspect) : null; },
      /* pose le résultat sur une caméra three.js (PerspectiveCamera) */
      appliquer: function (camera) {
        if (!sortie || !camera) return C; camera.position.set(sortie.position[0], sortie.position[1], sortie.position[2]); camera.up.set(0, 1, 0); camera.lookAt(sortie.cible[0], sortie.cible[1], sortie.cible[2]);
        if (sortie.roulis && camera.rotateZ) camera.rotateZ(sortie.roulis);
        if (camera.isPerspectiveCamera && Math.abs(camera.fov - sortie.fov) > 1e-4) { camera.fov = sortie.fov; camera.updateProjectionMatrix(); }
        return C;
      },
      etat: function () { return { version: VERSION, plan: nom, nom: nom ? PLANS[nom].nom : null, t: tPlan, aspect: R.aspect, tiers: R.tiers, focale: sortie ? sortie.focale : null, fov: sortie ? sortie.fov : null, mise: sortie ? sortie.mise : null, flou: sortie ? sortie.flou : 0, fondu: sortie ? sortie.fondu : null, trauma: trauma, main: Math.max(R.main, reglage('main') || 0), cote: cote, etape: seq ? iSeq : null, sequence: !!seq, position: sortie ? v3(sortie.position) : null, cible: sortie ? v3(sortie.cible) : null }; },
      code: function () {
        var l = ['// kwelafe-fx-camera.js chargé (option « camera » du Cœur)', 'const C = KwFX_CAMERA.creer({ sujet: () => ({ p: [x, y, z], r: rayon, cap: angle }), sol: (x, z) => 0 });'];
        if (seq) l.push('C.sequence([' + seq.liste.map(function (e) { return '{ plan: \'' + e.plan + '\', duree: ' + (e.duree || 4) + (e.vers ? ', vers: \'' + e.vers + '\'' : '') + ' }'; }).join(', ') + ']' + (seq.boucle ? '' : ', { boucle: false }') + ');');
        else l.push('C.plan(\'' + (nom || 'moyen') + '\');' + (nom ? '   // ' + PLANS[nom].nom : ''));
        var r = []; if (R.focale) r.push('focale: ' + Math.round(R.focale)); if (!R.tiers) r.push('tiers: false'); if (R.main) r.push('main: ' + Math.round(R.main * 100) / 100); if (r.length) l.push('C.regler({ ' + r.join(', ') + ' });');
        l.push('// dans la boucle du jeu, avant le rendu :', 'C.maj(dt, camera.aspect); C.appliquer(camera);', '// un choc dans le jeu : C.secousse(0.5);   un autre plan, en fondu : C.plan(\'gros\', { vers: \'fondu\' });'); return l.join('\n');
      }
    };
    if (o.plan) C.plan(o.plan);
    return C;
  }

  /* ---- v1.1 : une position libre autour d'une cible. azimut et élévation en degrés, distance en mètres, focale d'un 24 x 36 ---- */
  function position(q) { var A = (q.azimut || 0) * RAD, e = (q.elevation || 0) * RAD, d = q.distance == null ? 10 : q.distance; return add(q.cible || [0, 0, 0], [Math.sin(A) * Math.cos(e) * d, Math.sin(e) * d, Math.cos(A) * Math.cos(e) * d]); }
  function chiffres(q) { var c = q.cible || [0, 0, 0]; return [c[0], c[1], c[2], q.azimut || 0, q.elevation == null ? 15 : q.elevation, Math.log(Math.max(0.05, q.distance == null ? 10 : q.distance)), Math.log(q.focale || 35)]; }
  /* une cubique d'Hermite entre deux valeurs ; la pente s'annule aux extrémités et à chaque retour en arrière (Fritsch et Carlson) : la caméra ne dépasse jamais une position posée */
  function pente(a, b, c) { var u = b - a, v = c - b; return u * v <= 0 ? 0 : 2 * u * v / (u + v); }
  /* un trajet : la caméra passe par toutes les positions, une toutes les « duree » secondes ; boucle : elle revient à la première.
     L'azimut n'est pas ramené entre 0 et 360 : poser 0 puis 360 fait un tour complet. */
  function trajet(liste, o) {
    o = o || {}; var L = (liste || []).map(chiffres), d = Math.max(0.1, o.duree || 4), n = L.length, seg = o.boucle ? n : Math.max(0, n - 1), total = seg * d, a0 = o.boucle && n ? Math.round((L[n - 1][3] - L[0][3]) / 360) * 360 : 0;
    function P(i, k) { if (!o.boucle) return L[borne(i, 0, n - 1)][k]; var j = ((i % n) + n) % n, tour = Math.floor(i / n); return L[j][k] + (k === 3 ? tour * a0 : 0); }
    function a(t) {
      if (!n) return null; if (!seg) { t = 0; } else if (o.boucle) t = ((t % total) + total) % total; else t = borne(t, 0, total);
      var i = seg ? Math.min(seg - 1, Math.floor(t / d)) : 0, u = seg ? t / d - i : 0, u2 = u * u, u3 = u2 * u, v = [], k, m0, m1;
      for (k = 0; k < 7; k++) { m0 = !o.boucle && i === 0 ? 0 : pente(P(i - 1, k), P(i, k), P(i + 1, k)); m1 = !o.boucle && i === seg - 1 ? 0 : pente(P(i, k), P(i + 1, k), P(i + 2, k)); v[k] = (2 * u3 - 3 * u2 + 1) * P(i, k) + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * P(i + 1, k) + (u3 - u2) * m1; }
      return { cible: [v[0], v[1], v[2]], azimut: v[3], elevation: v[4], distance: Math.exp(v[5]), focale: Math.exp(v[6]), etape: i };
    }
    var J = { duree: total, positions: n, a: a, pose: function (t, aspect) { var q = a(t); if (!q) return null; var p = position(q); if (o.sol) { var y = o.sol(p[0], p[2]) + (o.garde == null ? 0.3 : o.garde); if (p[1] < y) p[1] = y; } return { position: p, cible: q.cible, fov: optique.champ(q.focale, aspect), focale: q.focale, mise: q.distance, etape: q.etape }; },
      appliquer: function (camera, t) { var e = J.pose(t, camera.aspect); if (e) { camera.position.set(e.position[0], e.position[1], e.position[2]); camera.up.set(0, 1, 0); camera.lookAt(e.cible[0], e.cible[1], e.cible[2]); if (Math.abs(camera.fov - e.fov) > 1e-4) { camera.fov = e.fov; camera.updateProjectionMatrix(); } } return e; } };
    return J;
  }
  /* la vue 2,5D : une projection parallèle, sans fuite. hauteur : mètres de décor visibles de haut en bas (sur le petit côté en portrait). élévation 30 : le losange deux pour un des jeux isométriques */
  function parallele(o, aspect) {
    o = o || {}; aspect = aspect || 16 / 9; var h = (o.hauteur || 20) / 2, k = Math.max(1, 1 / aspect), recul = o.recul || h * 8 + 40, q = { cible: o.cible || [0, 0, 0], azimut: o.azimut == null ? 45 : o.azimut, elevation: o.elevation == null ? 30 : o.elevation, distance: recul };
    return { position: position(q), cible: v3(q.cible), left: -h * k * aspect, right: h * k * aspect, top: h * k, bottom: -h * k, near: 0.1, far: recul * 2.5 + 200 };
  }
  function poserParallele(camera, o, aspect) { var e = parallele(o, aspect); ['left', 'right', 'top', 'bottom', 'near', 'far'].forEach(function (k) { camera[k] = e[k]; }); camera.position.set(e.position[0], e.position[1], e.position[2]); camera.up.set(0, 1, 0); camera.lookAt(e.cible[0], e.cible[1], e.cible[2]); camera.updateProjectionMatrix(); return e; }

  var SAVOIR = {
    sujet: 'caméra et mise en scène : plans, cadrage, mouvements, secousse', version: VERSION, date: '2026-12-22', moduleNom: 'kwelafe-fx-camera.js',
    resume: 'Le chef opérateur des jeux three.js. Le jeu choisit un plan (ensemble, moyen, gros plan, plongée, contre-plongée, suivi, tour du sujet, travelling, grue, travelling compensé, caméra à l\'épaule, deux sujets) ; le module calcule la place de la caméra et ce qu\'elle regarde pour que le sujet ait la bonne taille et tombe sur un tiers de l\'image, en paysage comme en portrait. Coupe ou fondu entre deux plans, suivi par ressort critique, garde au sol, secousse par trauma, suite de plans.',
    quand: ['placer ou déplacer la caméra d\'un jeu 3D', 'cadrer un sujet en paysage et en portrait', 'passer d\'une vue à une autre', 'faire un trajet de caméra par des positions posées à la main', 'montrer un jeu en 2,5D (vue isométrique)', 'ouvrir un jeu par une petite scène', 'secouer l\'image après un choc'],
    regles: [
      'On choisit un plan pour ce qu\'il raconte : l\'ensemble situe, le moyen montre, le gros plan fait ressentir. Ne pas changer de plan sans raison.',
      'Le sujet se place sur un tiers de l\'image, avec de l\'air devant lui, pas au centre : s\'il regarde vers la gauche de l\'image, il se range sur le tiers de droite. En plongée et en suivi, il reste dans l\'axe.',
      'La taille du sujet se règle sur le petit côté de l\'image : le même plan tient alors en paysage et en portrait. Donner le vrai rapport de l\'écran à C.maj(dt, aspect).',
      'L\'horizon reste droit. Pas de roulis voulu, pas de rotation rapide : sur un téléphone tenu près des yeux, cela donne le mal de mer.',
      'Une coupe pour changer de lieu ou de moment, un fondu pour rester dans la même action. Jamais deux fondus à la suite en moins de deux secondes.',
      'La secousse est une réponse à un choc du jeu, jamais un décor permanent. Elle vaut le carré du trauma : un petit choc se voit à peine, un gros se sent. 0,3 au plus chez les 3 à 6 ans.',
      'Avec deux sujets, la caméra garde toujours le même côté de la ligne qui les joint (la règle des 180 degrés), sinon ils semblent échanger leurs places.',
      'La caméra ne passe jamais sous le sol : donner sol(x, z) au module. Elle ne traverse pas non plus les murs : le module ne le sait pas, c\'est au jeu de choisir des plans dégagés.',
      'Le travelling compensé et la caméra à l\'épaule sont des effets forts : une fois, à un moment qui compte. Pas chez les 3 à 6 ans.',
      'La mise au point suit le sujet : donner C.pose().mise et C.pose().flou à la chaîne de rendu (profondeur de champ) pour le gros plan.',
      'C.maj(dt) puis C.appliquer(camera) juste avant le rendu, une seule fois par image, après le déplacement du sujet.',
      'Trajet libre (v1.1) : trois à cinq positions suffisent, trois à six secondes entre deux ; la caméra ralentit au départ et à l\'arrivée, et ne dépasse jamais une position posée.',
      'Vue 2,5D (v1.1) : projection parallèle, azimut 45 et élévation 30 pour le losange deux pour un. Mettre la chaîne de rendu en pause : ses effets de profondeur sont écrits pour une perspective.'
    ],
    sources: ['Squirrel Eiserloh, « Math for Game Programmers: Juicing Your Cameras With Math », GDC 2016 : le trauma, la secousse au carré, le bruit doux à la place du hasard.', 'John Nesky, « 50 Game Camera Mistakes », GDC 2014 (la caméra du jeu Journey) : une caméra se remarque surtout quand elle rate ; demander aux personnes qui essaient le jeu s\'il leur donne mal au cœur.', 'Unity Cinemachine (documentation) : caméras virtuelles, coupe ou fondu entre deux caméras, zone morte et zone douce, cadrage d\'un groupe. Principes seulement, aucun code repris.', 'Daniel Holden, « Spring-It-On », 2021 : le ressort critique exact (déjà dans KwFX Unreal).', 'three.js (documentation) : PerspectiveCamera, setFocalLength, filmGauge de 35 mm.', 'Grammaire du cinéma : échelle des plans, règle des tiers, règle des 180 degrés, travelling compensé.', 'Tailles, focales, angles et vitesses des plans : repères de mise en scène.'],
    limites: ['La caméra ne voit pas les murs ni les arbres : aucun test d\'obstacle entre elle et le sujet, seulement la garde au sol.', 'Un seul sujet à la fois, ou deux : pas de groupe.', 'Le fondu mélange deux positions en ligne droite : entre deux plans opposés, la caméra peut passer près du sujet.', 'La profondeur de champ n\'est pas faite ici : le module donne la distance de mise au point, la chaîne de rendu fait le flou.', 'Tailles, focales et vitesses sont des repères, pas des mesures.', 'Mesuré dans Chromium seulement.', 'Non testé sur iPhone ni iPad.', 'Aucun jeu branché.']
  };
  var API = { version: VERSION, plans: plans, optique: optique, cadrer: cadrer, viser: viser, projeter: projeter, rail: rail, position: position, trajet: trajet, parallele: parallele, poserParallele: poserParallele, longueurRail: longueurRail, ressort: ressort, bruit: bruit, creer: creer, regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR };
  global.KwFX_CAMERA = API;
  if (global.KwFX_SAVOIRS) global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
