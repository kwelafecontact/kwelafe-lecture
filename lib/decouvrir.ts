// « Découvrir La Réunion » : les rubriques autour de la vidéothèque.
// Règle de contenu : uniquement des faits vérifiables (dates, lieux, personnes), écrits par Kwélafé.
// Quand une histoire est discutée par les historiens, on le dit (ex. Juliette Dodu).
// Vérifications du 29/11/2026 : phare de Bel-Air (Mérimée PA97400019, en service 1846),
// lazarets de la Grande Chaloupe (Mérimée PA97400026, entre Saint-Denis et La Possession),
// Célimène Gaudieux (1807-1864), Danyèl Waro (né au Tampon en 1955), Tévelave (Les Avirons).

export type Rubrique = { id: string; nom: string; sous: string; ico: string; couleur: string; libre?: boolean };

export const RUBRIQUES: Rubrique[] = [
  { id: "videos", nom: "Vidéos", sous: "Documentaires choisis", ico: "videos", couleur: "#0f7c99", libre: true },
  { id: "carte", nom: "La carte", sous: "Touche un coin de l'île", ico: "carte", couleur: "#2e9d4f", libre: true },
  { id: "histoire", nom: "L'histoire", sous: "Les grandes dates", ico: "horloge", couleur: "#1b2a4a" },
  { id: "communes", nom: "Les 24 communes", sous: "Le trésor de chacune", ico: "kaz", couleur: "#c8361d" },
  { id: "kone", nom: "Ou té koné ?", sous: "Le saviez-vous", ico: "question", couleur: "#f08a24" },
  { id: "portraits", nom: "Ils ont fait l'île", sous: "Portraits", ico: "etoile", couleur: "#254b3d" },
];

export type DateCle = { annee: string; titre: string; texte: string; theme: "nature" | "peuplement" | "esclavage" | "societe" | "culture" };

export const FRISE: DateCle[] = [
  { annee: "≈ 3 millions d'années", theme: "nature", titre: "Un volcan sort de l'océan", texte: "Un volcan sous-marin, né au-dessus d'un point chaud, perce la surface de l'océan : c'est le début du Piton des Neiges. Bien plus tard, le Piton de la Fournaise naît sur son flanc." },
  { annee: "Début du XVIe siècle", theme: "peuplement", titre: "Des navigateurs portugais passent au large", texte: "L'île apparaît sur les cartes portugaises. Avec Maurice et Rodrigues, elle formera l'archipel des Mascareignes, d'après le navigateur Pedro Mascarenhas. Personne n'y vit encore." },
  { annee: "1642", theme: "peuplement", titre: "La France prend possession de l'île", texte: "Le roi de France fait de l'île une possession. En 1649, Étienne de Flacourt la baptise « île Bourbon »." },
  { annee: "1663", theme: "peuplement", titre: "Les premiers habitants", texte: "Deux Français, dont Louis Payen, et dix Malgaches débarquent pour s'installer. Ce sont les premiers habitants durables de l'île." },
  { annee: "1665", theme: "peuplement", titre: "Le premier commandant", texte: "Étienne Regnault arrive avec une vingtaine de colons pour la Compagnie des Indes orientales. Le peuplement commence vraiment." },
  { annee: "1715", theme: "societe", titre: "Le café arrive", texte: "Des plants de café moka sont introduits. Le café devient la grande culture de l'île au XVIIIe siècle, et avec lui l'esclavage se développe massivement." },
  { annee: "1738", theme: "societe", titre: "Saint-Denis devient chef-lieu", texte: "Le chef-lieu quitte Saint-Paul pour Saint-Denis." },
  { annee: "1793", theme: "societe", titre: "L'île devient « La Réunion »", texte: "Pendant la Révolution, Bourbon prend le nom de La Réunion. Elle s'appellera ensuite île Bonaparte (1806), redeviendra Bourbon, puis La Réunion pour de bon en 1848." },
  { annee: "1810-1815", theme: "societe", titre: "Cinq ans sous drapeau anglais", texte: "Les Britanniques occupent l'île pendant les guerres napoléoniennes, puis la rendent à la France en 1815." },
  { annee: "1811", theme: "esclavage", titre: "La révolte de Saint-Leu", texte: "En novembre, des esclaves se soulèvent dans la région de Saint-Leu pour réclamer leur liberté. La révolte est durement réprimée." },
  { annee: "1841", theme: "culture", titre: "Edmond Albius et la vanille", texte: "Edmond Albius, un garçon esclave de 12 ans, trouve le geste pour féconder la fleur de vanille à la main. Ce geste, encore utilisé aujourd'hui, fera la richesse de la vanille Bourbon." },
  { annee: "20 décembre 1848", theme: "esclavage", titre: "L'abolition de l'esclavage", texte: "Le commissaire Sarda Garriga proclame la liberté des 62 000 esclaves de l'île. Le 20 Désanm est fêté chaque année et férié depuis 1983." },
  { annee: "Après 1848", theme: "peuplement", titre: "Le temps de l'engagisme", texte: "Pour remplacer les esclaves dans les champs de canne, des dizaines de milliers de travailleurs engagés arrivent, surtout d'Inde, mais aussi d'Afrique, de Madagascar et de Chine. Les lazarets de la Grande Chaloupe gardent la mémoire de leur quarantaine." },
  { annee: "1882", theme: "societe", titre: "Le petit train", texte: "Le chemin de fer relie Saint-Benoît à Saint-Pierre en passant par Saint-Denis. Le transport des voyageurs s'arrête en 1963." },
  { annee: "1886", theme: "societe", titre: "Un port creusé dans la terre", texte: "Le port de la Pointe des Galets ouvre. Il a été creusé dans la terre, car l'île n'avait pas de baie abritée." },
  { annee: "1913", theme: "culture", titre: "Roland Garros traverse la Méditerranée", texte: "Le 23 septembre, l'aviateur né à Saint-Denis réussit la première traversée de la Méditerranée en avion, en près de huit heures." },
  { annee: "1946", theme: "societe", titre: "La Réunion devient un département", texte: "La loi du 19 mars 1946 fait de La Réunion un département français." },
  { annee: "1977", theme: "nature", titre: "La lave à la porte de l'église", texte: "À Sainte-Rose, une coulée du Piton de la Fournaise traverse le village et s'arrête devant l'église, qu'on appelle depuis Notre-Dame-des-Laves." },
  { annee: "2007", theme: "nature", titre: "Le Parc national et une éruption record", texte: "Le Parc national de La Réunion est créé. En avril, le Piton de la Fournaise connaît une de ses plus grandes éruptions connues." },
  { annee: "2009", theme: "culture", titre: "Le maloya, patrimoine de l'humanité", texte: "L'UNESCO inscrit le maloya au patrimoine culturel immatériel de l'humanité. Cette musique née au temps de l'esclavage avait longtemps été mal vue." },
  { annee: "2010", theme: "nature", titre: "Les Pitons, cirques et remparts", texte: "Le cœur sauvage de l'île est inscrit au patrimoine mondial de l'UNESCO pour la beauté de ses paysages et sa nature unique." },
];

export const THEMES_FRISE: Record<DateCle["theme"], { nom: string; couleur: string }> = {
  nature: { nom: "Nature", couleur: "#2e9d4f" },
  peuplement: { nom: "Peuplement", couleur: "#1f6fb2" },
  esclavage: { nom: "Esclavage et liberté", couleur: "#c8361d" },
  societe: { nom: "Vie de l'île", couleur: "#8a5a32" },
  culture: { nom: "Culture et talents", couleur: "#f08a24" },
};

export type Commune = { nom: string; zone: "Nord" | "Est" | "Sud" | "Ouest" | "Cirques"; tresors: string[]; mot: string };

export const COMMUNES: Commune[] = [
  { nom: "Saint-Denis", zone: "Nord", tresors: ["Le Barachois", "Le Jardin de l'État", "Les cases créoles de la rue de Paris"], mot: "Chef-lieu de l'île depuis 1738." },
  { nom: "Sainte-Marie", zone: "Nord", tresors: ["L'aéroport Roland-Garros", "La Vierge Noire de la Rivière des Pluies"], mot: "La porte d'entrée des avions sur l'île." },
  { nom: "Sainte-Suzanne", zone: "Nord", tresors: ["Le phare de Bel-Air", "La cascade Niagara"], mot: "Son phare, en service depuis 1846, est le seul de ce type à La Réunion." },
  { nom: "Saint-André", zone: "Est", tresors: ["Le temple du Colosse", "La fête de Dipavali", "Les champs de canne"], mot: "Un haut lieu de la culture tamoule de l'île." },
  { nom: "Bras-Panon", zone: "Est", tresors: ["La vanille", "La rivière des Roches"], mot: "On y prépare la vanille pendant de longs mois avant qu'elle ne parfume." },
  { nom: "Saint-Benoît", zone: "Est", tresors: ["Le Grand Étang", "La rivière des Marsouins"], mot: "La porte de la route des Plaines." },
  { nom: "La Plaine-des-Palmistes", zone: "Est", tresors: ["La cascade Biberon", "La forêt de Bébour"], mot: "Une commune des Hauts, au frais entre deux massifs." },
  { nom: "Sainte-Rose", zone: "Est", tresors: ["Notre-Dame-des-Laves", "L'Anse des Cascades", "Le pont suspendu de la rivière de l'Est"], mot: "En 1977, la lave s'est arrêtée devant son église." },
  { nom: "Saint-Philippe", zone: "Sud", tresors: ["Le Grand Brûlé", "Le Cap Méchant", "La forêt de Mare-Longue"], mot: "Le Sud sauvage, là où le volcan rejoint la mer." },
  { nom: "Saint-Joseph", zone: "Sud", tresors: ["Le curcuma de la Plaine des Grègues", "Manapany", "Grand Galet"], mot: "Le pays du safran péi." },
  { nom: "Petite-Île", zone: "Sud", tresors: ["Grande Anse et son îlot"], mot: "Une des rares plages de sable blanc du Sud." },
  { nom: "Saint-Pierre", zone: "Sud", tresors: ["Le front de mer", "Le marché couvert"], mot: "La capitale du Sud." },
  { nom: "Le Tampon", zone: "Sud", tresors: ["La Plaine des Cafres", "La Cité du Volcan"], mot: "Sur la route du Piton de la Fournaise." },
  { nom: "L'Entre-Deux", zone: "Sud", tresors: ["Les cases créoles", "Le Dimitile"], mot: "Un village perché entre deux rivières." },
  { nom: "Saint-Louis", zone: "Sud", tresors: ["La sucrerie du Gol", "La Rivière Saint-Louis"], mot: "Une terre de canne à sucre." },
  { nom: "Les Avirons", zone: "Ouest", tresors: ["Le village du Tévelave", "La forêt du Tévelave"], mot: "Le Tévelave, un village créole perché vers 900 m d'altitude." },
  { nom: "L'Étang-Salé", zone: "Ouest", tresors: ["La plage de sable noir", "Le Gouffre", "La forêt"], mot: "Ici, le sable est noir : c'est du basalte." },
  { nom: "Saint-Leu", zone: "Ouest", tresors: ["Kélonia, l'observatoire des tortues", "Stella Matutina", "Le parapente"], mot: "Sa révolte de 1811 est une page de l'histoire de l'île." },
  { nom: "Les Trois-Bassins", zone: "Ouest", tresors: ["Le Grand Bénare", "Le souvenir de Célimène"], mot: "Célimène, la « muse des Trois-Bassins », y chantait pour les voyageurs au XIXe siècle." },
  { nom: "Saint-Paul", zone: "Ouest", tresors: ["La Grotte des Premiers Français", "Le cimetière marin", "Le marché forain", "Le Maïdo"], mot: "Le berceau du peuplement de l'île." },
  { nom: "La Possession", zone: "Ouest", tresors: ["Les lazarets de la Grande Chaloupe", "Les îlets de Mafate"], mot: "La plus grande partie du cirque de Mafate est sur son territoire." },
  { nom: "Le Port", zone: "Ouest", tresors: ["Le port de la Pointe des Galets"], mot: "Né autour du port ouvert en 1886." },
  { nom: "Salazie", zone: "Cirques", tresors: ["Hell-Bourg", "Le Voile de la Mariée", "Le chouchou"], mot: "Le cirque le plus vert, celui des cascades." },
  { nom: "Cilaos", zone: "Cirques", tresors: ["Les lentilles", "La broderie de Cilaos", "Les sources thermales"], mot: "Le cirque aux 400 virages pour y monter." },
];

export type Kone = { titre: string; texte: string; ico: string };

export const KONE: Kone[] = [
  { ico: "montagne", titre: "Le toit de l'océan Indien", texte: "Le Piton des Neiges culmine à 3 071 m. C'est le plus haut sommet de l'océan Indien. Il est endormi depuis des milliers d'années." },
  { ico: "volcan", titre: "Un des volcans les plus actifs du monde", texte: "Le Piton de la Fournaise entre en éruption très souvent, parfois plusieurs fois par an. Il est surveillé jour et nuit par l'observatoire volcanologique." },
  { ico: "bulles", titre: "Un record mondial de pluie", texte: "En janvier 1966, pendant le cyclone Denise, il est tombé 1 825 mm de pluie en 24 heures à Foc-Foc, dans les hauts de Cilaos. C'est un record du monde." },
  { ico: "oiseau", titre: "Le tuit-tuit n'existe nulle part ailleurs", texte: "Ce petit oiseau ne vit qu'à La Réunion, dans la forêt de la Roche Écrite. Il est l'un des oiseaux les plus rares du monde." },
  { ico: "oiseau", titre: "Le pétrel de Barau", texte: "Cet oiseau de mer passe sa vie au large et revient nicher uniquement dans les hauts de La Réunion. Nulle part ailleurs au monde." },
  { ico: "gecko", titre: "Le gecko vert de Manapany", texte: "Ce petit gecko vert et bleu ne vit que sur quelques kilomètres de côte, dans le Sud. Il est protégé." },
  { ico: "vanille", titre: "La vanille vient du Mexique", texte: "La vanille n'est pas née à La Réunion. Mais c'est ici qu'Edmond Albius a trouvé, en 1841, le geste pour la féconder à la main." },
  { ico: "carte", titre: "Mafate, sans route", texte: "On ne peut entrer dans le cirque de Mafate qu'à pied ou en hélicoptère. Ses habitants vivent dans des îlets reliés par des sentiers." },
  { ico: "feuille", titre: "Plus de 40 % de l'île protégée", texte: "Le cœur du Parc national couvre plus de 40 % de La Réunion. On y trouve des forêts qui n'existent nulle part ailleurs." },
  { ico: "poisson", titre: "Les baleines viennent en hiver", texte: "Chaque année, de juin à octobre environ, les baleines à bosse viennent près des côtes pour mettre bas et élever leurs petits." },
  { ico: "tambour", titre: "Le maloya, patrimoine de l'humanité", texte: "Depuis 2009, le maloya est inscrit au patrimoine culturel immatériel de l'humanité par l'UNESCO." },
  { ico: "fete", titre: "Noël en plein été", texte: "La Réunion est dans l'hémisphère Sud : décembre, c'est l'été. On fête Noël sous les flamboyants en fleurs, avec des letchis sur la table." },
  { ico: "horloge", titre: "Trois heures d'avance", texte: "La Réunion a 3 heures d'avance sur Paris en hiver, et 2 heures en été. Elle est à environ 9 200 km de la métropole." },
  { ico: "kaz", titre: "Une petite île, beaucoup de monde", texte: "L'île fait 2 512 km², à peu près la taille d'un grand département. Près de 900 000 personnes y vivent." },
  { ico: "tangue", titre: "Le tangue vient de Madagascar", texte: "Le tangue, ce petit hérisson qu'on croise la nuit, a été apporté de Madagascar. Ce n'est pas un animal né sur l'île." },
  { ico: "carte", titre: "Un port creusé dans la terre", texte: "L'île n'avait aucune baie abritée. Pour avoir un vrai port, on l'a creusé dans la terre à la Pointe des Galets. Il a ouvert en 1886." },
];

export type Portrait = { nom: string; dates: string; lieu: string; domaine: string; texte: string; nuance?: string };

export const PORTRAITS: Portrait[] = [
  { nom: "Edmond Albius", dates: "1829-1880", lieu: "Sainte-Suzanne", domaine: "Botanique", texte: "Enfant esclave, il trouve à 12 ans le geste qui permet de féconder la fleur de vanille à la main. Grâce à lui, la vanille devient une richesse pour l'île et pour le monde entier. Il meurt pauvre, sans avoir été reconnu de son vivant." },
  { nom: "Célimène Gaudieux", dates: "1807-1864", lieu: "Saint-Paul", domaine: "Chanson et poésie", texte: "Née esclave, elle devient chanteuse et poétesse. Dans son auberge sur la route des Trois-Bassins, elle improvise des chansons pleines d'esprit pour les voyageurs. On l'appelle « la muse des Trois-Bassins »." },
  { nom: "Sarda Garriga", dates: "1808-1877", lieu: "Né en France", domaine: "Abolition", texte: "Envoyé comme commissaire de la République, il proclame le 20 décembre 1848 l'abolition de l'esclavage à La Réunion. Son nom reste attaché au 20 Désanm." },
  { nom: "Évariste de Parny", dates: "1753-1814", lieu: "Saint-Paul", domaine: "Poésie", texte: "Poète célèbre de son temps pour ses poèmes d'amour, il entre à l'Académie française. On lui doit aussi les « Chansons madécasses »." },
  { nom: "Auguste Lacaussade", dates: "1815-1897", lieu: "Saint-Denis", domaine: "Poésie", texte: "Poète né libre de couleur à Saint-Denis, il chante les paysages de l'île et lutte contre l'esclavage et les préjugés de couleur." },
  { nom: "Leconte de Lisle", dates: "1818-1894", lieu: "Saint-Paul", domaine: "Poésie", texte: "Grand poète du Parnasse, il entre à l'Académie française. Beaucoup de ses poèmes gardent le souvenir de son île natale." },
  { nom: "Ambroise Vollard", dates: "1866-1939", lieu: "Saint-Denis", domaine: "Art", texte: "Marchand d'art à Paris, il fait connaître des peintres alors peu aimés : Cézanne, Gauguin, Picasso. Il a changé l'histoire de la peinture moderne." },
  { nom: "Roland Garros", dates: "1888-1918", lieu: "Saint-Denis", domaine: "Aviation", texte: "Pionnier de l'aviation, il réussit en 1913 la première traversée de la Méditerranée en avion. L'aéroport de l'île et le stade de tennis de Paris portent son nom." },
  { nom: "Juliette Dodu", dates: "1848-1909", lieu: "Saint-Denis", domaine: "Histoire", texte: "Employée du télégraphe en France pendant la guerre de 1870, elle reçoit la Légion d'honneur pour avoir intercepté des messages ennemis.", nuance: "Des historiens doutent aujourd'hui de cet exploit : sa légende reste discutée." },
  { nom: "Raymond Barre", dates: "1924-2007", lieu: "Saint-Denis", domaine: "Politique", texte: "Économiste, il est Premier ministre de la France de 1976 à 1981." },
  { nom: "Alain Peters", dates: "1952-1995", lieu: "Saint-Denis", domaine: "Musique", texte: "Musicien et poète, il mêle maloya, blues et créole. Sa chanson « Rest' la maloya » est devenue un classique de l'île." },
  { nom: "Danyèl Waro", dates: "né en 1955", lieu: "Le Tampon", domaine: "Musique", texte: "Chanteur, poète et fabricant de ses propres instruments, il a fait renaître le maloya et l'a fait connaître dans le monde entier." },
  { nom: "Jackson Richardson", dates: "né en 1969", lieu: "Saint-Pierre", domaine: "Sport", texte: "Champion du monde de handball avec l'équipe de France en 1995 et 2001, il est élu meilleur joueur du monde en 1995." },
  { nom: "Dimitri Payet", dates: "né en 1987", lieu: "Saint-Pierre", domaine: "Sport", texte: "Footballeur international, célèbre pour ses coups francs, il a joué notamment à l'Olympique de Marseille et en équipe de France." },
];
