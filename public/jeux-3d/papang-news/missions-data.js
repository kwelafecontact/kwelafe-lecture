// Missions de Papangue de l'île (8 déc. 2026) : 150 niveaux, chacun avec un objectif de vol et une question éducative.
// Aucun chronomètre, aucune punition : une mauvaise réponse donne simplement la bonne réponse et reste à retenter dans l'album.
// Format d'un niveau : M(but, argument, question, bonne réponse, [deux fausses réponses], fiche expliquée après la réponse)
//   but : lieu (site), bassin, oiseau (rencontre), proie (chasses), proie (chasses réussies), haut (altitude en m), bas (secondes sous 40 m du sol),
//         km (distance de vol), photo, parade, plane (secondes dans un courant ascendant), pose (se poser).
export const CHAPITRES=[
 {nom:'Les grands repères',ico:'🗺️'},{nom:'Autour de l\'île',ico:'🧭'},{nom:'Les bassins, première partie',ico:'💧'},{nom:'Les bassins, deuxième partie',ico:'💦'},
 {nom:'Les oiseaux et les animaux',ico:'🦅'},{nom:'La mer et le lagon',ico:'🌊'},{nom:'Forêts, plantes et saveurs',ico:'🌿'},{nom:'Volcans et roches',ico:'🌋'},
 {nom:'Histoire et traditions',ico:'🏛️'},{nom:'Langue, cuisine et climat',ico:'🗣️'}
];
const L=[];
const M=(but,arg,q,bonne,fausses,fiche)=>L.push({but,arg,q,bonne,fausses,fiche});

// ---------- 1. Les grands repères (niveaux 1 à 15) ----------
M('lieu','saint-paul',`En quelle année les premiers habitants s'installent-ils à Saint-Paul ?`,`1663`,[`1848`,`1946`],`1663 : début du peuplement. 1848 : abolition de l'esclavage. 1946 : l'île devient un département.`);
M('lieu','saint-gilles',`Qu'est-ce qui protège le lagon de Saint-Gilles des grosses vagues ?`,`Un récif de corail`,[`Un mur de béton`,`Une forêt de filaos`],`Le récif casse les vagues : à l'abri derrière lui, l'eau du lagon reste calme.`);
M('lieu','saint-leu',`Pour quel sport la vague de Saint-Leu est-elle célèbre ?`,`Le surf`,[`Le ski`,`L'escalade`],`Saint-Leu a aussi d'anciennes salines sur sa côte.`);
M('lieu','etang-sale',`Pourquoi la plage de l'Étang-Salé est-elle noire ?`,`Son sable vient de lave refroidie`,[`Elle est sale`,`Elle est couverte d'algues`],`La mer brise la lave refroidie en petits grains noirs. Derrière la plage, il y a une forêt de filaos.`);
M('lieu','saint-louis',`Quelle grande usine se trouve près de Saint-Louis ?`,`L'usine sucrière du Gol`,[`Une usine de voitures`,`Une usine de vanille`],`Autour de l'usine, les champs de canne à sucre s'étendent à perte de vue.`);
M('lieu','saint-pierre',`Dans quelle partie de l'île se trouve Saint-Pierre ?`,`Au sud`,[`Au nord`,`Dans le cirque de Mafate`],`C'est la grande ville du sud, avec son port de plaisance et son front de mer.`);
M('lieu','le-tampon',`Quelle plante parfumée est liée au Tampon ?`,`Le géranium`,[`La lavande`,`Le lilas`],`Le Tampon, plus frais que la côte, est connu pour ses fleurs et son géranium.`);
M('lieu','plaine-cafres',`Quel animal voit-on beaucoup sur la Plaine-des-Cafres ?`,`Des vaches`,[`Des chameaux`,`Des pingouins`],`C'est un plateau d'élevage, avec un air frais, entre le Tampon et le volcan.`);
M('lieu','plaine-palmistes',`Quel climat a la Plaine-des-Palmistes ?`,`Frais et très humide`,[`Chaud et sec`,`Glacial toute l'année`],`C'est un plateau près de la grande forêt de Bébour.`);
M('lieu','saint-benoit',`Pourquoi Saint-Benoît est-elle si verte ?`,`Elle est sur la côte au vent, où il pleut souvent`,[`Elle est dans un désert`,`Elle est sur un glacier`],`Les alizés apportent les nuages sur l'est : les pluies y sont plus fréquentes qu'à l'ouest.`);
M('lieu','saint-andre',`Quels bâtiments colorés voit-on à Saint-André ?`,`Des temples tamouls`,[`Des châteaux`,`Des phares`],`La côte est mêle champs de canne à sucre et temples aux couleurs vives.`);
M('lieu','salazie',`Quel cirque est le plus arrosé de l'île ?`,`Salazie`,[`Cilaos`,`Mafate`],`À Salazie, les cascades sont partout, et les chouchous poussent dans les jardins.`);
M('lieu','hell-bourg',`Hell-Bourg se trouve dans quel cirque ?`,`Salazie`,[`Cilaos`,`Mafate`],`C'est un village connu pour ses belles cases créoles.`);
M('lieu','neiges',`Quel sommet est le point culminant de La Réunion ?`,`Le Piton des Neiges`,[`Le Piton de la Fournaise`,`Le Maïdo`],`Avec 3 069 m, c'est le toit de l'île. Ce volcan est éteint et très érodé.`);
M('lieu','cilaos',`Pour quoi Cilaos est-il connu ?`,`Ses sources chaudes et ses lentilles`,[`Ses glaciers`,`Ses plages de sable noir`],`Cilaos est aussi connu pour sa route pleine de virages.`);

// ---------- 2. Autour de l'île (16 à 30) ----------
M('lieu','mafate',`Comment rejoint-on le cirque de Mafate ?`,`À pied, ou par les airs`,[`Par l'autoroute`,`Par le petit train`],`Aucune route n'arrive à Mafate. Le matériel y est souvent apporté par hélicoptère.`);
M('lieu','maido',`Le Maïdo offre une vue plongeante sur quel cirque ?`,`Mafate`,[`Cilaos`,`Salazie`],`C'est un belvédère à plus de 2 000 m, juste au bord de Mafate.`);
M('lieu','le-port',`À quoi sert surtout la ville du Port ?`,`Son grand port reçoit presque tout ce qui arrive par bateau`,[`Elle cultive le café`,`Elle abrite le volcan`],`Le Port est le grand port de l'île, sur la côte ouest.`);
M('lieu','saint-denis',`Quel est le chef-lieu de La Réunion ?`,`Saint-Denis`,[`Saint-Pierre`,`Saint-Paul`],`Saint-Denis est au nord de l'île, entre la mer et la montagne.`);
M('lieu','gillot',`Comment s'appelle l'aéroport de Gillot ?`,`Roland-Garros`,[`Pierrefonds`,`Saint-Exupéry`],`Pierrefonds est l'autre aéroport de l'île, près de Saint-Pierre.`);
M('lieu','sainte-rose',`Que s'est-il passé en 1977 à Sainte-Rose ?`,`Une coulée de lave s'est arrêtée devant l'église`,[`Un cyclone a emporté l'église`,`Un train est arrivé`],`L'église est connue sous le nom de Notre-Dame-des-Laves.`);
M('lieu','fournaise',`À quelle altitude culmine le Piton de la Fournaise ?`,`2 632 m`,[`1 100 m`,`3 069 m`],`C'est l'un des volcans les plus actifs du monde. Le Piton des Neiges, lui, monte à 3 069 m.`);
M('lieu','saint-philippe',`Que laissent les coulées de lave quand elles arrivent à la mer ?`,`Des paysages tout noirs`,[`Des forêts de bambous`,`De grandes plages blanches`],`Ici, les coulées du volcan sont descendues jusqu'à la mer.`);
M('lieu','cap-mechant',`Qui trouve refuge sur les falaises du Cap Méchant ?`,`Des oiseaux marins`,[`Des ours`,`Des chameaux`],`Les falaises battues par les vagues sont la maison des oiseaux de mer.`);
M('lieu','saint-joseph',`Quelle rivière fait sa belle cascade à Saint-Joseph ?`,`La rivière Langevin`,[`La rivière du Mât`,`La rivière des Galets`],`Saint-Joseph est dans le sud sauvage, au pied du volcan.`);
M('haut',500,`Pourquoi fait-il plus frais quand on monte en altitude ?`,`L'air se refroidit quand on s'élève`,[`On se rapproche de la Lune`,`Le soleil devient plus petit`],`En moyenne, la température baisse d'environ 6 °C tous les 1 000 m.`);
M('km',5,`Dans quel océan se trouve La Réunion ?`,`L'océan Indien`,[`L'océan Atlantique`,`L'océan Pacifique`],`La Réunion est à environ 700 km à l'est de Madagascar.`);
M('proie',1,`Comment le papangue chasse-t-il le plus souvent ?`,`En volant bas, au-dessus des champs`,[`Très haut, au-dessus des nuages`,`Sous l'eau`],`Il repère sa proie depuis les airs, puis fond dessus les serres en avant.`);
M('photo',1,`Quelle est la superficie approximative de La Réunion ?`,`Environ 2 500 km²`,[`Environ 250 km²`,`Environ 25 000 km²`],`L'île mesure environ 63 km de long sur 45 km de large.`);
M('pose',0,`Dans quel archipel se trouve La Réunion ?`,`Les Mascareignes`,[`Les Seychelles`,`Les Maldives`],`Avec Maurice et Rodrigues, elle forme l'archipel des Mascareignes.`);

// ---------- 3. Les bassins, première partie (31 à 45) ----------
M('bassin','bassin-18',`Comment se forme un bassin au pied d'une cascade ?`,`L'eau et les galets creusent la roche en tourbillonnant`,[`Des animaux le creusent`,`Des maçons le construisent`],`Au fil des siècles, le tourbillon use la roche et forme un creux profond.`);
M('bassin','pirogue',`Pourquoi ne faut-il pas se baigner quand il a plu dans les Hauts ?`,`Les rivières peuvent monter très vite`,[`L'eau devient salée`,`Les poissons mordent`],`Il peut pleuvoir en haut sans que le ciel soit gris en bas : les crues arrivent en quelques minutes.`);
M('bassin','caverne',`De quelle roche sont faites les parois de la plupart des bassins ?`,`Le basalte, une roche volcanique`,[`Le marbre`,`Le sable`],`Le basalte vient de la lave refroidie : c'est la roche de toute l'île.`);
M('bassin','bleu-eperon',`Où finit le voyage d'une rivière ?`,`Dans la mer`,[`Dans le volcan`,`Dans le ciel`],`L'eau de pluie descend la montagne par les ravines et les rivières, puis rejoint l'océan.`);
M('bassin','malheur',`Que fait l'eau de pluie sur les pentes de l'île ?`,`Elle ruisselle vers les ravines et les rivières`,[`Elle remonte vers le sommet`,`Elle s'évapore aussitôt`],`Une partie s'infiltre aussi dans le sol et ressort plus bas, en sources.`);
M('bassin','aigrettes',`Comment appelle-t-on une chute d'eau ?`,`Une cascade`,[`Une dune`,`Un récif`],`Les cascades de l'île tombent souvent de falaises de basalte.`);
M('bassin','cormoran',`Pourquoi certains bassins paraissent-ils bleus ou verts ?`,`L'eau claire absorbe les couleurs chaudes et laisse revenir le bleu et le vert`,[`On y verse de la peinture`,`Les poissons sont bleus`],`Plus l'eau est claire et profonde, plus sa couleur est intense.`);
M('bassin','maniquet',`Que faut-il faire pour garder les bassins propres ?`,`Ne rien laisser derrière soi`,[`Jeter les papiers à l'eau`,`Laver son linge dedans`],`Emporter ses déchets protège l'eau, les poissons et ceux qui viendront après nous.`);
M('bassin','salazes',`Quel animal d'eau douce, cousin de la crevette, vit dans les rivières ?`,`Le camaron (la chevrette)`,[`Le homard bleu`,`Le crabe des neiges`],`Le camaron se cache sous les pierres, dans les eaux claires.`);
M('bassin','bleu-cilaos',`Que sont les bichiques ?`,`De tout petits poissons qui remontent les rivières`,[`Des oiseaux de mer`,`Des coquillages`],`Ils naissent en mer, puis remontent les rivières. On en fait le célèbre cari bichique.`);
M('bassin','puits-des-anglais',`À quoi servent les racines des plantes au bord de l'eau ?`,`À retenir la terre des berges`,[`À faire monter l'eau`,`À chauffer l'eau`],`Sans elles, la pluie emporterait la terre dans la rivière.`);
M('proie',1,`De quelle couleur sont les pattes du papangue ?`,`Jaunes`,[`Rouges`,`Noires`],`Ses pattes jaunes lui ont valu son nom créole de « pied jaune ».`);
M('km',10,`À La Réunion, change-t-on d'heure en été ?`,`Non, on garde la même heure toute l'année`,[`Oui, on avance d'une heure`,`Oui, on recule de deux heures`],`Près de l'équateur, les jours varient peu : l'île ne change pas d'heure.`);
M('bas',8,`Où le papangue fait-il son nid ?`,`Au sol ou à faible hauteur`,[`Au sommet des palmiers`,`Dans une grotte sous la mer`],`Le nid est fait de petites branches et d'herbes.`);
M('plane',6,`Comment un oiseau plane-t-il sans battre des ailes ?`,`Il profite de l'air qui monte`,[`Il a un petit moteur`,`Il tombe lentement et c'est tout`],`Le vent qui rencontre une falaise ou une montagne monte le long de la pente : les oiseaux s'en servent.`);

// ---------- 4. Les bassins, deuxième partie (46 à 60) ----------
M('bassin','cadet',`Dans quel sens coule une rivière ?`,`De la montagne vers la mer`,[`De la mer vers la montagne`,`Autour du volcan`],`L'eau descend toujours vers le point le plus bas.`);
M('bassin','grand-etang',`Qu'est-ce que le Grand Étang ?`,`Un lac naturel entouré de forêt`,[`Un port de pêche`,`Un volcan`],`C'est le grand lac de l'île, près de Saint-Benoît.`);
M('bassin','la-mer',`Qu'est-ce qu'une ravine ?`,`Un petit vallon creusé par l'eau`,[`Un sentier de sable`,`Un poisson`],`Beaucoup de ravines sont à sec, puis se remplissent d'un coup en cas de forte pluie.`);
M('bassin','la-paix',`Pourquoi l'est de l'île reçoit-il plus de pluie ?`,`Les vents d'est apportent des nuages qui butent sur les montagnes`,[`Il est plus près du soleil`,`Il y a plus de volcans`],`C'est pour cela que l'est est vert, et que l'ouest est plus sec.`);
M('bassin','bleu-sainte-anne',`Comment s'appelle le vent régulier qui souffle de l'est ?`,`L'alizé`,[`Le mistral`,`Le blizzard`],`Les alizés soufflent presque toute l'année sur l'océan Indien.`);
M('bassin','pilon',`Que faut-il faire quand l'orage gronde près d'un cours d'eau ?`,`S'éloigner de l'eau`,[`Plonger`,`Grimper dans un arbre`],`L'eau monte vite et la foudre tombe souvent sur ce qui est haut.`);
M('bassin','grondin',`Pourquoi les cascades sont-elles plus fortes après la pluie ?`,`Il y a beaucoup plus d'eau qui descend`,[`Le soleil les pousse`,`La roche chauffe`],`Après une grosse pluie, certaines cascades deviennent impressionnantes.`);
M('bassin','nicole',`Que sont les tunnels de lave ?`,`Des galeries laissées par une lave qui a coulé sous sa croûte`,[`Des tunnels creusés par les tangues`,`Des routes anciennes`],`La croûte refroidit en surface, la lave continue de couler dessous, puis le tunnel se vide.`);
M('bassin','boeuf',`À quoi sert une passe dans un récif ?`,`À entrer dans le lagon sans toucher le corail`,[`À cacher les poissons`,`À pêcher des perles`],`Les bateaux passent par ces ouvertures naturelles.`);
M('bassin','orage',`Quel animal peut changer de couleur selon son humeur ?`,`Le caméléon`,[`La tangue`,`Le papangue`],`Le caméléon panthère est venu de Madagascar.`);
M('bassin','marie-louise',`Comment la mer sculpte-t-elle les côtes de lave ?`,`Les vagues usent la roche et creusent des bassins`,[`Des machines la taillent`,`Le vent seul la sculpte`],`Sur la côte sauvage, la mer attaque la lave noire sans relâche.`);
M('photo',2,`Quel ensemble est classé au patrimoine mondial de l'UNESCO depuis 2010 ?`,`Les Pitons, cirques et remparts`,[`Le lagon`,`Les plages`],`C'est le cœur sauvage de l'île, protégé aussi par le Parc national.`);
M('haut',1000,`Quelle part de l'île est protégée dans le cœur du Parc national ?`,`Environ 42 %`,[`Environ 5 %`,`Environ 90 %`],`Les Hauts abritent des milieux qu'on ne trouve nulle part ailleurs.`);
M('km',15,`Comment s'appelait l'île avant de s'appeler La Réunion ?`,`Bourbon`,[`Madère`,`Ceylan`],`Le nom La Réunion apparaît sous la Révolution, puis devient définitif en 1848.`);
M('proie',2,`Que veut dire le surnom « pied jaune » ?`,`Il vient des pattes jaunes du papangue`,[`Il vient de son bec jaune`,`Il vient de la couleur de ses œufs`],`Le mâle est noir et blanc, la femelle est brune et un peu plus grande.`);

// ---------- 5. Les oiseaux et les animaux (61 à 75) ----------
M('oiseau','papangue',`Quel est le seul rapace qui niche à La Réunion ?`,`Le papangue`,[`L'aigle royal`,`Le faucon pèlerin`],`Le papangue, ou busard de Maillard, est une espèce protégée.`);
M('oiseau','petrel',`Où niche le pétrel de Barau, un oiseau de mer ?`,`Dans les montagnes, très haut dans l'île`,[`Sur les plages`,`Dans les arbres de la ville`],`Les lumières de la côte peuvent perdre les jeunes qui prennent leur envol.`);
M('oiseau','merle',`Qu'est-ce qu'une espèce endémique ?`,`Une espèce qui ne vit naturellement que dans une région précise`,[`Une espèce qui voyage toute l'année`,`Une espèce venue d'ailleurs`],`Le merle péï vit seulement dans les Mascareignes.`);
M('oiseau','tectec',`Que veut dire le nom du tec-tec ?`,`Il imite son cri`,[`Il décrit sa couleur`,`Il vient de Madagascar`],`Le tec-tec est un petit oiseau endémique de La Réunion.`);
M('oiseau','zoizo',`En créole réunionnais, que veut dire « zoizo » ?`,`Oiseau`,[`Poisson`,`Fleur`],`L'oiseau blanc, ou oiseau à lunettes, a un cercle blanc autour de l'œil.`);
M('oiseau','vierge',`Qu'est-ce qui rend l'oiseau la vierge facile à reconnaître ?`,`La longue queue du mâle`,[`Ses pattes rouges`,`Ses grandes oreilles`],`C'est un oiseau endémique de La Réunion.`);
M('proie',1,`Que mange le papangue ?`,`Surtout des rats, mais aussi des petits oiseaux, des tangues et des geckos`,[`Uniquement des fruits`,`Uniquement des poissons`],`Il peut aussi manger des animaux morts.`);
M('proie',2,`Où vit le gecko vert de Manapany, une espèce menacée ?`,`Sur quelques sites de la côte sud`,[`Dans tout le nord`,`Au sommet des pitons`],`On le protège pour qu'il ne disparaisse pas.`);
M('proie',3,`D'où vient la tangue (le tenrec) ?`,`De Madagascar`,[`D'Inde`,`De Chine`],`Elle a été apportée sur l'île par les humains.`);
M('proie',4,`Que fait la tangue pendant la saison fraîche ?`,`Elle dort dans un terrier`,[`Elle migre en bateau`,`Elle monte dans les arbres`],`Elle reprend ses forces et ressort quand la chaleur revient.`);
M('parade',1,`Que font les papangues pendant la parade ?`,`Des figures en vol, avec des cris`,[`Ils se battent au sol`,`Ils nagent ensemble`],`Les parades aériennes sont accompagnées de cris.`);
M('photo',3,`Pourquoi photographier les animaux sans trop s'approcher ?`,`Pour ne pas les déranger`,[`Pour qu'ils sourient`,`Pour économiser la batterie`],`Un oiseau dérangé peut abandonner son nid.`);
M('pose',0,`Combien d'œufs pond le papangue ?`,`Deux ou trois`,[`Un seul`,`Dix`],`Les œufs sont couvés pendant 33 à 36 jours.`);
M('plane',8,`Que fait le papangue en volant bas au-dessus des champs ?`,`Il cherche ses proies`,[`Il dort`,`Il compte les nuages`],`Il fond ensuite sur sa proie, les serres en avant.`);
M('proie',2,`Quelle tortue vient pondre sur les plages de l'île ?`,`La tortue verte`,[`La tortue géante de terre`,`La tortue des neiges`],`Elle revient souvent pondre sur la plage où elle est née.`);

// ---------- 6. La mer et le lagon (76 à 90) ----------
M('lieu','saint-paul',`Qu'est-ce que la marée ?`,`La montée et la descente de l'eau de mer`,[`Un courant d'air`,`Un orage`],`À La Réunion, la marée est faible.`);
M('lieu','saint-gilles',`Comment s'appelle la barrière de corail qui borde le lagon ?`,`Le récif`,[`Le rempart`,`La falaise`],`Le lagon est la zone calme entre la plage et le récif.`);
M('lieu','saint-leu',`Où observe-t-on et soigne-t-on les tortues marines à Saint-Leu ?`,`À Kélonia`,[`À Volcania`,`À l'Aquaparc`],`Kélonia est l'observatoire des tortues marines.`);
M('lieu','etang-sale',`Quel arbre retient le sable derrière la plage de l'Étang-Salé ?`,`Le filao`,[`Le cocotier`,`Le sapin`],`Ses racines et ses aiguilles protègent la dune du vent.`);
M('lieu','saint-pierre',`Quelle zone de mer est protégée par la Réserve naturelle marine créée en 2007 ?`,`Le lagon et son corail`,[`Les glaciers`,`Les volcans`],`Elle protège les récifs de la côte ouest et du sud-ouest.`);
M('lieu','cap-mechant',`Pourquoi les falaises plaisent-elles aux oiseaux marins ?`,`Ils y nichent à l'abri de beaucoup de dangers`,[`Parce qu'elles sont chaudes`,`Parce qu'il y a des routes`],`Un nid sur une corniche est difficile à atteindre.`);
M('proie',3,`Quel géant des mers visite l'île chaque hiver ?`,`La baleine à bosse`,[`Le lamantin`,`Le phoque`],`Les baleines à bosse viennent mettre bas et allaiter dans les eaux de l'île.`);
M('bas',10,`À quelle période viennent les baleines à bosse ?`,`Pendant l'hiver austral, environ de juillet à octobre`,[`En plein été, en décembre`,`Toute l'année pareil`],`En décembre, elles sont reparties vers les mers froides du sud.`);
M('km',20,`Que mangent les dauphins ?`,`Des poissons et des calmars`,[`Du corail`,`Des algues`],`Le dauphin tourneur saute en tournant sur lui-même.`);
M('photo',4,`Pourquoi ne faut-il pas marcher sur le corail ?`,`C'est un être vivant fragile`,[`Il est brûlant`,`Il porte malheur`],`Un seul pas peut casser des années de croissance.`);
M('haut',300,`Qu'est-ce que le corail ?`,`Une colonie de minuscules animaux qui bâtissent un squelette de pierre`,[`Une plante`,`Un caillou`],`Les coraux vivent grâce à de minuscules algues avec lesquelles ils s'associent.`);
M('plane',10,`Pourquoi la mer est-elle salée ?`,`Les rivières apportent des sels dissous venus des roches`,[`On y verse du sel`,`Les poissons fabriquent du sel`],`Au fil de millions d'années, l'eau a rassemblé ces sels dans l'océan.`);
M('pose',0,`Lequel de ces animaux est un mammifère ?`,`Le dauphin`,[`Le requin`,`Le thon`],`Le dauphin respire de l'air et allaite ses petits.`);
M('proie',3,`Comment le papangue attrape-t-il ses proies ?`,`Il fond dessus, les serres en avant`,[`Il nage sous l'eau`,`Il attend dans un nid`],`Il chasse surtout en volant bas, puis fond sur sa proie.`);
M('bas',15,`D'où vient le sable blanc des plages du lagon ?`,`Du corail et des coquillages brisés`,[`Du volcan`,`De la neige`],`Le sable noir, lui, vient de la lave.`);

// ---------- 7. Forêts, plantes et saveurs (91 à 105) ----------
M('lieu','le-tampon',`Que fabrique-t-on avec le géranium rosat ?`,`Une huile essentielle parfumée`,[`Du sucre`,`Du café`],`Distiller le géranium demande beaucoup de feuilles pour très peu d'huile.`);
M('lieu','plaine-cafres',`Que produit l'élevage sur la Plaine-des-Cafres ?`,`Du lait et de la viande`,[`Du sel`,`De la vanille`],`Les prés y restent verts presque toute l'année.`);
M('bassin','cadet',`Quel arbre venu du Japon est planté dans les Hauts ?`,`Le cryptomeria`,[`Le cerisier`,`Le baobab`],`On le plante pour son bois, ce n'est pas un arbre de l'île.`);
M('lieu','plaine-palmistes',`Quelle grande forêt se trouve près de la Plaine-des-Palmistes ?`,`Bébour`,[`Sherwood`,`L'Amazonie`],`Cette forêt est fraîche, humide et pleine de fougères.`);
M('lieu','saint-benoit',`Dans un cari, que veut dire « safran péi » ?`,`Le curcuma`,[`Le vrai safran`,`Le piment`],`Le curcuma donne sa couleur jaune aux plats.`);
M('lieu','sainte-rose',`Qui a trouvé en 1841 comment féconder la vanille à la main ?`,`Edmond Albius, un garçon de 12 ans`,[`Un roi de France`,`Un pirate`],`Cette méthode est encore utilisée dans le monde entier.`);
M('lieu','salazie',`Quel arbre est emblématique des Hauts de l'île ?`,`Le tamarin des Hauts`,[`Le cocotier`,`Le baobab`],`Sa cime plate ressemble à un parasol.`);
M('lieu','hell-bourg',`Quel légume pousse dans les jardins de Salazie ?`,`Le chouchou`,[`Le cacao`,`Le riz`],`Le chouchou grimpe sur des treilles et se mange en gratin ou en cari.`);
M('lieu','mafate',`Quelle plante sert à tresser sacs et paniers ?`,`Le vacoa`,[`Le cactus`,`Le chêne`],`Les feuilles du vacoa se tressent après séchage.`);
M('lieu','saint-louis',`Quelle plante donne le sucre de La Réunion ?`,`La canne à sucre`,[`La betterave`,`Le palmier`],`La canne couvre une grande partie des terres cultivées de l'île.`);
M('haut',1500,`Qu'est-ce qu'une plante envahissante ?`,`Une plante venue d'ailleurs qui prend la place des plantes locales`,[`Une plante très rare`,`Une plante qui sent bon`],`Elles menacent les espèces qu'on ne trouve que sur l'île.`);
M('bas',12,`Pourquoi protège-t-on les forêts de l'île ?`,`Elles abritent des espèces qu'on ne trouve nulle part ailleurs`,[`Elles font du bruit`,`Elles servent de parking`],`Une espèce disparue ici disparaît du monde entier.`);
M('proie',6,`D'où vient le letchi ?`,`De Chine`,[`D'Afrique`,`D'Amérique du Sud`],`Ses fruits rouges mûrissent à La Réunion en fin d'année.`);
M('km',30,`À quelle saison mûrit le letchi à La Réunion ?`,`En fin d'année, de novembre à janvier`,[`En juillet`,`En avril`],`C'est donc la bonne saison pour en manger.`);
M('proie',4,`Quel ananas sucré est cultivé à La Réunion ?`,`L'ananas Victoria`,[`L'ananas des neiges`,`L'ananas bleu`],`Il est plus petit et plus sucré que les gros ananas ordinaires.`);

// ---------- 8. Volcans et roches (106 à 120) ----------
M('lieu','cilaos',`Comment les cirques se sont-ils formés ?`,`Par l'érosion et des effondrements du Piton des Neiges`,[`Par des météorites`,`Par des glaciers`],`L'eau a creusé la montagne pendant des milliers d'années.`);
M('lieu','neiges',`Le Piton des Neiges est-il un volcan actif ?`,`Non, il est éteint`,[`Oui, il crache de la lave`,`Ce n'est pas un volcan`],`Il a construit l'île avant que le Piton de la Fournaise ne prenne le relais.`);
M('lieu','mafate',`D'où vient la lave d'un volcan ?`,`Du magma, de la roche fondue sous la terre`,[`De la mer`,`Du soleil`],`Quand le magma sort, on l'appelle lave.`);
M('lieu','salazie',`Comment la roche volcanique devient-elle une terre fertile ?`,`Elle s'altère lentement sous la pluie et le soleil`,[`On la fabrique en usine`,`Elle devient du sable de mer`],`Les cendres et les laves anciennes donnent des sols riches.`);
M('lieu','sainte-rose',`Comment s'appelle l'enclos qui entoure le sommet du volcan ?`,`L'enclos Fouqué`,[`L'enclos Maïdo`,`L'enclos Salazie`],`Cet immense enclos est bordé de grandes falaises.`);
M('lieu','fournaise',`Comment appelle-t-on la lave lisse, ridée comme des cordes ?`,`La lave cordée`,[`La lave en dentelle`,`La lave de glace`],`Elle se forme quand la lave coule vite et reste liquide en dessous.`);
M('lieu','saint-philippe',`Comment appelle-t-on la lave aux morceaux coupants ?`,`La lave en gratons`,[`La lave cordée`,`La lave bleue`],`Elle est lourde et difficile à marcher dessus.`);
M('haut',2000,`Quel âge a environ l'île ?`,`Environ 3 millions d'années`,[`Environ 3 000 ans`,`Environ 3 milliards d'années`],`C'est jeune à l'échelle de la Terre. Le Piton de la Fournaise est encore plus récent.`);
M('haut',2600,`Quelle est la roche principale de l'île ?`,`Le basalte`,[`Le calcaire`,`Le granit`],`C'est une roche sombre, venue de la lave refroidie.`);
M('haut',3000,`En quelle année le Dolomieu, cratère du volcan, s'est-il effondré ?`,`En 2007`,[`En 1663`,`En 1946`],`Une éruption l'a vidé et le sol s'est effondré sur plus de 300 m.`);
M('plane',15,`Comment l'île grandit-elle quand la lave arrive à la mer ?`,`La lave refroidie ajoute de nouvelles terres au bord de la côte`,[`La mer baisse`,`Le vent apporte du sable`],`Ces nouvelles terres sont toutes noires au début.`);
M('bas',10,`Que fait-on quand le volcan est en éruption ?`,`On suit les consignes de la préfecture`,[`On s'approche pour regarder`,`On fait un pique-nique`],`Les alertes disent où on peut aller et où il faut rester loin.`);
M('km',40,`Comment appelle-t-on l'endroit chaud sous la terre qui a fait naître l'île ?`,`Un point chaud`,[`Un volcan de glace`,`Un trou noir`],`Le magma monte sous la plaque, et l'île s'est construite par couches.`);
M('pose',0,`Quel pays est le plus proche de La Réunion ?`,`Maurice`,[`L'Inde`,`Le Brésil`],`Maurice est à environ 175 km.`);
M('photo',5,`Dans quel hémisphère se trouve La Réunion ?`,`L'hémisphère sud`,[`L'hémisphère nord`,`Aucun des deux`],`Il y fait chaud en décembre, car c'est l'été austral.`);

// ---------- 9. Histoire et traditions (121 à 135) ----------
M('lieu','saint-joseph',`Quelle musique née de l'île est inscrite à l'UNESCO ?`,`Le maloya`,[`Le jazz`,`L'opéra`],`Le maloya est inscrit au patrimoine culturel immatériel depuis 2009.`);
M('lieu','saint-pierre',`Que devient le petit train de La Réunion ?`,`La ligne a fermé en 1963 ; on retrouve ses gares et son tracé`,[`Il roule toujours`,`Il n'a jamais existé`],`Le train a longtemps relié plusieurs villes de la côte.`);
M('lieu','saint-louis',`Quelle culture a longtemps dominé l'économie de l'île ?`,`La canne à sucre`,[`Le blé`,`Le riz`],`Elle est liée à l'histoire de l'île et à la mémoire de l'esclavage.`);
M('lieu','mafate',`Qui se réfugiait dans les cirques pour échapper à l'esclavage ?`,`Les marrons`,[`Les pirates`,`Les facteurs`],`Les cirques ont longtemps été des refuges difficiles à atteindre.`);
M('lieu','hell-bourg',`Quelles maisons typiques voit-on à Hell-Bourg ?`,`Des cases créoles`,[`Des igloos`,`Des gratte-ciel`],`Ce sont des maisons de bois avec une varangue.`);
M('lieu','saint-andre',`Quelle fête des lumières célèbrent les Tamouls ?`,`Dipavali`,[`Noël`,`Pâques`],`On allume de petites lampes pour célébrer la victoire de la lumière.`);
M('lieu','saint-denis',`Que s'est-il passé le 20 décembre 1848 à La Réunion ?`,`L'abolition de l'esclavage`,[`Le premier vol d'avion`,`L'ouverture du port`],`On célèbre cette date chaque année.`);
M('lieu','le-port',`Comment s'appelle la fête du 20 décembre ?`,`Fèt Kaf`,[`Dipavali`,`Carnaval`],`On y fête la liberté et la mémoire.`);
M('lieu','saint-paul',`En 1663, qui s'installe sur l'île ?`,`Les premiers habitants, venus de France et de Madagascar`,[`Des astronautes`,`Des Vikings`],`L'île était vide d'habitants avant cela.`);
M('km',50,`Quel instrument se secoue dans le maloya ?`,`Le kayamb`,[`Le piano`,`La flûte`],`Le kayamb est un hochet en forme de caisse plate.`);
M('pose',0,`Chez qui pratique-t-on la marche sur le feu ?`,`Chez les Tamouls de l'île`,[`Chez les pêcheurs`,`Chez les skieurs`],`C'est une cérémonie religieuse, vécue avec beaucoup de respect.`);
M('photo',6,`Quelle langue parle-t-on couramment avec le français ?`,`Le créole réunionnais`,[`L'espagnol`,`L'allemand`],`Le créole est né sur l'île, de la rencontre des peuples.`);
M('proie',6,`En quelle année l'île devient-elle un département français ?`,`1946`,[`1663`,`2010`],`La loi est du 19 mars 1946.`);
M('proie',4,`Quels peuples ont construit la société réunionnaise ?`,`Des gens venus d'Afrique, de Madagascar, d'Europe, d'Inde et de Chine`,[`Seulement d'Europe`,`Seulement d'Asie`],`Cette mosaïque donne sa cuisine, sa musique et sa langue.`);
M('km',60,`Que veut dire le mot « Mascareignes » ?`,`C'est le nom de l'archipel, donné d'après un navigateur portugais`,[`Un sommet de l'île`,`Une plante`],`Il vient de Pedro Mascarenhas, navigateur portugais.`);

// ---------- 10. Langue, cuisine et climat (136 à 150) ----------
M('lieu','maido',`Quelle constellation célèbre voit-on dans le ciel de l'hémisphère sud ?`,`La Croix du Sud`,[`La Grande Ourse`,`Cassiopée`],`Du Maïdo, le ciel de nuit est splendide.`);
M('lieu','hell-bourg',`Que veut dire « kaz » en créole réunionnais ?`,`Maison`,[`Voiture`,`Jardin`],`On dit « kaz lontan » pour une maison d'autrefois.`);
M('lieu','salazie',`Quelle plante est appelée chouchou ?`,`Une plante grimpante dont on mange le fruit`,[`Un arbre à fleurs`,`Un champignon`],`Le chouchou se cuisine en gratin ou en cari.`);
M('lieu','saint-andre',`Que veut dire « lontan » ?`,`Autrefois`,[`Demain`,`Maintenant`],`« Lontan » vient de « longtemps ».`);
M('lieu','le-tampon',`Comment dit-on « bonjour » en créole réunionnais ?`,`Bonzour`,[`Salamat`,`Buenos`],`C'est la première chose à dire en entrant quelque part.`);
M('proie',5,`Dans un cari, que fait-on mijoter ?`,`De la viande ou du poisson avec des épices`,[`Des gâteaux`,`Des glaces`],`Le cari se sert avec du riz.`);
M('bas',12,`Quel plat se fait avec de tout petits poissons de rivière ?`,`Le cari bichique`,[`La soupe de neige`,`Le gratin de glace`],`Les bichiques se pêchent à l'embouchure des rivières.`);
M('haut',800,`Quel café rare est cultivé à La Réunion ?`,`Le café Bourbon pointu`,[`Le café des glaces`,`Le café blanc de neige`],`Il contient moins de caféine que les cafés ordinaires.`);
M('lieu','saint-pierre',`Quel plat se fait avec saucisse fumée, tomates et oignons ?`,`Le rougail saucisse`,[`Le cassoulet`,`La paella`],`On le mange avec du riz et des grains.`);
M('plane',20,`En quelle saison risque-t-on le plus de cyclones ?`,`De novembre à avril, pendant l'été austral`,[`De juin à août`,`Seulement la nuit`],`La météo annonce des alertes pour prévenir.`);
M('lieu','saint-joseph',`Que s'est-il passé à Foc-Foc en 1966 ?`,`Un record mondial de pluie en 24 heures`,[`Il a neigé 3 mètres`,`Il a fait 60 °C`],`Plus de 1 800 mm d'eau sont tombés en une journée, avec le cyclone Denise.`);
M('photo',7,`Que fait-on quand l'alerte rouge cyclonique est annoncée ?`,`On reste à l'abri et on suit les consignes`,[`On va à la plage`,`On part en randonnée`],`L'alerte rouge demande de ne pas sortir.`);
M('pose',0,`Pourquoi ne faut-il pas jeter ses déchets dans la nature ?`,`Ils polluent et blessent les animaux`,[`Ils font du compost magique`,`Ils nourrissent les volcans`],`Un sachet peut rester des années dans la forêt ou dans la mer.`);
M('lieu','saint-leu',`Que veut dire « péi » ?`,`Pays`,[`Pluie`,`Poisson`],`« Péi » désigne l'île, notre pays.`);
M('km',100,`Que protège-t-on en respectant la nature de La Réunion ?`,`Des espèces qui n'existent nulle part ailleurs`,[`Rien d'important`,`Seulement des routes`],`Voler au-dessus de l'île, c'est aussi apprendre à la protéger.`);

export const NIVEAUX=L.map((n,i)=>Object.assign({i,ch:Math.floor(i/15)},n));
