// Carte de La Réunion peinte pour Kwélafé (relief coloré, fond transparent).
// Les huit points sont posés dessus en coordonnées de l'image d'origine (1351 x 1164).
// Les photos viennent de Wikimedia Commons, en licence Creative Commons : auteur et licence
// sont affichés sous chaque photo, c'est la condition de ces licences.
export const ILE = { largeur: 1351, hauteur: 1164, image: "/kwelafe/carte-reunion.webp" };

export type Region = {
  id: string; nom: string; sous: string; x: number; y: number;
  intro: string; paras: string[]; voir: string[]; saviez: string;
  photo: { src: string; auteur: string; licence: string; page: string };
};

export const REGIONS: Region[] = [
  {
    id: "nord", nom: "Le Nord", sous: "Saint-Denis, Sainte-Marie, Sainte-Suzanne", x: 554, y: 140,
    intro: "Le chef-lieu de l'île et ses voisines, entre la mer et les premières pentes. C'est par ici que tout est arrivé : les navires, les langues, les religions, les saveurs.",
    paras: [
      "Saint-Denis garde ses belles villas créoles le long de la rue de Paris, le Jardin de l'État et son muséum, et le Barachois, cette promenade au bord de l'eau où les vieux canons regardent encore l'océan.",
      "Plus loin sur la côte, les lazarets de la Grande Chaloupe rappellent la quarantaine imposée aux engagés venus d'Inde, de Chine ou d'Afrique après l'abolition. À Sainte-Suzanne, la cascade Niagara tombe d'un coup dans son bassin, et le phare de Bel-Air est le seul phare de toute l'île.",
    ],
    voir: ["Le Barachois", "La rue de Paris", "Le Jardin de l'État", "Les lazarets de la Grande Chaloupe", "La cascade Niagara", "Le phare de Bel-Air"],
    saviez: "Saint-Denis est le chef-lieu depuis 1738. Avant, c'était Saint-Paul, de l'autre côté de l'île.",
    photo: { src: "/kwelafe/lieux-photos/nord.webp", auteur: "Clémenceau Lauret", licence: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:Alignement_des_canons_du_Barachois_et_cap_Bernard_-_Saint-Denis_La_R%C3%A9union.jpg" },
  },
  {
    id: "est", nom: "L'Est", sous: "Saint-André, Bras-Panon, Saint-Benoît, Sainte-Rose", x: 1081, y: 466,
    intro: "La côte au vent. C'est le côté de l'île qui reçoit la pluie, donc le plus vert, celui de la canne, de la vanille et des grands temples tamouls.",
    paras: [
      "À Saint-André, le temple du Colosse et la fête de Dipavali font vivre l'héritage indien. Bras-Panon est la capitale de la vanille, celle qu'on fait sécher et masser pendant des mois avant qu'elle ne sente aussi bon.",
      "À Sainte-Rose, l'église Notre-Dame-des-Laves est devenue célèbre en 1977 : la coulée est entrée dans le village, a contourné l'église et s'est arrêtée à sa porte. Juste à côté, le pont suspendu de la rivière de l'Est, achevé en 1894, était à l'époque l'un des plus longs du monde.",
    ],
    voir: ["Notre-Dame-des-Laves", "Le pont suspendu de la rivière de l'Est", "L'Anse des Cascades", "Le temple du Colosse", "La vanille de Bras-Panon"],
    saviez: "C'est la côte au vent parce que les alizés arrivent de l'est : les nuages butent sur les montagnes et lâchent leur pluie ici, pas de l'autre côté.",
    photo: { src: "/kwelafe/lieux-photos/est.webp", auteur: "Clémenceau Lauret", licence: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:%C3%89glise_Notre-Dame-des-Laves_-_Fa%C3%A7ade_principale_-_Piton_Sainte-Rose_Sainte-Rose_La_R%C3%A9union.jpg" },
  },
  {
    id: "volcan", nom: "Le volcan", sous: "Le Piton de la Fournaise", x: 1067, y: 757,
    intro: "L'un des volcans les plus actifs du monde, et pourtant l'un des plus paisibles : ses laves coulent, elles n'explosent pas. Il entre en éruption presque chaque année.",
    paras: [
      "On y monte par la Plaine des Cafres et la Plaine des Sables, un désert rouge et noir qu'on dirait posé sur une autre planète. Du Pas de Bellecombe, on découvre l'Enclos Fouqué et le cône du Dolomieu, qui culmine à plus de 2 600 mètres.",
      "Côté mer, le Grand Brûlé montre les coulées des dernières décennies, chacune datée au bord de la route. En avril 2007, le fond du cratère Dolomieu s'est effondré d'environ 300 mètres pendant la plus grosse éruption du siècle.",
    ],
    voir: ["La Plaine des Sables", "Le Pas de Bellecombe", "Le Grand Brûlé et la route des laves", "La Cité du Volcan à Bourg-Murat"],
    saviez: "Les pitons, cirques et remparts de La Réunion sont inscrits au patrimoine mondial de l'UNESCO depuis 2010.",
    photo: { src: "/kwelafe/lieux-photos/volcan.webp", auteur: "VillageHero from Ulm, Germany", licence: "CC BY-SA 2.0", page: "https://commons.wikimedia.org/wiki/File:Piton_de_la_Fournaise_(Crat%C3%A8re_Dolomieu)_(30713996514).jpg" },
  },
  {
    id: "sud", nom: "Le Sud sauvage", sous: "Saint-Pierre, Saint-Joseph, Petite-Île, Saint-Philippe", x: 703, y: 978,
    intro: "Après Saint-Pierre, la route se faufile entre les coulées de lave et les champs de vacoa. C'est le Sud sauvage, là où l'île garde ses gestes lontan le plus longtemps.",
    paras: [
      "Saint-Pierre est la capitale du Sud : son port, son marché, son front de mer, et le Sakifo chaque année en juin. Saint-Joseph cache le bassin de Langevin et la cascade Grand Galet. À Petite-Île, la plage de Grande Anse s'ouvre entre les filaos.",
      "Saint-Philippe, c'est le vacoa, cette plante qu'on tresse pour faire paniers et chapeaux, le Cap Méchant battu par les vagues, le Puits des Anglais et les laves récentes qui descendent jusqu'à la mer au Tremblet.",
    ],
    voir: ["Grande Anse", "Le bassin de Langevin", "Le Cap Méchant", "Le Puits des Anglais", "Le jardin des parfums et des épices"],
    saviez: "La fête du vacoa de Saint-Philippe, chaque mois d'août, existe depuis plus de trente ans.",
    photo: { src: "/kwelafe/lieux-photos/sud.webp", auteur: "Clémenceau Lauret", licence: "CC BY 4.0", page: "https://commons.wikimedia.org/wiki/File:Bassin_de_Grand-Anse_-_Vue_panoramique_avec_sous-bois_-_Petite-%C3%8Ele.jpg" },
  },
  {
    id: "ouest", nom: "L'Ouest et le lagon", sous: "Saint-Paul, Saint-Gilles, Saint-Leu", x: 176, y: 582,
    intro: "La côte sous le vent, la plus sèche et la plus ensoleillée. C'est là que se trouve le lagon, protégé par sa barrière de corail, et les plages de sable blanc.",
    paras: [
      "Saint-Paul fut la première capitale de l'île. Son grand marché du bord de mer est un rendez-vous du vendredi et du samedi, et dans son cimetière marin repose, dit-on, le pirate La Buse, pendu en 1730.",
      "Le lagon de l'Ermitage et de la Saline est une réserve naturelle marine depuis 2007. À Saint-Leu, Kélonia soigne les tortues marines, le Souffleur crache son jet d'écume, et le musée Stella Matutina raconte l'histoire du sucre. Au-dessus, le belvédère du Maïdo ouvre sur Mafate.",
    ],
    voir: ["Le lagon de l'Ermitage", "Le marché de Saint-Paul", "Kélonia", "Le Souffleur", "Le Maïdo"],
    saviez: "Le corail du lagon est vivant : c'est un animal, pas une pierre. On ne marche pas dessus et on ne le touche pas.",
    photo: { src: "/kwelafe/lieux-photos/ouest.webp", auteur: "Pierre André", licence: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:La_R%C3%A9union,_plage_de_l%27_Ermitage_(2000).jpg" },
  },
  {
    id: "mafate", nom: "Mafate", sous: "Le cirque sans route", x: 405, y: 326,
    intro: "Aucune route n'y mène. On entre dans Mafate à pied, par les sentiers, ou en hélicoptère. Près de huit cents personnes y vivent dans des îlets accrochés aux pentes.",
    paras: [
      "La Nouvelle, Marla, Roche-Plate, Grand Place, Aurère, Îlet à Malheur : chaque îlet a son école, sa petite chapelle, ses gîtes. Le courrier arrive à pied avec le facteur, et le ravitaillement par hélicoptère.",
      "Le cirque porte le nom d'un chef marron, un esclave évadé qui s'y était réfugié au XVIIIe siècle. Mafate vient du malgache et veut dire « celui qui tue », tant l'endroit était inaccessible. On y entre par le col des Bœufs, le Maïdo ou la rivière des Galets.",
    ],
    voir: ["La Nouvelle", "Marla", "Le col des Bœufs", "Le belvédère du Maïdo", "Les Trois Roches"],
    saviez: "Les marrons étaient les esclaves qui fuyaient les plantations pour vivre libres dans les Hauts. Beaucoup de sommets portent leur nom : Anchaing, Cimendef, Dimitile.",
    photo: { src: "/kwelafe/lieux-photos/mafate.webp", auteur: "User:Mamphi", licence: "CC BY-SA 3.0", page: "https://commons.wikimedia.org/wiki/File:14-07-2011_Grand_B%C3%A9nare_(26)_Mafate_(version_am%C3%A9lior%C3%A9e).jpg" },
  },
  {
    id: "salazie", nom: "Salazie", sous: "Le cirque vert", x: 757, y: 361,
    intro: "Le plus vert et le plus arrosé des trois cirques. L'eau tombe de partout : cascades, sources, et le chouchou qui grimpe sur toutes les treilles.",
    paras: [
      "Hell-Bourg, classé parmi les plus beaux villages de France, aligne ses cases créoles à lambrequins et ses jardins. Au XIXe siècle, c'était une station thermale à la mode ; le cyclone de 1948 a emporté les thermes.",
      "En montant, on passe devant le Voile de la Mariée, une cascade qui tombe en plusieurs rubans. Au-dessus veille le Piton d'Anchaing, où la légende dit que le marron Anchaing et sa femme Héva ont vécu cachés. Tout au fond, le Trou de Fer est l'un des gouffres les plus profonds de l'île.",
    ],
    voir: ["Hell-Bourg", "Le Voile de la Mariée", "La Maison Folio", "Le Piton d'Anchaing", "Grand Îlet"],
    saviez: "Le chouchou, qu'on appelle christophine ailleurs, se mange en gratin, en salade, en gâteau, et même ses feuilles en brèdes.",
    photo: { src: "/kwelafe/lieux-photos/salazie.webp", auteur: "VillageHero from Ulm, Germany", licence: "CC BY-SA 2.0", page: "https://commons.wikimedia.org/wiki/File:Creole_Villa_at_Hell_Bourg_2_(31440618191).jpg" },
  },
  {
    id: "cilaos", nom: "Cilaos", sous: "Le cirque sec", x: 527, y: 617,
    intro: "On y monte par la route aux quatre cents virages, ouverte en 1932. Au bout, un village posé dans un cirque de remparts, au pied du Piton des Neiges.",
    paras: [
      "Cilaos a trois trésors : ses lentilles, cultivées sur les pentes et fêtées chaque octobre ; son vin, le seul de l'île ; et sa broderie, les « jours de Cilaos », inventée à la fin du XIXe siècle. Ses eaux thermales, découvertes en 1819, ont fait sa réputation.",
      "C'est d'ici qu'on part pour le Piton des Neiges, le toit de l'océan Indien à 3 070 mètres, avec une nuit au gîte de la Caverne Dufour pour voir le lever du soleil au sommet. La Roche Merveilleuse et la Mare à Joncs sont des balades plus douces.",
    ],
    voir: ["Le Piton des Neiges", "La Roche Merveilleuse", "La Mare à Joncs", "Les thermes", "Îlet à Cordes"],
    saviez: "Cilaos viendrait du malgache « tsilaosa », l'endroit qu'on ne quitte pas.",
    photo: { src: "/kwelafe/lieux-photos/cilaos.webp", auteur: "Patrick Portes", licence: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:Cilaos_Circus.jpg" },
  },
];
