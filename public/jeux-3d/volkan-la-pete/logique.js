/* Volkan la pété 3D : logique pure du jeu (sans dessin), partagée par la page et par les tests Node.
 * Le générateur est celui de « Volkan la pété » 2D (site Kwélafé Lecture), porté tel quel : mêmes tailles, mêmes graines,
 * donc les 150 niveaux sont les mêmes que sur le site. Un niveau a toujours une solution. */
(function (g) {
  'use strict';
  /* tuiles : I (tout droit), L (coude), T (en té), V (kaz, ne laisse rien passer). Directions : 0 nord, 1 est, 2 sud, 3 ouest. */
  var OUV = { I: [0, 2], L: [0, 1], T: [0, 1, 2], V: [] };
  function ouvert(c, d) { var o = OUV[c.t]; for (var i = 0; i < o.length; i++) if ((o[i] + c.r) % 4 === d) return true; return false; }

  var TAILLES = [];
  function rep(n, a, b) { for (var i = 0; i < n; i++) TAILLES.push([a, b]); }
  rep(8, 4, 4); rep(8, 4, 5); rep(12, 5, 5); rep(12, 5, 6); rep(14, 6, 6); rep(10, 6, 7); rep(6, 7, 7);
  rep(16, 7, 8); rep(16, 8, 8); rep(16, 8, 9); rep(16, 9, 9); rep(16, 9, 10);

  function aleatoire(graine) {
    var s = graine >>> 0;
    return function () { s = (s + 0x6d2b79f5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  function generer(w, h, graine, taux) {
    var rnd = aleatoire(graine);
    for (var essai = 0; essai < 500; essai++) {
      var sx = Math.floor(rnd() * w), ex = Math.floor(rnd() * w);
      var chemin = [[sx, 0]], vu = {}; vu[sx + ',0'] = 1; var ok = false;
      for (var k = 0; k < w * h * 3; k++) {
        var cur = chemin[chemin.length - 1], x = cur[0], y = cur[1];
        if (y === h - 1 && x === ex) { ok = true; break; }
        var pas = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        pas.sort(function () { return rnd() - 0.5; });
        pas.sort(function (a, b) { return (-(a[1]) + (a[1] === -1 ? 0.6 : 0) + rnd() * 1.2) - (-(b[1]) + (b[1] === -1 ? 0.6 : 0) + rnd() * 1.2); });
        var bouge = false;
        for (var q = 0; q < pas.length; q++) {
          var nx = x + pas[q][0], ny = y + pas[q][1];
          if (nx >= 0 && nx < w && ny >= 0 && ny < h && !vu[nx + ',' + ny]) { chemin.push([nx, ny]); vu[nx + ',' + ny] = 1; bouge = true; break; }
        }
        if (!bouge) break;
      }
      if (!ok || chemin.length < h + 1) continue;
      var DIR = function (dx, dy) { return dy === -1 ? 0 : dx === 1 ? 1 : dy === 1 ? 2 : 3; };
      var cases = new Array(w * h).fill(null);
      chemin.forEach(function (p, k) {
        var x = p[0], y = p[1];
        var din = k === 0 ? 0 : DIR(chemin[k - 1][0] - x, chemin[k - 1][1] - y);
        var dout = k === chemin.length - 1 ? 2 : DIR(chemin[k + 1][0] - x, chemin[k + 1][1] - y);
        var c;
        if ((din - dout + 4) % 2 === 0) c = { t: 'I', r: din % 2 === 0 ? 0 : 1, vis: 0, lave: 0 };
        else { var has = function (d) { return d === din || d === dout; }; var r = has(0) && has(1) ? 0 : has(1) && has(2) ? 1 : has(2) && has(3) ? 2 : 3; c = { t: 'L', r: r, vis: 0, lave: 0 }; }
        cases[y * w + x] = c;
      });
      var ordre = chemin.map(function (p) { return p[1] * w + p[0]; });
      var cible = new Array(w * h).fill(-1);
      ordre.forEach(function (k) { cible[k] = cases[k].r; });
      var par = 0;
      var out = cases.map(function (c) {
        if (!c) return rnd() < taux ? { t: 'V', r: 0, vis: 0, lave: 0 } : { t: ['I', 'L', 'T'][Math.floor(rnd() * 3)], r: Math.floor(rnd() * 4), vis: 0, lave: 0 };
        var nr = Math.floor(rnd() * 4);
        if (c.t === 'I' && nr % 2 === c.r % 2) nr = (c.r + 1) % 4;
        if (c.t === 'L' && nr === c.r) nr = (c.r + 1 + Math.floor(rnd() * 3)) % 4;
        par += (c.r - nr + 8) % (c.t === 'I' ? 2 : 4);
        return { t: c.t, r: nr, vis: 0, lave: 0 };
      });
      out.forEach(function (c) { c.vis = c.r; });
      return { w: w, h: h, sx: sx, ex: ex, cases: out, par: par, ordre: ordre, cible: cible };
    }
    throw new Error('niveau impossible');
  }

  /* Le niveau n (1 à 150) : plateau, nombre de tours conseillé (par), limite en mode difficile, seuils d'étoiles. */
  function niveau(n, difficile) {
    n = Math.max(1, Math.min(150, n | 0));
    var t = TAILLES[n - 1];
    var lv = generer(t[0], t[1], 1000 + n, 0.06 + 0.002 * n + (difficile ? 0.03 : 0));
    lv.n = n; lv.difficile = !!difficile;
    lv.limite = lv.par + Math.ceil(lv.par * 0.45) + 3;
    lv.s3 = lv.par + 2; lv.s2 = lv.par * 2 + 4;
    return lv;
  }

  /* Où la lave peut aller. `froid` (optionnel) : indices de cases refroidies par la pluie, qui ne laissent rien passer. */
  function couler(lv, froid) {
    var w = lv.w, h = lv.h, cs = lv.cases, i;
    for (i = 0; i < cs.length; i++) { cs[i].lave = 0; cs[i].pere = -1; }
    var gele = function (k) { return froid && froid.indexOf(k) >= 0; };
    var file = [], debut = cs[lv.sx];
    if (ouvert(debut, 0) && !gele(lv.sx)) { debut.lave = 1; file.push(lv.sx); }
    for (i = 0; i < file.length; i++) {
      var k = file[i], x = k % w, y = Math.floor(k / w), c = cs[k];
      for (var d = 0; d < 4; d++) {
        if (!ouvert(c, d)) continue;
        var nx = x + (d === 1 ? 1 : d === 3 ? -1 : 0), ny = y + (d === 2 ? 1 : d === 0 ? -1 : 0);
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        var nk = ny * w + nx, n = cs[nk];
        if (!n.lave && !gele(nk) && ouvert(n, (d + 2) % 4)) { n.lave = c.lave + 1; n.pere = k; file.push(nk); }
      }
    }
    var fin = cs[(h - 1) * w + lv.ex];
    return fin.lave > 0 && ouvert(fin, 2);
  }

  /* Une case kaz est-elle frôlée par la lave ? */
  function frolee(lv, k) {
    var w = lv.w, h = lv.h, x = k % w, y = Math.floor(k / w);
    for (var d = 0; d < 4; d++) {
      var nx = x + (d === 1 ? 1 : d === 3 ? -1 : 0), ny = y + (d === 2 ? 1 : d === 0 ? -1 : 0);
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      var n = lv.cases[ny * w + nx];
      if (n.t !== 'V' && n.lave > 0 && ouvert(n, (d + 2) % 4)) return true;
    }
    return false;
  }

  /* Première case du chemin pas encore dans le bon sens (indice). */
  function prochaineAide(lv) {
    for (var i = 0; i < lv.ordre.length; i++) {
      var k = lv.ordre[i], c = lv.cases[k], mod = c.t === 'I' ? 2 : 4;
      if (((c.r - lv.cible[k]) % mod + mod) % mod !== 0) return k;
    }
    return -1;
  }

  /* Une case du chemin sur laquelle la pluie peut tomber : ni la première, ni la dernière, et allumée. -1 s'il n'y en a pas. */
  function casePluie(lv, rnd) {
    var l = [];
    for (var i = 1; i < lv.ordre.length - 1; i++) { var c = lv.cases[lv.ordre[i]]; if (c.lave > 0) l.push(lv.ordre[i]); }
    return l.length ? l[Math.floor(rnd() * l.length)] : -1;
  }

  var CHAPITRES = [
    { de: 1, nom: 'Le cratère Dolomieu' }, { de: 9, nom: "L'Enclos Fouqué" }, { de: 17, nom: 'Les Grandes Pentes' },
    { de: 29, nom: 'Le Grand Brûlé' }, { de: 41, nom: 'La route nationale 2' }, { de: 55, nom: 'Les tunnels de lave' }, { de: 65, nom: "L'océan Indien" },
    { de: 71, nom: 'Le Pas de Bellecombe' }, { de: 87, nom: 'La plaine des Sables' }, { de: 103, nom: 'Le Formica Leo' }, { de: 119, nom: 'Le Tremblet' }, { de: 135, nom: 'La Route des Laves' }
  ];
  function chapitreDe(n) { var k = 0; CHAPITRES.forEach(function (c, i) { if (n >= c.de) k = i; }); return k; }

  /* « Lé vré ! » : 18 cartes de savoir, recoupées avec au moins deux sources (Observatoire volcanologique du Piton de la Fournaise,
   * Futura, Universalis, La 1ère, préfecture et ARS de La Réunion). Même texte que la version 2D du site. */
  var SAVOIRS = [
    { titre: 'Un volcan très actif', texte: "Le Piton de la Fournaise se réveille en moyenne tous les neuf mois. C'est l'un des volcans les plus actifs de la planète, et l'observatoire le surveille jour et nuit." },
    { titre: "L'église épargnée", texte: "En avril 1977, la lave a brûlé le portail de l'église de Piton Sainte-Rose, puis elle s'est arrêtée à l'entrée. Depuis, on l'appelle Notre-Dame-des-Laves." },
    { titre: 'La lave a rejoint la mer', texte: "En mars 2026, la coulée a traversé la route nationale 2 le 13, puis elle a atteint l'océan le 16. L'éruption avait commencé le 13 février." },
    { titre: "L'Enclos Fouqué", texte: "Au pied du sommet s'ouvre l'Enclos Fouqué, une grande dépression d'environ 9 kilomètres de diamètre. La plupart des éruptions ont lieu là, loin des maisons." },
    { titre: 'Deux cratères au sommet', texte: 'À 2 632 mètres, le sommet porte deux cratères : Bory à l\'ouest, le plus petit, et Dolomieu à l\'est, le plus grand.' },
    { titre: 'Les tunnels de lave', texte: "Quand la surface d'une coulée refroidit, elle forme une croûte. La lave continue de couler dessous et creuse un tunnel." },
    { titre: 'Les cheveux de Pélé', texte: 'Pendant une éruption, le vent peut emporter de fins fils de verre volcanique qui brillent comme des cheveux. Mieux vaut ne pas y toucher : ils irritent les yeux et la peau.' },
    { titre: "Un cousin d'Hawaï", texte: "Comme les volcans d'Hawaï, le Piton de la Fournaise est un volcan de point chaud." },
    { titre: 'Une éruption dure combien de temps ?', texte: 'Depuis 1979, une éruption dure en moyenne environ 19 jours, et le volcan est en éruption à peu près un jour sur huit.' },
    { titre: 'Le Grand Brûlé', texte: "Le Grand Brûlé est la partie basse du volcan, tout près de la mer. C'est là que se terminent souvent les coulées récentes." },
    { titre: 'Une île qui grandit', texte: "Quand la lave entre dans l'océan, elle refroidit d'un coup et s'empile en une plateforme de roche toute neuve. C'est ainsi que l'île gagne un peu de terre sur la mer." },
    { titre: 'Le panache blanc', texte: "Au contact de la mer, la lave à environ 1 130 °C fait un grand panache blanc. Ce n'est pas que de la vapeur : il contient aussi de l'acide chlorhydrique. On l'observe de loin." },
    { titre: 'Dix-neuf ans sans la mer', texte: "Entre 2007 et mars 2026, aucune coulée du Piton de la Fournaise n'avait atteint l'océan. Quand ça arrive, c'est un événement rare." },
    { titre: 'Le Pas de Bellecombe', texte: "Ce belvédère, à 2 311 mètres d'altitude, domine l'Enclos Fouqué, la dernière caldeira formée par le Piton de la Fournaise. De là, on voit tout le volcan sans descendre." },
    { titre: 'La plaine des Sables', texte: 'Ce plateau désertique ressemble à la Lune. Le « sable » est en fait de petits graviers de scories, d\'environ cinq millimètres, rejetés par d\'anciennes éruptions.' },
    { titre: 'Le Formica Leo', texte: "Ce petit cône ocre, au pied du Pas de Bellecombe, se serait formé en 1753. Son nom vient du fourmi-lion, un insecte qui creuse un piège en forme d'entonnoir." },
    { titre: 'La plage du Tremblet', texte: "En avril 2007, la lave a construit en mer une plateforme d'une quarantaine d'hectares. Elle a donné naissance à la plage du Tremblet, l'une des plus jeunes plages du monde." },
    { titre: 'La Route des Laves', texte: 'Dans le Grand Brûlé, la route nationale 2 est surnommée la Route des Laves, parce que les coulées la traversent. En avril 2007, l\'une d\'elles l\'a coupée sur plus d\'un kilomètre.' }
  ];
  var SAVOIRS_CHAPITRE = [[4, 0, 7], [3, 8], [6, 8, 7], [9, 0], [1, 2], [5, 6], [11, 10, 12], [13, 4, 3], [14, 5, 6], [15, 0, 8], [16, 10, 9], [17, 1, 2]];

  /* Quel savoir ce niveau enseigne : un savoir de son chapitre pas encore ouvert, sinon le premier encore fermé, sinon -1. */
  function pageAOuvrir(n, album) {
    var ch = chapitreDe(n), liste = SAVOIRS_CHAPITRE[ch], rang = n - CHAPITRES[ch].de;
    for (var k = 0; k < liste.length; k++) { var i = liste[(rang + k) % liste.length]; if (album.indexOf(i) < 0) return i; }
    for (var j = 0; j < SAVOIRS.length; j++) if (album.indexOf(j) < 0) return j;
    return -1;
  }
  function savoirDuChapitre(n) { var ch = chapitreDe(n), l = SAVOIRS_CHAPITRE[ch]; return l[(n - CHAPITRES[ch].de) % l.length]; }

  /* Question facultative « Lé vré ? » : une par savoir, tirée du texte même du savoir (rien d'ajouté). La bonne réponse est en premier,
   * le jeu la mélange. Aucun minuteur, aucune pénalité : se tromper montre la bonne réponse. */
  var QUESTIONS = [
    { q: 'Tous les combien de mois le Piton de la Fournaise se réveille-t-il en moyenne ?', b: 'Tous les neuf mois', f: ['Tous les cent ans', 'Chaque semaine'] },
    { q: "Comment appelle-t-on l'église de Piton Sainte-Rose, que la lave a épargnée en 1977 ?", b: 'Notre-Dame-des-Laves', f: ['Notre-Dame-du-Volcan', 'Saint-Pierre-des-Cendres'] },
    { q: "En mars 2026, quel jour la coulée a-t-elle atteint l'océan ?", b: 'Le 16', f: ['Le 1er', 'Le 28'] },
    { q: "Quel est le diamètre approximatif de l'Enclos Fouqué ?", b: 'Environ 9 kilomètres', f: ['Environ 90 mètres', 'Environ 900 kilomètres'] },
    { q: 'Quel cratère du sommet est le plus grand ?', b: 'Dolomieu', f: ['Bory', 'Aucun, ils sont pareils'] },
    { q: 'Que creuse la lave qui continue de couler sous une croûte refroidie ?', b: 'Un tunnel', f: ['Un lac', 'Une cascade'] },
    { q: "Que sont les « cheveux de Pélé » ?", b: 'De fins fils de verre volcanique', f: ['Des algues de la mer', 'Des racines de vacoa'] },
    { q: "Le Piton de la Fournaise est un volcan de quel type, comme ceux d'Hawaï ?", b: 'Un volcan de point chaud', f: ["Un volcan de glace", 'Un volcan éteint'] },
    { q: 'Depuis 1979, une éruption dure en moyenne combien de temps ?', b: 'Environ 19 jours', f: ['Environ 19 minutes', 'Environ 19 ans'] },
    { q: 'Quelle partie basse du volcan est tout près de la mer ?', b: 'Le Grand Brûlé', f: ['Le Pas de Bellecombe', 'La plaine des Sables'] },
    { q: "Que devient la lave quand elle entre dans l'océan et refroidit d'un coup ?", b: 'Une plateforme de roche toute neuve', f: ['Du sable blanc', 'Un nuage de pluie'] },
    { q: "Que contient le panache blanc quand la lave touche la mer, en plus de la vapeur ?", b: 'De l\'acide chlorhydrique', f: ['Du sucre', 'De la poussière de canne'] },
    { q: "Combien de temps l'océan a-t-il attendu une coulée, entre 2007 et mars 2026 ?", b: 'Dix-neuf ans', f: ['Deux ans', 'Cent ans'] },
    { q: "À quelle altitude se trouve le belvédère du Pas de Bellecombe ?", b: 'À 2 311 mètres', f: ['À 311 mètres', 'À 5 000 mètres'] },
    { q: "Le « sable » de la plaine des Sables est fait de quoi ?", b: 'De petits graviers de scories', f: ['De coquillages broyés', 'De sucre de canne'] },
    { q: "Le Formica Leo tient son nom de quel insecte ?", b: 'Le fourmi-lion', f: ['Le moustique', 'Le papillon'] },
    { q: "Quelle plage est née de la lave en avril 2007 ?", b: 'La plage du Tremblet', f: ['La plage de Boucan Canot', "La plage de l'Hermitage"] },
    { q: 'Comment surnomme-t-on la route nationale 2 dans le Grand Brûlé ?', b: 'La Route des Laves', f: ['La Route du Littoral', 'La Route des Tamarins'] }
  ];

  var api = { OUV: OUV, ouvert: ouvert, TAILLES: TAILLES, generer: generer, niveau: niveau, couler: couler, frolee: frolee, prochaineAide: prochaineAide,
    casePluie: casePluie, CHAPITRES: CHAPITRES, chapitreDe: chapitreDe, SAVOIRS: SAVOIRS, pageAOuvrir: pageAOuvrir, savoirDuChapitre: savoirDuChapitre,
    QUESTIONS: QUESTIONS, aleatoire: aleatoire };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.VolkanLogique = api;
})(typeof window !== 'undefined' ? window : globalThis);
