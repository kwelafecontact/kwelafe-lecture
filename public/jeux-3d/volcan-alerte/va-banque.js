/* Banque « volcan-alerte » : questions sourcées sur le Piton de la Fournaise (14 décembre 2026).
   Sources : OVPF-IPGP (bulletins mensuels 2025-2026), Préfecture de La Réunion (ORSEC Volcan, communiqués 2025-2026), Smithsonian GVP,
   USGS Hawaiian Volcano Observatory, Universalis, Futura Sciences, Parc national de La Réunion.
   Les repères d'ordre de grandeur sont arrondis. À faire relire par l'OVPF avant usage scolaire. */
(function () {
  var L = [];
  function q(t, ques, bonne, f, ex) { L.push([t, ques, bonne, f[0], f[1], f[2], ex]); }

  /* ILE : naissance de l'île, point chaud */
  q('ile', 'Comment appelle-t-on le type de volcan qui naît au-dessus d\'une zone très chaude fixe du manteau ?', 'un volcan de point chaud', ['un volcan de glace', 'un volcan de boue', 'un volcan de sable'], 'Le point chaud reste en place pendant que la plaque glisse au-dessus.');
  q('ile', 'La Réunion est une île...', 'volcanique', ['corallienne', 'tombée du ciel', 'détachée de l\'Afrique'], 'Elle est entièrement née d\'éruptions sous-marines puis aériennes.');
  q('ile', 'Que fait la plaque océanique par rapport au point chaud ?', 'elle glisse lentement au-dessus', ['elle reste immobile', 'elle fond entièrement', 'elle monte vers le ciel'], 'La plaque avance de quelques centimètres par an, le point chaud reste en place.');
  q('ile', 'Quelle est la vitesse de la plaque océanique, à peu près ?', 'quelques centimètres par an', ['quelques mètres par jour', 'quelques kilomètres par jour', 'elle ne bouge jamais'], 'C\'est à peu près la vitesse de pousse d\'un ongle.');
  q('ile', 'Quel volcan de La Réunion est le plus ancien et endormi ?', 'le Piton des Neiges', ['le Piton de la Fournaise', 'le Piton Maïdo', 'le Piton de l\'Eau'], 'Le Piton des Neiges est le plus ancien : il ne s\'est plus réveillé depuis des dizaines de milliers d\'années.');
  q('ile', 'Quel est le point culminant de La Réunion ?', 'le Piton des Neiges', ['le Piton de la Fournaise', 'le Grand Bénare', 'le Maïdo'], 'Le Piton des Neiges culmine à environ 3 070 mètres.');
  q('ile', 'À peu près quelle altitude fait le Piton des Neiges ?', 'environ 3 070 m', ['environ 1 000 m', 'environ 5 000 m', 'environ 300 m'], 'C\'est le plus haut sommet de l\'océan Indien.');
  q('ile', 'Qu\'a laissé le même point chaud, il y a environ 65 millions d\'années, en Inde ?', 'les trapps du Deccan', ['le Taj Mahal', 'les montagnes de l\'Himalaya', 'le désert du Thar'], 'Les trapps du Deccan sont d\'immenses coulées de lave très anciennes.');
  q('ile', 'Quelles autres îles font partie de la même chaîne que La Réunion ?', 'Maurice et Rodrigues', ['Madère et les Canaries', 'Tahiti et Moorea', 'Hawaï et Maui'], 'Ce sont les îles des Mascareignes, nées du même point chaud.');
  q('ile', 'Quel âge a le Piton de la Fournaise, environ ?', 'environ 530 000 ans', ['environ 530 ans', 'environ 5 milliards d\'années', 'environ 53 ans'], 'Il est jeune à l\'échelle géologique.');
  q('ile', 'D\'où vient la lave qui forme l\'île ?', 'des profondeurs de la Terre', ['des nuages', 'de la mer', 'de la forêt'], 'Elle vient du manteau, sous la plaque.');
  q('ile', 'Où se trouve la Terre quand on dit « manteau » ?', 'sous la croûte, très chaud', ['dans l\'atmosphère', 'au fond de la mer seulement', 'dans le noyau de glace'], 'Le manteau est une couche de roche très chaude située sous la croûte terrestre.');
  q('ile', 'Combien de volcans actifs se trouvent à La Réunion ?', 'un seul : le Piton de la Fournaise', ['deux', 'cinq', 'aucun'], 'Le Piton des Neiges est considéré comme endormi.');
  q('ile', 'Sur quoi repose l\'île de La Réunion ?', 'sur le plancher de l\'océan Indien', ['sur un grand radeau', 'sur une île plus grande', 'sur un glacier'], 'L\'île est la partie visible d\'un énorme édifice volcanique qui part du fond de l\'océan.');
  q('ile', 'La majeure partie du volcan est...', 'sous l\'eau', ['dans le ciel', 'dans la forêt', 'dans les nuages'], 'Seule la partie haute émerge de l\'océan.');
  q('ile', 'Comment s\'appellent les roches formées par le refroidissement d\'une lave ?', 'des roches volcaniques', ['des roches de mer', 'des roches de glace', 'des roches de sable'], 'Le basalte est la roche volcanique la plus courante à La Réunion.');
  q('ile', 'Quelle roche domine à La Réunion ?', 'le basalte', ['le calcaire', 'le granit', 'l\'ardoise'], 'La lave basaltique est fluide et sombre.');
  q('ile', 'Pourquoi le sable des plages noires est-il noir ?', 'il vient de roches volcaniques broyées', ['il est brûlé par le soleil', 'il vient de la mer seulement', 'il est teint'], 'Les vagues broient le basalte.');
  q('ile', 'Que veut dire « Mascareignes » ?', 'l\'archipel formé de La Réunion, Maurice et Rodrigues', ['un archipel de glace', 'un seul gros volcan', 'les îles du Pacifique'], 'Ce nom désigne trois îles volcaniques de l\'océan Indien.');
  q('ile', 'Quel est le rôle du point chaud sur l\'âge des îles ?', 'plus l\'île est loin du point chaud, plus elle est ancienne', ['plus elle est loin, plus elle est jeune', 'l\'âge n\'a aucun lien', 'toutes ont le même âge'], 'La plaque a déplacé les îles les plus anciennes plus loin.');
  q('ile', 'Qu\'est-ce qui permet d\'affirmer qu\'un volcan est « endormi » ?', 'il n\'a pas eu d\'éruption depuis très longtemps', ['il fume en permanence', 'il est toujours en éruption', 'il est sous la mer'], 'Un volcan endormi peut toutefois se réveiller.');

  /* VOL : le Piton de la Fournaise */
  q('vol', 'Quelle est l\'altitude du sommet du Piton de la Fournaise ?', '2 632 m', ['1 632 m', '3 632 m', '900 m'], 'Le sommet est à environ 2 632 mètres.');
  q('vol', 'Dans quelle région de l\'île se trouve le Piton de la Fournaise ?', 'dans le sud-est', ['dans le nord-ouest', 'à l\'ouest', 'au nord'], 'Le volcan occupe le sud-est de La Réunion.');
  q('vol', 'Comment s\'appelle la grande dépression en forme de fer à cheval autour du sommet ?', 'l\'Enclos Fouqué', ['le Cirque de Mafate', 'le Cirque de Salazie', 'la Plaine des Cafres'], 'L\'Enclos est fermé par des remparts côté nord et ouest.');
  q('vol', 'Quelle est la largeur de l\'Enclos Fouqué, à peu près ?', 'environ 8 kilomètres', ['environ 80 mètres', 'environ 800 kilomètres', 'environ 1 kilomètre'], 'C\'est un ordre de grandeur donné par les géologues.');
  q('vol', 'Il y a combien de temps l\'Enclos s\'est-il formé, à peu près ?', 'il y a environ 4 700 ans', ['il y a 47 ans', 'il y a 47 millions d\'années', 'il y a 470 ans'], 'Un effondrement a formé la grande dépression ; les dates varient un peu selon les études.');
  q('vol', 'Combien de cratères principaux y a-t-il au sommet ?', 'deux : Bory et Dolomieu', ['un seul', 'quatre', 'dix'], 'Bory est le plus petit, Dolomieu le plus actif.');
  q('vol', 'Quel est le cratère le plus actif du sommet ?', 'le Dolomieu', ['le Bory', 'le Maïdo', 'le Rond-Point'], 'Dolomieu est le grand cratère central.');
  q('vol', 'De quel type de volcan s\'agit-il ?', 'un volcan bouclier', ['un volcan en forme d\'aiguille', 'un volcan de glace', 'un volcan sans cratère'], 'Un volcan bouclier a des pentes douces, formées de coulées fluides.');
  q('vol', 'Quel type d\'éruption est typique du Piton de la Fournaise ?', 'des éruptions effusives', ['des éruptions toujours explosives', 'des éruptions de glace', 'des éruptions de cendres géantes'], 'La lave coule plutôt qu\'elle n\'explose.');
  q('vol', 'Que veut dire « effusive » ?', 'la lave s\'écoule en coulées', ['la lave explose en cendres', 'il y a de l\'eau', 'rien ne sort'], 'Une éruption explosive est plus violente et produit beaucoup de cendres.');
  q('vol', 'À peu près combien d\'éruptions par an en moyenne depuis la fin du 20e siècle ?', 'environ une à deux', ['une tous les cent ans', 'cent par an', 'aucune'], 'C\'est une moyenne : certaines années sont calmes, d\'autres plus actives.');
  q('vol', 'Où se déroulent presque toutes les éruptions actuelles ?', 'à l\'intérieur de l\'Enclos', ['au centre de la ville', 'au fond de la mer seulement', 'dans les cirques'], 'Le reste est rare et dangereux pour les habitations.');
  q('vol', 'Qui a donné son nom au cratère Bory ?', 'un naturaliste appelé Bory de Saint-Vincent', ['un cuisinier', 'un roi', 'un marin'], 'Ce naturaliste explora le volcan au début du 19e siècle.');
  q('vol', 'Qu\'appelle-t-on « Pas de Bellecombe » ?', 'le point d\'accès au volcan pour les randonneurs', ['une rivière', 'un port', 'un village de pêcheurs'], 'Il est fermé quand l\'alerte l\'exige.');
  q('vol', 'Comment s\'appelle la zone à l\'est où la lave arrive souvent près de la mer ?', 'le Grand Brûlé', ['le Maïdo', 'la Plaine des Palmistes', 'la Saline'], 'Elle est marquée par de nombreuses coulées.');
  q('vol', 'Quelle route longe la côte à l\'est, près des coulées ?', 'la route nationale 2', ['la route des Laves du nord', 'la route du Maïdo', 'la route de Mafate'], 'Elle a déjà été coupée par la lave, notamment en 2007.');
  q('vol', 'Le Piton de la Fournaise est-il un volcan actif ?', 'oui, c\'est l\'un des plus actifs du monde', ['non, il est éteint', 'non, il est endormi depuis 1 000 ans', 'on ne sait pas'], 'Il est surveillé en permanence.');
  q('vol', 'Dans quelle partie du volcan monte le magma ?', 'dans un conduit sous le sommet', ['dans les cirques', 'sur la plage', 'dans la rivière'], 'Il peut aussi se frayer un chemin latéral par des fissures.');
  q('vol', 'Que se passe-t-il parfois au Dolomieu ?', 'le sol s\'est effondré en 2007', ['il a poussé de 1 000 mètres', 'il s\'est rempli d\'eau', 'il a disparu en un jour'], 'En avril 2007, le cratère s\'est effondré de plusieurs centaines de mètres.');
  q('vol', 'À quelle saison les éruptions ont-elles lieu ?', 'à toute saison', ['seulement en été', 'seulement en hiver', 'seulement la nuit'], 'Il n\'y a pas de saison pour les éruptions.');
  q('vol', 'Comment appelle-t-on les remparts qui entourent l\'Enclos ?', 'les remparts de l\'Enclos', ['les murs du monde', 'les falaises du cirque', 'les parois du lagon'], 'Ils forment un grand demi-cercle ouvert vers la mer.');
  q('vol', 'Dans quel sens est ouvert l\'Enclos Fouqué ?', 'vers la mer, à l\'est', ['vers le nord', 'vers l\'ouest', 'il est fermé de tous côtés'], 'Les coulées s\'écoulent donc vers la côte est.');
  q('vol', 'Que trouve-t-on dans l\'Enclos ?', 'des coulées de lave, des cônes et des cratères', ['des forêts de sapin', 'des champs de blé', 'des lacs gelés'], 'C\'est un vaste paysage volcanique.');
  q('vol', 'Pourquoi la végétation est-elle rare sur les coulées récentes ?', 'la roche est jeune et n\'a pas encore de sol', ['les arbres sont interdits', 'la pluie est interdite', 'les arbres ne poussent jamais'], 'La vie recolonise peu à peu les coulées.');

  /* MAGMA : magma et laves */
  q('magma', 'Comment appelle-t-on la roche en fusion sous terre ?', 'le magma', ['la lave', 'la cendre', 'la braise'], 'Quand il arrive à l\'air libre, il prend le nom de lave.');
  q('magma', 'Comment appelle-t-on la roche en fusion à la surface ?', 'la lave', ['le magma', 'la cendre', 'le basalte froid'], 'La lave est du magma sorti du volcan.');
  q('magma', 'À quelle température environ est la lave basaltique ?', 'plus de 1 000 °C', ['environ 50 °C', 'environ 100 °C', 'environ 0 °C'], 'Cette lave est extrêmement chaude : jamais de contact.');
  q('magma', 'Comment s\'appelle une lave lisse, avec des plis comme des cordes ?', 'une lave cordée', ['un graton', 'un cheveu de Pelé', 'une bombe'], 'On parle aussi de pāhoehoe en géologie.');
  q('magma', 'Comment appelle-t-on les blocs de lave rugueux et coupants ?', 'des gratons', ['des cheveux de Pelé', 'des bombes', 'des cordes'], 'En géologie, on parle de a\'a.');
  q('magma', 'Qu\'est-ce qu\'un tunnel de lave ?', 'un conduit vide laissé après l\'écoulement', ['un tunnel creusé par des mineurs', 'un tunnel d\'eau', 'un tunnel de glace'], 'La croûte durcit en surface et la lave continue à couler dessous.');
  q('magma', 'Que sont les « cheveux de Pelé » ?', 'des filaments de verre volcanique', ['des cheveux de géant', 'des herbes', 'des fils de soie'], 'Ils sont fins, piquants et cassants.');
  q('magma', 'Pourquoi ne faut-il pas toucher les cheveux de Pelé ?', 'ils piquent et irritent la peau et les yeux', ['ils sont sacrés', 'ils sont toxiques en pluie', 'ils sont chauds toujours'], 'Ce sont de petits fragments de verre.');
  q('magma', 'Pelé est le nom...', 'de la déesse du volcan à Hawaï', ['d\'un chef de village', 'd\'un oiseau', 'd\'une fleur'], 'Hawaï a donné de nombreux noms aux produits volcaniques.');
  q('magma', 'Qu\'est-ce qu\'une fontaine de lave ?', 'un jaillissement de lave en l\'air', ['un puits d\'eau', 'une rivière de montagne', 'un geyser'], 'Il est dû au gaz qui sort avec le magma.');
  q('magma', 'Que forment les projections de lave qui retombent autour de la fissure ?', 'un cône volcanique', ['un lac', 'un glacier', 'une forêt'], 'Les éclats s\'empilent et forment une petite colline.');
  q('magma', 'Qu\'est-ce que des lapilli ?', 'des petits fragments de lave solidifiés', ['des plantes', 'des poissons', 'des cailloux de rivière'], 'Ce mot signifie « petits cailloux » en italien.');
  q('magma', 'Pourquoi la lave se fige-t-elle en refroidissant ?', 'elle perd de la chaleur et devient solide', ['elle gèle', 'elle sèche au soleil', 'elle disparaît'], 'Elle se solidifie en roche volcanique.');
  q('magma', 'La lave fluide du Piton de la Fournaise coule...', 'assez vite sur de fortes pentes', ['toujours très lentement', 'jamais', 'uniquement vers le haut'], 'La vitesse dépend de la pente et de la fluidité.');
  q('magma', 'Que contient le magma, en plus de la roche fondue ?', 'des gaz dissous', ['de l\'eau pure', 'des poissons', 'du sable seulement'], 'Quand le magma monte, les gaz se libèrent.');
  q('magma', 'Quel gaz volcanique a une odeur piquante de soufre ?', 'le dioxyde de soufre', ['l\'oxygène', 'l\'hélium', 'l\'azote'], 'Il irrite les yeux et la gorge.');
  q('magma', 'Quel gaz volcanique est invisible, sans odeur et plus lourd que l\'air ?', 'le dioxyde de carbone', ['le dioxyde de soufre', 'l\'hélium', 'la vapeur d\'eau'], 'Il peut s\'accumuler dans les creux : danger.');
  q('magma', 'Que devient la lave quand elle atteint la mer ?', 'elle refroidit vite et fait beaucoup de vapeur', ['elle flotte', 'elle devient de l\'eau', 'elle disparaît'], 'La rencontre produit un nuage de vapeur acide.');
  q('magma', 'Comment appelle-t-on le nuage de vapeur acide quand la lave touche la mer ?', 'le laze', ['le brouillard', 'la brume du matin', 'le grain'], 'Il est irritant et dangereux.');
  q('magma', 'Qu\'est-ce que le basalte ?', 'une roche volcanique sombre', ['une roche calcaire', 'un métal', 'un fruit'], 'Elle est formée par le refroidissement d\'une lave fluide.');
  q('magma', 'La croûte d\'une coulée récente peut-elle porter le poids d\'une personne ?', 'non, elle peut se casser', ['oui, toujours', 'oui si on court', 'oui à pieds nus'], 'Dessous, la lave peut encore être très chaude.');
  q('magma', 'Quelle est la différence entre lave cordée et graton ?', 'l\'aspect de surface : lisse ou rugueuse', ['la couleur uniquement', 'la taille du volcan', 'l\'âge de l\'île'], 'Les deux sont de la lave basaltique, avec des surfaces différentes.');
  q('magma', 'Une lave plus fluide forme...', 'de longues coulées', ['des aiguilles de glace', 'des bulles en l\'air', 'des nuages de cendres'], 'Sa fluidité lui permet de s\'étaler loin.');
  q('magma', 'Une lave qui se fige très vite dans l\'eau forme...', 'de la roche en coussins', ['du sable blanc', 'du corail', 'de la mousse'], 'Les roches en coussins se forment sous la mer.');
  q('magma', 'Quel produit volcanique forme un petit « larme » solidifiée ?', 'une larme de Pelé', ['une cendre', 'un lapilli rond de glace', 'une bulle de savon'], 'Ce sont des gouttelettes de lave solidifiées en l\'air.');

  /* INST : surveiller le volcan */
  q('inst', 'Quel organisme surveille le Piton de la Fournaise ?', 'l\'Observatoire volcanologique (OVPF)', ['le port de Saint-Pierre', 'l\'école de Cilaos', 'la mairie du Tampon'], 'Il dépend de l\'Institut de physique du globe de Paris.');
  q('inst', 'Que veut dire OVPF ?', 'Observatoire volcanologique du Piton de la Fournaise', ['Office des volcans de la plaine', 'Observatoire des vents et pluies', 'Organisme volcan pour les familles'], 'Il surveille le volcan de jour comme de nuit.');
  q('inst', 'Depuis quand l\'OVPF existe-t-il, à peu près ?', 'depuis la fin des années 1970', ['depuis 1700', 'depuis 2020', 'depuis l\'Antiquité'], 'Il a ouvert à la fin de 1979.');
  q('inst', 'Quel instrument mesure les petits tremblements de terre ?', 'un sismomètre', ['un baromètre', 'un thermomètre', 'une règle'], 'Le magma qui monte casse la roche : ces séismes alertent les scientifiques.');
  q('inst', 'Quel instrument mesure le gonflement du volcan de quelques millimètres ?', 'une antenne GNSS', ['un parapluie', 'une horloge', 'un compas'], 'Elle fonctionne comme un GPS très précis.');
  q('inst', 'Que veut dire GNSS ?', 'système mondial de positionnement par satellites', ['gaz nouveaux de la surface sud', 'grande navigation en sciences sismiques', 'générateur de neige et soufre'], 'GPS est l\'un de ces systèmes.');
  q('inst', 'Quel instrument mesure de petits changements de pente du sol ?', 'un inclinomètre', ['un thermomètre', 'un baromètre', 'un sonomètre'], 'Quand le volcan gonfle, la pente du sol change un tout petit peu.');
  q('inst', 'Que mesure un spectromètre de gaz ?', 'la quantité de dioxyde de soufre émis', ['la quantité de pluie', 'la vitesse du vent', 'la taille des arbres'], 'Plus de gaz peut signaler du magma proche.');
  q('inst', 'Pourquoi surveille-t-on les gaz ?', 'ils augmentent quand le magma monte', ['ils sont décoratifs', 'pour faire du vent', 'pour sentir bon'], 'Les gaz s\'échappent avant que la lave n\'apparaisse.');
  q('inst', 'Que fait un satellite d\'observation du volcan ?', 'il mesure les déformations du sol et les gaz', ['il fait de la pluie', 'il éteint les éruptions', 'il déplace les rochers'], 'Il complète les instruments au sol.');
  q('inst', 'Comment appelle-t-on la technique qui compare des images radar satellite pour voir le sol bouger ?', 'l\'interférométrie radar (InSAR)', ['la photographie de nuit', 'la pêche satellite', 'le tamis radar'], 'Elle repère des déformations de quelques centimètres.');
  q('inst', 'Que fait une caméra de surveillance sur le volcan ?', 'elle permet de voir le sommet à distance', ['elle éteint le volcan', 'elle réchauffe l\'air', 'elle fait de la musique'], 'Elle sert surtout à confirmer ce que disent les autres capteurs.');
  q('inst', 'Pourquoi utilise-t-on plusieurs instruments ensemble ?', 'ils se confirment les uns les autres', ['un seul suffit toujours', 'pour faire plus de bruit', 'par hasard'], 'On croise séismes, déformations et gaz.');
  q('inst', 'Qu\'est-ce qu\'une crise sismique ?', 'une période où les séismes sont beaucoup plus nombreux', ['un tremblement unique géant', 'un orage', 'une tempête'], 'Elle précède souvent une éruption.');
  q('inst', 'Que mesure un extensomètre ?', 'l\'ouverture d\'une fissure', ['la température de la mer', 'la hauteur des vagues', 'le poids des fruits'], 'Il repère si une fissure s\'écarte.');
  q('inst', 'Que veut dire « trémor » ?', 'une vibration continue du sol, souvent pendant une éruption', ['un orage', 'un cri d\'oiseau', 'un bruit de moteur'], 'Il traduit la circulation du magma.');
  q('inst', 'Quand l\'OVPF observe-t-il le volcan ?', '24 heures sur 24', ['seulement le matin', 'seulement le week-end', 'seulement en été'], 'Un volcan ne prévient pas : la surveillance est continue.');
  q('inst', 'Les données de l\'OVPF servent...', 'à aider le préfet à décider des mesures', ['à faire de la publicité', 'à vendre des cartes', 'à choisir le menu'], 'Le préfet décide du niveau d\'alerte.');
  q('inst', 'Peut-on prévoir l\'heure exacte d\'une éruption ?', 'non, on sait seulement qu\'elle est proche', ['oui, à la minute près', 'oui, des mois à l\'avance', 'on ne peut rien savoir du tout'], 'Les signaux annoncent une éruption, mais pas l\'heure exacte.');
  q('inst', 'Le volcan « gonfle » : que cela signifie-t-il ?', 'du magma s\'accumule sous terre', ['il se remplit d\'eau', 'il pousse comme un arbre', 'il rit'], 'Le gonflement est de quelques centimètres.');
  q('inst', 'Que fait-on avec la simulation de coulées de lave ?', 'prévoir par où la lave pourrait aller', ['dessiner des cartes de randonnée', 'faire la météo', 'colorier le ciel'], 'Elle utilise le relief du terrain.');
  q('inst', 'Pourquoi des capteurs sont-ils placés sur le flanc du volcan ?', 'pour mesurer sa déformation', ['pour décorer', 'pour faire de la musique', 'pour chauffer les randonneurs'], 'Les mesures sont envoyées à l\'observatoire.');
  q('inst', 'Un sismomètre mesure...', 'les vibrations du sol', ['la température des nuages', 'la hauteur de la mer', 'la quantité de lumière'], 'Il détecte même de très petits séismes.');
  q('inst', 'Un thermomètre infrarouge permet...', 'de mesurer la chaleur à distance', ['de mesurer la pluie', 'de mesurer le vent', 'de mesurer le son'], 'On repère ainsi les zones chaudes sans s\'approcher.');

  /* ALERTE : niveaux et réponses */
  q('alerte', 'Qui décide du niveau d\'alerte du volcan ?', 'le préfet', ['un journaliste', 'un enfant', 'le maire d\'une ville lointaine'], 'L\'OVPF propose ses analyses, le préfet décide.');
  q('alerte', 'Qui donne les analyses scientifiques au préfet ?', 'l\'OVPF', ['la boulangerie', 'la poste', 'l\'école'], 'Les scientifiques analysent les mesures.');
  q('alerte', 'Que signifie « Vigilance » ?', 'le volcan est actif, une éruption est possible', ['il n\'y a aucun danger', 'l\'éruption est en cours', 'le volcan est éteint'], 'C\'est le premier niveau de surveillance renforcée.');
  q('alerte', 'Que signifie « Alerte 1 » ?', 'une éruption est probable ou imminente', ['l\'éruption est terminée', 'il fait beau', 'le volcan est éteint'], 'L\'Enclos est alors fermé au public.');
  q('alerte', 'À l\'alerte 1, l\'Enclos Fouqué est...', 'fermé au public', ['ouvert à tous', 'ouvert la nuit', 'réservé aux touristes'], 'Cela protège les randonneurs.');
  q('alerte', 'Que signifie « Alerte 2 » ?', 'une éruption est en cours', ['une éruption est terminée', 'une éruption est impossible', 'le volcan dort'], 'Le niveau 2 se subdivise selon la menace.');
  q('alerte', 'Que signifie « Alerte 2.1 » ?', 'éruption dans l\'Enclos, sans menace', ['éruption hors de l\'Enclos', 'éruption terminée', 'fausse alerte'], 'La lave reste dans la zone de l\'Enclos.');
  q('alerte', 'Que signifie « Alerte 2.2 » ?', 'éruption avec menace pour une zone', ['éruption sans danger', 'éruption terminée', 'aucune éruption'], 'Des mesures de protection peuvent être prises.');
  q('alerte', 'Que signifie « Alerte 2.3 » ?', 'éruption hors de l\'Enclos avec menace', ['éruption dans le cratère seulement', 'éruption terminée', 'volcan en veille'], 'C\'est le niveau le plus élevé : protection de la population.');
  q('alerte', 'Que veut dire « phase de sauvegarde » ?', 'l\'éruption est terminée mais des précautions restent', ['l\'éruption commence', 'le volcan explose', 'tout est fini pour toujours'], 'Après la sauvegarde, on revient à la vigilance.');
  q('alerte', 'Que se passe-t-il d\'abord : vigilance, alerte 1, alerte 2 ?', 'vigilance, puis alerte 1, puis alerte 2', ['alerte 2, puis vigilance', 'alerte 1, puis alerte 2.3 toujours', 'aucun ordre'], 'Le plus souvent, on monte pas à pas. Parfois, on peut sauter une étape.');
  q('alerte', 'Peut-on passer directement de la vigilance à l\'alerte 2 ?', 'oui, si l\'éruption est très rapide', ['non, jamais', 'seulement en été', 'seulement la nuit'], 'Une éruption peut commencer peu après les premiers signes.');
  q('alerte', 'Qu\'est-ce que le dispositif ORSEC Volcan ?', 'le plan d\'organisation des secours pour une éruption', ['un menu de restaurant', 'un jeu de société', 'un sport'], 'Il prévoit quoi faire à chaque niveau d\'alerte.');
  q('alerte', 'À quoi sert FR-Alert ?', 'à envoyer un message d\'alerte sur les téléphones', ['à jouer', 'à faire des photos', 'à appeler un taxi'], 'Il est utilisé pour prévenir en cas de danger.');
  q('alerte', 'Que faire quand on reçoit un message d\'alerte sur son téléphone ?', 'le lire et suivre les consignes', ['l\'ignorer', 'le supprimer sans lire', 'le montrer aux amis seulement'], 'Les consignes sont écrites dans le message.');
  q('alerte', 'À quoi sert une alerte 1 ?', 'à protéger les gens avant que l\'éruption ne commence', ['à fêter l\'éruption', 'à faire du tourisme', 'à fermer les écoles'], 'On ferme l\'Enclos avant les premiers signes visibles.');
  q('alerte', 'Qui peut entrer dans l\'Enclos à l\'alerte 1 ?', 'seulement les personnes autorisées', ['tout le monde', 'les touristes seulement', 'les enfants seulement'], 'L\'accès au public est interdit.');
  q('alerte', 'Pourquoi retourne-t-on à la vigilance après la sauvegarde ?', 'le volcan reste actif et surveillé', ['il est éteint', 'il n\'y a plus de volcan', 'par erreur'], 'Un volcan actif peut se réveiller à nouveau.');
  q('alerte', 'Qui informe la population en cas d\'alerte ?', 'la préfecture et les médias', ['les oiseaux', 'les poissons', 'les voisins seulement'], 'Elle publie des communiqués officiels.');
  q('alerte', 'À qui doit-on se fier pour connaître le niveau d\'alerte ?', 'aux sources officielles', ['aux rumeurs', 'au bouche à oreille', 'à une vidéo inconnue'], 'On vérifie sur le site de la préfecture et de l\'OVPF.');
  q('alerte', 'Quel niveau d\'alerte annonce une éruption probable ?', 'l\'alerte 1', ['la vigilance', 'la sauvegarde', 'l\'alerte 2.3'], 'L\'alerte 1 signale que l\'éruption peut commencer.');
  q('alerte', 'Quel niveau d\'alerte signale une éruption hors de l\'Enclos ?', 'l\'alerte 2.3', ['la vigilance', 'l\'alerte 1', 'la sauvegarde'], 'C\'est le niveau de protection de la population.');
  q('alerte', 'Quel niveau d\'alerte vient après la fin d\'une éruption ?', 'la sauvegarde', ['l\'alerte 2.3', 'l\'alerte 1', 'aucun'], 'Le retour à la vigilance vient ensuite.');
  q('alerte', 'Une éruption dans le Dolomieu, sans danger pour les habitants, correspond à...', 'l\'alerte 2.1', ['l\'alerte 2.3', 'la vigilance', 'la sauvegarde'], 'La lave reste dans l\'Enclos.');

  /* HIST : histoire des éruptions */
  q('hist', 'En quelle année a eu lieu l\'éruption d\'avril 2007 ?', 'en 2007', ['en 1807', 'en 2107', 'en 1957'], 'Elle est restée l\'une des plus importantes éruptions du volcan.');
  q('hist', 'Que s\'est-il passé en avril 2007 au Dolomieu ?', 'le cratère s\'est effondré', ['il s\'est transformé en lac', 'il a disparu', 'il a pris feu'], 'Il s\'est creusé de plusieurs centaines de mètres.');
  q('hist', 'De combien le Dolomieu s\'est-il creusé en 2007, à peu près ?', 'environ 300 mètres', ['environ 3 mètres', 'environ 30 kilomètres', 'environ 3 centimètres'], 'Les mesures donnent plus de 300 mètres.');
  q('hist', 'En avril 2007, la lave a atteint...', 'la mer', ['la lune', 'la ville de Saint-Denis', 'l\'aéroport'], 'Elle a traversé la route et est arrivée dans l\'océan.');
  q('hist', 'L\'éruption de 2007 a-t-elle fait des victimes ?', 'non', ['oui, beaucoup', 'oui, plusieurs milliers', 'on ne sait pas'], 'Les secours et la surveillance ont protégé la population.');
  q('hist', 'En 1977, la lave a atteint...', 'des maisons de Piton Sainte-Rose', ['la ville de Saint-Denis', 'le port de Saint-Pierre', 'l\'aéroport'], 'C\'était la première éruption hors de l\'Enclos du 20e siècle.');
  q('hist', 'Quelle église a été épargnée à Piton Sainte-Rose en 1977 ?', 'Notre-Dame-des-Laves', ['Saint-Louis', 'Sainte-Anne de Saint-Benoît', 'Saint-Paul'], 'La lave a contourné l\'église, rebaptisée « Notre-Dame-des-Laves ».');
  q('hist', 'Une éruption qui sort de l\'Enclos s\'appelle...', 'une éruption hors enclos', ['une éruption en cratère', 'une éruption d\'eau', 'une éruption de neige'], 'Elles sont rares, mais dangereuses pour les habitants.');
  q('hist', 'Quelles années ont connu des éruptions hors enclos au 20e siècle ?', '1977, 1986 et 1998', ['1900 et 1950', '1500 et 1600', '2010 et 2020'], 'Ces éruptions ont eu lieu hors de l\'Enclos.');
  q('hist', 'Qu\'a-t-il changé après 1977 ?', 'la surveillance et la prévention se sont renforcées', ['on a oublié le volcan', 'on a détruit le volcan', 'rien ne s\'est passé'], 'L\'observatoire s\'est équipé et les plans de secours ont progressé.');
  q('hist', 'À peu près combien de temps dure une éruption du Piton de la Fournaise ?', 'quelques jours à quelques mois', ['quelques secondes', 'des milliers d\'années', 'un siècle'], 'La durée varie beaucoup.');
  q('hist', 'À la fin de 2025, quel signe a précédé le réveil du volcan ?', 'une crise sismique sous le sommet', ['une grosse marée', 'un orage', 'une comète'], 'Les séismes se sont multipliés en décembre 2025.');
  q('hist', 'En décembre 2025, que s\'est-il passé le 5 ?', 'une crise sismique a fait passer en alerte 1', ['une éruption majeure hors enclos', 'un cyclone', 'un tsunami'], 'Les séismes sont devenus très nombreux ; la préfecture a déclenché l\'alerte 1.');
  q('hist', 'En 2026, quelle éruption a eu lieu à la mi-janvier ?', 'une éruption dans l\'Enclos (alerte 2.1)', ['une éruption hors enclos', 'une éruption sous la mer', 'aucune'], 'L\'éruption du 18 janvier 2026 est restée dans l\'Enclos.');
  q('hist', 'Les éruptions du Piton de la Fournaise sont-elles toutes de la même taille ?', 'non, elles varient beaucoup', ['oui, exactement', 'oui, elles font un mètre', 'on ne peut pas les comparer'], 'Certaines éruptions sont petites, d\'autres très volumineuses.');
  q('hist', 'Pourquoi les habitants de La Réunion connaissent-ils bien les consignes ?', 'le volcan fait partie de leur histoire', ['c\'est un jeu', 'c\'est une mode', 'on ne sait pas'], 'La prévention est enseignée dès l\'école.');
  q('hist', 'Quelle ville connaît des coulées proches, côté est ?', 'Sainte-Rose', ['Saint-Leu', 'Saint-Paul', 'Saint-Denis'], 'Piton Sainte-Rose a été touché en 1977.');
  q('hist', 'À quoi servent les archives des anciennes éruptions ?', 'à mieux comprendre les futures', ['à faire peur', 'à décorer', 'à rien'], 'Elles aident à repérer des régularités.');
  q('hist', 'Les éruptions de 2007 ont montré que...', 'le volcan peut changer vite', ['le volcan est éteint', 'rien ne se passe jamais', 'la lave reste toujours en haut'], 'L\'effondrement a surpris même les scientifiques.');
  q('hist', 'Quel nom est donné à l\'éruption de 2007 dans les livres ?', 'l\'éruption d\'avril 2007', ['l\'éruption blanche', 'l\'éruption du siècle de glace', 'l\'éruption des rois'], 'Elle est restée l\'une des plus importantes du volcan.');
  q('hist', 'Qu\'est-ce qu\'un « fait historique vérifié » ?', 'un fait confirmé par des sources', ['une rumeur', 'une légende', 'une devinette'], 'Il faut toujours vérifier d\'où vient une information.');
  q('hist', 'Pourquoi note-t-on la date et l\'heure d\'une éruption ?', 'pour comprendre son évolution', ['pour s\'amuser', 'pour la vendre', 'pour la cacher'], 'Chaque éruption laisse un dossier scientifique.');
  q('hist', 'Que montrent les anciens récits de voyageurs ?', 'que le volcan est actif depuis longtemps', ['que le volcan est nouveau', 'qu\'il n\'existe pas', 'que La Réunion est plate'], 'Les premiers habitants ont décrit des éruptions.');
  q('hist', 'Que mesure-t-on après une éruption ?', 'le volume de lave émis', ['le nombre de nuages', 'la température du vent', 'la taille des oiseaux'], 'On le compare aux autres éruptions.');
  q('hist', 'Que laisse une coulée refroidie ?', 'une nouvelle roche volcanique', ['du sable de plage', 'une forêt', 'un lac'], 'La végétation reviendra petit à petit.');

  /* SECU : les bons réflexes */
  q('secu', 'Que doit-on faire en cas d\'alerte volcan ?', 'suivre les consignes des autorités', ['se rapprocher pour regarder', 'ignorer les messages', 'partir se baigner'], 'Les consignes sont faites pour protéger les personnes.');
  q('secu', 'Peut-on entrer dans l\'Enclos quand il est fermé ?', 'non, c\'est interdit et dangereux', ['oui, avec un ami', 'oui, de nuit', 'oui, avec un chien'], 'Une éruption peut commencer sans prévenir.');
  q('secu', 'Que faire si l\'on sent une forte odeur de soufre ?', 'quitter la zone et s\'éloigner', ['respirer plus fort', 'rester pour photographier', 'chercher d\'où ça vient'], 'Le dioxyde de soufre irrite les voies respiratoires.');
  q('secu', 'Peut-on se baigner près du point où la lave entre dans la mer ?', 'non, c\'est dangereux', ['oui, l\'eau est chaude', 'oui, avec un masque', 'oui, de nuit'], 'Le laze et l\'eau très chaude sont dangereux.');
  q('secu', 'Pourquoi ne faut-il pas marcher sur une coulée récente ?', 'la croûte peut se casser, la lave est dessous', ['elle est collante', 'elle est mouillée', 'elle est glacée'], 'Le risque de brûlure est grave.');
  q('secu', 'Peut-on ramasser des cheveux de Pelé à mains nues ?', 'non, ils piquent', ['oui, ils sont doux', 'oui, ils sont sucrés', 'oui, ils sont chauds'], 'Ce sont des fragments de verre très fins.');
  q('secu', 'Que faire si la route est coupée par une coulée ?', 'respecter la déviation', ['passer quand même', 'marcher sur la lave', 'attendre dessus'], 'Les routes sont fermées pour des raisons de sécurité.');
  q('secu', 'Qui peut s\'approcher d\'une éruption ?', 'seulement les personnes autorisées', ['tous les curieux', 'les enfants', 'les touristes'], 'Les scientifiques et secours savent comment se protéger.');
  q('secu', 'Pourquoi ne faut-il pas utiliser de drone sans autorisation près d\'une éruption ?', 'cela gêne les secours', ['les drones fondent', 'c\'est trop beau', 'c\'est sans danger'], 'Les hélicoptères de secours ont besoin de l\'espace aérien libre.');
  q('secu', 'Que doit-on porter en randonnée près du volcan ?', 'de bonnes chaussures, de l\'eau, un vêtement chaud', ['un maillot de bain', 'des sandales', 'rien'], 'Les conditions peuvent changer très vite en altitude.');
  q('secu', 'Quel numéro appelle-t-on en cas d\'urgence en France ?', 'le 112', ['le 12', 'le 7 777', 'le 123'], 'Le 112 est le numéro d\'urgence européen.');
  q('secu', 'À quoi sert un kit d\'urgence familial ?', 'à tenir quelques heures sans aide', ['à décorer la maison', 'à jouer', 'à cuisiner uniquement'], 'Il contient de l\'eau, une lampe, une radio, des papiers.');
  q('secu', 'Que doit contenir un kit d\'urgence ?', 'de l\'eau, une lampe, une radio, des médicaments', ['des jouets seulement', 'des fruits frais', 'du sable'], 'Chaque famille adapte son kit.');
  q('secu', 'Pourquoi une radio à piles est-elle utile ?', 'elle fonctionne même sans électricité', ['elle chante', 'elle fait de la lumière', 'elle chauffe'], 'On peut ainsi suivre les consignes.');
  q('secu', 'Quel est le meilleur réflexe si un gaz irrite les yeux et la gorge ?', 'sortir de la zone et chercher de l\'air frais', ['souffler fort', 'courir vers le panache', 'fermer les yeux et rester'], 'Il faut s\'éloigner du panache et chercher de l\'air frais.');
  q('secu', 'Que faire si le vent amène le panache de gaz vers soi ?', 'se mettre à l\'abri dans un bâtiment fermé', ['monter sur un toit', 'ouvrir toutes les fenêtres', 'chercher le panache'], 'On ferme portes et fenêtres.');
  q('secu', 'Peut-on faire confiance à une vidéo sans source sur un réseau social ?', 'non, il faut vérifier', ['oui, toujours', 'oui, si elle est belle', 'oui, si elle est courte'], 'On vérifie auprès de la préfecture et de l\'OVPF.');
  q('secu', 'Que faire des enfants près d\'une éruption ?', 'les garder loin et les rassurer', ['les laisser s\'approcher', 'les envoyer seuls', 'les laisser filmer'], 'Un adulte reste près d\'eux.');
  q('secu', 'Que faire des animaux de compagnie en cas d\'évacuation ?', 'les emmener avec soi si possible', ['les laisser seuls', 'les lâcher dans la nature', 'les oublier'], 'Ils font partie de la famille.');
  q('secu', 'Comment respecter la nature autour du volcan ?', 'rester sur les sentiers et ne rien laisser', ['arracher les plantes', 'allumer un feu', 'jeter ses déchets'], 'Le Parc national protège ce site exceptionnel.');
  q('secu', 'Qu\'est-ce que le Parc national de La Réunion ?', 'un espace protégé qui couvre les Hauts de l\'île', ['un parc d\'attractions', 'un supermarché', 'une école'], 'Il protège la faune, la flore et les paysages.');
  q('secu', 'Pourquoi le volcan est-il aussi une richesse ?', 'il donne des paysages et des sols fertiles', ['il est un danger seulement', 'il fait du bruit', 'il fait peur'], 'Les terres volcaniques sont riches : l\'île vit aussi de ce que le volcan a construit.');
  q('secu', 'Le volcan est-il un danger pour tout le monde ?', 'surtout pour ceux qui s\'approchent sans autorisation', ['pour tous les enfants', 'pour tous les touristes', 'pour tous les oiseaux'], 'Les habitants éloignés de la zone sont protégés par la surveillance.');
  q('secu', 'Quelle est la meilleure façon de regarder une éruption ?', 'à distance, depuis un point autorisé', ['du bord de la fissure', 'en marchant dans la coulée', 'en plongeant dans la mer'], 'Les points d\'observation sont fixés par les autorités.');

  /* SCI : comprendre (cycle, séismes, gaz) */
  q('sci', 'Quel est le premier signe d\'un réveil du volcan ?', 'plus de séismes sous le sommet', ['moins de séismes', 'de la neige', 'une mer calme'], 'Les séismes marquent la montée du magma.');
  q('sci', 'Pourquoi le volcan gonfle-t-il avant une éruption ?', 'du magma s\'accumule dans la chambre', ['il boit de l\'eau', 'il tombe en panne', 'il respire'], 'La chambre se remplit et pousse sur la roche.');
  q('sci', 'Qu\'appelle-t-on la chambre magmatique ?', 'la poche où le magma s\'accumule', ['une salle de classe', 'une grotte de mer', 'un cratère'], 'Elle se trouve sous le sommet, à quelques kilomètres de profondeur.');
  q('sci', 'Qu\'est-ce qu\'un dyke ?', 'une fissure remplie de magma', ['une barrière de sable', 'un mur de pierre', 'un cours d\'eau'], 'Le magma s\'y faufile en cassant la roche.');
  q('sci', 'Comment le magma monte-t-il vers la surface ?', 'il est moins dense et plus chaud que la roche autour', ['il est poussé par le vent', 'il saute', 'il nage'], 'Il est plus léger, donc il monte.');
  q('sci', 'Que se passe-t-il quand le magma casse la roche ?', 'des séismes se produisent', ['il pleut', 'le soleil se lève', 'la mer monte'], 'Chaque petit séisme est un craquement de la roche.');
  q('sci', 'Les séismes volcaniques sont-ils toujours forts ?', 'non, la plupart sont très petits', ['oui, toujours énormes', 'oui, ils font tomber les maisons', 'ils sont inexistants'], 'Ils sont détectés par des instruments sensibles.');
  q('sci', 'Qu\'est-ce que le cycle d\'un volcan ?', 'recharge, gonflement, intrusion, éruption, repos', ['jour, nuit, jour', 'été, hiver, été', 'pluie, soleil, vent'], 'Le cycle recommence ensuite.');
  q('sci', 'Que fait le volcan après l\'éruption ?', 'il se dégonfle', ['il gonfle encore plus', 'il disparaît', 'il se remplit d\'eau'], 'Une partie du magma a quitté la chambre.');
  q('sci', 'À quoi sert la déformation du sol, mesurée par GNSS ?', 'savoir si du magma s\'accumule', ['connaître l\'heure', 'prévoir la pluie', 'faire du sport'], 'C\'est un signe majeur de la préparation d\'une éruption.');
  q('sci', 'Les gaz volcaniques sont-ils tous visibles ?', 'non, certains sont invisibles', ['oui, tous', 'ce sont des nuages', 'ce sont des insectes'], 'Le dioxyde de carbone est invisible et sans odeur.');
  q('sci', 'Qu\'est-ce que la pluie acide ?', 'une pluie qui contient des gaz acides dissous', ['une pluie de bonbons', 'une pluie de feuilles', 'une pluie de pierres'], 'Le dioxyde de soufre peut la former.');
  q('sci', 'Qu\'est-ce qui rend les éruptions de La Réunion peu explosives ?', 'la lave est fluide, les gaz s\'échappent facilement', ['l\'eau de pluie', 'la forme de l\'île', 'le vent'], 'Les gaz s\'échappent sans trop de violence.');
  q('sci', 'Que veut dire « fissure éruptive » ?', 'une fente par laquelle sort la lave', ['une fente dans un mur', 'une fente sous la mer', 'une fente dans un arbre'], 'Plusieurs fissures peuvent s\'ouvrir lors d\'une même éruption.');
  q('sci', 'Qu\'est-ce qu\'un cône éruptif ?', 'un petit édifice formé par les projections autour de la fissure', ['un chapeau', 'une glace', 'un arbre'], 'Il se construit en quelques jours.');
  q('sci', 'Pourquoi la lave se fige-t-elle plus vite en surface ?', 'l\'air la refroidit', ['elle sèche au soleil', 'elle gèle', 'elle disparaît'], 'L\'extérieur durcit pendant que l\'intérieur reste chaud.');
  q('sci', 'À quoi sert une carte des coulées anciennes ?', 'à repérer par où la lave peut passer', ['à choisir un pique-nique', 'à jouer', 'à décorer'], 'Elle aide à préparer les secours.');
  q('sci', 'Pourquoi les scientifiques mesurent-ils aussi la température ?', 'pour repérer les zones chaudes et les coulées', ['pour savoir s\'il faut un manteau', 'pour jouer', 'pour décorer'], 'La caméra thermique montre la chaleur à distance.');
  q('sci', 'Une éruption sous-marine est-elle possible autour de l\'île ?', 'oui, le volcan se prolonge sous la mer', ['non, jamais', 'seulement dans les rivières', 'seulement en hiver'], 'Une partie du volcan est sous l\'océan.');
  q('sci', 'Que signifie « hors enclos » ?', 'à l\'extérieur de la grande dépression', ['dans le cratère', 'dans un cirque', 'dans un parc'], 'Ces éruptions sont rares et dangereuses pour les habitants.');
  q('sci', 'Que peut déclencher un grand effondrement de cratère ?', 'de nouvelles fissures et de petits séismes', ['une neige', 'un arc-en-ciel', 'des marées'], 'En 2007, l\'effondrement a bouleversé le sommet.');
  q('sci', 'Pourquoi l\'éruption est-elle un spectacle et un danger à la fois ?', 'elle est belle mais très chaude et imprévisible', ['elle est froide', 'elle est silencieuse', 'elle est toujours petite'], 'La beauté ne doit pas faire oublier le danger.');
  q('sci', 'Comment peut-on aider à protéger La Réunion du volcan ?', 'en connaissant les réflexes et en respectant les consignes', ['en ignorant les alertes', 'en s\'approchant', 'en filmant sans fin'], 'Chaque habitant peut devenir un gardien de la prévention.');
  q('sci', 'Qu\'est-ce que la « surveillance » d\'un volcan ?', 'observer ses signes pour prévenir avant l\'éruption', ['le décorer', 'le déplacer', 'le laver'], 'C\'est le travail de l\'observatoire.');
  q('sci', 'Pourquoi dit-on que la science est une chaîne ?', 'chaque mesure en complète d\'autres', ['elle est lourde', 'elle est en métal', 'elle fait du bruit'], 'Séismes, déformations et gaz se complètent.');
  q('sci', 'Une mesure isolée suffit-elle à décider d\'une alerte ?', 'non, on croise plusieurs mesures', ['oui, toujours', 'oui, un seul séisme suffit', 'oui, la caméra suffit toujours'], 'La décision repose sur un ensemble de signes.');
  q('sci', 'Que veut dire « simulation » dans un jeu ?', 'une situation inventée pour apprendre', ['une vraie éruption', 'une photo', 'un film réel'], 'Les courbes du jeu sont des simulations, pas des relevés réels.');

  KwFX_QUIZ.banque('volcan-alerte', { ile: 'Naissance de l\'île', vol: 'Le Piton de la Fournaise', magma: 'Magma et laves', inst: 'Surveiller le volcan', alerte: 'Niveaux d\'alerte', hist: 'Histoire des éruptions', secu: 'Les bons réflexes', sci: 'Comprendre le volcan' }, L);
  if (typeof window !== 'undefined') window.VA_NB_Q = L.length;
})();
