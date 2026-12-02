// Fiches détaillées des jeux de Kwélafé Studio : texte de présentation, règles et captures d'écran.
// Les règles reprennent celles qui s'affichent dans chaque jeu. Captures : public/studio/jeux/<jeu>-1..3.webp
export type FicheStudio = {
  id: string;            // identifiant du jeu (sans « 3d: »)
  troisD?: boolean;
  intro: string;         // texte de présentation
  regles: string[];      // « Comment on joue »
  modes: string;         // les ambiances proposées
  vedette: 1 | 2 | 3;    // la capture utilisée pour les bannières
  legendes: [string, string, string]; // légendes des captures
};

const DEUX_MODES = "Mi vé zoué trankil (simple et apaisant) ou Mi rode problèm (exigeant et technique)";

export const FICHES_STUDIO: FicheStudio[] = [
  { id: "letchi-express", troisD: true, vedette: 2, modes: "Une seule ambiance : balade libre sur l'île, sans chrono ni vies",
    intro: "La carte de La Réunion en 3D, façon dessin animé. Tu es coursier : suis les vraies routes pour récupérer des letchis chez les producteurs, livrer les clients, puis saute dans l'hélicoptère de l'aéroport pour les missions de Mafate et du volcan. Le vent te ralentit, la pluie change tout, et l'île cache des surprises à découvrir.",
    regles: ["Touche « Y aller » pour partir : le coursier suit les routes jusqu'à la prochaine mission.", "Prends l'hélico pour Mafate, les touristes blessés et le volcan.", "Le vent ralentit le coursier. Récolte les letchis et découvre les secrets de l'île."],
    legendes: ["Les consignes avant de jouer", "Le coursier sur la route", "Une île pleine de surprises"] },
  { id: "ramasse-les-letchis", vedette: 2, modes: DEUX_MODES,
    intro: "La tant a son panier et le letchi tombe de l'arbre. Un jeu tout doux pour se détendre : tu poses le doigt, le panier suit, et tu rattrapes les grappes qui dégringolent. Les letchis dorés valent plus, et ta série grandit tant que tu ne rates rien.",
    regles: ["Pose ton doigt n'importe où : la tant suit et attrape les letchis qui tombent.", "Les grappes et les letchis dorés rapportent plus. Garde ta série !", "Pas de guêpes ni de cœurs : seules les feuilles mortes cassent ta série."],
    legendes: ["Les consignes avant de jouer", "Le panier de la tant", "Ta série grandit"] },
  { id: "plas-pei", troisD: true, vedette: 3, modes: DEUX_MODES,
    intro: "La carte de La Réunion en 3D, un peu penchée, avec son relief, sa mer et les nuages qui passent. Un nom s'affiche : pose ton repère là où tu penses que se trouve la ville, valide, et découvre le vrai endroit. Plus tu réussis, plus tu montes de niveau : grandes villes, communes, cirques, villages, bords de mer, puis lieux-dits et quartiers. Après le dernier chapitre, le Tour de l'île continue sans fin, avec un défi du jour et un carnet des lieux.",
    regles: ["Touche la carte pour poser le repère, fais-le glisser pour l'ajuster, puis touche « C'est là ! ».", "Deux doigts pour zoomer et déplacer la carte. Le bouton ampoule donne un indice.", "Gagne une étoile pour ouvrir le niveau suivant. En mode Mi rode problèm, tu as trois vies."],
    legendes: ["Un nom à placer sur l'île", "Pose ton repère", "Le vrai lieu et la distance"] },
  { id: "fusion-pei", vedette: 2, modes: DEUX_MODES,
    intro: "Au marché, les fruits s'empilent dans le panier en osier. Lâche-les au bon endroit : deux fruits pareils qui se touchent fusionnent en un plus gros, du petit goyavier jusqu'au ti jacque géant. Un jeu qui se joue à son rythme, dans l'ambiance du marché forain.",
    regles: ["Glisse le doigt pour viser, lâche pour faire tomber le fruit.", "Deux fruits pareils qui se touchent fusionnent en un plus gros.", "Ni vent ni fruits gâtés : les clients attendent sans s'en aller."],
    legendes: ["Le marché et son panier", "Vise et lâche le fruit", "Les fruits fusionnent"] },
  { id: "puzzle-pei", vedette: 2, modes: DEUX_MODES,
    intro: "Reconstitue les tableaux de l'île : marchés, volcan, champs de cannes. Les pièces s'aimantent quand elles sont bien placées, et chaque niveau ajoute des pièces, de 12 jusqu'à 35. Un jeu calme, sans compte à rebours.",
    regles: ["Fais glisser chaque pièce à sa place sur le plateau : elle s'aimante quand elle est bien posée.", "Garde le doigt sur « Modèle » pour revoir le tableau entier. Touche « Ranger » pour remettre les pièces en ordre dans le bac.", "Le puzzle grandit avec les niveaux : de 12 à 35 pièces. Jusqu'au niveau 9, le tableau est dessiné en transparence."],
    legendes: ["Les niveaux de puzzle", "Les pièces dans le bac", "Une pièce à la fois"] },
  { id: "2048-pei", vedette: 2, modes: DEUX_MODES,
    intro: "Le célèbre jeu de fusion, version péi : on ne fait plus grandir des chiffres mais des fruits, jusqu'à la papaye. Glisse le doigt, les fruits partent tous du même côté et se rassemblent. Réfléchis un coup à l'avance : le van t'aide quand tu es coincé.",
    regles: ["Glisse le doigt : tous les fruits partent dans ce sens.", "Deux fruits pareils fusionnent. But : faire pousser une papaye.", "Bouton Retour pour annuler un coup. Si tu es coincé, le van t'aide."],
    legendes: ["Un marché en fête", "Glisse dans les quatre sens", "Le plateau se remplit"] },
  { id: "rekolt-la", vedette: 2, modes: DEUX_MODES,
    intro: "Dans les Hauts, les fruits sortent des buissons et il faut les récolter au bon moment. Touche trois fruits pareils d'affilée pour faire un trio, et chasse le merle de Maurice qui vient les picorer. Dans la brume, les fruits comptent double.",
    regles: ["Touche les fruits qui sortent des buissons. Trois pareils d'affilée : trio !", "Glisse le doigt sur le merle de Maurice pour le chasser.", "Ni guêpes ni chrono. Dans la brume des Hauts, les fruits comptent double. 2 trios : 2e étoile, 4 trios : 3e étoile."],
    legendes: ["Les buissons du jardin", "Trois fruits, un trio", "Le merle rôde"] },
  { id: "oussa-i-le", vedette: 3, modes: DEUX_MODES,
    intro: "Où se trouve le Piton des Neiges ? Et les grandes villes de l'île ? Pose ton doigt sur la carte de l'île. Une flèche te donne la direction et un cercle doré se resserre à chaque essai. Une petite fiche te présente ensuite le lieu. À jouer en famille.",
    regles: ["Une flèche te montre la direction du lieu, et un cercle doré se resserre à chaque essai.", "Huit essais par lieu, et la victoire est large : tu n'as pas besoin d'être très précis.", "Les grandes villes et les cirques sont écrits sur la carte pour t'aider."],
    legendes: ["Le lieu à retrouver", "La carte de La Réunion", "Une fiche pour apprendre"] },
  { id: "marche-des-jus", vedette: 2, modes: DEUX_MODES,
    intro: "Tu tiens le stand de jus du marché. Les clients commandent, tu choisis ton blender, tu ajoutes les bons fruits, tu mixes et tu sers avant la fin de leur patience. Mangue, ananas et bien d'autres : plus tu avances, plus il y a de commandes.",
    regles: ["Choisis un blender, puis touche les fruits de la bulle d'un client.", "Touche MIXER, puis STOP quand la jauge est dans le vert : elle t'y attend.", "Sers le client avant la fin de sa barre de patience. Deux blenders : prépare deux jus à la fois."],
    legendes: ["Le stand de jus", "Les blenders et les fruits", "Les commandes des clients"] },
  { id: "memory-pei", vedette: 3, modes: DEUX_MODES,
    intro: "Le jeu de paires, avec les fruits et légumes de La Réunion. Regarde les cartes, retourne-les deux par deux et retrouve les paires. Aucun chrono : prends ton temps. Idéal pour les petits comme pour les grands.",
    regles: ["Regarde les cartes au début, puis retourne-les deux par deux.", "Deux cartes pareilles restent visibles.", "Pas de chrono : prends ton temps."],
    legendes: ["Les consignes", "Les cartes face cachée", "Une première paire"] },
  { id: "zardin-pei", troisD: true, vedette: 2, modes: "Mi vé zoué trankil (aucune plante ne meurt, des conseils partout) ou Mi rode problèm (trop d'eau, cyclones, mouches, matériel à gagner)",
    intro: "Cultive La Réunion pour de vrai : le bon terroir, la bonne saison, le bon geste. Devant la kaz créole, tu cultives 13 fruits et légumes péi. Le temps avance seulement quand tu joues : aucune plante ne souffre pendant ton absence.",
    regles: ["Chaque semaine, tu as un nombre limité de coups de main pour cultiver ton zardin.", "Choisis le bon terroir et la bonne saison pour chaque plante.", "Le temps avance seulement quand tu joues : rien ne souffre pendant ton absence."],
    legendes: ["Les consignes avant de jouer", "Les parcelles devant la kaz créole", "Choisis ce que tu plantes"] },
  { id: "koup-kann-v2", troisD: true, vedette: 2, modes: "Mi vé zoué trankil (sans pression, étoiles et carnet) ou Mi rode problèm (vies, guêpes, grand champ, records)",
    intro: "La campagne sucrière dans les hauts de l'Est. Épierre les sillons, couche les boutures, regarde pousser la canne au gré du ciel, puis coupe au ras du sol et charge le cachalot. Le centre de réception paie selon la richesse en sucre.",
    regles: ["Épierre les sillons et couche les boutures.", "Regarde pousser la canne, puis coupe-la au ras du sol.", "Charge le cachalot : tu es payé selon la richesse en sucre."],
    legendes: ["La canne dans les Hauts", "Le champ au travail", "La récolte approche"] },
  { id: "bouclier-volcan-v2", troisD: true, vedette: 1, modes: "Mi vé zoué trankil (sans pression, étoiles et carnet) ou Mi rode problèm (vies, bombe-mère toutes les 5 vagues, records)",
    intro: "Dans l'Enclos Fouqué du Piton de la Fournaise, des bombes de lave menacent les randonneurs. Tranche-les avant qu'elles arrivent, puis fais monter les touristes dans l'hélicoptère. Tu ramasses des olivines au fil des vagues.",
    regles: ["Tranche les bombes de lave jusqu'à l'arrivée de l'hélicoptère.", "Quand il est là, touche les touristes pour les faire monter : sauve-en le plus possible !", "En mode problèm : 3 vies et une bombe-mère toutes les 5 vagues."],
    legendes: ["L'Enclos Fouqué", "Les randonneurs à protéger", "Les bombes de lave"] },
  { id: "mariaz-la-vanille-v2", troisD: true, vedette: 2, modes: "Mi vé zoué trankil (sans pression, étoiles et carnet du planteur) ou Mi rode problèm (3 fleurs, séries, fleur royale, records)",
    intro: "Revis le geste d'Edmond Albius dans les vanilleraies de l'Est : marier les fleurs à la main. Les lianes, les fleurs et les gousses sont en 3D. Tu cueilles au bon moment et tu suis ta vanille, de la gousse verte à la gousse noire.",
    regles: ["Touche le cœur des fleurs quand l'anneau doré se referme.", "Cueille les gousses à la pointe jaune, coupe les taches brunes de maladie.", "Anneau rouge : la grappe a assez de gousses, laisse la fleur faner pour ne pas épuiser la liane."],
    legendes: ["La vanilleraie", "Les fleurs à marier", "Les gousses en grappe"] },
  { id: "koup-koup", troisD: true, vedette: 3, modes: "Mi vé zoué trankil (sans roche, sans vie perdue), Klasik (3 vies, gare aux roches) ou Mi rode problèm (plus vite, plus de roches)",
    intro: "Les fruits et légumes péi, en vraie 3D, volent devant toi. Coupe-les d'un coup de doigt, et recoupe les morceaux une deuxième fois pour doubler le plaisir. Un jeu vif et joyeux, avec des étoiles à gagner.",
    regles: ["Coupe la mangue d'un coup de doigt pour commencer.", "Recoupe les morceaux une deuxième fois pour gagner plus de points.", "En Klasik, tu as 3 vies : gare aux roches !"],
    legendes: ["Le plateau de bois", "La mangue à couper", "Les fruits éclatent"] },
  { id: "pete-petard-v3", troisD: true, vedette: 2, modes: "Mi vé zoué trankil (sans pression, étoiles et album du ciel) ou Mi rode problèm (3 cœurs, dynamites, bombes, chaînes, records)",
    intro: "La nuit du 31 au Barachois : les feux d'artifice se reflètent dans la mer. Touche chaque fusée, de préférence pile à son sommet pour doubler les points, et collectionne les dessins du ciel. Attention à la dynamite !",
    regles: ["Touche chaque fusée, de préférence pile à son sommet (×2).", "Relie les étoiles entre deux niveaux et collectionne les dessins du ciel.", "En mode problèm, tu as 3 cœurs : évite la dynamite et les bombes noires."],
    legendes: ["Le Barachois de nuit", "Les feux se mirent dans la mer", "Le bouquet final"] },
];

export const ficheStudio = (id: string) => FICHES_STUDIO.find((f) => f.id === id.replace("3d:", ""));
export const imageStudio = (id: string, n: 1 | 2 | 3) => `/studio/jeux/${id.replace("3d:", "")}-${n}.webp`;

/** Fiche provisoire d'un jeu ajouté à Studio sans fiche rédigée : il apparaît quand même, avec sa vignette. */
export const ficheParDefaut = (id: string, troisD: boolean, accroche: string): FicheStudio => ({
  id, troisD, intro: accroche, regles: [], modes: "Voir dans le jeu", vedette: 1,
  legendes: ["", "", ""],
});
export const aCaptures = (id: string) => FICHES_STUDIO.some((f) => f.id === id);
