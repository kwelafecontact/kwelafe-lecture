/*!
 * KwFX Boucles v1.0 « Lakour lé gran » : ce que les guides de création de jeux de Roblox enseignent, rangé dans le cœur de KwFX
 * Kwélafé Production · kwelafeproduction.com
 *
 * Module de KwFX (7 décembre 2026). Sources : la documentation officielle « Design games on Roblox » (Creator Hub) et ses tutoriels d'effets et de performance.
 * Seuls les principes sont repris (reformulés), aucun texte, aucune image, aucun code de Roblox. Tout est fabriqué ici : aucun droit à vérifier.
 * NON repris, volontairement : monétisation, boutiques, passes de saison, urgence artificielle. Ils contredisent les règles Kwélafé (aucun achat caché,
 * aucun minuteur culpabilisant, aucune pression pour les enfants).
 *
 *   KwFX_BOUCLES.auditerBoucle({ minute, repete, progression, alimente })    // la boucle de jeu a-t-elle ses 3 étages et se nourrit-elle ?
 *   KwFX_BOUCLES.defisDuJour('2026-12-07', { graine, nombre })               // 3 défis du jour, courts, récompense croissante, sans pénalité
 *   KwFX_BOUCLES.recompense(difficulte)  KwFX_BOUCLES.validerQuete(quete)    // récompense en letchis ; contrôle de structure et de bienveillance
 *   KwFX_BOUCLES.creerIndices({ delai })                                     // indices temporisés : guidage visuel d'abord, texte court en dernier
 *   KwFX_BOUCLES.creerTutoriels(magasin)                                     // un tutoriel contextuel à la fois, une seule fois par joueur
 *   KwFX_BOUCLES.auditerInterface(elements, { largeur, hauteur })            // cibles tactiles, contraste, retour visuel, bords, chevauchement
 *   KwFX_BOUCLES.JUS                                                         // courbes de « jus » : rebond, particule (grandit vite, s'efface lentement), secousse, arrêt sur image
 *   KwFX_BOUCLES.lodParticules(distance, n)                                  // moins de particules quand elles sont loin
 *   KwFX_BOUCLES.retention(sessions)  KwFX_BOUCLES.diagnostiquer(departs)    // rétention J1/J7/J30 et où on perd les joueurs (calcul local, rien n'est envoyé)
 *   KwFX_BOUCLES.savoir                                                      // tout ce que KwFX sait de ces leçons (aussi dans KwFX.iakwfx.savoirs)
 *
 * HONNÊTETÉ : ces règles viennent de la pratique d'une plateforme destinée surtout à un public anglophone et à des jeux sociaux. Elles sont adaptées ici
 * aux jeux éducatifs de La Réunion, mais leur effet sur de vrais enfants n'est pas mesuré. Aucun test sur iPhone ni iPad.
 */
(function (global) {
  'use strict';

  /* ============================================================ outils */
  function alea(s) { var a = (s == null ? 1 : s) >>> 0 || 1; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hashTexte(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function borne(x, a, b) { return x < a ? a : x > b ? b : x; }
  function jourNum(j) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(j)); return m ? Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000) : NaN; }

  /* ============================================================ 1. la boucle de jeu : trois étages qui se nourrissent */
  var ETAGES = ['minute', 'repete', 'progression'];
  /* minute = ce que le joueur fait en continu (glisser, explorer) ; repete = l'action la plus répétée, le cœur du jeu (cueillir, trancher, livrer) ;
     progression = ce qui pousse en avant (niveaux, nouveautés, collection). alimente = ce que la progression rend plus riche. */
  function auditerBoucle(b) {
    b = b || {}; var manque = [], conseils = [], note = 100;
    ETAGES.forEach(function (k) { if (!b[k] || String(b[k]).length < 3) { manque.push(k); note -= 28; } });
    if (!b.alimente || String(b.alimente).length < 3) { conseils.push('Dire ce que la progression change dans l\'action répétée (plus vite, plus beau, plus de choix) : sans cela le jeu devient plat.'); note -= 16; }
    if (b.progression && /^(rien|aucun|-)$/i.test(String(b.progression).trim())) { manque.push('progression'); note -= 10; }
    if (b.niveaux != null && b.niveaux < 150) { conseils.push('Règle Kwélafé : au minimum 150 questions ou niveaux.'); note -= 6; }
    if (b.educatif === false) { conseils.push('Règle Kwélafé : le jeu doit être éducatif ET amusant en même temps.'); note -= 10; }
    return { note: Math.max(0, note), manque: manque, conseils: conseils, complete: manque.length === 0 };
  }

  /* ============================================================ 2. quêtes, succès, défis du jour */
  var OBJECTIFS = {
    collecter: { poids: 1.0, secParAction: 6, texte: 'Ramasser' },
    reussir: { poids: 1.6, secParAction: 12, texte: 'Réussir' },
    explorer: { poids: 1.3, secParAction: 20, texte: 'Découvrir' },
    apprendre: { poids: 1.8, secParAction: 15, texte: 'Apprendre' }
  };
  var TYPES = {
    quotidien: { rythme: 'court', maxMinutes: 10 },     // dans une session : jamais un devoir
    serie: { rythme: 'moyen' },                          // quelques jours
    succes: { rythme: 'long' }                           // une fois pour toutes, se montre dans l'album
  };
  /* la récompense (en letchis) grandit plus vite que l'effort : un gros défi doit paraître valoir son prix. Fonction strictement croissante. */
  function recompense(difficulte) { return Math.max(1, Math.round(2 * Math.pow(Math.max(0.5, difficulte), 1.3))); }
  function difficulte(q) { var o = OBJECTIFS[q.objectif] || { poids: 1 }; return o.poids * Math.sqrt(Math.max(1, q.quantite || 1)); }
  function minutes(q) { var o = OBJECTIFS[q.objectif] || { secParAction: 10 }; return (q.quantite || 1) * o.secParAction / 60; }
  function validerQuete(q) {
    var p = [];
    if (!q || typeof q !== 'object') return { ok: false, problemes: ['quête absente'] };
    if (!OBJECTIFS[q.objectif]) p.push('objectif inconnu : ' + q.objectif);
    if (!(q.quantite >= 1)) p.push('quantité manquante');
    if (!(q.recompense >= 1)) p.push('récompense manquante');
    if (!TYPES[q.type]) p.push('type inconnu : ' + q.type);
    if (q.type === 'quotidien' && OBJECTIFS[q.objectif] && minutes(q) > TYPES.quotidien.maxMinutes) p.push('un défi du jour doit tenir en ' + TYPES.quotidien.maxMinutes + ' minutes au plus (' + minutes(q).toFixed(1) + ')');
    if (q.penalite > 0 || q.perteDeSerie || q.minuteurCulpabilisant || q.achat) p.push('interdit chez Kwélafé : pénalité, série perdue, minuteur culpabilisant ou achat');
    if (q.recompense >= 1 && OBJECTIFS[q.objectif] && q.recompense < recompense(difficulte(q)) * 0.75) p.push('récompense trop faible pour l\'effort demandé');
    return { ok: p.length === 0, problemes: p };
  }
  /* trois défis par jour : facile, moyen, défi ; mêmes défis pour tous le même jour (graine = date) ; jamais deux fois le même objectif. */
  function defisDuJour(jour, o) {
    o = o || {}; var n = borne(o.nombre || 3, 1, 4), hasard = alea(hashTexte(jour) ^ (o.graine || 0));
    var noms = Object.keys(OBJECTIFS), pris = [], niveaux = [4, 8, 14, 20], liste = [];
    for (var i = 0; i < n; i++) {
      var restant = noms.filter(function (x) { return pris.indexOf(x) < 0; }); if (!restant.length) restant = noms.slice();
      var obj = restant[Math.floor(hasard() * restant.length)]; pris.push(obj);
      var base = niveaux[i], q = Math.max(1, Math.round(base * (0.85 + hasard() * 0.3) * (6 / OBJECTIFS[obj].secParAction * 0.6 + 0.4)));
      var quete = { id: jour + '#' + (i + 1), type: 'quotidien', objectif: obj, quantite: q, texte: OBJECTIFS[obj].texte + ' ' + q, penalite: 0 };
      while (minutes(quete) > TYPES.quotidien.maxMinutes && quete.quantite > 1) { quete.quantite--; quete.texte = OBJECTIFS[obj].texte + ' ' + quete.quantite; }
      quete.recompense = recompense(difficulte(quete)); liste.push(quete);
    }
    liste.sort(function (a, b) { return difficulte(a) - difficulte(b); });
    for (var k = 1; k < liste.length; k++) if (liste[k].recompense <= liste[k - 1].recompense) liste[k].recompense = liste[k - 1].recompense + 1;
    return liste;
  }

  /* ============================================================ 3. accueil : apprendre en jouant, jamais en lisant */
  /* Indices temporisés : ils n'apparaissent que si le joueur semble bloqué. Niveau 1 = guidage visuel (lueur, flèche), 2 = guidage plus fort,
     3 = phrase courte (8 mots au plus). Le délai ne descend jamais sous 5 s : aider trop tôt prive le joueur de la découverte. */
  function creerIndices(o) {
    o = o || {}; var delai = Math.max(5000, o.delai || 8000), etat = { attente: 0, niveau: 0 }, FACT = [1, 1.8, 3];
    var actions = ['lueur', 'lueur-forte', 'phrase'];
    return {
      delai: delai,
      /* dtMs : temps écoulé ; progres : le joueur vient de faire une action utile. Renvoie null ou { niveau, type }. */
      maj: function (dtMs, progres) {
        if (progres) { etat.attente = 0; etat.niveau = 0; return null; }
        etat.attente += dtMs; if (etat.niveau >= 3) return null;
        if (etat.attente >= delai * FACT[etat.niveau]) { etat.niveau++; return { niveau: etat.niveau, type: actions[etat.niveau - 1], visuel: etat.niveau < 3 }; }
        return null;
      },
      etat: function () { return { attente: etat.attente, niveau: etat.niveau }; }
    };
  }
  function motsMax(t, n) { return String(t).trim().split(/\s+/).filter(Boolean).length <= n; }
  /* Tutoriels contextuels : montrés quand le joueur rencontre la chose, une seule fois, un seul à la fois. magasin = objet { } que le jeu sauvegarde. */
  function creerTutoriels(magasin) {
    var vus = magasin || {}, actif = null;
    return {
      proposer: function (id, texte) {
        if (vus[id] || actif) return false;
        if (texte != null && !motsMax(texte, 8)) return false;   // un tutoriel long n'est pas lu
        actif = id; return true;
      },
      fermer: function (id) { if (actif === id) { vus[id] = true; actif = null; } },
      vu: function (id) { return !!vus[id]; },
      actif: function () { return actif; }
    };
  }

  /* ============================================================ 4. interface : hiérarchie, lisibilité, retour, attention */
  function versRVB(c) {
    if (Array.isArray(c)) return c;
    var m = /^#?([0-9a-f]{6})$/i.exec(String(c)); if (m) { var v = parseInt(m[1], 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; }
    m = /^#?([0-9a-f]{3})$/i.exec(String(c)); if (m) { var s = m[1]; return [parseInt(s[0] + s[0], 16), parseInt(s[1] + s[1], 16), parseInt(s[2] + s[2], 16)]; }
    return [0, 0, 0];
  }
  function luminance(c) { var r = versRVB(c).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2]; }
  function contraste(a, b) { var x = luminance(a), y = luminance(b), h = Math.max(x, y), l = Math.min(x, y); return (h + 0.05) / (l + 0.05); }
  function chevauche(a, b) { return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h; }
  /* élément : { id, x, y, w, h, interactif, visible, texte, couleurTexte, fond, taillePolice, etats:['repos','appui',...], important } */
  function auditerInterface(els, o) {
    o = o || {}; var L = o.largeur || 0, H = o.hauteur || 0, p = [], note = 100, interactifs = 0;
    var cibleMin = o.cibleMin || 44, bord = o.bord == null ? 24 : o.bord, maxBoutons = o.maxBoutons || 7;
    var vis = (els || []).filter(function (e) { return e && e.visible !== false; });
    vis.forEach(function (e) {
      if (e.interactif) {
        interactifs++;
        if (e.w < cibleMin || e.h < cibleMin) { p.push(e.id + ' : cible tactile trop petite (' + e.w + '×' + e.h + ', minimum ' + cibleMin + ')'); note -= 6; }
        if (!e.etats || e.etats.indexOf('appui') < 0) { p.push(e.id + ' : aucun retour visuel à l\'appui'); note -= 6; }
        if (L && H && (e.x < bord || e.y < bord || e.x + e.w > L - bord || e.y + e.h > H - bord)) { p.push(e.id + ' : trop près du bord (risque de tourner la page dans Apple Books, minimum ' + bord + ')'); note -= 6; }
      }
      if (e.texte && e.couleurTexte && e.fond) {
        var grand = (e.taillePolice || 16) >= 24, min = grand ? 3 : 4.5, c = contraste(e.couleurTexte, e.fond);
        if (c < min) { p.push(e.id + ' : texte peu lisible (contraste ' + c.toFixed(1) + ', minimum ' + min + ')'); note -= 6; }
      }
    });
    for (var i = 0; i < vis.length; i++) for (var j = i + 1; j < vis.length; j++) if (vis[i].interactif && vis[j].interactif && chevauche(vis[i], vis[j])) { p.push(vis[i].id + ' et ' + vis[j].id + ' se chevauchent'); note -= 10; }
    if (interactifs > maxBoutons) { p.push(interactifs + ' boutons visibles en même temps (règle de la maison : ' + maxBoutons + ' au plus ; n\'afficher que ce qui sert à ce moment)'); note -= 8; }
    return { note: Math.max(0, note), problemes: p, interactifs: interactifs };
  }

  /* ============================================================ 5. « jus » : le retour qui fait que le jeu répond */
  var JUS = {
    /* dépasse un peu la cible puis revient : le bouton « ressort » */
    rebond: function (t, s) { s = s == null ? 1.70158 : s; t = borne(t, 0, 1) - 1; return t * t * ((s + 1) * t + s) + 1; },
    /* taille d'une particule dans sa vie : grandit vite (20 % du temps), puis rétrécit doucement */
    tailleParticule: function (t) { t = borne(t, 0, 1); return t < 0.2 ? JUS.lisser(t / 0.2) : 1 - 0.55 * JUS.lisser((t - 0.2) / 0.8); },
    /* opacité : pleine jusqu'à la moitié, puis s'efface lentement */
    opaciteParticule: function (t) { t = borne(t, 0, 1); return t < 0.5 ? 1 : 1 - JUS.lisser((t - 0.5) / 0.5); },
    lisser: function (t) { t = borne(t, 0, 1); return t * t * (3 - 2 * t); },
    /* secousse d'écran : amplitude en pixels à l'instant t (0 à 1), qui retombe à zéro */
    secousse: function (t, amp, freq) { t = borne(t, 0, 1); return (amp || 6) * Math.pow(1 - t, 2) * Math.sin(t * (freq || 28)); },
    /* arrêt sur image à l'impact, en millisecondes : court, jamais gênant */
    arretSurImage: function (force) { return Math.round(borne(40 + 80 * borne(force == null ? 0.5 : force, 0, 1), 40, 120)); },
    /* échelle d'un bouton selon son état : le joueur sait que le geste a été compris */
    echelleBouton: function (etat, t) { return etat === 'appui' ? 0.94 : etat === 'survol' ? 1.05 : etat === 'relache' ? 0.94 + 0.06 * JUS.rebond(t == null ? 1 : t) : 1; }
  };

  /* ============================================================ 6. performance : viser l'appareil le plus modeste */
  var APPAREILS = {
    'android-entree': { cibleFps: 30, particulesMax: 120, memoireMo: 300 },
    'iphone-recent': { cibleFps: 60, particulesMax: 400, memoireMo: 700 },
    'ipad': { cibleFps: 60, particulesMax: 600, memoireMo: 900 }
  };
  /* moins de particules quand elles sont loin : plein jusqu'à proche, 15 % vers loin, rien au-delà de 2×loin */
  function lodParticules(distance, n, o) {
    o = o || {}; var proche = o.proche || 8, loin = o.loin || 40;
    if (!(distance >= 0) || !(n > 0)) return 0;
    if (distance <= proche) return Math.round(n);
    if (distance >= loin * 2) return 0;
    if (distance >= loin) return Math.round(n * 0.15);
    return Math.round(n * (1 - 0.85 * (distance - proche) / (loin - proche)));
  }

  /* ============================================================ 7. rétention : où perd-on les joueurs ? (tout se calcule sur l'appareil, rien n'est envoyé) */
  /* sessions : [{ joueur, jour: 'AAAA-MM-JJ' }] ; Dn = revenu exactement n jours après sa première visite ; seulement les joueurs assez anciens pour être mesurés */
  function retention(sessions, aujourdhui) {
    var premiers = {}, jours = {}, dernier = -Infinity;
    (sessions || []).forEach(function (s) { var d = jourNum(s.jour); if (isNaN(d)) return; (jours[s.joueur] = jours[s.joueur] || {})[d] = true; if (premiers[s.joueur] == null || d < premiers[s.joueur]) premiers[s.joueur] = d; if (d > dernier) dernier = d; });
    var auj = aujourdhui && !isNaN(jourNum(aujourdhui)) ? jourNum(aujourdhui) : dernier;
    var res = { J1: null, J7: null, J30: null, joueurs: Object.keys(premiers).length };
    [[1, 'J1'], [7, 'J7'], [30, 'J30']].forEach(function (c) {
      var mesurables = 0, revenus = 0;
      Object.keys(premiers).forEach(function (j) { if (premiers[j] + c[0] <= auj) { mesurables++; if (jours[j][premiers[j] + c[0]]) revenus++; } });
      res[c[1]] = mesurables ? revenus / mesurables : null;
    });
    return res;
  }
  /* departs : durées de session (secondes) où les joueurs sont partis pour la dernière fois. Départ tôt = accueil ; départ tard = progression. */
  function diagnostiquer(departs) {
    var d = (departs || []).filter(function (x) { return x >= 0; }).sort(function (a, b) { return a - b; });
    if (d.length < 5) return { cause: 'inconnue', raison: 'trop peu de mesures (' + d.length + ')' };
    var med = d[Math.floor(d.length / 2)];
    if (med < 120) return { cause: 'accueil', mediane: med, conseil: 'Les joueurs partent dans les 2 premières minutes : raccourcir l\'accueil, guider par la lueur plutôt que par le texte, donner la première récompense en moins de 30 secondes.' };
    if (med < 600) return { cause: 'boucle', mediane: med, conseil: 'Ils partent en cours de session : l\'action répétée lasse ; varier le rythme et ajouter une nouveauté toutes les quelques minutes.' };
    return { cause: 'progression', mediane: med, conseil: 'Ils jouent longtemps puis ne reviennent pas : la progression s\'essouffle ; relier à l\'album et aux letchis cumulés, ajouter un objectif moyen terme.' };
  }

  /* ============================================================ le savoir (aussi lu par iakwfx : KwFX.iakwfx.savoirs) */
  var SAVOIR = {
    sujet: 'boucles', version: '1.0', date: '2026-12-07', moduleNom: 'kwelafe-fx-boucles.js',
    resume: 'Leçons des guides de création de jeux de Roblox adaptées à Kwélafé : boucle de jeu, quêtes et défis du jour sans pression, accueil par indices, interface lisible, « jus », performance, rétention locale.',
    sources: [
      'https://create.roblox.com/docs/en-us/production/game-design (conception de jeux)',
      'https://create.roblox.com/docs/en-us/production/game-design/core-loops (boucles de jeu : interaction de chaque minute, actions les plus répétées, moteur de progression)',
      'https://create.roblox.com/docs/en-us/production/game-design/introduction-to-quest-design (quêtes, succès, défis quotidiens, rythme court / moyen / long)',
      'https://create.roblox.com/docs/en-us/production/game-design/onboarding-techniques (tutoriels contextuels, guidage visuel, indices temporisés)',
      'https://create.roblox.com/docs/en-us/production/game-design/ui-ux-design (hiérarchie, lisibilité, retour visuel, attention)',
      'https://create.roblox.com/docs/en-us/production/analytics/retention (rétention J1, J7, J30 ; progression à équilibrer)',
      'https://create.roblox.com/docs/en-us/performance-optimization/design (viser un appareil de référence modeste, mémoire, streaming)',
      'https://create.roblox.com/docs/en-us/tutorials/curriculums/core (prototyper en volumes simples, puis scripter, puis soigner les effets)'
    ],
    regles: [
      'Une boucle de jeu a trois étages : ce que le joueur fait à chaque minute, l\'action la plus répétée, et un moteur de progression qui enrichit les deux premiers. Sans progression le jeu devient plat et répétitif. KwFX_BOUCLES.auditerBoucle() le vérifie.',
      'Défis du jour : courts (10 minutes au plus), peu exigeants, trois par jour (facile, moyen, défi), récompense en letchis qui grandit avec la difficulté, mêmes défis pour tous le même jour. Ils servent de rendez-vous agréable, jamais d\'obligation.',
      'Les quêtes peuvent aussi servir de tutoriel, de découverte d\'une fonction, de variété et de fil narratif ; trois rythmes : court (une session), moyen (quelques jours), long (succès de l\'album).',
      'Accueil : apprendre en jouant. Tutoriel contextuel au moment où le joueur rencontre la chose, une seule fois, un seul à la fois, 8 mots au plus. Guidage visuel (lueur, flèche, particules) avant tout texte, ce qui aide aussi les plus jeunes. Indices temporisés : seulement si le joueur semble bloqué, premier indice après 8 s (jamais moins de 5 s), puis plus fort à 1,8×, phrase courte à 3×.',
      'Interface : n\'afficher que ce qui sert à l\'instant ; titres plus gros et plus lourds que le texte ; contraste suffisant (4,5 pour le texte courant, 3 pour le grand texte) ; chaque geste reçoit une réponse visible (appui, relâchement, barre qui se remplit) ; guider l\'œil par la couleur, la taille et l\'espace, avec mesure.',
      '« Jus » : une particule grandit vite puis s\'efface lentement ; un bouton dépasse un peu sa taille puis revient (rebond) ; secousse d\'écran courte qui retombe ; arrêt sur image de 40 à 120 ms à l\'impact. Chaque petite victoire doit se voir ET s\'entendre.',
      'Performance : choisir un appareil de référence modeste (Android d\'entrée de gamme : 30 images/s) et le tester pendant toute la fabrication, pas à la fin ; surveiller images par seconde ET mémoire (les téléphones plantent par manque de mémoire) ; charger le monde par morceaux ; moins de particules à distance (lodParticules).',
      'Prototyper d\'abord en formes simples (greybox) : si la boucle n\'est pas amusante sans décor, le décor ne la sauvera pas. Le beau vient après le plaisir, jamais avant.',
      'Mesurer où l\'on perd les joueurs : départ dans les 2 premières minutes = problème d\'accueil ; départ tard = progression ; calcul local seulement (J1, J7, J30), jamais de suivi des enfants.',
      'Tout règlage d\'aide ou de délai doit pouvoir changer sans republier le jeu (fichier de réglages), pour tester deux valeurs et garder la meilleure.'
    ],
    pieges: [
      'Copier la monétisation de Roblox (boutiques, passes de saison, offres limitées) : interdit chez Kwélafé. Les défis du jour n\'ont ni pénalité, ni série perdue, ni compte à rebours qui culpabilise ; validerQuete() les refuse.',
      'Aide trop tôt : le joueur n\'a plus la découverte. Aide trop tard : il part. D\'où les paliers et le délai de 5 s minimum, à régler avec de vrais enfants.',
      'Trop de boutons en même temps sur un petit écran : n\'afficher que le nécessaire, éloigner les boutons des bords (sur iPad et iPhone, un geste près du bord tourne la page dans Apple Books).',
      'Progression trop rapide (plus rien à découvrir) ou trop lente (frustration) : équilibrer par les mesures, pas à l\'intuition.',
      'Se fier à un seul retour de joueur : plusieurs sources, plusieurs parties.',
      'Les conseils des forums de développeurs sont des avis, pas des mesures : ne pas les ériger en règles sans test.'
    ],
    types: [{ nom: 'boucle de jeu' }, { nom: 'défis du jour' }, { nom: 'accueil par indices' }, { nom: 'interface lisible' }, { nom: 'jus' }, { nom: 'performance' }],
    inconnu: [
      'Les seuils (8 s, 44 px, 7 boutons, 10 minutes) sont des points de départ : seul le seuil de contraste (WCAG) est une norme publiée. Les autres sont à valider avec de vrais enfants.',
      'Aucun test sur iPhone ni iPad. Aucune mesure d\'enfants réels.',
      'Les formules de récompense et de difficulté sont de notre invention ; elles garantissent seulement une récompense croissante.'
    ]
  };

  var API = {
    version: '1.0', ETAGES: ETAGES, OBJECTIFS: OBJECTIFS, TYPES: TYPES, APPAREILS: APPAREILS, JUS: JUS,
    auditerBoucle: auditerBoucle, recompense: recompense, difficulte: difficulte, minutes: minutes, validerQuete: validerQuete, defisDuJour: defisDuJour,
    creerIndices: creerIndices, creerTutoriels: creerTutoriels, contraste: contraste, auditerInterface: auditerInterface,
    lodParticules: lodParticules, retention: retention, diagnostiquer: diagnostiquer, savoir: SAVOIR
  };
  global.KwFX_BOUCLES = API;
  if (global.KwFX_SAVOIRS && typeof global.KwFX_SAVOIRS.ajouter === 'function') global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (global.KwFX && global.KwFX.iakwfx && global.KwFX.iakwfx.savoirs && !global.KwFX_SAVOIRS) global.KwFX.iakwfx.savoirs.ajouter(SAVOIR, API);
})(typeof window !== 'undefined' ? window : globalThis);
