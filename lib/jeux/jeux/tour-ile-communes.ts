// Tour de l'île : les communes dans l'ordre du tour de l'île (sens des aiguilles d'une montre, du Barachois au Barachois).
// Chaque étape a son décor, ses couleurs, son climat, sa faune et un monument. Les faits viennent de sources officielles
// (Mérimée / base Monuments historiques, Inrap, Département, offices de tourisme, USGS), recoupés avant d'être écrits ici.
export type Mon = "canons" | "tour" | "phare" | "temple" | "vanille" | "cascade" | "eglise" | "falaise" | "bassin" | "palmes" | "marche" | "dune" | "salines" | "usine" | "foret" | "surf" | "cimetiere" | "grue" | "lazaret" | "arche";
export type TempsE = "soleil" | "vent" | "brume" | "pluie" | "orage";
export type Etape = {
  id: string; nom: string; lieu: string; mon: Mon; photo: string; fait: string;
  ciel: [string, string, string]; herbe: [string, string]; sentier: [string, string]; relief: [string, string];
  mer: number; volcan: number; soir: number;
  /** poids des 10 sortes de décor : tamarin, branle, fougère, fleurs jaunes, flamboyant, vacoa, cocotier, canne, filao, basalte */
  deco: number[];
  faune: string[]; temps: TempsE; ptemps: number;
};

const CIEL_CLAIR: [string, string, string] = ["#4fb3e8", "#a7dcf0", "#f6f3dc"];
const CIEL_HUMIDE: [string, string, string] = ["#7fa6bd", "#b9d3dc", "#e8efe8"];
const CIEL_FUMEE: [string, string, string] = ["#6aa3c9", "#d6b79b", "#f1d4a8"];

export const LONG = 90;           // mètres par commune
export const FIN_M = 19 * LONG + 70;

export const ETAPES: Etape[] = [
  { id: "saint-denis", nom: "Saint-Denis", lieu: "le Barachois", mon: "canons", photo: "ph-nord", fait: "Au Barachois, les canons pointent vers la mer : ils gardaient la ville des attaques venues de l'océan.",
    ciel: CIEL_CLAIR, herbe: ["#58a844", "#4d9a3c"], sentier: ["#8a6a55", "#957560"], relief: ["#7c93c9", "#4a7f62"], mer: 0.9, volcan: 0, soir: 0, deco: [0, 0, 0, 1, 3, 0, 3, 0, 1, 0], faune: ["martin", "papiyon"], temps: "soleil", ptemps: 0.4 },
  { id: "sainte-marie", nom: "Sainte-Marie", lieu: "l'aéroport", mon: "tour", photo: "", fait: "L'aéroport Roland-Garros est à Sainte-Marie, à environ 7 km de Saint-Denis : c'est la porte d'entrée de l'île.",
    ciel: CIEL_CLAIR, herbe: ["#5aa845", "#4f9b3e"], sentier: ["#6a5242", "#745a49"], relief: ["#7c93c9", "#45805f"], mer: 0.6, volcan: 0, soir: 0, deco: [0, 0, 0, 2, 2, 0, 2, 3, 1, 0], faune: ["papiyon", "martin"], temps: "vent", ptemps: 0.3 },
  { id: "sainte-suzanne", nom: "Sainte-Suzanne", lieu: "le phare de Bel-Air", mon: "phare", photo: "ph-niagara", fait: "Le phare de Bel-Air date de 1845 : c'est le dernier de ce type sur l'île, classé Monument Historique, et il fonctionne toujours.",
    ciel: CIEL_HUMIDE, herbe: ["#4c9a40", "#439038"], sentier: ["#5b4034", "#664638"], relief: ["#7e97b5", "#3f7d5a"], mer: 0.7, volcan: 0, soir: 0, deco: [0, 2, 2, 1, 1, 0, 3, 3, 0, 0], faune: ["cardinal", "papiyon"], temps: "brume", ptemps: 0.35 },
  { id: "saint-andre", nom: "Saint-André", lieu: "les temples tamouls", mon: "temple", photo: "ph-colosse", fait: "À Saint-André, les temples tamouls colorés et les champs de canne racontent l'histoire des Indiens venus travailler sur l'île.",
    ciel: CIEL_CLAIR, herbe: ["#6aa83c", "#5f9c36"], sentier: ["#6a4a38", "#755240"], relief: ["#7c93c9", "#4a8a52"], mer: 0.2, volcan: 0, soir: 0, deco: [0, 0, 0, 2, 3, 0, 2, 7, 0, 0], faune: ["papiyon", "cardinal"], temps: "pluie", ptemps: 0.3 },
  { id: "bras-panon", nom: "Bras-Panon", lieu: "la vanille", mon: "vanille", photo: "", fait: "Bras-Panon est la capitale de la vanille : la coopérative Provanille, créée en 1968, regroupe des planteurs de l'île.",
    ciel: CIEL_HUMIDE, herbe: ["#4a9a42", "#418f3a"], sentier: ["#5d4136", "#684a3d"], relief: ["#7e97b5", "#3b7a56"], mer: 0.3, volcan: 0, soir: 0, deco: [0, 3, 3, 1, 0, 0, 1, 2, 0, 0], faune: ["papiyon", "gecko"], temps: "brume", ptemps: 0.4 },
  { id: "saint-benoit", nom: "Saint-Benoît", lieu: "la côte au vent", mon: "cascade", photo: "ph-etang", fait: "Saint-Benoît est sur la côte au vent : la pluie y est abondante, et rivières et cascades sont nombreuses.",
    ciel: ["#6f93a8", "#a9c4cf", "#dfe9e6"], herbe: ["#3e8a3c", "#368034"], sentier: ["#54392f", "#5f4034"], relief: ["#6f88a6", "#2f6c4c"], mer: 0.1, volcan: 0, soir: 0, deco: [0, 2, 5, 0, 1, 0, 1, 0, 0, 0], faune: ["tuittuit", "cardinal"], temps: "pluie", ptemps: 0.55 },
  { id: "sainte-rose", nom: "Sainte-Rose", lieu: "Notre-Dame-des-Laves", mon: "eglise", photo: "ph-laves", fait: "À Piton Sainte-Rose, la lave du 8 avril 1977 a brûlé le portail de l'église Notre-Dame-des-Laves, mais l'église est restée debout.",
    ciel: CIEL_FUMEE, herbe: ["#3f6a3a", "#385f35"], sentier: ["#3a3230", "#453b38"], relief: ["#6d5a6e", "#3b3638"], mer: 0.5, volcan: 0.8, soir: 0, deco: [0, 0, 1, 0, 0, 1, 0, 0, 0, 6], faune: ["cardinal", "gecko"], temps: "vent", ptemps: 0.3 },
  { id: "saint-philippe", nom: "Saint-Philippe", lieu: "le Cap Méchant", mon: "falaise", photo: "ph-cap", fait: "Au Cap Méchant, des falaises de basalte tombent dans l'océan ; la forêt de Mare Longue pousse tout près, sur une ancienne coulée.",
    ciel: CIEL_FUMEE, herbe: ["#4a5b36", "#3f5030"], sentier: ["#30292a", "#3a3233"], relief: ["#68566a", "#35302f"], mer: 0.8, volcan: 1, soir: 0, deco: [0, 0, 1, 0, 0, 6, 0, 0, 0, 6], faune: ["tuittuit", "gecko"], temps: "brume", ptemps: 0.4 },
  { id: "saint-joseph", nom: "Saint-Joseph", lieu: "Manapany", mon: "bassin", photo: "ph-sud", fait: "À Manapany, un bassin de basalte protège les baigneurs ; le gecko vert de Manapany, menacé, vit dans les vacoas.",
    ciel: CIEL_CLAIR, herbe: ["#4f9a40", "#478f39"], sentier: ["#4a3a34", "#55433b"], relief: ["#7c93c9", "#3f7a58"], mer: 0.85, volcan: 0, soir: 0, deco: [0, 0, 0, 1, 1, 6, 0, 0, 0, 3], faune: ["gecko", "martin"], temps: "vent", ptemps: 0.4 },
  { id: "petite-ile", nom: "Petite-Île", lieu: "Grande Anse", mon: "palmes", photo: "ph-ouest", fait: "À Petite-Île, la plage de Grande Anse, au sable blanc, est bordée de cocotiers.",
    ciel: ["#3fb4ea", "#9fe0f0", "#f8f5e2"], herbe: ["#e6dcb4", "#dccfa4"], sentier: ["#b89a78", "#c4a684"], relief: ["#7c93c9", "#4a8a62"], mer: 1, volcan: 0, soir: 0, deco: [0, 0, 0, 0, 1, 0, 8, 0, 2, 0], faune: ["martin", "papiyon"], temps: "soleil", ptemps: 0.5 },
  { id: "saint-pierre", nom: "Saint-Pierre", lieu: "le marché du front de mer", mon: "marche", photo: "", fait: "Saint-Pierre est la capitale du Sud : le samedi matin, le marché forain anime le front de mer.",
    ciel: ["#4db8ea", "#a9e0ef", "#f8f1d8"], herbe: ["#6aa845", "#5f9a3d"], sentier: ["#7a5c48", "#856652"], relief: ["#7c93c9", "#4a8a60"], mer: 0.6, volcan: 0, soir: 0, deco: [0, 0, 0, 2, 4, 0, 3, 0, 1, 0], faune: ["martin", "cardinal"], temps: "soleil", ptemps: 0.6 },
  { id: "saint-louis", nom: "Saint-Louis", lieu: "la sucrerie du Gol", mon: "usine", photo: "", fait: "À Saint-Louis, la sucrerie du Gol est l'une des deux dernières usines à sucre encore en activité sur l'île, avec celle de Bois-Rouge.",
    ciel: ["#4db4e8", "#acdcec", "#f8f0d6"], herbe: ["#74a845", "#689b3c"], sentier: ["#7a5c48", "#856652"], relief: ["#8296c8", "#4a8a60"], mer: 0.5, volcan: 0, soir: 0.05, deco: [0, 0, 0, 1, 2, 0, 1, 5, 0, 0], faune: ["martin", "cardinal"], temps: "soleil", ptemps: 0.6 },
  { id: "etang-sale", nom: "L'Étang-Salé", lieu: "la plage de sable noir", mon: "dune", photo: "ph-sud", fait: "À l'Étang-Salé, le sable noir vient du basalte ; la forêt de filaos a été plantée pour fixer les dunes.",
    ciel: ["#4fb6e6", "#b4e0ee", "#f8efd8"], herbe: ["#3d3a38", "#34312f"], sentier: ["#2e2a28", "#383331"], relief: ["#84949f", "#4a6a55"], mer: 1, volcan: 0, soir: 0.1, deco: [0, 0, 0, 0, 0, 0, 1, 0, 9, 1], faune: ["martin", "tuittuit"], temps: "soleil", ptemps: 0.7 },
  { id: "les-avirons", nom: "Les Avirons", lieu: "le Tévelave", mon: "foret", photo: "", fait: "Aux Avirons, le village du Tévelave, à 950 mètres d'altitude, ouvre sur la grande forêt des Hauts. Son nom viendrait du malgache et voudrait dire « la grande forêt ».",
    ciel: ["#5aa6d6", "#b8d8e2", "#eef0dc"], herbe: ["#4f9a48", "#468d40"], sentier: ["#6e5646", "#7a6150"], relief: ["#7c8fb8", "#3f7a58"], mer: 0.4, volcan: 0, soir: 0.3, deco: [3, 2, 3, 1, 0, 0, 0, 1, 0, 0], faune: ["tuittuit", "papiyon"], temps: "brume", ptemps: 0.4 },
  { id: "saint-leu", nom: "Saint-Leu", lieu: "la Pointe au Sel", mon: "salines", photo: "ph-souffleur", fait: "À la Pointe au Sel, on produit du sel dans des bassins, entre basalte noir et sel blanc. Saint-Leu est aussi la capitale du parapente.",
    ciel: ["#4a9fdc", "#e8c9a0", "#ffe3b0"], herbe: ["#9a9560", "#8d8856"], sentier: ["#6e5a4a", "#7a6454"], relief: ["#9488b0", "#5d6a55"], mer: 1, volcan: 0, soir: 0.55, deco: [0, 0, 0, 2, 1, 3, 0, 0, 2, 3], faune: ["martin", "papiyon"], temps: "soleil", ptemps: 0.8 },
  { id: "trois-bassins", nom: "Les Trois-Bassins", lieu: "la Pointe des Trois-Bassins", mon: "surf", photo: "", fait: "À la Pointe des Trois-Bassins, les vagues attirent les surfeurs : c'est l'un des spots de surf de la côte ouest.",
    ciel: ["#4a98d8", "#e6c9a4", "#ffe2b2"], herbe: ["#8a9a52", "#7e8e4a"], sentier: ["#6a5444", "#755e4d"], relief: ["#8e84b2", "#5a6a58"], mer: 1, volcan: 0, soir: 0.68, deco: [0, 0, 0, 1, 1, 2, 1, 0, 2, 3], faune: ["martin", "papiyon"], temps: "vent", ptemps: 0.6 },
  { id: "saint-paul", nom: "Saint-Paul", lieu: "le cimetière marin", mon: "cimetiere", photo: "ph-cimetiere", fait: "Le cimetière marin de Saint-Paul, créé en 1788, est classé Monument Historique depuis 2012.",
    ciel: ["#4c8fd0", "#f0b98c", "#ffd9a8"], herbe: ["#7a9a48", "#6f8f40"], sentier: ["#6a5444", "#755e4d"], relief: ["#8a7fb0", "#55685a"], mer: 0.9, volcan: 0, soir: 0.8, deco: [0, 0, 0, 2, 4, 0, 2, 0, 1, 0], faune: ["martin", "cardinal"], temps: "soleil", ptemps: 0.8 },
  { id: "le-port", nom: "Le Port", lieu: "la Pointe des Galets", mon: "grue", photo: "ph-ouest", fait: "Le port de la Pointe des Galets a été inauguré en 1886 : c'est par là que passent les bateaux de l'île.",
    ciel: ["#4a76b8", "#e8a47c", "#ffcf9c"], herbe: ["#7b8a58", "#707f50"], sentier: ["#5a4a44", "#65534c"], relief: ["#8a7aa8", "#56625a"], mer: 0.8, volcan: 0, soir: 1, deco: [0, 0, 0, 1, 1, 0, 2, 0, 2, 1], faune: ["martin", "papiyon"], temps: "soleil", ptemps: 0.8 },
  { id: "la-possession", nom: "La Possession", lieu: "le lazaret de la Grande Chaloupe", mon: "lazaret", photo: "ph-lazarets", fait: "À la Grande Chaloupe, le lazaret a accueilli de 1860 à 1936 les engagés qui arrivaient par bateau.",
    ciel: ["#4a6aae", "#e29a78", "#ffc99a"], herbe: ["#6f8250", "#667a49"], sentier: ["#554640", "#60504a"], relief: ["#8573a0", "#4f5a58"], mer: 0.9, volcan: 0, soir: 0.9, deco: [0, 0, 1, 1, 1, 1, 1, 0, 1, 2], faune: ["martin", "gecko"], temps: "soleil", ptemps: 0.7 },
  { id: "arrivee", nom: "Saint-Denis", lieu: "retour au Barachois", mon: "arche", photo: "ph-nord", fait: "Le tour de l'île est bouclé : retour au Barachois, là où les canons regardent la mer.",
    ciel: ["#4f9fdc", "#f4c394", "#ffe0b0"], herbe: ["#58a844", "#4d9a3c"], sentier: ["#8a6a55", "#957560"], relief: ["#8a8cc0", "#4a7f62"], mer: 0.9, volcan: 0, soir: 0.6, deco: [0, 0, 0, 1, 3, 0, 3, 0, 1, 0], faune: ["martin", "papiyon"], temps: "soleil", ptemps: 0.5 },
];

export const N_ETAPES = ETAPES.length;
/** Étoiles : trois paliers sur le tour (la troisième, c'est la boucle complète). */
export const ETOILE_A = [6, 12, N_ETAPES - 1];

/** Une question par commune, posée quand on la traverse. */
export const QUESTIONS_COMMUNES = [
  { id: "c-saint-denis", commune: "saint-denis", q: "Vers quoi les canons du Barachois sont-ils tournés ?", r: ["La mer", "La montagne", "Le volcan"], ex: "Les canons du Barachois regardent la mer : des batteries ont été construites à Saint-Denis au XVIIIe siècle pour défendre la ville." },
  { id: "c-sainte-marie", commune: "sainte-marie", q: "Quel aéroport se trouve à Sainte-Marie ?", r: ["Roland-Garros", "Pierrefonds", "Cilaos-Air"], ex: "L'aéroport Roland-Garros, ancien Gillot, est à Sainte-Marie, à environ 7 km de Saint-Denis." },
  { id: "c-sainte-suzanne", commune: "sainte-suzanne", q: "Que guide le phare de Bel-Air, à Sainte-Suzanne ?", r: ["Les bateaux", "Les avions", "Les randonneurs"], ex: "Le phare de Bel-Air, de 1845, est classé Monument Historique et fonctionne toujours : il guide les bateaux." },
  { id: "c-saint-andre", commune: "saint-andre", q: "De quelle culture viennent les temples colorés de Saint-André ?", r: ["Tamoule", "Chinoise", "Malgache"], ex: "Les temples tamouls, comme celui du Colosse dédié à Pandialé, rappellent l'histoire des Indiens venus travailler dans la canne." },
  { id: "c-bras-panon", commune: "bras-panon", q: "Quelle plante est la star de Bras-Panon ?", r: ["La vanille", "Le café", "Le géranium"], ex: "La coopérative Provanille, créée en 1968, regroupe des planteurs de vanille à Bras-Panon." },
  { id: "c-saint-benoit", commune: "saint-benoit", q: "Pourquoi pleut-il autant sur la côte de Saint-Benoît ?", r: ["Elle reçoit les alizés", "Elle est sous le volcan", "Elle est à l'abri du vent"], ex: "L'est est la côte au vent : les alizés y apportent les nuages et la pluie." },
  { id: "c-sainte-rose", commune: "sainte-rose", q: "Que s'est-il passé à l'église de Piton Sainte-Rose en avril 1977 ?", r: ["La lave l'a épargnée", "Elle a été détruite", "Elle a été déplacée"], ex: "La coulée du 8 avril 1977 a brûlé le portail, mais l'église Notre-Dame-des-Laves est restée debout." },
  { id: "c-saint-philippe", commune: "saint-philippe", q: "Sur quoi pousse la forêt de Mare Longue, à Saint-Philippe ?", r: ["Une ancienne coulée de lave", "Une plage", "Un marais salé"], ex: "La forêt de Mare Longue est une forêt primaire qui pousse sur une ancienne coulée de lave." },
  { id: "c-saint-joseph", commune: "saint-joseph", q: "Quel petit animal menacé vit dans les vacoas du sud ?", r: ["Le gecko vert de Manapany", "Le caméléon", "L'iguane"], ex: "Le gecko vert de Manapany vit sur la côte sud de La Réunion, dans les vacoas. Il est menacé." },
  { id: "c-petite-ile", commune: "petite-ile", q: "Que trouve-t-on au bord de la plage de Grande Anse ?", r: ["Des cocotiers", "Des sapins", "Des tamariniers"], ex: "La plage de Grande Anse, au sable blanc, est bordée de cocotiers." },
  { id: "c-saint-pierre", commune: "saint-pierre", q: "Que trouve-t-on le samedi matin sur le front de mer de Saint-Pierre ?", r: ["Un marché forain", "Un carnaval", "Une course"], ex: "Saint-Pierre, capitale du Sud, a son marché forain le samedi matin, face à la mer." },
  { id: "c-etang-sale", commune: "etang-sale", q: "De quelle couleur est le sable de l'Étang-Salé ?", r: ["Noir", "Blanc", "Rose"], ex: "Le sable noir de l'Étang-Salé vient du basalte et de l'olivine : en plein soleil, il brûle les pieds." },
  { id: "c-saint-louis", commune: "saint-louis", q: "Que fabrique l'usine du Gol, à Saint-Louis ?", r: ["Du sucre", "Du café", "Du sel"], ex: "L'usine du Gol transforme la canne en sucre. C'est l'une des deux dernières sucreries de l'île, avec Bois-Rouge." },
  { id: "c-les-avirons", commune: "les-avirons", q: "Que voudrait dire Tévelave, village des hauts des Avirons ?", r: ["La grande forêt", "La grande rivière", "La grande plage"], ex: "Tévelave viendrait du malgache et voudrait dire « la grande forêt ». Le village est à 950 mètres d'altitude." },
  { id: "c-trois-bassins", commune: "trois-bassins", q: "Quel sport pratique-t-on sur les vagues de la Pointe des Trois-Bassins ?", r: ["Le surf", "Le golf", "Le patin à glace"], ex: "La Pointe des Trois-Bassins est un spot de surf de la côte ouest." },
  { id: "c-saint-leu", commune: "saint-leu", q: "Que produit-on à la Pointe au Sel ?", r: ["Du sel", "Du sucre", "Du café"], ex: "La Pointe au Sel, protégée depuis 1980, a des bassins où l'on produit du sel, avec un musée du sel tout près." },
  { id: "c-saint-paul", commune: "saint-paul", q: "Où se trouve le cimetière marin de Saint-Paul ?", r: ["Au bord de l'océan", "Au sommet du Maïdo", "Dans un cirque"], ex: "Le cimetière marin, de 1788, est au bord de l'océan. Il est classé Monument Historique depuis 2012." },
  { id: "c-le-port", commune: "le-port", q: "Qu'a-t-on inauguré en 1886 à la Pointe des Galets ?", r: ["Le port", "Le phare", "L'aéroport"], ex: "Le port de la Pointe des Galets, au Port, a été inauguré en 1886." },
  { id: "c-la-possession", commune: "la-possession", q: "À quoi servait le lazaret de la Grande Chaloupe ?", r: ["À mettre les arrivants en quarantaine", "À défendre la côte", "À instruire les enfants"], ex: "De 1860 à 1936, le lazaret de la Grande Chaloupe accueillait les engagés qui arrivaient par bateau." },
] as const;

// Carrefours : à gauche, la route des Hauts (un détour au décor de montagne) ; tout droit, la suite du tour.
const HAUT_BASE = { mon: "arche" as Mon, mer: 0, soir: 0, temps: "brume" as TempsE, ptemps: 0 };
export const HAUTS: Record<string, Etape> = {
  salazie: { ...HAUT_BASE, id: "salazie", nom: "Salazie", lieu: "le cirque de Salazie", photo: "ph-salazie", fait: "Salazie est un cirque verdoyant, réputé pour ses cascades, dont le Voile de la Mariée.",
    ciel: CIEL_HUMIDE, herbe: ["#3a8a44", "#327f3c"], sentier: ["#5a4a3c", "#654f40"], relief: ["#6f88a6", "#2f6c4c"], volcan: 0, deco: [1, 2, 5, 1, 0, 0, 0, 0, 0, 0], faune: ["tuittuit", "cardinal"] },
  palmistes: { ...HAUT_BASE, id: "palmistes", nom: "la Plaine-des-Palmistes", lieu: "les Hauts de l'est", photo: "ph-etang", fait: "La Plaine-des-Palmistes, dans les Hauts de l'est, est fraîche et humide, tout près de la forêt de Bébour-Bélouve.",
    ciel: CIEL_HUMIDE, herbe: ["#4a8f48", "#418540"], sentier: ["#5b4538", "#664e40"], relief: ["#7a92b0", "#356f50"], volcan: 0, deco: [2, 2, 4, 2, 0, 0, 0, 0, 0, 0], faune: ["tuittuit", "gecko"] },
  volcan: { ...HAUT_BASE, id: "volcan", nom: "le volcan", lieu: "vers le Piton de la Fournaise", photo: "ph-volcan", fait: "Vers le volcan, la route monte jusqu'au Piton de la Fournaise, l'un des volcans les plus actifs du monde.",
    ciel: ["#4a8fd4", "#bcd6e8", "#f0eadc"], herbe: ["#6a6a3a", "#5d5d33"], sentier: ["#3a3230", "#453b38"], relief: ["#6d5a6e", "#3b3638"], volcan: 0.9, deco: [1, 0, 1, 2, 0, 2, 0, 0, 0, 6], faune: ["tuittuit", "cardinal"] },
  maido: { ...HAUT_BASE, id: "maido", nom: "le Maïdo", lieu: "le belvédère du Maïdo", photo: "ph-maido", fait: "Le Maïdo domine le cirque de Mafate, à environ 2 200 mètres d'altitude.",
    ciel: ["#4fb3e8", "#a7dcf0", "#f6f3dc"], herbe: ["#58a844", "#4d9a3c"], sentier: ["#5d4036", "#684a3d"], relief: ["#7c93c9", "#3f8366"], volcan: 0, deco: [3, 2, 3, 1, 0.4, 0.2, 0, 0, 0, 0], faune: ["tuittuit", "gecko"] },
};
/** Commune (index de l'étape) → route des Hauts proposée au carrefour. */
export const CARREFOURS: Record<number, string> = { 3: "salazie", 5: "palmistes", 10: "volcan", 16: "maido" };

// ---- Un tour différent à chaque partie : on change le sens (horaire ou inverse) et la commune de départ ----
const CARREFOUR_PAR_COMMUNE: Record<string, string> = { "saint-andre": "salazie", "saint-benoit": "palmistes", "saint-pierre": "volcan", "saint-paul": "maido" };
const COMMUNES: Etape[] = ETAPES.slice(0, N_ETAPES - 1), ARRIVEE_0: Etape = ETAPES[N_ETAPES - 1], SOIR_0 = ETAPES.map((e) => e.soir);
export const N_COMMUNES = COMMUNES.length;
/** Réordonne le tour en place (sens 1 = horaire, -1 = inverse, depart = numéro de la commune de départ dans l'ordre horaire). Le soir tombe toujours vers la fin du parcours. */
export function ordonneTour(depart: number, sens: 1 | -1) {
  const n = N_COMMUNES, d = ((Math.round(depart) % n) + n) % n;
  const seq = Array.from({ length: n }, (_, i) => COMMUNES[(((d + sens * i) % n) + n) % n]);
  const classique = d === 0 && sens === 1;
  const arrivee: Etape = classique ? ARRIVEE_0 : { ...seq[0], id: "arrivee", lieu: `retour à ${seq[0].nom}`, mon: "arche", fait: `Le tour de l'île est bouclé : retour à ${seq[0].nom}, là où le tour a commencé.` };
  const liste = [...seq, arrivee].map((e, i) => ({ ...e, soir: SOIR_0[i] }));
  ETAPES.splice(0, ETAPES.length, ...liste);
  for (const k of Object.keys(CARREFOURS)) delete CARREFOURS[+k];
  seq.forEach((e, i) => { if (e.id in CARREFOUR_PAR_COMMUNE) CARREFOURS[i] = CARREFOUR_PAR_COMMUNE[e.id]; });
}
export const CAR_M = 42, CAR_LONG = 24, MON_M = (k: number) => (k in CARREFOURS ? 76 : 62);
