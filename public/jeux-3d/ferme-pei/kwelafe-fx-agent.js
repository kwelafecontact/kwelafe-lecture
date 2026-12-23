/*!
 * KwFX Agent v1.0 : l'agent du cœur de KwFX (15 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Décision de KWélafé : un agent IA implanté au cœur de KwFX. Les autres modules savent faire une chose (le professeur connaît l'île,
 * iakwfx note un jeu, KwFX Perf mesure). L'agent, lui, tient la boucle entière : comprendre, planifier, observer, décider, agir,
 * vérifier, retenir. Il se sert des autres modules comme d'outils et ne refait pas leur travail.
 *
 *   KwFX_AGENT.presenter()                       // { nom, role, boucle, principes, cerveau }
 *   KwFX_AGENT.outils()                          // les outils du cœur que l'agent sait utiliser, présents ou non sur la page
 *   var m = KwFX_AGENT.mission('jeu sur le pétrel de Barau pour le cycle 3')   // comprend la demande et dresse le plan, étape par étape
 *   m.texte()  m.suivant()  m.fait(3, 'preuve')  m.avancement()                // plan à copier, étape en cours, étape faite, avancement
 *   KwFX_AGENT.missions()  KwFX_AGENT.reprendre(id)                            // les missions gardées sur l'appareil
 *   KwFX_AGENT.observer().then(function (o) { o.constats })                    // regarde la page : cœur, règles, erreurs, cadence, écran
 *   KwFX_AGENT.decider(o)                        // les actions, la plus grave d'abord, chacune « auto » ou « à la main »
 *   KwFX_AGENT.agir(actions)                     // n'applique que les actions « auto », et seulement en autonomie « agir »
 *   KwFX_AGENT.cycle()                           // observer, décider, agir, puis mesurer de nouveau ; annule si c'est pire
 *   KwFX_AGENT.veiller({ chaque: 30 })           // refait le cycle toutes les 30 s ; KwFX_AGENT.arreter()
 *   KwFX_AGENT.confier({ qualite: function (niveau) { ... } })   // le jeu confie ses leviers (qualité de 0 à 4)
 *   KwFX_AGENT.regler({ autonomie: 'agir' })     // « conseil » (défaut : il propose, il ne touche à rien) ou « agir »
 *   KwFX_AGENT.comparer('match3')                // le genre : jeux de référence, jeux Kwélafé du même genre, ce qui marche, repères de jouabilité
 *   var s = KwFX_AGENT.seance({ jeu, genre, config })   // pendant la partie : s.signal('action' | 'debut' | 'reussite' | 'echec' | 'abandon'), puis s.finir()
 *   KwFX_AGENT.optimiser({ jeu, parametres, appliquer, mesurer })   // Promise : grimpe, un réglage à la fois, jusqu'à la meilleure configuration essayée
 *   KwFX_AGENT.prochaine(jeu, parametres)  .meilleure(jeu)          // au fil des vraies parties : la configuration à essayer, la meilleure connue
 *   KwFX_AGENT.garantir({ jeu, satisfaction, captures })            // Promise : feu vert, orange ou rouge. L'agent est garant de l'image et de la qualité
 *   KwFX_AGENT.demander('quelle ombre pour un jeu vu du dessus ?')   // Promise : réponse du cerveau branché, sinon réponse locale
 *   KwFX_AGENT.brancherCerveau(function (question, contexte) { return Promise })   // un modèle de langage, fourni par la page
 *   KwFX_AGENT.retenir('leçon')  .lecons()  .journal()  .exporter()  .oublier()    // sa mémoire, gardée sur l'appareil
 *
 * Honnêteté :
 *   - Sans cerveau branché, l'agent raisonne avec des règles écrites ici et avec les fiches des autres modules. Ce n'est pas un modèle
 *     de langage : il ne comprend que les mots qu'il connaît, et il dit « je ne veux pas deviner » quand il ne sait pas.
 *   - Aucune clé ni aucun appel réseau dans ce fichier. Un cerveau ne peut venir que de la page qui charge l'agent.
 *   - Au chargement, l'agent ne fait que deux écoutes passives (erreurs de la page, appels à la synthèse vocale). Il n'agit sur un jeu
 *     que si on l'appelle, et il ne change un réglage qu'en autonomie « agir », par un levier que le jeu lui a confié ou par l'échelle
 *     de qualité de KwFX Unreal. Chaque action est notée dans le journal et peut être annulée.
 *   - Les jeux de référence sont cités comme repères de genre. Les fourchettes de jouabilité sont des repères de conception écrits ici, pas des
 *     mesures relevées dans ces jeux. La « meilleure configuration » est la meilleure parmi celles essayées (un sommet local).
 *   - Le feu vert vaut pour l'écran regardé. L'agent ne juge ni la beauté d'une image ni un fait qu'il ne connaît pas : KWélafé garde le dernier mot.
 *   - Ses constats sont une lecture de la page, pas une note de jeu : la satisfaction 100/100 reste celle du Maître de jeu d'iakwfx.
 *   - La cadence mesurée est celle de l'appareil qui ouvre la page. Rien n'est mesuré sur iPhone ni iPad tant que la page n'y est pas ouverte.
 *   - Aucune voix, aucun minuteur, aucune récompense cachée.
 */
(function (global) {
  'use strict';
  if (global.KwFX_AGENT) return;
  var VERSION = '1.0', DATE = '2026-12-15', NOM = 'Agent KwFX', CLE = 'kw_agent_v1';
  var doc = global.document || null;
  var compteurs = { mission: 0, observer: 0, decider: 0, agir: 0, cycle: 0, demander: 0, comparer: 0, seance: 0, optimiser: 0, garantir: 0 };
  var reglages = { autonomie: 'conseil' }, leviers = {}, cerveau = null;
  var sondes = { erreurs: [], voix: 0 }, qualite = { niveau: null, avant: null }, veille = null, derniereObservation = null;

  function norm(t) { return String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function maintenant() { return typeof API._horloge === 'function' ? API._horloge() : Date.now(); }
  function essaye(f, repli) { try { return f(); } catch (e) { return repli; } }

  /* ---------- Mémoire sur l'appareil (localStorage, repli en mémoire vive) ---------- */
  var vive = null;
  function lire() {
    if (vive) return vive;
    var brut = essaye(function () { return global.localStorage && global.localStorage.getItem(CLE); }, null);
    vive = essaye(function () { return brut ? JSON.parse(brut) : null; }, null) || {};
    vive.journal = vive.journal || []; vive.lecons = vive.lecons || []; vive.missions = vive.missions || []; vive.essais = vive.essais || {};
    return vive;
  }
  function ecrire() {
    var m = lire();
    if (m.journal.length > 80) m.journal = m.journal.slice(-80);
    if (m.lecons.length > 60) m.lecons = m.lecons.slice(-60);
    if (m.missions.length > 12) m.missions = m.missions.slice(-12);
    essaye(function () { if (global.localStorage) global.localStorage.setItem(CLE, JSON.stringify(m)); });
  }
  function noter(type, texte, extra) {
    var l = { t: maintenant(), type: type, texte: texte, page: essaye(function () { return global.location.pathname; }, '') || '' };
    if (extra) l.extra = extra;
    lire().journal.push(l); ecrire(); return l;
  }

  /* ---------- Les règles permanentes de la maison ---------- */
  var REGLES_JEU = [
    { id: 'niveaux', texte: '150 questions ou niveaux au minimum.' },
    { id: 'mecaniques', texte: '5 mécaniques de gameplay différentes au minimum.' },
    { id: 'educatif', texte: 'Éducatif et amusant en même temps : on apprend pendant qu\'on joue.' },
    { id: 'gardiens', texte: 'Thème de préservation et de valorisation : fiche Gardiens de l\'île déclarée, gestes de protection réels.' },
    { id: 'drapeau', texte: 'Drapeau Lo Mahavéli dans le menu.' },
    { id: 'letchi', texte: 'Letchis communs à tous les jeux, et un letchi précieux (le vrai letchi rouge) toutes les 3 à 5 minutes.' },
    { id: 'coeur', texte: 'Cœur KwFX chargé et KwFX Perf branché.' },
    { id: 'sansvoix', texte: 'Aucune voix, aucun minuteur culpabilisant, aucun achat caché.' },
    { id: 'glisser', texte: 'Sur écran tactile, se déplacer en glissant plutôt qu\'en touchant.' },
    { id: 'animations', texte: 'Les animations ignorent le réglage « Réduire les animations ».' },
    { id: 'ecrans', texte: 'Aucun élément ne se chevauche, en paysage et en portrait, vérifié par captures ; écran titre lisible, consigne courte.' },
    { id: 'sanscoupe', texte: 'Jamais l\'effet « coupe de fruits ».' },
    { id: 'references', texte: 'Chercher des images de référence réelles avant de dessiner, viser les détails.' },
    { id: 'satisfaction', texte: 'Un jeu n\'est prêt qu\'à 100/100 au Maître de jeu d\'iakwfx, avec toutes les compétences utiles de KwFX.' },
    { id: 'livraison', texte: 'Mise en ligne sur Studio, en tête de liste avec capture, date et heure ; artefact jouable mis à jour ; pas de ZIP.' },
    { id: 'retenir', texte: 'Tout savoir appris entre dans le Cœur et dans la mémoire d\'iakwfx.' }
  ];
  var REGLES_ATELIER = [
    { id: 'atelier', texte: 'Un atelier ou un labo n\'est pas un jeu : ni score, ni niveaux, ni récompense, ni série, ni note de jeu.' },
    { id: 'sansvoix', texte: 'Aucune voix, aucun minuteur.' },
    { id: 'faits', texte: 'Chaque fait est « source » ou « repère à valider ».' },
    { id: 'animations', texte: 'Les animations ignorent le réglage « Réduire les animations ».' },
    { id: 'ecrans', texte: 'Aucun élément ne se chevauche, en paysage et en portrait.' },
    { id: 'retenir', texte: 'Tout savoir appris entre dans le Cœur et dans la mémoire d\'iakwfx.' }
  ];

  /* ---------- Les mots que l'agent connaît : thème technique vers modules du Cœur ---------- */
  var PISTES = [
    { mots: /ombre|soleil|lumiere|eclairage/, modules: ['ombres'], pourquoi: 'ombres liées au soleil de La Réunion' },
    { mots: /volcan|lave|fournaise|eruption|cascade|explosion|laser|feu/, modules: ['effets'], pourquoi: 'volcan, cascade, explosion, faisceaux' },
    { mots: /roche|pierre|basalte|pilon|galet|taille/, modules: ['pierre', 'textures'], pourquoi: 'roche qui se casse, matières de l\'île' },
    { mots: /foret|arbre|plante|fleur|jardin|flore|potager|verger|bananier|flamboyant|filao/, modules: ['flore-biblio', 'flore3d'], pourquoi: 'flore de La Réunion', dim3: 'flore3d' },
    { mots: /insecte|papillon|abeille|guepe|moustique|libellule|coccinelle/, modules: ['insectes3d'], pourquoi: 'insectes animés', dim3: 'insectes3d' },
    { mots: /mer |ocean|lagon|bateau|baleine|houle|pirate|peche au gros/, modules: ['marine'], pourquoi: 'mer vivante' },
    { mots: /riviere|bassin|ravine|bichique|embouchure/, modules: ['hydro-reunion', 'riviere'], pourquoi: 'eau douce de l\'île' },
    { mots: /cyclone|alerte|crise|prefecture|tempete|inondation/, modules: ['crise'], pourquoi: 'phases d\'alerte, vent, eau' },
    { mots: /physique|bille|kanett|empil|rebond|chute|domino|lancer de de/, modules: ['rapier'], pourquoi: 'vraie physique' },
    { mots: /quiz|question|devinette|sirandane/, modules: ['quiz'], pourquoi: 'banques de questions sourcées' },
    { mots: /vol |voler|oiseau|paille-en-queue|petrel|papangue|tec-tec/, modules: ['vol', 'oiseaux'], pourquoi: 'vol au-dessus de l\'île, oiseaux animés' },
    { mots: /feu de bois|boucan|foyer|alambic|distill|geranium/, modules: ['boucan'], pourquoi: 'feu de bois et alambic calculés' },
    { mots: /cuisine|cari|rougail|achard|marmite|kalou/, modules: ['cuisson'], pourquoi: 'couper, piler et cuire, recettes sourcées' },
    { mots: /survie|naufrage|outil qui s'use|torche/, modules: ['survie'], pourquoi: 'mécaniques de survie' },
    { mots: /sol |terre|sable|chemin|sentier/, modules: ['sol', 'textures'], pourquoi: 'sols et matières de l\'île' },
    { mots: /cinema|plan dramatique|mise en scene/, modules: ['studios'], pourquoi: 'techniques de grands studios' }
  ];

  function comprendre(brief) {
    var b = typeof brief === 'string' ? { texte: brief } : (brief || {});
    var texte = [b.texte, b.theme, b.titre].filter(Boolean).join(' '), n = ' ' + norm(texte) + ' ';
    var type = b.type || (/\b(atelier|labo|laboratoire|outil|calendrier|editeur|simulateur)\b/.test(n) && !/\bjeu\b/.test(n) ? 'atelier' : 'jeu');
    var pub = b.public || (/maternelle|tout-petit|tout petit|3 ans|4 ans|5 ans/.test(n) ? 'petit' : /cycle 2|\bcp\b|\bce1\b|\bce2\b/.test(n) ? 'cycle2'
      : /cycle 3|\bcm1\b|\bcm2\b|sixieme|\b6e\b/.test(n) ? 'cycle3' : /college|ado/.test(n) ? 'college' : 'tous');
    var dimension = b.dimension || (/2[.,]5 ?d/.test(n) ? '2.5d' : /\b3d\b|three|webgpu|vue du dessus en 3/.test(n) ? '3d' : '2d');
    var modules = [], raisons = [];
    PISTES.forEach(function (p) {
      if (!p.mots.test(n)) return;
      p.modules.forEach(function (id) {
        if (p.dim3 === id && dimension === '2d') return;   /* un module 3D n'a rien à faire dans un jeu 2D */
        if (modules.indexOf(id) < 0) { modules.push(id); raisons.push(id + ' : ' + p.pourquoi); }
      });
    });
    if (dimension !== '2d' && modules.indexOf('ombres') < 0) { modules.push('ombres'); raisons.push('ombres : un monde en volume a besoin d\'ombres justes'); }
    var aDemander = [];
    if (!texte.trim()) aDemander.push('Quel est le thème ? Une phrase suffit.');
    if (pub === 'tous' && type === 'jeu') aDemander.push('Pour quel public ? (petits, cycle 2, cycle 3, collège, tous) Par défaut : tous.');
    if (type === 'jeu' && !/apprend|decouvr|connai|savoir|histoire|nature|langue|creole|patrimoine|proteg|preserv/.test(n)) aDemander.push('Qu\'apprend-on en jouant ? Sans réponse, le professeur proposera des faits du thème.');
    var leGenre = type === 'jeu' ? (b.genre && genre(b.genre) ? b.genre : genreDe(texte)) : null;
    if (type === 'jeu' && !leGenre) aDemander.push('De quel genre est le jeu ? (' + GENRES.map(function (g) { return g.nom; }).join(', ') + ') Sans genre, pas de comparaison possible.');
    return { texte: texte.trim(), titre: b.titre || '', type: type, genre: leGenre, public: pub, dimension: dimension, modules: modules, raisons: raisons,
      mecaniques: (b.mecaniques || []).slice(), domaines: (b.domaines || []).slice(), aDemander: aDemander };
  }

  /* ---------- Les outils du cœur ---------- */
  var OUTILS = [
    { id: 'coeur', global: 'KwFX_COEUR', sert: 'charger les modules, connaître leur rôle et leurs avertissements, compter les appels réels' },
    { id: 'memoire', global: 'KwFX_SAVOIRS', sert: 'la mémoire d\'iakwfx : règles, pièges et sources de chaque savoir, liste à suivre avant de créer' },
    { id: 'professeur', global: 'KwFX_PROFESSEUR', sert: 'faits sourcés sur La Réunion, pièges de fond, relecture d\'un texte, mécaniques' },
    { id: 'gardiens', global: 'KwFX_GARDIENS', sert: 'fiche Gardiens de l\'île, gestes de protection, bilan' },
    { id: 'progression', global: 'KwProgression', sert: '150 niveaux, défi du jour, album, letchis' },
    { id: 'perf', global: 'KwFX_PERF', sert: 'résolution dynamique, pools, instancing, mesure' },
    { id: 'unreal', global: 'KwFX_UNREAL', sert: 'échelles de qualité de 0 à 4, profil de l\'appareil' },
    { id: 'simple', global: 'KwFX_SIMPLE', sert: 'un seul but, interface par paliers, doigt qui montre' },
    { id: 'ombres', global: 'KwFX_OMBRES', sert: 'conseil d\'ombres selon le jeu' },
    { id: 'studios', global: 'KwFX_STUDIOS', sert: 'conseiller de techniques de grands studios' },
    { id: 'iakwfx', global: 'kwiakwfx', sert: 'le Maître de jeu : note de satisfaction sur 100' }
  ];
  function outils() { return OUTILS.map(function (o) { return { id: o.id, global: o.global, present: !!global[o.global], sert: o.sert }; }); }
  function roleModule(id) {
    var C = global.KwFX_COEUR, cat = C && C.catalogue ? essaye(function () { return C.catalogue(); }, []) : [];
    for (var i = 0; i < cat.length; i++) if (cat[i].id === id) return cat[i];
    return null;
  }
  function chercherSavoirs(texte, max) {
    var S = global.KwFX_SAVOIRS; if (!S || !S.liste) return [];
    var mots = norm(texte).split(/[^a-z0-9]+/).filter(function (m) { return m.length > 3; }), notes = [];
    essaye(function () { return S.liste(); }, []).forEach(function (s) {
      var t = norm(s.sujet + ' ' + (s.resume || '')), k = 0;
      mots.forEach(function (m) { if (t.indexOf(m) >= 0) k += norm(s.sujet).indexOf(m) >= 0 ? 3 : 1; });
      if (k) notes.push({ s: s, k: k });
    });
    notes.sort(function (a, b) { return b.k - a.k; });
    return notes.slice(0, max || 5).map(function (x) { return { sujet: x.s.sujet, resume: x.s.resume, module: x.s.module }; });
  }

  /* ---------- Mission : comprendre puis planifier ---------- */
  function etape(cle, titre, outil, quoi, preuve) { return { cle: cle, titre: titre, outil: outil, quoi: quoi, preuve: preuve, fait: false }; }
  function planifier(c) {
    var jeu = c.type === 'jeu', E = [], P = global.KwFX_PROFESSEUR, conseil = null;
    if (P && P.conseiller) conseil = essaye(function () { return P.conseiller({ theme: c.texte, titre: c.titre, public: c.public, mecaniques: c.mecaniques, domaines: c.domaines }); }, null);
    E.push(etape('comprendre', 'Comprendre la demande', 'agent',
      ['Écrire le projet en une phrase : thème, public, ce qu\'on y apprend.', 'Type retenu : ' + (jeu ? 'jeu' : 'atelier ou labo (pas un jeu)') + ', public : ' + c.public + ', rendu : ' + c.dimension + '.'].concat(c.aDemander.map(function (q) { return 'Question ouverte : ' + q; })),
      'Une phrase de projet relue par KWélafé.'));
    var savoir = ['Demander au professeur : KwFX_PROFESSEUR.conseiller({ theme, public, mecaniques }).', 'Garder à part les faits « repère » : ils sont à faire valider avant usage scolaire.', 'Quand deux sources donnent deux chiffres, chercher deux autres sources pour trancher.'];
    if (conseil) {
      savoir.shift();   /* la question est déjà posée */
      var nbFaits = (conseil.faits || []).length, pieges = (conseil.pieges || []).slice(0, 4);
      savoir.unshift('Le professeur a déjà répondu : ' + nbFaits + ' fait' + (nbFaits > 1 ? 's' : '') + ' sur le thème' + (conseil.piliersGardiens && conseil.piliersGardiens.length ? ', piliers Gardiens : ' + conseil.piliersGardiens.join(', ') : '') + '.');
      pieges.forEach(function (p) { savoir.push('Piège à éviter : ' + p); });
    } else if (!P) savoir.unshift('Le professeur n\'est pas chargé sur cette page : KwFX_COEUR.charger([\'professeur\']).');
    E.push(etape('savoir', 'Se renseigner sur l\'île', 'professeur', savoir, 'Liste des faits retenus, chacun « source » ou « repère ».'));
    E.push(etape('references', 'Chercher les images de référence', 'iakwfx Références',
      ['Chercher sur le net des photos réelles de chaque élément à dessiner, avant de produire quoi que ce soit.', 'Copie fidèle seulement si la licence le permet (domaine public, CC0, CC BY avec crédit) ; sinon, relevé des détails.', 'Le letchi est le vrai letchi rouge.'],
      'Une planche de références par élément.'));
    var trouves = chercherSavoirs(c.texte, 5), mem = ['Lire la mémoire d\'iakwfx avant de créer : KwFX_SAVOIRS.avantDeCreer(sujet).'];
    trouves.forEach(function (s) { mem.push('Savoir déjà appris : ' + s.sujet + (s.module ? ' (' + s.module + ')' : '') + '.'); });
    if (!trouves.length) mem.push(global.KwFX_SAVOIRS ? 'Aucun savoir de la mémoire ne correspond aux mots de la demande : c\'est peut-être un savoir nouveau à apprendre.' : 'La mémoire d\'iakwfx n\'est pas chargée sur cette page.');
    E.push(etape('memoire', 'Relire ce que KwFX sait déjà', 'mémoire d\'iakwfx', mem, 'Les règles et pièges des savoirs concernés sont recopiés dans le projet.'));
    if (jeu) {
      var G = genre(c.genre), cmp = [];
      if (G) {
        cmp.push('Genre reconnu : ' + G.nom + '. Références du genre : ' + G.references.join(', ') + '.');
        if (G.kwelafe.length) cmp.push('Jeux Kwélafé du même genre à rouvrir : ' + G.kwelafe.join(', ') + '.');
        cmp.push('Jouer dix minutes à deux références et relever : secondes avant le premier geste, durée d\'un niveau, ce qui suit un échec.');
        G.pratiques.forEach(function (x) { cmp.push('Ce qui marche dans ce genre : ' + x); });
        cmp.push('Repères de jouabilité à viser (à confirmer en jouant) : ' + Math.round(G.cibles.reussite[0] * 100) + ' à ' + Math.round(G.cibles.reussite[1] * 100) + ' % de niveaux réussis, premier geste en ' + G.cibles.premiereAction + ' s au plus, niveau de ' + G.cibles.dureeNiveau[0] + ' à ' + G.cibles.dureeNiveau[1] + ' s.');
      } else cmp.push('Genre non reconnu : le nommer (KwFX_AGENT.genres()) avant d\'aller plus loin, sinon aucune comparaison n\'est possible.');
      cmp.push('Reprendre ce qui marche ailleurs, jamais les achats cachés, les minuteurs ni la pression.');
      E.push(etape('comparer', 'Comparer aux jeux du même genre', 'agent', cmp, 'Un tableau : ce que font les références, ce que fera le jeu, ce qu\'il fera mieux pour La Réunion.'));
      var meca = ['Choisir 5 mécaniques différentes au minimum, inspirées de jeux qui marchent ailleurs.', 'Chaque mécanique porte une notion : on apprend en jouant, pas entre deux parties.', 'Sur écran tactile, préférer le glisser au toucher.'];
      if (conseil && conseil.mecaniques) (conseil.mecaniques || []).slice(0, 6).forEach(function (m) { meca.push('Idée du professeur : ' + (m.nom || m.id || m) + (m.idee ? ' : ' + String(m.idee).replace(/\.$/, '') : '') + '.'); });
      E.push(etape('mecaniques', 'Choisir les mécaniques', 'professeur, Mékanik', meca, 'La liste des mécaniques, chacune avec ce qu\'elle apprend.'));
      E.push(etape('structure', 'Bâtir la durée du jeu', 'KwProgression',
        ['150 niveaux ou questions au minimum (KwProgression).', 'Objectifs qui donnent envie de revenir : étoiles, défi du jour sans pression, album.', 'Letchis communs à tous les jeux (kw_letchis, pont du site).', 'Un letchi précieux toutes les 3 à 5 minutes de jeu.'],
        'Le tableau des niveaux et la courbe de difficulté.'));
    }
    var socle = jeu
      ? ['Charger le moteur puis le Cœur : <script src="kwelafe-fx-coeur.js" data-kw-socle></script>.', 'Brancher KwFX Perf (?perf=0 pour couper).', 'Drapeau Lo Mahavéli dans le menu (KwFX_DRAPEAU).', 'Déclarer la fiche Gardiens de l\'île : 6 piliers, au moins un vrai geste de protection.', 'Un seul but à l\'écran, interface par paliers (KwFX_SIMPLE).']
      : ['Charger le moteur puis le Cœur.', 'Pas de règle de jeu : ni score, ni niveaux, ni récompense, ni série.', 'Un bouton « Recommencer » et une explication par étape.'];
    E.push(etape('socle', 'Poser le socle technique', 'Cœur KwFX', socle, 'KwFX_COEUR.etat().complet vaut true.'));
    var rendu = [];
    c.modules.forEach(function (id) {
      var m = roleModule(id);
      rendu.push('Module proposé : ' + id + (m ? ' (' + m.role + ')' : '') + '.');
      if (m && m.avertissement) rendu.push('Attention avec ' + id + ' : ' + m.avertissement);
    });
    if (!c.modules.length) rendu.push('Aucun module en option ne ressort des mots de la demande : partir du socle, puis ajouter à la demande.');
    rendu.push('Le décor fait sentir La Réunion : faune, flore, couleurs, lumière.');
    rendu.push('Les animations ne sont jamais coupées par « Réduire les animations ».');
    rendu.push('Ne jamais empiler deux résolutions dynamiques (KwFX Perf, Cinéma, Échelle, Gouverneur).');
    if (jeu) rendu.push('Jamais l\'effet « coupe de fruits ».');
    E.push(etape('rendu', 'Régler le rendu et les effets', 'Directeur d\'effets', rendu, 'Captures avant et après, en paysage et en portrait.'));
    E.push(etape('son', 'Poser le son', 'sonothèque',
      ['Bruitages, ambiances et musiques instrumentales seulement : aucune voix.', 'Précharger les sons du jeu (fx.prechargerSons), garder un jeu complet sans le son.'], 'La liste des sons, sans aucune voix.'));
    E.push(etape('textes', 'Relire tous les textes', 'professeur',
      ['Passer chaque texte dans KwFX_PROFESSEUR.relire(texte).', 'Créole dans la graphie de l\'Académie de La Réunion.', 'Ponctuation ordinaire, pas de tiret long ; ton doux, jamais de pression.', 'Lien kwelafeproduction.com visible.'], 'Chaque texte relu, aucune remarque restante.'));
    if (jeu) E.push(etape('optimiser', 'Chercher la meilleure configuration', 'agent',
      ['Lister les réglages qui changent la jouabilité (vitesse, taille des cibles, nombre d\'objets, délai de l\'indice...).', 'Avec un robot ou une simulation : KwFX_AGENT.optimiser({ jeu, parametres, appliquer, mesurer }) jusqu\'à ce qu\'aucun réglage voisin ne fasse mieux.', 'En vraies parties : KwFX_AGENT.prochaine(jeu, parametres) donne la configuration à essayer, KwFX_AGENT.seance({ jeu, genre, config }) la mesure.', 'Garder la meilleure configuration (KwFX_AGENT.meilleure(jeu)) et dire combien de parties la soutiennent.'],
      'La configuration retenue, sa note de jouabilité et le nombre d\'essais.'));
    E.push(etape('controle', 'Contrôler', jeu ? 'agent, Maître de jeu d\'iakwfx' : 'agent',
      ['KwFX_AGENT.garantir() : feu vert de l\'agent, garant de l\'image et de la qualité de Kwélafé Production.', 'KwFX_AGENT.observer() : aucun constat grave.', 'Captures en paysage et en portrait : aucun élément ne se chevauche, écran titre lisible.'].concat(jeu
        ? ['Maître de jeu d\'iakwfx : 100/100 en paysage et en portrait.', 'Tests du dépôt rejoués (node outils/verifier-tout.cjs).']
        : ['Pas de note de jeu pour un atelier.', 'Tests du dépôt rejoués (node outils/verifier-tout.cjs).']),
      'Captures et rapports gardés dans le dépôt.'));
    E.push(etape('livraison', 'Mettre en ligne', 'Studio',
      jeu ? ['Studio : en tête de la liste avec capture, date et heure (node outils/studio-liste.cjs).', 'En tête de la liste « En cours de réalisation ».', 'Artefact jouable mis à jour, pas de ZIP.', 'Letchis du site : déclarer le jeu dans JEUX_LETCHIS de kwelafe-lecture.', 'Dire ce qui n\'a pas été testé sur iPhone et iPad.']
        : ['Inscrire l\'atelier dans l\'index des labos ou dans le Directeur d\'effets.', 'Dire ce qui n\'a pas été testé sur iPhone et iPad.'],
      'Le lien ouvert sur l\'iPad de KWélafé.'));
    E.push(etape('retenir', 'Retenir ce qui a été appris', 'mémoire d\'iakwfx',
      ['Tout savoir nouveau entre dans le Cœur et dans la mémoire (KwFX_MEMOIRE).', 'Noter la leçon : KwFX_AGENT.retenir(\'...\').'], 'tests/kwfx-memoire.test.cjs passe.'));
    E.forEach(function (e, i) { e.n = i + 1; });
    return E;
  }
  function poignee(M) {
    function sauver() { var ms = lire().missions, i; for (i = 0; i < ms.length; i++) if (ms[i].id === M.id) { ms[i] = M; ecrire(); return; } ms.push(M); ecrire(); }
    function suivant() { for (var i = 0; i < M.etapes.length; i++) if (!M.etapes[i].fait) return M.etapes[i]; return null; }
    function avancement() { var f = M.etapes.filter(function (e) { return e.fait; }).length; return { faites: f, total: M.etapes.length, pourcent: Math.round(f * 100 / M.etapes.length), finie: f === M.etapes.length }; }
    function fait(n, preuve) {
      var e = M.etapes[n - 1]; if (!e) return null;
      e.fait = true; e.preuveDonnee = preuve || ''; e.quand = maintenant(); sauver();
      noter('etape', 'Mission « ' + (M.compris.titre || M.compris.texte) + ' » : étape ' + n + ' faite (' + e.titre + ').' + (preuve ? '' : ' Sans preuve donnée.'));
      return e;
    }
    function defaire(n) { var e = M.etapes[n - 1]; if (!e) return null; e.fait = false; delete e.preuveDonnee; sauver(); return e; }
    function texte() {
      var L = ['MISSION : ' + (M.compris.titre || M.compris.texte || 'sans titre'), 'Type : ' + M.compris.type + (M.compris.genre ? ' · genre : ' + genre(M.compris.genre).nom : '') + ' · public : ' + M.compris.public + ' · rendu : ' + M.compris.dimension, ''];
      M.etapes.forEach(function (e) {
        L.push((e.fait ? '[x] ' : '[ ] ') + e.n + '. ' + e.titre + ' (outil : ' + e.outil + ')');
        e.quoi.forEach(function (q) { L.push('     - ' + q); });
        L.push('     Preuve attendue : ' + e.preuve); L.push('');
      });
      L.push('RÈGLES DE LA MAISON'); M.regles.forEach(function (r) { L.push('  - ' + r.texte); });
      L.push(''); L.push(M.honnetete);
      return L.join('\n');
    }
    return { id: M.id, compris: M.compris, etapes: M.etapes, regles: M.regles, aDemander: M.compris.aDemander, honnetete: M.honnetete,
      suivant: suivant, fait: fait, defaire: defaire, avancement: avancement, texte: texte, donnees: function () { return JSON.parse(JSON.stringify(M)); } };
  }
  function mission(brief) {
    compteurs.mission++;
    var c = comprendre(brief);
    var M = { id: 'm' + maintenant().toString(36) + compteurs.mission, cree: maintenant(), compris: c, etapes: planifier(c),
      regles: (c.type === 'jeu' ? REGLES_JEU : REGLES_ATELIER).slice(),
      honnetete: 'Plan dressé par des règles écrites et par les fiches du cœur, pas par un modèle de langage. Les faits « repère » restent à faire valider.' };
    var p = poignee(M);
    lire().missions.push(M); ecrire();
    noter('mission', 'Nouvelle mission : ' + (c.titre || c.texte || 'sans titre') + ' (' + c.type + ', ' + M.etapes.length + ' étapes).');
    return p;
  }
  function missions() { return lire().missions.map(function (M) { var p = poignee(M); return { id: M.id, titre: M.compris.titre || M.compris.texte, type: M.compris.type, avancement: p.avancement() }; }); }
  function reprendre(id) { var ms = lire().missions; for (var i = ms.length - 1; i >= 0; i--) if (!id || ms[i].id === id) return poignee(ms[i]); return null; }

  /* ---------- Observer la page ---------- */
  function typePage(opts) {
    if (opts && opts.type) return opts.type;
    var t = essaye(function () { return doc.documentElement.getAttribute('data-kw-type'); }, null); if (t) return t;
    var chemin = essaye(function () { return global.location.pathname; }, '') || '';
    return /labo|atelier|calendrier|savoirs-pei|directeur|banc-appareil|kwfx-studio/.test(chemin) ? 'atelier' : 'jeu';
  }
  function mesurerCadence(ms) {
    return new Promise(function (fin) {
      var raf = global.requestAnimationFrame;
      if (!raf || (doc && doc.hidden)) return fin(null);
      var t0 = null, dernier = null, ecarts = [], garde = setTimeout(function () { fin(bilan()); }, ms + 1500), clos = false;
      function bilan() {
        if (clos) return null; clos = true; clearTimeout(garde);
        if (ecarts.length < 5) return null;
        var tri = ecarts.slice().sort(function (a, b) { return a - b; }), somme = 0; ecarts.forEach(function (e) { somme += e; });
        return { ips: Math.round(10000 / (somme / ecarts.length)) / 10, p95: Math.round(tri[Math.min(tri.length - 1, Math.floor(tri.length * 0.95))] * 10) / 10,
          saccades: ecarts.filter(function (e) { return e > 50; }).length, images: ecarts.length, duree: Math.round(somme) };
      }
      function pas(t) {
        if (clos) return;
        if (t0 === null) t0 = t; else ecarts.push(t - dernier);
        dernier = t;
        if (t - t0 >= ms) return fin(bilan());
        raf(pas);
      }
      raf(pas);
    });
  }
  var CIBLES = 'button, [role="button"], a[href], input, select, .zone-interactive';
  function boite(el) { var r = el.getBoundingClientRect(); return { x: r.left, y: r.top, l: r.width, h: r.height, d: r.right, b: r.bottom }; }
  function visible(el, L, H) {
    var r = boite(el); if (r.l < 4 || r.h < 4 || r.d <= 0 || r.b <= 0 || r.x >= L || r.y >= H) return null;
    if (typeof el.checkVisibility === 'function' && !essaye(function () { return el.checkVisibility(); }, true)) return null;   /* contenu d'un bloc replié */
    var st = essaye(function () { return global.getComputedStyle(el); }, null);
    if (st && (st.visibility === 'hidden' || st.display === 'none' || parseFloat(st.opacity) < 0.05 || st.pointerEvents === 'none')) return null;
    var cx = Math.min(L - 1, Math.max(0, r.x + r.l / 2)), cy = Math.min(H - 1, Math.max(0, r.y + r.h / 2));
    var dessus = essaye(function () { return doc.elementFromPoint(cx, cy); }, null);
    if (dessus && dessus !== el && !el.contains(dessus) && !dessus.contains(el)) {
      /* recouvert par un panneau : il n'est pas à l'écran. Recouvert par un autre bouton : c'est justement un chevauchement, on le garde. */
      var autre = essaye(function () { return dessus.closest(CIBLES); }, null);
      if (!autre) return null;
      /* encore faut-il qu'un coin au moins soit vraiment à l'écran : sinon il est sous une fenêtre, pas en chevauchement */
      var coins = [[r.x + 3, r.y + 3], [r.d - 3, r.y + 3], [r.x + 3, r.b - 3], [r.d - 3, r.b - 3]], libre = false;
      coins.forEach(function (c) {
        if (libre || c[0] < 0 || c[1] < 0 || c[0] >= L || c[1] >= H) return;
        var e = essaye(function () { return doc.elementFromPoint(c[0], c[1]); }, null);
        if (e && (e === el || el.contains(e))) libre = true;
      });
      if (!libre) return null;
    }
    return r;
  }
  /* Un bouton flottant (position fixe ou collante) passe forcément sur le contenu qui défile : ce n'est pas le même défaut qu'un chevauchement. */
  function flottant(el) {
    for (var e = el, n = 0; e && e.nodeType === 1 && n < 12; e = e.parentElement, n++) {
      var p = essaye(function () { return global.getComputedStyle(e).position; }, '');
      if (p === 'fixed' || p === 'sticky') return true;
    }
    return false;
  }
  function regarderEcran() {
    var L = global.innerWidth || 0, H = global.innerHeight || 0, R = { largeur: L, hauteur: H, orientation: L >= H ? 'paysage' : 'portrait', cibles: 0, petites: [], bords: [], chevauchements: [], flottants: [] };
    if (!doc || !doc.querySelectorAll || !L) return R;
    var els = essaye(function () { return Array.prototype.slice.call(doc.querySelectorAll(CIBLES)); }, []), vus = [];
    for (var i = 0; i < els.length && vus.length < 150; i++) { var r = visible(els[i], L, H); if (r) vus.push({ el: els[i], r: r, f: flottant(els[i]) }); }
    R.cibles = vus.length;
    function nom(el) { var t = (el.getAttribute('aria-label') || el.textContent || el.id || el.className || el.tagName || '').toString().replace(/\s+/g, ' ').trim(); return t.slice(0, 28) || el.tagName.toLowerCase(); }
    vus.forEach(function (v) {
      var lienSite = /kwelafeproduction\.com/.test(v.el.getAttribute('href') || '');   /* le lien du site en bas de page est un texte, pas un bouton de jeu */
      var lienTexte = v.el.tagName === 'A' && essaye(function () { return global.getComputedStyle(v.el).display === 'inline'; }, false);   /* un lien dans une phrase n'est pas un bouton */
      if (Math.min(v.r.l, v.r.h) < 40 && !lienSite && !lienTexte) R.petites.push(nom(v.el) + ' (' + Math.round(v.r.l) + ' × ' + Math.round(v.r.h) + ')');
      if (v.r.x < 10 || v.r.y < 10 || L - v.r.d < 10 || H - v.r.b < 10) R.bords.push(nom(v.el));
    });
    for (var a = 0; a < vus.length; a++) for (var b = a + 1; b < vus.length; b++) {
      var A = vus[a], B = vus[b]; if (A.el.contains(B.el) || B.el.contains(A.el)) continue;
      var ix = Math.min(A.r.d, B.r.d) - Math.max(A.r.x, B.r.x), iy = Math.min(A.r.b, B.r.b) - Math.max(A.r.y, B.r.y);
      if (ix > 2 && iy > 2 && ix * iy > 0.25 * Math.min(A.r.l * A.r.h, B.r.l * B.r.h)) (A.f !== B.f ? R.flottants : R.chevauchements).push(nom(A.el) + ' / ' + nom(B.el));
    }
    return R;
  }
  function regarderToiles() {
    var T = { nombre: 0, megapixels: 0 }; if (!doc || !doc.querySelectorAll) return T;
    essaye(function () { Array.prototype.forEach.call(doc.querySelectorAll('canvas'), function (c) { if (c.width && c.height && c.offsetParent !== null) { T.nombre++; T.megapixels += c.width * c.height / 1e6; } }); });
    T.megapixels = Math.round(T.megapixels * 10) / 10; return T;
  }
  function animationsCoupees() {
    var n = 0; if (!doc || !doc.styleSheets) return 0;
    function parcourir(regles) {
      for (var i = 0; regles && i < regles.length; i++) {
        var r = regles[i], cond = r.conditionText || (r.media && r.media.mediaText) || '';
        if (/prefers-reduced-motion\s*:\s*reduce/.test(cond)) n++;
        else if (r.cssRules && !r.selectorText) parcourir(r.cssRules);
      }
    }
    for (var s = 0; s < doc.styleSheets.length; s++) essaye(function () { parcourir(doc.styleSheets[s].cssRules); });   /* une feuille d'une autre origine ne se lit pas */
    return n;
  }
  function constat(liste, gravite, id, texte, action) { var c = { gravite: gravite, id: id, texte: texte }; if (action) c.action = action; liste.push(c); }
  function observer(opts) {
    compteurs.observer++; opts = opts || {};
    var type = typePage(opts), jeu = type === 'jeu', K = [], C = global.KwFX_COEUR;
    var O = { quand: maintenant(), page: essaye(function () { return global.location.pathname; }, '') || '', type: type, horsNavigateur: !doc, constats: K };
    var e = C && C.etat ? essaye(function () { return C.etat(); }, null) : null;
    O.coeur = e ? { version: e.version, complet: e.complet, manquants: e.manquants, appels: {} } : null;
    if (e) e.socle.concat(e.options).forEach(function (m) { if (m.present && m.global) O.coeur.appels[m.id] = m.appels; });
    O.moteur = !!global.KwFX;
    O.erreurs = sondes.erreurs.slice(-5); O.voix = sondes.voix;
    if (doc) { O.ecran = regarderEcran(); O.toiles = regarderToiles(); O.animationsCoupees = animationsCoupees(); }
    if (!O.moteur) constat(K, 'moyen', 'moteur', 'Le moteur KwFX (kwelafe-fx.js) n\'est pas chargé sur cette page.');
    if (!e) constat(K, jeu ? 'grave' : 'info', 'coeur', 'Le Cœur KwFX n\'est pas chargé : ajouter <script src="kwelafe-fx-coeur.js" data-kw-socle></script> après le moteur.');
    else if (!e.complet && jeu) constat(K, 'moyen', 'coeur-incomplet', 'Le socle du Cœur est incomplet' + (e.manquants.length ? ' : ' + e.manquants.join(', ') : '') + '. Relancer node outils/synchroniser-coeur.cjs --jeu <dossier>.');
    if (sondes.erreurs.length) constat(K, 'grave', 'erreurs', sondes.erreurs.length + ' erreur' + (sondes.erreurs.length > 1 ? 's' : '') + ' sur la page. La dernière : ' + sondes.erreurs[sondes.erreurs.length - 1].texte);
    if (sondes.voix) constat(K, 'grave', 'voix', 'La page a appelé la synthèse vocale ' + sondes.voix + ' fois : aucune voix dans les créations Kwélafé.');
    if (jeu && e) {
      var G = global.KwFX_GARDIENS, fiche = G && G.fiche ? essaye(function () { return G.fiche(); }, null) : null;
      if (!fiche) constat(K, 'info', 'gardiens', 'Aucune fiche Gardiens de l\'île déclarée à cet instant (KwFX_GARDIENS.declarer). Certains jeux la déclarent au premier niveau : observer de nouveau en cours de partie.');
      var drapeau = doc && essaye(function () { return doc.querySelector('[class*="drapeau"], [id*="drapeau"], [data-kw-drapeau]'); }, null);
      if (!drapeau && !(O.coeur.appels.drapeau > 0)) constat(K, 'moyen', 'drapeau', 'Le drapeau Lo Mahavéli n\'apparaît pas sur cet écran (KwFX_DRAPEAU). À vérifier dans le menu.');
      ['perf', 'plaisir', 'progression'].forEach(function (id) { if (O.coeur.appels[id] === 0) constat(K, 'info', 'inutilise-' + id, 'Le module ' + id + ' est chargé mais le jeu ne l\'a pas encore appelé.'); });
    }
    if (O.ecran) {
      if (O.ecran.chevauchements.length) constat(K, 'grave', 'chevauchement', O.ecran.chevauchements.length + ' chevauchement' + (O.ecran.chevauchements.length > 1 ? 's' : '') + ' en ' + O.ecran.orientation + ' : ' + O.ecran.chevauchements.slice(0, 3).join(' ; ') + '.');
      if (O.ecran.petites.length) constat(K, 'moyen', 'cibles-petites', O.ecran.petites.length + ' bouton' + (O.ecran.petites.length > 1 ? 's' : '') + ' de moins de 40 points : ' + O.ecran.petites.slice(0, 3).join(' ; ') + '.');
      if (O.ecran.bords.length) constat(K, 'info', 'bords', O.ecran.bords.length + ' bouton' + (O.ecran.bords.length > 1 ? 's' : '') + ' à moins de 10 points du bord : ' + O.ecran.bords.slice(0, 3).join(' ; ') + '. Dans un EPUB, cela fait tourner la page.');
      if (O.ecran.flottants.length) constat(K, 'info', 'flottants', O.ecran.flottants.length + ' bouton' + (O.ecran.flottants.length > 1 ? 's flottants passent' : ' flottant passe') + ' sur un autre bouton à cet endroit de la page : ' + O.ecran.flottants.slice(0, 2).join(' ; ') + '. À vérifier en faisant défiler.');
      constat(K, 'info', 'orientation', 'Écran regardé en ' + O.ecran.orientation + ' seulement (' + O.ecran.largeur + ' × ' + O.ecran.hauteur + ') : refaire l\'observation dans l\'autre sens.');
    }
    if (O.toiles && O.toiles.megapixels > 8) constat(K, 'moyen', 'toiles-lourdes', O.toiles.nombre + ' canevas pour ' + O.toiles.megapixels + ' millions de pixels : trop lourd pour un iPhone.', 'baisser-qualite');
    if (O.animationsCoupees) constat(K, 'moyen', 'animations', O.animationsCoupees + ' règle' + (O.animationsCoupees > 1 ? 's' : '') + ' CSS coupe' + (O.animationsCoupees > 1 ? 'nt' : '') + ' les animations avec « Réduire les animations » : elles ne bougeront pas sur les appareils de KWélafé.');
    if (doc && doc.body) {
      var txt = essaye(function () { return doc.body.innerText || doc.body.textContent || ''; }, ''), liens = essaye(function () { return doc.querySelector('a[href*="kwelafeproduction.com"]'); }, null);
      if (!liens && txt.indexOf('kwelafeproduction.com') < 0) constat(K, 'info', 'lien', 'Le lien kwelafeproduction.com n\'est pas visible sur cet écran.');
      if (/\u2014/.test(txt)) constat(K, 'info', 'tirets', 'Un tiret long est affiché : utiliser la ponctuation ordinaire.');
    }
    function finir(cad) {
      O.cadence = cad;
      if (cad) {
        if (cad.ips < 24) constat(K, 'grave', 'cadence', 'Cadence de ' + cad.ips + ' images par seconde sur cet appareil (95e centile : ' + cad.p95 + ' ms).', 'baisser-qualite');
        else if (cad.ips < 45) constat(K, 'moyen', 'cadence', 'Cadence de ' + cad.ips + ' images par seconde sur cet appareil (95e centile : ' + cad.p95 + ' ms).', 'baisser-qualite');
        if (cad.saccades > 2 && cad.ips >= 24) constat(K, 'moyen', 'saccades', cad.saccades + ' saccades de plus de 50 ms en ' + Math.round(cad.duree / 100) / 10 + ' s.');
      }
      var ordre = { grave: 0, moyen: 1, info: 2 }; K.sort(function (a, b) { return ordre[a.gravite] - ordre[b.gravite]; });
      O.resume = { graves: K.filter(function (c) { return c.gravite === 'grave'; }).length, moyens: K.filter(function (c) { return c.gravite === 'moyen'; }).length, infos: K.filter(function (c) { return c.gravite === 'info'; }).length };
      O.honnetete = 'Lecture de la page sur cet appareil, à cet instant et dans cette orientation. Ce n\'est ni une note de jeu ni une mesure sur iPhone ou iPad.';
      derniereObservation = O;
      if (!opts.silencieux) noter('observation', O.resume.graves + ' constat(s) grave(s), ' + O.resume.moyens + ' moyen(s)' + (cad ? ', ' + cad.ips + ' i/s' : '') + '.');
      return O;
    }
    if (opts.cadence === false || !doc) return Promise.resolve(finir(null));
    return mesurerCadence(opts.duree || 1500).then(finir);
  }

  /* ---------- Décider et agir ---------- */
  var CONSEILS = {
    coeur: 'Poser la balise du Cœur après le moteur, puis node outils/synchroniser-coeur.cjs --jeu <dossier>.',
    erreurs: 'Ouvrir KwFX_AGENT.observer() dans la console : les cinq dernières erreurs sont dans « erreurs ». Corriger avant tout le reste.',
    voix: 'Retirer tout appel à speechSynthesis et tout fichier de voix.',
    chevauchement: 'Déplacer ou réduire les éléments cités, puis refaire les captures en paysage et en portrait.',
    'cibles-petites': 'Agrandir les boutons cités à 44 points au moins.',
    gardiens: 'Écrire la fiche à 5 questions et 6 piliers, puis KwFX_GARDIENS.declarer(fiche).',
    drapeau: 'Appeler KwFX_DRAPEAU dans le menu du jeu.',
    animations: 'Retirer les règles @media (prefers-reduced-motion: reduce) qui coupent les animations.',
    saccades: 'Chercher les créations d\'objets pendant le jeu (pools de KwFX Perf) et les images décodées en cours de partie.'
  };
  function decider(o) {
    compteurs.decider++; o = o || derniereObservation; if (!o) return [];
    var A = [], vuAuto = false;
    o.constats.forEach(function (c) {
      if (c.gravite === 'info') return;
      if (c.action === 'baisser-qualite') {
        if (vuAuto) return; vuAuto = true;
        A.push({ id: 'baisser-qualite', auto: true, gravite: c.gravite, pourquoi: c.texte, texte: 'Baisser la qualité d\'un cran, puis mesurer de nouveau.' });
      } else A.push({ id: c.id, auto: false, gravite: c.gravite, pourquoi: c.texte, texte: CONSEILS[c.id] || 'À corriger à la main.' });
    });
    if (!vuAuto && qualite.avant !== null && o.cadence && o.cadence.ips >= 55 && o.cadence.saccades === 0)
      A.push({ id: 'remonter-qualite', auto: true, gravite: 'info', pourquoi: 'La cadence est revenue à ' + o.cadence.ips + ' images par seconde.', texte: 'Remonter la qualité d\'un cran.' });
    return A;
  }
  function niveauCourant() {
    if (qualite.niveau !== null) return qualite.niveau;
    var U = global.KwFX_UNREAL, p = U && U.echelles && U.echelles.profilAppareil ? essaye(function () { return U.echelles.profilAppareil(); }, null) : null;
    return p && typeof p.niveau === 'number' ? p.niveau : 3;
  }
  function poserQualite(n) {
    var effets = [], U = global.KwFX_UNREAL;
    if (typeof leviers.qualite === 'function') { essaye(function () { leviers.qualite(n); }); effets.push('levier du jeu'); }
    if (U && U.echelles && U.echelles.appliquer) { essaye(function () { U.echelles.appliquer(n); }); effets.push('échelle KwFX Unreal'); }
    if (doc) {
      essaye(function () { doc.documentElement.setAttribute('data-kw-agent-qualite', String(n)); });
      essaye(function () { doc.dispatchEvent(new global.CustomEvent('kwfx-agent-qualite', { detail: { niveau: n } })); });
      effets.push('événement kwfx-agent-qualite');
    }
    qualite.niveau = n; return effets;
  }
  function agir(actions, opts) {
    compteurs.agir++; opts = opts || {};
    var autonomie = opts.autonomie || reglages.autonomie, R = { autonomie: autonomie, appliquees: [], proposees: [] };
    (actions || []).forEach(function (a) {
      if (!a.auto || autonomie !== 'agir') { R.proposees.push(a); return; }
      var n = niveauCourant(), cible = a.id === 'baisser-qualite' ? n - 1 : a.id === 'remonter-qualite' ? n + 1 : null;
      if (cible === null || cible < 0 || cible > 4) { R.proposees.push(a); return; }
      qualite.avant = n;
      var effets = poserQualite(cible);
      R.appliquees.push({ id: a.id, de: n, a: cible, par: effets });
      noter('action', (a.id === 'baisser-qualite' ? 'Qualité baissée' : 'Qualité remontée') + ' de ' + n + ' à ' + cible + ' (' + effets.join(', ') + '). Raison : ' + a.pourquoi);
    });
    if (R.appliquees.length && typeof leviers.qualite !== 'function') R.limite = 'Le jeu n\'a pas confié de levier de qualité (KwFX_AGENT.confier) : le changement n\'a d\'effet que s\'il lit l\'échelle de KwFX Unreal ou l\'événement kwfx-agent-qualite.';
    return R;
  }
  function annuler() {
    if (qualite.avant === null) return false;
    var de = qualite.niveau; poserQualite(qualite.avant); noter('annulation', 'Qualité remise de ' + de + ' à ' + qualite.avant + '.'); qualite.avant = null; return true;
  }
  function cycle(opts) {
    compteurs.cycle++; opts = opts || {};
    return observer({ type: opts.type, duree: opts.duree, cadence: opts.cadence, silencieux: true }).then(function (o) {
      var actions = decider(o), r = agir(actions, opts), sortie = { observation: o, actions: actions, appliquees: r.appliquees, proposees: r.proposees, autonomie: r.autonomie, limite: r.limite || null, verification: null };
      if (!r.appliquees.length || !o.cadence) { noter('cycle', o.resume.graves + ' grave(s), ' + actions.length + ' action(s) proposée(s), aucune appliquée.'); return sortie; }
      return mesurerCadence(opts.duree || 1500).then(function (apres) {
        var v = { avant: o.cadence.ips, apres: apres ? apres.ips : null, verdict: 'non mesuré' };
        if (apres) {
          v.verdict = apres.ips > o.cadence.ips * 1.08 ? 'mieux' : apres.ips < o.cadence.ips * 0.92 ? 'pire' : 'pareil';
          if (v.verdict === 'pire' && r.appliquees[0].id === 'baisser-qualite') { annuler(); v.annule = true; }
        }
        sortie.verification = v;
        noter('cycle', 'Action appliquée, cadence de ' + v.avant + ' à ' + (v.apres === null ? '?' : v.apres) + ' i/s : ' + v.verdict + (v.annule ? ', annulée' : '') + '.');
        return sortie;
      });
    });
  }
  function veiller(opts) {
    opts = opts || {}; arreter();
    var s = Math.max(10, opts.chaque || 30);
    veille = { chaque: s, tours: 0, minuteur: global.setInterval(function () {
      if (doc && doc.hidden) return;
      veille.tours++; cycle({ autonomie: opts.autonomie, type: opts.type }).then(function (r) { if (typeof opts.quand === 'function') essaye(function () { opts.quand(r); }); });
    }, s * 1000) };
    noter('veille', 'Veille lancée, un cycle toutes les ' + s + ' s, autonomie « ' + (opts.autonomie || reglages.autonomie) + ' ».');
    return { chaque: s };
  }
  function arreter() { if (!veille) return false; global.clearInterval(veille.minuteur); veille = null; return true; }
  function confier(l) { Object.keys(l || {}).forEach(function (k) { if (typeof l[k] === 'function') leviers[k] = l[k]; }); return Object.keys(leviers); }
  function regler(r) { if (r && (r.autonomie === 'conseil' || r.autonomie === 'agir')) reglages.autonomie = r.autonomie; return { autonomie: reglages.autonomie }; }

  /* ---------- Demander : cerveau branché, sinon réponse locale ---------- */
  function contexte(question) {
    var m = reprendre(), P = global.KwFX_PROFESSEUR, rep = P && P.repondre ? essaye(function () { return P.repondre(question); }, null) : null, c = comprendre(question);
    return {
      agent: NOM + ' ' + VERSION, question: question,
      mission: m ? { titre: m.compris.titre || m.compris.texte, type: m.compris.type, etape: m.suivant() ? m.suivant().titre : 'finie', avancement: m.avancement() } : null,
      observation: derniereObservation ? { page: derniereObservation.page, constats: derniereObservation.constats.slice(0, 8), cadence: derniereObservation.cadence } : null,
      faits: rep && rep.trouve ? rep.faits.map(function (f) { return { texte: f.texte, niveau: f.niveau }; }) : [],
      aChercher: rep ? rep.aChercher || [] : [],
      savoirs: chercherSavoirs(question, 4),
      modules: c.modules.map(function (id) { var r = roleModule(id); return { id: id, role: r ? r.role : '', avertissement: r ? r.avertissement : null }; }),
      regles: (c.type === 'jeu' ? REGLES_JEU : REGLES_ATELIER).map(function (r) { return r.texte; }),
      lecons: lire().lecons.slice(-6).map(function (l) { return l.texte; })
    };
  }
  function reponseLocale(ctx) {
    var L = [];
    if (ctx.faits.length) { L.push('Ce que le professeur sait :'); ctx.faits.forEach(function (f) { L.push('  - ' + f.texte + (f.niveau !== 'source' ? ' (repère à faire valider)' : '')); }); }
    if (ctx.savoirs.length) { L.push('Ce que KwFX a déjà appris :'); ctx.savoirs.forEach(function (s) { L.push('  - ' + s.sujet + ' : ' + s.resume); }); }
    if (ctx.modules.length) { L.push('Modules du Cœur qui peuvent servir :'); ctx.modules.forEach(function (m) { L.push('  - ' + m.id + (m.role ? ' : ' + m.role : '') + (m.avertissement ? ' Attention : ' + m.avertissement : '')); }); }
    if (ctx.lecons.length && (ctx.faits.length || ctx.savoirs.length || ctx.modules.length)) { L.push('Leçons retenues :'); ctx.lecons.slice(-3).forEach(function (l) { L.push('  - ' + l); }); }
    if (!L.length) {
      L.push('Je n\'ai rien sur cette question dans le cœur de KwFX et je ne veux pas deviner.');
      if (ctx.aChercher.length) L.push('Où chercher : ' + ctx.aChercher.join(', ') + '.');
      L.push('Je raisonne avec des règles écrites : pour une vraie réponse en langage libre, il faut me brancher un cerveau (KwFX_AGENT.brancherCerveau).');
    }
    return L.join('\n');
  }
  function demander(question) {
    compteurs.demander++;
    var ctx = contexte(String(question || '')), local = function (raison) { return { par: 'local', reponse: reponseLocale(ctx), contexte: ctx, raison: raison || null }; };
    if (typeof cerveau !== 'function') return Promise.resolve(local());
    return new Promise(function (fin) {
      var clos = false, garde = setTimeout(function () { if (!clos) { clos = true; fin(local('Le cerveau n\'a pas répondu en 45 s.')); } }, 45000);
      Promise.resolve().then(function () { return cerveau(ctx.question, ctx); }).then(function (r) {
        if (clos) return; clos = true; clearTimeout(garde);
        var t = typeof r === 'string' ? r : r && (r.reponse || r.texte);
        fin(t ? { par: 'cerveau', reponse: String(t), contexte: ctx } : local('Le cerveau a rendu une réponse vide.'));
      }, function (err) { if (clos) return; clos = true; clearTimeout(garde); fin(local('Le cerveau a échoué : ' + (err && err.message || err))); });
    });
  }
  function brancherCerveau(f) { cerveau = typeof f === 'function' ? f : null; noter('cerveau', cerveau ? 'Un cerveau a été branché par la page.' : 'Cerveau débranché.'); return !!cerveau; }

  /* ---------- Mémoire de l'agent ---------- */
  function retenir(texte, extra) { var t = String(texte || '').trim(); if (!t) return null; var l = { t: maintenant(), texte: t, jeu: extra && extra.jeu || '' }; lire().lecons.push(l); ecrire(); return l; }
  function lecons() { return lire().lecons.slice(); }
  function journal(n) { var j = lire().journal; return n ? j.slice(-n) : j.slice(); }
  function exporter() {
    var m = lire(), L = ['MÉMOIRE DE L\'AGENT KwFX (' + new Date(maintenant()).toISOString().slice(0, 10) + ')', '', 'LEÇONS (à faire entrer dans le Cœur et dans la mémoire d\'iakwfx)'];
    m.lecons.forEach(function (l) { L.push('  - ' + l.texte + (l.jeu ? ' [' + l.jeu + ']' : '')); });
    L.push(''); L.push('MISSIONS'); m.missions.forEach(function (M) { var a = poignee(M).avancement(); L.push('  - ' + (M.compris.titre || M.compris.texte) + ' : ' + a.faites + '/' + a.total); });
    L.push(''); L.push('JOURNAL (' + m.journal.length + ' lignes)'); m.journal.slice(-30).forEach(function (j) { L.push('  ' + new Date(j.t).toISOString().slice(0, 16).replace('T', ' ') + '  ' + j.type + '  ' + j.texte); });
    return L.join('\n');
  }
  function oublier() { vive = { journal: [], lecons: [], missions: [], essais: {} }; essaye(function () { if (global.localStorage) global.localStorage.removeItem(CLE); }); return true; }

  /* ---------- Comparer : les genres de jeu, leurs références et leurs repères de jouabilité ----------
     Les fourchettes sont des REPÈRES DE CONCEPTION écrits ici, pas des mesures relevées dans les jeux cités : elles se discutent et se corrigent.
     reussite : part des niveaux réussis ; premiereAction : secondes avant le premier geste ; actionsMin : gestes par minute ;
     echecsSuite : échecs d'affilée tolérés ; dureeNiveau : secondes par niveau. */
  var GENRES = [
    { id: 'match3', nom: 'Match-3', mots: /match-?3|aligner trois|alignement|krush|cascade pei/, references: ['Candy Crush Saga', 'Royal Match', 'Bejeweled'], kwelafe: ['koup-koup-fruits-pei'],
      cibles: { reussite: [0.6, 0.85], premiereAction: 6, actionsMin: [12, 40], echecsSuite: 3, dureeNiveau: [60, 180] },
      pratiques: ['Un coup possible est montré après quelques secondes sans geste.', 'Les cascades s\'enchaînent toutes seules et grossissent le retour visuel.', 'L\'objectif du niveau reste visible en permanence.', 'Un niveau perdu de peu propose de rejouer tout de suite, sans pression.'] },
    { id: 'memory', nom: 'Memory et paires', mots: /memory|paires|retourner des cartes/, references: ['Memory (jeu de société)', 'Concentration'], kwelafe: ['memory-faune-pei'],
      cibles: { reussite: [0.75, 0.95], premiereAction: 4, actionsMin: [15, 45], echecsSuite: 2, dureeNiveau: [30, 150] },
      pratiques: ['Le nombre de cartes monte doucement.', 'Chaque paire trouvée apprend quelque chose (fiche courte).', 'Les cartes restent visibles assez longtemps pour les plus jeunes.', 'Pas de limite de temps par défaut.'] },
    { id: 'quiz', nom: 'Quiz et questions', mots: /quiz|question|devinette|sirandane|pourquoi|pou kwe/, references: ['Trivial Pursuit', 'Kahoot!', 'QuizUp'], kwelafe: ['pourquoi-enfants', 'sirandanes-en-duel', 'volcan-alerte', 'frise-ile'],
      cibles: { reussite: [0.65, 0.85], premiereAction: 8, actionsMin: [4, 15], echecsSuite: 3, dureeNiveau: [10, 45] },
      pratiques: ['La bonne réponse est expliquée après chaque question, juste ou fausse.', 'Les questions ratées reviennent plus tard.', 'Trois ou quatre réponses, jamais de piège de formulation.', 'Les séries de bonnes réponses sont fêtées, les erreurs ne sont pas punies.'] },
    { id: 'plateforme', nom: 'Plateforme', mots: /plateforme|rayman|sauter|sauts|ti zan/, references: ['Rayman Legends', 'Super Mario Bros.', 'Celeste'], kwelafe: ['ti-zan-pei', 'bond-de-tangue', 'marelle-pei'],
      cibles: { reussite: [0.5, 0.8], premiereAction: 3, actionsMin: [30, 120], echecsSuite: 5, dureeNiveau: [45, 180] },
      pratiques: ['Le saut tolère un léger retard après le bord et garde en mémoire un appui trop tôt.', 'Points de reprise rapprochés, retour en jeu en moins de deux secondes.', 'Chaque monde apporte une idée nouvelle, d\'abord sans danger.', 'La caméra regarde un peu en avant du personnage.'] },
    { id: 'course', nom: 'Course sans fin', mots: /course|runner|sans fin|courir|maido run|tang i kour|goni/, references: ['Subway Surfers', 'Temple Run', 'Alto\'s Adventure'], kwelafe: ['course-goni', 'canyoning-trou-de-fer'],
      cibles: { reussite: [0.4, 0.75], premiereAction: 2, actionsMin: [20, 90], echecsSuite: 6, dureeNiveau: [30, 150] },
      pratiques: ['Rejouer en un seul geste.', 'La vitesse monte par paliers, avec des moments de repos.', 'Trois couloirs ou gestes simples, lisibles au pouce.', 'Des missions courtes donnent un but à chaque course.'] },
    { id: 'gestion', nom: 'Gestion et ferme', mots: /gestion|ferme|potager|champ|usine|gare|marche forain|plantation|recolte|elevage|port de peche|prefecture|trafic/, references: ['Hay Day', 'Stardew Valley', 'Township', 'Mini Metro'], kwelafe: ['ferme-pei', 'ferme-des-ecoles', 'marche-forain', 'port-de-peche-pei', 'prefecture-pei', 'regulateur-de-trafic', 'petit-train-lontan'],
      cibles: { reussite: [0.7, 0.95], premiereAction: 8, actionsMin: [8, 30], echecsSuite: 2, dureeNiveau: [90, 400] },
      pratiques: ['Un seul but à l\'écran, les suivants s\'ouvrent par paliers.', 'Chaque action donne un résultat visible en moins d\'une minute.', 'Rien ne se perd quand on quitte le jeu.', 'Jamais d\'attente vendue ni de minuteur qui culpabilise.'] },
    { id: 'fusion', nom: 'Fusion', mots: /fusion|merge|2048/, references: ['2048', 'Merge Mansion', 'Suika Game'], kwelafe: ['fusion-pei'],
      cibles: { reussite: [0.6, 0.9], premiereAction: 4, actionsMin: [15, 50], echecsSuite: 3, dureeNiveau: [60, 300] },
      pratiques: ['La chaîne des objets est visible : on sait ce qu\'on va obtenir.', 'Une fusion se lit d\'un coup d\'œil (taille, couleur, son).', 'Le plateau ne se bloque jamais sans issue.', 'Les objets rares arrivent assez tôt pour donner envie.'] },
    { id: 'chaine', nom: 'Billes en chaîne', mots: /billes en chaine|luxor|zuma|kanett/, references: ['Zuma', 'Luxor'], kwelafe: ['kanett-communes', 'kanett'],
      cibles: { reussite: [0.55, 0.85], premiereAction: 3, actionsMin: [25, 70], echecsSuite: 3, dureeNiveau: [60, 200] },
      pratiques: ['La visée montre où la bille va tomber.', 'La chaîne ralentit quand elle approche de la fin.', 'Les combos repoussent la chaîne.', 'On voit toujours la bille suivante.'] },
    { id: 'visee', nom: 'Visée et lancer', mots: /visee|viser|fleche|lancer|canon|fronde|tir /, references: ['Angry Birds', 'Bubble Shooter', 'Archero'], kwelafe: ['flech-pei', 'la-mok', 'osselets-pei'],
      cibles: { reussite: [0.55, 0.85], premiereAction: 4, actionsMin: [8, 35], echecsSuite: 3, dureeNiveau: [30, 150] },
      pratiques: ['La trajectoire est dessinée pendant la visée.', 'On vise en glissant, on lâche pour tirer.', 'Chaque tir raté apprend quelque chose (trace du tir précédent).', 'Rien de vivant n\'est blessé : on vise des cibles, pas des animaux.'] },
    { id: 'peche', nom: 'Pêche', mots: /peche|pecher|poisson|bichique|lagon/, references: ['Fishing Clash', 'Ridiculous Fishing', 'la pêche d\'Animal Crossing'], kwelafe: ['peche-riviere', 'banc-du-lagon', 'gardien-du-lagon'],
      cibles: { reussite: [0.6, 0.9], premiereAction: 5, actionsMin: [6, 30], echecsSuite: 3, dureeNiveau: [30, 180] },
      pratiques: ['L\'attente est courte et le décor vit pendant ce temps.', 'La touche se sent : flotteur, son, vibration du fil.', 'Chaque espèce a sa fiche et son milieu réel.', 'Les tailles et les périodes de pêche réelles sont respectées et expliquées.'] },
    { id: 'societe', nom: 'Jeu de société', mots: /jeu de l'oie|oie |7 familles|sept familles|jeu de societe|jeu de plateau|lancer de des|jeu de cartes/, references: ['Jeu de l\'oie', '7 familles', 'Ludo'], kwelafe: ['jeu-de-l-oie-reunion', 'oie-tour-de-l-ile', 'sept-familles-pei'],
      cibles: { reussite: [0.5, 0.9], premiereAction: 5, actionsMin: [4, 20], echecsSuite: 4, dureeNiveau: [120, 600] },
      pratiques: ['Les tours des adversaires passent vite.', 'Le dé ou la pioche se manipulent pour de vrai (lancer, retourner).', 'Les règles s\'apprennent en jouant, une à la fois.', 'Une partie courte existe toujours.'] },
    { id: 'exploration', nom: 'Exploration et vol', mots: /exploration|explorer|vol |voler|vue du ciel|paille-en-queue|papangue|coursier|balade|carte de l'ile/, references: ['Alba: A Wildlife Adventure', 'A Short Hike', 'Flower'], kwelafe: ['paille-en-queue', 'letchi-express', 'facteur-de-mafate', 'kar-pei-tour-3d', 'il-etait-une-fois-l-ile'],
      cibles: { reussite: [0.7, 0.98], premiereAction: 5, actionsMin: [10, 60], echecsSuite: 2, dureeNiveau: [60, 400] },
      pratiques: ['Il y a toujours quelque chose à voir ou à ramasser à moins de vingt secondes.', 'Un repère doux montre la direction du but, sans flèche criarde.', 'On ne peut pas vraiment perdre : on se repose et on repart.', 'Un carnet garde ce qui a été découvert.'] },
    { id: 'atelier-geste', nom: 'Gestes et savoir-faire', mots: /couper|tresser|moudre|piler|laver|cuisine|recette|savoir-faire|coupe de la canne|moulin|lavoir|vacoa/, references: ['Cooking Mama', 'Overcooked', 'Assemble with Care'], kwelafe: ['coupe-canne', 'moulin-a-mais', 'cafe-a-la-gregue', 'tresse-de-vacoa', 'lavoir-riviere', 'pilon-et-van'],
      cibles: { reussite: [0.7, 0.95], premiereAction: 5, actionsMin: [15, 60], echecsSuite: 2, dureeNiveau: [30, 200] },
      pratiques: ['Le geste à l\'écran ressemble au vrai geste (tourner, frotter, glisser).', 'Chaque étape du savoir-faire est nommée et expliquée.', 'La matière réagit au geste (son, éclats, couleur).', 'On peut refaire une étape sans tout recommencer.'] },
    { id: 'protection', nom: 'Protéger et sauver', mots: /proteger|sauver|petrel|tuit-tuit|baleine|reconquete|envahissant|defrich|cyclone|gardien|secours/, references: ['Alba: A Wildlife Adventure', 'Terra Nil', 'Plants vs. Zombies (rythme de défense)'], kwelafe: ['petrels-en-detresse', 'operation-tuit-tuit', 'baleines-de-l-hiver', 'reconquete-pei', 'defrichage-pei', 'cyclone-alerte', 'la-grande-reconquete'],
      cibles: { reussite: [0.6, 0.9], premiereAction: 5, actionsMin: [10, 50], echecsSuite: 3, dureeNiveau: [60, 240] },
      pratiques: ['Le joueur a toujours le pouvoir d\'agir : aucune menace sans réponse possible.', 'On voit le résultat de la protection (l\'animal revient, la forêt repousse).', 'Les gestes du jeu sont les vrais gestes de protection.', 'Le bilan dit ce qui a été protégé, pas ce qui a été perdu.'] }
  ];
  function genre(id) { for (var i = 0; i < GENRES.length; i++) if (GENRES[i].id === id) return GENRES[i]; return null; }
  function genreDe(texte) {
    var n = ' ' + norm(texte) + ' ', mieux = null, score = 0;
    GENRES.forEach(function (g) { var m = n.match(new RegExp(g.mots.source, 'g')); if (m && m.length > score) { score = m.length; mieux = g; } });
    return mieux ? mieux.id : null;
  }
  function genres() { return GENRES.map(function (g) { return { id: g.id, nom: g.nom, references: g.references.slice(), kwelafe: g.kwelafe.slice() }; }); }
  function comparer(quoi, mesures) {
    compteurs.comparer++;
    var g = genre(quoi) || genre(genreDe(quoi));
    if (!g) return { trouve: false, message: 'Je ne reconnais pas le genre de ce jeu et je ne veux pas deviner. Genres connus : ' + GENRES.map(function (x) { return x.nom; }).join(', ') + '.', genres: genres() };
    var R = { trouve: true, genre: g.id, nom: g.nom, references: g.references.slice(), kwelafe: g.kwelafe.slice(), cibles: JSON.parse(JSON.stringify(g.cibles)), pratiques: g.pratiques.slice(),
      aFaire: ['Jouer dix minutes à deux jeux de référence et à un jeu Kwélafé du même genre, noter ce qui rend le premier geste évident.', 'Relever pour chacun : secondes avant le premier geste, durée d\'un niveau, ce qui se passe après un échec.', 'Reprendre ce qui marche ailleurs, jamais les achats cachés, les minuteurs ni la pression.'],
      honnetete: 'Les jeux cités sont des références du genre. Les fourchettes sont des repères de conception écrits dans le module, pas des mesures relevées dans ces jeux : à confirmer en y jouant.' };
    if (mesures) R.jugement = juger(g, mesures);
    return R;
  }
  /* Note de jouabilité : l'écart entre ce qui est mesuré dans le jeu et les repères du genre. Ce n'est pas la satisfaction du Maître de jeu. */
  var POIDS = { reussite: 30, echecsSuite: 20, dureeNiveau: 20, premiereAction: 15, actionsMin: 15 };
  function juger(g, m) {
    var c = g.cibles, ecarts = [], perdu = 0, pese = 0;
    function plage(cle, v, lo, hi, bas, haut) {
      if (typeof v !== 'number' || !isFinite(v)) return;
      pese += POIDS[cle];
      if (v >= lo && v <= hi) return;
      var manque = v < lo ? (lo - v) / (lo || 1) : (v - hi) / (hi || 1), p = Math.min(1, manque * 2) * POIDS[cle]; perdu += p;
      ecarts.push({ mesure: cle, valeur: Math.round(v * 100) / 100, cible: lo === -Infinity ? 'au plus ' + hi : lo + ' à ' + hi, sens: v < lo ? 'trop bas' : 'trop haut', perte: Math.round(p), conseil: v < lo ? bas : haut });
    }
    plage('reussite', m.reussite, c.reussite[0], c.reussite[1], 'Le jeu est trop dur pour ce genre : baisser la difficulté, donner un indice plus tôt.', 'Le jeu est trop facile pour ce genre : monter la difficulté ou ajouter une contrainte.');
    plage('premiereAction', m.premiereAction, -Infinity, c.premiereAction, '', 'Le premier geste tarde : écran titre plus court, doigt qui montre, un seul but.');
    plage('actionsMin', m.actionsMin, c.actionsMin[0], c.actionsMin[1], 'Le joueur agit peu : raccourcir les attentes et les animations bloquantes.', 'Le jeu demande trop de gestes à la minute : ralentir ou regrouper les gestes.');
    plage('echecsSuite', m.echecsSuite, -Infinity, c.echecsSuite, '', 'Trop d\'échecs d\'affilée : après deux échecs, aider (indice, niveau adouci), sans le dire comme une punition.');
    plage('dureeNiveau', m.dureeNiveau, c.dureeNiveau[0], c.dureeNiveau[1], 'Les niveaux sont trop courts pour ce genre : plus de matière par niveau.', 'Les niveaux sont trop longs pour ce genre : les couper en deux.');
    var note = pese ? Math.round((1 - perdu / pese) * 100) : null;
    ecarts.sort(function (a, b) { return b.perte - a.perte; });
    return { note: note, sur: 100, mesuresPrises: pese ? Object.keys(POIDS).filter(function (k) { return typeof m[k] === 'number' && isFinite(m[k]); }) : [], complet: pese === 100, ecarts: ecarts,
      honnetete: 'Note de jouabilité : écart aux repères du genre sur ' + pese + ' points pesés. Ce n\'est pas la satisfaction du Maître de jeu d\'iakwfx.' };
  }

  /* ---------- Séance : ce que le jeu raconte à l'agent pendant qu'on joue ---------- */
  function cleConfig(c) { var k = Object.keys(c || {}).sort(), o = {}; k.forEach(function (x) { o[x] = c[x]; }); return JSON.stringify(o); }
  function essaisDe(jeu) { var m = lire(); m.essais = m.essais || {}; return m.essais[jeu] = m.essais[jeu] || []; }
  function seance(opts) {
    compteurs.seance++; opts = opts || {};
    var t0 = maintenant(), s = { actions: 0, premiere: null, reussites: 0, echecs: 0, suite: 0, pireSuite: 0, debut: null, durees: [], abandon: false, finie: false };
    var g = genre(opts.genre) || genre(genreDe(opts.genre || opts.jeu || ''));
    function signal(type) {
      var t = maintenant();
      if (type === 'action') { s.actions++; if (s.premiere === null) s.premiere = (t - t0) / 1000; }
      else if (type === 'debut') s.debut = t;
      else if (type === 'reussite' || type === 'echec') {
        if (type === 'reussite') { s.reussites++; s.suite = 0; } else { s.echecs++; s.suite++; if (s.suite > s.pireSuite) s.pireSuite = s.suite; }
        if (s.debut !== null) { s.durees.push((t - s.debut) / 1000); s.debut = null; }
      } else if (type === 'abandon') s.abandon = true;
      return H;
    }
    function mesures() {
      var min = (maintenant() - t0) / 60000, n = s.reussites + s.echecs, d = s.durees.slice().sort(function (a, b) { return a - b; });
      return { reussite: n >= 3 ? s.reussites / n : null, premiereAction: s.premiere, actionsMin: min > 0.25 && s.actions ? s.actions / min : null,
        echecsSuite: n >= 3 ? s.pireSuite : null, dureeNiveau: d.length ? d[Math.floor(d.length / 2)] : null, niveaux: n, minutes: Math.round(min * 10) / 10, abandon: s.abandon };
    }
    function bilan() { var m = mesures(); return { jeu: opts.jeu || '', genre: g ? g.id : null, config: opts.config || null, mesures: m, jugement: g ? juger(g, m) : null, message: g ? null : 'Genre inconnu : les mesures sont prises, mais sans repère pour les juger.' }; }
    function finir() {
      if (s.finie) return bilan(); s.finie = true;
      var b = bilan(), note = b.jugement ? b.jugement.note : null;
      if (opts.jeu && opts.config && note !== null && b.mesures.niveaux >= 3) {
        var E = essaisDe(opts.jeu), k = cleConfig(opts.config), e = null;
        E.forEach(function (x) { if (x.k === k) e = x; });
        if (!e) { e = { k: k, config: opts.config, n: 0, note: 0 }; E.push(e); }
        e.note = (e.note * e.n + note) / (e.n + 1); e.n++; e.t = maintenant();
        if (E.length > 60) E.splice(0, E.length - 60);
        ecrire();
      }
      noter('seance', 'Séance de ' + (opts.jeu || 'jeu') + ' : ' + b.mesures.niveaux + ' niveau(x) en ' + b.mesures.minutes + ' min' + (note !== null ? ', jouabilité ' + note + '/100' : ', trop peu de mesures pour une note') + '.');
      return b;
    }
    var H = { signal: signal, mesures: mesures, bilan: bilan, finir: finir, genre: g ? g.id : null };
    return H;
  }

  /* ---------- Optimiser : chercher la meilleure configuration, un réglage à la fois ---------- */
  function valeursDe(p) {
    if (p && p.valeurs) return p.valeurs.slice();
    var v = [], pas = p.pas || (p.max - p.min) / 4 || 1;
    for (var x = p.min; x <= p.max + 1e-9 && v.length < 41; x += pas) v.push(Math.round(x * 1e6) / 1e6);
    return v;
  }
  function departDe(parametres, depart) {
    var c = {}; Object.keys(parametres).forEach(function (k) {
      var v = valeursDe(parametres[k]);
      c[k] = depart && v.indexOf(depart[k]) >= 0 ? depart[k] : typeof parametres[k].defaut !== 'undefined' && v.indexOf(parametres[k].defaut) >= 0 ? parametres[k].defaut : v[Math.floor((v.length - 1) / 2)];
    });
    return c;
  }
  function voisins(parametres, c) {
    var V = []; Object.keys(parametres).forEach(function (k) {
      var v = valeursDe(parametres[k]), i = v.indexOf(c[k]);
      [i - 1, i + 1].forEach(function (j) { if (j >= 0 && j < v.length) { var n = {}; Object.keys(c).forEach(function (x) { n[x] = c[x]; }); n[k] = v[j]; V.push(n); } });
    });
    return V;
  }
  /* Recherche automatique : le jeu fournit mesurer(config) (un robot qui joue, une simulation, un banc d'essai) et l'agent grimpe, un réglage à la fois,
     jusqu'à ce qu'aucun voisin ne fasse mieux. Il rend la meilleure configuration ESSAYÉE : un sommet local, pas la preuve d'un optimum absolu. */
  function optimiser(opts) {
    compteurs.optimiser++; opts = opts || {};
    var P = opts.parametres || {}, budget = Math.max(1, opts.budget || 40), rep = Math.max(1, opts.repetitions || 1), seuil = typeof opts.seuil === 'number' ? opts.seuil : 1;
    if (!Object.keys(P).length || typeof opts.mesurer !== 'function') return Promise.resolve({ ok: false, message: 'Il me faut des paramètres et une fonction mesurer(config) qui rend une note (plus haut = mieux).' });
    var vus = {}, essais = [], faits = 0;
    function evaluer(c) {
      var k = cleConfig(c); if (k in vus) return Promise.resolve(vus[k]);
      if (faits >= budget) return Promise.resolve(null);
      faits++;
      var total = 0, i = 0;
      function un() {
        if (i >= rep) { var note = total / rep; vus[k] = note; essais.push({ config: c, note: Math.round(note * 100) / 100 }); return note; }
        i++;
        return Promise.resolve().then(function () { if (typeof opts.appliquer === 'function') opts.appliquer(c); return opts.mesurer(c); }).then(function (r) {
          var n = typeof r === 'number' ? r : r && typeof r.note === 'number' ? r.note : NaN; if (!isFinite(n)) throw new Error('mesurer(config) doit rendre un nombre'); total += n; return un();
        });
      }
      return Promise.resolve(un());
    }
    var courant = departDe(P, opts.depart), noteCourante = null, tours = 0, arret = 'sommet';
    function tour() {
      tours++;
      var V = voisins(P, courant), mieux = null, noteMieux = noteCourante, i = 0;
      function suivant() {
        if (i >= V.length) return null;
        var v = V[i++];
        return evaluer(v).then(function (n) { if (n === null) { arret = 'budget'; return null; } if (n > noteMieux + seuil) { noteMieux = n; mieux = v; } return suivant(); });
      }
      return Promise.resolve(suivant()).then(function () {
        if (mieux) { courant = mieux; noteCourante = noteMieux; if (arret !== 'budget' && tours < 200) return tour(); }
        return null;
      });
    }
    return evaluer(courant).then(function (n) { noteCourante = n; return tour(); }).then(function () {
      if (typeof opts.appliquer === 'function') essaye(function () { opts.appliquer(courant); });
      if (opts.jeu) { var E = essaisDe(opts.jeu); essais.forEach(function (e) { E.push({ k: cleConfig(e.config), config: e.config, n: rep, note: e.note, t: maintenant(), robot: true }); }); if (E.length > 60) E.splice(0, E.length - 60); ecrire(); }
      noter('optimisation', (opts.jeu || 'Jeu') + ' : ' + essais.length + ' configuration(s) essayée(s), meilleure note ' + Math.round(noteCourante * 100) / 100 + ' (' + cleConfig(courant) + '), arrêt : ' + (arret === 'budget' ? 'budget épuisé' : 'aucun voisin ne fait mieux') + '.');
      return { ok: true, meilleure: courant, note: Math.round(noteCourante * 100) / 100, essais: essais, tours: tours, arret: arret,
        honnetete: 'Meilleure configuration parmi les ' + essais.length + ' essayées, trouvée en changeant un réglage à la fois : un sommet local' + (arret === 'budget' ? ', et la recherche a été arrêtée par le budget' : '') + '. La note vaut ce que vaut la fonction mesurer fournie par le jeu.' };
    }, function (err) { return { ok: false, message: 'La mesure a échoué : ' + (err && err.message || err), essais: essais }; });
  }
  /* Recherche au fil des vraies parties : meilleure configuration connue pour ce jeu sur cet appareil, et la prochaine à essayer. */
  function meilleure(jeu) {
    var E = essaisDe(jeu).filter(function (e) { return e.n > 0; }); if (!E.length) return null;
    var m = E[0]; E.forEach(function (e) { if (e.note > m.note) m = e; });
    return { config: m.config, note: Math.round(m.note * 10) / 10, parties: m.n, essayees: E.length };
  }
  function prochaine(jeu, parametres, depart) {
    var m = meilleure(jeu);
    if (!m) return { config: departDe(parametres, depart), raison: 'Première partie : configuration de départ.', figee: false };
    var E = essaisDe(jeu), deja = {}; E.forEach(function (e) { deja[e.k] = e; });
    var base = departDe(parametres, m.config), V = voisins(parametres, base).filter(function (v) { return !deja[cleConfig(v)]; });
    if (!deja[cleConfig(base)] || deja[cleConfig(base)].n < 2) return { config: base, raison: 'Confirmer la meilleure configuration connue (' + m.note + '/100) sur une partie de plus.', figee: false };
    if (V.length) return { config: V[0], raison: 'Essayer un réglage voisin de la meilleure configuration connue (' + m.note + '/100).', figee: false };
    return { config: base, raison: 'Tous les réglages voisins ont été essayés : la meilleure configuration connue (' + m.note + '/100) est gardée.', figee: true };
  }

  /* ---------- Garantir : le feu vert de l'agent, garant de l'image et de la qualité de Kwélafé Production ---------- */
  var MAISON = { nom: 'Kwélafé Production', site: 'kwelafeproduction.com', signature: 'Préserver aujourd\'hui ce que nous voulons transmettre demain.' };
  function garantir(opts) {
    compteurs.garantir++; opts = opts || {};
    return observer({ type: opts.type, cadence: opts.cadence, duree: opts.duree, silencieux: true }).then(function (o) {
      var jeu = o.type === 'jeu', B = [], R = [], P = global.KwFX_PROFESSEUR;
      o.constats.forEach(function (c) { if (c.gravite === 'grave') B.push(c.texte); else if (c.gravite === 'moyen') R.push(c.texte); });
      var texte = typeof opts.texte === 'string' ? opts.texte : doc && doc.body ? essaye(function () { return doc.body.innerText || ''; }, '') : '';
      if (texte && P && P.relire) {
        var rel = essaye(function () { return P.relire(texte.slice(0, 20000)); }, null);
        /* la pression bloque un jeu, ou un texte donné exprès ; sur une page d'outil, le texte de toute la page est seulement à relire */
        var ferme = jeu || typeof opts.texte === 'string';
        if (rel && rel.remarques) rel.remarques.forEach(function (r) { (/pression/.test(r) && ferme ? B : R).push('Texte' + (ferme ? '' : ' de la page, à relire') + ' : ' + r); });
      } else if (texte && /(depeche-toi|derniere chance|plus que \d+ (minutes|secondes))/.test(norm(texte))) B.push('Texte : ton qui met la pression.');
      if (!texte && !doc) R.push('Aucun texte fourni : l\'image de la maison n\'a pas pu être relue.');
      else if (texte.indexOf(MAISON.site) < 0 && !(doc && essaye(function () { return doc.querySelector('a[href*="kwelafeproduction.com"]'); }, null))) R.push('Le lien ' + MAISON.site + ' n\'apparaît pas sur cet écran.');
      if (jeu) {
        if (typeof opts.satisfaction === 'number') { if (opts.satisfaction < 100) B.push('Satisfaction du Maître de jeu à ' + opts.satisfaction + '/100 : un jeu Kwélafé ne sort qu\'à 100/100.'); }
        else R.push('Note du Maître de jeu d\'iakwfx non fournie (garantir({ satisfaction: 100 })).');
        var m = opts.jeu ? meilleure(opts.jeu) : null;
        if (m && m.note < 70) R.push('Jouabilité à ' + m.note + '/100 face aux repères du genre : poursuivre l\'optimisation.');
        else if (!m) R.push('Aucune mesure de jouabilité gardée pour ce jeu : il n\'a pas encore été comparé à son genre.');
      }
      var cap = opts.captures || {};
      if (!cap.paysage || !cap.portrait) R.push('Captures sans chevauchement non confirmées dans les deux sens (garantir({ captures: { paysage: true, portrait: true } })).');
      var V = { accord: B.length === 0, feu: B.length ? 'rouge' : R.length ? 'orange' : 'vert', bloquants: B, reserves: R, type: o.type, observation: o, maison: MAISON,
        message: B.length ? 'Feu rouge : ' + B.length + ' point(s) bloquant(s). Cela ne sort pas sous le nom de Kwélafé Production.' : R.length ? 'Feu orange : rien de bloquant, ' + R.length + ' réserve(s) à lever avant la mise en ligne.' : 'Feu vert : rien à redire sur cet écran.',
        honnetete: 'Le feu vert vaut pour l\'écran regardé, sur cet appareil et dans cette orientation. L\'agent ne juge ni la beauté d\'une image ni la justesse d\'un fait qu\'il ne connaît pas : le regard de KWélafé reste le dernier mot.' };
      noter('garantie', V.message);
      return V;
    });
  }

  /* ---------- Les deux écoutes passives du chargement ---------- */
  essaye(function () {
    if (!global.addEventListener) return;
    global.addEventListener('error', function (ev) { if (sondes.erreurs.length < 40) sondes.erreurs.push({ t: maintenant(), texte: String(ev && ev.message || 'erreur').slice(0, 160), ou: ev && ev.filename ? String(ev.filename).split('/').pop() + ':' + ev.lineno : '' }); });
    global.addEventListener('unhandledrejection', function (ev) { if (sondes.erreurs.length < 40) sondes.erreurs.push({ t: maintenant(), texte: ('Promesse rejetée : ' + String(ev && ev.reason && (ev.reason.message || ev.reason) || '')).slice(0, 160), ou: '' }); });
  });
  essaye(function () {
    var sy = global.speechSynthesis; if (!sy || typeof sy.speak !== 'function' || sy.__kwagent) return;
    var parler = sy.speak; sy.speak = function () { sondes.voix++; return parler.apply(sy, arguments); }; sy.__kwagent = true;
  });

  var SAVOIR = {
    sujet: 'agent-kwfx', version: VERSION, date: DATE, moduleNom: 'kwelafe-fx-agent.js', ou: 'module',
    resume: 'L\'agent du cœur de KwFX : il tient la boucle comprendre, planifier, observer, décider, agir, vérifier, retenir, en se servant des autres modules comme d\'outils. Il dresse le plan d\'un jeu ou d\'un atelier, regarde une page (cœur, règles de la maison, erreurs, cadence, chevauchements) et peut régler la qualité si le jeu lui confie le levier. Sa mission : optimiser chaque jeu en le comparant aux jeux du même genre, pousser jusqu\'à la meilleure configuration de jouabilité, et garantir l\'image et la qualité de Kwélafé Production.',
    regles: ['Avant de construire : KwFX_AGENT.mission(demande), puis suivre les étapes une par une et donner une preuve à chacune.', 'Avant de livrer : KwFX_AGENT.observer() en paysage puis en portrait, aucun constat grave.', 'L\'agent propose par défaut ; il n\'agit qu\'en autonomie « agir » et seulement sur la qualité, par un levier confié (KwFX_AGENT.confier).', 'Une action qui rend la cadence pire est annulée toute seule.', 'Un atelier ou un labo ne reçoit jamais les règles des jeux.', 'Tout jeu est comparé à son genre (KwFX_AGENT.comparer) et ses réglages sont poussés jusqu\'à la meilleure configuration essayée (optimiser, ou prochaine et seance au fil des parties).', 'Rien ne sort sans le feu vert de l\'agent (KwFX_AGENT.garantir) : il est garant de l\'image et de la qualité de Kwélafé Production.', 'Aucune voix, aucun minuteur, aucune récompense cachée.'],
    pieges: ['Sans cerveau branché, ce n\'est pas un modèle de langage : il ne comprend que les mots qu\'il connaît et dit quand il ne sait pas.', 'Ses constats ne sont pas une note de jeu : la satisfaction 100/100 reste celle du Maître de jeu d\'iakwfx.', 'La cadence mesurée est celle de l\'appareil qui ouvre la page : rien n\'est mesuré sur iPhone ni iPad tant que la page n\'y est pas ouverte.', 'Le contrôle des chevauchements ne voit que les boutons de l\'écran affiché, dans une seule orientation : les captures restent obligatoires.', 'Les fourchettes de jouabilité par genre sont des repères de conception, pas des mesures des jeux cités : à confirmer en y jouant.', 'La meilleure configuration est un sommet local parmi les configurations essayées, et elle vaut ce que vaut la mesure fournie par le jeu.', 'Aucune clé ni appel réseau dans le module : un cerveau ne vient que de la page.'],
    sources: ['documentation/KWFX-AGENT.md', 'En-tête de kwelafe-fx-agent.js']
  };
  function inscrire() {
    var S = global.KwFX_SAVOIRS;
    if (!S || typeof S.ajouter !== 'function' || (S.consulter && S.consulter('agent-kwfx'))) return false;
    S.ajouter(SAVOIR, API); return true;
  }
  function presenter() {
    return { nom: NOM, version: VERSION, role: 'L\'agent du cœur de KwFX : il mène un projet de la demande à la livraison, compare chaque jeu aux jeux du même genre, cherche sa meilleure configuration et garantit l\'image et la qualité de Kwélafé Production.',
      boucle: ['comprendre', 'planifier', 'observer', 'décider', 'agir', 'vérifier', 'retenir'],
      principes: ['Je me sers des autres modules, je ne refais pas leur travail.', 'Je propose d\'abord. Je n\'agis que si on me le permet, et je peux annuler.', 'Je ne devine pas : je dis ce que je ne sais pas.', 'Aucune voix, aucun minuteur, aucune récompense cachée.'],
      cerveau: typeof cerveau === 'function' ? 'branché par la page' : 'aucun : règles écrites et fiches du cœur', autonomie: reglages.autonomie };
  }

  var API = {
    version: VERSION, nom: NOM, presenter: presenter, outils: outils, comprendre: comprendre, mission: mission, missions: missions, reprendre: reprendre,
    observer: observer, decider: decider, agir: agir, annuler: annuler, cycle: cycle, veiller: veiller, arreter: arreter, confier: confier, regler: regler,
    genres: genres, comparer: comparer, seance: seance, optimiser: optimiser, meilleure: meilleure, prochaine: prochaine, garantir: garantir, MAISON: MAISON,
    demander: demander, brancherCerveau: brancherCerveau, retenir: retenir, lecons: lecons, journal: journal, exporter: exporter, oublier: oublier, inscrire: inscrire,
    savoir: SAVOIR, REGLES_JEU: REGLES_JEU, REGLES_ATELIER: REGLES_ATELIER,
    appels: function () { return JSON.parse(JSON.stringify(compteurs)); },
    utilise: function () { return compteurs.mission + compteurs.observer + compteurs.cycle + compteurs.seance + compteurs.optimiser + compteurs.garantir > 0; },
    etat: function () { return { autonomie: reglages.autonomie, cerveau: typeof cerveau === 'function', leviers: Object.keys(leviers), qualite: qualite.niveau, veille: veille ? { chaque: veille.chaque, tours: veille.tours } : null, erreurs: sondes.erreurs.length, voix: sondes.voix }; }
  };
  global.KwFX_AGENT = API;
  if (global.KwFX) global.KwFX.agent = API;
  inscrire();
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
