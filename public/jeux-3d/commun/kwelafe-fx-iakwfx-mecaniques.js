/*!
 * iakwfx v3.0 « Mécaniques » : le Maître de jeu apprend les mécaniques qui marchent ailleurs, analyse chaque jeu et ajoute celles qui manquent
 * Kwélafé Production · kwelafeproduction.com
 *
 * Ce fichier prolonge le Maître de jeu (à charger APRÈS kwelafe-fx-iakwfx-maitre.js). Le Maître v2 règle le « feeling » du jeu (réponses, rythme, temps morts).
 * Ici, il apprend à ajouter de vraies MÉCANIQUES de jeu, tirées de ce qui fonctionne dans les jeux et applications qui retiennent leurs joueurs :
 * défis courts, étoiles par partie, séries visibles, record à rattraper, collection à compléter, progression de maîtrise, partage sans spoiler.
 *
 * Comment il les choisit : il connaît une bibliothèque de principes (KwFX.iakwfx.maitre.mecaniques.savoir, avec leurs sources), regarde le jeu en
 * cours (ce qui est affiché, ce qui se passe, le catalogue des autres jeux) et propose en premier ce qui manque et rapporte le plus.
 * Chaque ajout est réversible, discret, placé à un endroit libre de l'écran, et respecte la règle Kwélafé :
 * aucun achat caché, aucun minuteur qui culpabilise, aucune perte de série, aucune voix, rien qui change le score du jeu.
 *
 *   const m = fx.iakwfx({ jeu }).maitre({ auto: true, score: () => etat.score });
 *   m.mecaniques();                          // l'analyse : ce que le jeu a, ce qui lui manque, ce que le Maître propose
 *   m.appliquer('defiDePartie');             // ajouter une mécanique à la main (tout se retire avec m.retirer('defiDePartie'))
 *   KwFX.iakwfx.maitre.mecaniques.apprendre({ id, titre, source, principe, gain, detecte: 'regexp', conseil });   // lui enseigner un nouveau principe (gardé sur l'appareil)
 *
 * Avec ?maitre=1 (ou localStorage kwfx-maitre = 1), il s'en occupe tout seul : une mécanique à la fois, après 25 s de jeu au moins.
 * Option { mecaniques: false } pour les désactiver dans un jeu, { sans: ['partageSansSpoiler'] } pour en refuser une.
 */
(function (global) {
  'use strict';
  var KwFX = global.KwFX, doc = global.document;
  var IA = KwFX && KwFX.iakwfx, X = IA && IA.maitre && IA.maitre.etendre;
  if (!X) { if (global.console) console.error('Mécaniques : chargez kwelafe-fx-iakwfx-maitre.js avant ce fichier.'); return; }
  if (IA.maitre.mecaniques) return;
  var P = X.PROTO, U = IA.outils, VERSION = '3.0', RECOMPENSES = X.RECOMPENSES;
  var essaye = U.essaye, borne = U.borne, arrondi = U.arrondi;
  function maintenant() { return global.performance && global.performance.now ? global.performance.now() : Date.now(); }
  function mediane(t) { if (!t.length) return 0; var c = t.slice().sort(function (a, b) { return a - b; }); return c[Math.floor(c.length / 2)]; }
  function echapper(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ===================================================================== mémoire de l'appareil (jamais envoyée nulle part) */
  function lire(cle, defaut) { try { var t = global.localStorage.getItem(cle); return t ? JSON.parse(t) : defaut; } catch (e) { return defaut; } }
  function ecrire(cle, v) { try { global.localStorage.setItem(cle, JSON.stringify(v)); } catch (e) { /* jamais bloquant */ } }
  var TITRES = [{ nom: 'Ti zoizo', xp: 0 }, { nom: 'Zoizo des hauts', xp: 80 }, { nom: 'Paille-en-queue', xp: 250 }, { nom: 'Gardien du volcan', xp: 600 }, { nom: 'Gramoun sage', xp: 1200 }, { nom: 'Maître du péi', xp: 2400 }];
  /* douze médailles péi : une collection de 7 à 12 pièces paraît atteignable (Yu-kai Chou, collections) ; une médaille tous les 3 étoiles gagnées */
  var MEDAILLES = [['Letchi', '🍒'], ['Hibiscus', '🌺'], ['Paille-en-queue', '🐦'], ['Volcan', '🌋'], ['Vanille', '🌿'], ['Géranium', '🌸'], ['Case créole', '🏠'], ['Canne', '🎋'], ['Lagon', '🌊'], ['Flamboyant', '🌳'], ['Cyclone', '🌀'], ['Croix du Sud', '🌌']];
  var ETOILES_PAR_MEDAILLE = 3;
  function niveauDe(xp) { var i = 0; while (i + 1 < TITRES.length && xp >= TITRES[i + 1].xp) i++; return i; }

  /* ===================================================================== la bibliothèque de principes appris (paraphrasés, sources nommées) */
  var SAVOIR_MECA = [
    { id: 'serie-visible', titre: 'Voir sa série grandir', vuChez: 'jeux de match-3 et de course sans fin ; Wordle et Duolingo pour la série de jours', source: 'analyses Candy Crush (Octalysis), Duolingo « how streak builds habit »',
      principe: 'Une série ou un combo visible, qui chauffe quand elle monte, donne envie de ne pas la casser. La rupture reste douce : on ne punit pas.', gain: 2, remede: 'serieVisible',
      present: function (c) { return c.catalogue.serie || /s[ée]rie|combo|encha[iî]n|[×x]\s?\d/i.test(c.texte); } },
    { id: 'defi-court', titre: 'Un petit défi à portée de main', vuChez: 'missions du jour des jeux de puzzle ; objectif hebdomadaire de Duolingo', source: 'Deconstructor of Fun, « Daily missions in puzzles » ; Duolingo (objectif choisi)',
      principe: 'Un défi court et atteignable, avec un but écrit, structure la partie : on sait quoi viser. Il se renouvelle à chaque réussite, de plus en plus haut.', gain: 3, remede: 'defiDePartie',
      present: function (c) { return c.catalogue.objectifs || /d[ée]fi|mission|qu[eê]te|objectif|palier/i.test(c.texte); } },
    { id: 'etoiles-par-partie', titre: 'Une, deux ou trois étoiles à chaque partie', vuChez: 'Angry Birds et la plupart des jeux par niveaux', source: 'GameAnalytics, « Angry Birds 2 : le niveau du compte monte avec les étoiles »',
      principe: 'Trois étoiles donnent envie de rejouer une partie déjà réussie : la première est facile, la troisième demande de se dépasser.', gain: 3, remede: 'etoilesDeFin',
      present: function (c) { return c.catalogue.etoiles || /[★⭐☆]|[ée]toiles? (gagn|obten)/i.test(c.texte); } },
    { id: 'collection', titre: 'Une collection à compléter', vuChez: 'cartes à collectionner des jeux de puzzle (parmi les dix leviers de rétention du rapport App Annie)', source: 'Yu-kai Chou, « Collection sets » ; App Annie / PocketGamer.biz',
      principe: 'Une collection de 7 à 12 pièces attire : on la sent atteignable. Vers la moitié, la volonté de la finir monte nettement (effet Zeigarnik, progression offerte).', gain: 3, remede: 'maitriseDuJeu',
      present: function (c) { return c.catalogue.album || c.catalogue.collection || /collection|album|m[ée]daille/i.test(c.texte); } },
    { id: 'progression-maitrise', titre: 'Une progression qui se voit sur la durée', vuChez: 'progression linéaire et contenu annoncé à l\'avance dans les jeux de puzzle qui retiennent', source: 'PocketGamer.biz (App Annie), « top 10 retention tactics »',
      principe: 'Gagner un titre, un niveau de maîtrise, donne un but long qui s\'ajoute aux petits objectifs de chaque partie.', gain: 2, remede: 'maitriseDuJeu',
      present: function (c) { return c.catalogue.maitrise || /ma[iî]trise|\bxp\b|titre|niveau de/i.test(c.texte); } },
    { id: 'record-a-rattraper', titre: 'Un record à rattraper, en vue', vuChez: 'classements bâtis sur ce que le joueur fait déjà (puzzles, jeux de gestion)', source: 'Supersonic, « LiveOps competition » ; effet de gradient du but (Hull, Kivetz)',
      principe: 'Voir l\'écart avec son meilleur score donne envie d\'aller jusqu\'au bout. On ne l\'affiche que s\'il est vrai et proche : jamais de faux « presque ».', gain: 2, remede: 'recordFantome',
      present: function (c) { return /record|meilleur score|plus que \d/i.test(c.texte); } },
    { id: 'partage-sans-spoiler', titre: 'Partager son résultat sans rien révéler', vuChez: 'Wordle (grille de carrés), puzzles du jour', source: 'Northeastern, « What makes Wordle so great » ; Game Developer, Josh Wardle au GDC 2022',
      principe: 'Un résultat à partager en un geste, sans dévoiler la solution, fait connaître le jeu et crée une conversation. Ici : un petit texte avec le lien du site, jamais imposé.', gain: 1, remede: 'partageSansSpoiler',
      present: function (c) { return c.catalogue.partage || /partager|partage/i.test(c.texte); } },
    { id: 'rituel-du-jour', titre: 'Un rendez-vous par jour', vuChez: 'Wordle (une grille par jour), Spelling Bee, puzzles du jour', source: 'Wordle : un seul puzzle par jour pour tous ; UXmag, « psychology tricks that make Wordle addictive »',
      principe: 'Un rendez-vous quotidien court crée une habitude sans lasser : on repart content, on revient demain.', gain: 2, remede: null,
      conseil: 'À brancher dans le jeu : fx.finPartie(score) gère déjà le défi du jour. Il reste à l\'annoncer dès l\'accueil.',
      present: function (c) { return c.catalogue.defiDuJour || /du jour/i.test(c.texte); } },
    { id: 'serie-de-jours-douce', titre: 'Une série de jours qui pardonne', vuChez: 'Duolingo : le « gel de série » a réduit l\'abandon des séries menacées', source: 'blog.duolingo.com ; Lenny\'s Newsletter (600 expériences sur les séries)',
      principe: 'Une série de jours motive, mais sans filet elle décourage dès qu\'elle casse. Un jour de grâce gratuit rend la série humaine.', gain: 2, remede: null,
      conseil: 'À prévoir côté serveur des letchis : un jour de grâce offert par semaine, jamais acheté, jamais un message qui culpabilise.',
      present: function (c) { return c.catalogue.letchis || /s[ée]rie de jours|jours de suite/i.test(c.texte); } },
    { id: 'deux-niveaux-de-defi', titre: 'Le joueur choisit son niveau de défi', vuChez: 'paliers de difficulté proposés par les jeux casual', source: 'Smeddinck et al., CHI 2016 (cité par le Maître v2)',
      principe: 'Laisser choisir entre une façon tranquille et une façon exigeante de jouer évite l\'ennui comme la frustration.', gain: 2, remede: null,
      conseil: 'Deux modes à ajouter dans le jeu : « Mi vé zoué trankil » et « Mi rode problèm ».',
      present: function (c) { return c.catalogue.modes || /trankil|probl[eè]m/i.test(c.texte); } },
    { id: 'saison-et-fetes', titre: 'Du neuf qui suit le calendrier de l\'île', vuChez: 'événements et saisons des jeux casual', source: 'Supersonic, « LiveOps » (à doser : beaucoup de jeux en abusent)',
      principe: 'Un décor ou une récompense de saison (cyclone, fêtes, Noël) renouvelle un jeu sans en changer la règle. À doser, sans pression.', gain: 1, remede: null,
      conseil: 'Décor ou album de saison à ajouter via la météo KwFX.', present: function (c) { return c.catalogue.meteo || /saison|f[êe]te|no[eë]l/i.test(c.texte); } },
    { id: 'delegation-villageois', titre: 'Je touche, un villageois fait le geste', vuChez: 'jeux de ferme et de gestion où le joueur décide et les personnages agissent', source: 'principe de jeu de gestion (le joueur commande, le monde travaille) ; choix de conception Kwélafé, décembre 2026',
      principe: 'Un toucher envoie un villageois : il marche jusqu\'à la cible, travaille un instant, puis le geste se produit. Le monde paraît vivant et le joueur garde le plaisir de choisir. Trois règles : le toucher reçoit tout de suite une réponse (anneau, son), un repère au sol et une pastille montrent qui fait quoi, et rien ne bloque ni ne punit pendant la marche.', gain: 3, remede: null,
      conseil: 'À concevoir dans le jeu : une file de tâches, le villageois libre le plus proche, étapes marche puis travail puis effet à l\'arrivée (couper, planter, récolter, apporter), et un interrupteur dans les réglages pour reprendre la main. Modèle : ferme-pei/ouvriers.js.',
      present: function (c) { return c.catalogue.ouvriers || /villageois au travail|font les gestes/i.test(c.texte); } },
    { id: 'simulation-emploi-du-temps', titre: 'Chaque villageois vit sa vie (emploi du temps)', vuChez: 'Stardew Valley, RimWorld, Dwarf Fortress, Les Sims', source: 'conception des simulations de vie : routines quotidiennes des habitants, besoins de base (manger, dormir), versions de routine selon le jour ; choix Kwélafé, décembre 2026',
      principe: 'Un village qui vit tout seul paraît vrai : chaque habitant a un métier, se réveille, travaille, déjeune, rend visite à un ami, soupe, dort. Les habitants font des choses que le joueur peut observer et comprendre. Règle de lisibilité : un pictogramme au-dessus de la tête dit ce que fait chacun, et la routine change selon le jour (marché le matin, bal le samedi).', gain: 3, remede: null,
      conseil: 'À concevoir dans le jeu : une horloge de jeu (une journée dure quelques minutes), un métier ou deux par villageois, des phases (réveil, travail, repas, visite, soirée, nuit) et un lieu pour chaque activité. Modèle : ferme-pei/vie.js.',
      present: function (c) { return c.catalogue.simulation || /Jour \d+ ·|Bal du samedi|Au travail/i.test(c.texte); } },
    { id: 'ame-villageois', titre: 'Chaque villageois a une âme : caractère, besoins et sentiments', vuChez: 'Les Sims, RimWorld, Dwarf Fortress, Stardew Valley', source: 'agents autonomes à besoins et émotions (jeux de simulation de vie) ; choix Kwélafé, décembre 2026',
      principe: 'Un habitant paraît vivant quand il a un caractère propre (courageux ou peureux, bavard, fêtard, bosseur, pieux, gourmand), des besoins qui montent (faim, fatigue) et des sentiments qui réagissent au monde : peur pendant l’orage et le cyclone, joie pendant les fêtes et le marché, tristesse quand une kaz est cassée, colère après un vol. Ces sentiments changent ses choix (il se cache, se repose, va danser), sa vitesse et ses paroles, et il garde des souvenirs récents. Le chef de chantier doit les respecter : on ne donne pas de travail à quelqu’un de terrorisé ou épuisé.', gain: 4, remede: null,
      conseil: 'À concevoir dans le jeu : une âme par villageois (traits fixes tirés de son numéro), des sentiments entre 0 et 1 mis à jour chaque seconde selon le monde, un pictogramme du sentiment dominant au-dessus de la tête, des paroles créoles par sentiment, et une ambiance générale du village que le Maître d’œuvre et iakwfx peuvent lire. Modèle : ferme-pei/ame.js (tout tourne dans le navigateur, sans réseau).',
      present: function (c) { return c.catalogue.ame || /creerAme|majAme|âme des villageois/i.test(c.texte); } },
    { id: 'place-du-village-fetes', titre: 'Une place du village où se rassemblent marché, fêtes et célébrations', vuChez: 'Stardew Valley, Animal Crossing', source: 'calendriers de fêtes des jeux de village ; fête du vacoa (Saint-Philippe) et fête du chouchou (Salazie) ; décembre 2026',
      principe: 'Un lieu central donne un cœur au village : le marché y a lieu certains jours, les fêtes y ramènent tout le monde. Pendant une fête, les rôles se répartissent (on tresse, on mange, on danse), la place s’habille de guirlandes et de stands, et la nuit se termine par un feu d’artifice. Le calendrier se lit sur l’écran (jour, heure, fête du jour).', gain: 3, remede: null,
      conseil: 'À concevoir dans le jeu : une place pavée avec kiosque à musique, un calendrier de fêtes par semaine de jeu, des stands propres à chaque fête, des fusées qui montent puis éclatent le soir. Modèle : ferme-pei/vie.js (evtDuJour, EVT, feux d’artifice).',
      present: function (c) { return /evtDuJour|place du village|feu d’artifice|fusees/i.test(c.texte); } },
    { id: 'patrimoine-coutumes', titre: 'Le village respecte le patrimoine et les coutumes de La Réunion', vuChez: 'Kwélafé Production (patrimoine réunionnais)', source: 'recherches web : La Réunion Tourisme, Ministère de la Culture (fiches PCI), Ifremer, Hérodote ; décembre 2026',
      principe: 'Les coutumes réelles structurent la semaine : messe le dimanche, prière du vendredi à la mosquée, puja au temple tamoul, marché les mardi, jeudi et samedi, 20 désanm (fête de la Liberté), fête du vacoa et fête du chouchou, chasse aux guêpes, pêche à la vouve, barque de pêche traditionnelle. Chaque coutume est expliquée au joueur par un court « le saviez-vous » avec sa source, et les textes créoles sont à valider.', gain: 3, remede: null,
      conseil: 'À concevoir dans le jeu : un fichier de faits sourcés (ferme-pei/patrimoine.js), une liste de coutumes avec jour et heures, et un Maître d’œuvre qui ne dérange personne pendant le culte. Toujours citer la source et faire valider le créole avec l’Académie de La Réunion.',
      present: function (c) { return /patrimoine\.js|COUTUMES|le saviez-vous/i.test(c.texte); } },
    { id: 'economie-locale', titre: 'Une économie locale : monnaie, prix qui bougent, boutique et entraide', vuChez: 'Stardew Valley, Harvest Moon', source: 'économies de jeux de village (stocks, prix, petits dons entre voisins) ; décembre 2026',
      principe: 'Le marché et la boutique ont des prix qui varient avec le stock du jour, chaque famille a un garde-manger et une bourse, et les voisins s’entraident (une bouteille d’huile, un peu de farine). Quand le garde-manger se vide, le villageois va à la boutique ou demande à un voisin.', gain: 3, remede: null,
      conseil: 'À concevoir dans le jeu : une monnaie, un stock de la boutique, un prix de base et un prix du jour, un garde-manger par kaz et des dons entre voisins. Modèle : ferme-pei/vie.js (eco, PRIX, garde, bourse).',
      present: function (c) { return /PRIX_BASE|garde-manger|bourse\[/i.test(c.texte); } },
    { id: 'vrais-champs', titre: 'De vrais champs plutôt que de petites parcelles', vuChez: 'Stardew Valley, Farming Simulator', source: 'lisibilité des cultures dans les jeux de ferme ; demande de KWélafé, décembre 2026',
      principe: 'Un champ labouré d’un seul tenant, avec de longs sillons qui continuent d’une parcelle à l’autre, un talus d’herbe et des piquets aux coins, se lit comme un vrai champ. Les parcelles restent des cases tactiles, mais le joueur voit un paysage agricole et non des carreaux isolés.', gain: 2, remede: null,
      conseil: 'À concevoir dans le jeu : un fond de champ par zone, des tuiles collées sans espace, des sillons alignés, de petites fleurs sauvages qui poussent au hasard autour. Modèle : ferme-pei/jeu.js (champParcelle, FLEURS_SAUV).',
      present: function (c) { return /champParcelle|FLEURS_SAUV/i.test(c.texte); } },
    { id: 'besoins-livraisons', titre: 'Les besoins du village : demander, livrer, être payé', vuChez: 'Stardew Valley (commandes), Banished, Anno', source: 'demande de KWélafé, décembre 2026 ; conception de gestion à besoins',
      principe: 'Le joueur possède tous les objets (près de cinq cents). Chaque foyer consomme chaque jour (riz, bois de chauffe, huile, sel, savon), a besoin d\'outils pour travailler (sabre à canne, arrosoir, ligne de pêche...) et demande ce qui lui manque. Sans l\'outil la tâche est impossible. Sans nourriture : faim, puis mort, avec une tombe. Sans entretien : jardin flétri puis abandonné, kaz qui tombe en ruine. Le villageois paie avec une marge ; à crédit s\'il n\'a plus de sous, remboursé plus tard.', gain: 3, remede: null,
      conseil: 'Toujours prévenir avant le drame (message de faim, 2 à 3 jours de marge) ; un filet de sécurité pour les urgences (le Maître d\'œuvre livre la faim et la kaz en danger) ; un catalogue lisible par catégories. Modèle : ferme-pei/objets.js, besoins.js, vie.js (foyer, passeJour), jeu.js (ouvrirCommandes).',
      present: function (c) { return /creerFoyer|jourSuivant|ouvrirCommandes/i.test(c.texte); } },
    { id: 'calendrier-des-fetes', titre: 'Un calendrier de fêtes qui rythme l\'année', vuChez: 'Stardew Valley (festivals), Animal Crossing', source: 'festivals réunionnais : Pandialé, Cavadee, Dipavali, Nouvel an chinois, 20 désanm, Noël, Aïd, La Salette ; choix Kwélafé, décembre 2026',
      principe: 'L\'année de jeu compte douze mois de vingt-huit jours. Chaque fête a sa date, son décor, ses stands, ses plats et sa danse sur la place. La fête demande des objets (feu d\'artifice, lampes, lanternes, fleurs d\'offrande) que le joueur livre : sans feu d\'artifice livré, pas de feu le soir.', gain: 3, remede: null,
      conseil: 'Dates simplifiées, à valider avec des sources ; toujours une petite explication culturelle avec sa source (patrimoine.js). Modèle : ferme-pei/vie.js (CAL, EVT, demandeFete, feuOK).',
      present: function (c) { return /demandeFete|CAL\s*=/i.test(c.texte); } },
    { id: 'zero-chevauchement', titre: 'Règle d\'espace : rien ne se superpose', vuChez: 'bonnes pratiques d\'interface mobile ; demande de KWélafé, décembre 2026',  source: 'demande de KWélafé : trop de panneaux, des objets qui se chevauchent',
      principe: 'Deux éléments d\'interface ne se recouvrent jamais, et un objet du décor ne se pose jamais sur un bâtiment, un champ, une place ou un autre arbre. À l\'écran : les éléments fixes ont leur place ; l\'horloge et les messages passagers prennent la première place libre ; l\'aide se pose au-dessus de la barre ; au pire, le moins important s\'efface un instant. Dans le monde : des emprises interdites au décor et un écart minimal entre deux arbres.', gain: 3, remede: null,
      conseil: 'Tout nouvel élément passager passe par le régulateur (placement.js) au lieu d\'avoir une position fixe ; tout nouveau lieu déclare son emprise (EMPRISES). Test : fp.audit() doit renvoyer une liste vide. Modèle : ferme-pei/placement.js, jeu.js (EMPRISES, dansEmprise).',
      present: function (c) { return /creerPlacement|EMPRISES/i.test(c.texte); } },
    { id: 'zero-collision-batiments', titre: 'Aucune collision entre les bâtiments', vuChez: 'bonnes pratiques de jeux de gestion ; demande de KWélafé, décembre 2026', source: 'demande de KWélafé : aucune collision entre les bâtiments, kaz bien placées avec jardin fleuri',
      principe: 'Chaque bâtiment, lieu, parc et champ déclare son emprise visible, et deux emprises ne se recouvrent jamais (marge de quelques pixels). Chaque kaz a son jardin fleuri devant la porte, et la nuit les lampadaires s\'allument le long des routes.',
      conseil: 'Tout nouveau bâtiment s\'ajoute à la liste des emprises ; le test fp.collisions() doit renvoyer une liste vide. Modèle : ferme-pei/jeu.js (empreintes, collisions), parcs.js (lampadaires, parcs fleuris).',
      present: function (c) { return /collisions\s*\(|empreintes\s*\(/i.test(c.texte); } },
    { id: 'commerce-joueur-vend', titre: 'Le joueur vend : commerces et services du village', vuChez: 'jeux de gestion de village ; demande de KWélafé, décembre 2026', source: 'demande de KWélafé : mairie, secours, boulangerie, boutik et marché où c\'est le joueur qui vend',
      principe: 'Quand un villageois va dans un commerce (boulangerie, boutik, marché, mairie), il demande un produit et c\'est le joueur qui le lui vend depuis le carnet des commandes. Les services (mairie, pompiers, police, boulangerie) ont leurs propres besoins : sans matériel ils tombent en panne, et le village en subit les effets (feu de cuisine non éteint, voleur non arrêté, plus de pain).',
      conseil: 'Un commerce = une position, un horaire, une liste de produits et un foyer de service avec ses indispensables. La demande porte son lieu et son délai ; une commande non servie expire et le villageois repart déçu. Modèle : ferme-pei/commerces.js, vie.js (commande, passeJourServices).',
      present: function (c) { return /passeJourServices|commerces\.js/i.test(c.texte); } },
    { id: 'horloge-et-population', titre: 'Une horloge qui dit l\'heure, la date et le nombre d\'habitants', vuChez: 'Stardew Valley, Animal Crossing', source: 'demande de KWélafé, décembre 2026',
      principe: 'Une petite carte en haut de l\'écran donne l\'heure, le jour de la semaine, la date du mois de jeu, le nombre d\'habitants vivants, la fête ou le moment de la journée. Elle se range avec les autres éléments, jamais derrière la mini-carte.', gain: 2, remede: null,
      conseil: 'Compacte sur téléphone (heure et date seulement). Modèle : ferme-pei/vie.js (vie-horloge).',
      present: function (c) { return /vie-horloge/i.test(c.texte) && /habitant/i.test(c.texte); } },
    { id: 'evenement-bloquant', titre: 'Un événement bloque la vie du village, le joueur intervient', vuChez: 'RimWorld (conteur d\'incidents), Dwarf Fortress', source: 'conception RimWorld : des incidents qui génèrent des histoires, à condition que le jeu les rende lisibles ; choix Kwélafé, décembre 2026',
      principe: 'Le village tourne seul tant que rien ne se passe. De temps en temps un incident l\'arrête (arbre tombé sur la route, roue de charrette cassée) : un repère clignotant, un message et un bouton « voir » disent quoi faire, et un seul toucher règle le problème. Aucune punition : seul le temps perdu compte. Le joueur sert à débloquer, pas à tout faire.', gain: 3, remede: null,
      conseil: 'Un événement à la fois, jamais la nuit, un délai de repos après chaque résolution, et un rappel visible tant qu\'il bloque (pastille d\'alerte). Modèle : ferme-pei/vie.js (V.evt).',
      present: function (c) { return c.catalogue.simulation || /bloqu|Touche-le pour aider/i.test(c.texte); } },
    { id: 'chaine-de-production', titre: 'Chaîne de production visible (champ, charrette, usine, marché)', vuChez: 'jeux de gestion de village et d\'économie', source: 'principe des chaînes de production lisibles (matière, transport, transformation, vente) ; histoire de La Réunion : canne, café, girofle, charrette à bœufs',
      principe: 'Le joueur voit le chemin des produits : la canne est coupée au champ, la charrette à bœufs la porte à la rhumerie, le café et le girofle se vendent au marché. Chaque étape est un lieu et un personnage, ce qui rend l\'économie compréhensible et raconte le patrimoine.', gain: 2, remede: null,
      conseil: 'Un stock par étape, un véhicule ou un porteur visible entre deux lieux, et un gain affiché à l\'arrivée.',
      present: function (c) { return c.catalogue.simulation || /charrette|Marché lontan/i.test(c.texte); } },
    /* ===== JARDINAGE, PLANTATION, GESTION (4 déc. 2026) : ce que iakwfx a appris des jeux de ferme avant « Mon potager péi » ===== */
    { id: "jardin-cycle-de-gestes", titre: "Un cycle de gestes en étapes : préparer, creuser, semer, arroser, récolter", vuChez: "Stardew Valley (houe, graine, arrosoir) et la plupart des jeux de ferme", source: "Stardew Valley Wiki, Getting Started et Farming ; TheGamer, guide de culture",
      principe: "Chaque étape du jardin a son outil et son geste : on dégage le terrain, on travaille le sol, on plante, on arrose, on récolte. Le joueur apprend l'ordre en faisant, et chaque geste réussi change l'état de la case, ce qui donne une réponse visible tout de suite. Un outil posé sur la mauvaise étape ne punit pas : un petit message dit ce qu'il faut faire d'abord.", gain: 3, remede: null,
      conseil: "Un outil par étape, un état visible par case (herbes, terre dure, terre meuble, trou, graine, pousse), et un message doux quand l'ordre n'est pas bon.",
      present: function (c) { return c.catalogue.jardinage || /d[ée]sherb|gratt|arros|semer|plantoir|r[ée]colt/i.test(c.texte); } },
    { id: "jardin-croissance-visible", titre: "Voir la plante grandir par étapes", vuChez: "Stardew Valley, FarmVille", source: "Stardew Valley Wiki, Farming (on reconnaît la récolte à l'aspect) ; étude de J. Söbke sur FarmVille (images à des stades de maturité bien définis)",
      principe: "Une plante qui change d'aspect à des stades nets (graine, levée, feuilles, fleur, fruit mûr) rend l'attente agréable et dit au joueur quand agir. Le fruit mûr doit se reconnaître d'un coup d'œil, avec une petite lueur ou un léger balancement.", gain: 3, remede: null,
      conseil: "Quatre ou cinq stades dessinés, une barre fine de croissance, et un signal net quand c'est mûr.",
      present: function (c) { return c.catalogue.jardinage || /pousse|m[uû]r|stade|levée/i.test(c.texte); } },
    { id: "jardin-arrosage-sans-punition", titre: "Un arrosage qui freine la plante sans la tuer", vuChez: "Stardew Valley (la plante s'arrête de grandir), Hay Day (pas de flétrissement)", source: "BlueStacks, guide débutant Stardew Valley ; Gamasutra / Game Developer, « Beyond wither » ; Mark Skaggs (Zynga) sur le flétrissement dans FarmVille",
      principe: "Une plante sans eau cesse de grandir mais ne meurt pas : le joueur perd du temps, jamais son travail. Les concepteurs de FarmVille ont constaté que voir une plante brunir déçoit déjà, et Hay Day a renoncé au flétrissement. Chez Kwélafé, le manque d'eau ralentit seulement, avec une feuille qui penche, et la pluie arrose gratuitement.", gain: 3, remede: null,
      conseil: "Jauge d'eau par case, plante qui penche au lieu de mourir, pluie qui remplit les jauges.",
      present: function (c) { return /arros|eau|pluie/i.test(c.texte); } },
    { id: "jardin-choix-des-cultures", titre: "Des cultures rapides, moyennes et lentes", vuChez: "Stardew Valley, jeux de ferme mobiles", source: "Summer Engine, « How to make a game like Stardew Valley » (trois cultures aux durées et valeurs différentes) ; Stardew Valley Wiki (saisons et durées)",
      principe: "Une culture rapide et peu chère, une moyenne, une lente et précieuse : le premier vrai choix du jeu est « que planter maintenant ? ». Les cultures se débloquent peu à peu pour garder de la nouveauté.", gain: 2, remede: null,
      conseil: "Donner à chaque culture une durée, une valeur et un besoin en eau différents, et en débloquer une nouvelle tous les quelques niveaux.",
      present: function (c) { return c.catalogue.jardinage || /culture|graine|semence/i.test(c.texte); } },
    { id: "jardin-gestes-en-glissant", titre: "Travailler plusieurs cases d'un seul geste", vuChez: "Story of Seasons (semer, labourer, arroser plusieurs cases), jeux de ferme à glisser-déposer", source: "PC Gamer, aperçu de Story of Seasons : Grand Bazaar ; Itch.io, Max Farm (actions continues en glissant)",
      principe: "Le même geste répété sur vingt cases lasse. Glisser le doigt sur plusieurs cases ou améliorer l'outil pour agir sur une zone fait gagner du temps et donne un sentiment de puissance, sans retirer le plaisir de choisir où agir.", gain: 3, remede: null,
      conseil: "Appliquer l'outil à toutes les cases survolées pendant un glissement, et offrir une amélioration d'outil (arrosoir large, griffe double).",
      present: function (c) { return /glisse|d[ée]pose|plusieurs cases/i.test(c.texte); } },
    { id: "jardin-qualite-et-engrais", titre: "Soigner la terre pour une meilleure récolte", vuChez: "Stardew Valley (engrais de qualité, sol qui retient l'eau, arroseurs)", source: "Stardew Valley Wiki, Farming (qualité des récoltes selon engrais et compétence) ; Giant Bomb, Stardew Valley",
      principe: "Un sol bien préparé, amendé et paillé donne une récolte de meilleure qualité, donc plus de points. Le soin se voit et se récompense : le joueur comprend que bien faire compte plus que faire vite.", gain: 2, remede: null,
      conseil: "Trois niveaux de qualité d'après les soins reçus (herbes enlevées, eau suivie, paillage) et une étoile ou une lueur sur le fruit de qualité.",
      present: function (c) { return /qualit[ée]|paill|compost|engrais/i.test(c.texte); } },
    { id: "jardin-commandes-et-vente", titre: "Des commandes à servir avec la récolte", vuChez: "Hay Day, Township, FarmVille 3", source: "Stanislav Stankovic (concepteur sur Hay Day et SimCity BuildIt), « Simulation games: quirks of genre » ; Game Developer, « Game monetization design: Analysis of Hay Day »",
      principe: "La récolte sert à quelque chose : une commande du marché demande trois carottes et deux tomates, la livraison rapporte des pièces et de l'expérience. Le joueur a toujours un but proche, et la boucle plante, récolte, livre, améliore se referme.", gain: 3, remede: null,
      conseil: "Une commande visible en haut de l'écran, avancement affiché, récompense claire à la livraison. Aucun achat pour la sauter.",
      present: function (c) { return c.catalogue.simulation || /commande|march[ée]|livre|vendre/i.test(c.texte); } },
    { id: "jardin-trois-boucles", titre: "Trois boucles : la minute, la journée, la saison", vuChez: "jeux de ferme mobiles, Stardew Valley", source: "Marketland Plus, document de conception (boucles minute, heure, session) ; Sean King, module « Farming life sim » (que fait-on de cette journée ?)",
      principe: "Dans la minute : un geste satisfaisant à chaque toucher. Dans la journée : un petit objectif (la commande). Sur la durée : de nouvelles cultures et outils. Un jeu de jardin tient quand les trois boucles se nourrissent. Les minuteurs qui culpabilisent restent interdits chez Kwélafé : on ne perd jamais ce qu'on a planté.", gain: 2, remede: null,
      conseil: "Un geste qui fait des étincelles, une commande par partie, des cultures et outils qui s'ouvrent avec les niveaux.",
      present: function (c) { return /niveau|objectif|commande/i.test(c.texte); } },
    { id: "jardin-herbes-et-paillage-reunion", titre: "Les mauvaises herbes reviennent, le paillage les calme (vrai jardinage réunionnais)", vuChez: "guides de jardinage naturel de La Réunion", source: "TCO, « Guide du jardinage au naturel » (désherber sur sol humide pour sortir les racines, avant la montée en graines ; le paillage couvre le sol) ; DEAL Réunion et association arTerre, « Jardin MarMay »",
      principe: "Désherber est plus efficace sur sol humide, car les racines sortent ; on arrache les herbes avant qu'elles montent en graines ; le paillage garde l'humidité et limite les herbes. Dans le jeu, une herbe arrachée après la pluie vient d'un seul geste, et une case paillée se dessèche moins vite et repousse moins d'herbes.", gain: 3, remede: null,
      conseil: "Herbes qui repoussent doucement, un geste plus facile après la pluie, et un paillage à poser qui ralentit à la fois la soif et les herbes.",
      present: function (c) { return /mauvaises? herbes?|paill|sarcl/i.test(c.texte); } },
    { id: "jardin-saison-et-terroir-reunion", titre: "Cultures de saison et de terroir réunionnais", vuChez: "calendrier des fruits et légumes de saison de La Réunion", source: "DAAF Réunion et Chambre d'agriculture / AROP-FL, calendrier des fruits et légumes de saison péi",
      principe: "Un légume pousse mieux et coûte moins cher en pleine saison. Faire jouer avec les vraies cultures de l'île (carotte, tomate, brèdes, chouchou, piment, songe, patate douce, ananas, fraise) enseigne le terroir et rend le jeu fidèle. Les durées du jeu sont raccourcies pour jouer ; il faut le dire au joueur.", gain: 2, remede: null,
      conseil: "Une fiche savoir par culture, vérifiée avant d'être écrite, et la mention « durée raccourcie pour le jeu ».",
      present: function (c) { return /saison|terroir|p[ée]i/i.test(c.texte); } },
    { id: "jardin-rythme-des-gestes", titre: "Récompenser le rythme des gestes, sans jamais punir la pause", vuChez: "jeux de ferme à glisser-déposer, jeux d'enchaînement (combo)", source: "Game Developer, analyses de boucles de jeu mobile (enchaînement et sensation de flux) ; Itch.io, Max Farm (actions continues)",
      principe: "Quand le joueur enchaîne ses gestes, un petit bonus et un filet de lumière le félicitent. Si la chaîne se rompt, elle repart simplement : aucune perte, aucun message négatif. Le bonus est plafonné pour ne pas gonfler le score.", gain: 2, remede: null,
      conseil: "Un filet doré qui se vide seul, un bonus tous les 5 gestes plafonné, et jamais de reproche quand on s'arrête.",
      present: function (c) { return /rythme|encha[iî]n|cha[iî]ne|de suite/i.test(c.texte); } },
    { id: "jardin-plantes-amies", titre: "Le compagnonnage : des voisins différents poussent mieux", vuChez: "guides de jardinage naturel, jeux de ferme à voisinage (Stardew Valley, Farm Together)", source: "TCO, « Guide du jardinage au naturel » (associer les cultures) ; Stardew Valley Wiki, Farming (agencement des parcelles)",
      principe: "Placer deux légumes différents côte à côte les fait pousser un peu plus vite. Le joueur réfléchit à l'agencement de sa parcelle, ce qui donne de la profondeur sans règle compliquée. Un petit cœur vert montre le bonus.", gain: 2, remede: null,
      conseil: "Un bonus modeste (jusqu'à +24 %), visible par un cœur vert entre les cases, expliqué une seule fois.",
      present: function (c) { return /amies?|compagnon|voisin/i.test(c.texte); } },
    { id: "jardin-abeille-surprise", titre: "Un visiteur bienvenu : l'abeille qui aide, jamais obligatoire", vuChez: "événements aléatoires des jeux de ferme (visiteurs, animaux)", source: "Game Developer, « Beyond wither » (récompenses surprises sans pénalité) ; Summer Engine, « How to make a game like Stardew Valley » (événements du jour)",
      principe: "Un petit événement rare, joyeux et facultatif (une abeille à toucher pour aider les plantes) casse la routine et apprend la pollinisation. Il ne punit jamais celui qui l'ignore.", gain: 2, remede: null,
      conseil: "Une apparition toutes les 25 à 35 secondes au plus, qui s'en va seule, avec une phrase douce.",
      present: function (c) { return /abeille|pollinis|visiteur/i.test(c.texte); } },
    { id: "jardin-jamais-d-attente", titre: "Toujours une action à portée : jamais plus de 1,5 seconde sans savoir quoi faire", vuChez: "jeux de ferme et de gestion mobiles (Hay Day, Township, Stardew Valley)", source: "Game Developer, analyse de Hay Day (une boucle de tâches qui se relaient : planter, récolter, vendre) ; Google Play, « Understanding games that retain » (relancer vite la boucle)",
      principe: "Dans un jeu de ferme, il y a toujours une tâche prête : une plante à arroser, une récolte mûre, un panier à vendre. Si le joueur ne touche rien pendant moins d'une seconde, une main et un halo lui montrent la prochaine tâche, avec cet ordre : vendre, récolter, arroser, désherber, préparer la terre, semer. Une plante bien arrosée pousse plus vite, ce qui donne toujours une raison d'arroser.", gain: 3, remede: null,
      conseil: "Une main qui rebondit sur la case utile après 0,9 s d'inactivité, le bouton de l'outil qui pulse, et au moins une tâche utile à tout instant.",
      present: function (c) { return /aide|main|conseil|prochaine t[aâ]che|inactiv/i.test(c.texte); } },
    { id: "jardin-recolte-jouissive", titre: "Une coupe qui fait plaisir à entendre et à voir", vuChez: "jeux « juicy » (Vlambeer, Fruit Ninja, jeux de ferme), principes de « game feel »", source: "Martin Jonasson et Petri Purho, « Juice it or lose it » (GDC Europe 2012) ; Jan Willem Nijman, Vlambeer, « The art of screenshake » (2013) ; Steve Swink, Game Feel (2008)",
      principe: "Chaque récolte déclenche, en même temps, un coup de lame blanc, du jus de la couleur du légume, des éclats, une petite secousse, un son qui monte d'une note à chaque geste enchaîné, et un légume qui s'envole vers le panier. Plus la récolte est belle, plus l'effet est fort. Les effets restent courts pour ne pas cacher le jeu.", gain: 3, remede: null,
      conseil: "Son aigu qui grimpe avec l'enchaînement, éclat de la couleur de la culture, secousse de 0,1 à 0,25 s, et un seul gros texte par geste.",
      present: function (c) { return /jus|tranch|coupe|lame|[eé]clat|secousse|jouissi/i.test(c.texte); } },
    { id: "jardin-vendre-vite", titre: "Récolter puis vendre vite : la fraîcheur rapporte", vuChez: "Hay Day (étal au bord de la route et commandes), FarmVille, Township", source: "Game Developer, « Game monetization design: Analysis of Hay Day » (vente de la récolte, commandes) ; Stanislav Stankovic, « Simulation games: quirks of genre » (boucle produire puis livrer)",
      principe: "La récolte va d'abord dans un panier, puis le joueur la vend au marché d'un geste. Plus la marchandise est vendue vite après la cueillette, plus elle rapporte (jusqu'à +50 %), et un lot vendu tout frais donne un bonus. Cela crée une boucle complète : planter, soigner, couper, vendre, et pousse à aller vite sans minuteur qui culpabilise.", gain: 3, remede: null,
      conseil: "Un panier visible, un bouton Vendre qui pulse dès qu'il contient quelque chose, un bonus de fraîcheur affiché (« +41 frais ») et un bonus de lot.",
      present: function (c) { return /vend|march[eé]|fra[iî]cheur|panier|livrer/i.test(c.texte); } },
    { id: "jardin-nettoyer-toute-la-surface", titre: "Nettoyer toute la surface : un geste continu, une progression qu'on voit", vuChez: "PowerWash Simulator (nettoyage par passages visibles), Stardew Valley (désherber et bêcher), Animal Crossing (arracher les mauvaises herbes)", source: "FuturLab, PowerWash Simulator (2022) ; Stardew Valley Wiki, « Farming » ; Nintendo, Animal Crossing: New Horizons (mauvaises herbes à arracher)",
      principe: "Au lieu d'un toucher qui efface toute une case, le joueur passe le doigt sur toute la surface : chaque touffe d'herbe s'arrache une à une, chaque carreau de terre dure se gratte, et la case change de couleur au fil du nettoyage. Il voit la progression morceau par morceau, et les derniers carreaux brillent pour montrer où finir. Plusieurs passages sont nécessaires : le geste devient précis, régulier et très satisfaisant.", gain: 3, remede: null,
      conseil: "Découper la case en touffes ou en petits carreaux, relier les points touchés par un segment pour ne rien oublier quand le doigt va vite, faire tomber de la terre et des feuilles à chaque geste, faire briller les derniers morceaux.",
      present: function (c) { return /glisse|gratt|nettoy|toute la surface|passage/i.test(c.texte); } },
    { id: "jardin-creuser-par-coups", titre: "Creuser en plusieurs coups : chaque coup compte", vuChez: "Animal Crossing: New Horizons (creuser à la pelle), Stardew Valley (bêcher le sol)", source: "Nintendo, Animal Crossing: New Horizons ; ConcernedApe, Stardew Valley (travail du sol)",
      principe: "Un trou se creuse en plusieurs coups de plantoir (quatre ici). À chaque coup la terre jaillit et retombe, le son monte d'une note, un compteur 1/4, 2/4 s'affiche et le trou s'agrandit à vue d'œil. Le dernier coup déclenche une petite fête. Un geste répété dont le résultat grandit crée un rythme agréable et donne envie d'enchaîner.", gain: 2, remede: null,
      conseil: "Faire grandir le trou à chaque coup, projeter de la terre qui retombe, monter la hauteur du son à chaque coup, afficher 2/4 puis fêter le dernier coup.",
      present: function (c) { return /creus|trou|plantoir|tapot|coup/i.test(c.texte); } },
    { id: "atelier-etapes-gestes-vrais", titre: "Un atelier en étapes : chaque étape reprend un vrai geste", vuChez: "Cooking Mama (une recette en mini-gestes tactiles), PowerWash Simulator (gestes répétés satisfaisants), Papa's Freezeria (fabriquer un produit étape par étape)", source: "Office Create, Cooking Mama (2006) ; FuturLab, PowerWash Simulator (2022) ; Flipline Studios, Papa's Freezeria (2010)",
      principe: "Un produit péi (miel, poisson, jus de canne, bonbons coco) se fabrique en 4 ou 5 étapes courtes, chacune avec son geste : passer le doigt pour que les éléments tombent un à un (écailles, opercules, feuilles, copeaux), tourner une manivelle, tenir pour verser jusqu'au trait, toucher, glisser. Chaque étape finie affiche un fait vrai (par exemple : on écaille de la queue vers la tête), le joueur apprend la vraie procédure en la faisant. Un geste fait à l'envers glisse sans rien enlever : jamais de punition.", gain: 3, remede: null,
      conseil: "Une frise des étapes qui se coche, une consigne courte, une main d'aide après une seconde sans geste, un son réaliste par geste, un fait à la fin de chaque étape, un produit présenté à la fin de chaque tour.",
      present: function (c) { return /[eé]tape|[eé]cailler|op[eé]rcule|manivelle|presser|r[aâ]per|remuer|dresser|verser/i.test(c.texte); } },
    { id: "atelier-serie-parfaite", titre: "Une série parfaite : deux gestes réussis de suite font un bonus", vuChez: "Cooking Mama (enchaîner les mini-gestes réussis), Guitar Hero (série de notes justes), Candy Crush (enchaînements)", source: "Office Create, Cooking Mama (2006) ; Harmonix, Guitar Hero (2005) ; King, Candy Crush Saga (2012)",
      principe: "Quand le joueur réussit très bien deux étapes à la suite, il gagne des points en plus, un peu plus à chaque étape parfaite, et la meilleure série s'affiche à la fin. Une étape moins réussie remet seulement la série à zéro : jamais de punition, jamais de points retirés. Le rythme et la précision sont récompensés.", gain: 3, remede: null,
      conseil: "Compter les étapes de suite à 90 % de soin ou plus, ajouter 20 points par étape de série à partir de la deuxième, faire sonner une note qui monte, afficher la meilleure série dans le bilan.",
      present: function (c) { return /s[ée]rie parfaite|bonus/i.test(c.texte); } },
    { id: "atelier-trier-par-type", titre: "Trier par type : chaque objet va dans sa bonne caisse", vuChez: "Papers Please (trier ce qui passe ou non), Unpacking (ranger chaque objet à sa place), Stardew Valley (ranger la récolte dans les coffres)", source: "Lucas Pope, Papers Please (2013) ; Witch Beam, Unpacking (2021) ; ConcernedApe, Stardew Valley (2016)",
      principe: "Plusieurs pots d'un même produit, de types différents (miel de letchi, miel de baies roses), sont à glisser chacun dans la caisse qui porte son nom. Le joueur lit, compare et décide : l'erreur ramène simplement le pot à sa place. À la fin, un fait vrai explique d'où vient chaque produit.", gain: 3, remede: null,
      conseil: "Deux ou trois caisses bien étiquetées, un compteur par caisse, des objets qui se distinguent par la couleur ET par le texte, un retour doux en cas d'erreur.",
      present: function (c) { return /caisse|[eé]tiquet|classe/i.test(c.texte); } },
    { id: "atelier-couper-en-morceaux", titre: "Couper en morceaux : un trait à franchir, un son qui satisfait", vuChez: "Fruit Ninja (trancher d'un geste), Cooking Mama (couper les ingrédients), Cut the Rope (couper au bon endroit)", source: "Halfbrick, Fruit Ninja (2010) ; Office Create, Cooking Mama (2006) ; ZeptoLab, Cut the Rope (2010)",
      principe: "Des traits en pointillé marquent où couper. Le joueur passe le doigt en travers de chaque trait : la coupe se creuse, un bruit net retentit et une petite note monte. Quand tous les traits sont coupés, le produit est prêt. Un geste simple, rapide, très satisfaisant.", gain: 3, remede: null,
      conseil: "Pointillés bien visibles, rainure qui se creuse à chaque coupe, son net de couteau, et une zone de coupe assez large pour un doigt sur tablette.",
      present: function (c) { return /coupe|couper|d[ée]couper|tranche/i.test(c.texte); } },
    { id: "simulation-saisons-floraisons", titre: "Suivre les saisons : chaque floraison offre sa récolte", vuChez: "Stardew Valley (chaque saison ses cultures), Apico (les fleurs donnent les types de miel), Farming Simulator (planifier l'année)", source: "ConcernedApe, Stardew Valley (2016) ; Rarebyte, Apico (2021) ; Giants Software, Farming Simulator (2008)",
      principe: "Le calendrier devient le moteur du jeu : à La Réunion les baies roses fleurissent de mars à mai, les letchis en août et septembre, la forêt toute l'année. Le joueur lit la miellée du moment, déplace ses ruches (transhumance) et apprend ainsi quand fleurit chaque arbre, sans jamais être puni d'avoir raté une saison.", gain: 3, remede: null,
      conseil: "Une ligne claire « fleur du moment : grosse miellée / peu de nectar », un calendrier qui avance par boutons « 1 jour » et « 7 jours », une pause automatique quand un événement demande de l'attention.",
      present: function (c) { return /saison|floraison|miell[ée]e|transhumance|calendrier/i.test(c.texte); } },
    { id: "simulation-colonie-vivante", titre: "Une colonie vivante : observer, soigner, agrandir", vuChez: "Apico (entretenir ses abeilles), Banished (faire vivre une petite population), RimWorld (événements qui obligent à réagir)", source: "Rarebyte, Apico (2021) ; Shining Rock Software, Banished (2014) ; Ludeon Studios, RimWorld (2018)",
      principe: "Chaque ruche a sa population, son couvain, ses réserves et sa reine, que le joueur ne connaît vraiment qu'en la visitant. Les imprévus réels (essaimage, fourmis, faim, cyclone, loque américaine) arrivent avec un signe avant-coureur et un remède simple, ce qui apprend à observer plutôt qu'à subir.", gain: 4, remede: null,
      conseil: "Des jauges visibles pour ce qu'on voit de l'extérieur, « à visiter » pour le reste, un événement toujours annoncé avant ses effets, un remède à un bouton, et un fait de carnet à chaque situation rencontrée.",
      present: function (c) { return /colonie|ruche|reine|essaim|cyclone|loque|couvain/i.test(c.texte); } },
    { id: "simulation-de-la-matiere-a-la-vente", titre: "De la matière première à la vente : chaque étape augmente la valeur", vuChez: "Dave the Diver (pêcher puis cuisiner puis servir), Two Point Hospital (une chaîne qui s'améliore), Papers Please (qualité et confiance)", source: "Mintrocket, Dave the Diver (2023) ; Two Point Studios, Two Point Hospital (2018) ; Lucas Pope, Papers Please (2013)",
      principe: "Le même miel vaut plus en pot étiqueté vendu à un client qu'en vrac à la coopérative. Récolter à maturité, extraire, écumer, laisser reposer, mettre en pot puis étiqueter augmentent la qualité, la confiance des clients et donc le prix. Le joueur choisit entre aller vite (moins payé) et soigner (mieux payé).", gain: 4, remede: null,
      conseil: "Deux vitesses pour chaque étape : le geste soigné et la version rapide, un prix qui monte avec le soin, une vente sûre mais moins chère, et des commandes de clients qui demandent un niveau de soin.",
      present: function (c) { return /vendre|vente|coop[ée]rative|commande|client|prix|argent/i.test(c.texte); } },
    { id: "atelier-calmer-puis-trier", titre: "Préparer avant de récolter : calmer, puis trier ce qui est mûr", vuChez: "Apico (jeu d'apiculture : entretenir les ruches avant de récolter), Papers Please (trier ce qui passe ou non), Cooking Mama (préparer avant de cuisiner)", source: "Rarebyte, Apico (2021) ; Lucas Pope, Papers Please (2013) ; Office Create, Cooking Mama (2006)",
      principe: "Avant la récolte du miel, deux étapes de préparation donnent du sens au geste : on touche les abeilles agitées pour les calmer avec la fumée (chaque bouffée fait un nuage et un bourdonnement qui s'apaise), puis on glisse les cadres bien fermés vers la caisse de récolte et on remet les autres dans la ruche. Le joueur apprend qu'un miel est mûr quand les alvéoles sont fermées, et il fait un vrai choix avant de produire.", gain: 3, remede: null,
      conseil: "Mettre une étape de préparation avant la fabrication, faire un tri par glisser avec deux zones claires et un compteur par zone, changer l'ordre des cadres à chaque partie, ne jamais punir une erreur (le cadre revient simplement à sa place), donner un fait vrai à la fin.",
      present: function (c) { return /enfum|fum[ée]e|cadre|ruche|calmer les abeilles/i.test(c.texte); } },
    { id: "jardin-engrais-et-tri", titre: "Engrais, tri et cajette : prendre soin avant de vendre", vuChez: "Hay Day (engrais pour accélérer les cultures), Stardew Valley (engrais et qualité des récoltes), Papers Please (trier avant de livrer)", source: "Supercell, Hay Day (engrais) ; ConcernedApe, Stardew Valley (Fertilizer, qualité des récoltes)",
      principe: "Un bouton engrais accélère la pousse d'une plante, une seule fois par plante. Avant la vente, certains légumes demandent un geste de soin : enlever les feuilles abîmées en passant le doigt, puis ranger les produits propres dans une cajette en les glissant. Le joueur comprend que le soin donne de la qualité, et la vente en profite.", gain: 3, remede: null,
      conseil: "Limiter l'engrais à un seul usage par plante, montrer la plante qui grandit plus vite, laisser le joueur couper les feuilles abîmées d'un geste continu, puis glisser les légumes propres dans la cajette.",
      present: function (c) { return /engrais|feuilles ab[iî]m|nettoy[eé]|cajette|caisse|trier/i.test(c.texte); } },
    { id: 'rejouer-en-un-toucher', titre: 'Rejouer en un seul toucher', vuChez: 'jeux casual à parties courtes', source: 'Google Play, « Understanding games that retain »',
      principe: 'Une partie courte et un bouton Rejouer immédiat créent la boucle « encore une ».', gain: 2, remede: null,
      conseil: 'Mettre un bouton Rejouer bien visible sur l\'écran de fin.', present: function (c) { return /rejouer|encore une|rejoue|recommencer/i.test(c.texte); } }
  ];
  /* ce que le propriétaire (ou Claude) enseigne au Maître reste sur l'appareil et s'ajoute à la bibliothèque */
  var ENSEIGNES = lire('kwfx-meca-apprises', []);
  function integrer(e) {
    if (!e || !e.id || !e.titre || SAVOIR_MECA.some(function (s) { return s.id === e.id; })) return false;
    var re = null; if (e.detecte) re = essaye(function () { return new RegExp(e.detecte, 'i'); }, null);
    SAVOIR_MECA.push({ id: e.id, titre: e.titre, vuChez: e.vuChez || '', source: e.source || 'enseigné', principe: e.principe || '', gain: borne(+e.gain || 1, 1, 3), remede: (e.remede && X.REMEDES[e.remede]) ? e.remede : null,
      conseil: e.conseil || '', appris: true, present: function (c) { return re ? re.test(c.texte) : false; } });
    return true;
  }
  ENSEIGNES.forEach(integrer);

  /* ===================================================================== petits outils d'écran */
  var CSS_ID = 'kwia-meca-css';
  function style() {
    if (doc.getElementById(CSS_ID) || !doc.head) return;
    var s = doc.createElement('style'); s.id = CSS_ID;
    s.textContent = '@keyframes kwiaEtoile{from{transform:scale(.4) rotate(-20deg);opacity:0}to{transform:none;opacity:1}}@keyframes kwiaPouls{50%{transform:scale(1.12)}}@keyframes kwiaEntre{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}' +
      '.kwia-pastille{position:fixed;width:fit-content;z-index:2147482000;pointer-events:none;padding:5px 12px;border-radius:999px;background:rgba(18,30,48,.78);border:1px solid rgba(255,215,110,.55);color:#fff;font:800 14px/1.2 system-ui,sans-serif;white-space:nowrap;box-shadow:0 0 12px rgba(255,200,80,.2);transition:opacity .35s;opacity:0}' +
      '.kwia-pastille.on{opacity:1}.kwia-pastille i{display:block;height:4px;margin-top:4px;border-radius:4px;background:rgba(255,255,255,.22);overflow:hidden}.kwia-pastille i b{display:block;height:100%;background:linear-gradient(90deg,#ffd23f,#ff9f1c);transition:width .35s}' +
      '.kwia-carte{position:fixed;z-index:2147482100;pointer-events:none;width:min(86vw,300px);padding:8px 12px 10px;border-radius:18px;background:rgba(18,30,48,.95);border:1.5px solid rgba(255,215,110,.55);color:#fff;text-align:center;font:700 14px/1.3 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.35);animation:kwiaEntre .45s ease-out both}' +
      '.kwia-carte .et{display:flex;justify-content:center;gap:6px;font-size:26px;line-height:1}.kwia-carte .et span{color:rgba(255,255,255,.2);animation:kwiaEtoile .45s cubic-bezier(.2,1.7,.4,1) both}.kwia-carte .et span.ok{color:#ffd23f;text-shadow:0 0 12px rgba(255,200,40,.85)}' +
      '.kwia-carte .xp{margin-top:4px;font-size:12.5px;opacity:.95}.kwia-carte .xp i{display:block;height:5px;margin:4px 14px 0;border-radius:5px;background:rgba(255,255,255,.2);overflow:hidden}.kwia-carte .xp i b{display:block;height:100%;background:linear-gradient(90deg,#7ee0a0,#ffd23f)}' +
      '.kwia-carte .me{margin-top:4px;font-size:15px;letter-spacing:0}.kwia-carte .me span{opacity:.25;filter:grayscale(1)}.kwia-carte .me span.ok{opacity:1;filter:none}.kwia-carte .me span.proche{opacity:.7;filter:none;animation:kwiaPouls 1.4s ease-in-out infinite}' +
      '.kwia-carte .rien{font-size:12.5px;opacity:.85;margin-top:2px}.kwia-carte button{pointer-events:auto;margin-top:6px;min-height:44px;min-width:150px;padding:0 18px;border:0;border-radius:999px;background:#ffd23f;color:#3a2600;font:800 14px system-ui,sans-serif}';
    doc.head.appendChild(s);
  }
  /* un endroit libre : jamais sur le lien kwelafeproduction.com, les boutons, le score, la pastille des letchis ni nos autres ajouts ; toujours à 20 px des bords */
  var SPOTS = [{ h: 'c', v: 'haut', d: 128 }, { h: 'g', v: 'haut', d: 24 }, { h: 'd', v: 'haut', d: 24 }, { h: 'c', v: 'bas', d: 24 }, { h: 'g', v: 'bas', d: 72 }, { h: 'd', v: 'bas', d: 72 }, { h: 'c', v: 'haut', d: 176 }, { h: 'c', v: 'bas', d: 78 }];
  function poser(el, s) {
    el.style.left = el.style.right = el.style.top = el.style.bottom = 'auto'; el.style.transform = '';
    if (s.h === 'c') { el.style.left = '0'; el.style.right = '0'; el.style.marginLeft = el.style.marginRight = 'auto'; } else { el.style.marginLeft = el.style.marginRight = '0'; if (s.h === 'g') el.style.left = '20px'; else el.style.right = '20px'; }
    if (s.v === 'haut') el.style.top = 'calc(' + s.d + 'px + env(safe-area-inset-top))'; else el.style.bottom = s.d + 'px';
  }
  function encombrement(M, el) {
    var r = el.getBoundingClientRect(), pris = 0, W = global.innerWidth, H = global.innerHeight;
    (M._places || []).forEach(function (o) { if (o === el || !o.parentNode) return; var q = o.getBoundingClientRect(); if (q.width && q.right > r.left && q.left < r.right && q.bottom > r.top && q.top < r.bottom) pris += 3; });
    [0.1, 0.5, 0.9].forEach(function (fx) { [0.15, 0.85].forEach(function (fy) {
      (doc.elementsFromPoint ? doc.elementsFromPoint(r.left + fx * r.width, r.top + fy * r.height) : []).forEach(function (n) {
        if (n === el || el.contains(n) || n === doc.body || n === doc.documentElement || /^(CANVAS|VIDEO|HTML|BODY)$/.test(n.tagName) || (n.closest && n.closest('#kwia-panneau,#kwia-puce'))) return;
        var b = n.getBoundingClientRect(); if (b.width * b.height > 0.5 * W * H) return;
        var cs = global.getComputedStyle(n); if (cs.visibility === 'hidden' || cs.opacity === '0') return;
        pris++;
      });
    }); });
    if (r.left < 16 || r.right > W - 16 || r.top < 8 || r.bottom > H - 8) pris += 5;
    return pris;
  }
  function placer(M, el, spots) {
    var meilleur = null, mp = 1e9, liste = spots || SPOTS;
    for (var i = 0; i < liste.length; i++) { poser(el, liste[i]); var p = encombrement(M, el); if (p < mp) { mp = p; meilleur = liste[i]; } if (p === 0) break; }
    poser(el, meilleur); return mp;
  }
  function pastille(M, classe) {
    style(); var el = doc.createElement('div'); el.className = 'kwia-pastille ' + classe; el.setAttribute('aria-hidden', 'true');
    (doc.body || doc.documentElement).appendChild(el); (M._places = M._places || []).push(el);
    var t = global.setInterval(function () { if (el.classList.contains('on')) { var cur = encombrement(M, el); if (cur > 0) placer(M, el); } }, 2500);
    return { el: el, montrer: function (txt, f) { el.innerHTML = txt + (f != null ? '<i><b style="width:' + Math.round(borne(f, 0, 1) * 100) + '%"></b></i>' : ''); if (!el.classList.contains('on')) { placer(M, el); el.classList.add('on'); } },
      cacher: function () { el.classList.remove('on'); },
      retirer: function () { global.clearInterval(t); var i = M._places.indexOf(el); if (i >= 0) M._places.splice(i, 1); if (el.parentNode) el.parentNode.removeChild(el); } };
  }
  function banniere(M, txt, k) { essaye(function () { M._fx().banniere(txt, k || 0.6); }); }
  function fete(M, noms, intensite) { M._jouer(M._permis(noms || ['etoiles', 'eclat', 'anneau']), { intensite: intensite || 0.7 }); }

  /* ===================================================================== état de la partie et de l'appareil, suivi par le Maître */
  function suivi(M) {
    if (M._meca) return M._meca;
    var id = M.id || 'jeu', S = { id: id, mp: { reussites: 0, points: 0, serie: 0, debut: maintenant() }, sections: {}, abonnes: [], off: null, nSections: 0 };
    S.G = lire('kwfx-meca:global', { xp: 0, etoiles: 0, parties: 0 });
    S.J = lire('kwfx-meca:' + id, { record: 0, derniers: [], meilleurReussites: 0, meilleureSerie: 0, ratio: null, parties: 0 });
    S.sauver = function () { ecrire('kwfx-meca:global', S.G); ecrire('kwfx-meca:' + id, S.J); };
    S.score = function () { var s = essaye(M.opt.score, null); if (typeof s === 'number' && s >= 0) return { v: s, fiable: true }; if (M.points > 0 && S.J.ratio != null && S.J.ratio > 0.9 && S.J.ratio < 1.1) return { v: S.mp.points, fiable: true }; return { v: S.mp.points, fiable: false }; };
    S.off = M._ecouter(function (genre, a, b, c) {
      if (genre === 'evenement') {
        if (RECOMPENSES.indexOf(a) >= 0) S.mp.reussites++;
        if (b && typeof b.points === 'number') S.mp.points += b.points;
        var e = essaye(function () { return M._fx().etat(); }, null); if (e && e.serie > S.mp.serie) S.mp.serie = e.serie;
        S.abonnes.forEach(function (f) { essaye(function () { f('evenement', a); }); });
      } else if (genre === 'finPartie') { S.fin(a, c); }
    });
    S.fin = function (scoreBrut, res) {
      var mp = S.mp, score = scoreBrut > 0 ? scoreBrut : mp.reussites, J = S.J, G = S.G;
      if (!(score > 0)) { S.mp = { reussites: 0, points: 0, serie: 0, debut: maintenant() }; return; }
      var avant = { record: Math.max(J.record, res && res.ancienRecord > 0 ? res.ancienRecord : 0), derniers: J.derniers.slice() };
      var etoiles = 1;
      if (J.derniers.length ? score >= mediane(J.derniers) : mp.reussites >= 5) etoiles = 2;
      if (avant.record > 0 ? score >= 0.9 * avant.record : false) etoiles = 3;
      if (avant.record > 0 && score > avant.record) etoiles = 3;
      var xp = mp.reussites + 10 + 15 * etoiles + (mp.bonusXp || 0), ancienNiveau = niveauDe(G.xp), ancMed = Math.floor(G.etoiles / ETOILES_PAR_MEDAILLE);
      G.xp += xp; G.etoiles += etoiles; G.parties++;
      var ratio = scoreBrut > 0 && mp.points > 0 ? mp.points / scoreBrut : null; if (ratio != null) J.ratio = arrondi(ratio, 2);
      J.derniers = J.derniers.concat([score]).slice(-8); J.record = Math.max(J.record, score, res && res.record || 0); J.parties++;
      J.meilleurReussites = Math.max(J.meilleurReussites, mp.reussites); J.meilleureSerie = Math.max(J.meilleureSerie, mp.serie);
      S.sauver();
      S.derniere = { score: score, etoiles: etoiles, xp: xp, reussites: mp.reussites, niveau: niveauDe(G.xp), niveauMonte: niveauDe(G.xp) > ancienNiveau, medailles: Math.floor(G.etoiles / ETOILES_PAR_MEDAILLE), medailleNeuve: Math.floor(G.etoiles / ETOILES_PAR_MEDAILLE) > ancMed, record: res && res.nouveauRecord || (avant.record > 0 && score > avant.record) };
      S.mp = { reussites: 0, points: 0, serie: 0, debut: maintenant() };
      S.abonnes.forEach(function (f) { essaye(function () { f('fin', S.derniere); }); });
      global.setTimeout(function () { S.carte(); }, 700);
    };
    /* la carte de fin : une seule petite carte, faite des sections des mécaniques actives ; elle s'efface au premier événement de la partie suivante ou après 14 s */
    S.carte = function () {
      var secs = Object.keys(S.sections).map(function (k) { return S.sections[k]; }).sort(function (a, b) { return a.ordre - b.ordre; });
      if (!secs.length || !S.derniere || doc.hidden) return;
      style(); S.fermerCarte();
      var c = doc.createElement('div'); c.className = 'kwia-carte'; c.setAttribute('role', 'status'); c.style.visibility = 'hidden';
      secs.forEach(function (s) { var h = essaye(function () { return s.fn(S.derniere, M, S); }, ''); if (h) { var d = doc.createElement('div'); d.innerHTML = h; while (d.firstChild) c.appendChild(d.firstChild); } });
      if (!c.firstChild) return;
      (doc.body || doc.documentElement).appendChild(c); (M._places = M._places || []).push(c);
      placer(M, c, [{ h: 'c', v: 'haut', d: 128 }, { h: 'c', v: 'bas', d: 24 }, { h: 'c', v: 'haut', d: 70 }, { h: 'c', v: 'bas', d: 90 }]); c.style.visibility = '';
      S.cartEl = c; S.cartDepuis = maintenant();
      var btn = c.querySelector('button[data-kwia-partage]'); if (btn) btn.addEventListener('click', function (e) { e.stopPropagation(); S.partager(btn); });
      S.cartTimer = global.setTimeout(function () { S.fermerCarte(); }, 14000);
      if (S.derniere.medailleNeuve || S.derniere.niveauMonte) { banniere(M, S.derniere.niveauMonte ? 'Nouveau titre : ' + TITRES[S.derniere.niveau].nom + ' !' : 'Nouvelle médaille : ' + MEDAILLES[S.derniere.medailles - 1][0] + ' !', 0.8); fete(M, ['etoiles', 'anneau', 'eclat'], 0.9); }
      else if (S.derniere.etoiles === 3) fete(M, ['etoiles', 'eclat'], 0.8);
    };
    S.fermerCarte = function () { global.clearTimeout(S.cartTimer); var c = S.cartEl; if (c) { var i = (M._places || []).indexOf(c); if (i >= 0) M._places.splice(i, 1); if (c.parentNode) c.parentNode.removeChild(c); } S.cartEl = null; };
    S.abonnes.push(function (t, a) { if (t === 'evenement' && S.cartEl && maintenant() - S.cartDepuis > 1500 && a !== 'record') S.fermerCarte(); });
    S.partager = function (btn) {
      var d = S.derniere || {}, titre = catalogueDe(M.id).titre || (doc.title || 'Kwélafé').split('|')[0].trim();
      var texte = '🐦 Kwélafé · ' + titre + ' · ' + new Array(4).join('★').slice(0, d.etoiles || 1) + new Array(4).join('☆').slice(0, 3 - (d.etoiles || 1)) + ' · ' + d.score + ' pts · kwelafeproduction.com';
      var fini = function (ok) { if (btn) btn.textContent = ok ? 'Copié !' : 'Partager mon score'; };
      if (global.navigator && navigator.share) navigator.share({ text: texte }).catch(function () { /* annulé : rien à faire */ });
      else if (global.navigator && navigator.clipboard) navigator.clipboard.writeText(texte).then(function () { fini(true); }, function () { fini(false); });
    };
    S.section = function (id, ordre, fn) { S.sections[id] = { ordre: ordre, fn: fn }; S.nSections++; return function () { delete S.sections[id]; S.nSections--; if (!S.nSections) S.fermerCarte(); }; };
    S.liberer = function () { if (S.off) S.off(); S.fermerCarte(); M._meca = null; };
    M._meca = S; return S;
  }

  /* ===================================================================== les mécaniques ajoutables (toutes réversibles) */
  function mecanique(id, nom, pourquoi, fn) { X.remede(id, nom, pourquoi, fn); }

  mecanique('serieVisible', 'Série visible', 'Voir sa série monter donne envie de ne pas la casser. Elle chauffe en couleur, et quand elle s\'arrête elle disparaît doucement : on ne punit jamais.', function (M) {
    var S = suivi(M), p = pastille(M, 'kwia-serie'), t = global.setInterval(function () {
      var e = essaye(function () { return M._fx().etat(); }, null), n = e ? e.serie : 0;
      if (n >= 3) { var hue = Math.max(20, 55 - n * 3); p.el.style.borderColor = 'hsl(' + hue + ',100%,60%)'; p.el.style.boxShadow = '0 0 ' + Math.min(26, 8 + n * 2) + 'px hsla(' + hue + ',100%,60%,.55)'; p.montrer('Série ×' + n); }
      else p.cacher();
    }, 350);
    return function () { global.clearInterval(t); p.retirer(); if (!S.nSections && !M.actifs.defiDePartie && !M.actifs.recordFantome) S.liberer(); };
  });

  mecanique('defiDePartie', 'Défi de la partie', 'Un défi court et atteignable structure la partie. Il se renouvelle à chaque réussite, un peu plus haut. Il ne punit rien : s\'il n\'est pas atteint, il s\'efface.', function (M) {
    var S = suivi(M), p = pastille(M, 'kwia-defi'), etape = 0, base = 0, depart = 0, actif = true;
    var FORMES = ['reussites', 'serie', 'reussites'];
    function but() { var J = S.J, f = FORMES[etape % 3], k = 1 + Math.floor(etape / 3) * 0.5;
      if (f === 'serie') return { forme: f, n: Math.max(3, Math.min(14, Math.round(Math.max(3, J.meilleureSerie) * 0.9 * k) + 1)) };
      var b = Math.max(6, Math.round((J.meilleurReussites || 7) * 0.8)); return { forme: f, n: Math.round(b * (etape === 0 ? 1 : etape === 1 ? 1.6 : 2.3) * (k > 1 ? k : 1)) }; }
    var cible = but();
    function valeur() { return cible.forme === 'serie' ? S.mp.serie : S.mp.reussites - depart; }
    function maj() {
      if (!actif || doc.hidden) return; var v = valeur();
      if (v >= cible.n) { p.montrer('Défi réussi !', 1); S.mp.bonusXp = (S.mp.bonusXp || 0) + 10; fete(M); banniere(M, 'Défi réussi !', 0.7);
        etape++; depart = S.mp.reussites; cible = but(); global.setTimeout(function () { if (actif) maj(); }, 1600); return; }
      if (S.mp.reussites > 0 || S.mp.points > 0 || M.entrees.length > 3) p.montrer('Défi : ' + (cible.forme === 'serie' ? 'série de ' + cible.n : cible.n + ' réussites') + ' · ' + Math.min(v, cible.n) + '/' + cible.n, v / cible.n);
    }
    S.abonnes.push(function (t) { if (t === 'fin') { etape = 0; depart = 0; cible = but(); p.cacher(); } });
    var t = global.setInterval(maj, 400);
    return function () { actif = false; global.clearInterval(t); p.retirer(); if (!S.nSections && !M.actifs.serieVisible && !M.actifs.recordFantome) S.liberer(); };
  });

  mecanique('recordFantome', 'Record à rattraper', 'Quand le joueur s\'approche de son meilleur score, l\'écart apparaît : « plus que 25 ». Affiché seulement s\'il est vrai et proche, jamais un faux presque.', function (M) {
    var S = suivi(M), p = pastille(M, 'kwia-record'), battu = 0, t = global.setInterval(function () {
      if (doc.hidden) return; var rec = S.J.record, s = S.score(); if (!(rec > 0) || !s.fiable) { p.cacher(); return; }
      if (s.v > rec) { if (!battu) { battu = maintenant(); p.montrer('Record battu !', 1); fete(M, ['etoiles', 'anneau']); } else if (maintenant() - battu > 4000) p.cacher(); return; }
      battu = 0; if (s.v >= 0.6 * rec) p.montrer('Record ' + rec + ' · plus que ' + (rec - s.v + 1), s.v / rec); else p.cacher();
    }, 500);
    S.abonnes.push(function (tp) { if (tp === 'fin') { battu = 0; p.cacher(); } });
    return function () { global.clearInterval(t); p.retirer(); if (!S.nSections && !M.actifs.serieVisible && !M.actifs.defiDePartie) S.liberer(); };
  });

  mecanique('etoilesDeFin', 'Étoiles de fin de partie', 'Une à trois étoiles selon le score réel, comparé à tes parties récentes et à ton record : la première est facile, la troisième demande de se dépasser.', function (M) {
    var S = suivi(M);
    var off = S.section('etoiles', 1, function (d) {
      var h = '<div class="et">'; for (var i = 1; i <= 3; i++) h += '<span class="' + (i <= d.etoiles ? 'ok' : '') + '" style="animation-delay:' + (i * 0.18).toFixed(2) + 's">★</span>'; h += '</div>';
      var txt = d.etoiles === 3 ? (d.record ? 'Nouveau record !' : 'Trois étoiles !') : d.etoiles === 2 ? 'Bien joué, encore un peu pour la troisième !' : 'Bravo, rejoue pour viser plus haut !';
      return h + '<div class="rien">' + echapper(txt) + ' · ' + d.score + ' pts</div>';
    });
    return function () { off(); if (!S.nSections && !M.actifs.serieVisible && !M.actifs.defiDePartie && !M.actifs.recordFantome) S.liberer(); };
  });

  mecanique('maitriseDuJeu', 'Maîtrise et médailles péi', 'Un titre qui monte et douze médailles à collectionner (une tous les trois étoiles) donnent un but long qui s\'ajoute aux petits objectifs. Partagé entre tous les jeux Kwélafé.', function (M) {
    var S = suivi(M);
    var off = S.section('maitrise', 2, function (d) {
      var G = S.G, n = niveauDe(G.xp), suiv = TITRES[n + 1], bas = TITRES[n].xp, f = suiv ? (G.xp - bas) / (suiv.xp - bas) : 1, med = Math.floor(G.etoiles / ETOILES_PAR_MEDAILLE), reste = ETOILES_PAR_MEDAILLE - (G.etoiles % ETOILES_PAR_MEDAILLE);
      var h = '<div class="xp">' + echapper(TITRES[n].nom) + ' · +' + d.xp + ' XP<i><b style="width:' + Math.round(f * 100) + '%"></b></i></div><div class="me" aria-label="Médailles">';
      MEDAILLES.forEach(function (m, i) { h += '<span class="' + (i < med ? 'ok' : (i === med ? 'proche' : '')) + '" title="' + echapper(m[0]) + '">' + m[1] + '</span>'; });
      h += '</div>'; if (med >= MEDAILLES.length) h += '<div class="rien">Collection complète, bravo !</div>'; else if (d.medailleNeuve) h += '<div class="rien">Médaille ' + echapper(MEDAILLES[med - 1][0]) + ' gagnée !</div>'; else if (reste < ETOILES_PAR_MEDAILLE) h += '<div class="rien">Plus que ' + reste + ' étoile' + (reste > 1 ? 's' : '') + ' pour la prochaine médaille</div>';
      return h;
    });
    return function () { off(); if (!S.nSections && !M.actifs.serieVisible && !M.actifs.defiDePartie && !M.actifs.recordFantome) S.liberer(); };
  });

  mecanique('partageSansSpoiler', 'Partager son score', 'Un geste pour partager son résultat (étoiles et score) avec le lien du site, sans rien révéler du jeu. Jamais imposé, jamais pour les petits.', function (M) {
    var fx = M._fx(); if (fx && fx.opt && fx.opt.public === 'petit') return null;
    var S = suivi(M);
    var off = S.section('partage', 9, function () { return '<button type="button" data-kwia-partage="1">Partager mon score</button>'; });
    return function () { off(); if (!S.nSections && !M.actifs.serieVisible && !M.actifs.defiDePartie && !M.actifs.recordFantome) S.liberer(); };
  });

  /* ===================================================================== l'analyse : ce que le jeu a, ce qui lui manque, quoi ajouter en premier */
  function catalogueDe(id) { var c = global.KwFX_IAKWFX_CATALOGUE; if (!c || !c.jeux) return {}; for (var i = 0; i < c.jeux.length; i++) if (c.jeux[i].id === id) return c.jeux[i]; return {}; }
  function part(drapeau) {
    var c = global.KwFX_IAKWFX_CATALOGUE; if (!c || !c.jeux || !drapeau) return null;
    var base = c.jeux.filter(function (j) { return j.publie; }); if (base.length < 5) base = c.jeux;
    var connus = base.filter(function (j) { return j[drapeau] !== undefined; }); if (connus.length < 5) return null;
    return Math.round(100 * connus.filter(function (j) { return j[drapeau]; }).length / connus.length);
  }
  var DRAPEAU = { 'serie-visible': 'serie', 'defi-court': 'objectifs', 'etoiles-par-partie': 'etoiles', 'collection': 'album', 'progression-de-maitrise': 'maitrise', 'partage-sans-spoiler': 'partage', 'rituel-du-jour': 'defiDuJour', 'serie-de-jours-douce': 'letchis', 'deux-niveaux-de-defi': 'modes', 'delegation-villageois': 'ouvriers', 'simulation-emploi-du-temps': 'simulation', 'ame-villageois': 'ame', 'evenement-bloquant': 'simulation', 'chaine-de-production': 'simulation', 'saison-et-fetes': 'meteo', 'record-a-rattraper': 'record' };

  function analyser(M) {
    var texte = ((doc.body && doc.body.innerText) || '').replace(/\s+/g, ' ').slice(0, 6000), ctx = { texte: texte, catalogue: catalogueDe(M.id), M: M }, interdits = M.interdits || [];
    var liste = SAVOIR_MECA.map(function (s) {
      var ajoutee = !!(s.remede && M.actifs[s.remede]), presente = essaye(function () { return !!s.present(ctx); }, false), r = s.remede && X.REMEDES[s.remede];
      var partage = DRAPEAU[s.id] ? part(DRAPEAU[s.id]) : null;
      return { id: s.id, titre: s.titre, presente: presente || ajoutee, dejaAjoutee: ajoutee, gain: s.gain, vuChez: s.vuChez, source: s.source, principe: s.principe, partDesJeux: partage, remede: s.remede, remedeNom: r ? r.nom : null,
        ajoutable: !!r && !ajoutee && !(M.opt.sans && M.opt.sans.indexOf(s.remede) >= 0), conseil: s.conseil || '', appris: !!s.appris };
    });
    var manque = liste.filter(function (m) { return !m.presente; }).sort(function (a, b) { return (b.gain + (b.ajoutable ? 0.5 : 0) + (b.partDesJeux || 0) / 400) - (a.gain + (a.ajoutable ? 0.5 : 0) + (a.partDesJeux || 0) / 400); });
    return { maitre: VERSION, jeu: M.id || null, mecaniques: liste, manquantes: manque, aAjouter: manque.filter(function (m) { return m.ajoutable; }), aConcevoir: manque.filter(function (m) { return !m.ajoutable && m.conseil; }),
      couverture: liste.length ? Math.round(100 * liste.filter(function (m) { return m.presente; }).length / liste.length) : null, interdits: interdits };
  }

  /* ===================================================================== branchement sur le Maître */
  P.mecaniques = function () { return analyser(this); };
  P.texteMecaniques = function () {
    var a = analyser(this), l = ['Mécaniques · ' + (a.jeu || 'jeu') + ' · couverture ' + a.couverture + ' %', ''];
    a.mecaniques.forEach(function (m) { l.push('  ' + (m.presente ? '✔' : '✘') + ' ' + m.titre + (m.dejaAjoutee ? ' (ajoutée par le Maître)' : '') + (m.partDesJeux != null ? ' · ' + m.partDesJeux + ' % des jeux' : '')); });
    if (a.aAjouter.length) { l.push('', 'À AJOUTER'); a.aAjouter.forEach(function (m) { l.push('  - ' + m.titre + ' → ' + m.remedeNom + ' : ' + m.principe); }); }
    if (a.aConcevoir.length) { l.push('', 'À CONCEVOIR DANS LE JEU'); a.aConcevoir.forEach(function (m) { l.push('  - ' + m.titre + ' : ' + m.conseil); }); }
    return l.join('\n');
  };
  /* la boucle du Maître : si aucune autre faiblesse n'est à traiter, une mécanique manquante à la fois, après 25 s de jeu et 25 s depuis la précédente */
  P._mecaniqueSuivante = function () {
    var M = this, n = maintenant();
    if (M.opt.mecaniques === false || M._lent || n - M.t0 < 25000 || M.entrees.length < 12 || n - (M._derniereMeca || 0) < 25000) return false;
    var a = analyser(M), choix = a.aAjouter[0]; if (!choix) return false;
    var r = M.appliquer(choix.remede, choix.principe); if (r && r.ok) { M._derniereMeca = n; return true; }
    M._derniereMeca = n; return false;
  };
  var htmlAvant = P.html, texteAvant = P.texte, arreterAvant = P.arreter;
  P.html = function () {
    var h = htmlAvant.call(this), a = analyser(this), top = a.aAjouter.slice(0, 2);
    h += '<div class="plan" style="opacity:.9;margin-top:6px"><b>Mécaniques</b> · couverture ' + a.couverture + ' %</div>';
    top.forEach(function (m) { h += '<div class="plan">• Manque : ' + echapper(m.titre) + ' <i>→ ' + echapper(m.remedeNom) + '</i></div>'; });
    return h;
  };
  P.texte = function () { return texteAvant.call(this) + '\n\n' + this.texteMecaniques(); };
  P.arreter = function () { var r = arreterAvant.apply(this, arguments); if (this._meca) this._meca.liberer(); return r; };

  IA.maitre.mecaniques = { version: VERSION, savoir: SAVOIR_MECA, medailles: MEDAILLES, titres: TITRES, ajoutables: ['serieVisible', 'defiDePartie', 'recordFantome', 'etoilesDeFin', 'maitriseDuJeu', 'partageSansSpoiler'],
    analyser: function (m) { return analyser(m); },
    /* enseigner un nouveau principe au Maître : gardé sur l'appareil, s'ajoute à la bibliothèque (voir docs/IAKWFX.md) */
    apprendre: function (e) { if (!integrer(e)) return false; ENSEIGNES.push(e); ecrire('kwfx-meca-apprises', ENSEIGNES); return true; },
    oublier: function (id) { var i = SAVOIR_MECA.findIndex(function (s) { return s.id === id && s.appris; }); if (i < 0) return false; SAVOIR_MECA.splice(i, 1); ENSEIGNES = ENSEIGNES.filter(function (e) { return e.id !== id; }); ecrire('kwfx-meca-apprises', ENSEIGNES); return true; } };
  /* si le Maître tourne déjà (?maitre=1), il met à jour son titre sans rien recréer : le tableau de bord affiche tout de suite les mécaniques */
  if (global.kwmaitre && global.kwmaitre.opt && global.kwmaitre.opt.mecaniques === undefined) global.kwmaitre.opt.mecaniques = true;
  if (typeof module !== 'undefined' && module.exports) module.exports = IA.maitre.mecaniques;
})(typeof window !== 'undefined' ? window : this);
