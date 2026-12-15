/*!
 * KwFX Studios v1.0 : 100 techniques de grands studios, rejouables à l'écran (12 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Décision de KWélafé : améliorer KwFX avec 100 améliorations inspirées des plus grands studios de production et les ajouter au
 * Directeur d'effets. Ce module range ces 100 techniques en 10 familles. Chacune est une recette : un nom, l'inspiration (pratique
 * décrite publiquement, jamais du code ni des ressources d'un studio), le réglage chiffré, une idée d'usage à La Réunion et une
 * démonstration dessinée par code sur un canevas, avec ou sans la technique.
 *
 *   KwFX_STUDIOS.liste                           // les 100 fiches { id, fam, n, src, quoi, pei, demo }
 *   KwFX_STUDIOS.familles                        // les 10 familles { id, n, studios, resume }
 *   KwFX_STUDIOS.par(id)                         // une fiche
 *   KwFX_STUDIOS.rendre(canvas, t, ids, k, opt)  // dessine la scène d'essai à l'instant t (0 à duree) avec les techniques ids (tableau), intensité k
 *   KwFX_STUDIOS.duree                           // durée de la boucle de démonstration, en secondes
 *   KwFX_STUDIOS.conseiller({ type, public, mode })  // { ids, texte } : quelles techniques prendre pour ce type de jeu
 *   KwFX_STUDIOS.fiche(ids)                      // texte prêt à copier (techniques, réglages, idées péi)
 *   KwFX_STUDIOS.maths                           // les petites fonctions réutilisables dans un jeu (tremblement, arrêt sur impact, ressort…)
 *   KwFX_STUDIOS.verifier()                      // contrôle interne : 100 fiches, 10 familles, aucun doublon, aucun tiret long
 *
 * Honnêteté : ce sont des démonstrations sur une scène d'essai, pas des effets branchés dans un jeu. Les techniques de la famille
 * « Contrôle » sont montrées par des schémas animés (le réglage invisible ne se voit pas autrement). Rien n'a été mesuré sur
 * iPhone ni iPad. Aucune récompense cachée, aucune voix, aucun minuteur culpabilisant.
 */
(function (global) {
  'use strict';
  if (global.KwFX_STUDIOS) return;
  var VERSION = '1.0', DUREE = 3.2, T = { saut: 0.35, impact: 1.05, rec: 1.45 };
  var LISTE = [], PAR = {};

  /* ---------- petites maths réutilisables (testées en Node) ---------- */
  function cl(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lis(x) { x = cl(x, 0, 1); return x * x * (3 - 2 * x); }
  function env(a, d) { return (a < 0 || a > d) ? 0 : Math.pow(1 - a / d, 2); }
  function sinus(a, f, d) { return (a < 0 || a > d) ? 0 : Math.sin(a * f * 6.2832) * Math.pow(1 - a / d, 2); }
  function ressort(a, k, d) { return a <= 0 ? 0 : 1 - Math.exp(-d * a) * Math.cos(k * a); }
  function rnd(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function arret(t, ti, d) { return t < ti ? t : (t < ti + d ? ti : t - d); }
  function ralenti(t, ti, d, r) { var a = t - ti; return a < 0 ? t : (a < d ? ti + a * r : ti + d * r + (a - d)); }
  var MATHS = { cl: cl, lis: lis, env: env, sinus: sinus, ressort: ressort, rnd: rnd, arretSurImpact: arret, ralenti: ralenti,
    tremblement: function (age, amp, dur, freq) { return sinus(age, freq || 18, dur || 0.3) * amp; } };

  /* ---------- dessin ---------- */
  var cache = {};
  function tmp(nom, w, h) {
    if (typeof document === 'undefined') return null;
    var o = cache[nom] || (cache[nom] = document.createElement('canvas'));
    if (o.width !== w || o.height !== h) { o.width = w; o.height = h; }
    return o;
  }
  function flou(pane, f) {
    var w = Math.max(8, (pane.width / f) | 0), h = Math.max(8, (pane.height / f) | 0), o = tmp('flou', w, h);
    if (!o) return null;
    var oc = o.getContext('2d'); oc.clearRect(0, 0, w, h); oc.imageSmoothingEnabled = true; oc.drawImage(pane, 0, 0, w, h); return o;
  }
  function chemin(t, s) {
    var u = s.u, x0 = s.W / 2 - 3.4 * u, x1 = s.W / 2 - 1.05 * u;
    if (t < T.saut) return { x: x0, y: 0, air: 0, p: 0 };
    if (t >= T.impact) return { x: x1, y: 0, air: 0, p: 1 };
    var p = (t - T.saut) / (T.impact - T.saut);
    return { x: x0 + (x1 - x0) * p, y: -4 * p * (1 - p) * 2.1 * u, air: 1, p: p };
  }
  function letchi(c, R, flash, glow, contour) {
    var g = c.createRadialGradient(-R * .3, -R * .35, R * .1, 0, 0, R);
    g.addColorStop(0, '#f2616b'); g.addColorStop(.55, '#d62839'); g.addColorStop(1, '#8f0f1c');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, 6.2832); c.fill();
    c.fillStyle = 'rgba(90,8,16,.45)';
    for (var i = 0; i < 9; i++) { var a = i * 2.4, d = R * (.25 + .5 * ((i * 37) % 10) / 10); c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, R * .07, 0, 6.2832); c.fill(); }
    c.fillStyle = '#3f8f3a'; c.beginPath(); c.ellipse(R * .1, -R * .98, R * .3, R * .14, -.5, 0, 6.2832); c.fill();
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-R * .35, -R * .4, R * .2, R * .11, -.7, 0, 6.2832); c.fill();
    if (contour) { c.lineWidth = contour; c.strokeStyle = '#2a0b10'; c.beginPath(); c.arc(0, 0, R, 0, 6.2832); c.stroke(); }
    if (glow) { c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,170,120,' + (.35 * glow) + ')'; c.beginPath(); c.arc(0, 0, R * 1.35, 0, 6.2832); c.fill(); c.globalCompositeOperation = 'source-over'; }
    if (flash) { c.fillStyle = 'rgba(255,255,255,' + cl(flash, 0, 1) + ')'; c.beginPath(); c.arc(0, 0, R, 0, 6.2832); c.fill(); }
  }
  function coco(c, R, flash, contour) {
    var g = c.createRadialGradient(-R * .3, -R * .3, R * .1, 0, 0, R);
    g.addColorStop(0, '#9a6b3d'); g.addColorStop(1, '#4a2e17');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, 6.2832); c.fill();
    c.fillStyle = '#25150a'; [[-.25, -.15], [.15, -.3], [.0, .05]].forEach(function (p) { c.beginPath(); c.arc(p[0] * R, p[1] * R, R * .1, 0, 6.2832); c.fill(); });
    if (contour) { c.lineWidth = contour; c.strokeStyle = '#1a0d05'; c.beginPath(); c.arc(0, 0, R, 0, 6.2832); c.stroke(); }
    if (flash) { c.fillStyle = 'rgba(255,255,255,' + cl(flash, 0, 1) + ')'; c.beginPath(); c.arc(0, 0, R, 0, 6.2832); c.fill(); }
  }
  function pt(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, Math.max(.3, r), 0, 6.2832); c.fill(); }
  function etoile(c, x, y, R, rot, col) {
    c.save(); c.translate(x, y); c.rotate(rot || 0); c.fillStyle = col; c.beginPath();
    for (var i = 0; i < 10; i++) { var r = i % 2 ? R * .45 : R, a = -1.5708 + i * .6283; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    c.closePath(); c.fill(); c.restore();
  }
  function texte(c, s, str, x, y, taille, col, contour, align) {
    c.save(); c.font = '900 ' + Math.round(taille) + 'px ui-rounded,system-ui,sans-serif'; c.textAlign = align || 'center'; c.textBaseline = 'middle';
    if (contour) { c.lineJoin = 'round'; c.lineWidth = Math.max(2, taille * .16); c.strokeStyle = contour; c.strokeText(str, x, y); }
    c.fillStyle = col || '#fff8ec'; c.fillText(str, x, y); c.restore();
  }
  function bouton(c, s, x, y, w, h, lib, etat) {
    var dy = etat === 2 ? h * .08 : 0, hue = etat === 1 ? '#ffe28a' : '#ffd35a';
    c.fillStyle = '#b48a1c'; rr(c, x, y + h * .1, w, h, h * .3); c.fill();
    c.fillStyle = etat === 2 ? '#e7b83c' : hue; rr(c, x, y + dy, w, h, h * .3); c.fill();
    texte(c, s, lib, x + w / 2, y + dy + h * .52, h * .42, '#3a2a05');
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  /* ---------- l'état de la scène à l'instant t ---------- */
  function etat(t, W, H, k) {
    var u = Math.min(W / 12, H / 7), s = { W: W, H: H, u: u, G: H * .72, t: t, k: k, ai: t - T.impact, as: t - T.saut, ar: t - T.rec, T: T,
      cam: { x: 0, y: 0, z: 1, r: 0 }, par: 0,
      h: { dx: 0, dy: 0, sx: 1, sy: 1, r: 0, a: 1, flash: 0, glow: 0, out: 0, caché: false },
      c: { dx: 0, dy: 0, sx: 1, sy: 1, r: 0, flash: 0, out: 0 },
      post: { vig: 0, bloom: 0, chroma: 0, grain: 0, tint: null, dof: 0, bars: 0, spot: null, sat: 1 },
      ciel: 0, nuit: 0, b: [], m: [], o: [], p: [], ui: [], base: null };
    s.base = chemin(t, s); s.R = .62 * u; s.RC = .7 * u;
    s.hx = s.base.x; s.hy = s.G - s.R + s.base.y; s.cx = s.W / 2 + .33 * u; s.cy = s.G - s.RC;
    s.ix = s.W / 2 - .3 * u; s.iy = s.G - .75 * u;
    if (s.ai > 0) s.c.dx = .7 * u * (1 - Math.exp(-s.ai * 6));   /* réaction de base : le coco roule un peu après le coup */
    return s;
  }
  function fond(c, s) {
    var W = s.W, H = s.H, u = s.u, par = s.par, n = s.nuit;
    var g = c.createLinearGradient(0, 0, 0, H * .55);
    g.addColorStop(0, n > .5 ? '#10203f' : '#4fa8e8'); g.addColorStop(1, n > .5 ? '#2a3d63' : '#bfe6f5'); c.fillStyle = g; c.fillRect(-W, 0, 3 * W, H);
    pt(c, W * .78 - par * .2, H * .2, u * .6, n > .5 ? '#e8ecf5' : '#fff3b0');
    c.fillStyle = n > .5 ? '#16253f' : '#3b6f6a';
    c.beginPath(); c.moveTo(-par * .4 - u, H * .52); c.lineTo(W * .18 - par * .4, H * .36); c.lineTo(W * .3 - par * .4, H * .3); c.lineTo(W * .42 - par * .4, H * .38); c.lineTo(W * .6 - par * .4, H * .52); c.closePath(); c.fill();
    c.fillStyle = n > .5 ? '#1a2e4c' : '#2f8d9a'; c.fillRect(-W, H * .52, 3 * W, H * .1);
    c.fillStyle = n > .5 ? '#1d3a2c' : '#4d9a4a';
    c.beginPath(); c.moveTo(-W - par * .7, H * .62); for (var i = -8; i <= 16; i++) c.lineTo(i * W / 8 - par * .7, H * .56 + Math.sin(i * 1.7) * u * .35); c.lineTo(2 * W, H * .62); c.closePath(); c.fill();
    c.fillStyle = n > .5 ? '#243a22' : '#6dae4d'; c.fillRect(-W, s.G, 3 * W, H - s.G + W);
    c.fillStyle = n > .5 ? '#33281a' : '#d9c28a'; c.fillRect(-W, s.G, 3 * W, u * .12);
  }

  /* ---------- registre ---------- */
  function R(id, fam, n, src, quoi, pei, f, opt) {
    var o = { id: id, fam: fam, n: n, src: src, quoi: quoi, pei: pei, demo: (opt && opt.demo) || 'scène', f: f, tm: opt && opt.tm };
    LISTE.push(o); PAR[id] = o;
  }
  var FAMILLES = [
    { id: 'impact', n: 'Impact', studios: 'Vlambeer, Capcom, Nintendo', resume: 'Faire sentir le choc : tremblement, arrêt sur impact, éclats, onomatopées.' },
    { id: 'anim', n: 'Animation', studios: 'Disney, Pixar, Nintendo', resume: 'Les principes d\'animation appliqués au jeu : écrasé-étiré, anticipation, ressort.' },
    { id: 'controle', n: 'Contrôle', studios: 'Maddy Makes Games (Celeste), Nintendo, Team Cherry', resume: 'Les réglages invisibles qui rendent un jeu juste et généreux (montrés en schémas animés).' },
    { id: 'recompense', n: 'Récompense', studios: 'Supercell, Rovio, King', resume: 'Faire fêter une réussite sans pression : coffres, étoiles, séries, collection.' },
    { id: 'lumiere', n: 'Lumière', studios: 'Pixar, Epic Games, Nintendo', resume: 'Post-traitement et lumière : bloom, vignette, étalonnage, contours.' },
    { id: 'monde', n: 'Monde vivant', studios: 'Nintendo (Animal Crossing), Studio Ghibli, Moon Studios (Ori)', resume: 'Un décor qui respire : parallaxe, vent, jour et nuit, brume, faune.' },
    { id: 'particules', n: 'Particules', studios: 'Epic Games (Niagara), Riot Games, Blizzard', resume: 'Rubans, fumées, étincelles, pétales, confettis.' },
    { id: 'interface', n: 'Interface', studios: 'Apple, Supercell, Nintendo', resume: 'Boutons, menus et nombres qui répondent avec douceur.' },
    { id: 'guidage', n: 'Guidage', studios: 'Nintendo, Naughty Dog, Valve', resume: 'Apprendre en jouant : introduction progressive, indices doux, essais sans risque.' },
    { id: 'confort', n: 'Confort', studios: 'Naughty Dog (The Last of Us), Microsoft, Apple', resume: 'Accessibilité et confort : intensité réglable, lisibilité, qualité adaptative, mode calme.' }
  ];

  /* ---------- aides de dessin des fiches ---------- */
  function gerbe(c, o) {
    var a = o.age; if (a < 0 || a > o.dur) return;
    var p = a / o.dur;
    for (var i = 0; i < o.n; i++) {
      var sd = (o.seed || 0) + i, an = o.ang0 + (o.ang1 - o.ang0) * rnd(sd), v = o.v0 + (o.v1 - o.v0) * rnd(sd + 50);
      var x = o.x + Math.cos(an) * v * a, y = o.y + Math.sin(an) * v * a + .5 * (o.grav || 0) * a * a;
      c.globalAlpha = cl(1 - p, 0, 1);
      if (o.mode === 'ligne') {
        c.strokeStyle = o.col; c.lineWidth = o.r; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y);
        c.lineTo(x - Math.cos(an) * o.len, y - Math.sin(an) * o.len); c.stroke();
      } else pt(c, x, y, o.r * (o.shrink ? (1 - p) : 1), typeof o.col === 'function' ? o.col(i) : o.col);
    }
    c.globalAlpha = 1;
  }
  function panneau(s, fn, hauteur) {
    s.ui.push(function (c) {
      var x = s.W * .05, y = s.H * .05, w = s.W * .9, h = s.H * (hauteur || .4);
      c.fillStyle = 'rgba(10,24,34,.82)'; rr(c, x, y, w, h, s.u * .3); c.fill();
      fn(c, x, y, w, h);
    });
  }
  /* chronologie : segs [début, fin, couleur, libellé], marques [instant, libellé, couleur], curseur au temps t */
  function chrono(c, s, x, y, w, h, segs, marques, t) {
    var u = s.u, X = function (q) { return x + w * q / DUREE; }, by = y + h * .6, bh = h * .2;
    c.fillStyle = 'rgba(255,255,255,.12)'; rr(c, x, by, w, bh, bh / 2); c.fill();
    segs.forEach(function (g) { c.fillStyle = g[2]; rr(c, X(g[0]), by, X(g[1]) - X(g[0]), bh, bh / 2); c.fill(); if (g[3] && X(g[1]) - X(g[0]) > u * 1.6) texte(c, s, g[3], (X(g[0]) + X(g[1])) / 2, by + bh / 2, Math.min(u * .34, bh * .62), '#10202a'); });
    marques.forEach(function (m) {
      c.strokeStyle = m[2]; c.lineWidth = Math.max(2, u * .06); c.beginPath(); c.moveTo(X(m[0]), by - bh * .5); c.lineTo(X(m[0]), by + bh * 1.5); c.stroke();
      texte(c, s, m[1], X(m[0]), by - bh * .75, u * .34, m[2]);
    });
    pt(c, X(t), by + bh / 2, bh * .55, '#fff8ec');
  }
  function doigt(c, x, y, u, appui) { pt(c, x, y, u * (appui ? .42 : .5), 'rgba(255,255,255,' + (appui ? .85 : .55) + ')'); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = u * .05; c.beginPath(); c.arc(x, y, u * .55, 0, 6.2832); c.stroke(); }

  /* ============ 1. IMPACT ============ */
  R('tremblement', 'impact', 'Tremblement directionnel', 'Vlambeer (conférence « The Art of Screenshake »)',
    'Durée 0,3 s, amplitude 0,18 u en horizontal et 0,09 u en vertical, décroissance au carré, proportionnel à la force du coup. Jamais en continu.',
    'Coup de machette dans la canne : la caméra secoue court, surtout dans le sens du coup.',
    function (s, k) { var u = s.u, a = s.ai; s.cam.x += sinus(a, 17, .32) * u * .18 * k; s.cam.y += sinus(a, 23, .32) * u * .09 * k; s.cam.r += sinus(a, 13, .3) * .012 * k; });
  R('arret-impact', 'impact', 'Arrêt sur impact', 'Jeux de combat (Capcom) et action',
    'Geler l\'image 3 à 5 images (0,09 s) au contact, puis reprendre. Donne de la résistance au coup.',
    'Le coco résiste une fraction de seconde avant de céder.',
    function () { }, { tm: function (t, k) { return arret(t, T.impact, .09 * k); } });
  R('ralenti', 'impact', 'Ralenti de victoire', 'Cinéma d\'action, repris par Naughty Dog et Rocksteady',
    'Ralentir à 35 % pendant 0,5 s après le geste décisif, puis reprendre la vitesse normale.',
    'Le dernier coco qui tombe du cocotier, au ralenti.',
    function () { }, { tm: function (t, k) { return ralenti(t, T.impact, .5, cl(1 - .65 * k, .2, 1)); } });
  R('coup-de-zoom', 'impact', 'Coup de zoom', 'Pratique courante du jeu d\'action (champ de vision)',
    'Zoom de 10 % au contact, retour en 0,45 s, centré sur le point d\'impact.',
    'Zoom sur le lagon quand la baleine saute.',
    function (s, k) { s.cam.z *= 1 + env(s.ai, .45) * .1 * k; s.pivot = { x: s.ix, y: s.iy }; });
  R('recul', 'impact', 'Recul du héros', 'Nintendo, Capcom',
    'Le héros recule d\'environ 1 u puis revient (poussée rapide, retour lent). Le recul dit le poids du choc.',
    'Le letchi rebondit en arrière contre le coco.',
    function (s, k) { var a = s.ai; if (a > 0) s.h.dx -= (1 - Math.exp(-a * 16)) * Math.exp(-a * 2.6) * s.u * 1.1 * k; });
  R('flash-impact', 'impact', 'Flash d\'impact', 'Jeux d\'action et de combat',
    'Le coco passe au blanc pendant 0,2 s, le héros pendant 0,12 s : on voit tout de suite que le coup a porté.',
    'Le coco blanchit au moment de la coupe.',
    function (s, k) { s.c.flash += env(s.ai, .2) * k; s.h.flash += env(s.ai, .12) * .5 * k; });
  R('etincelles', 'impact', 'Étincelles directionnelles', 'Vlambeer, Capcom',
    '14 traits jaunes projetés vers le haut, 0,45 s, longueur 0,25 u, sans gravité.',
    'Étincelles dorées sur la lame du coupe-canne.',
    function (s, k) { s.o.push(function (c) { gerbe(c, { n: Math.round(14 * k), age: s.ai, dur: .45, ang0: -2.9, ang1: -.25, v0: s.u * 2.5, v1: s.u * 5, mode: 'ligne', len: s.u * .25, r: s.u * .05, col: '#ffd35a', x: s.ix, y: s.iy, seed: 1 }); }); });
  R('onde-choc', 'impact', 'Onde de choc', 'Jeux d\'action (anneau d\'impact)',
    'Un anneau qui grandit de 0,2 à 2,8 u en 0,5 s en s\'effaçant et en s\'amincissant.',
    'Un anneau dans l\'eau quand le galet tombe dans la ravine.',
    function (s, k) { s.o.push(function (c) { var a = s.ai; if (a < 0 || a > .5) return; var p = a / .5; c.globalAlpha = (1 - p) * k; c.strokeStyle = '#fff3b0'; c.lineWidth = s.u * .16 * (1 - p) + 1; c.beginPath(); c.arc(s.ix, s.iy, s.u * (.2 + 2.6 * p), 0, 6.2832); c.stroke(); c.globalAlpha = 1; }); });
  R('debris', 'impact', 'Débris qui retombent', 'Jeux de plateforme et d\'action',
    '10 morceaux lancés vers le haut, gravité 14 u/s², durée 0,9 s.',
    'Éclats de coque de coco et morceaux de canne.',
    function (s, k) { s.o.push(function (c) { gerbe(c, { n: Math.round(10 * k), age: s.ai, dur: .9, ang0: -2.6, ang1: -.5, v0: s.u * 2, v1: s.u * 4.5, grav: s.u * 14, mode: 'rond', r: s.u * .09, col: function (i) { return i % 2 ? '#7a4d27' : '#c9a36a'; }, x: s.ix + s.u * .4, y: s.iy, seed: 7 }); }); });
  R('onomatopee', 'impact', 'Onomatopée créole', 'Manga et jeux d\'action (Capcom, Platinum)',
    'Un mot (« POKk ! » dans la graphie choisie par KWélafé) qui apparaît avec un rebond (ressort) et s\'efface en 0,7 s, incliné de 7°.',
    'POKk ! à la coupe, FIOUu !!! pour le paille-en-queue.',
    function (s, k) { s.p.push(function (c) { var a = s.ai; if (a < 0 || a > .8) return; var q = ressort(a, 22, 9); c.save(); c.globalAlpha = a > .55 ? cl(1 - (a - .55) / .25, 0, 1) : 1; c.translate(s.ix, s.iy - s.u * 1.9); c.rotate(-.12); c.scale(q * k + (1 - k), q * k + (1 - k)); texte(c, s, 'POKk !', 0, 0, s.u * 1.1, '#ffd35a', '#2a0b10'); c.restore(); }); });

  /* ============ 2. ANIMATION ============ */
  R('ecrase-etire', 'anim', 'Écrasé et étiré', 'Disney (les 12 principes de l\'animation), Pixar',
    'En l\'air le héros s\'étire de 28 % dans le sens du mouvement, à l\'atterrissage il s\'écrase de 32 % puis rebondit. Le volume reste constant : si x grandit, y rétrécit.',
    'Le letchi qui saute s\'étire, puis s\'écrase sur le sol.',
    function (s, k) { var b = s.base, str = b.air ? Math.abs(1 - 2 * b.p) : 0, q = 1 + .28 * str * k; s.h.sy *= q; s.h.sx *= 1 / q; var sq = sinus(s.ai, 6, .45); s.h.sy *= 1 - .32 * sq * k; s.h.sx *= 1 + .32 * sq * k; });
  R('anticipation', 'anim', 'Anticipation', 'Disney, Pixar, Nintendo',
    'Avant le saut : 0,3 s de flexion (hauteur -30 %, largeur +22 %) et un léger recul. Le joueur lit le geste avant qu\'il arrive.',
    'Le tangue se ramasse avant de bondir.',
    function (s, k) { var q = lis((s.t - .05) / .3); if (s.t < T.saut) { s.h.sy *= 1 - .3 * q * k; s.h.sx *= 1 + .22 * q * k; s.h.dx -= q * .25 * s.u * k; } else if (s.as < .15) { s.h.sy *= 1 + .2 * env(s.as, .15) * k; s.h.sx *= 1 - .1 * env(s.as, .15) * k; } });
  R('depassement', 'anim', 'Dépassement et ressort', 'Disney (« overshoot »), interfaces Apple',
    'Le coco est poussé de 0,5 u, dépasse puis revient en 0,8 s (ressort amorti, 3 oscillations par seconde).',
    'Le coco qui oscille puis se pose.',
    function (s, k) { var a = s.ai; s.c.dx += sinus(a, 3, .8) * s.u * .5 * k; s.c.sx *= 1 + sinus(a, 6, .6) * .12 * k; s.c.sy *= 1 - sinus(a, 6, .6) * .12 * k; });
  R('suite-mouvement', 'anim', 'Suite du mouvement', 'Disney (« follow through »)',
    'La feuille du letchi traîne derrière le corps : elle s\'incline selon la vitesse puis oscille 0,7 s après l\'arrêt.',
    'La feuille de letchi vit à son rythme.',
    function (s, k) {
      s.o.push(function (c) {
        var p0 = chemin(s.t - .06, s), vx = (s.base.x - p0.x) / .06, ang = -cl(vx / s.u * .22, -1, 1) + sinus(s.ai, 4, .7) * .9;
        c.save(); c.translate(s.hx + s.h.dx, s.hy + s.h.dy - s.R * .98); c.rotate(ang * k); c.fillStyle = '#3f8f3a'; c.beginPath(); c.ellipse(s.R * .15, -s.R * .35, s.R * .5, s.R * .17, -.7, 0, 6.2832); c.fill(); c.restore();
      });
    });
  R('chevauchement', 'anim', 'Chevauchement', 'Disney (« overlapping action »)',
    'Trois pétales de hibiscus suivent le héros avec 0,05 s, 0,10 s et 0,15 s de retard : chaque partie arrive à son heure.',
    'Pétales de hibiscus qui suivent la fillette.',
    function (s, k) { s.o.push(function (c) { [.05, .1, .15].forEach(function (d, i) { var q = chemin(s.t - d * k, s); pt(c, q.x - s.R * .6 * (i + 1) * .5, s.G - s.R + q.y - s.R * (.6 + i * .15), s.R * (.34 - i * .06), ['#ff6b81', '#ff8fa3', '#ffb3c1'][i]); }); }); });
  R('arcs', 'anim', 'Arcs de trajectoire', 'Disney (« arcs »)',
    'Les mouvements naturels suivent des courbes : le héros s\'incline le long de la tangente (60 % de la pente) et la trajectoire est tracée en pointillés.',
    'Le saut du bichique dans la cascade suit un arc.',
    function (s, k) { var q = s.base.air ? (-4 * (1 - 2 * s.base.p)) : 0; s.h.r += Math.atan(q * 2.1 * s.u / (2.35 * s.u)) * .6 * k * -1; s.o.push(function (c) { c.fillStyle = 'rgba(255,255,255,.7)'; for (var i = 0; i <= 14; i++) { var p = i / 14, x = s.W / 2 - 3.4 * s.u + 2.35 * s.u * p, y = s.G - s.R - 4 * p * (1 - p) * 2.1 * s.u; pt(c, x, y, s.u * .05, 'rgba(255,255,255,' + (.75 * k) + ')'); } }); });
  R('ralentir-accelerer', 'anim', 'Ralenti à l\'entrée et à la sortie', 'Disney (« slow in, slow out »)',
    'Le mouvement démarre et finit doucement (courbe lissée 3t²-2t³) au lieu d\'aller à vitesse constante.',
    'Le car jaune démarre et s\'arrête en douceur.',
    function (s, k) { if (s.base.air) s.h.dx += (lis(s.base.p) - s.base.p) * 2.35 * s.u * k; });
  R('exageration', 'anim', 'Exagération', 'Disney (« exaggeration »)',
    'À l\'instant fort : héros +35 % pendant 0,5 s et coco incliné de 0,5 rad. Un mouvement exagéré se lit mieux sur un petit écran.',
    'Le coco qui valse quand on le frappe.',
    function (s, k) { var q = env(s.ai, .5); s.h.sx *= 1 + .35 * q * k; s.h.sy *= 1 + .35 * q * k; s.c.r += .5 * sinus(s.ai, 2, .8) * k; });
  R('mise-en-scene', 'anim', 'Mise en scène', 'Disney (« staging »), cinéma',
    'Assombrir le décor de 55 % autour du point d\'action pendant 0,9 s : l\'œil ne regarde que ce qui compte.',
    'Projecteur sur la bonne réponse du quiz.',
    function (s, k) { var a = s.ai, w = (a > -.2 && a < .7) ? 1 - Math.abs(a - .25) / .45 : 0; s.post.spot = { x: s.ix, y: s.iy, r: s.u * 2.4, a: .55 * k * cl(w, 0, 1) }; });
  R('respiration', 'anim', 'Respiration au repos', 'Nintendo, jeux de personnages',
    'Au repos, le personnage gonfle de 4 % en 1 s : un personnage immobile paraît vivant, jamais figé.',
    'Le paille-en-queue perché respire doucement.',
    function (s, k) { if (!s.base.air) { var q = Math.sin(s.t * 6); s.h.sy *= 1 + .04 * q * k; s.h.sx *= 1 - .025 * q * k; } });

  /* ============ 3. CONTRÔLE (schémas animés) ============ */
  var SCH = { demo: 'schéma' };
  R('coyote', 'controle', 'Temps de coyote', 'Celeste (Maddy Makes Games), jeux de plateforme',
    'Accepter le saut jusqu\'à 0,1 s après avoir quitté le bord. Le joueur n\'a jamais l\'impression que le jeu a triché.',
    'Sauter du bord d\'une ravine, même une fraction trop tard.',
    function (s, k) { panneau(s, function (c, x, y, w, h) { texte(c, s, 'Temps de coyote : 0,1 s de grâce', x + w / 2, y + h * .14, s.u * .5, '#ffd35a'); chrono(c, s, x + w * .04, y, w * .92, h, [[0, 1, '#6dae4d', 'sol'], [1, 1 + .1 * 3 * k, '#ffd35a', 'grâce'], [1.3, DUREE, '#4fa8e8', 'air']], [[1.2, 'appui', '#fff8ec']], s.t); if (s.t > 1.2) texte(c, s, 'saut accepté', x + w * .5, y + h * .92, s.u * .45, '#9be37a'); }); }, SCH);
  R('tampon-saut', 'controle', 'Tampon d\'appui', 'Celeste, Hollow Knight (Team Cherry)',
    'Garder en mémoire un appui fait 0,12 s avant l\'atterrissage et sauter dès le contact avec le sol.',
    'Le joueur appuie un peu tôt : le coup part quand même.',
    function (s, k) { panneau(s, function (c, x, y, w, h) { texte(c, s, 'Tampon : l\'appui est gardé en mémoire', x + w / 2, y + h * .14, s.u * .5, '#ffd35a'); chrono(c, s, x + w * .04, y, w * .92, h, [[0, 1.9, '#4fa8e8', 'air'], [1.6, 1.9, '#ffd35a', 'tampon'], [1.9, DUREE, '#6dae4d', 'sol']], [[1.75, 'appui', '#fff8ec']], s.t); if (s.t > 1.9) texte(c, s, 'saut déclenché', x + w * .5, y + h * .92, s.u * .45, '#9be37a'); }); }, SCH);
  R('saut-variable', 'controle', 'Saut à hauteur variable', 'Super Mario (Nintendo), Celeste',
    'Appui court (moins de 0,15 s) = saut bas, appui long = saut haut. Couper la vitesse de montée de 50 % au relâchement.',
    'Sauter pardessus un galet ou un tronc.',
    function (s, k) { panneau(s, function (c, x, y, w, h) { texte(c, s, 'Appui court, appui long', x + w / 2, y + h * .12, s.u * .5, '#ffd35a'); var p = (s.t % 1.6) / 1.6; [[.25, '#ff8fa3', 'court'], [.55, '#9be37a', 'long']].forEach(function (g, i) { c.strokeStyle = g[1]; c.lineWidth = s.u * .06; c.beginPath(); for (var j = 0; j <= 20; j++) { var q = j / 20, px = x + w * (.1 + .4 * i + .35 * q), py = y + h * .85 - 4 * q * (1 - q) * h * g[0] * 1.8; if (j) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke(); var px2 = x + w * (.1 + .4 * i + .35 * p), py2 = y + h * .85 - 4 * p * (1 - p) * h * g[0] * 1.8; pt(c, px2, py2, s.u * .2, g[1]); texte(c, s, g[2], x + w * (.27 + .4 * i), y + h * .93, s.u * .38, g[1]); }); }); }, SCH);
  R('acceleration-douce', 'controle', 'Accélération douce', 'Nintendo, Celeste',
    'Atteindre la vitesse max en 0,2 s et s\'arrêter en 0,1 s : on sent l\'inertie sans perdre le contrôle.',
    'Le car péi qui prend de la vitesse.',
    function (s, k) { panneau(s, function (c, x, y, w, h) { texte(c, s, 'Vitesse : montée 0,2 s, arrêt 0,1 s', x + w / 2, y + h * .12, s.u * .5, '#ffd35a'); c.strokeStyle = '#9be37a'; c.lineWidth = s.u * .07; c.beginPath(); for (var j = 0; j <= 40; j++) { var q = j / 40 * DUREE, v = q < 1 ? 1 - Math.exp(-q * 12 / k) : q < 2 ? 1 : Math.exp(-(q - 2) * 20); var px = x + w * .06 + w * .88 * j / 40, py = y + h * .85 - v * h * .55; if (j) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke(); var q2 = s.t, v2 = q2 < 1 ? 1 - Math.exp(-q2 * 12 / k) : q2 < 2 ? 1 : Math.exp(-(q2 - 2) * 20); pt(c, x + w * .06 + w * .88 * s.t / DUREE, y + h * .85 - v2 * h * .55, s.u * .2, '#fff8ec'); }); }, SCH);
  R('aimant-visee', 'controle', 'Aide à la visée', 'Jeux sur écran tactile (Supercell, Rovio)',
    'Dans un rayon de 1,2 u autour de la cible, le doigt est attiré de 60 % : le joueur réussit quand il a bien visé, même un peu à côté.',
    'Viser le bon fruit au doigt sans frustration.',
    function (s, k) { panneau(s, function (c, x, y, w, h) { var cx = x + w * .7, cy = y + h * .55, p = lis(s.t / 2), fx = x + w * .15 + (cx - x - w * .15) * p, fy = y + h * .85 + (cy - y - h * .85) * p * .8; c.strokeStyle = 'rgba(155,227,122,.8)'; c.setLineDash([s.u * .12, s.u * .1]); c.lineWidth = s.u * .05; c.beginPath(); c.arc(cx, cy, s.u * 1.2 * k, 0, 6.2832); c.stroke(); c.setLineDash([]); pt(c, cx, cy, s.u * .35, '#7a4d27'); var d = Math.hypot(fx - cx, fy - cy), att = d < s.u * 1.2 * k ? .6 : 0; doigt(c, fx + (cx - fx) * att, fy + (cy - fy) * att, s.u, false); texte(c, s, att ? 'attiré vers la cible' : 'visée libre', x + w * .3, y + h * .15, s.u * .46, att ? '#9be37a' : '#fff8ec'); }); }, SCH);
  R('pardon-collision', 'controle', 'Collision généreuse', 'Nintendo, Supercell',
    'La zone qui compte est 20 % plus petite que le dessin pour les dangers, 20 % plus grande pour les objets à ramasser.',
    'Frôler une guêpe sans être piqué.',
    function (s, k) { panneau(s, function (c, x, y, w, h) { var cx = x + w * .3, cy = y + h * .55; c.save(); c.translate(cx, cy); letchi(c, s.u * .9, 0, 0, 0); c.restore(); c.strokeStyle = '#9be37a'; c.setLineDash([s.u * .1, s.u * .08]); c.lineWidth = s.u * .06; c.beginPath(); c.arc(cx, cy, s.u * .9 * (1 - .2 * k), 0, 6.2832); c.stroke(); c.setLineDash([]); texte(c, s, 'zone de danger', x + w * .3, y + h * .15, s.u * .42, '#9be37a'); var cx2 = x + w * .72; pt(c, cx2, cy, s.u * .5, '#ffd35a'); c.strokeStyle = '#ffd35a'; c.setLineDash([s.u * .1, s.u * .08]); c.beginPath(); c.arc(cx2, cy, s.u * .5 * (1 + .2 * k), 0, 6.2832); c.stroke(); c.setLineDash([]); texte(c, s, 'zone de ramassage', x + w * .72, y + h * .15, s.u * .42, '#ffd35a'); }); }, SCH);
  R('camera-devance', 'controle', 'Caméra qui anticipe', 'Jeux de plateforme (Nintendo, Moon Studios)',
    'La caméra se décale de 0,8 u vers l\'avant du déplacement, pour voir ce qui arrive.',
    'Voir la route avant le car.',
    function (s, k) { var q = s.base.air ? 1 : (s.t < T.saut ? 0 : lis(1 - s.ai / .5)); s.cam.x -= q * s.u * .8 * k * (s.ai > 0 ? Math.max(0, 1 - s.ai * 2) : 1); });
  R('camera-amortie', 'controle', 'Caméra amortie', 'Jeux de plateforme et d\'action',
    'La caméra rattrape le héros avec 0,15 s de retard (lissage exponentiel) : moins de saccades, plus de profondeur.',
    'Suivre le paille-en-queue sans à-coups.',
    function (s, k) { var d = chemin(s.t - .15, s).x; s.cam.x += (s.W / 2 - 2.2 * s.u - d) * .7 * k; s.par = -s.cam.x * 1.2; });
  R('correction-coin', 'controle', 'Correction de coin', 'Celeste, Super Mario',
    'Si le héros accroche un coin de moins de 0,3 u, le jeu le décale au lieu de le bloquer.',
    'Passer entre deux rochers sans rester coincé.',
    function (s, k) { panneau(s, function (c, x, y, w, h) { var bx = x + w * .5, by = y + h * .35; c.fillStyle = '#6b5a3a'; c.fillRect(bx, by, w * .25, h * .55); var p = lis(s.t / 2.2), hx = x + w * .12 + p * w * .3, hy = by - s.u * .3 - (p > .8 ? (p - .8) * 5 * s.u * .3 * k : 0) + s.u * .6 * (1 - Math.min(1, p * 1.2)) ; c.save(); c.translate(hx, y + h * .72 - (p > .55 ? s.u * .35 * k * Math.min(1, (p - .55) * 4) : 0)); letchi(c, s.u * .5, 0, 0, 0); c.restore(); texte(c, s, p > .55 ? 'décalé de 0,3 u' : 'le héros avance', x + w * .3, y + h * .14, s.u * .45, p > .55 ? '#9be37a' : '#fff8ec'); }); }, SCH);
  R('glisser-plutot-que-toucher', 'controle', 'Glisser plutôt que toucher', 'Jeux tactiles (Supercell, Nintendo, Rovio)',
    'Le doigt traîne le héros avec un ressort (raideur 14, amortissement 0,8) : le glissé donne du contrôle continu, le toucher seul est ressenti comme saccadé.',
    'Glisser le car péi le long de la route de la côte.',
    function (s, k) { panneau(s, function (c, x, y, w, h) { var p = lis((s.t % 2.4) / 2.4), fx = x + w * .12 + p * w * .76, fy = y + h * .55 + Math.sin(p * 6.2832) * h * .18; var lag = lis(Math.max(0, (s.t % 2.4) - .18) / 2.4), hx = x + w * .12 + lag * w * .76, hy = y + h * .55 + Math.sin(lag * 6.2832) * h * .18; c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = s.u * .05; c.beginPath(); for (var i = 0; i <= 30; i++) { var q = i / 30; var px = x + w * (.12 + q * .76), py = y + h * .55 + Math.sin(q * 6.2832) * h * .18; if (i) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke(); c.save(); c.translate(hx, hy); letchi(c, s.u * .5, 0, 0, 0); c.restore(); doigt(c, fx, fy, s.u, true); texte(c, s, 'glisser : contrôle continu', x + w * .5, y + h * .14, s.u * .46, '#ffd35a'); }); }, SCH);

  /* ============ 4. RÉCOMPENSE ============ */
  R('coffre', 'recompense', 'Coffre qui s\'ouvre', 'Supercell (Clash Royale, Brawl Stars)',
    'Le coffre tremble 0,5 s (anticipation), puis le couvercle s\'ouvre à 70° dans un éclat de lumière et le letchi précieux jaillit. Pas d\'achat, pas de hasard caché.',
    'Le coffre du trésor de la Buse.',
    function (s, k) {
      s.o.push(function (c) {
        var a = s.ar; if (a < -.3) return; var w = s.u * 1.6, h = s.u, x = s.W * .8, y = s.G, sh = a > 0 && a < .5 ? Math.sin(a * 60) * s.u * .05 * k : 0, op = lis((a - .5) / .25) * (70 * Math.PI / 180);
        c.save(); c.translate(x + sh, y); c.fillStyle = '#6b3d1e'; rr(c, -w / 2, -h * .62, w, h * .62, s.u * .08); c.fill(); c.fillStyle = '#c99a2e'; c.fillRect(-w / 2, -h * .38, w, s.u * .09);
        c.save(); c.translate(-w / 2, -h * .62); c.rotate(-op); c.fillStyle = '#7d4a25'; rr(c, 0, -h * .32, w, h * .32, s.u * .08); c.fill(); c.restore();
        if (a > .5) { var p = a - .5; c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,230,150,' + cl(.5 * (1 - p / .8), 0, .5) + ')'; c.beginPath(); c.arc(0, -h * .7, s.u * (.6 + 1.6 * p), 0, 6.2832); c.fill(); c.globalCompositeOperation = 'source-over'; c.save(); c.translate(0, -h * .8 - s.u * 1.6 * lis(p / .5)); letchi(c, s.u * .38, 0, 1, 0); c.restore(); }
        c.restore();
      });
    });
  R('compteur-roule', 'recompense', 'Compteur qui roule', 'Jeux mobiles (Supercell, King)',
    'Le nombre monte de 0 à la valeur finale en 1,2 s avec une courbe lissée, et le chiffre pulse à chaque saut.',
    'Les letchis gagnés qui s\'additionnent.',
    function (s, k) { s.ui.push(function (c) { var a = s.ar; if (a < 0) return; var n = Math.round(1250 * lis(a / 1.2)), pul = 1 + (a < 1.2 ? .07 * Math.abs(Math.sin(a * 30)) : 0) * k; c.save(); c.translate(s.W * .5, s.H * .1); c.scale(pul, pul); texte(c, s, 'Letchis ' + n, 0, 0, s.u * .9, '#fff8ec', '#10202a'); c.restore(); }); });
  R('combo', 'recompense', 'Combo qui monte', 'Jeux d\'arcade (Capcom), King (Candy Crush)',
    'À chaque réussite enchaînée le badge grossit avec un rebond et passe du jaune à l\'orange puis au rouge. L\'échec ne punit pas : le combo repart de 1.',
    'Trois fruits coupés d\'affilée.',
    function (s, k) { s.ui.push(function (c) { var a = s.ar; if (a < 0) return; var n = Math.min(3, 1 + Math.floor(a / .35)), loc = a - (n - 1) * .35, q = ressort(loc, 24, 9), col = ['#ffd35a', '#ff9f43', '#ff4d4d'][n - 1]; c.save(); c.translate(s.W * .15, s.H * .16); c.scale(q, q); c.rotate(-.1); texte(c, s, 'x' + n, 0, 0, s.u * (.9 + .25 * n * k), col, '#2a0b10'); c.restore(); }); });
  R('etoiles', 'recompense', 'Étoiles une par une', 'Rovio (Angry Birds)',
    'Trois étoiles apparaissent à 0,3 s d\'écart, chacune avec un rebond, plus grosse que la précédente.',
    'Trois étoiles à la fin d\'un niveau.',
    function (s, k) { s.ui.push(function (c) { var a = s.ar; for (var i = 0; i < 3; i++) { var l = a - i * .3; if (l < 0) continue; var q = ressort(l, 22, 8); etoile(c, s.W * (.4 + i * .1), s.H * .12 - (i === 1 ? s.u * .25 : 0), s.u * (.55 + .12 * i) * q, (i - 1) * .2, '#ffd35a'); } }); });
  R('pluie-letchis', 'recompense', 'Pluie de letchis', 'Jeux mobiles (King, Supercell)',
    '24 letchis tombent du haut, rebondissent une fois à 40 % de leur chute et disparaissent après 1,6 s.',
    'La récolte des letchis en décembre.',
    function (s, k) { s.o.push(function (c) { var a = s.ar; if (a < 0 || a > 1.8) return; for (var i = 0; i < Math.round(24 * k); i++) { var l = a - rnd(i) * .5; if (l < 0) continue; var x = s.W * (.08 + .84 * rnd(i + 20)), g = s.u * 22, fall = s.G - s.u * .3, y = -s.u + .5 * g * l * l; var hit = Math.sqrt(2 * (fall + s.u) / g); if (l > hit) { var m = l - hit, v = Math.sqrt(2 * g * (fall + s.u)) * .4; y = fall - Math.max(0, v * m - .5 * g * m * m); } c.globalAlpha = cl(1.8 - a, 0, 1); c.save(); c.translate(x, Math.min(y, fall)); letchi(c, s.u * .25, 0, 0, 0); c.restore(); c.globalAlpha = 1; } }); });
  R('serie-flamme', 'recompense', 'Série et flamme', 'Duolingo, Supercell',
    'Un compteur de jours avec une flamme qui vacille (amplitude 6 %, 3 Hz). La série se fête, son absence n\'est jamais reprochée.',
    'Sept jours de suite avec Kwélafé.',
    function (s, k) { s.ui.push(function (c) { var a = s.ar; if (a < 0) return; var q = ressort(a, 20, 8), f = 1 + .06 * Math.sin(s.t * 19) * k, x = s.W * .86, y = s.H * .14; c.save(); c.translate(x, y); c.scale(q * f, q / f); c.fillStyle = '#ff7a1a'; c.beginPath(); c.moveTo(0, -s.u * .8); c.quadraticCurveTo(s.u * .75, -s.u * .1, 0, s.u * .6); c.quadraticCurveTo(-s.u * .75, -s.u * .1, 0, -s.u * .8); c.fill(); c.fillStyle = '#ffd35a'; c.beginPath(); c.moveTo(0, -s.u * .3); c.quadraticCurveTo(s.u * .35, s.u * .1, 0, s.u * .5); c.quadraticCurveTo(-s.u * .35, s.u * .1, 0, -s.u * .3); c.fill(); c.restore(); texte(c, s, '7', x, y + s.u * .1, s.u * .55, '#3a1a05'); }); });
  R('feu-artifice', 'recompense', 'Feu d\'artifice', 'Jeux de fête (Nintendo, King)',
    'Trois bouquets à 0,5 s d\'écart, 28 étincelles chacun, gravité douce, couleurs différentes.',
    'Fête du 20 décembre (Fèt kaf).',
    function (s, k) { s.o.push(function (c) { var cols = ['#ff6b81', '#ffd35a', '#6bd5ff'], pos = [[.3, .2], [.7, .16], [.5, .28]]; for (var j = 0; j < 3; j++) gerbe(c, { n: Math.round(28 * k), age: s.ar - j * .5, dur: 1.1, ang0: 0, ang1: 6.2832, v0: s.u * 1.2, v1: s.u * 3.4, grav: s.u * 3.2, mode: 'rond', r: s.u * .07, shrink: true, col: cols[j], x: s.W * pos[j][0], y: s.H * pos[j][1], seed: j * 40 }); }); });
  R('banniere', 'recompense', 'Bannière qui glisse', 'Supercell, Nintendo',
    'Le bandeau « Bravo ! » entre de la gauche en 0,5 s avec un petit dépassement, reste 1 s, puis ressort.',
    'Bravo, gardien de l\'île !',
    function (s, k) { s.ui.push(function (c) { var a = s.ar; if (a < 0 || a > 2.2) return; var ent = ressort(a, 15, 6), sor = lis((a - 1.6) / .5), x = -s.W * .5 + (s.W * .5 + s.W * .5) * ent * (1 - sor) + (sor ? s.W * sor : 0); c.fillStyle = 'rgba(214,40,57,.92)'; rr(c, x - s.W * .35, s.H * .17 - s.u * .6, s.W * .7, s.u * 1.2, s.u * .3); c.fill(); texte(c, s, 'Bravo !', x, s.H * .17, s.u * .8, '#fff8ec', '#5a0810'); }); });
  R('score-flottant', 'recompense', 'Score flottant', 'Jeux d\'arcade et de plateforme',
    '« +50 » monte de 1,2 u en 0,8 s en s\'effaçant, à l\'endroit exact de la réussite.',
    '+50 au-dessus du coco coupé.',
    function (s, k) { s.p.push(function (c) { var a = s.ai - .08; if (a < 0 || a > .9) return; c.globalAlpha = cl(1 - a / .9, 0, 1); texte(c, s, '+50', s.ix, s.iy - s.u * (.8 + 1.2 * lis(a / .8) * k), s.u * .7, '#ffd35a', '#2a0b10'); c.globalAlpha = 1; }); });
  R('carte-collection', 'recompense', 'Carte de collection', 'Pokémon, Supercell, jeux de cartes',
    'La carte se retourne en 0,6 s (largeur = cosinus de l\'angle) et révèle l\'illustration avec un éclat.',
    'La carte du tec-tec dans l\'album.',
    function (s, k) { s.ui.push(function (c) { var a = s.ar; if (a < 0) return; var ang = lis(a / .6) * Math.PI, w = Math.cos(ang), cw = s.u * 2.6, ch = s.u * 3.4, x = s.W * .82, y = s.H * .38; c.save(); c.translate(x, y); c.scale(Math.abs(w), 1); c.fillStyle = w > 0 ? '#2f8d9a' : '#fff3d6'; rr(c, -cw / 2, -ch / 2, cw, ch, s.u * .2); c.fill(); if (w < 0) { c.save(); c.translate(0, -s.u * .3); letchi(c, s.u * .8, 0, 0, 0); c.restore(); texte(c, s, 'Letchi', 0, s.u * 1.1, s.u * .45, '#5a0810'); } c.restore(); if (a > .55 && a < 1) { c.globalAlpha = (1 - (a - .55) / .45) * .5 * k; c.fillStyle = '#fff'; c.fillRect(x - cw / 2, y - ch / 2, cw, ch); c.globalAlpha = 1; } }); });

  /* ============ 5. LUMIÈRE ============ */
  R('bloom', 'lumiere', 'Bloom (halo lumineux)', 'Epic Games (Unreal), Pixar',
    'Flouter une copie réduite de l\'image (1/8) et l\'ajouter par addition à 55 % : les zones claires débordent doucement.',
    'Le soleil sur le lagon.',
    function (s, k) { s.post.bloom = .8 * k; });
  R('vignette', 'lumiere', 'Vignette', 'Cinéma, Nintendo',
    'Assombrir les bords de 55 % avec un dégradé radial : le regard reste au centre.',
    'La nuit dans la forêt de Bélouve.',
    function (s, k) { s.post.vig = .55 * k; });
  R('aberration', 'lumiere', 'Aberration chromatique à l\'impact', 'Jeux d\'action modernes',
    'Décaler le rouge et le bleu de 0,12 u pendant 0,35 s au moment du choc. Très court, jamais en continu.',
    'Coup de tonnerre pendant l\'orage.',
    function (s, k) { s.post.chroma = env(s.ai, .35) * k; });
  R('etalonnage', 'lumiere', 'Étalonnage chaud', 'Cinéma, Pixar',
    'Teinte chaude (255, 170, 90) à 18 % : l\'ambiance change sans toucher aux dessins.',
    'Le coucher de soleil sur Saint-Gilles.',
    function (s, k) { s.post.tint = [255, 170, 90, .18 * k]; });
  R('rayons', 'lumiere', 'Rayons de lumière', 'Unreal, Ori (Moon Studios)',
    '7 faisceaux triangulaires additifs partant du soleil, rotation lente, opacité 12 %.',
    'Lumière dans la brume du Maïdo.',
    function (s, k) { s.b.push(function (c) { var x = s.W * .78 - s.par * .2, y = s.H * .2; c.save(); c.globalCompositeOperation = 'lighter'; for (var i = 0; i < 7; i++) { var a = 1.1 + i * .22 + Math.sin(s.t * .8) * .06; c.fillStyle = 'rgba(255,240,180,' + (.12 * k) + ')'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * s.W * 1.5 - s.u, y + Math.sin(a) * s.W * 1.5); c.lineTo(x + Math.cos(a + .08) * s.W * 1.5 + s.u, y + Math.sin(a + .08) * s.W * 1.5); c.fill(); } c.restore(); }); });
  R('profondeur-champ', 'lumiere', 'Profondeur de champ', 'Cinéma, Epic Games',
    'Flouter le fond (réduction 1/5) pour détacher le héros : le premier plan reste net.',
    'Le tangue net devant une forêt floue.',
    function (s, k) { s.post.dof = k; });
  R('grain', 'lumiere', 'Grain de film', 'Cinéma, Pixar',
    'Du bruit fin à 12 % renouvelé à 24 images par seconde : la matière de l\'image, sans la salir.',
    'Une vieille photo de la kaz lontan.',
    function (s, k) { s.post.grain = .12 * k; });
  R('bandes-cinema', 'lumiere', 'Bandes de cinéma', 'Naughty Dog, Rockstar',
    'Deux bandes noires de 9 % glissent du haut et du bas à l\'instant fort, puis se retirent.',
    'Le moment où le volcan s\'éveille.',
    function (s, k) { s.post.bars = lis((s.t - .6) / .4) * (1 - lis((s.t - 2.6) / .4)) * .09 * k; });
  R('contour-dessine', 'lumiere', 'Contour dessiné', 'Nintendo (The Legend of Zelda : Breath of the Wild)',
    'Un trait sombre de 0,07 u autour des personnages et des objets importants : lisibilité et look dessin animé.',
    'Tous les personnages au trait épais.',
    function (s, k) { s.h.out = s.u * .07 * k; s.c.out = s.u * .07 * k; });
  R('lumiere-de-bord', 'lumiere', 'Lumière de bord', 'Pixar, Epic Games',
    'Un liseré clair de 0,08 u du côté du soleil détache le héros du fond.',
    'Le letchi éclairé par le soleil du matin.',
    function (s, k) { s.o.push(function (c) { c.save(); c.translate(s.hx + s.h.dx, s.hy + s.h.dy); c.strokeStyle = 'rgba(255,245,200,' + (.85 * k) + ')'; c.lineWidth = s.u * .08; c.beginPath(); c.arc(0, 0, s.R * 1.02, -2.4, -.5); c.stroke(); c.restore(); }); });

  /* ============ 6. MONDE VIVANT ============ */
  R('parallaxe', 'monde', 'Parallaxe', 'Jeux de plateforme (Nintendo, Moon Studios)',
    'Chaque plan se déplace à une vitesse différente (montagne 40 %, collines 70 %) : de la profondeur sans 3D.',
    'Le Piton qui défile derrière la route.',
    function (s, k) { s.par = Math.sin(s.t * 1.6) * s.u * 1.6 * k; });
  R('vent-herbes', 'monde', 'Vent dans les herbes', 'Nintendo (Zelda), Studio Ghibli',
    '60 brins qui plient de 0,4 rad avec une rafale qui traverse l\'écran à 0,5 u par seconde.',
    'Les herbes de la plaine des Cafres.',
    function (s, k) { s.o.push(function (c) { c.strokeStyle = '#3e8e3a'; c.lineWidth = s.u * .07; c.lineCap = 'round'; for (var i = 0; i < 60; i++) { var x = s.W * i / 60 + rnd(i) * s.u * .3, rafale = Math.sin(s.t * 2 - x / s.W * 6) * .5 + .5, b = (Math.sin(s.t * 3 + i * .7) * .15 + rafale * .4) * k, h = s.u * (.35 + .25 * rnd(i + 3)); c.beginPath(); c.moveTo(x, s.G + s.u * .08); c.lineTo(x + Math.sin(b) * h, s.G + s.u * .08 - Math.cos(b) * h); c.stroke(); } }); });
  R('jour-nuit', 'monde', 'Jour et nuit', 'Nintendo (Animal Crossing), Moon Studios',
    'La lumière suit l\'heure : voile bleu nuit jusqu\'à 55 %, étoiles qui apparaissent au-delà de 30 %.',
    'Le jeu suit vraiment l\'heure de La Réunion.',
    function (s, k) { var q = s.t / DUREE; s.nuit = q > .6 ? 1 : 0; s.p.push(function (c) { var a = .55 * lis((q - .3) / .5) * k; c.fillStyle = 'rgba(10,20,60,' + a + ')'; c.fillRect(0, 0, s.W, s.H); if (a > .15) for (var i = 0; i < 24; i++) pt(c, s.W * rnd(i), s.H * .45 * rnd(i + 9), s.u * .035, 'rgba(255,255,230,' + cl(a * 1.6, 0, .9) + ')'); }); });
  R('brume', 'monde', 'Brume de montagne', 'Studio Ghibli, Moon Studios',
    'Trois bandes blanches translucides (opacité 25 %) qui dérivent à des vitesses différentes devant les collines.',
    'La brume du Maïdo au petit matin.',
    function (s, k) { s.o.push(function (c) { for (var i = 0; i < 3; i++) { var x = ((s.t * s.u * (.35 + i * .2) + i * s.W * .4) % (s.W * 1.6)) - s.W * .3; c.fillStyle = 'rgba(255,255,255,' + (.25 * k) + ')'; c.beginPath(); c.ellipse(x, s.H * (.5 + i * .035), s.u * 3.6, s.u * .5, 0, 0, 6.2832); c.fill(); } }); });
  R('reflets-eau', 'monde', 'Reflets dans l\'eau', 'Jeux de plateforme (Nintendo), Unreal',
    'Le héros est retourné sous la ligne d\'eau à 30 % d\'opacité avec des ondes qui le déforment.',
    'Le héron dans la ravine Saint-Gilles.',
    function (s, k) { s.reflet = k; });
  R('lucioles', 'monde', 'Lucioles', 'Moon Studios (Ori), Nintendo',
    '18 points lumineux additifs qui dérivent sur des courbes lentes, pulsation 1 Hz.',
    'Lucioles dans le jardin au crépuscule.',
    function (s, k) { s.o.push(function (c) { c.save(); c.globalCompositeOperation = 'lighter'; for (var i = 0; i < 18; i++) { var x = s.W * (.08 + .84 * rnd(i)) + Math.sin(s.t * (.6 + rnd(i + 2)) + i) * s.u, y = s.G - s.u * (.8 + 2 * rnd(i + 5)) + Math.cos(s.t * (.5 + rnd(i + 4)) + i) * s.u * .4, p = .5 + .5 * Math.sin(s.t * 6.2832 + i), g = c.createRadialGradient(x, y, 0, x, y, s.u * .45); g.addColorStop(0, 'rgba(255,240,150,' + (.9 * p * k) + ')'); g.addColorStop(1, 'rgba(255,240,150,0)'); c.fillStyle = g; c.fillRect(x - s.u * .5, y - s.u * .5, s.u, s.u); } c.restore(); }); });
  R('ombres-nuages', 'monde', 'Ombres de nuages', 'Nintendo (Zelda), Epic Games',
    'De grandes ombres douces (opacité 18 %) glissent sur le sol à 0,15 largeur d\'écran par seconde.',
    'Les nuages qui passent sur la Plaine des Palmistes.',
    function (s, k) { s.o.push(function (c) { for (var i = 0; i < 2; i++) { var x = ((s.t * s.W * .15 + i * s.W * .6) % (s.W * 1.6)) - s.W * .3; c.fillStyle = 'rgba(20,40,40,' + (.18 * k) + ')'; c.beginPath(); c.ellipse(x, s.G + s.u * .9, s.u * 3.2, s.u * .5, 0, 0, 6.2832); c.fill(); } }); });
  R('paille-en-queue-ciel', 'monde', 'Oiseau qui passe', 'Nintendo, Moon Studios',
    'Une silhouette qui traverse le ciel en 3,2 s, ailes à 2 Hz, deux brins de queue qui ondulent : la vie en arrière-plan.',
    'Le paille-en-queue qui glisse devant la falaise.',
    function (s, k) { s.o.push(function (c) { var x = -s.u + (s.W + 2 * s.u) * s.t / DUREE, y = s.H * .16 + Math.sin(s.t * 2) * s.u * .25, w = Math.sin(s.t * 12.5) * .5; c.save(); c.translate(x, y); c.globalAlpha = k > 1 ? 1 : .35 + .65 * k; c.fillStyle = '#fff8ec'; c.beginPath(); c.ellipse(0, 0, s.u * .5, s.u * .16, 0, 0, 6.2832); c.fill(); c.beginPath(); c.moveTo(-s.u * .1, 0); c.lineTo(s.u * .1, -s.u * (.6 + w * .5)); c.lineTo(s.u * .3, 0); c.fill(); c.strokeStyle = '#d62839'; c.lineWidth = s.u * .04; for (var i = 0; i < 2; i++) { c.beginPath(); c.moveTo(-s.u * .45, 0); c.quadraticCurveTo(-s.u * (.9 + i * .2), s.u * (.1 + Math.sin(s.t * 6 + i) * .08), -s.u * (1.5 + i * .25), s.u * (.15 + Math.sin(s.t * 5 + i) * .1)); c.stroke(); } c.restore(); }); });
  R('pluie-eclaboussures', 'monde', 'Pluie et éclaboussures', 'Nintendo, Epic Games',
    '40 gouttes obliques (18°) et, au sol, de petits anneaux qui s\'ouvrent en 0,25 s.',
    'L\'averse de l\'après-midi sur Saint-Pierre.',
    function (s, k) { s.o.push(function (c) { c.strokeStyle = 'rgba(210,235,255,' + (.7 * k) + ')'; c.lineWidth = s.u * .035; for (var i = 0; i < Math.round(40 * k); i++) { var per = .45 + rnd(i) * .2, ph = ((s.t + rnd(i + 3)) % per) / per, x = s.W * rnd(i + 8) + ph * s.u * .6 - s.u * .3, y0 = -s.u + ph * (s.G - s.u * .1 + s.u * (1 + rnd(i) * .6)); var y = Math.min(y0, s.G + s.u * (.1 + .7 * rnd(i + 1))), gr = s.G + s.u * (.1 + .7 * rnd(i + 1)); if (y0 < gr) { c.beginPath(); c.moveTo(x, y0); c.lineTo(x - s.u * .1, y0 - s.u * .4); c.stroke(); } else { var q = cl((y0 - gr) / (s.u * 1.5), 0, 1); c.globalAlpha = 1 - q; c.beginPath(); c.ellipse(x, gr, s.u * .5 * q + 1, s.u * .13 * q + 1, 0, 0, 6.2832); c.stroke(); c.globalAlpha = 1; } } }); });
  R('feuilles-tombent', 'monde', 'Feuilles qui tombent', 'Nintendo, Studio Ghibli',
    '14 feuilles qui descendent en se balançant (amplitude 0,6 u) et tournent lentement.',
    'Les feuilles de tamarin des Hauts.',
    function (s, k) { s.o.push(function (c) { for (var i = 0; i < Math.round(14 * k); i++) { var ph = ((s.t * (.18 + rnd(i) * .1) + rnd(i + 4)) % 1), x = s.W * rnd(i + 11) + Math.sin(ph * 12 + i) * s.u * .6, y = -s.u * .3 + ph * (s.G + s.u * .6); c.save(); c.translate(x, y); c.rotate(Math.sin(ph * 9 + i) * 1.1); c.fillStyle = i % 3 ? '#6dae4d' : '#d89b2c'; c.beginPath(); c.ellipse(0, 0, s.u * .22, s.u * .09, 0, 0, 6.2832); c.fill(); c.restore(); } }); });

  /* ============ 7. PARTICULES ============ */
  R('ruban', 'particules', 'Traînée en ruban', 'Epic Games (Niagara), Riot Games',
    '15 points échantillonnés toutes les 0,02 s, largeur qui diminue vers la queue, couleur qui s\'efface.',
    'La traînée du car jaune.',
    function (s, k) { s.o.push(function (c) { if (!s.base.air && s.t > T.impact + .1) return; c.lineCap = 'round'; for (var j = 14; j > 0; j--) { var a = chemin(s.t - j * .02, s), b = chemin(s.t - (j - 1) * .02, s); c.strokeStyle = 'rgba(214,40,57,' + (.7 * (1 - j / 15) * k) + ')'; c.lineWidth = s.R * 1.4 * (1 - j / 15); c.beginPath(); c.moveTo(a.x, s.G - s.R + a.y); c.lineTo(b.x, s.G - s.R + b.y); c.stroke(); } }); });
  R('fumee', 'particules', 'Fumée qui monte', 'Epic Games, Blizzard',
    '12 volutes qui montent de 2 u en 1,4 s en s\'élargissant (0,15 à 0,6 u) et en s\'effaçant.',
    'La fumée de la boucane.',
    function (s, k) { s.o.push(function (c) { for (var i = 0; i < 12; i++) { var l = s.ai - i * .06; if (l < 0 || l > 1.4) continue; var p = l / 1.4; c.fillStyle = 'rgba(120,120,120,' + (.35 * (1 - p) * k) + ')'; c.beginPath(); c.arc(s.cx + Math.sin(l * 4 + i) * s.u * .4, s.cy - s.u * (.8 + 2 * p), s.u * (.15 + .45 * p), 0, 6.2832); c.fill(); } }); });
  R('etincelles-gravite', 'particules', 'Étincelles avec gravité', 'Blizzard, Riot Games',
    '22 étincelles additives, vitesse 2 à 5 u/s, gravité 9 u/s², durée 1,1 s.',
    'Étincelles de la forge.',
    function (s, k) { s.o.push(function (c) { c.save(); c.globalCompositeOperation = 'lighter'; gerbe(c, { n: Math.round(22 * k), age: s.ai, dur: 1.1, ang0: -2.9, ang1: -.3, v0: s.u * 2, v1: s.u * 5, grav: s.u * 9, mode: 'rond', r: s.u * .06, shrink: true, col: '#ffb347', x: s.ix, y: s.iy, seed: 31 }); c.restore(); }); });
  R('aimant-particules', 'particules', 'Particules attirées', 'Epic Games, jeux mobiles',
    '10 petits letchis partent de points au hasard et accélèrent vers le héros (courbe en t²), 0,6 s chacun.',
    'Les letchis qui volent vers le compteur.',
    function (s, k) { s.o.push(function (c) { for (var i = 0; i < Math.round(10 * k); i++) { var p = (s.ar - i * .05) / .6; if (p < 0 || p > 1) continue; var sx = s.W * (.55 + .4 * rnd(i)), sy = s.H * (.15 + .3 * rnd(i + 5)), q = p * p, x = sx + (s.hx - sx) * q, y = sy + (s.hy - sy) * q; c.save(); c.translate(x, y); letchi(c, s.u * .2, 0, 0, 0); c.restore(); } }); });
  R('petales', 'particules', 'Pétales en tourbillon', 'Nintendo, Moon Studios',
    '16 pétales de hibiscus qui tournent en spirale et montent, rayon de 0,3 à 2,5 u en 1,6 s.',
    'Pétales de hibiscus pour une fête.',
    function (s, k) { s.o.push(function (c) { for (var i = 0; i < Math.round(16 * k); i++) { var l = s.ar - i * .04; if (l < 0 || l > 1.6) continue; var p = l / 1.6, ang = i * .8 + l * 3, r = s.u * (.3 + 2.2 * p); c.save(); c.globalAlpha = 1 - p; c.translate(s.W * .5 + Math.cos(ang) * r, s.G - s.u * 1.5 - l * s.u * .6 + Math.sin(ang) * r * .35); c.rotate(ang); c.fillStyle = i % 2 ? '#ff6b81' : '#ff9fb2'; c.beginPath(); c.ellipse(0, 0, s.u * .2, s.u * .09, 0, 0, 6.2832); c.fill(); c.restore(); } }); });
  R('bulles', 'particules', 'Bulles qui montent', 'Nintendo, Supercell',
    '14 bulles qui montent en oscillant (0,25 u), contour clair et reflet.',
    'Le lagon de l\'Hermitage.',
    function (s, k) { s.o.push(function (c) { for (var i = 0; i < Math.round(14 * k); i++) { var ph = (s.t * (.18 + rnd(i) * .12) + rnd(i + 5)) % 1, x = s.W * (.1 + .8 * rnd(i + 7)) + Math.sin(ph * 14 + i) * s.u * .25, y = s.G - ph * s.u * 5, r = s.u * (.1 + .12 * rnd(i + 9)); c.strokeStyle = 'rgba(255,255,255,' + (.8 * (1 - ph)) + ')'; c.lineWidth = s.u * .03; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.stroke(); pt(c, x - r * .35, y - r * .35, r * .22, 'rgba(255,255,255,' + (.8 * (1 - ph)) + ')'); } }); });
  R('poussiere', 'particules', 'Poussière d\'atterrissage', 'Nintendo, Supercell',
    '8 nuages qui s\'écartent le long du sol en 0,5 s, de 0,1 à 0,5 u, beige à 40 %.',
    'La poussière de la route de Cilaos.',
    function (s, k) { s.o.push(function (c) { var a = s.ai; if (a < 0 || a > .5) return; var p = a / .5; for (var i = 0; i < 8; i++) { var d = (i < 4 ? -1 : 1) * (i % 4 + 1) * s.u * .3 * p * 2.2; c.fillStyle = 'rgba(217,194,138,' + (.4 * (1 - p) * k) + ')'; c.beginPath(); c.arc(s.hx + d - s.u * .4, s.G - s.u * .12, s.u * (.1 + .4 * p), 0, 6.2832); c.fill(); } }); });
  R('eclaboussure-coco', 'particules', 'Éclaboussure', 'Nintendo, Epic Games',
    '18 gouttes bleutées lancées vers le haut, gravité 12 u/s², durée 0,8 s.',
    'L\'eau de coco qui gicle.',
    function (s, k) { s.o.push(function (c) { gerbe(c, { n: Math.round(18 * k), age: s.ai, dur: .8, ang0: -2.4, ang1: -.7, v0: s.u * 2, v1: s.u * 4.4, grav: s.u * 12, mode: 'rond', r: s.u * .07, col: 'rgba(200,235,255,.95)', x: s.cx, y: s.cy - s.RC * .5, seed: 55 }); }); });
  R('lueur-additive', 'particules', 'Lueur additive', 'Epic Games, Riot Games',
    '7 grandes taches de lumière (rayon 0,9 u) mélangées en addition, qui dérivent lentement.',
    'Lumière dorée dans le sous-bois.',
    function (s, k) { s.o.push(function (c) { c.save(); c.globalCompositeOperation = 'lighter'; for (var i = 0; i < 7; i++) { var x = s.W * (.1 + .8 * rnd(i)) + Math.sin(s.t * .8 + i) * s.u * .6, y = s.H * (.3 + .35 * rnd(i + 3)) + Math.cos(s.t * .6 + i) * s.u * .4, g = c.createRadialGradient(x, y, 0, x, y, s.u * .9); g.addColorStop(0, 'rgba(255,190,100,' + (.35 * k) + ')'); g.addColorStop(1, 'rgba(255,190,100,0)'); c.fillStyle = g; c.fillRect(x - s.u, y - s.u, s.u * 2, s.u * 2); } c.restore(); }); });
  R('confettis', 'particules', 'Confettis', 'King, Supercell',
    '40 rectangles de 4 couleurs qui tombent en tournant (retournement 3 Hz), durée 2 s.',
    'Confettis aux couleurs de La Réunion.',
    function (s, k) { s.o.push(function (c) { for (var i = 0; i < Math.round(40 * k); i++) { var l = s.ar - rnd(i) * .3; if (l < 0 || l > 2.2) continue; var x = s.W * rnd(i + 3) + Math.sin(l * 5 + i) * s.u * .3, y = -s.u * .3 + l * s.u * 3.4 * (.7 + rnd(i + 8) * .6); c.save(); c.translate(x, y); c.rotate(l * 4 + i); c.scale(1, Math.abs(Math.sin(l * 18.85 + i))); c.fillStyle = ['#ffd35a', '#d62839', '#2f8de0', '#6dae4d'][i % 4]; c.fillRect(-s.u * .09, -s.u * .05, s.u * .18, s.u * .1); c.restore(); } }); });

  /* ============ 8. INTERFACE ============ */
  R('bouton-etats', 'interface', 'Bouton à trois états', 'Apple (Human Interface Guidelines)',
    'Repos, survol, enfoncé : le bouton descend de 8 % de sa hauteur quand on appuie. Sans retour visuel, le joueur doute.',
    'Le bouton « Jouer » du menu.',
    function (s, k) { s.ui.push(function (c) { var et = s.t < 1 ? 0 : s.t < 1.6 ? 1 : s.t < 2 ? 2 : 0, w = s.u * 3, h = s.u * .95; bouton(c, s, s.W / 2 - w / 2, s.H * .84, w, h, 'Jouer', et); texte(c, s, ['repos', 'survol', 'enfoncé'][et], s.W / 2, s.H * .84 - s.u * .4, s.u * .38, '#fff8ec'); }); });
  R('apparition-rebond', 'interface', 'Apparition avec rebond', 'Apple, Supercell',
    'Un bouton apparaît de 0 à 100 % avec un ressort (0,5 s) au lieu de surgir d\'un coup.',
    'Le bouton « Rejouer » à la fin d\'un niveau.',
    function (s, k) { s.ui.push(function (c) { if (s.ar < 0) return; var q = ressort(s.ar, 14, 7), w = s.u * 3, h = s.u * .95; c.save(); c.translate(s.W / 2, s.H * .84 + h / 2); c.scale(q, q); bouton(c, s, -w / 2, -h / 2, w, h, 'Rejouer', 0); c.restore(); }); });
  R('cascade-boutons', 'interface', 'Apparition en cascade', 'Apple, Supercell',
    'Quatre éléments apparaissent à 0,12 s d\'écart : l\'œil lit dans l\'ordre, le menu paraît vivant.',
    'Les quatre entrées du menu des jeux.',
    function (s, k) { s.ui.push(function (c) { var w = s.u * 2, h = s.u * .8; for (var i = 0; i < 4; i++) { var q = ressort(s.t - .2 - i * .12 / k, 14, 7); if (q <= 0) continue; c.save(); c.translate(s.W * (.18 + i * .213), s.H * .86 + h / 2); c.scale(q, q); bouton(c, s, -w / 2, -h / 2, w, h, ['Jeux', 'Livres', 'Défi', 'Album'][i], 0); c.restore(); } }); });
  R('barre-eclat', 'interface', 'Barre de progression avec éclat', 'Supercell, Nintendo',
    'La barre se remplit avec une courbe lissée et un reflet clair la traverse toutes les secondes.',
    'La progression d\'un livre ou d\'un défi.',
    function (s, k) { s.ui.push(function (c) { var w = s.W * .7, h = s.u * .5, x = s.W * .15, y = s.H * .86, p = lis(s.t / 2.6); c.fillStyle = 'rgba(10,24,34,.7)'; rr(c, x, y, w, h, h / 2); c.fill(); c.save(); rr(c, x, y, Math.max(h, w * p), h, h / 2); c.clip(); c.fillStyle = '#6dae4d'; c.fillRect(x, y, w, h); var gx = x + ((s.t * 1.2) % 1) * (w * p + h * 3) - h * 2; c.fillStyle = 'rgba(255,255,255,' + (.55 * k) + ')'; c.beginPath(); c.moveTo(gx, y); c.lineTo(gx + h * 1.2, y); c.lineTo(gx + h * .6, y + h); c.lineTo(gx - h * .6, y + h); c.fill(); c.restore(); texte(c, s, Math.round(p * 100) + ' %', s.W / 2, y - h * .8, s.u * .4, '#fff8ec'); }); });
  R('transition-iris', 'interface', 'Transition en iris', 'Cinéma, Nintendo',
    'Un cercle qui s\'ouvre ou se ferme sur le héros en 0,6 s : le changement d\'écran garde un point d\'ancrage.',
    'Passer d\'un niveau à l\'autre.',
    function (s, k) { s.p.push(function (c) { var d = Math.hypot(s.W, s.H), r = s.t < .6 ? d * lis(s.t / .6) : s.t > 2.5 ? d * (1 - lis((s.t - 2.5) / .7)) : d; if (r >= d) return; c.save(); c.beginPath(); c.rect(0, 0, s.W, s.H); c.arc(s.hx, s.hy, Math.max(r, .01), 0, 6.2832, true); c.fillStyle = '#10202a'; c.fill('evenodd'); c.restore(); }); });
  R('menu-ressort', 'interface', 'Menu qui monte avec ressort', 'Apple, Supercell',
    'Le panneau monte du bas en 0,4 s avec un dépassement de 8 % puis se pose.',
    'Le menu de pause.',
    function (s, k) { s.ui.push(function (c) { var ph = s.H * .34, q = ressort(s.t - .1, 12, 6), y = s.H - ph * q; c.fillStyle = 'rgba(10,24,34,.9)'; rr(c, s.W * .1, y, s.W * .8, ph + s.u, s.u * .35); c.fill(); for (var i = 0; i < 3; i++) texte(c, s, ['Continuer', 'Réglages', 'Quitter'][i], s.W / 2, y + ph * (.2 + i * .27), s.u * .55, '#fff8ec'); }); });
  R('nombre-saute', 'interface', 'Nombre qui saute', 'Supercell, King',
    'À chaque gain, le chiffre grossit de 35 % et revient en 0,3 s.',
    'Le score d\'une partie de Cascade péi.',
    function (s, k) { s.ui.push(function (c) { var ev = [0, .5, 1], a = s.ai, n = ev.filter(function (e) { return a >= e; }).length, last = n ? ev[n - 1] : -9, pop = 1 + .35 * env(a - last, .3) * k; c.save(); c.translate(s.W * .5, s.H * .1); c.scale(pop, pop); texte(c, s, 'Score ' + (1000 + 50 * n), 0, 0, s.u * .9, '#fff8ec', '#10202a'); c.restore(); }); });
  R('icone-douce', 'interface', 'Icône qui respire', 'Nintendo, Apple',
    'Une icône qui gonfle de 6 % toutes les 2 s attire le regard sans le presser : jamais de compte à rebours ni de rouge urgent.',
    'Le défi du jour, toujours disponible.',
    function (s, k) { s.ui.push(function (c) { var q = 1 + .06 * Math.sin(s.t * 3.14) * k; c.save(); c.translate(s.W * .12, s.H * .13); c.scale(q, q); letchi(c, s.u * .6, 0, 0, 0); c.restore(); texte(c, s, 'Défi du jour', s.W * .12 + s.u * 1.1, s.H * .13, s.u * .5, '#fff8ec', '#10202a', 'left'); }); });
  R('toast-doux', 'interface', 'Message qui glisse doucement', 'Apple, Nintendo',
    'Un message de 1,2 s qui monte de 0,5 u et se fond, ton chaleureux, jamais culpabilisant.',
    '« Bien joué, continue à ton rythme. »',
    function (s, k) { s.ui.push(function (c) { var a = s.ar; if (a < 0 || a > 1.6) return; var al = lis(a / .25) * (1 - lis((a - 1.2) / .3)); c.globalAlpha = al; var w = s.u * 7.6, y = s.H * .86 - s.u * .5 * lis(a / .25); c.fillStyle = 'rgba(10,24,34,.88)'; rr(c, s.W / 2 - w / 2, y, w, s.u * 1.1, s.u * .55); c.fill(); texte(c, s, 'Bien joué, continue à ton rythme', s.W / 2, y + s.u * .55, s.u * .42, '#fff8ec'); c.globalAlpha = 1; }); });
  R('zones-tactiles', 'interface', 'Zones tactiles loin des bords', 'Apple (Human Interface Guidelines), retour d\'expérience Apple Books',
    'Les boutons restent à plus de 1,2 u des bords : sur iPhone et iPad, un toucher près du bord peut tourner la page ou ouvrir un geste du système.',
    'Tous les boutons des EPUB interactifs.',
    function (s, k) { s.ui.push(function (c) { var m = s.u * 1.2; c.save(); c.fillStyle = 'rgba(214,40,57,.28)'; c.fillRect(0, 0, m, s.H); c.fillRect(s.W - m, 0, m, s.H); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = s.u * .04; for (var i = -s.H; i < s.H; i += s.u * .5) { c.beginPath(); c.moveTo(0, i); c.lineTo(m, i + m); c.moveTo(s.W - m, i); c.lineTo(s.W, i + m); c.stroke(); } c.restore(); texte(c, s, 'bords à éviter', s.W / 2, s.H * .1, s.u * .45, '#ffd35a', '#10202a'); for (var j = 0; j < 3; j++) { var q = 1 + .05 * Math.sin(s.t * 4 + j) * k; c.save(); c.translate(s.W * (.3 + j * .2), s.H * .86); c.scale(q, q); pt(c, 0, 0, s.u * .5, '#ffd35a'); c.restore(); } }); });

  /* ============ 9. GUIDAGE ============ */
  function bulle(c, s, x, y, lib, al) { c.save(); c.globalAlpha = al == null ? 1 : al; c.font = '800 ' + Math.round(s.u * .42) + 'px system-ui,sans-serif'; var w = c.measureText ? c.measureText(lib).width + s.u * .8 : s.u * 5; c.fillStyle = '#fff8ec'; rr(c, x - w / 2, y - s.u * .5, w, s.u, s.u * .3); c.fill(); c.beginPath(); c.moveTo(x - s.u * .2, y + s.u * .5); c.lineTo(x, y + s.u * .8); c.lineTo(x + s.u * .2, y + s.u * .5); c.fill(); texte(c, s, lib, x, y, s.u * .42, '#1b2a2f'); c.restore(); }
  R('aide-au-besoin', 'guidage', 'Explication au moment du besoin', 'Naughty Dog (Uncharted), Nintendo',
    'Le geste est expliqué la première fois qu\'il sert, et la bulle disparaît dès qu\'il est fait. Pas de long tutoriel avant de jouer.',
    '« Glisse vers le coco » juste avant le premier saut.',
    function (s, k) { s.ui.push(function (c) { if (s.t > .5) return; bulle(c, s, s.hx, s.hy - s.R * 2.2, 'Glisse vers le coco', 1 - lis((s.t - .3) / .2)); }); });
  R('main-fantome', 'guidage', 'Main fantôme', 'Jeux mobiles (Supercell, King)',
    'Un doigt translucide (50 %) montre le geste en boucle, puis disparaît dès que le joueur le fait.',
    'Montrer comment glisser un fruit.',
    function (s, k) { s.ui.push(function (c) { if (s.t > 2.6) return; var p = lis((s.t % 1.2) / 1.0), x0 = s.W / 2 - 3.4 * s.u, x1 = s.W / 2 - 1.05 * s.u, y = s.G - s.R; c.strokeStyle = 'rgba(255,255,255,.5)'; c.setLineDash([s.u * .12, s.u * .1]); c.lineWidth = s.u * .05; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); c.setLineDash([]); c.globalAlpha = .55 * k; doigt(c, x0 + (x1 - x0) * p, y + s.u * .2, s.u, p > .05); c.globalAlpha = 1; }); });
  R('introduction-progressive', 'guidage', 'Introduction progressive', 'Nintendo (Super Mario Bros., monde 1-1)',
    'Une seule idée à la fois : se déplacer, puis sauter (1 s), puis couper (2 s). Les suivantes restent grisées « bientôt ».',
    'Les niveaux 1 à 3 de chaque jeu.',
    function (s, k) { s.ui.push(function (c) { var noms = ['Glisser', 'Sauter', 'Couper']; for (var i = 0; i < 3; i++) { var on = s.t >= i, q = on ? ressort(s.t - i, 18, 8) : 1, x = s.W * (.22 + i * .28), y = s.H * .86; c.save(); c.translate(x, y); c.scale(q, q); c.fillStyle = on ? '#ffd35a' : 'rgba(255,255,255,.2)'; rr(c, -s.u * 1.1, -s.u * .5, s.u * 2.2, s.u, s.u * .3); c.fill(); texte(c, s, on ? noms[i] : 'bientôt', 0, 0, s.u * .42, on ? '#3a2a05' : '#fff8ec'); c.restore(); } }); });
  R('espace-sur', 'guidage', 'Espace pour essayer', 'Nintendo, Valve',
    'Une zone d\'essai délimitée où rien ne se perd : le joueur apprend sans peur de l\'échec.',
    'La première manche de chaque jeu.',
    function (s, k) { s.o.push(function (c) { var x0 = s.W / 2 - 4 * s.u, x1 = s.W / 2 + 2 * s.u; c.strokeStyle = 'rgba(155,227,122,' + (.9 * k) + ')'; c.lineWidth = s.u * .08; c.setLineDash([s.u * .3, s.u * .18]); c.beginPath(); c.moveTo(x0, s.G + s.u * .35); c.lineTo(x1, s.G + s.u * .35); c.stroke(); c.setLineDash([]); [x0, x1].forEach(function (x) { c.fillStyle = '#8b5a2b'; c.fillRect(x - s.u * .06, s.G - s.u * .5, s.u * .12, s.u * .85); }); texte(c, s, 'Essai libre : rien ne se perd', (x0 + x1) / 2, s.G + s.u * .8, s.u * .42, '#9be37a', '#10202a'); }); });
  R('indice-temporise', 'guidage', 'Indice temporisé', 'Nintendo, Valve',
    'Après 1,7 s sans action, une bulle propose un indice. Elle ne presse pas, ne clignote pas, ne compte pas à rebours.',
    'Un coup de pouce discret pour le quiz.',
    function (s, k) { s.ui.push(function (c) { if (s.t < 1.7) return; var al = lis((s.t - 1.7) / .3), q = 1 + .03 * Math.sin(s.t * 2.5); c.save(); c.translate(s.cx, s.cy - s.RC * 2.4); c.scale(q, q); bulle(c, s, 0, 0, 'Un indice, si tu veux', al); c.restore(); }); });
  R('objectif-surligne', 'guidage', 'Objectif surligné', 'Naughty Dog, Nintendo',
    'Le décor s\'assombrit à 50 % autour de l\'objectif et un anneau le met en valeur : un seul point de regard.',
    'La bonne maison à protéger pendant le cyclone.',
    function (s, k) { s.post.spot = { x: s.cx, y: s.cy, r: s.u * 1.4, a: .5 * k }; s.o.push(function (c) { var p = (s.t * .8) % 1; c.strokeStyle = 'rgba(255,211,90,' + (1 - p) + ')'; c.lineWidth = s.u * .08; c.beginPath(); c.arc(s.cx + s.c.dx, s.cy, s.RC * (1.2 + .5 * p), 0, 6.2832); c.stroke(); }); });
  R('fleche-douce', 'guidage', 'Flèche qui flotte', 'Nintendo',
    'Une flèche qui monte et descend de 0,25 u (0,6 Hz) au-dessus de l\'objectif : indication constante mais calme.',
    'La destination d\'une livraison.',
    function (s, k) { s.o.push(function (c) { var y = s.cy - s.RC - s.u * (1.1 + .25 * Math.sin(s.t * 4 * k)); c.fillStyle = '#ffd35a'; c.beginPath(); c.moveTo(s.cx - s.u * .35, y - s.u * .3); c.lineTo(s.cx + s.u * .35, y - s.u * .3); c.lineTo(s.cx, y + s.u * .3); c.closePath(); c.fill(); }); });
  R('repetition-variee', 'guidage', 'Répétition variée', 'Nintendo (design de niveaux)',
    'Le même geste trois fois avec des variations (fruit, couleur, vitesse) : on apprend sans s\'ennuyer.',
    'Couper trois fruits différents.',
    function (s, k) { s.ui.push(function (c) { texte(c, s, 'Même geste, trois fruits', s.W / 2, s.H * .08, s.u * .5, '#fff8ec', '#10202a'); ['#d62839', '#f2c14e', '#6dae4d'].forEach(function (col, i) { var x = s.W * (.35 + i * .15), y = s.H * .2, ok = s.t > .8 + i * .8, q = ok ? ressort(s.t - .8 - i * .8, 20, 8) : 1; pt(c, x, y, s.u * .5, col); if (ok) { c.save(); c.translate(x, y); c.scale(q, q); c.strokeStyle = '#fff'; c.lineWidth = s.u * .12; c.lineCap = 'round'; c.beginPath(); c.moveTo(-s.u * .25, 0); c.lineTo(-s.u * .05, s.u * .2); c.lineTo(s.u * .3, -s.u * .2); c.stroke(); c.restore(); } }); }); });
  R('essai-sans-risque', 'guidage', 'Rater sans conséquence', 'Celeste, Nintendo',
    'Le héros retombe à côté, un mot doux apparaît, il revient au point de départ en 0,6 s : aucune perte.',
    '« Pas grave, on réessaie ! »',
    function (s, k) { s.h.dx -= s.u * .9 * k * (s.base.air ? lis(s.base.p) : 1 - lis((s.ai - 1) / .6)); s.ui.push(function (c) { if (s.ai < .3 || s.ai > 1.4) return; bulle(c, s, s.hx + s.h.dx, s.hy - s.R * 2.2, 'Pas grave, on réessaie !', lis((s.ai - .3) / .2)); }); });
  R('fin-douce', 'guidage', 'Fin de partie douce', 'Supercell, Nintendo',
    'Un gros bouton « Rejouer », un petit « Plus tard », aucun compte à rebours : la décision appartient au joueur.',
    'L\'écran de fin de niveau.',
    function (s, k) { s.ui.push(function (c) { var a = s.ar - .2; if (a < 0) return; var q = lis(a / .3); c.fillStyle = 'rgba(10,24,34,' + (.55 * q) + ')'; c.fillRect(0, 0, s.W, s.H); c.save(); c.globalAlpha = q; texte(c, s, 'On réessaie ?', s.W / 2, s.H * .38, s.u * .9, '#fff8ec', '#10202a'); bouton(c, s, s.W / 2 - s.u * 1.7, s.H * .48, s.u * 3.4, s.u * 1.1, 'Rejouer', 0); texte(c, s, 'Plus tard', s.W / 2, s.H * .72, s.u * .45, 'rgba(255,248,236,.8)'); c.restore(); }); });

  /* ============ 10. CONFORT ============ */
  R('intensite-reglable', 'confort', 'Intensité réglable', 'Naughty Dog (The Last of Us Part II), Microsoft',
    'Un curseur de 0 à 100 % pour chaque effet fort (secousse, flash). Le joueur sensible au mouvement garde le contrôle.',
    'Réglage de la secousse dans chaque jeu.',
    function (s, k) { var v = .5 + .5 * Math.sin(s.t * 2); s.cam.x += sinus(s.ai, 17, .32) * s.u * .18 * v * 2 * k; s.ui.push(function (c) { var w = s.W * .5, x = s.W * .25, y = s.H * .17; c.fillStyle = 'rgba(255,255,255,.25)'; rr(c, x, y, w, s.u * .2, s.u * .1); c.fill(); c.fillStyle = '#ffd35a'; rr(c, x, y, w * v, s.u * .2, s.u * .1); c.fill(); pt(c, x + w * v, y + s.u * .1, s.u * .3, '#fff8ec'); texte(c, s, 'Secousse ' + Math.round(v * 100) + ' %', s.W / 2, y - s.u * .6, s.u * .45, '#fff8ec', '#10202a'); }); });
  R('mouvement-reduit', 'confort', 'Mouvement réduit au choix', 'Apple, Microsoft (accessibilité)',
    'Un interrupteur dans les réglages réduit les secousses à 15 % et garde l\'essentiel : à la main du joueur, jamais imposé.',
    'Option « Mouvement réduit » dans le menu.',
    function (s, k) { var on = s.t >= 1.6; s.cam.x += sinus(s.t % .8, 17, .32) * s.u * .18 * (on ? .15 : 1) * k; s.ui.push(function (c) { var x = s.W * .78, y = s.H * .1, w = s.u * 1.5, h = s.u * .75; c.fillStyle = on ? '#6dae4d' : 'rgba(255,255,255,.3)'; rr(c, x, y, w, h, h / 2); c.fill(); pt(c, x + (on ? w - h / 2 : h / 2), y + h / 2, h * .38, '#fff8ec'); texte(c, s, 'Mouvement réduit', x - s.u * .3, y + h / 2, s.u * .42, '#fff8ec', '#10202a', 'right'); }); });
  R('daltonisme', 'confort', 'Lisible sans les couleurs', 'Microsoft, Naughty Dog',
    'Forme, motif et couleur disent la même chose : jamais la couleur seule. Environ 1 garçon sur 12 confond le rouge et le vert.',
    'Fruits mûrs et verts reconnaissables sans la couleur.',
    function (s, k) { panneau(s, function (c, x, y, w, h) { texte(c, s, 'Forme + motif + couleur', x + w / 2, y + h * .14, s.u * .5, '#ffd35a'); var sel = Math.floor(s.t / .8) % 3; for (var i = 0; i < 3; i++) { var cx = x + w * (.2 + i * .3), cy = y + h * .58, r = s.u * .8; c.save(); c.translate(cx, cy); c.fillStyle = ['#d62839', '#4d9a4a', '#2f8de0'][i]; c.beginPath(); if (i === 0) c.arc(0, 0, r, 0, 6.2832); else if (i === 1) c.rect(-r, -r, 2 * r, 2 * r); else { c.moveTo(0, -r); c.lineTo(r, r); c.lineTo(-r, r); c.closePath(); } c.fill(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = s.u * .07; c.beginPath(); if (i === 0) { c.arc(0, 0, r * .45, 0, 6.2832); } else if (i === 1) { for (var j = -2; j <= 2; j++) { c.moveTo(-r, j * r * .4); c.lineTo(r, j * r * .4); } } else { c.moveTo(-r * .4, r * .5); c.lineTo(r * .4, -r * .1); c.moveTo(r * .4, r * .5); c.lineTo(-r * .4, -r * .1); } c.stroke(); if (i === sel) { c.strokeStyle = '#ffd35a'; c.lineWidth = s.u * .1; c.beginPath(); c.arc(0, 0, r * 1.35, 0, 6.2832); c.stroke(); } c.restore(); } }); }, { demo: 'schéma' });
  R('gros-boutons', 'confort', 'Gros boutons', 'Apple (44 points minimum), Microsoft',
    'Une cible tactile d\'au moins 44 points de côté, avec un espace de 8 points entre deux boutons.',
    'Boutons des livres pour les enfants.',
    function (s, k) { s.ui.push(function (c) { var w = s.u * 2.4, h = s.u * 1.1, x = s.W / 2 - w / 2, y = s.H * .8; bouton(c, s, x, y, w, h, 'Suivant', 0); c.strokeStyle = '#9be37a'; c.lineWidth = s.u * .05; c.setLineDash([s.u * .1, s.u * .08]); c.strokeRect(x - s.u * .15, y - s.u * .15, w + s.u * .3, h + s.u * .3); c.setLineDash([]); texte(c, s, '44 pt au minimum', s.W / 2, y - s.u * .55, s.u * .42, '#9be37a', '#10202a'); doigt(c, x + w * (.5 + .12 * Math.sin(s.t * 3)), y + h * .6, s.u * .8, false); }); });
  R('texte-lisible', 'confort', 'Texte lisible sur l\'image', 'Naughty Dog, jeux mobiles',
    'Contour sombre de 16 % de la taille du texte et voile à 35 % derrière : lisible sur n\'importe quelle photo.',
    'L\'écran titre sur une photo du lagon.',
    function (s, k) { panneau(s, function (c, x, y, w, h) { c.save(); rr(c, x, y, w, h, s.u * .3); c.clip(); for (var i = 0; i < 24; i++) { c.fillStyle = i % 2 ? '#e8d28a' : '#56a0b8'; c.fillRect(x + i * w / 24, y, w / 24, h); } c.fillStyle = 'rgba(10,24,34,' + (.35 * k) + ')'; c.fillRect(x + w / 2, y, w / 2, h); c.restore(); texte(c, s, 'Lis-moi', x + w * .25, y + h * .5, s.u * .9, '#fff8ec'); texte(c, s, 'Lis-moi', x + w * .75, y + h * .5, s.u * .9, '#fff8ec', '#10202a'); texte(c, s, 'sans', x + w * .25, y + h * .85, s.u * .4, '#10202a'); texte(c, s, 'avec contour et voile', x + w * .75, y + h * .85, s.u * .4, '#fff8ec', '#10202a'); }); }, { demo: 'schéma' });
  R('appui-visible', 'confort', 'Retour visuel d\'appui', 'Apple (retour haptique), jeux mobiles',
    'À chaque toucher : le bouton s\'enfonce de 6 % et un anneau s\'élargit en 0,4 s. Une vibration n\'existe pas sur tous les appareils : l\'image la remplace toujours.',
    'Tous les boutons des jeux.',
    function (s, k) { s.ui.push(function (c) { var a = s.t - .7, w = s.u * 3, h = s.u * .95, x = s.W / 2 - w / 2, y = s.H * .82, et = (a > 0 && a < .3) ? 2 : 0; bouton(c, s, x, y, w, h, 'Toucher', et); if (a > 0 && a < .4) { var p = a / .4; c.strokeStyle = 'rgba(255,255,255,' + (1 - p) + ')'; c.lineWidth = s.u * .08; c.beginPath(); c.arc(s.W / 2, y + h * .5, s.u * (.4 + 1.8 * p * k), 0, 6.2832); c.stroke(); } if (a > -.2 && a < .5) doigt(c, s.W / 2, y + h * .6, s.u, a > 0); }); });
  R('pause-douce', 'confort', 'Pause qui laisse respirer', 'Nintendo, Apple',
    'Le jeu se fige, le décor se floute à 60 % et un cercle respire lentement (1,8 s) : on reprend quand on veut.',
    'La pause d\'un quiz.',
    function (s, k) { s.post.dof = .6 * k; s.ui.push(function (c) { if (s.tr < T.rec) return; var a = s.tr - T.rec, q = lis(a / .3), r = s.u * (1.1 + .35 * Math.sin(a * 1.8 * 3.14)); c.save(); c.globalAlpha = q; c.fillStyle = 'rgba(10,24,34,.5)'; c.fillRect(0, 0, s.W, s.H); c.fillStyle = 'rgba(255,248,236,.25)'; c.beginPath(); c.arc(s.W / 2, s.H * .45, r * 1.3, 0, 6.2832); c.fill(); c.fillStyle = 'rgba(255,248,236,.55)'; c.beginPath(); c.arc(s.W / 2, s.H * .45, r, 0, 6.2832); c.fill(); texte(c, s, 'On respire', s.W / 2, s.H * .7, s.u * .8, '#fff8ec'); c.restore(); }); }, { tm: function (t) { return t < T.rec ? t : T.rec; } });
  R('contraste-renforce', 'confort', 'Contraste renforcé', 'Microsoft, Apple (accessibilité)',
    'Un mode qui assombrit le décor de 30 %, épaissit les contours (0,1 u) et grossit les textes : pour la basse vision.',
    'Option « Contraste renforcé ».',
    function (s, k) { var on = s.t >= 1.6; if (on) { s.h.out = s.u * .1; s.c.out = s.u * .1; s.p.push(function (c) { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(0, 0, s.W, s.H); }); } s.ui.push(function (c) { texte(c, s, on ? 'Contraste renforcé : activé' : 'Contraste normal', s.W / 2, s.H * .1, s.u * (on ? .6 : .45), on ? '#ffffff' : '#fff8ec', '#000000'); }); });
  R('qualite-adaptative', 'confort', 'Qualité adaptative', 'Epic Games, Nintendo',
    'Si la fluidité passe sous 45 images par seconde, la résolution baisse de 25 % puis remonte quand tout va bien : jamais de saccades.',
    'Garder les jeux fluides sur un vieil iPhone.',
    function (s, k) { var t = s.t, fps = t < 1 ? 60 : t < 1.4 ? 60 - (t - 1) / .4 * 22 : t < 1.8 ? 38 : 38 + lis((t - 1.8) / .6) * 20, res = t < 1.8 ? 1 : 1 - .25 * lis((t - 1.8) / .3) * (t < 2.6 ? 1 : 1 - lis((t - 2.6) / .5)); panneau(s, function (c, x, y, w, h) { texte(c, s, 'Images par seconde : ' + Math.round(fps), x + w * .5, y + h * .2, s.u * .5, fps < 45 ? '#ff9f43' : '#9be37a'); c.fillStyle = 'rgba(255,255,255,.2)'; rr(c, x + w * .1, y + h * .35, w * .8, s.u * .3, s.u * .15); c.fill(); c.fillStyle = fps < 45 ? '#ff9f43' : '#9be37a'; rr(c, x + w * .1, y + h * .35, w * .8 * fps / 60, s.u * .3, s.u * .15); c.fill(); texte(c, s, 'Résolution : ' + Math.round(res * 100) + ' %', x + w * .5, y + h * .65, s.u * .5, '#ffd35a'); c.fillStyle = 'rgba(255,255,255,.2)'; rr(c, x + w * .1, y + h * .78, w * .8, s.u * .3, s.u * .15); c.fill(); c.fillStyle = '#ffd35a'; rr(c, x + w * .1, y + h * .78, w * .8 * res, s.u * .3, s.u * .15); c.fill(); }); }, SCH);
  R('mode-calme', 'confort', 'Mode calme', 'Nintendo (Animal Crossing), charte Kwélafé « Mi vé zoué trankil »',
    'Vitesse à 60 %, couleurs adoucies, aucune secousse, aucun flash : le jeu garde son sens sans bousculer.',
    'Le mode « Mi vé zoué trankil » de tous les jeux.',
    function (s, k) { s.post.tint = [255, 235, 210, .16 * k]; s.post.vig = .18 * k; s.ui.push(function (c) { texte(c, s, 'Mi vé zoué trankil', s.W / 2, s.H * .1, s.u * .7, '#fff8ec', '#10202a'); }); }, { tm: function (t, k) { return t * (1 - .4 * k); } });

  /* ---------- rendu ---------- */
  function dessineCible(c, s) {
    c.save(); c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(s.cx + s.c.dx, s.G + s.u * .05, s.RC * .9, s.RC * .2, 0, 0, 6.2832); c.fill();
    c.translate(s.cx + s.c.dx, s.cy + s.c.dy + s.RC); c.rotate(s.c.r); c.scale(s.c.sx, s.c.sy); c.translate(0, -s.RC); coco(c, s.RC, s.c.flash, s.c.out); c.restore();
  }
  function dessineHero(c, s, al) {
    var h = s.h; c.save(); c.globalAlpha = al == null ? h.a : al; c.translate(s.hx + h.dx, s.hy + h.dy + s.R); c.rotate(h.r); c.scale(h.sx, h.sy); c.translate(0, -s.R); letchi(c, s.R, h.flash, h.glow, h.out); c.restore();
  }
  function rendre(canvas, t, ids, k, opt) {
    var c = canvas.getContext('2d'), W = canvas.width, H = canvas.height; k = k == null ? 1 : k;
    var fs = (ids || []).map(function (i) { return PAR[i]; }).filter(Boolean), tr = ((t % DUREE) + DUREE) % DUREE, tt = tr;
    fs.forEach(function (f) { if (f.tm) tt = f.tm(tt, k); });
    var s = etat(tt, W, H, k); s.tr = tr; s.reflet = 0;
    fs.forEach(function (f) { f.f(s, k); });
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H);
    c.save(); var pv = s.pivot || { x: W / 2, y: H / 2 };
    c.translate(pv.x + s.cam.x, pv.y + s.cam.y); c.rotate(s.cam.r); c.scale(s.cam.z, s.cam.z); c.translate(-pv.x, -pv.y);
    fond(c, s); s.b.forEach(function (h) { h(c, s); });
    if (s.post.dof > 0) { var fl = flou(canvas, 5); if (fl) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.globalAlpha = cl(s.post.dof, 0, 1); c.drawImage(fl, 0, 0, W, H); c.restore(); } }
    if (s.reflet) {
      c.save(); c.translate(0, 2 * s.G + s.u * .1); c.scale(1, -1); c.globalAlpha = .3 * cl(s.reflet, 0, 1); dessineHero(c, s, .3 * cl(s.reflet, 0, 1)); c.restore();
      c.strokeStyle = 'rgba(255,255,255,' + (.25 * s.reflet) + ')'; c.lineWidth = s.u * .04; for (var q = 0; q < 5; q++) { c.beginPath(); c.moveTo(s.hx - s.u * 1.2, s.G + s.u * (.2 + q * .18)); c.lineTo(s.hx + s.u * 1.2 + Math.sin(s.t * 3 + q) * s.u * .2, s.G + s.u * (.2 + q * .18)); c.stroke(); }
    }
    dessineCible(c, s); s.m.forEach(function (h) { h(c, s); });
    c.save(); c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(s.hx + s.h.dx, s.G + s.u * .05, s.R * (.9 - .25 * Math.min(1, -s.base.y / (2 * s.u) * 1.6)), s.R * .2, 0, 0, 6.2832); c.fill(); c.restore();
    dessineHero(c, s); s.o.forEach(function (h) { h(c, s); });
    c.restore();
    s.p.forEach(function (h) { h(c, s); });
    var P = s.post;
    if (P.tint) { c.fillStyle = 'rgba(' + P.tint[0] + ',' + P.tint[1] + ',' + P.tint[2] + ',' + P.tint[3] + ')'; c.fillRect(0, 0, W, H); }
    if (P.bloom > 0) { var bl = flou(canvas, 8); if (bl) { var b2 = tmp('bloom', bl.width, bl.height), bc = b2.getContext('2d'); bc.globalCompositeOperation = 'source-over'; bc.clearRect(0, 0, b2.width, b2.height); bc.drawImage(bl, 0, 0); bc.globalCompositeOperation = 'multiply'; bc.drawImage(bl, 0, 0); bc.drawImage(bl, 0, 0); bc.drawImage(bl, 0, 0); bc.globalCompositeOperation = 'source-over'; bc.fillStyle = 'rgba(0,0,0,.25)'; bc.fillRect(0, 0, b2.width, b2.height); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.globalCompositeOperation = 'lighter'; c.globalAlpha = cl(.6 * P.bloom, 0, 1); c.drawImage(b2, 0, 0, W, H); c.restore(); } }
    if (P.chroma > .01) { var o = tmp('chroma', W, H); if (o) { var oc = o.getContext('2d'), d = s.u * .12 * P.chroma; oc.globalCompositeOperation = 'source-over'; oc.clearRect(0, 0, W, H); oc.drawImage(canvas, 0, 0); oc.globalCompositeOperation = 'multiply'; oc.fillStyle = '#ff2020'; oc.fillRect(0, 0, W, H); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .22; c.drawImage(o, d, 0); oc.globalCompositeOperation = 'source-over'; oc.drawImage(canvas, 0, 0); oc.globalCompositeOperation = 'multiply'; oc.fillStyle = '#2020ff'; oc.fillRect(0, 0, W, H); c.drawImage(o, -d, 0); c.restore(); } }
    if (P.spot && P.spot.a > .01) { var sp = P.spot, g = c.createRadialGradient(sp.x, sp.y, sp.r * .5, sp.x, sp.y, sp.r * 2.4); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + sp.a + ')'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    if (P.vig > 0) { var v = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.hypot(W, H) * .6); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,' + cl(P.vig, 0, .9) + ')'); c.fillStyle = v; c.fillRect(0, 0, W, H); }
    if (P.grain > 0) { var fr = Math.floor(tr * 24); for (var i = 0; i < 300; i++) { var rx = rnd(i * 7 + fr * 131), ry = rnd(i * 13 + fr * 71); c.fillStyle = (i % 2 ? 'rgba(255,255,255,' : 'rgba(0,0,0,') + (P.grain * 1.6) + ')'; c.fillRect(rx * W, ry * H, Math.max(1, s.u * .05), Math.max(1, s.u * .05)); } }
    if (P.bars > 0) { c.fillStyle = '#000'; c.fillRect(0, 0, W, H * P.bars); c.fillRect(0, H * (1 - P.bars), W, H * P.bars); }
    s.ui.forEach(function (h) { h(c, s); });
    return s;
  }

  /* ---------- conseiller, fiche, contrôle ---------- */
  var TYPES = {
    quiz: ['depassement', 'banniere', 'etoiles', 'compteur-roule', 'mise-en-scene', 'objectif-surligne', 'indice-temporise', 'fin-douce', 'texte-lisible', 'score-flottant'],
    memory: ['carte-collection', 'ecrase-etire', 'etoiles', 'combo', 'confettis', 'espace-sur', 'repetition-variee', 'gros-boutons'],
    course: ['camera-amortie', 'camera-devance', 'acceleration-douce', 'ruban', 'poussiere', 'parallaxe', 'pardon-collision', 'glisser-plutot-que-toucher', 'qualite-adaptative'],
    match3: ['combo', 'depassement', 'etincelles', 'score-flottant', 'aimant-particules', 'feu-artifice', 'introduction-progressive', 'pardon-collision', 'aimant-visee'],
    ferme: ['respiration', 'vent-herbes', 'jour-nuit', 'brume', 'pluie-letchis', 'serie-flamme', 'toast-doux', 'mode-calme', 'fleche-douce'],
    atelier: ['anticipation', 'depassement', 'fumee', 'lueur-additive', 'bulles', 'main-fantome', 'aide-au-besoin', 'espace-sur', 'mode-calme'],
    plateforme: ['coyote', 'tampon-saut', 'saut-variable', 'correction-coin', 'ecrase-etire', 'poussiere', 'arret-impact', 'tremblement', 'pardon-collision']
  };
  var FORTS = ['tremblement', 'aberration', 'arret-impact', 'bandes-cinema', 'coup-de-zoom', 'flash-impact'];
  function conseiller(o) {
    o = o || {}; var base = (TYPES[o.type] || TYPES.quiz).slice(), ids = base.concat(['intensite-reglable', 'zones-tactiles']);
    var doux = o.public === 'petit' || o.mode === 'trankil';
    if (o.public === 'petit') ids = ids.concat(['gros-boutons', 'essai-sans-risque', 'mode-calme']);
    if (o.mode === 'trankil') ids = ids.concat(['mode-calme', 'respiration']);
    if (doux) ids = ids.filter(function (i) { return FORTS.indexOf(i) < 0; });
    var vu = {}, out = []; ids.forEach(function (i) { if (!vu[i] && PAR[i]) { vu[i] = 1; out.push(i); } });
    out = out.slice(0, 12);
    return { ids: out, texte: out.length + ' techniques pour un jeu de type ' + (TYPES[o.type] ? o.type : 'quiz') + (doux ? ', ton doux (sans effets forts)' : '') + '.' };
  }
  function fiche(ids) {
    var l = ['Fiche KwFX Studios : ' + ids.length + ' technique' + (ids.length > 1 ? 's' : ''), ''];
    ids.forEach(function (i, n) { var f = PAR[i]; if (!f) return; l.push((n + 1) + '. ' + f.n + ' (' + FAM(f.fam).n + ')', '   Inspiration : ' + f.src, '   Réglage : ' + f.quoi, '   Idée péi : ' + f.pei, ''); });
    l.push('À éviter : récompense cachée, voix, minuteur culpabilisant, effet fort pour les petits.', 'kwelafeproduction.com');
    return l.join('\n');
  }
  function FAM(id) { for (var i = 0; i < FAMILLES.length; i++) if (FAMILLES[i].id === id) return FAMILLES[i]; return { n: id }; }
  function verifier() {
    var rem = [], vu = {}, nf = {};
    LISTE.forEach(function (f) {
      if (vu[f.id]) rem.push('doublon : ' + f.id); vu[f.id] = 1; nf[f.fam] = (nf[f.fam] || 0) + 1;
      ['n', 'src', 'quoi', 'pei'].forEach(function (c) { if (!f[c] || f[c].length < 8) rem.push(f.id + ' : champ ' + c + ' vide'); if (/[—–]/.test(f[c] || '')) rem.push(f.id + ' : tiret long dans ' + c); });
      if (typeof f.f !== 'function') rem.push(f.id + ' : pas de démonstration');
    });
    if (LISTE.length !== 100) rem.push('attendu 100 techniques, trouvé ' + LISTE.length);
    FAMILLES.forEach(function (fa) { if (nf[fa.id] !== 10) rem.push('famille ' + fa.id + ' : ' + (nf[fa.id] || 0) + ' au lieu de 10'); });
    return { ok: !rem.length, remarques: rem, total: LISTE.length };
  }

  var API = { version: VERSION, duree: DUREE, liste: LISTE.map(function (f) { return { id: f.id, fam: f.fam, n: f.n, src: f.src, quoi: f.quoi, pei: f.pei, demo: f.demo }; }),
    familles: FAMILLES, par: function (id) { var f = PAR[id]; return f ? { id: f.id, fam: f.fam, n: f.n, src: f.src, quoi: f.quoi, pei: f.pei, demo: f.demo } : null; },
    rendre: rendre, conseiller: conseiller, fiche: fiche, maths: MATHS, verifier: verifier, types: Object.keys(TYPES), _interne: PAR };
  global.KwFX_STUDIOS = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
