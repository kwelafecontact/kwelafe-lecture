/* Les vingt pages du cahier : un fait par voyage, sa question, sa source. Rien n'est inventé ; ce qui est supposé est dit dans l'aide du jeu.
   Sources : S1 L. Maillard, Notes sur l'île de la Réunion, 1862. S2 Les colonies françaises, 1889. S3 Sudel Fuma, La construction du port de la Pointe des Galets et la suppression des marines, Revue historique des Mascareignes, 2004.
   S4 Musée Stella Matutina, livret « Les engagés du sucre ». S5 Ministère de la Culture et Inrap, fouille de la place du Général de Gaulle, 2019. S6 Ministère de la Culture, archéologie dans l'océan Indien, ports et marines. S7 Archives départementales de La Réunion, Titrain lontan. S8 CIRAD et BnF, photographie de charrettes à bœufs de sucreries.
   S9 Ouvriers des deux mondes, monographie 31, vers 1860. S10 Musée historique de Villèle, dossier Edmond Albius et la vanille. S11 Histoire de la sucrerie de La Mare : exposition de la ville de Sainte-Marie, zinfos974, dcrp. S12 Randopitons, fiche de La Mare. */
export const SOURCES = { S1: 'Maillard, 1862', S2: 'Les colonies françaises, 1889', S3: 'Sudel Fuma, 2004', S4: 'Musée Stella Matutina', S5: 'Fouille Inrap, 2019', S6: 'Ministère de la Culture', S7: 'Archives départementales', S8: 'Cirad et BnF', S9: 'Ouvriers des deux mondes, vers 1860', S10: 'Musée de Villèle', S11: 'Histoire locale de Sainte-Marie', S12: 'Randopitons' };
export const CAHIER = [
  ['Le sac de vacoa', 'Le sucre voyageait dans des sacs tressés en vacoa, doublés. Un sac pesait 75 kg.', 'S1', 'Dans quoi mettait-on le sucre ?', 'Des sacs de vacoa tressé', ['Des caisses de fer', 'Des paniers de bambou']],
  ['Le petit train', 'La ligne ouvre en 1882. Elle longe la côte de Saint-Benoît à Saint-Pierre, sur environ 126 km.', 'S7', 'En quelle année la ligne ouvre-t-elle ?', '1882', ['1802', '1946']],
  ['Des chaloupes, faute de fond', 'Les navires ne pouvaient pas toucher terre. Le sucre allait à bord en chaloupe.', 'S1', 'Comment le sucre allait-il jusqu\'au navire ?', 'En chaloupe', ['Par un pont', 'Par un câble']],
  ['La marine', 'Une « marine » était un lieu de débarquement, avec ses entrepôts, ses barques et ses équipes. Il y en avait tout autour de l\'île.', 'S6', 'Ici, qu\'appelait-on une « marine » ?', 'Un lieu pour embarquer les marchandises', ['Un tableau de la mer', 'Un bateau de guerre']],
  ['Un train pas bien pressé', 'En 1889, un train de marchandises roule à 25 km/h et tire 50 tonnes.', 'S2', 'À quelle vitesse roulait un train de marchandises ?', '25 km/h', ['90 km/h', '5 km/h']],
  ['Les engagés', 'Entre 1828 et 1938, environ 164 000 personnes viennent travailler dans l\'île sous contrat. Beaucoup arrivent d\'Inde.', 'S4', 'Qui étaient les engagés ?', 'Des travailleurs venus sous contrat', ['Des soldats du roi', 'Des marins en vacances']],
  ['Des journées très longues', 'Sur les plantations, la cloche sonnait vers 4 heures du matin. On travaillait de 12 à 14 heures par jour.', 'S4', 'Combien d\'heures durait la journée des engagés ?', 'De 12 à 14 heures', ['6 heures', '3 heures']],
  ['L\'entrepôt retrouvé', 'En 2019, des archéologues retrouvent l\'entrepôt de la marine sous une place de Saint-Denis. Il mesurait environ 26 m sur 10.', 'S5', 'Qui a retrouvé l\'entrepôt de la marine ?', 'Des archéologues', ['Des plongeurs', 'Des astronomes']],
  ['L\'année 1883', 'En 1883, le chemin de fer transporte 16 378 tonnes de marchandises.', 'S2', 'Que comptait-on en 1883 : 16 378...', 'Tonnes de marchandises', ['Locomotives', 'Gares']],
  ['La charrette à bœufs', 'Les sucreries avaient de hautes charrettes de bois : deux grandes roues cerclées de fer, tirées par des bœufs.', 'S8', 'De quoi était cerclée la roue de la charrette ?', 'De fer', ['De caoutchouc', 'De corde']],
  ['Le Barachois', 'On commence le port de Saint-Denis dans les années 1820. Le cyclone de février 1829 arrête les travaux.', 'S6', 'Qu\'est-ce qui arrête les travaux du port en 1829 ?', 'Un cyclone', ['Une éruption', 'Une fête']],
  ['La fin d\'un long voyage', 'L\'immigration des engagés indiens est suspendue en 1882. Le dernier convoi arrive en 1885.', 'S4', 'Quand arrive le dernier convoi d\'engagés indiens ?', 'En 1885', ['En 1985', 'En 1715']],
  ['La quarantaine', 'Avant d\'entrer dans l\'île, les engagés restaient au lazaret de la Grande Chaloupe, construit en 1860.', 'S4', 'À quoi servait le lazaret ?', 'À la quarantaine', ['À fabriquer le sucre', 'À réparer les trains']],
  ['Un entrepôt qui a duré', 'L\'entrepôt de la marine est bâti entre 1808 et 1818, puis rallongé vers 1859. Il est rasé au début du XXe siècle.', 'S5', 'Quand l\'entrepôt a-t-il été rallongé ?', 'Vers 1859', ['Vers 1659', 'Vers 1959']],
  ['Voile ou vapeur', 'Vers 1886, envoyer une tonne de sucre à Marseille coûte 69,33 francs par voilier et 65,95 francs par vapeur.', 'S3', 'Quel navire coûtait un peu moins cher ?', 'Le vapeur', ['Le voilier', 'La pirogue']],
  ['Quatre fois plus vite', 'Jusqu\'en 1850, aller en France prend de 90 à 100 jours. En 1886, un vapeur met 28 jours jusqu\'à Marseille.', 'S3', 'En 1886, combien de jours met le vapeur jusqu\'à Marseille ?', '28 jours', ['100 jours', '2 jours']],
  ['Un vrai port', 'Le port de la Pointe des Galets est terminé le 1er septembre 1886. Les navires peuvent enfin se mettre à quai.', 'S3', 'Quel port ouvre en 1886 ?', 'La Pointe des Galets', ['Saint-Gilles', 'Sainte-Rose']],
  ['Le train rapporte', 'En 1887, le chemin de fer transporte 37 581 tonnes, plus du double de 1883.', 'S2', 'Entre 1883 et 1887, les marchandises du train...', 'Ont plus que doublé', ['Ont disparu', 'N\'ont pas bougé']],
  ['La marine ferme', 'Le 20 mai 1889, la Société de marine de Saint-Denis dépose son bilan. Ses barques, ses entrepôts et ses outils sont vendus.', 'S3', 'Que deviennent les barques de la marine en 1889 ?', 'Elles sont vendues', ['Elles partent en France', 'Elles coulent']],
  ['Ce qu\'il en reste', 'Les marines disparaissent une à une au début du XXe siècle. Leurs vieux murs se voient encore au bord de la mer : regarde-les sans les abîmer.', 'S3', 'Que faire devant un vieux mur de marine ?', 'Le regarder sans l\'abîmer', ['Prendre une pierre', 'Écrire son nom']]
];
/* Les huit pages de la ligne : une par tournée à La Mare. Que le train ait porté du riz jusqu'à l'usine est supposé, l'aide le dit. */
export const LIGNE = [
  ['Le sucre prend le train', 'Quand le chemin de fer arrive, en 1882, le sucre de La Mare part en wagon. Avant, des hommes et des charrettes le portaient à la marine voisine.', 'S11'],
  ['Le riz venu d\'Inde', 'Vers 1860, l\'île fait venir d\'Inde de 20 000 à 25 000 balles de riz par mois, surtout pour nourrir les engagés.', 'S9'],
  ['La vanille s\'envole', 'L\'île vend 18 tonnes de vanille en 1881, puis 50 tonnes en 1885.', 'S10'],
  ['Le geste d\'Edmond', 'En 1841, Edmond Albius a douze ans et il est esclave. Il trouve le geste qui marie la fleur de vanille à la main. L\'île lui doit sa vanille.', 'S10'],
  ['Une usine, deux dates', 'La sucrerie de La Mare naît dans les années 1830 selon les uns, en 1854 selon les autres. Les sources ne sont pas d\'accord.', 'S11'],
  ['Ceux qui faisaient le sucre', 'À La Mare, la plupart des ouvriers étaient des engagés, venus surtout d\'Inde.', 'S11'],
  ['Cent ans de sucre et de trains', 'L\'usine ferme en 1982, cent ans après l\'arrivée du chemin de fer.', 'S11'],
  ['La cheminée', 'La vieille cheminée de pierre tombe en 1960. Celle qu\'on voit aujourd\'hui à Sainte-Marie l\'a remplacée : regarde-la sans l\'abîmer.', 'S12']
];
