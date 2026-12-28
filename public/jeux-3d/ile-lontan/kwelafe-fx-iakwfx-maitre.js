/*!
 * iakwfx v2.0 « Maître de jeu » : l'IA qui regarde le jeu, comprend ses faiblesses et l'améliore avec KwFX
 * Kwélafé Production · kwelafeproduction.com
 *
 * Ce fichier prolonge iakwfx (à charger APRÈS kwelafe-fx.js et kwelafe-fx-iakwfx.js). Là où le Gardien AAA dit « ce jeu a un problème »,
 * le Maître de jeu agit : il observe la vraie partie, mesure le plaisir de jeu (réactivité, rythme des récompenses, temps morts, progression,
 * variété, douceur de l'échec, démarrage), trouve ce qui manque, puis AJOUTE ou RETIRE des choses grâce à KwFX, de façon sûre et réversible.
 *
 * Elle a été « éduquée » sur le savoir de l'industrie du jeu (voir KwFX.iakwfx.maitre.savoir : une vingtaine de principes, avec leurs sources) :
 * game feel et « juice », échelles de récompense, récompenses variables, gradient du but, flux, premières minutes, fin en beauté, douceur de l'échec.
 * Tout est adapté à la règle Kwélafé : jamais d'achat caché, jamais de minuteur qui culpabilise, jamais de message de pression, jamais de voix.
 * Les surprises sont uniquement visuelles et ne rapportent rien de caché : le plaisir vient du jeu, pas d'une manipulation.
 *
 * Utilisation dans un jeu :
 *   const ia = fx.iakwfx({ jeu: 'koup-kann-v2', renderer });
 *   const m  = ia.maitre({ auto: true, score: () => etat.score });   // auto: true : applique seul les remèdes utiles, au fil de la partie (sans auto : il observe et rapporte)
 *   const r  = m.rapport();            // r.naturel (ce que le jeu fait seul), r.final (avec le Maître), r.faiblesses, r.journal
 *   const p  = await m.porte();        // la porte « prêt à sortir » : porte AAA ouverte ET plaisir de jeu suffisant
 *   m.retirer('barreObjectif');        // tout se retire d'un mot ; m.arreter() retire tout
 *   m.sur('flux', (f) => ...);         // le jeu peut réagir : f.etat = 'frustration' | 'flow' | 'ennui'  (aide douce, niveau suivant...)
 *
 * Sans rien modifier dans le jeu : ouvrir n'importe quel jeu avec ?maitre=1 (ou localStorage.setItem('kwfx-maitre','1')).
 * Le joueur ne voit rien de plus que les améliorations : sans ce réglage, aucun fichier du Maître n'est chargé.
 */
(function (global) {
  'use strict';
  var KwFX = global.KwFX, doc = global.document;
  var IA = KwFX && KwFX.iakwfx;
  if (!IA || !IA.PROTO || !IA.outils) { if (global.console) console.error('Maître de jeu : chargez kwelafe-fx.js puis kwelafe-fx-iakwfx.js avant ce fichier.'); return; }
  if (IA.maitre) return;
  var P = IA.PROTO, U = IA.outils, VERSION = '2.0';
  var essaye = U.essaye, borne = U.borne, arrondi = U.arrondi;
  function maintenant() { return global.performance && global.performance.now ? global.performance.now() : Date.now(); }
  function hasard(a, b) { return a + Math.random() * (b - a); }
  function choix(t) { return t[Math.floor(Math.random() * t.length)]; }
  function mediane(t) { if (!t.length) return 0; var c = t.slice().sort(function (a, b) { return a - b; }); return c[Math.floor(c.length / 2)]; }
  function pente(x, bas, haut) { return borne((x - bas) / (haut - bas), 0, 1); }

  /* ===================================================================== le savoir de l'industrie (paraphrasé, sources nommées) */
  var SAVOIR = [
    { id: 'reponse-immediate', titre: 'Chaque action du joueur reçoit une réponse', source: 'Vlambeer (J. W. Nijman), « The Art of Screenshake » 2013 ; Jonasson & Purho, « Juice it or lose it » 2012',
      regle: 'Un toucher sans réaction visible et sonore donne un jeu mort. La même mécanique, avec un peu d\'animation, de particules et de son, change tout.', mesure: 'réactivité et latence', remede: 'echoTouche' },
    { id: 'poids-de-l-impact', titre: 'L\'impact a du poids', source: 'Vlambeer ; guides « game feel » (S. Swink, Game Feel 2008)',
      regle: 'Arrêt sur image de 2 à 5 images au moment du choc, secousse dosée, son en plusieurs couches : un coup qui compte se sent.', mesure: 'effets joués (hit stop, secousse)', remede: 'KwFX natif (hitStop, secousse)' },
    { id: 'variation', titre: 'Jamais deux fois exactement pareil', source: 'guides de sound design du « game feel »',
      regle: 'Varier un peu la hauteur du son (environ 5 %) et l\'effet évite la lassitude : la répétition identique fatigue l\'oreille et l\'œil.', mesure: 'variété des effets', remede: 'KwFX natif (varier)' },
    { id: 'rien-de-nulle-part', titre: 'Rien n\'apparaît de nulle part', source: 'Jonasson & Purho ; analyse de jeux casual (Slime Road)',
      regle: 'Les objets et l\'interface entrent et sortent avec une animation courte : le monde paraît vivant et poli.', mesure: 'boutons animés', remede: 'ia.appliquer([\'apparitionHud\'])' },
    { id: 'plusieurs-echelles', titre: 'Des récompenses à plusieurs échelles de temps', source: 'Google Play, « Understanding games that retain » ; guides de systèmes de récompense mobile',
      regle: 'Micro-récompense à chaque action, récompense moyenne (palier, défi du jour), récompense longue (album, collection). Les jeux qui retiennent montrent le but lointain et le découpent en petits objectifs.', mesure: 'rythme, objectif visible, piliers', remede: 'barreObjectif' },
    { id: 'recompense-variable', titre: 'Un peu d\'imprévu dans les récompenses', source: 'B. F. Skinner (programmes de renforcement, 1957) ; analyses de rétention mobile',
      regle: 'Des récompenses à intervalles variables captent plus l\'attention que des récompenses mécaniques. Version saine Kwélafé : surprises seulement visuelles, qui ne coûtent rien et ne cachent rien.', mesure: 'régularité des récompenses', remede: 'etincelleSurprise' },
    { id: 'gradient-du-but', titre: 'On accélère quand le but approche', source: 'C. Hull 1932 ; Kivetz, Urminsky & Zheng 2006',
      regle: 'Voir une barre se remplir vers le prochain palier donne envie de finir la manche. La barre doit être visible et le prochain palier proche.', mesure: 'présence d\'un objectif visible', remede: 'barreObjectif' },
    { id: 'avance-offerte', titre: 'Une barre déjà un peu remplie', source: 'Nunes & Drèze 2006 (effet de progression offerte)',
      regle: 'Commencer avec un peu d\'avance motive plus que partir de zéro : le premier palier est volontairement très proche.', mesure: 'premier palier', remede: 'barreObjectif' },
    { id: 'canal-de-flow', titre: 'Le défi suit la compétence', source: 'M. Csikszentmihalyi 1990 ; R. Koster 2004 ; J. Chen (flOw) 2007',
      regle: 'Trop dur : frustration. Trop facile : ennui. Entre les deux, le joueur est dans le flux. Le jeu doit voir lequel des trois états il observe.', mesure: 'taux de réussite récent', remede: 'soutienFrustration' },
    { id: 'choix-de-difficulte', titre: 'Le joueur choisit son défi', source: 'Smeddinck et al., CHI 2016 ; principes de paliers de défi',
      regle: 'Un ajustement automatique seul n\'améliore pas forcément le plaisir ; proposer des paliers de défi et des façons de jouer est plus sûr. Chez Kwélafé : « Mi vé zoué trankil » et « Mi rode problèm ».', mesure: 'deux modes présents', remede: 'conseil de conception' },
    { id: 'premieres-minutes', titre: 'Les premières minutes décident du retour', source: 'Google Play, « Why the first ten minutes are crucial » (2017) ; Roblox, onboarding',
      regle: 'Éviter le « plat » du début où rien ne se passe : la première récompense doit arriver vite. Chaque seconde de vide au début coûte des joueurs.', mesure: 'temps jusqu\'à la première récompense', remede: 'echoTouche' },
    { id: 'plaisir-vite', titre: 'Le plaisir d\'abord, la règle une à la fois', source: 'Apple, « Onboarding for Games » ; Unity, « 10 first-time user experience tips »',
      regle: 'Faire jouer tout de suite, enseigner une règle à la fois, laisser le joueur agir. Pas de longs textes avant la première action.', mesure: 'démarrage', remede: 'conseil de conception' },
    { id: 'fin-en-beaute', titre: 'La fin d\'une partie compte double', source: 'D. Kahneman, règle du pic et de la fin',
      regle: 'On retient surtout le moment le plus fort et la fin. Une fin de partie célébrée, même après un échec, donne envie de rejouer.', mesure: 'réaction à la fin de partie', remede: 'finEnBeaute' },
    { id: 'presque', titre: 'Valoriser le « presque », honnêtement', source: 'R. Reid 1986 (réussites manquées de peu) ; usage éthique',
      regle: 'Un « presque le record » motive à rejouer. Chez Kwélafé on ne le dit que lorsque c\'est vrai : jamais de faux presque.', mesure: 'rapport score / record', remede: 'finEnBeaute' },
    { id: 'perdre-avec-douceur', titre: 'Rendre l\'échec agréable', source: 'Jonasson & Purho (« Make losing fun ») ; règle Kwélafé de ton doux',
      regle: 'Après une erreur, un message doux et une relance rapide valent mieux qu\'un écran de défaite. Jamais de mots durs.', mesure: 'erreurs enchaînées, mots durs à l\'écran', remede: 'soutienFrustration' },
    { id: 'pas-de-temps-mort', titre: 'Pas de silence quand le joueur joue', source: 'Google Play (éviter les « plats ») ; Jonasson & Purho',
      regle: 'Si le joueur agit et que rien ne répond pendant plusieurs secondes, le jeu paraît cassé. Un décor vivant et de petites réponses comblent les creux.', mesure: 'plus long silence pendant le jeu', remede: 'relanceCreux' },
    { id: 'decor-vivant', titre: 'Un décor qui vit', source: 'direction artistique des jeux mobiles à succès',
      regle: 'Vent, lumière, nuages, poussière : un décor qui bouge fait « premium » même quand le joueur ne fait rien.', mesure: 'mouvement visible', remede: 'vie' },
    { id: 'relance-un-toucher', titre: 'Rejouer en un toucher', source: 'conception de jeux casual mobiles',
      regle: 'Une partie courte avec une relance immédiate crée la boucle « encore une ». Un écran de fin sans bouton Rejouer coupe cette boucle.', mesure: 'bouton Rejouer à l\'écran', remede: 'conseil de conception' },
    { id: 'securite-photosensible', titre: 'Jamais plus de trois éclairs par seconde', source: 'WCAG 2.3.1 (trois flashs ou moins) ; recommandations contre l\'épilepsie photosensible',
      regle: 'Les flashs répétés peuvent être dangereux. Le Maître plafonne les flashs plein écran, et les adoucit pour les petits.', mesure: 'flashs plein écran', remede: 'plafondFlash' },
    { id: 'fluidite', titre: 'La fluidité passe avant les effets', source: 'bonnes pratiques de performance mobile',
      regle: 'Un effet qui fait ramer est pire que pas d\'effet. Quand le jeu ralentit, on retire d\'abord le décoratif.', mesure: 'images par seconde', remede: 'budgetParticules' },
    { id: 'ethique', titre: 'Jouissif sans manipuler', source: 'règles Kwélafé ; débats sur l\'éthique des jeux mobiles',
      regle: 'Aucun achat caché, aucun minuteur qui culpabilise, aucun message de pression, aucune voix. Les récompenses sont honnêtes et la série de jours ne punit jamais.', mesure: 'textes de pression à l\'écran', remede: 'retraitPression (sur demande)' }
  ];

  /* choses que le propriétaire a interdites dans certains jeux */
  var PROFILS = {
    'nouvel-an': { interdits: ['confettis', 'pepite', 'poussiereOr'], raison: 'jeu de feu d\'artifice : ni confettis ni pièces dorées' },
    'pete-petard-v3': { interdits: ['confettis', 'pepite', 'poussiereOr'], raison: 'jeu de feu d\'artifice : ni confettis ni pièces dorées' }
  };
  var DECORATIFS = ['fumee', 'poussiere', 'bulles', 'petales', 'feuilles', 'plumes', 'poussiereOr', 'pluie', 'braises'];
  var RECOMPENSES = ['bonne', 'coupe', 'trouve', 'pepite', 'niveau', 'record', 'victoire'];
  var RE_CULPABILISANT = /derni[eè]re chance|offre limit[ée]e|ne rate pas|tu vas perdre|tu perds ta s[ée]rie|d[ée]p[êe]che[- ]toi ou/i;
  var RE_DUR = /\b(game over|tu as perdu|perdu|[ée]chec|rat[ée]|nul)\b/i;
  var PALIERS_SCORE = [10, 25, 50, 100, 200, 400, 800, 1600, 3200, 6400, 12800, 25600, 51200, 102400];
  var PALIERS_ACTES = [3, 6, 10, 16, 24, 35, 50, 70, 100, 140, 200, 300, 450, 700, 1000];

  /* ===================================================================== petit outil : envelopper une méthode, réversible */
  function habiller(obj, nom, fn) {
    var o = obj && obj[nom]; if (typeof o !== 'function') return function () {};
    var actif = true, w = function () { return actif ? fn.call(this, o, arguments) : o.apply(this, arguments); };
    obj[nom] = w;
    return function () { actif = false; if (obj[nom] === w) obj[nom] = o; };
  }

  /* ===================================================================== les remèdes : ajouter ou retirer, toujours réversibles */
  var REMEDES = {};
  function remede(id, nom, pourquoi, appliquer) { REMEDES[id] = { id: id, nom: nom, pourquoi: pourquoi, appliquer: appliquer }; }

  remede('echoTouche', 'Réponse à chaque toucher', 'Un toucher sans réaction donne un jeu mort : de petits éclats et un clic répondent aux touchers muets (éclats légers, sans particules lourdes).', function (M) {
    var on = true;
    function h(e) {
      if (!on || M._dansPanneau(e) || M._surBouton(e)) return;
      var t0 = maintenant(), x = e.clientX, y = e.clientY;
      global.setTimeout(function () {
        if (!on || M._retourDepuis(t0)) return;
        M._eclats(x, y, 5, { rayon: 22 });
        M._son('clic');
      }, 90);
    }
    global.addEventListener('pointerdown', h, true);
    return function () { on = false; global.removeEventListener('pointerdown', h, true); };
  });

  remede('relanceCreux', 'Réponses pendant les temps morts', 'Si le joueur agit et que rien ne répond pendant plusieurs secondes, le jeu paraît cassé : une petite lumière douce répond.', function (M) {
    var dernier = 0, t = global.setInterval(function () {
      var n = maintenant();
      if (doc.hidden || M._lent || n - M._derniereReponse() < 5000 || n - M._derniereEntree() > 3500 || n - dernier < 7000) return;
      dernier = n; var W = global.innerWidth, H = global.innerHeight;
      M._eclats(hasard(0.2 * W, 0.8 * W), hasard(0.25 * H, 0.7 * H), 8, { taille: 8, rayon: 40, duree: 700 });
    }, 1200);
    return function () { global.clearInterval(t); };
  });

  remede('etincelleSurprise', 'Étincelles-surprises', 'Des récompenses à intervalles variables captent l\'attention. Ici, seulement une étincelle dorée : rien ne se gagne, rien ne se cache.', function (M) {
    var n = 0, seuil = Math.round(hasard(4, 9));
    var off = M._ecouter(function (genre, a, b) {
      if (genre !== 'evenement' || RECOMPENSES.indexOf(a) < 0 || a === 'record' || a === 'victoire' || a === 'niveau') return;
      if (++n < seuil || M._lent) return; n = 0; seuil = Math.round(hasard(4, 9));
      var d = b && typeof b === 'object' ? { element: b.element, event: b.event, x: b.x, y: b.y } : {};
      d.intensite = 0.6; M._jouer(M._permis(['poussiereOr', 'etoiles', 'eclat']), d);
    });
    return off;
  });

  remede('barreObjectif', 'Barre de progression et paliers', 'Voir le prochain palier approcher donne envie de continuer. Le premier palier est très proche, puis ils s\'espacent.', function (M) {
    var el = doc.createElement('div'); el.className = 'kwia-barre'; el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:28px;width:min(46vw,320px);height:8px;border-radius:6px;background:rgba(255,255,255,.3);box-shadow:0 0 0 1.5px rgba(0,0,0,.25);pointer-events:none;z-index:2147482000;transition:opacity .4s';
    var rempli = doc.createElement('div'); rempli.style.cssText = 'height:100%;width:8%;border-radius:6px;background:linear-gradient(90deg,#ffd23f,#ff9f1c);transition:width .35s cubic-bezier(.2,.8,.3,1)';
    var lib = doc.createElement('div'); lib.style.cssText = 'position:absolute;right:0;top:-24px;font:800 14px/1 system-ui,sans-serif;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.6);white-space:nowrap';
    el.appendChild(rempli); el.appendChild(lib); (doc.body || doc.documentElement).appendChild(el);
    var palier = 0, vu = 0, actif = true, place = -1;
    /* la barre cherche une place libre : jamais sur le lien kwelafeproduction.com, les boutons, le score ou la pastille des letchis (≥ 20 px des bords) */
    var EMPLACEMENTS = [{ bas: 28 }, { bas: 78 }, { haut: 24 }, { haut: 72 }, { bas: 128 }];
    function libre(e) {
      var W = global.innerWidth, H = global.innerHeight, l = Math.min(0.46 * W, 320), x0 = (W - l) / 2, h0 = e.haut != null ? e.haut : H - e.bas - 8, pris = 0;
      [0.02, 0.25, 0.5, 0.75, 0.98].forEach(function (f) {
        [e.haut != null ? h0 + 34 : h0 - 26, h0 + 4].forEach(function (y) {
          (doc.elementsFromPoint ? doc.elementsFromPoint(x0 + f * l, borne(y, 1, H - 1)) : []).forEach(function (n) {
            if (n === el || el.contains(n) || n === doc.body || n === doc.documentElement || /^(CANVAS|VIDEO)$/.test(n.tagName) || n.closest('#kwia-panneau,#kwia-puce')) return;
            var r = n.getBoundingClientRect(); if (r.width * r.height > 0.5 * W * H) return;
            var cs = global.getComputedStyle(n); if (cs.pointerEvents === 'none' && !n.textContent.trim()) return;
            if (cs.visibility === 'hidden' || cs.opacity === '0') return;
            pris++;
          });
        });
      });
      return pris;
    }
    function placer() {
      if (place >= 0 && libre(EMPLACEMENTS[place]) === 0) return;
      var meilleur = 0, mp = 1e9;
      for (var i = 0; i < EMPLACEMENTS.length; i++) { var p = libre(EMPLACEMENTS[i]); if (p < mp) { mp = p; meilleur = i; } if (p === 0) break; }
      place = meilleur; var e = EMPLACEMENTS[place];
      el.style.top = e.haut != null ? 'calc(' + e.haut + 'px + env(safe-area-inset-top))' : 'auto'; el.style.bottom = e.bas != null ? e.bas + 'px' : 'auto';
      lib.style.top = e.haut != null ? '14px' : '-24px';
    }
    function mesure() { var s = essaye(M.opt.score, null); if (typeof s === 'number' && s > 0) return { v: s, echelle: PALIERS_SCORE }; if (M.points > 0) return { v: M.points, echelle: PALIERS_SCORE }; return { v: M.reussites, echelle: PALIERS_ACTES }; }
    function maj() {
      if (!actif) return; var m = mesure(), L = m.echelle, i = 0; while (i < L.length && m.v >= L[i]) i++;
      var bas = i ? L[i - 1] : 0, haut = L[Math.min(i, L.length - 1)], f = borne(0.08 + 0.92 * (m.v - bas) / Math.max(1, haut - bas), 0.08, 1);
      rempli.style.width = (f * 100).toFixed(0) + '%'; lib.textContent = 'Palier ' + (i + 1);
      if (i > palier) { if (palier > 0 || vu) fete(i); palier = i; }
      vu = vu || m.v > 0;
    }
    function fete(i) {
      M._jouer(M._permis(['etoiles', 'eclat', 'anneau']), { intensite: 0.7 });
      essaye(function () { M._fx().banniere('Palier ' + i + ' !', 0.6); });
      var fx = M._fx(); if (fx && fx.opt && fx.opt.public !== 'petit' && fx.opt.mode !== 'trankil') essaye(function () { fx.hitStop(60); });
    }
    var tp = global.setInterval(placer, 2500), t = global.setInterval(maj, 500), off = M._ecouter(function (genre) { if (genre === 'finPartie') { palier = 0; vu = 0; M.points = 0; M.reussites = 0; maj(); } else if (genre === 'evenement') maj(); });
    placer(); maj();
    return function () { actif = false; global.clearInterval(t); global.clearInterval(tp); off(); if (el.parentNode) el.parentNode.removeChild(el); };
  });

  remede('plafondFlash', 'Plafond de flashs (trois par seconde)', 'Les flashs répétés peuvent être dangereux : trois par seconde au plus, et très doux pour les petits.', function (M) {
    var fx = M._fx(), tps = [];
    return habiller(fx, 'flash', function (orig, args) {
      var n = maintenant(); tps = tps.filter(function (t) { return n - t < 1000; });
      if (tps.length >= 3) return fx;
      tps.push(n); var a = Array.prototype.slice.call(args);
      if (fx.opt && fx.opt.public === 'petit') a[1] = Math.min(a[1] == null ? 0.15 : a[1], 0.15);
      return orig.apply(this, a);
    });
  });

  remede('budgetParticules', 'Retrait du décoratif si le jeu ralentit', 'Un effet qui fait ramer est pire que pas d\'effet : le décoratif s\'allège seul quand les images par seconde baissent.', function (M) {
    var fx = M._fx();
    var t = 0;
    var off = habiller(fx, 'joue', function (orig, args) {
      if (!M._lent || M._interne) return orig.apply(this, args);
      var nom = args[0], a = Array.prototype.slice.call(args);
      if (DECORATIFS.indexOf(nom) >= 0 && Math.random() < 0.6) return fx;
      if (a[1] && typeof a[1] === 'object') { a[1] = Object.assign({}, a[1]); if (a[1].intensite == null || a[1].intensite > 0.5) a[1].intensite = 0.5; }
      return orig.apply(this, a);
    });
    return function () { global.clearInterval(t); off(); };
  });

  remede('finEnBeaute', 'Fin de partie célébrée', 'La fin pèse lourd dans le souvenir : une petite célébration honnête, et « presque le record » seulement si c\'est vrai.', function (M) {
    return M._ecouter(function (genre, score, b, res) {
      if (genre !== 'finPartie') return;
      global.setTimeout(function () {
        if (M._naturelRecent(['record', 'victoire'], 1500)) return;
        var rec = res && res.record > 0 ? res.record : 0, r = rec ? score / rec : 0, texte = null;
        if (score > 0) texte = r >= 0.85 && r < 1 ? 'Presque le record !' : 'Bien joué !';
        if (!texte) return;
        M._jouer(M._permis(['etoiles', 'eclat']), { intensite: 0.7 });
        essaye(function () { M._fx().banniere(texte, 0.6); });
      }, 350);
    });
  });

  remede('soutienFrustration', 'Soutien doux après les erreurs', 'Après plusieurs erreurs de suite, un mot doux : on perd avec douceur. Le jeu peut aussi réagir (événement kwfx:flux).', function (M) {
    var dernierSoutien = 0, dernierEnnui = 0;
    return M._sur('flux', function (f) {
      var n = maintenant();
      if (f.etat === 'frustration' && n - dernierSoutien > 25000) { dernierSoutien = n; essaye(function () { M._fx().banniere('Pa grav, ressaye !', 0.4); }); M._jouer('petales', { intensite: 0.4 }); }
      if (f.etat === 'ennui' && n - dernierEnnui > 40000) { dernierEnnui = n; essaye(function () { M._fx().banniere('Ou lé for !', 0.5); }); }
    });
  });

  remede('retraitPression', 'Retrait des textes de pression', 'Aucun message qui met la pression ou culpabilise : ces textes sont cachés (sur demande seulement).', function (M) {
    var caches = [];
    function balayer() {
      Array.prototype.forEach.call(doc.querySelectorAll('body *'), function (el) {
        if (el.hasAttribute('data-kwia-cache') || el.closest('#kwia-panneau,#kwia-puce') || el.children.length > 2) return;
        if (RE_CULPABILISANT.test(el.textContent || '')) { caches.push({ el: el, d: el.style.display }); el.setAttribute('data-kwia-cache', '1'); el.style.display = 'none'; }
      });
    }
    balayer(); var t = global.setInterval(balayer, 2000);
    return function () { global.clearInterval(t); caches.forEach(function (c) { c.el.style.display = c.d; c.el.removeAttribute('data-kwia-cache'); }); };
  });

  remede('vie', 'Décor vivant (alizé léger)', 'Un décor qui bouge fait « premium » même quand le joueur ne fait rien.', function (M) {
    var fx = M._fx(); if (!fx || !fx.meteo) return function () {};
    essaye(function () { fx.meteo('alize', { force: 0.3 }); });
    return function () { essaye(function () { fx.meteo(null); }); };
  });

  /* ===================================================================== le Maître */
  function Maitre(ia, o) {
    this.ia = ia; this.opt = o || {}; this.id = ia.id || '';
    this.t0 = maintenant(); this.entrees = []; this.feeds = []; this.issues = [];
    this.distincts = {}; this.points = 0; this.reussites = 0; this.erreursDeSuite = 0; this.serieMax = 0; this.multMax = 1; this.fins = [];
    this.actifs = {}; this.journal = []; this.abonnes = {}; this._interne = 0; this.flux = { etat: 'inconnu', taux: null, n: 0 };
    this.vie = null; this._vieDernier = null; this._vieNul = 0;
    var profil = PROFILS[this.id] || {}; this.interdits = (this.opt.interdits || []).concat(profil.interdits || []);
    this._brancher();
    this._demarrer();
  }
  var M = Maitre.prototype;

  M._fx = function () { return this.ia._fx(); };
  M._permis = function (liste) { var m = this, l = liste.filter(function (n) { return m.interdits.indexOf(n) < 0; }); return l.length ? choix(l) : null; };
  M._jouer = function (nom, d) { var fx = this._fx(); if (!fx || !nom || this.interdits.indexOf(nom) >= 0) return; this._interne++; var t = maintenant(); try { fx.joue(nom, d || {}); } catch (e) { /* jamais bloquant */ } this._interne--; this.feeds.push({ t: t, type: 'joue:' + nom, m: true }); this._rogner(); };
  /* de petits éclats légers (éléments de page animés par le navigateur) : bon marché même sur un appareil lent */
  M._eclats = function (x, y, n, o) {
    o = o || {}; var t = maintenant();
    if (!doc.body || !global.Element || !Element.prototype.animate || this._lent || t - (this._dernierEclat || 0) < 110) return;
    this._dernierEclat = t;
    var cal = this._cal && this._cal.parentNode ? this._cal : (this._cal = doc.createElement('div'));
    if (!cal.parentNode) { cal.className = 'kwia-fx'; cal.setAttribute('aria-hidden', 'true'); cal.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;pointer-events:none;z-index:2147481000;overflow:hidden'; doc.body.appendChild(cal); }
    var fx = this._fx(), cols = (fx && fx.theme && fx.theme.couleurs) || ['#ffd23f', '#ff9f1c', '#ffffff'];
    for (var i = 0; i < n; i++) {
      var d = doc.createElement('i'), c = cols[i % cols.length], g = (o.taille || 6) * (0.7 + Math.random() * 0.8), a = Math.random() * 6.283, r = (o.rayon || 26) * (0.6 + Math.random() * 0.8);
      d.style.cssText = 'position:absolute;left:' + x + 'px;top:' + y + 'px;width:' + g + 'px;height:' + g + 'px;margin:' + (-g / 2) + 'px 0 0 ' + (-g / 2) + 'px;border-radius:50%;background:' + c + ';box-shadow:0 0 6px ' + c + ';will-change:transform,opacity';
      cal.appendChild(d);
      var an = d.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: 'translate(' + (Math.cos(a) * r).toFixed(1) + 'px,' + (Math.sin(a) * r).toFixed(1) + 'px) scale(.2)', opacity: 0 }], { duration: (o.duree || 420) + Math.random() * 160, easing: 'cubic-bezier(.2,.7,.3,1)' });
      an.onfinish = (function (el) { return function () { if (el.parentNode) el.parentNode.removeChild(el); }; })(d);
    }
    this.feeds.push({ t: t, type: 'joue:eclats-maitre', m: true }); this._rogner();
  };
  M._son = function (nom) { var fx = this._fx(); if (!fx || !fx.son) return; this._interne++; try { fx.son(nom); } catch (e) { /* rien */ } this._interne--; };
  M._dansPanneau = function (e) { return !!(e && e.target && e.target.closest && e.target.closest('#kwia-panneau,#kwia-puce')); };
  M._surBouton = function (e) { return !!(e && e.target && e.target.closest && e.target.closest(U.SEL_BOUTONS)); };
  M._rogner = function () { if (this.feeds.length > 900) this.feeds.splice(0, 300); if (this.entrees.length > 600) this.entrees.splice(0, 200); };
  M._retourDepuis = function (t0) { for (var i = this.feeds.length - 1; i >= 0; i--) { var f = this.feeds[i]; if (f.t < t0) break; if (!f.m) return true; } return false; };
  M._naturelRecent = function (types, ms) { var n = maintenant(); for (var i = this.feeds.length - 1; i >= 0; i--) { var f = this.feeds[i]; if (n - f.t > ms) break; if (!f.m && types.indexOf(f.type) >= 0) return true; } return false; };
  M._derniereReponse = function () { for (var i = this.feeds.length - 1; i >= 0; i--) if (!this.feeds[i].m) return this.feeds[i].t; return this.t0; };
  M._derniereEntree = function () { return this.entrees.length ? this.entrees[this.entrees.length - 1] : 0; };

  /* petits abonnements internes (flux, ...) et l'écoute de ce que le jeu envoie à KwFX */
  M._ecouter = function (fn) { return this.ia.abonner(fn); };
  M._sur = function (genre, fn) { var l = this.abonnes[genre] || (this.abonnes[genre] = []); l.push(fn); return function () { var i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); }; };
  M.sur = M._sur;
  M._dire = function (genre, x) {
    (this.abonnes[genre] || []).slice().forEach(function (f) { essaye(function () { f(x); }); });
    if (genre === 'flux') essaye(function () { global.dispatchEvent(new global.CustomEvent('kwfx:flux', { detail: x })); });
  };

  M._brancher = function () {
    var moi = this;
    function entree(e) { if (moi._dansPanneau(e)) return; moi.entrees.push(maintenant()); moi._rogner(); }
    global.addEventListener('pointerdown', entree, true); global.addEventListener('keydown', entree, true);
    this._off = [function () { global.removeEventListener('pointerdown', entree, true); global.removeEventListener('keydown', entree, true); }];
    this._off.push(this.ia.abonner(function (genre, a, b, c) {
      if (moi._interne) return; var t = maintenant();
      if (genre === 'evenement') {
        moi.feeds.push({ t: t, type: a, m: false }); moi.distincts['evt:' + a] = 1;
        if (b && typeof b.points === 'number') moi.points += b.points;
        if (c && c.multiplicateur > moi.multMax) moi.multMax = c.multiplicateur;
        if (RECOMPENSES.indexOf(a) >= 0) { moi.reussites++; moi.erreursDeSuite = 0; moi._issue(1); }
        else if (a === 'erreur') { moi.erreursDeSuite++; moi._issue(0); }
      } else if (genre === 'joue') { moi.feeds.push({ t: t, type: 'joue:' + a, m: false }); moi.distincts['joue:' + a] = 1; }
      else if (genre === 'finPartie') { moi.fins.push({ t: t, score: a }); moi.feeds.push({ t: t, type: 'fin', m: false }); }
      moi._rogner();
    }));
  };
  M._issue = function (ok) {
    var l = this.issues; l.push(ok); if (l.length > 12) l.shift();
    var n = l.length, taux = n ? l.reduce(function (a, b) { return a + b; }, 0) / n : null, avant = this.flux.etat, etat = 'flow';
    if (n >= 4 && (taux < 0.4 || this.erreursDeSuite >= 3)) etat = 'frustration';
    else if (n >= 10 && taux >= 0.95) etat = 'ennui';
    else if (n < 4) etat = 'inconnu';
    this.flux = { etat: etat, taux: taux == null ? null : arrondi(taux, 2), n: n };
    if (etat !== avant) this._dire('flux', this.flux);
    else if (etat === 'frustration' || etat === 'ennui') this._dire('flux', this.flux);
  };

  /* ---- ce que le jeu fait vraiment : les mesures (naturelles : sans mes propres ajouts ; ou avec) ---- */
  M.mesures = function (avec) {
    var T = maintenant(), feeds = this.feeds.filter(function (f) { return avec || !f.m; }), entrees = this.entrees.filter(function (t) { return t < T - 300; });
    var premiere = this.entrees.length ? this.entrees[0] : null, actifMs = premiere == null ? 0 : Math.min(90000, T - premiere);
    var touches = 0, vus = 0, lats = [];
    entrees.slice(-60).forEach(function (t) {
      touches++; for (var i = 0; i < feeds.length; i++) { var f = feeds[i]; if (f.t >= t && f.t <= t + 250) { vus++; lats.push(f.t - t); break; } if (f.t > t + 250) break; }
    });
    var recs = feeds.filter(function (f) { return RECOMPENSES.indexOf(f.type) >= 0; }).map(function (f) { return f.t; }).filter(function (t) { return premiere != null && t >= T - 90000; });
    var rpm = actifMs > 4000 ? recs.length / (actifMs / 60000) : null, cv = null;
    if (recs.length >= 4) { var iv = []; for (var k = 1; k < recs.length; k++) iv.push(recs[k] - recs[k - 1]); var mo = iv.reduce(function (a, b) { return a + b; }, 0) / iv.length, va = iv.reduce(function (a, b) { return a + (b - mo) * (b - mo); }, 0) / iv.length; cv = mo > 0 ? Math.sqrt(va) / mo : null; }
    var creux = 0, pts = feeds.map(function (f) { return f.t; }); if (premiere != null) { pts.unshift(premiere); pts.push(T); for (var j = 1; j < pts.length; j++) { var g = pts[j] - pts[j - 1]; if (g > creux && this.entrees.some(function (e) { return e > pts[j - 1] && e < pts[j]; })) creux = g; } }
    var dist = {}, nd = 0; feeds.forEach(function (f) { if (!dist[f.type] && f.type !== 'fin') { dist[f.type] = 1; nd++; } });
    var fx = this._fx(), etat = fx && fx.etat ? essaye(function () { return fx.etat(); }, null) : null;
    var premRec = null; if (premiere != null) for (var q = 0; q < feeds.length; q++) if (feeds[q].t >= premiere && RECOMPENSES.indexOf(feeds[q].type) >= 0) { premRec = feeds[q].t - premiere; break; }
    return { actifMs: Math.round(actifMs), entrees: this.entrees.length, reactivite: touches >= 5 ? arrondi(vus / touches, 2) : null, latenceMs: lats.length ? Math.round(mediane(lats)) : null,
      recompensesParMin: rpm == null ? null : arrondi(rpm, 1), irregularite: cv == null ? null : arrondi(cv, 2), plusLongSilenceMs: Math.round(creux), varietes: nd,
      meilleureSerie: Math.max(this.serieMax, etat && etat.meilleure || 0), multiplicateurMax: this.multMax, premiereRecompenseMs: premRec == null ? null : Math.round(premRec),
      vie: this._vie(), objectifVisible: this._objectifVisible(), motsDurs: this._motsDurs(), flux: this.flux, points: this.points, reussites: this.reussites };
  };
  M._objectifVisible = function () {
    if (this.actifs.barreObjectif) return true;
    return !!doc.querySelector('progress,[role="progressbar"],[class*="progress"],[class*="barre"],[id*="barre"],[class*="objectif"],[id*="objectif"],[class*="jauge"],[id*="jauge"]') || /objectif|mission|palier|[ée]tape/i.test((doc.body && doc.body.innerText) || '');
  };
  M._motsDurs = function () { var m = ((doc.body && doc.body.innerText) || '').match(RE_DUR); return m ? m[0] : null; };

  /* le mouvement visible : échantillon réduit du plus grand canvas lisible, sinon animations CSS en cours */
  M._grandCanvas = function () {
    var cs = Array.prototype.slice.call(doc.querySelectorAll('canvas')).filter(function (c) { return U.visible(c); }).sort(function (a, b) { return b.width * b.height - a.width * a.height; });
    return cs[0] || null;
  };
  /* un canvas 2D se lit sans coût ; un canvas WebGL jamais (lecture GPU) : dans ce cas le mouvement reste « inconnu » plutôt que faux */
  M._echantillonner = function () {
    var c = this._grandCanvas(); if (!c) return;
    var ctx2d = essaye(function () { return c.getContext('2d'); }, null); if (!ctx2d) { this._webgl = true; return; }
    var k = this._mini || (this._mini = doc.createElement('canvas')); k.width = 24; k.height = 14;
    var ctx = k.getContext('2d'); if (!ctx) return;
    var d = essaye(function () { ctx.drawImage(c, 0, 0, 24, 14); return ctx.getImageData(0, 0, 24, 14).data; }, null); if (!d) return;
    var nul = true; for (var i = 0; i < d.length; i += 4) if (d[i] || d[i + 1] || d[i + 2]) { nul = false; break; }
    if (nul) { this._vieNul++; return; }
    if (this._vieDernier) { var s = 0; for (var j = 0; j < d.length; j += 4) s += Math.abs(d[j] - this._vieDernier[j]) + Math.abs(d[j + 1] - this._vieDernier[j + 1]) + Math.abs(d[j + 2] - this._vieDernier[j + 2]); var v = s / (d.length / 4 * 3 * 255); this.vie = this.vie == null ? v : this.vie * 0.8 + v * 0.2; }
    this._vieDernier = d;
  };
  M._vie = function () {
    if (this.vie != null) return arrondi(this.vie, 3);
    if (this._webgl || this._grandCanvas()) return null;   /* scène 3D : le mouvement n'est pas mesurable de l'intérieur de la page */
    var n = essaye(function () { return doc.getAnimations ? doc.getAnimations().filter(function (a) { return a.playState === 'running'; }).length : null; }, null);
    return n == null ? null : (n > 0 ? 0.04 : 0);
  };

  /* ---- le plaisir de jeu : 100 points, chaque composante a son remède ---- */
  var COMPOSANTES = [
    { id: 'reactivite', nom: 'Chaque action répond', poids: 20, remede: 'echoTouche', f: function (m) { return m.reactivite == null ? null : pente(m.reactivite, 0.3, 0.95); },
      dit: function (m) { return 'Seulement ' + Math.round((m.reactivite || 0) * 100) + ' % des touchers reçoivent une réponse visible ou sonore.'; } },
    { id: 'latence', nom: 'Réponse rapide', poids: 5, remede: 'echoTouche', f: function (m) { return m.latenceMs == null ? null : 1 - pente(m.latenceMs, 100, 300); },
      dit: function (m) { return 'La réponse arrive après ' + m.latenceMs + ' ms : au-delà de 100 ms, on la sent traîner.'; } },
    { id: 'rythme', nom: 'Rythme des récompenses', poids: 15, remede: 'etincelleSurprise', f: function (m) { return m.recompensesParMin == null ? null : pente(m.recompensesParMin, 2, 14); },
      dit: function (m) { return 'Seulement ' + m.recompensesParMin + ' récompenses par minute : trop peu de petites victoires.'; } },
    { id: 'imprevu', nom: 'Une part d\'imprévu', poids: 5, remede: 'etincelleSurprise', f: function (m) { return m.irregularite == null ? null : (m.irregularite < 0.25 ? pente(m.irregularite, 0.05, 0.25) : 1); },
      dit: function () { return 'Les récompenses tombent à intervalles trop réguliers : un peu d\'imprévu les rend plus savoureuses.'; } },
    { id: 'creux', nom: 'Pas de temps mort', poids: 10, remede: 'relanceCreux', f: function (m) { return m.actifMs < 6000 ? null : 1 - pente(m.plusLongSilenceMs, 3000, 12000); },
      dit: function (m) { return 'Un silence de ' + Math.round(m.plusLongSilenceMs / 1000) + ' s pendant que le joueur joue : le jeu paraît cassé.'; } },
    { id: 'escalade', nom: 'Séries et montée en intensité', poids: 10, remede: null, f: function (m) { return m.reussites < 4 ? null : pente(m.meilleureSerie, 2, 8); },
      dit: function (m) { return 'La meilleure série n\'est que de ' + m.meilleureSerie + ' : relier les bonnes réponses (série, multiplicateur) pour monter en intensité.'; } },
    { id: 'objectif', nom: 'But visible et paliers', poids: 10, remede: 'barreObjectif', f: function (m) { return m.actifMs < 4000 ? null : (m.objectifVisible ? 1 : 0); },
      dit: function () { return 'Aucun objectif ni palier visible à l\'écran : on ne voit pas où on va.'; } },
    { id: 'variete', nom: 'Variété des effets', poids: 10, remede: null, f: function (m) { return m.actifMs < 6000 ? null : pente(m.varietes, 2, 8); },
      dit: function (m) { return 'Seulement ' + m.varietes + ' sortes d\'effets joués : la répétition lasse. Varier avec fx.varier ou de nouveaux effets KwFX.'; } },
    { id: 'vie', nom: 'Décor vivant', poids: 5, remede: 'vie', f: function (m) { return m.vie == null ? null : pente(m.vie, 0.004, 0.03); },
      dit: function () { return 'Le décor est presque immobile : lui donner vent, lumière ou nuages.'; } },
    { id: 'douceur', nom: 'Douceur de l\'échec', poids: 5, remede: 'soutienFrustration', f: function (m) { return m.motsDurs ? 0.2 : (m.flux && m.flux.etat === 'frustration' ? 0.5 : 1); },
      dit: function (m) { return m.motsDurs ? 'Le mot « ' + m.motsDurs + ' » est à l\'écran : préférer un ton doux (« Pa grav, ressaye ! »).' : 'Les erreurs s\'enchaînent : le joueur est frustré, il faut l\'aider doucement.'; } },
    { id: 'demarrage', nom: 'Démarrage rapide', poids: 5, remede: 'echoTouche', f: function (m) { return m.entrees < 1 ? null : (m.premiereRecompenseMs == null ? (m.actifMs > 8000 ? 0 : null) : 1 - pente(m.premiereRecompenseMs, 4000, 20000)); },
      dit: function (m) { return m.premiereRecompenseMs == null ? 'Aucune récompense dans les premières secondes de jeu.' : 'La première récompense arrive après ' + Math.round(m.premiereRecompenseMs / 1000) + ' s : trop tard, le joueur décroche dans les premières minutes.'; } }
  ];
  function noter(m) {
    var somme = 0, poids = 0, comp = [];
    COMPOSANTES.forEach(function (c) {
      var v = essaye(function () { return c.f(m); }, null), note = v == null ? null : arrondi(v * c.poids, 1);
      comp.push({ id: c.id, nom: c.nom, poids: c.poids, note: note, remede: c.remede, manque: note == null ? null : arrondi(c.poids - note, 1), dit: note != null && v < 0.7 ? essaye(function () { return c.dit(m); }, '') : '' });
      if (v != null) { somme += note; poids += c.poids; }
    });
    return { total: poids ? Math.round(somme / poids * 100) : null, mesuree: poids, composantes: comp };
  }

  M.rapport = function () {
    var mn = this.mesures(false), ma = this.mesures(true), N = noter(mn), F = noter(ma), moi = this;
    var insuffisant = ma.actifMs < 15000 || ma.entrees < 8 || F.mesuree < 55;
    var faiblesses = N.composantes.filter(function (c) { return c.note != null && c.manque >= 1.5 && c.dit; }).sort(function (a, b) { return b.manque - a.manque; }).map(function (c) {
      var r = c.remede && REMEDES[c.remede]; return { id: c.id, nom: c.nom, manque: c.manque, constat: c.dit, remede: c.remede, remedeNom: r ? r.nom : null, pourquoi: r ? r.pourquoi : null, applique: !!(c.remede && moi.actifs[c.remede]) };
    });
    var verdict = insuffisant ? 'À CONFIRMER' : F.total >= 85 ? 'JOUISSIF' : F.total >= 70 ? 'BON' : 'À RENFORCER';
    return { maitre: VERSION, jeu: this.id || null, date: new Date().toISOString(), verdict: verdict, plaisir: F.total, plaisirNaturel: N.total, mesureInsuffisante: insuffisant,
      composantes: F.composantes, naturel: N, final: F, faiblesses: faiblesses, appliques: Object.keys(this.actifs), journal: this.journal.slice(-30), flux: this.flux, mesures: ma, mesuresNaturelles: mn, interdits: this.interdits, savoirUtilise: faiblesses.map(function (f) { return f.id; }) };
  };

  /* ---- agir : ajouter ou retirer ---- */
  M.appliquer = function (id, pourquoi) {
    var r = REMEDES[id], fx = this._fx(); if (!r) return { ok: false, raison: 'remède inconnu : ' + id };
    if (this.actifs[id]) return { ok: true, deja: true };
    if (!fx && id !== 'retraitPression') return { ok: false, raison: 'KwFX pas encore prêt' };
    var undo = essaye(function () { return r.appliquer(this); }.bind(this), null);
    if (typeof undo !== 'function') return { ok: false, raison: 'remède sans effet dans ce jeu' };
    this.actifs[id] = undo; this.journal.push({ t: Math.round(maintenant() - this.t0), action: 'ajoute', id: id, nom: r.nom, pourquoi: pourquoi || r.pourquoi });
    if (global.console && this.opt.journal !== false) console.log('[Maître de jeu] +', r.nom);
    return { ok: true };
  };
  M.retirer = function (id) {
    var u = this.actifs[id]; if (!u) return false; essaye(u); delete this.actifs[id];
    this.journal.push({ t: Math.round(maintenant() - this.t0), action: 'retire', id: id, nom: REMEDES[id] && REMEDES[id].nom });
    return true;
  };
  M.arreter = function () {
    var moi = this; Object.keys(this.actifs).forEach(function (id) { moi.retirer(id); });
    if (this._timer) global.clearInterval(this._timer); if (this._timerVie) global.clearInterval(this._timerVie);
    this._off.forEach(function (f) { essaye(f); }); this._off = []; if (this._cal && this._cal.parentNode) this._cal.parentNode.removeChild(this._cal); if (this.ia._maitre === this) this.ia._maitre = null;
  };
  M.remedes = function () { var moi = this; return Object.keys(REMEDES).map(function (k) { return { id: k, nom: REMEDES[k].nom, pourquoi: REMEDES[k].pourquoi, actif: !!moi.actifs[k] }; }); };

  /* ---- le directeur : toutes les secondes, il regarde et décide (un seul ajout à la fois, jamais plus d'un toutes les 4 s) ---- */
  M._demarrer = function () {
    var moi = this, dernierAjout = 0;
    this._timerVie = global.setInterval(function () {
      if (doc.hidden) return;
      var d = moi.ia.dts.slice(-90); if (d.length >= 40) { var md = mediane(d); if (md > 25) moi._lent = true; else if (md < 19) moi._lent = false; }   /* le jeu ralentit : le Maître se fait discret */
      essaye(function () { moi._echantillonner(); });
    }, 1500);
    this._timer = global.setInterval(function () {
      if (doc.hidden || !moi._fx()) return; var n = maintenant();
      var fx = moi._fx(), etat = fx && fx.etat ? essaye(function () { return fx.etat(); }, null) : null; if (etat && etat.meilleure > moi.serieMax) moi.serieMax = etat.meilleure;
      if (moi.opt.auto !== true) return;   /* sans auto : le Maître observe et rapporte, il ne touche à rien */
      /* la sécurité et le soin sont toujours là, sans attendre de mesure */
      ['plafondFlash', 'budgetParticules', 'finEnBeaute', 'soutienFrustration'].forEach(function (id) { if (!moi.actifs[id] && moi.opt.sans && moi.opt.sans.indexOf(id) >= 0) return; if (!moi.actifs[id]) moi.appliquer(id, 'Toujours utile : sécurité, fluidité, fin en beauté, douceur.'); });
      if (moi.opt.retirerPression && !moi.actifs.retraitPression) moi.appliquer('retraitPression');
      if (n - dernierAjout < 4000 || moi.entrees.length < 6 || n - moi.t0 < 5000) return;
      var rap = moi.rapport(), choisi = null;
      rap.faiblesses.forEach(function (f) { if (!choisi && f.remede && REMEDES[f.remede] && !moi.actifs[f.remede] && !(moi.opt.sans && moi.opt.sans.indexOf(f.remede) >= 0) && !(f.remede === 'vie' && (!moi.opt.vie || moi._lent))) choisi = f; });
      if (choisi) { dernierAjout = n; moi.appliquer(choisi.remede, choisi.constat); }
      else if (typeof moi._mecaniqueSuivante === 'function' && essaye(function () { return moi._mecaniqueSuivante(); }, false)) dernierAjout = n;   /* v3.0 : plus rien à régler, il ajoute une mécanique manquante (kwelafe-fx-iakwfx-mecaniques.js) */
    }, 1000);
  };

  M.html = function () {
    var r = this.rapport(), h = '<h3 style="margin-top:12px">Maître de jeu · plaisir ' + (r.plaisir == null ? '?' : r.plaisir) + ' / 100 · ' + r.verdict + '</h3>';
    if (r.plaisirNaturel != null && r.plaisirNaturel !== r.plaisir) h += '<div class="plan" style="opacity:.85">Le jeu seul : ' + r.plaisirNaturel + ' / 100</div>';
    r.faiblesses.slice(0, 4).forEach(function (f) { h += '<div class="plan">• ' + f.constat.replace(/</g, '&lt;') + (f.remedeNom ? ' <i>→ ' + f.remedeNom + (f.applique ? ' (fait)' : '') + '</i>' : '') + '</div>'; });
    if (r.mesureInsuffisante) h += '<div class="plan" style="opacity:.8">Joue une minute de plus pour une mesure fiable.</div>';
    return h;
  };
  M.texte = function () {
    var r = this.rapport(), l = ['Maître de jeu · ' + (r.jeu || 'jeu') + ' · plaisir ' + r.plaisir + '/100 (le jeu seul : ' + r.plaisirNaturel + ') · ' + r.verdict, ''];
    r.composantes.forEach(function (c) { l.push('  ' + c.nom + ' : ' + (c.note == null ? 'non mesuré' : c.note + '/' + c.poids)); });
    if (r.faiblesses.length) { l.push('', 'FAIBLESSES'); r.faiblesses.forEach(function (f) { l.push('  - ' + f.constat + (f.remedeNom ? ' → ' + f.remedeNom + (f.applique ? ' (fait)' : '') : '')); }); }
    if (r.journal.length) { l.push('', 'JOURNAL'); r.journal.forEach(function (j) { l.push('  ' + (j.t / 1000).toFixed(0) + ' s · ' + j.action + ' · ' + j.nom); }); }
    return l.join('\n');
  };
  /* la porte « prêt à sortir » : la porte AAA du Gardien ET un plaisir de jeu suffisant */
  M.porte = function (o) {
    var moi = this, duree = (o && o.duree) || 10000;
    return this.ia.porte({ duree: duree }).then(function (p) {
      var r = moi.rapport(), seuil = (o && o.seuil) || 80, ok = p.ok && !r.mesureInsuffisante && r.plaisir >= seuil;
      var msg = ok ? 'Prêt à sortir : AAA ' + p.total + '/100, plaisir de jeu ' + r.plaisir + '/100.' : !p.ok ? 'Porte AAA fermée : ' + p.message : r.mesureInsuffisante ? 'Mesure du plaisir encore trop courte : jouer une minute.' : 'Plaisir de jeu à ' + r.plaisir + '/100 (il faut ' + seuil + ') : ' + (r.faiblesses[0] ? r.faiblesses[0].constat : '');
      return { ok: ok, message: msg, aaa: p, plaisir: r };
    });
  };

  /* ===================================================================== branchement */
  P.maitre = function (o) {
    if (this._maitre) { if (o) for (var k in o) this._maitre.opt[k] = o[k]; return this._maitre; }
    var m = new Maitre(this, o || {}); this._maitre = m; return m;
  };
  IA.maitre = { etendre: { PROTO: Maitre.prototype, REMEDES: REMEDES, remede: remede, RECOMPENSES: RECOMPENSES, habiller: habiller }, version: VERSION, savoir: SAVOIR, remedes: Object.keys(REMEDES), composantes: COMPOSANTES.map(function (c) { return { id: c.id, nom: c.nom, poids: c.poids, remede: c.remede }; }), profils: PROFILS, creer: function (ia, o) { return ia.maitre(o); } };

  /* ?maitre=1 : le Maître se met au travail seul avec le moteur du jeu en cours (comme ?iakwfx=1) */
  (function () {
    var voulu = /[?&](maitre|oeuvre)=1/.test(global.location && global.location.search || '') || essaye(function () { return global.localStorage.getItem('kwfx-maitre') === '1' || global.localStorage.getItem('kwfx-oeuvre') === '1'; }, false);   /* le Maître d'œuvre a besoin du Maître */
    if (!voulu) return;
    var ia = global.kwiakwfx || (KwFX._derniere && KwFX._derniere._iakwfx);
    if (!ia) { ia = IA.creer(null, {}); if (KwFX._derniere) KwFX._derniere._iakwfx = ia; global.kwiakwfx = ia; }
    global.kwmaitre = ia.maitre({ auto: true });
  })();
  if (typeof module !== 'undefined' && module.exports) module.exports = IA.maitre;
})(typeof window !== 'undefined' ? window : this);
