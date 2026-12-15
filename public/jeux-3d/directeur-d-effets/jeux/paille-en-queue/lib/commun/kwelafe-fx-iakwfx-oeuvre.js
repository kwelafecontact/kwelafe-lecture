/*!
 * iakwfx v5.0 « Maître d'œuvre » : l'agent qui mène un jeu Kwélafé du premier jour à la livraison
 * Kwélafé Production · kwelafeproduction.com
 *
 * Le Gardien juge, le Maître règle le plaisir, les Mécaniques ajoutent, l'Atelier fabrique. Le Maître d'œuvre est le chef de projet qui les coordonne :
 * il tient la fiche du jeu, fait la veille des mécaniques qui marchent dans le monde, bâtit le plan des niveaux (100 au minimum), le catalogue des
 * expériences (plus de 100), équilibre la difficulté par simulation, remplit et note le cahier des charges « Premium », puis ouvre ou ferme la porte de livraison.
 * Priorité numéro 1 : que le jeu soit irrésistible ET sain (jamais d'achat caché, de minuteur qui culpabilise, de pression, de voix).
 *
 * Marche avec ou sans le reste d'iakwfx (sans lui, les mesures « en direct » restent « à confirmer », jamais inventées) :
 *   const o = fx.iakwfx({ jeu: 'mon-jeu' }).oeuvre({ def: { signature: '…une phrase…', theme: '…', public: 'tous' } });
 *   o.chaine.tout();           // exécute toutes les étapes possibles (brief, veille, cahier, plan, expériences, équilibrage, son, playtest simulé…)
 *   o.texte();                 // le rapport complet ; o.cahier() : le cahier noté ; o.porte() : « prêt à sortir ? »
 *   KwFX.oeuvre.creer({ jeu, def })   // sans l'IA, par exemple dans Node (outils/tester-oeuvre.mjs)
 * Avec ?oeuvre=1 (ou localStorage kwfx-oeuvre = 1), tout se charge seul (Gardien, Maître, Mécaniques, puis le Maître d'œuvre) : voir docs/IAKWFX.md.
 */
(function (global) {
  'use strict';
  var KwFX = global.KwFX || (global.KwFX = {});
  if (KwFX.oeuvre) return;
  var IA = KwFX.iakwfx, doc = global.document, VERSION = '5.0';
  var SEUIL_MOYENNE = 9, SEUIL_LIGNE = 8, NIVEAUX_MIN = 100, EXPERIENCES_MIN = 100, HEURES_MIN = 20;

  /* ===================================================================== petits outils */
  function essaye(f, d) { try { return f(); } catch (e) { return d; } }
  function borne(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function arrondi(x, n) { var k = Math.pow(10, n == null ? 1 : n); return Math.round(x * k) / k; }
  function echapper(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function prng(graine) { var a = (graine >>> 0) || 1; return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function melanger(t, alea) { var c = t.slice(), i, j, x; for (i = c.length - 1; i > 0; i--) { j = Math.floor(alea() * (i + 1)); x = c[i]; c[i] = c[j]; c[j] = x; } return c; }
  function sigmoide(x) { return 1 / (1 + Math.exp(-x)); }
  function logit(p) { p = borne(p, 0.001, 0.999); return Math.log(p / (1 - p)); }
  function lire(cle, d) { try { var t = global.localStorage.getItem(cle); return t ? JSON.parse(t) : d; } catch (e) { return d; } }
  function ecrire(cle, v) { try { global.localStorage.setItem(cle, JSON.stringify(v)); } catch (e) { /* jamais bloquant */ } }
  function mediane(t) { if (!t.length) return 0; var c = t.slice().sort(function (a, b) { return a - b; }); return c[Math.floor(c.length / 2)]; }
  function catalogue() { var c = global.KwFX_IAKWFX_CATALOGUE; return c && c.jeux ? c.jeux : []; }
  function fiche(id) { var l = catalogue(), i; for (i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }

  /* ===================================================================== LA VEILLE : ce qui marche dans le monde (paraphrasé, jeux nommés) */
  /* drapeau = champ du catalogue des jeux qui dit si un jeu Kwélafé l'a déjà ; jeux = jeux de référence qui s'en servent (pour le test d'originalité) */
  var BIBLIO = [
    { id: 'reaction-en-chaine', famille: 'puzzle', nom: 'Réactions en chaîne', vuChez: 'Candy Crush, Bejeweled, Puzzle Quest', jeux: ['Candy Crush', 'Bejeweled'], gain: 3,
      pourquoi: 'Un geste simple qui en déclenche d\'autres : le joueur a l\'impression d\'avoir fait quelque chose de grand sans l\'avoir prévu.', adaptation: 'Un letchi qui tombe fait éclater une grappe, qui fait tomber les fruits voisins, jusqu\'à la pluie de pétales.' },
    { id: 'piece-speciale', famille: 'puzzle', nom: 'Pièce spéciale créée par un exploit', vuChez: 'Candy Crush (bonbons rayés, emballés), Toon Blast', jeux: ['Candy Crush'], gain: 3,
      pourquoi: 'Réussir un alignement long crée un outil puissant : on rêve de le refaire et on planifie ses coups.', adaptation: 'Cinq letchis alignés donnent un « letchi doré » qui nettoie toute une ligne.' },
    { id: 'objectifs-varies', famille: 'puzzle', nom: 'Des objectifs de niveau variés', vuChez: 'Candy Crush (score, gelée, ingrédients), Toon Blast', jeux: ['Candy Crush'], gain: 3, drapeau: 'objectifs',
      pourquoi: 'Changer le but d\'un niveau à l\'autre garde la même règle fraîche : on ne répète jamais tout à fait la même partie.', adaptation: 'Un niveau où l\'on sauve des tec-tec, un autre où l\'on protège la case de la lave, un autre où l\'on livre des commandes au marché.' },
    { id: 'commandes-a-livrer', famille: 'gestion', nom: 'Commandes à livrer', vuChez: 'Hay Day, Overcooked, Cooking Fever', jeux: ['Hay Day', 'Overcooked'], gain: 2, drapeau: 'ouvriers',
      pourquoi: 'Une liste de petites commandes donne des buts courts qui s\'enchaînent : « juste une de plus ».', adaptation: 'Le marché forain passe commande : rougail, samoussas, bonbons piment, avec ce qu\'on a récolté.' },
    { id: 'production-qui-attend', famille: 'idle', nom: 'Une production qui continue sans toi', vuChez: 'Hay Day, Cookie Clicker, AdVenture Capitalist', jeux: ['Hay Day', 'Cookie Clicker'], gain: 3,
      pourquoi: 'Retrouver une récolte prête donne une raison douce de revenir. Sain si rien ne se perd et si aucune attente ne se paie.', adaptation: 'La distillerie, la vanilleraie et les letchiers produisent pendant l\'absence ; la récolte attend, sans jamais pourrir.' },
    { id: 'choix-parmi-trois', famille: 'roguelike', nom: 'Choisir une récompense parmi trois', vuChez: 'Slay the Spire, Vampire Survivors, Hades, Balatro', jeux: ['Slay the Spire', 'Vampire Survivors', 'Hades', 'Balatro'], gain: 3,
      pourquoi: 'Chaque choix compte et change la suite de la partie : le joueur se sent auteur de sa partie et veut tester un autre choix.', adaptation: 'Trois remèdes de gramoun, trois outils lontan ou trois bénédictions de la nature : un seul à emporter.' },
    { id: 'synergies', famille: 'roguelike', nom: 'Synergies entre les objets', vuChez: 'Balatro, Slay the Spire, Hades', jeux: ['Balatro', 'Slay the Spire', 'Hades'], gain: 3,
      pourquoi: 'Deux objets qui se renforcent donnent le plaisir de « casser le jeu » à sa façon, et mille façons d\'y rejouer.', adaptation: 'Le géranium renforce la vanille, la pluie renforce la canne : des familles d\'objets qui se répondent.' },
    { id: 'partie-courte-rejouable', famille: 'roguelike', nom: 'Partie courte, relance immédiate', vuChez: 'Vampire Survivors, Crossy Road, Geometry Dash', jeux: ['Vampire Survivors', 'Crossy Road', 'Geometry Dash'], gain: 3,
      pourquoi: 'Quand perdre coûte une seconde, on recommence au lieu de quitter. Le bouton Rejouer est le plus important de l\'écran.', adaptation: 'Après une chute, le jeu relance en un toucher avec « Pa grav, ressaye ! », sans écran à traverser.' },
    { id: 'progression-meta', famille: 'roguelike', nom: 'Progression qui reste entre les parties', vuChez: 'Hades (miroir de la nuit), Rogue Legacy, Vampire Survivors', jeux: ['Hades', 'Vampire Survivors'], gain: 3, drapeau: 'maitrise',
      pourquoi: 'Même une partie perdue fait avancer quelque chose : jamais de temps perdu, donc jamais d\'amertume.', adaptation: 'Chaque partie rapporte de la graine, de l\'eau ou une médaille qui améliore la suivante.' },
    { id: 'risque-recompense', famille: 'arcade', nom: 'Risque contre récompense', vuChez: 'Subway Surfers, Crossy Road, Peggle', jeux: ['Subway Surfers', 'Crossy Road', 'Peggle'], gain: 2,
      pourquoi: 'Le joueur choisit : le chemin sûr ou le chemin risqué qui rapporte plus. Le choix donne du suspense.', adaptation: 'Passer près de la coulée pour attraper le letchi précieux, ou rester prudent sur le sentier.' },
    { id: 'rythme-sonore', famille: 'rythme', nom: 'Les gestes tombent sur le rythme', vuChez: 'Tetris Effect, Beat Saber, Alto\'s Odyssey', jeux: ['Tetris Effect', 'Beat Saber', 'Alto\'s Odyssey'], gain: 3,
      pourquoi: 'Quand les sons répondent en rythme, le joueur entre en transe douce : le temps disparaît.', adaptation: 'Ambiance de kayamb et de pluie sur tôle qui se synchronise avec les combos (bruitages seulement, jamais de voix).' },
    { id: 'echec-leger', famille: 'arcade', nom: 'Échec sans punition', vuChez: 'Celeste, Super Meat Boy, Geometry Dash', jeux: ['Celeste', 'Super Meat Boy', 'Geometry Dash'], gain: 3,
      pourquoi: 'Un échec rapide, léger et juste se vit comme un défi, pas comme une humiliation.', adaptation: 'Retour au dernier repère en une seconde, message doux, jamais de moquerie.' },
    { id: 'monde-qui-change', famille: 'cosy', nom: 'Un monde qui change (météo, heure, saisons)', vuChez: 'Alto\'s Odyssey, Stardew Valley, Animal Crossing', jeux: ['Alto\'s Odyssey', 'Stardew Valley', 'Animal Crossing'], gain: 3, drapeau: 'meteo',
      pourquoi: 'Le décor vivant donne l\'impression d\'un vrai lieu : on revient voir « comment il est aujourd\'hui ».', adaptation: 'Alizé, brume de Mafate, pluie d\'été, cyclone, jour et nuit, saison des letchis.' },
    { id: 'trois-petits-buts', famille: 'arcade', nom: 'Trois petits buts à la fois', vuChez: 'Alto\'s Odyssey, Subway Surfers (missions)', jeux: ['Alto\'s Odyssey', 'Subway Surfers'], gain: 2, drapeau: 'objectifs',
      pourquoi: 'Trois buts visibles donnent toujours une raison de continuer, même quand un autre est atteint.', adaptation: 'Trois défis du moment affichés doucement, renouvelés à mesure.' },
    { id: 'fusion', famille: 'puzzle', nom: 'Fusionner pour monter en rang', vuChez: '2048, Threes, Merge Dragons', jeux: ['2048', 'Threes', 'Merge Dragons'], gain: 2,
      pourquoi: 'Fusionner deux pièces identiques en une plus grande est un petit triomphe visible, facile à comprendre.', adaptation: 'Deux letchis font une grappe, deux grappes un panier, deux paniers une charrette de marché.' },
    { id: 'coffre-offert', famille: 'collection', nom: 'Un coffre de récompense offert', vuChez: 'Clash Royale (coffres), Brawl Stars', jeux: ['Clash Royale', 'Brawl Stars'], gain: 2,
      pourquoi: 'L\'ouverture d\'un coffre est une petite cérémonie. Sain seulement s\'il est gagné par le jeu et jamais acheté ni minuté pour culpabiliser.', adaptation: 'Panier du marché offert à la fin d\'un chapitre : rien à payer, rien à attendre.' },
    { id: 'album-collection', famille: 'collection', nom: 'Un album à compléter', vuChez: 'Pokémon, Stardew Valley (musée), Animal Crossing (musée)', jeux: ['Pokémon', 'Stardew Valley', 'Animal Crossing'], gain: 3, drapeau: 'album',
      pourquoi: 'Une collection de 7 à 12 pièces par page paraît atteignable ; les cases vides appellent à être remplies.', adaptation: 'Album péi : oiseaux, fleurs, fruits, objets lontan, avec une fiche vraie à chaque pièce.' },
    { id: 'carnet-decouvertes', famille: 'cosy', nom: 'Un carnet de découvertes', vuChez: 'Stardew Valley, Animal Crossing, Pokédex', jeux: ['Stardew Valley', 'Animal Crossing', 'Pokémon'], gain: 2, drapeau: 'collection',
      pourquoi: 'Savoir ce qu\'on a déjà vu et ce qui reste à voir donne un but d\'explorateur.', adaptation: 'Chaque clin d\'œil découvert s\'ajoute au carnet avec sa petite histoire vraie.' },
    { id: 'compagnon', famille: 'cosy', nom: 'Un compagnon qui évolue', vuChez: 'Tamagotchi, Pokémon, Alto\'s Odyssey (lémuriens)', jeux: ['Tamagotchi', 'Pokémon'], gain: 2,
      pourquoi: 'S\'attacher à un petit être qui grandit crée de la tendresse. Sans jamais le laisser dépérir par punition.', adaptation: 'Un paille-en-queue qui s\'envole plus haut à mesure qu\'on avance, sans jamais s\'affaiblir.' },
    { id: 'decor-personnalisable', famille: 'cosy', nom: 'Décorer son coin', vuChez: 'Animal Crossing, Hay Day, Stardew Valley', jeux: ['Animal Crossing', 'Hay Day', 'Stardew Valley'], gain: 2,
      pourquoi: 'Mettre sa marque sur un lieu crée de l\'attachement : c\'est « ma » kaz, « mon » jardin.', adaptation: 'Aménager sa kaz créole : varangue, jardin de plantes, lampe tempête, kayamb au mur.' },
    { id: 'secrets', famille: 'indie', nom: 'Des secrets cachés', vuChez: 'Celeste (fraises), Zelda, Hollow Knight', jeux: ['Celeste', 'Zelda', 'Hollow Knight'], gain: 2,
      pourquoi: 'Savoir qu\'il y a quelque chose de caché pousse à regarder partout et à raconter ses trouvailles.', adaptation: 'Un tec-tec caché, une fleur rare, une vieille photo de la kaz de gramoun dans chaque chapitre.' },
    { id: 'boss-a-motifs', famille: 'indie', nom: 'Un boss à motifs lisibles', vuChez: 'Hades, Celeste, Cuphead', jeux: ['Hades', 'Celeste', 'Cuphead'], gain: 3,
      pourquoi: 'Un boss dont on apprend les gestes donne la fierté de « l\'avoir compris », pas seulement de l\'avoir battu.', adaptation: 'La coulée de lave, le cyclone ou le géant de brume : un rythme qu\'on apprend et qu\'on domine.' },
    { id: 'mode-assistance', famille: 'indie', nom: 'Aide et défi au choix', vuChez: 'Celeste (mode assistance), Hades (mode dieux)', jeux: ['Celeste', 'Hades'], gain: 3, drapeau: 'modes',
      pourquoi: 'Chacun règle son niveau : personne n\'est exclu, personne ne s\'ennuie.', adaptation: '« Mi vé zoué trankil » et « Mi rode problèm », avec un réglage fin de la difficulté.' },
    { id: 'game-feel', famille: 'indie', nom: 'Le « jus » : chaque geste répond', vuChez: 'Vlambeer (Super Crate Box, Nuclear Throne), Jonasson et Purho', jeux: ['Super Crate Box', 'Nuclear Throne'], gain: 3,
      pourquoi: 'Secousse, éclat, son, arrêt de l\'image une fraction de seconde : le plaisir vient de la réponse, pas du score.', adaptation: 'Hit stop, lignes de vitesse, onomatopées « POKk ! » et « FIOUu !!! », étincelles de pétales.' },
    { id: 'quasi-reussite-honnete', famille: 'psychologie', nom: 'Le « presque » honnête', vuChez: 'Peggle, jeux de puzzle', jeux: ['Peggle'], gain: 2,
      pourquoi: 'Le « presque » donne envie de réessayer. À condition qu\'il soit vrai et jamais fabriqué.', adaptation: 'Message « Presque le record ! » seulement si le score en est à 85 % ou plus.' },
    { id: 'rendez-vous-du-jour', famille: 'mobile', nom: 'Un rendez-vous par jour', vuChez: 'Wordle, Spelling Bee', jeux: ['Wordle', 'Spelling Bee'], gain: 3, drapeau: 'defiDuJour',
      pourquoi: 'Un défi court, le même pour tous, crée une habitude sans lasser : on revient demain.', adaptation: 'Défi du jour réunionnais, avec un résultat à partager sans rien dévoiler.' },
    { id: 'saison-sans-pression', famille: 'mobile', nom: 'Du neuf qui suit le calendrier', vuChez: 'Hay Day, jeux à événements', jeux: ['Hay Day'], gain: 2,
      pourquoi: 'Un décor ou une récompense de saison renouvelle un jeu sans changer sa règle. À doser, sans manque.', adaptation: 'Saison des letchis, Dipavali, Cavadee, cyclone : un décor et un album de saison, jamais exclusif.' },
    { id: 'finale-spectaculaire', famille: 'psychologie', nom: 'Une fin de partie qui éblouit', vuChez: 'Peggle (finale), Tetris Effect', jeux: ['Peggle', 'Tetris Effect'], gain: 3,
      pourquoi: 'On retient surtout le sommet et la fin d\'une expérience : une fin éclatante efface les moments moyens.', adaptation: 'À la dernière réussite, feu d\'artifice de pétales, lumière du couchant, étoiles qui s\'envolent.' },
    { id: 'carte-du-monde', famille: 'mobile', nom: 'Une carte pour avancer', vuChez: 'Super Mario Bros. 3 et World, Candy Crush', jeux: ['Super Mario World', 'Candy Crush'], gain: 3,
      pourquoi: 'Voir son chemin sur une carte donne le sentiment de voyager et de voir ce qui reste.', adaptation: 'La carte de l\'île elle-même : on avance du lagon aux cirques, puis au volcan.' },
    { id: 'etoiles-par-niveau', famille: 'mobile', nom: 'Une à trois étoiles par niveau', vuChez: 'Angry Birds, Cut the Rope', jeux: ['Angry Birds', 'Cut the Rope'], gain: 3, drapeau: 'etoiles',
      pourquoi: 'Trois étoiles donnent envie de rejouer un niveau déjà réussi : la première est facile, la troisième demande de se dépasser.', adaptation: 'Étoiles-letchis : un, deux ou trois letchis dorés à la fin de chaque niveau.' },
    { id: 'personnages-histoires', famille: 'cosy', nom: 'Des personnages qui racontent', vuChez: 'Stardew Valley (habitants), Animal Crossing', jeux: ['Stardew Valley', 'Animal Crossing'], gain: 3,
      pourquoi: 'Des personnages qu\'on apprend à connaître ancrent le jeu dans l\'émotion, au-delà du score.', adaptation: 'Gramoun et marmay : un souvenir ou un proverbe vrai se dévoile quand on aide chacun.' },
    { id: 'mini-jeux-integres', famille: 'indie', nom: 'Des mini-jeux dans le jeu', vuChez: 'Zelda, Stardew Valley, Mario Party', jeux: ['Zelda', 'Stardew Valley', 'Mario Party'], gain: 2,
      pourquoi: 'Un petit jeu différent casse le rythme au bon moment et surprend.', adaptation: 'Pêche au lagon, tri du marché, jeu du kayamb, recherche d\'un lieu sur la carte.' },
    { id: 'experimenter-combiner', famille: 'indie', nom: 'Expérimenter, combiner', vuChez: 'Little Alchemy, Doodle God, Zelda (Tears of the Kingdom)', jeux: ['Little Alchemy', 'Doodle God'], gain: 2,
      pourquoi: 'Combiner pour voir ce qui arrive donne le plaisir de découvrir, et de partager ses trouvailles.', adaptation: 'Associer plantes, épices et fruits pour retrouver les vraies recettes et tisanes de l\'île.' },
    { id: 'meteo-qui-change-les-regles', famille: 'arcade', nom: 'La météo change les règles', vuChez: 'Alto\'s Odyssey, Zelda: Breath of the Wild', jeux: ['Alto\'s Odyssey', 'Zelda'], gain: 3,
      pourquoi: 'Quand le temps modifie vraiment le jeu, chaque partie demande de s\'adapter : pas deux fois la même.', adaptation: 'L\'alizé pousse, la brume cache, la pluie glisse, le cyclone bouscule tout le plateau.' },
    { id: 'niveaux-generes', famille: 'roguelike', nom: 'Variations générées', vuChez: 'Spelunky, Hades, Vampire Survivors', jeux: ['Spelunky', 'Hades', 'Vampire Survivors'], gain: 2,
      pourquoi: 'Chaque partie un peu différente prolonge la vie du jeu bien au-delà des niveaux écrits à la main.', adaptation: 'Un mode sans fin dont les décors, vents et fruits sont tirés au sort chaque jour.' },
    { id: 'fantome-record', famille: 'arcade', nom: 'Le fantôme du meilleur score', vuChez: 'Mario Kart (fantômes), Trackmania', jeux: ['Mario Kart', 'Trackmania'], gain: 2, drapeau: 'record',
      pourquoi: 'Se mesurer à soi-même, en vue, est le défi le plus juste : on ne se compare qu\'à son meilleur.', adaptation: 'Un second paille-en-queue qui rejoue ton meilleur vol.' }
  ];
  /* ce qu'il ne faut JAMAIS faire, même si ça rapporte ailleurs */
  var EVITER = [
    'achats cachés ou boîtes à butin payantes', 'attente à payer pour continuer', 'minuteur qui culpabilise ou fait peur', 'vies limitées qui bloquent le joueur',
    'série qui punit quand elle casse', 'notifications qui culpabilisent', 'faux « presque » fabriqué', 'comparaison sociale qui humilie les enfants', 'voix ou synthèse vocale', 'pression pour revenir (« tu vas tout perdre »)'
  ];
  var ENSEIGNEES = lire('kwfx-oeuvre-biblio', []);
  ENSEIGNEES.forEach(function (e) { if (e && e.id && !BIBLIO.some(function (b) { return b.id === e.id; })) { e.appris = true; BIBLIO.push(e); } });

  function partDesJeux(drapeau) {
    var base = catalogue().filter(function (j) { return j.publie; }), connus = base.filter(function (j) { return j[drapeau] !== undefined; });
    if (!drapeau || connus.length < 5) return null;
    return Math.round(100 * connus.filter(function (j) { return j[drapeau]; }).length / connus.length);
  }
  /* la fiche de veille : les meilleures mécaniques pour CE jeu, avec ce que les autres jeux Kwélafé ont déjà */
  function veille(def, o) {
    o = o || {}; var n = o.combien || 12, deja = def.mecaniques || [], familles = def.familles || null, interdits = def.interdits || [];
    var liste = BIBLIO.filter(function (m) { return interdits.indexOf(m.id) < 0 && (!familles || familles.indexOf(m.famille) >= 0 || m.famille === 'psychologie'); }).map(function (m) {
      var part = partDesJeux(m.drapeau), rare = part == null ? 0.5 : (100 - part) / 100;
      return { id: m.id, famille: m.famille, nom: m.nom, vuChez: m.vuChez, pourquoi: m.pourquoi, adaptation: m.adaptation, gain: m.gain, partDesJeuxKwelafe: part, dejaDansLeJeu: deja.indexOf(m.id) >= 0, score: m.gain + rare * 0.8 + (deja.indexOf(m.id) >= 0 ? -3 : 0) };
    }).sort(function (a, b) { return b.score - a.score; });
    var familleVue = {}, choix = [];
    liste.forEach(function (m) { if (choix.length >= n || m.dejaDansLeJeu) return; var k = familleVue[m.famille] || 0; if (k >= 3) return; familleVue[m.famille] = k + 1; choix.push(m); });
    return { date: new Date().toISOString(), jeu: def.id || null, retenues: choix, dejaPresentes: liste.filter(function (m) { return m.dejaDansLeJeu; }).map(function (m) { return m.id; }),
      eviter: EVITER, bibliotheque: BIBLIO.length, note: 'Base établie à partir de jeux et d\'analyses publiés (jeux nommés) ; l\'agent qui construit le jeu complète par une recherche sur le net et l\'ajoute avec veille.apprendre().' };
  }
  /* test d'originalité : ressemblance avec chaque jeu de référence, sur les mécaniques retenues */
  function originalite(def) {
    var A = (def.mecaniques || []).slice(), refs = {}, max = 0, qui = null;
    if (!A.length) return { note: null, raison: 'Aucune mécanique déclarée dans la fiche du jeu (def.mecaniques).' };
    BIBLIO.forEach(function (m) { (m.jeux || []).forEach(function (j) { (refs[j] = refs[j] || []).push(m.id); }); });
    Object.keys(refs).forEach(function (j) {
      var inter = A.filter(function (id) { return refs[j].indexOf(id) >= 0; }).length, s = inter / A.length;
      if (s > max) { max = s; qui = j; }
    });
    var inedit = A.filter(function (id) { return !BIBLIO.some(function (m) { return m.id === id; }); }).length;
    var note = borne(10 * (1 - max) + Math.min(1.5, inedit * 0.75), 0, 10);
    return { note: arrondi(note, 1), plusProche: qui, ressemblance: arrondi(max, 2), inedites: inedit, reussi: max <= 0.5 && !!(def.signature && def.signature.length > 20),
      raison: max > 0.5 ? 'Trop proche de « ' + qui + ' » : ' + Math.round(max * 100) + ' % des mécaniques choisies s\'y retrouvent. Réécrire une partie du jeu.' : 'Plus proche voisin : ' + (qui || 'aucun') + ' (' + Math.round(max * 100) + ' %).' };
  }

  /* ===================================================================== L'ÎLE : décors, clins d'œil, émotions (faits vérifiables, noms propres réels) */
  var CHAPITRES = [
    { id: 'lagon', nom: 'Le lagon de l\'Ouest', meteo: 'alizé', clins: ['Corail du lagon', 'Poisson-papillon', 'Tortue verte', 'Filaos du bord de mer', 'Vacoa tressé', 'Pique-nique sous les filaos', 'Surfeurs de Saint-Leu', 'Sable noir de l\'Étang-Salé'] },
    { id: 'saint-denis', nom: 'Saint-Denis et le Barachois', meteo: 'ciel clair', clins: ['Canons du Barachois', 'Jardin de l\'État', 'Mosquée Noor-e-Islam', 'Cathédrale de Saint-Denis', 'Maisons créoles de la rue de Paris', 'Front de mer au coucher du soleil', 'Oiseaux du jardin', 'Marchands ambulants'] },
    { id: 'canne', nom: 'Les champs de canne', meteo: 'vent', clins: ['Canne à sucre en fleur', 'Cabrouet de lontan', 'Coupeurs de canne d\'autrefois', 'Usine sucrière', 'Sucre roux', 'Rhum arrangé', 'Tec-tec dans les champs', 'Fumée de la récolte'] },
    { id: 'cilaos', nom: 'Les hauts de Cilaos', meteo: 'brume', clins: ['Lentilles de Cilaos', 'Vin de Cilaos', 'Broderie de Cilaos', 'Thermes de Cilaos', 'Route aux nombreux virages', 'Roche Merveilleuse', 'Piton des Neiges', 'Maisons de montagne'] },
    { id: 'salazie', nom: 'Le cirque de Salazie', meteo: 'pluie', clins: ['Voile de la Mariée', 'Chouchou', 'Hell-Bourg', 'Piton d\'Anchain', 'Cascade Blanche', 'Cases créoles de Hell-Bourg', 'Fougères arborescentes', 'Eau de source'] },
    { id: 'mafate', nom: 'Mafate, sans route', meteo: 'brume', clins: ['Îlet à Bourse', 'Marla', 'Roche Plate', 'La Nouvelle', 'Hélicoptère du ravitaillement', 'Sentiers de randonneurs', 'Maloya du soir', 'Tamarins des Hauts'] },
    { id: 'volcan', nom: 'Le Piton de la Fournaise', meteo: 'cendres', clins: ['Pas de Bellecombe', 'Enclos Fouqué', 'Formica Leo', 'Cratère Dolomieu', 'Coulée de lave', 'Cheveux de Pelé', 'Plaine des Sables', 'Lever de soleil sur le cratère'] },
    { id: 'plaines', nom: 'Les plaines et les forêts des Hauts', meteo: 'brume', clins: ['Bois de couleurs des Hauts', 'Vaches de la plaine', 'Cratère Commerson', 'Forêt de Bélouve', 'Trou de Fer', 'Fanjan (fougère arborescente)', 'Tamarins des Hauts', 'Pique-nique en forêt'] },
    { id: 'marche', nom: 'Le marché forain et la cuisine', meteo: 'ciel clair', clins: ['Rougail saucisse', 'Samoussas', 'Bonbons piment', 'Achards de légumes', 'Gâteau patate', 'Cari poulet', 'Letchis en grappes', 'Ananas Victoria'] },
    { id: 'fetes', nom: 'Les fêtes et le cyclone', meteo: 'cyclone', clins: ['Dipavali, la fête des lumières', 'Cavadee', 'Marche sur le feu', 'Maloya et kayamb', 'Nouvel an chinois', 'Veillée en case', 'Lampe tempête', 'Cyclone qui plie les filaos'] }
  ];
  var SUPPLEMENT = { id: 'saisons', nom: 'Extension : chapitres de saison', note: 'Chapitres ajoutés après la sortie (saison des letchis, vanille, Dipavali…) : 10 niveaux chacun, sans casser la courbe.' };
  var OBJECTIFS = ['atteindre un score', 'vider les obstacles', 'ramasser des letchis', 'survivre un temps donné', 'relier des éléments', 'livrer des commandes', 'faire une longue chaîne', 'réussir sans erreur', 'réussir en peu de coups', 'sauver des animaux', 'faire pousser', 'protéger la kaz de la lave'];
  var TWISTS = ['alizé qui pousse les éléments', 'brume qui cache une partie du plateau', 'pluie qui rend le sol glissant', 'cyclone qui bouscule le plateau', 'letchi doré qui rapporte double', 'caméléon qui change la couleur des pièces', 'tec-tec qui vole un élément', 'coulée de lave qui avance', 'marée qui monte', 'jour qui laisse place à la nuit',
    'pièces qui fusionnent', 'racines qui bloquent des cases', 'pont à reconstruire', 'commande surprise du marché', 'gramoun qui donne un conseil', 'fleur qui s\'ouvre au bon moment', 'lampe tempête qui éclaire une zone', 'vent qui change de sens', 'kayamb qui donne le rythme', 'cascade qui entraîne',
    'abeille qui butine un chemin', 'cloche de l\'école qui change le jeu', 'feu de camp qui réchauffe un bonus', 'pluie de pétales', 'sentier à deux voies', 'tamarin qui donne de l\'ombre', 'mangue qui roule', 'paille-en-queue qui montre la sortie', 'poisson qui saute hors de l\'eau', 'tortue lente à protéger',
    'cadran du volcan qui monte', 'tisane qui soigne un obstacle', 'rhum qui enflamme une ligne', 'vanille à polliniser à la main', 'géranium qui parfume et attire', 'pique-nique à compléter', 'miroir d\'eau qui double les pièces', 'case secrète', 'roulement de maloya', 'lumière de Dipavali'];
  var EMOTIONS = ['curiosité', 'tension', 'surprise', 'soulagement', 'fierté', 'émerveillement', 'tendresse', 'nostalgie'];
  var WAHOU = ['Lave qui éclaire tout l\'écran', 'Pluie de pétales de bougainvillier qui suit le doigt', 'Nuée de paille-en-queue', 'Houle qui déferle sur le lagon', 'Brume de Mafate qui se lève', 'Cyclone qui plie les filaos', 'Feu d\'artifice de Dipavali', 'Aurore sur le Piton des Neiges', 'Nuit d\'étoiles sur la plaine des Sables', 'Marée de letchis', 'Fontaine de lave', 'Arc-en-ciel après l\'averse'];
  var TOUCHANT = ['Odeur de cari qui mijote chez gramoun', 'Lumière de fin de journée sur le lagon', 'Veillée en case avec le kayamb', 'Premier letchi de la saison', 'Pluie sur la tôle de la kaz', 'Chant du paille-en-queue au-dessus du cirque', 'Lanternes de Dipavali', 'Brume du matin à Mafate', 'Jeu d\'enfants sous le vacoa', 'Retour à la kaz après le cyclone'];
  var MINIJEUX = ['Pêche au lagon', 'Tri du marché', 'Jeu du kayamb', 'Recherche d\'un lieu sur la carte', 'Cueillette de letchis', 'Pollinisation de la vanille'];
  var EVENEMENTS = ['Saison des letchis', 'Floraison des flamboyants', 'Dipavali', 'Cavadee', 'Nouvel an chinois', 'Fête de la musique', 'Saison cyclonique', 'Vanille de l\'Est', 'Coupe de la canne', 'Noël à La Réunion', 'Nouvel an', 'Rentrée'];

  /* ===================================================================== LE PLAN DES NIVEAUX */
  function typeDe(n, total) {
    if (n % 10 === 0) return 'boss';
    if (n % 25 === 13) return 'secret';
    if (n % 20 === 15) return 'événement';
    if (n % 3 === 0) return 'nouveauté';
    if (n % 10 === 5) return 'détente';
    return 'normal';
  }
  var EMOTION_PAR_TYPE = { boss: ['tension', 'fierté'], secret: ['émerveillement', 'surprise'], 'événement': ['nostalgie', 'tendresse'], 'nouveauté': ['curiosité', 'surprise'], 'détente': ['soulagement', 'tendresse'], normal: ['tension', 'fierté'] };
  function planNiveaux(o) {
    o = o || {}; var total = Math.max(NIVEAUX_MIN, o.total || NIVEAUX_MIN), alea = prng(o.graine || 1663), chap = CHAPITRES, par = Math.ceil(total / chap.length), niveaux = [], twists = melanger(TWISTS, alea), objs = melanger(OBJECTIFS, alea), n, dernierObj = '';
    for (n = 1; n <= total; n++) {
      var c = Math.min(chap.length - 1, Math.floor((n - 1) / par)), pos = ((n - 1) % par) + 1, type = typeDe(n, total), base = 0.1 + 0.72 * Math.pow(n / total, 0.92);
      var saut = type === 'boss' ? 0.1 : type === 'détente' ? -0.09 : type === 'secret' ? 0.04 : type === 'nouveauté' ? 0.03 : 0;
      var respire = pos === 1 && c > 0 ? -0.12 : 0, d = borne(base + saut + respire + (alea() - 0.5) * 0.03, 0.04, 0.97);
      var tw = twists[(c * par + pos - 1) % twists.length], obj = objs[(n * 7 + c) % objs.length]; if (obj === dernierObj) obj = objs[(n * 7 + c + 1) % objs.length]; dernierObj = obj;
      var em = EMOTION_PAR_TYPE[type], emotion = em[(n + c) % em.length];
      var intensite = 1 + Math.floor((n - 1) / twists.length);   /* la même nouveauté revient avec une intensité plus haute */
      niveaux.push({ n: n, chapitre: chap[c].id, decor: chap[c].nom, type: type, difficulte: arrondi(d, 3), twist: tw, intensite: intensite, objectif: obj, emotion: emotion, meteo: chap[c].meteo, clin: chap[c].clins[(pos - 1) % chap[c].clins.length],
        minutes: arrondi((type === 'boss' ? 4.5 : type === 'détente' ? 1.8 : type === 'secret' ? 2 : 3) * (o.minutesParNiveau || 3) / 3, 1) });
    }
    return { total: total, chapitres: chap.map(function (x) { return { id: x.id, nom: x.nom }; }), niveaux: niveaux, extension: { chapitres: 2, niveauxParChapitre: 10, detail: SUPPLEMENT.note }, graine: o.graine || 1663 };
  }
  function validerPlan(plan) {
    var pb = [], N = plan.niveaux, i, dernier = 0, tw = {};
    if (N.length < NIVEAUX_MIN) pb.push('Moins de ' + NIVEAUX_MIN + ' niveaux (' + N.length + ').');
    N.forEach(function (x, k) {
      if (k > 0 && N[k - 1].twist === x.twist && N[k - 1].objectif === x.objectif) pb.push('Niveaux ' + N[k - 1].n + ' et ' + x.n + ' : même nouveauté et même objectif.');
      if (x.type === 'nouveauté' || x.type === 'boss' || x.type === 'secret' || x.type === 'événement') dernier = x.n; else if (x.n - dernier > 3) { pb.push('Plus de 3 niveaux sans nouveauté avant le niveau ' + x.n + '.'); dernier = x.n; }
      tw[x.twist] = (tw[x.twist] || 0) + 1;
    });
    Object.keys(tw).forEach(function (k) { if (tw[k] > 3) pb.push('La nouveauté « ' + k + ' » revient ' + tw[k] + ' fois.'); });
    for (i = 10; i <= N.length; i += 10) { if (N[i - 1].type !== 'boss') pb.push('Pas de temps fort (boss) au niveau ' + i + '.'); }
    for (i = 10; i < N.length; i += 10) { var b = N[i - 1].difficulte, s = N[Math.min(N.length - 1, i)].difficulte; if (s > b - 0.04) pb.push('Pas de respiration après le niveau ' + i + '.'); }
    return { ok: !pb.length, problemes: pb.slice(0, 12), total: pb.length };
  }

  /* ===================================================================== LE CATALOGUE DES EXPÉRIENCES */
  function experiences(plan, o) {
    o = o || {}; var liste = [], vus = {}, doublons = [], chap = CHAPITRES;
    function ajouter(e) { e.signature = [e.categorie, e.nom, e.lieu || ''].join('|').toLowerCase(); if (vus[e.signature]) { doublons.push(e.nom); return; } vus[e.signature] = 1; e.n = liste.length + 1; liste.push(e); }
    plan.niveaux.forEach(function (l) {
      ajouter({ categorie: 'niveau', nom: 'Niveau ' + l.n + ' · ' + l.twist, lieu: l.decor, quand: 'niveau ' + l.n, type: l.type, emotion: l.emotion, resume: l.objectif + ' (' + l.type + ', intensité ' + l.intensite + ')' });
    });
    chap.forEach(function (c, ci) {
      c.clins.forEach(function (cl, k) { ajouter({ categorie: 'clin d\'œil', nom: cl, lieu: c.nom, quand: 'niveau ' + (ci * 10 + k + 1), emotion: k % 3 === 0 ? 'nostalgie' : 'curiosité', resume: 'Détail réunionnais à découvrir, avec sa fiche vraie dans le carnet.' }); });
    });
    WAHOU.forEach(function (w, k) { ajouter({ categorie: 'wahou', nom: w, lieu: chap[k % chap.length].nom, quand: 'niveau ' + (((k % chap.length) + 1) * 10), emotion: 'émerveillement', resume: 'Effet spectaculaire déclenché au sommet du chapitre.' }); });
    TOUCHANT.forEach(function (t, k) { ajouter({ categorie: 'moment touchant', nom: t, lieu: chap[k % chap.length].nom, quand: 'niveau ' + (((k % chap.length) * 10) + 5), emotion: k % 2 ? 'nostalgie' : 'tendresse', resume: 'Pause douce, sans score, qui touche.' }); });
    MINIJEUX.forEach(function (m, k) { ajouter({ categorie: 'mini-jeu', nom: m, lieu: chap[(k * 2) % chap.length].nom, quand: 'niveau ' + (((k * 2) % chap.length) * 10 + 7), emotion: 'curiosité', resume: 'Petit jeu différent qui casse le rythme.' }); });
    EVENEMENTS.forEach(function (e) { ajouter({ categorie: 'événement', nom: e, lieu: 'toute l\'île', quand: 'saison', emotion: 'nostalgie', resume: 'Décor et récompense de saison, jamais exclusifs.' }); });
    [['Mode « Mi vé zoué trankil »', 'détente'], ['Mode « Mi rode problèm »', 'défi'], ['Mode sans fin du jour', 'rejouabilité'], ['Défi du jour', 'rendez-vous'], ['Album péi complet', 'collection']].forEach(function (m) { ajouter({ categorie: 'mode', nom: m[0], lieu: 'toute l\'île', quand: 'dès le début', emotion: 'curiosité', resume: m[1] }); });
    var emotions = {}; liste.forEach(function (e) { emotions[e.emotion] = (emotions[e.emotion] || 0) + 1; });
    var ident = {}; plan.niveaux.forEach(function (l) { var k = l.twist + '|' + l.objectif + '|' + l.decor; ident[k] = (ident[k] || 0) + 1; });
    var repetes = Object.keys(ident).filter(function (k) { return ident[k] > 3; });
    var cat = {}; liste.forEach(function (e) { cat[e.categorie] = (cat[e.categorie] || 0) + 1; });
    return { total: liste.length, distinctes: liste.length, doublons: doublons, repeteesPlusDe3: repetes, parCategorie: cat, emotions: emotions, liste: liste, ok: liste.length >= EXPERIENCES_MIN && !doublons.length && !repetes.length };
  }

  /* ===================================================================== LA SIMULATION D'ÉQUILIBRAGE (déterministe) */
  var K = 8;   /* raideur de la courbe de réussite */
  var PROFILS = {
    debutant: { nom: 'Débutant', s0: 0.30, s1: 0.64, patience: 5, apprend: 0.02, aide: 0.0 },
    normal: { nom: 'Joueur normal', s0: 0.42, s1: 0.76, patience: 6, apprend: 0.018, aide: 0.0 },
    presse: { nom: 'Joueur pressé', s0: 0.40, s1: 0.70, patience: 3, apprend: 0.012, aide: 0.0 },
    enfant: { nom: 'Enfant (mode tranquille)', s0: 0.24, s1: 0.58, patience: 4, apprend: 0.025, aide: 0.1 },
    expert: { nom: 'Expert', s0: 0.66, s1: 0.93, patience: 8, apprend: 0.015, aide: 0.0 }
  };
  function niveauDeJoueur(p, n, total) { return p.s0 + (p.s1 - p.s0) * (1 - Math.exp(-n / (total * 0.35))); }
  function probaReussite(p, n, total, d, essai) { var dd = d - (essai >= 2 ? p.aide : 0); return sigmoide(K * (niveauDeJoueur(p, n, total) + p.apprend * essai - dd)); }
  var CIBLE_PREMIER_ESSAI = { normal: [0.80, 0.58], 'nouveauté': [0.72, 0.52], boss: [0.45, 0.32], 'détente': [0.93, 0.88], secret: [0.55, 0.42], 'événement': [0.72, 0.55] };
  function equilibrer(plan, o) {
    o = o || {}; var total = plan.niveaux.length, p = PROFILS.normal, avant = plan.niveaux.map(function (l) { return l.difficulte; });
    plan.niveaux.forEach(function (l) {
      var c = CIBLE_PREMIER_ESSAI[l.type] || CIBLE_PREMIER_ESSAI.normal, t = c[0] + (c[1] - c[0]) * (l.n / total);
      l.difficulte = arrondi(borne(niveauDeJoueur(p, l.n, total) - logit(t) / K, 0.03, 0.98), 3); l.cibleReussite = arrondi(t, 2);
    });
    return { corrige: plan.niveaux.filter(function (l, i) { return Math.abs(l.difficulte - avant[i]) > 0.02; }).length, total: total };
  }
  function simuler(plan, o) {
    o = o || {}; var total = plan.niveaux.length, essais = o.parties || 300, resultat = { profils: {}, niveauxARevoir: [], parametres: { parties: essais, minutesParNiveau: o.minutesParNiveau || 3, raideur: K } }, nom;
    var avecBoucle = o.mode || {};
    Object.keys(PROFILS).forEach(function (cle) {
      var p = PROFILS[cle], alea = prng((o.graine || 7) + cle.length * 131), atteints = [], minutes = [], abandons = {}, finis = 0, tentatives = 0, comptes = 0, run, n;
      for (run = 0; run < essais; run++) {
        var min = 0, abandon = 0;
        for (n = 1; n <= total; n++) {
          var l = plan.niveaux[n - 1], k = 0, perdus = 0, gagne = false;
          while (k < 14) {
            var ok = alea() < probaReussite(p, n, total, l.difficulte, k); min += l.minutes * (ok ? 1 : 0.7); tentatives++; k++;
            if (ok) { gagne = true; break; }
            perdus++; if (perdus > p.patience && alea() < 1 - Math.exp(-(perdus - p.patience) * 0.55)) break;
          }
          comptes++;
          if (!gagne) { abandon = n; break; }
        }
        atteints.push(abandon ? abandon - 1 : total); minutes.push(min); if (abandon) abandons[abandon] = (abandons[abandon] || 0) + 1; else finis++;
      }
      var pire = Object.keys(abandons).sort(function (a, b) { return abandons[b] - abandons[a]; })[0];
      resultat.profils[cle] = { nom: p.nom, niveauMedian: mediane(atteints), terminentLeJeu: Math.round(100 * finis / essais), heuresMedianes: arrondi(mediane(minutes) / 60, 1), essaisParNiveau: arrondi(tentatives / Math.max(1, comptes), 2), niveauOuOnAbandonneLePlus: pire ? +pire : null, partDesAbandonsLa: pire ? Math.round(100 * abandons[pire] / Math.max(1, essais - finis)) : 0 };
    });
    var pn = PROFILS.normal;
    plan.niveaux.forEach(function (l) {
      var p1 = probaReussite(pn, l.n, total, l.difficulte, 0), p3 = 1 - (1 - p1) * (1 - probaReussite(pn, l.n, total, l.difficulte, 1)) * (1 - probaReussite(pn, l.n, total, l.difficulte, 2));
      var pe = probaReussite(PROFILS.expert, l.n, total, l.difficulte, 0);
      if (p1 < 0.12 && p3 < 0.5) resultat.niveauxARevoir.push({ n: l.n, probleme: 'presque impossible', premierEssai: arrondi(p1, 2) });
      else if (l.type !== 'détente' && p1 > 0.97 && pe > 0.995) resultat.niveauxARevoir.push({ n: l.n, probleme: 'trop facile', premierEssai: arrondi(p1, 2) });
    });
    /* durée de vie : l'histoire n'est qu'une partie des heures, le reste vient de la rejouabilité */
    var m = o.minutesParNiveau || 3, histoire = 0, i; for (i = 0; i < total; i++) histoire += plan.niveaux[i].minutes * (1 / Math.max(0.35, probaReussite(pn, i + 1, total, plan.niveaux[i].difficulte, 0)));
    var etoiles = total * 2 * m * 0.6 * 0.8, collection = (o.objetsAlbum || 120) * 1.5, defis = 30 * 4, modes = histoire * 0.4, sans = (o.sansFin === false ? 0 : 300), evenements = EVENEMENTS.length * 10;
    var couches = { histoire: histoire, 'étoiles': etoiles, 'collection et secrets': collection, 'défis du jour (1er mois)': defis, 'mode « Mi rode problèm »': modes, 'mode sans fin': sans, 'événements de saison': evenements };
    resultat.heures = { total: arrondi(Object.keys(couches).reduce(function (s, k) { return s + couches[k]; }, 0) / 60, 1), parCouche: Object.keys(couches).reduce(function (a, k) { a[k] = arrondi(couches[k] / 60, 1); return a; }, {}), confiance: 'modèle : minutes par niveau et part de joueurs ambitieux supposées, à recaler sur de vraies parties' };
    var courbe = plan.niveaux.map(function (l) { return probaReussite(pn, l.n, total, l.difficulte, 0); }), ouvre = courbe.slice(0, 10).reduce(function (s, x) { return s + x; }, 0) / 10, fin = courbe.slice(-10).reduce(function (s, x) { return s + x; }, 0) / 10;
    resultat.courbe = { reussiteDebut: arrondi(ouvre, 2), reussiteFin: arrondi(fin, 2), montee: ouvre > fin, ok: ouvre >= 0.7 && fin >= 0.35 && fin <= 0.7 && ouvre > fin };
    resultat.ok = !resultat.niveauxARevoir.length && resultat.courbe.ok && resultat.heures.total >= HEURES_MIN;
    return resultat;
  }
  /* playtest simulé : quatre joueurs types, avec ce que le modèle peut dire (le reste vient des vraies parties) */
  function playtest(plan, sim) {
    var l1 = plan.niveaux[0], r = sim.profils, k;
    return { joueurs: Object.keys(r).map(function (c) { return { joueur: r[c].nom, niveauMedian: r[c].niveauMedian, terminentLeJeu: r[c].terminentLeJeu + ' %', heures: r[c].heuresMedianes, abandonne: r[c].niveauOuOnAbandonneLePlus ? 'niveau ' + r[c].niveauOuOnAbandonneLePlus : 'aucun' }; }),
      premierNiveauMinutes: l1.minutes, finDePremierePartieSous3Minutes: l1.minutes <= 3, premierPlaisirSous10Secondes: 'à mesurer en direct (Maître : première récompense)',
      envieDeRejouer: 'à mesurer en direct (Maître : temps morts, étoiles, relance)', note: 'Le modèle repère les murs de difficulté et la durée ; il ne remplace pas un vrai joueur sur iPad.' };
  }
  /* le plan sonore : couches, événements et sons à produire (bruitages et ambiances, jamais de voix) */
  var SONS_EXISTANTS = ['bonne', 'bonus', 'bulles', 'clic', 'combo', 'coupe', 'debut', 'defaite', 'eclat', 'erreur', 'impact', 'letchi', 'menu', 'niveau', 'objectif', 'oiseau', 'pause', 'pepite', 'presque', 'tonnerre', 'vent', 'victoire', 'volcan', 'lagon', 'jardin', 'veillee', 'bertel', 'pieces', 'van', 'mixeur'];
  var COUCHES_SON = { ambiance: ['lagon', 'vent', 'jardin', 'veillee', 'volcan', 'tonnerre'], actions: ['clic', 'coupe', 'impact', 'bulles', 'letchi', 'pepite'], recompenses: ['bonne', 'combo', 'bonus', 'eclat', 'niveau', 'victoire', 'objectif'], danger: ['erreur', 'defaite', 'presque', 'tonnerre'], interface: ['menu', 'pause', 'debut'] };
  function planSon(plan, def) {
    var dispo = (def && def.sonsDispo) || SONS_EXISTANTS, manque = [], meteoSons = { 'alizé': 'vent', 'cyclone': 'tonnerre', 'cendres': 'volcan', 'pluie': 'bulles', 'brume': 'vent', 'ciel clair': 'oiseau', vent: 'vent' };
    var besoins = {}; plan.niveaux.forEach(function (l) { var s = meteoSons[l.meteo]; if (s) besoins[s] = 1; });
    Object.keys(besoins).forEach(function (s) { if (dispo.indexOf(s) < 0) manque.push(s); });
    var nouveaux = (def && def.sonsAProduire) || ['kayamb-rythme', 'pluie-sur-tole', 'cloche-de-fin', 'etoile-qui-s-envole'];
    return { couches: COUCHES_SON, mixage: { ambiance: 0.35, actions: 0.8, recompenses: 1.0, danger: 0.7, interface: 0.6 }, aProduire: manque.concat(nouveaux.filter(function (s) { return dispo.indexOf(s) < 0; })), voix: 'aucune', boutonSilence: true, source: 'ElevenLabs (bruitages et ambiances) via KwFX', regle: 'Les sons qui reviennent souvent restent doux et courts pour ne pas fatiguer ; les récompenses sont plus présentes que les erreurs.' };
  }

  /* ===================================================================== LE CAHIER DES CHARGES « PREMIUM » */
  function note10(ok) { return ok ? 10 : 0; }
  function min10(x, cible) { return borne(10 * x / cible, 0, 10); }
  function noteGardien(ctx, re) { var r = ctx.gardien; if (!r || r.mesureTropCourte) return null;   /* une mesure trop courte n'est jamais une preuve */ var n = (r.notes || []).filter(function (x) { return re.test(x.categorie + ' ' + x.nom); })[0]; return n ? borne(10 * n.note / n.sur, 0, 10) : null; }
  function noteMaitre(ctx, re) { var r = ctx.maitre; if (!r || r.mesureInsuffisante) return null; var c = (r.composantes || []).filter(function (x) { return re.test(x.id + ' ' + x.nom) && x.note != null; })[0]; return c && c.sur ? borne(10 * c.note / c.sur, 0, 10) : null; }
  function def_(ctx, k) { return ctx.def[k]; }
  var SECTIONS = ['Addictif', 'Durée de vie et richesse', 'Jouissif', 'Originalité', 'Émotion et ambiance', 'La Réunion', 'Technique', 'Équilibre', 'Sonore'];
  var COEF = { 'Addictif': 3, 'Durée de vie et richesse': 2 };
  var LIGNES = [
    { id: 'boucle', s: 'Addictif', t: 'Boucle centrale satisfaisante en moins de 10 secondes', m: function (c) { var r = c.maitre; if (!r || r.mesureInsuffisante) return null; var m = r.mesures || {}; var t = m.premiereRecompenseMs != null ? m.premiereRecompenseMs : null; return t == null ? noteMaitre(c, /d[ée]marrage|premi/i) : borne(10 - Math.max(0, t / 1000 - 10), 0, 10); } },
    { id: 'combos', p: true, s: 'Addictif', t: 'Combos, séries et paliers wahou', m: function (c) { var serie = c.def.serieVisible != null ? !!c.def.serieVisible : (c.cat ? !!c.cat.serie : null); if (serie == null || !c.experiences) return null; return (serie ? 5 : 0) + Math.min(5, (c.experiences.parCategorie.wahou || 0) / 2); }, aide: 'Déclarer def.serieVisible (true si la série ou le combo est affiché) ou publier le jeu dans le catalogue.' },
    { id: 'variete', p: true, s: 'Addictif', t: 'Variété : une nouveauté tous les 3 niveaux, un temps fort tous les 10', m: function (c) { if (!c.plan) return null; var v = validerPlan(c.plan); return v.ok ? 10 : borne(10 - v.total, 0, 8); } },
    { id: 'recompenses', p: true, s: 'Addictif', t: 'Récompenses variables et collection', m: function (c) { if (!c.experiences) return null; var cc = c.experiences.parCategorie; return min10((cc['clin d\'œil'] || 0) + (cc.wahou || 0) * 2 + (cc['moment touchant'] || 0) * 2, 80); } },
    { id: 'rendezvous', p: true, s: 'Addictif', t: 'Défi du jour et événements de saison', m: function (c) { if (!c.experiences) return null; var ev = c.experiences.parCategorie['événement'] || 0, jour = c.experiences.liste.some(function (e) { return /Défi du jour/.test(e.nom); }); return (jour ? 5 : 0) + min10(ev, 12) / 2; } },
    { id: 'progression', p: true, s: 'Addictif', t: 'Progression visible et objectifs concrets', m: function (c) { return c.plan ? (c.plan.niveaux.every(function (l) { return !!l.objectif; }) ? 10 : 6) : null; } },
    { id: 'sans-pression', s: 'Addictif', t: 'Aucune pression ni manipulation', m: function (c) { var pr = c.gardien && c.gardien.details && c.gardien.details.pression; if (c.def.pression === false && !(pr && pr.length)) return 10; if (pr && pr.length) return 0; return c.def.pression === false ? 10 : null; }, bloquant: true },
    { id: 'niveaux100', s: 'Durée de vie et richesse', t: 'Au moins 100 niveaux jouables, créés et équilibrés', m: function (c) { if (!c.plan) return null; var vrai = c.def.niveauxCrees; return c.plan.niveaux.length >= NIVEAUX_MIN ? (vrai >= NIVEAUX_MIN ? 10 : null) : min10(c.plan.niveaux.length, NIVEAUX_MIN) * 0.5; }, aide: 'Le plan existe ; la note monte à 10 quand def.niveauxCrees (niveaux réellement jouables dans le jeu) atteint 100.' },
    { id: 'heures', p: true, s: 'Durée de vie et richesse', t: 'Plusieurs dizaines d\'heures de jeu estimées par simulation', m: function (c) { return c.sim ? min10(c.sim.heures.total, HEURES_MIN) : null; } },
    { id: 'experiences100', s: 'Durée de vie et richesse', t: 'Plus de 100 expériences distinctes cataloguées et réellement présentes', m: function (c) { if (!c.experiences) return null; if (c.experiences.total < EXPERIENCES_MIN) return min10(c.experiences.total, EXPERIENCES_MIN) * 0.5; return c.def.experiencesCreees >= EXPERIENCES_MIN ? 10 : null; }, aide: 'Le catalogue existe ; la note monte à 10 quand def.experiencesCreees (expériences réellement dans le jeu) atteint 100.' },
    { id: 'repetition', p: true, s: 'Durée de vie et richesse', t: 'Aucune répétition identique de plus de 3 fois sans variation', m: function (c) { return c.experiences ? note10(!c.experiences.repeteesPlusDe3.length && !c.experiences.doublons.length) : null; } },
    { id: 'extension', p: true, s: 'Durée de vie et richesse', t: 'Plan d\'extension prévu (chapitres, saisons)', m: function (c) { return c.plan ? note10(!!(c.plan.extension && c.plan.extension.chapitres > 0)) : null; } },
    { id: 'reponse', s: 'Jouissif', t: 'Chaque action a un retour visuel, sonore et tactile', m: function (c) { return noteMaitre(c, /r[ée]pond|action/i); } },
    { id: 'graces', p: true, s: 'Jouissif', t: 'Moments de grâce (ralentis, explosions de couleurs, lumière)', m: function (c) { return c.experiences ? min10(c.experiences.parCategorie.wahou || 0, 5) : null; } },
    { id: 'fluide', s: 'Jouissif', t: 'Animations fluides et jamais brusques', m: function (c) { return noteGardien(c, /perf/i); } },
    { id: 'signature', s: 'Originalité', t: 'Idée-signature formulée en une phrase', m: function (c) { var s = c.def.signature; return s ? note10(String(s).length >= 25 && String(s).length <= 220) : 0; } },
    { id: 'originalite', s: 'Originalité', t: 'Test d\'originalité réussi', m: function (c) { var r = originalite(c.def); return r.note == null ? null : (r.reussi ? Math.max(9, r.note) : Math.min(7, r.note)); } },
    { id: 'wahou5', p: true, s: 'Originalité', t: 'Au moins 5 effets wahou uniques', m: function (c) { return c.experiences ? note10((c.experiences.parCategorie.wahou || 0) >= 5) : null; } },
    { id: 'courbe-emotion', p: true, s: 'Émotion et ambiance', t: 'Courbe émotionnelle définie', m: function (c) { return c.experiences ? min10(Object.keys(c.experiences.emotions).filter(function (e) { return c.experiences.emotions[e] >= 3; }).length, 6) : null; } },
    { id: 'touchant', p: true, s: 'Émotion et ambiance', t: 'Au moins un moment qui touche', m: function (c) { return c.experiences ? note10((c.experiences.parCategorie['moment touchant'] || 0) >= 1) : null; } },
    { id: 'ambiance', s: 'Émotion et ambiance', t: 'Ambiance sonore et visuelle cohérente du début à la fin', m: function (c) { return c.def.ambianceCoherente === true ? 10 : c.def.ambianceCoherente === false ? 0 : null; }, aide: 'À confirmer à l\'œil et à l\'oreille : o.cahier().confirmer(\'ambiance\', 9, \'vu sur iPad\').' },
    { id: 'letchi', s: 'La Réunion', t: 'Letchi présent', m: function (c) { var g = c.gardien && c.gardien.notes && c.gardien.notes.filter(function (x) { return /letchi/i.test(x.categorie + x.nom); })[0]; if (g) return borne(10 * g.note / g.sur, 0, 10); return c.cat ? note10(!!c.cat.letchis) : null; }, bloquant: true },
    { id: 'clins', p: true, s: 'La Réunion', t: 'Clins d\'œil vérifiés et variés (faune, flore, cuisine, lontan, créole, fêtes)', m: function (c) { return c.experiences ? min10(c.experiences.parCategorie['clin d\'œil'] || 0, 60) : null; } },
    { id: 'creole', s: 'La Réunion', t: 'Créole en graphie de l\'Académie', m: function (c) { return c.def.creoleVerifie === true ? 10 : null; }, aide: 'À confirmer après vérification avec les sources (Académie de La Réunion, Lofis la lang kréol).' },
    { id: 'fps', s: 'Technique', t: '60 images par seconde visées, pas de ralentissement', m: function (c) { return noteGardien(c, /perf/i); } },
    { id: 'stable', s: 'Technique', t: 'Aucun plantage, sauvegarde fiable', m: function (c) { return noteGardien(c, /stab/i); }, bloquant: true },
    { id: 'ergonomie', s: 'Technique', t: 'Ergonomie tactile conforme (boutons éloignés des bords, touchers bloqués, animations toujours actives)', m: function (c) { return noteGardien(c, /ergo/i); } },
    { id: 'gendarme', s: 'Technique', t: 'Audit iakwfx validé (porte AAA)', m: function (c) { var r = c.gardien; if (!r) return null; return r.verdict === 'AAA' ? 10 : r.mesureTropCourte ? null : borne(r.total / 10 - 1, 0, 8); }, bloquant: true },
    { id: 'courbe-diff', p: true, s: 'Équilibre', t: 'Courbe de difficulté simulée et validée', m: function (c) { return c.sim ? note10(c.sim.courbe.ok) : null; } },
    { id: 'murs', p: true, s: 'Équilibre', t: 'Aucun niveau impossible ou trivial', m: function (c) { return c.sim ? borne(10 - c.sim.niveauxARevoir.length, 0, 10) : null; } },
    { id: 'recompenses-dosees', s: 'Équilibre', t: 'Récompenses bien dosées', m: function (c) { return noteMaitre(c, /r[ée]compense|rythme/i); } },
    { id: 'sons-sans-voix', s: 'Sonore', t: 'Bruitages et ambiances ElevenLabs, sans aucune voix', m: function (c) { if (c.def.voix === true) return 0; return c.def.voix === false && c.son ? 10 : null; }, bloquant: true },
    { id: 'mixage', s: 'Sonore', t: 'Mixage équilibré, sons qui ne fatiguent pas', m: function (c) { return c.def.mixageVerifie === true ? 10 : null; }, aide: 'À confirmer à l\'oreille, au casque et au haut-parleur de l\'iPad.' },
    { id: 'silence', s: 'Sonore', t: 'Silence possible (bouton son) et sons doux pour les enfants', m: function (c) { return c.def.boutonSilence === true ? 10 : null; } }
  ];
  function noterCahier(ctx, confirmations) {
    confirmations = confirmations || {};
    var lignes = LIGNES.map(function (l) {
      var auto = essaye(function () { return l.m(ctx); }, null), conf = confirmations[l.id], note = conf ? conf.note : auto, coef = COEF[l.s] || 1;
      var prevu = !!l.p && !ctx.realise && note != null && !conf && note > 7;   /* ce qui est seulement prévu dans le plan n'est pas encore dans le jeu */
      if (prevu) note = 7;
      return { id: l.id, section: l.s, texte: l.t, coef: coef, prevuSeulement: prevu, note: note == null ? null : arrondi(note, 1), mesure: auto == null ? null : arrondi(auto, 1), confirme: conf ? { note: conf.note, preuve: conf.preuve } : null, bloquant: !!l.bloquant, aide: prevu ? 'Prévu dans le plan, pas encore réalisé dans le jeu : la note plafonne à 7 tant que def.niveauxCrees et def.experiencesCreees n\'atteignent pas le plan.' : (l.aide || '') };
    });
    var mesurees = lignes.filter(function (l) { return l.note != null; }), sp = mesurees.reduce(function (s, l) { return s + l.coef; }, 0), moy = sp ? mesurees.reduce(function (s, l) { return s + l.note * l.coef; }, 0) / sp : 0;
    var amesurer = lignes.filter(function (l) { return l.note == null; }), faibles = lignes.filter(function (l) { return l.note != null && l.note < SEUIL_LIGNE; }), bloquants = lignes.filter(function (l) { return l.bloquant && l.note != null && l.note < SEUIL_LIGNE; });
    var parSection = SECTIONS.map(function (s) { var x = lignes.filter(function (l) { return l.section === s && l.note != null; }); return { section: s, moyenne: x.length ? arrondi(x.reduce(function (a, l) { return a + l.note; }, 0) / x.length, 1) : null, lignes: lignes.filter(function (l) { return l.section === s; }).length, mesurees: x.length }; });
    var livrable = !amesurer.length && !faibles.length && moy >= SEUIL_MOYENNE;
    return { moyenne: arrondi(moy, 2), seuilMoyenne: SEUIL_MOYENNE, seuilLigne: SEUIL_LIGNE, lignes: lignes, parSection: parSection, aMesurer: amesurer, faibles: faibles, bloquants: bloquants, livrable: livrable,
      verdict: bloquants.length ? 'BLOQUÉ' : livrable ? 'LIVRABLE' : amesurer.length ? 'À CONFIRMER (' + amesurer.length + ' ligne' + (amesurer.length > 1 ? 's' : '') + ' non mesurée' + (amesurer.length > 1 ? 's' : '') + ')' : 'À CORRIGER' };
  }

  /* ===================================================================== L'AGENT */
  function etape(id) { for (var i = 0; i < ETAPES.length; i++) if (ETAPES[i].id === id) return ETAPES[i]; return null; }
  var ETAPES = [
    { id: 'brief', nom: '1. Brief', fait: function (o) { var d = o.def; return d.signature && d.theme && d.public ? { ok: true, detail: 'signature, thème et public renseignés' } : { ok: false, bloque: true, detail: 'Renseigner def.signature (une phrase), def.theme et def.public.' }; }, agir: function () { return null; } },
    { id: 'veille', nom: '2. Veille mondiale', agir: function (o) { o.etat.veille = veille(o.def, { combien: 12 }); if (!(o.def.mecaniques && o.def.mecaniques.length)) o.def.mecaniques = o.etat.veille.retenues.slice(0, 8).map(function (m) { return m.id; }); return o.etat.veille; }, fait: function (o) { return o.etat.veille ? { ok: true, detail: o.etat.veille.retenues.length + ' mécaniques retenues' } : { ok: false }; } },
    { id: 'cahier', nom: '3. Cahier des charges rempli', agir: function (o) { o.etat.cahier = true; return o.cahier(); }, fait: function (o) { return o.etat.cahier ? { ok: true, detail: LIGNES.length + ' lignes à noter' } : { ok: false }; } },
    { id: 'design', nom: '4. Game design (niveaux et expériences)', agir: function (o) { o.etat.plan = planNiveaux({ total: o.def.niveaux || NIVEAUX_MIN, graine: o.def.graine, minutesParNiveau: o.def.minutesParNiveau }); o.etat.experiences = experiences(o.etat.plan); return { niveaux: o.etat.plan.niveaux.length, experiences: o.etat.experiences.total }; },
      fait: function (o) { var p = o.etat.plan, e = o.etat.experiences; return p && e ? { ok: validerPlan(p).ok && e.ok, detail: p.niveaux.length + ' niveaux, ' + e.total + ' expériences' + (validerPlan(p).ok ? '' : ' · plan à corriger') } : { ok: false }; } },
    { id: 'da', nom: '5. Direction artistique', agir: function (o) { o.etat.da = { palette: ['#1E5AA8', '#F2C230', '#D63A2F', '#2E8B57', '#10233F'], rappel: 'Bleu, jaune, rouge, vert du logo ; cohérence avec la charte d\'illustrations ; décors par chapitre : ' + CHAPITRES.map(function (c) { return c.nom; }).join(', ') }; return o.etat.da; }, fait: function (o) { return o.etat.da ? { ok: true, detail: 'palette et décors posés' } : { ok: false }; } },
    { id: 'references', nom: '5b. Références visuelles', fait: function (o) {
        var ids = o.def.sujetsVisuels;
        if (!ids || !ids.length) return { ok: false, manuel: true, detail: 'Déclarer les sujets à dessiner (def.sujetsVisuels) : iakwfx cherche des images de référence avant de créer.' };
        var R = IA && IA.references; if (!R) return { ok: false, manuel: true, detail: 'Module iakwfx/references.js non chargé.' };
        var st = R.creer({ fetch: null }).statut(ids);
        return st.complet ? { ok: true, detail: st.ok.length + ' fiche(s) de référence prête(s) : ' + st.ok.join(', ') } : { ok: false, manuel: true, detail: 'Fiches manquantes : ' + st.manque.join(', ') + ' (lancer references.creer().chercher(...) puis enregistrer).' }; } },
    { id: 'production', nom: '6. Production par KwFX', fait: function (o) { return o.def.integreKwFX === true ? { ok: true, detail: 'jeu monté sur le moteur KwFX' } : { ok: false, detail: 'À faire dans le jeu : charger kwelafe-fx.js (règle permanente : KwFX pour tous les jeux). Puis def.integreKwFX = true.', manuel: true }; }, agir: function () { return null; } },
    { id: 'effets', nom: '7. Effets et montée en intensité', agir: function (o) { var n = o.etat.plan ? o.etat.plan.niveaux.length : NIVEAUX_MIN; o.etat.effets = { paliers: [0.25, 0.5, 0.75, 1].map(function (p, i) { return { jusquauNiveau: Math.round(n * p), intensite: [0.5, 0.7, 0.85, 1][i], particules: ['pétales', 'pétales et étincelles', 'étincelles et lumières', 'tout, y compris le plan dramatique'][i] }; }), wahou: WAHOU.length, regle: 'Plafond de 3 flashs plein écran par seconde ; chaque geste répond ; effets plus forts à mesure des combos.' }; return o.etat.effets; }, fait: function (o) { return o.etat.effets ? { ok: true, detail: 'paliers d\'intensité et ' + WAHOU.length + ' moments wahou' } : { ok: false }; } },
    { id: 'son', nom: '8. Son (bruitages et ambiances)', agir: function (o) { o.etat.son = planSon(o.etat.plan || planNiveaux({}), o.def); return o.etat.son; }, fait: function (o) { return o.etat.son ? { ok: true, detail: (o.etat.son.aProduire.length ? o.etat.son.aProduire.length + ' son(s) à produire avec ElevenLabs : ' + o.etat.son.aProduire.join(', ') : 'tous les sons existent') } : { ok: false }; } },
    { id: 'equilibrage', nom: '9. Équilibrage par simulation', agir: function (o) { if (!o.etat.plan) o.etat.plan = planNiveaux({ total: o.def.niveaux }); var c = equilibrer(o.etat.plan); o.etat.sim = simuler(o.etat.plan, { minutesParNiveau: o.def.minutesParNiveau }); o.etat.sim.ajuste = c.corrige; return o.etat.sim; },
      fait: function (o) { var s = o.etat.sim; return s ? { ok: s.ok, detail: s.heures.total + ' h estimées, ' + s.niveauxARevoir.length + ' niveau(x) à revoir, courbe ' + (s.courbe.ok ? 'validée' : 'à reprendre') } : { ok: false }; } },
    { id: 'stabilite', nom: '10. Stabilité et performance', fait: function (o) { var g = o.gardien(); if (!g || g.mesureTropCourte) return { ok: false, manuel: true, detail: 'À mesurer plus longtemps dans le jeu ouvert (?oeuvre=1 ou ?iakwfx=1) : o.mesurer().' }; var n = noteGardien({ gardien: g }, /stab/i), p = noteGardien({ gardien: g }, /perf/i); return { ok: n != null && p != null && n >= 8 && p >= 8, detail: 'stabilité ' + (n == null ? '?' : arrondi(n, 1)) + ' / 10, performance ' + (p == null ? '?' : arrondi(p, 1)) + ' / 10' }; }, agir: function () { return null; } },
    { id: 'tactile', nom: '11. Ergonomie tactile', fait: function (o) { var g = o.gardien(); if (!g || g.mesureTropCourte) return { ok: false, manuel: true, detail: 'À mesurer plus longtemps dans le jeu ouvert.' }; var e = noteGardien({ gardien: g }, /ergo/i); return { ok: e != null && e >= 8, detail: 'ergonomie ' + (e == null ? '?' : arrondi(e, 1)) + ' / 10' }; }, agir: function () { return null; } },
    { id: 'gendarme', nom: '12. Passage par le gendarme iakwfx', fait: function (o) { var g = o.gardien(); if (!g || g.mesureTropCourte) return { ok: false, manuel: true, detail: 'À mesurer plus longtemps dans le jeu ouvert : la porte AAA doit être ouverte.' }; return { ok: g.verdict === 'AAA', detail: g.total + ' / 100 · ' + g.verdict + (g.bloquants.length ? ' · ' + g.bloquants.length + ' bloquant(s)' : '') }; }, agir: function () { return null; } },
    { id: 'playtest', nom: '13. Playtest simulé', agir: function (o) { if (!o.etat.sim) etape('equilibrage').agir(o); o.etat.playtest = playtest(o.etat.plan, o.etat.sim); return o.etat.playtest; }, fait: function (o) { return o.etat.playtest ? { ok: true, detail: '5 profils de joueurs simulés' } : { ok: false }; } },
    { id: 'livraison', nom: '14. Livraison', fait: function (o) { var c = o.cahier(); return { ok: c.livrable, detail: c.verdict + ' · moyenne ' + c.moyenne + ' / 10' }; }, agir: function (o) { return o.livraison(); } }
  ];

  function Oeuvre(ia, opt) {
    this.ia = ia || null; this.opt = opt || {}; this.id = (this.opt.jeu || (ia && ia.id) || (IA && IA.outils && IA.outils.jeuDepuisUrl ? IA.outils.jeuDepuisUrl() : null) || 'jeu');
    var cle = 'kwfx-oeuvre:' + this.id, mem = lire(cle, {}); this._cle = cle;
    this.def = {}; var k; for (k in (mem.def || {})) this.def[k] = mem.def[k]; for (k in (this.opt.def || {})) this.def[k] = this.opt.def[k]; this.def.id = this.id;
    this.confirmations = mem.confirmations || {}; this.journal = mem.journal || []; this.etat = {};
    var moi = this; this.chaine = { suivante: function () { return moi._suivante(); }, tout: function () { return moi._tout(); }, etat: function () { return moi.etapes(); } };
    this._noter('Maître d\'œuvre ' + VERSION + ' prêt pour « ' + this.id + ' ».');
  }
  var O = Oeuvre.prototype;
  O._noter = function (t) { this.journal.push({ t: new Date().toISOString(), texte: t }); if (this.journal.length > 200) this.journal = this.journal.slice(-200); };
  O._garder = function () { ecrire(this._cle, { def: this.def, confirmations: this.confirmations, journal: this.journal }); };
  O.gardien = function () { var ia = this.ia; return ia && ia.rapport ? essaye(function () { return ia.rapport(); }, null) : (this._gardien || null); };
  O.maitre = function () { var ia = this.ia, m = ia && ia._maitre; return m && m.rapport ? essaye(function () { return m.rapport(); }, null) : (this._maitreRapport || null); };
  O.fiche = function (k, v) { if (v === undefined && typeof k === 'string') return this.def[k]; if (typeof k === 'object') for (var x in k) this.def[x] = k[x]; else this.def[k] = v; this._garder(); return this.def; };
  O.references = function () { var R = IA && IA.references, ids = this.def.sujetsVisuels || []; if (!R) return null; var r = R.creer({ fetch: null }); var st = r.statut(ids); st.credits = r.credits(st.ok); return st; };
  O.veille = function (n) { return veille(this.def, { combien: n }); };
  O.originalite = function () { return originalite(this.def); };
  O.plan = function (o) { o = o || {}; var p = planNiveaux({ total: o.total || this.def.niveaux, graine: o.graine || this.def.graine, minutesParNiveau: this.def.minutesParNiveau }); this.etat.plan = p; this.etat.experiences = experiences(p); this._noter('Plan : ' + p.niveaux.length + ' niveaux, ' + this.etat.experiences.total + ' expériences.'); return p; };
  O.experiences = function () { if (!this.etat.plan) this.plan(); return this.etat.experiences; };
  O.equilibrer = function () { if (!this.etat.plan) this.plan(); var c = equilibrer(this.etat.plan); this.etat.sim = simuler(this.etat.plan, { minutesParNiveau: this.def.minutesParNiveau }); this._noter('Équilibrage : ' + c.corrige + ' niveau(x) ajusté(s), ' + this.etat.sim.heures.total + ' h estimées.'); return this.etat.sim; };
  O.simuler = function () { if (!this.etat.plan) this.plan(); this.etat.sim = simuler(this.etat.plan, { minutesParNiveau: this.def.minutesParNiveau }); return this.etat.sim; };
  O.validerPlan = function () { if (!this.etat.plan) this.plan(); return validerPlan(this.etat.plan); };
  O.planSon = function () { this.etat.son = planSon(this.etat.plan || this.plan(), this.def); return this.etat.son; };
  O.passerelles = function () { var f = fiche(this.id), liste = catalogue().filter(function (j) { return j.publie && j.id !== (f && f.id); }), meme = liste.filter(function (j) { return j.album || j.collection; }).slice(0, 8); return { jeuxConnus: catalogue().length, publies: catalogue().filter(function (j) { return j.publie; }).length, partagentLAlbum: meme.map(function (j) { return j.titre; }), idee: 'Relier l\'album et les letchis entre les jeux : un objet trouvé ici apparaît ailleurs.' }; };
  O.cahier = function () {
    var ctx = { realise: (this.def.niveauxCrees || 0) >= (this.etat.plan ? this.etat.plan.niveaux.length : NIVEAUX_MIN) && (this.def.experiencesCreees || 0) >= EXPERIENCES_MIN, def: this.def, plan: this.etat.plan, experiences: this.etat.experiences, sim: this.etat.sim, son: this.etat.son, gardien: this.gardien(), maitre: this.maitre(), cat: fiche(this.id) };
    var c = noterCahier(ctx, this.confirmations), moi = this;
    c.confirmer = function (id, note, preuve) { return moi.confirmer(id, note, preuve); };
    return c;
  };
  O.confirmer = function (id, note, preuve) {
    if (!LIGNES.some(function (l) { return l.id === id; })) return { ok: false, raison: 'Ligne inconnue : ' + id };
    if (!preuve) return { ok: false, raison: 'Une confirmation a besoin d\'une preuve (ce que tu as vu ou écouté).' };
    this.confirmations[id] = { note: borne(+note, 0, 10), preuve: String(preuve).slice(0, 200), date: new Date().toISOString() }; this._noter('Confirmé « ' + id + ' » : ' + note + ' / 10 (' + preuve + ')'); this._garder(); return { ok: true };
  };
  O.mesurer = function () {
    var moi = this, ia = this.ia; if (!ia || !ia.auditer) return Promise.resolve({ ok: false, raison: 'iakwfx n\'est pas chargé : ouvrir le jeu avec ?oeuvre=1.' });
    return ia.auditer({ duree: 8000 }).then(function (r) { moi._gardien = r; moi._noter('Mesure du Gardien : ' + r.total + ' / 100 (' + r.verdict + ').'); moi._garder(); return r; });
  };
  O.etapes = function () {
    var moi = this;
    return ETAPES.map(function (e) { var f = essaye(function () { return e.fait(moi); }, { ok: false, detail: 'erreur' }); return { id: e.id, nom: e.nom, statut: f.ok ? 'fait' : f.manuel ? 'à confirmer' : f.bloque ? 'bloqué' : 'à faire', detail: f.detail || '' }; });
  };
  O._suivante = function () {
    var moi = this, i, e, f;
    for (i = 0; i < ETAPES.length; i++) {
      e = ETAPES[i]; f = essaye(function () { return e.fait(moi); }, { ok: false });
      if (f.ok) continue;
      if (e.agir && !f.manuel && !f.bloque) { var r = essaye(function () { return e.agir(moi); }, null); moi._noter('Étape ' + e.nom + ' exécutée.'); moi._garder(); return { etape: e.nom, resultat: r, statut: 'fait' }; }
      return { etape: e.nom, statut: f.bloque ? 'bloqué' : 'à confirmer', raison: f.detail };
    }
    return { etape: null, statut: 'terminé' };
  };
  O._tout = function () {
    var sortie = [], s, garde = 0;
    do { s = this._suivante(); sortie.push(s); garde++; } while (s.statut === 'fait' && s.etape && garde < 30);
    /* les étapes qui attendent le jeu ouvert ne bloquent pas celles d'après : on passe aux suivantes déjà faisables */
    var moi = this; ETAPES.forEach(function (e) { var f = essaye(function () { return e.fait(moi); }, { ok: false }); if (!f.ok && e.agir && !f.manuel && !f.bloque) { essaye(function () { e.agir(moi); }); } });
    this._garder(); return { etapes: this.etapes(), derniere: sortie[sortie.length - 1] };
  };
  O.livraison = function () {
    var c = this.cahier(), g = this.gardien(), m = this.maitre(), moi = this;
    var ok = c.livrable && g && g.verdict === 'AAA' && m && !m.mesureInsuffisante && m.plaisir >= 80 && this.etat.plan && this.etat.plan.niveaux.length >= NIVEAUX_MIN && this.etat.experiences && this.etat.experiences.total >= EXPERIENCES_MIN;
    var raisons = [];
    if (!c.livrable) raisons.push('cahier : ' + c.verdict + ' (moyenne ' + c.moyenne + ' / 10, ' + c.faibles.length + ' ligne(s) sous ' + SEUIL_LIGNE + ', ' + c.aMesurer.length + ' non mesurée(s))');
    if (!g) raisons.push('Gardien : pas de mesure'); else if (g.verdict !== 'AAA') raisons.push('Gardien : ' + g.total + ' / 100 (' + g.verdict + ')');
    if (!m || m.mesureInsuffisante) raisons.push('Maître de jeu : mesure du plaisir trop courte ou absente'); else if (m.plaisir < 80) raisons.push('Plaisir de jeu : ' + m.plaisir + ' / 100 (il faut 80)');
    var notes = { jeu: this.id, date: new Date().toISOString(), version: VERSION, niveaux: this.etat.plan ? this.etat.plan.niveaux.length : 0, experiences: this.etat.experiences ? this.etat.experiences.total : 0, heures: this.etat.sim ? this.etat.sim.heures.total : null, cahier: { moyenne: c.moyenne, verdict: c.verdict }, gardien: g ? g.total : null, plaisir: m ? m.plaisir : null };
    this._noter(ok ? 'LIVRAISON ouverte.' : 'Livraison refusée : ' + raisons.join(' · ')); this._garder();
    return { ok: !!ok, message: ok ? 'Livrable : cahier ' + c.moyenne + ' / 10, AAA ' + g.total + ' / 100, plaisir ' + m.plaisir + ' / 100.' : 'Pas encore livrable : ' + raisons.join(' ; ') + '.', raisons: raisons, notesDeVersion: notes, ameliorations: c.faibles.concat(c.aMesurer).slice(0, 10).map(function (l) { return l.texte + (l.aide ? ' (' + l.aide + ')' : ''); }) };
  };
  O.porte = function () { var moi = this; return this.mesurer().then(function () { return moi.livraison(); }); };
  O.rapport = function () { var c = this.cahier(); return { oeuvre: VERSION, jeu: this.id, date: new Date().toISOString(), etapes: this.etapes(), cahier: c, veille: this.etat.veille || null, plan: this.etat.plan ? { niveaux: this.etat.plan.niveaux.length, extension: this.etat.plan.extension } : null, experiences: this.etat.experiences ? { total: this.etat.experiences.total, parCategorie: this.etat.experiences.parCategorie } : null, simulation: this.etat.sim || null, son: this.etat.son || null, playtest: this.etat.playtest || null, originalite: originalite(this.def), journal: this.journal.slice(-30) }; };
  O.texte = function () {
    var r = this.rapport(), c = r.cahier, l = ['Maître d\'œuvre ' + VERSION + ' · ' + r.jeu, 'Cahier : ' + c.moyenne + ' / 10 · ' + c.verdict, ''];
    l.push('ÉTAPES'); r.etapes.forEach(function (e) { l.push('  ' + (e.statut === 'fait' ? '✔' : e.statut === 'bloqué' ? '✗' : '…') + ' ' + e.nom + (e.detail ? ' : ' + e.detail : '')); });
    l.push('', 'CAHIER DES CHARGES'); c.parSection.forEach(function (s) { l.push('  ' + s.section + ' : ' + (s.moyenne == null ? '?' : s.moyenne) + ' / 10 (' + s.mesurees + '/' + s.lignes + ' mesurées)'); });
    if (c.faibles.length) { l.push('', 'SOUS ' + SEUIL_LIGNE + ' / 10'); c.faibles.forEach(function (x) { l.push('  - ' + x.texte + ' : ' + x.note); }); }
    if (c.aMesurer.length) { l.push('', 'À MESURER OU À CONFIRMER'); c.aMesurer.forEach(function (x) { l.push('  - ' + x.texte + (x.aide ? ' → ' + x.aide : '')); }); }
    if (r.simulation) { var h = r.simulation.heures; l.push('', 'DURÉE DE VIE : ' + h.total + ' h estimées (' + Object.keys(h.parCouche).map(function (k) { return k + ' ' + h.parCouche[k] + ' h'; }).join(', ') + ')'); l.push('  ' + h.confiance); }
    return l.join('\n');
  };
  O.html = function () {
    var c = this.cahier(), e = this.etapes(), h = '<div class="plan" style="margin-top:8px"><b>Maître d\'œuvre</b> · cahier ' + c.moyenne + ' / 10 · ' + echapper(c.verdict) + '</div>';
    e.forEach(function (x) { h += '<div class="plan">' + (x.statut === 'fait' ? '✔' : x.statut === 'bloqué' ? '✗' : '…') + ' ' + echapper(x.nom) + '</div>'; });
    return h;
  };
  O.arreter = function () { this._garder(); return true; };

  /* ===================================================================== branchement */
  var API = { version: VERSION, seuils: { moyenne: SEUIL_MOYENNE, ligne: SEUIL_LIGNE, niveaux: NIVEAUX_MIN, experiences: EXPERIENCES_MIN, heures: HEURES_MIN },
    creer: function (o) { return new Oeuvre(null, o || {}); },
    bibliotheque: function () { return BIBLIO.map(function (m) { return { id: m.id, famille: m.famille, nom: m.nom, vuChez: m.vuChez, gain: m.gain, partDesJeuxKwelafe: partDesJeux(m.drapeau), appris: !!m.appris }; }); },
    eviter: EVITER, veille: { faire: veille, originalite: originalite,
      apprendre: function (e) { if (!e || !e.id || !e.nom || !e.pourquoi || !e.adaptation || !e.vuChez) return false; if (BIBLIO.some(function (b) { return b.id === e.id; })) return false; e.famille = e.famille || 'indie'; e.gain = borne(+e.gain || 2, 1, 3); e.jeux = e.jeux || []; var copie = {}; Object.keys(e).forEach(function (k) { copie[k] = e[k]; }); ENSEIGNEES.push(copie); ecrire('kwfx-oeuvre-biblio', ENSEIGNEES); copie.appris = true; BIBLIO.push(copie); return true; },
      oublier: function (id) { var i = BIBLIO.findIndex(function (b) { return b.id === id && b.appris; }); if (i < 0) return false; BIBLIO.splice(i, 1); ENSEIGNEES = ENSEIGNEES.filter(function (x) { return x.id !== id; }); ecrire('kwfx-oeuvre-biblio', ENSEIGNEES); return true; } },
    planNiveaux: planNiveaux, validerPlan: validerPlan, experiences: experiences, equilibrer: equilibrer, simuler: simuler, playtest: playtest, planSon: planSon, noterCahier: noterCahier, lignes: LIGNES.map(function (l) { return { id: l.id, section: l.s, texte: l.t, bloquant: !!l.bloquant }; }),
    profils: PROFILS, chapitres: CHAPITRES.map(function (c) { return { id: c.id, nom: c.nom, clins: c.clins.slice() }; }), etapes: ETAPES.map(function (e) { return { id: e.id, nom: e.nom }; }) };
  KwFX.oeuvre = API;
  if (IA && IA.PROTO) {
    IA.PROTO.oeuvre = function (o) { if (this._oeuvre) { if (o && o.def) for (var k in o.def) this._oeuvre.def[k] = o.def[k]; return this._oeuvre; } this._oeuvre = new Oeuvre(this, o || {}); return this._oeuvre; };
    /* le panneau IA affiche aussi le Maître d'œuvre quand il tourne */
    if (IA.maitre && IA.maitre.etendre) {
      var htmlAvant = IA.maitre.etendre.PROTO.html;
      IA.maitre.etendre.PROTO.html = function () { var h = htmlAvant.call(this), ia = this.ia; return h + (ia && ia._oeuvre ? ia._oeuvre.html() : ''); };
    }
    IA.oeuvre = API;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
