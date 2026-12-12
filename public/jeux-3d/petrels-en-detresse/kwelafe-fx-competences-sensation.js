/*! KwFX Compétences, lot 4 : sensation de jeu (20 compétences). Kwélafé Production · kwelafeproduction.com */
(function (g) {
  'use strict';
  var C = g.KwFX_COMPETENCES; if (!C) throw new Error('Charger kwelafe-fx-competences.js avant ce lot.');
  var F = 'sensation';
  function borne(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function hash(ix, iy, s) { var h = (Math.imul(ix | 0, 374761393) + Math.imul(iy | 0, 668265263) + Math.imul(s | 0, 1013904223)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
  function lissage(t) { return t * t * (3 - 2 * t); }
  function bruit2(x, y, s) {
    var ix = Math.floor(x), iy = Math.floor(y), fx = lissage(x - ix), fy = lissage(y - iy);
    var a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
    return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy;
  }
  function rebondSortie(t) { var n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) { t -= 1.5 / d; return n * t * t + 0.75; } if (t < 2.5 / d) { t -= 2.25 / d; return n * t * t + 0.9375; } t -= 2.625 / d; return n * t * t + 0.984375; }
  var EASE = {
    lineaire: function (t) { return t; },
    inQuad: function (t) { return t * t; }, outQuad: function (t) { return 1 - (1 - t) * (1 - t); }, inOutQuad: function (t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; },
    inCubic: function (t) { return t * t * t; }, outCubic: function (t) { return 1 - Math.pow(1 - t, 3); }, inOutCubic: function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
    outBack: function (t) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    outElastic: function (t) { return t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1; },
    outBounce: rebondSortie, inOutSine: function (t) { return -(Math.cos(Math.PI * t) - 1) / 2; },
    outExpo: function (t) { return t === 1 ? 1 : 1 - Math.pow(2, -10 * t); }
  };

  C.ajouter([
    { id: 'ressort', famille: F, titre: 'Mouvement de ressort amorti', quand: 'Un élément qui rejoint sa place avec une petite oscillation vivante (menu, personnage, jauge).',
      resume: 'r = appliquer({ raideur: 120, amortissement: 14 }) ; r.pas({ x, v }, cible, dtSecondes) renvoie le nouvel état { x, v } ; r.repos(etat, cible, eps) dit si le mouvement est fini.',
      appliquer: function (o) {
        o = o || {}; var k = o.raideur == null ? 120 : o.raideur, c = o.amortissement == null ? 14 : o.amortissement, m = o.masse || 1;
        return { pas: function (e, cible, dt) { var n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n, x = e.x, v = e.v, i; for (i = 0; i < n; i++) { v += ((k * (cible - x) - c * v) / m) * h; x += v * h; } return { x: x, v: v }; },
          repos: function (e, cible, eps) { eps = eps || 0.001; return Math.abs(e.x - cible) < eps && Math.abs(e.v) < eps; } };
      } },
    { id: 'courbes-de-mouvement', famille: F, titre: 'Douze courbes de mouvement', quand: 'Donner du caractère à une animation : douce, rebondissante, élastique.',
      resume: 'ease(nom, t) avec t de 0 à 1 renvoie la progression. Noms : lineaire, inQuad, outQuad, inOutQuad, inCubic, outCubic, inOutCubic, outBack, outElastic, outBounce, inOutSine, outExpo. Toujours 0 en 0 et 1 en 1.',
      appliquer: function (nom, t) { var f = EASE[nom]; if (!f) throw new Error('courbe inconnue : ' + nom); t = borne(t, 0, 1); return t === 0 ? 0 : t === 1 ? 1 : f(t); } },
    { id: 'rebond-physique', famille: F, titre: 'Rebond qui se calme', quand: 'Une balle, un fruit qui tombe et rebondit de moins en moins haut.',
      resume: 'r = appliquer({ gravite: 2000, restitution: 0.6, sol: 0 }) ; r.pas({ y, v }, dtSecondes) renvoie le nouvel état (y vers le bas, comme à l\'écran). Il s\'immobilise sous 20 pixels par seconde.',
      appliquer: function (o) {
        o = o || {}; var G = o.gravite == null ? 2000 : o.gravite, e = o.restitution == null ? 0.6 : o.restitution, sol = o.sol || 0;
        return { pas: function (s, dt) { var v = s.v + G * dt, y = s.y + v * dt; if (y >= sol) { y = sol; v = -v * e; if (Math.abs(v) < 20) v = 0; } return { y: y, v: v }; } };
      } },
    { id: 'etirement-vitesse', famille: F, titre: 'Étirement selon la vitesse', quand: 'Un personnage ou un fruit qui s\'allonge en filant et s\'écrase en arrivant : plus vivant.',
      resume: 'etirement(vitesse, vmax, force) renvoie { sx, sy } avec sx x sy = 1 (le volume ne change pas). vmax = 1200 et force = 0,35 par défaut.',
      appliquer: function (v, vmax, force) { var s = 1 + borne(Math.abs(v) / (vmax || 1200), 0, 1) * (force == null ? 0.35 : force); return { sx: 1 / s, sy: s }; } },
    { id: 'compteur-roulant', famille: F, titre: 'Chiffres qui défilent', quand: 'Un score ou un nombre de letchis qui monte en roulant au lieu de sauter.',
      resume: 'f = appliquer(de, a, dureeMs, courbe) (courbe outCubic par défaut) ; f(tempsEcouleMs) renvoie la valeur entière à afficher.',
      appliquer: function (de, a, dur, courbe) { var e = EASE[courbe || 'outCubic']; return function (t) { var p = borne(t / dur, 0, 1); return Math.round(de + (a - de) * (p === 0 ? 0 : p === 1 ? 1 : e(p))); }; } },
    { id: 'anneau-de-progression', famille: F, titre: 'Anneau de progression', quand: 'Montrer l\'avancement d\'une pousse, d\'une recette ou d\'une manche de façon claire.',
      resume: 'arc(p, cx, cy, r) avec p de 0 à 1 renvoie { debut, fin, d } : angles en degrés (départ en haut) et chemin SVG "d" de l\'arc. Pour p = 1, le chemin est un cercle complet.',
      appliquer: function (p, cx, cy, r) {
        p = borne(p, 0, 1); var a0 = -90, a1 = -90 + 360 * p, rad = Math.PI / 180;
        function pt(a) { return (cx + r * Math.cos(a * rad)).toFixed(2) + ' ' + (cy + r * Math.sin(a * rad)).toFixed(2); }
        var d = p >= 1 ? 'M ' + pt(a0) + ' A ' + r + ' ' + r + ' 0 1 1 ' + pt(a0 + 180) + ' A ' + r + ' ' + r + ' 0 1 1 ' + pt(a0) : p <= 0 ? '' : 'M ' + pt(a0) + ' A ' + r + ' ' + r + ' 0 ' + (p > 0.5 ? 1 : 0) + ' 1 ' + pt(a1);
        return { debut: a0, fin: a1, d: d };
      } },
    { id: 'apparition-en-cascade', famille: F, titre: 'Apparition en cascade', quand: 'Une liste ou une grille d\'éléments qui entrent l\'un après l\'autre, pas tous d\'un coup.',
      resume: 'decalages(n, pas, max) renvoie n délais en ms (0, pas, 2 x pas, ...) réduits pour que le dernier ne dépasse pas max (600 ms par défaut).',
      appliquer: function (n, pas, max) { pas = pas == null ? 60 : pas; max = max == null ? 600 : max; var k = n > 1 && pas * (n - 1) > max ? max / (pas * (n - 1)) : 1, o = [], i; for (i = 0; i < n; i++) o.push(Math.round(i * pas * k)); return o; } },
    { id: 'serie-de-coups', famille: F, titre: 'Série de coups réussis', quand: 'Enchaînements (fruits cueillis, bonnes réponses rapprochées) : montrer l\'élan sans punir quand il s\'arrête.',
      resume: 'c = appliquer(fenetreMs) (1500 par défaut) ; c.coup(tempsMs) renvoie la série en cours (elle repart à 1 si le coup arrive après la fenêtre) ; c.meilleure() donne le record de la partie. Affichage seulement.',
      appliquer: function (fenetre) { fenetre = fenetre || 1500; var n = 0, dernier = -Infinity, best = 0; return { coup: function (t) { n = t - dernier <= fenetre ? n + 1 : 1; dernier = t; if (n > best) best = n; return n; }, meilleure: function () { return best; } }; } },
    { id: 'grandeur-de-fete', famille: F, titre: 'Intensité de la célébration', quand: 'Une petite réussite, une belle, une exceptionnelle : l\'effet doit grandir avec elle.',
      resume: 'grandeur(valeur, reference) renvoie { niveau 0 à 3, intensite 0,2 à 0,95 } selon valeur / reference : moins de 0,5 = 0 ; moins de 1 = 1 ; moins de 2 = 2 ; sinon 3.',
      appliquer: function (v, ref) { var r = ref ? v / ref : 0, n = r < 0.5 ? 0 : r < 1 ? 1 : r < 2 ? 2 : 3; return { niveau: n, intensite: Math.min(0.95, 0.2 + 0.25 * n) }; } },
    { id: 'traine-lumineuse', famille: F, titre: 'Traînée qui s\'efface', quand: 'Une étoile filante, un doigt qui glisse, un oiseau qui vole : laisser une trace douce.',
      resume: 't = appliquer(max) (12 points) ; t.ajouter(x, y) ; t.points() renvoie [{ x, y, alpha, taille }] du plus récent (alpha 1) au plus ancien (alpha proche de 0).',
      appliquer: function (max) { max = max || 12; var p = []; return { ajouter: function (x, y) { p.unshift({ x: x, y: y }); if (p.length > max) p.pop(); }, points: function () { return p.map(function (q, i) { var a = 1 - i / p.length; return { x: q.x, y: q.y, alpha: a, taille: 0.4 + 0.6 * a }; }); } }; } },
    { id: 'decalage-de-profondeur', famille: F, titre: 'Profondeur par décalage des plans', quand: 'Un décor en plusieurs couches (montagnes, nuages, palmiers) qui donne du relief quand la caméra bouge.',
      resume: 'decalageCouches(couches, camera) avec couches [{ facteur }] (0 = lointain immobile, 1 = au niveau du jeu) et camera { x, y } renvoie [{ x, y }] à appliquer à chaque couche.',
      appliquer: function (couches, cam) { return couches.map(function (c) { return { x: -cam.x * c.facteur, y: -cam.y * c.facteur }; }); } },
    { id: 'camera-douce', famille: F, titre: 'Caméra qui suit en douceur', quand: 'Suivre un personnage sans à-coups ni oscillations.',
      resume: 'lisserVers(actuel, cible, vitesse, tempsDeLissage, dtSecondes) renvoie [nouvelleValeur, nouvelleVitesse] (amortissement critique) ; à appliquer à x et à y séparément. tempsDeLissage vers 0,2 s.',
      appliquer: function (actuel, cible, vit, tl, dt) {
        tl = Math.max(0.0001, tl); var om = 2 / tl, x = om * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), ch = actuel - cible, tmp = (vit + om * ch) * dt;
        vit = (vit - om * tmp) * e; var res = cible + (ch + tmp) * e;
        if ((cible - actuel > 0) === (res > cible)) { res = cible; vit = 0; } return [res, vit];
      } },
    { id: 'angle-le-plus-court', famille: F, titre: 'Tourner par le plus court chemin', quand: 'Un oiseau ou une voiture qui se tourne vers sa cible sans faire un tour complet par erreur.',
      resume: 'angleVers(a, b, t) en degrés renvoie l\'angle entre a et b au pourcentage t (0 à 1) en passant par le chemin le plus court, résultat entre 0 et 360.',
      appliquer: function (a, b, t) { var d = ((b - a + 540) % 360) - 180; return (((a + d * t) % 360) + 360) % 360; } },
    { id: 'bruit-doux', famille: F, titre: 'Bruit doux en une dimension', quand: 'Un vent, une vague, un tremblement naturel : une valeur qui varie sans à-coups.',
      resume: 'bruit1D(x, graine) renvoie une valeur de 0 à 1, continue en x et toujours la même pour les mêmes x et graine. Faire avancer x avec le temps.',
      appliquer: function (x, graine) { var i = Math.floor(x), f = lissage(x - i), a = hash(i, 0, graine || 0), b = hash(i + 1, 0, graine || 0); return a + (b - a) * f; } },
    { id: 'bruit-de-terrain', famille: F, titre: 'Bruit doux en deux dimensions', quand: 'Relief, nuages, taches de couleur d\'un décor généré.',
      resume: 'bruit2D(x, y, graine) renvoie une valeur de 0 à 1 ; fbm(x, y, graine, octaves) (4 par défaut) superpose plusieurs échelles pour un aspect naturel (résultat de 0 à 1). Appel : appliquer("fbm" ou "bruit", x, y, graine, octaves).',
      appliquer: function (mode, x, y, graine, oct) {
        if (mode !== 'fbm') return bruit2(x, y, graine || 0);
        oct = oct || 4; var s = 0, a = 0.5, n = 0, f = 1, i; for (i = 0; i < oct; i++) { s += a * bruit2(x * f, y * f, (graine || 0) + i); n += a; a *= 0.5; f *= 2; } return s / n;
      } },
    { id: 'anticipation', famille: F, titre: 'Petit recul avant l\'action', quand: 'Un saut ou un lancer qui commence par un léger recul : le geste est plus lisible et plus vivant.',
      resume: 'anticipation(t, recul) avec t de 0 à 1 renvoie la progression : elle descend un peu sous 0 (selon recul, 0,15 par défaut) puis rejoint 1.',
      appliquer: function (t, recul) { t = borne(t, 0, 1); var c1 = (recul == null ? 0.15 : recul) * 10, c3 = c1 + 1; return c3 * t * t * t - c1 * t * t; } },
    { id: 'pulsation', famille: F, titre: 'Pulsation douce', quand: 'Attirer l\'oeil sur un bouton ou un fruit mûr, comme une respiration.',
      resume: 'pulsation(tempsSecondes, frequence, amplitude) renvoie un facteur d\'échelle autour de 1 (1 hertz et 8 % par défaut).',
      appliquer: function (t, f, a) { return 1 + (a == null ? 0.08 : a) * Math.sin(2 * Math.PI * (f == null ? 1 : f) * t); } },
    { id: 'machine-a-ecrire', famille: F, titre: 'Texte qui s\'écrit lettre à lettre', quand: 'Un message d\'accueil ou une histoire qui apparaît doucement (sans voix).',
      resume: 'f = appliquer(texte, caracteresParSeconde) (30 par défaut) ; f(tempsEcouleMs) renvoie le début du texte à afficher (les accents et émojis ne sont jamais coupés en deux).',
      appliquer: function (texte, cps) { var c = Array.from(String(texte)); cps = cps || 30; return function (t) { return c.slice(0, Math.max(0, Math.min(c.length, Math.floor(t * cps / 1000)))).join(''); }; } },
    { id: 'courbe-de-difficulte', famille: F, titre: 'Courbe de difficulté en dents de scie', quand: 'Des niveaux qui montent progressivement avec un niveau plus doux de temps en temps pour souffler.',
      resume: 'difficulteNiveau(i, n, periode) renvoie une difficulté de 0 à 1 pour le niveau i sur n (i de 1 à n) : tendance qui monte avec une petite descente tous les "periode" niveaux (5 par défaut).',
      appliquer: function (i, n, per) { per = per || 5; var tendance = (i - 1) / Math.max(1, n - 1), r = (i - 1) % per, dent = r === per - 1 ? -0.18 : 0.04 * r; return borne(0.1 + 0.8 * tendance + dent, 0, 1); } },
    { id: 'hasard-a-graine', famille: F, titre: 'Hasard reproductible', quand: 'Le défi du jour : même tirage pour tous les joueurs d\'une même date.',
      resume: 'rng = appliquer(graine) renvoie une fonction qui donne à chaque appel un nombre de 0 à 1 (mulberry32) ; la même graine redonne toujours la même suite. Graine du jour : année x 10000 + mois x 100 + jour.',
      appliquer: function (graine) { var a = graine >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; } }
  ]);
})(typeof window !== 'undefined' ? window : globalThis);
