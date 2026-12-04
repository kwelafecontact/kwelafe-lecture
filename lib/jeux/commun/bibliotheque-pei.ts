// Bibliothèque péi de KwFX : fiches d'objets, d'animaux, de fleurs, de plantes, de faune et de flore de La Réunion.
// Les jeux la lisent pour faire ramasser des trouvailles qui ouvrent une fenêtre et disent ce que c'est.
// Les tailles réelles (cm) servent à garder les animaux à la bonne échelle devant le coureur (1,70 m).

import { dessinFiche } from "./dessins-fiches";

export type CatFiche = "oiseau" | "animal" | "insecte" | "mer" | "fleur" | "plante" | "arbre" | "fruit" | "objet" | "lieu";
export type Fiche = { id: string; nom: string; cat: CatFiche; emoji: string; texte: string; cm?: number };

export const CAT_NOM: Record<CatFiche, string> = {
  oiseau: "Oiseau", animal: "Animal", insecte: "Insecte", mer: "Vie marine", fleur: "Fleur", plante: "Plante", arbre: "Arbre", fruit: "Fruit et épice", objet: "Objet lontan", lieu: "Lieu",
};
export const CAT_COULEUR: Record<CatFiche, string> = {
  oiseau: "#2b6cb0", animal: "#e8742a", insecte: "#7a56b8", mer: "#1e8fa8", fleur: "#c23a7a", plante: "#2f9a4a", arbre: "#4f7a2a", fruit: "#d9792b", objet: "#8a5a34", lieu: "#5a6a7a",
};

const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const f = (cat: CatFiche, emoji: string, nom: string, texte: string, cm?: number): Fiche => ({ id: slug(nom), nom, cat, emoji, texte, cm });

export const BIBLIOTHEQUE: Fiche[] = [
  // Oiseaux
  f("oiseau", "🐦", "Le tec-tec", "Le tec-tec, ou tarier de La Réunion, ne vit que sur l'île. Son nom imite son petit cri. Il vit dans les Hauts et il est protégé.", 12),
  f("oiseau", "🐦", "Le zoizo blan", "Le zoizo blan, ou oiseau-lunettes, a un cercle blanc autour des yeux. Il ne vit qu'à La Réunion. Il est gris ou brun selon l'endroit.", 11),
  f("oiseau", "🐤", "Le zoizo vert", "Le zoizo vert, ou oiseau-lunettes vert, ne vit qu'à La Réunion. Il aime la forêt et mange nectar, fruits et petits insectes.", 11),
  f("oiseau", "🐦", "Le tuit-tuit", "Le tuit-tuit, ou échenilleur de La Réunion, est l'un des oiseaux les plus rares de l'île. Il vit dans la forêt des Hauts, dans la région des Tamarins.", 23),
  f("oiseau", "🦅", "Le papangue", "Le papangue, ou busard de Maillard, est le seul rapace qui niche à La Réunion. Il plane au-dessus des remparts. Il est protégé.", 55),
  f("oiseau", "🕊️", "Le paille-en-queue", "Le paille-en-queue à bec jaune plane le long des falaises. Ses deux longs brins blancs forment sa queue. C'est l'oiseau emblème de l'île.", 40),
  f("oiseau", "🐦", "Le pétrel de Barau", "Le pétrel de Barau, ou taille-vent, niche dans les hauts remparts de l'île. Les jeunes se perdent près des lumières : on éteint pour les aider.", 38),
  f("oiseau", "🐦", "Le pétrel noir de Bourbon", "Le pétrel noir de Bourbon est un oiseau de mer très rare. Il niche dans des falaises de La Réunion et on le voit peu.", 36),
  f("oiseau", "🐦", "Le martin", "Le martin triste est arrivé de loin avec les hommes. Il marche au sol, a un masque jaune autour de l'œil et mange de tout. On l'entend partout.", 25),
  f("oiseau", "🐦", "Le cardinal", "Le cardinal, ou foudi, vient de Madagascar. Le mâle devient tout rouge à la belle saison. Il se nourrit de graines et d'insectes.", 13),
  f("oiseau", "🐦", "Le bec rose", "Le bec rose est un petit oiseau gris rayé au bec rouge rosé. Il vit en bande dans l'herbe et les champs.", 11),
  f("oiseau", "🐦", "Le condé", "Le condé, ou bulbul orphée, a une petite huppe noire et une tache rouge sous l'œil. Il a été introduit et il adore les fruits.", 20),
  f("oiseau", "🕊️", "La tourterelle malgache", "La tourterelle malgache, ou tourterelle pays, est un oiseau rose-gris qui vit dans les jardins et les champs. Elle roucoule doucement.", 27),
  f("oiseau", "🐦", "L'hirondelle des Mascareignes", "L'hirondelle des Mascareignes vit à La Réunion et à Maurice. Elle chasse les insectes en vol et niche dans les grottes et les ravines.", 12),
  f("oiseau", "🐦", "Le serin du Mozambique", "Le serin du Mozambique est un petit oiseau jaune et vert. Il chante dans les jardins et mange des graines.", 12),
  f("oiseau", "🐓", "Le coq péi", "Le coq péi chante tôt le matin, dans les cours des kaz. On le croise encore dans les villages, avec ses poules.", 60),
  f("oiseau", "🦆", "Le canard de Barbarie", "Le canard de Barbarie est élevé dans les cours et les fermes. On le reconnaît à son masque rouge sur le bec.", 70),
  f("oiseau", "🐦", "Le noddi brun", "Le noddi brun est un oiseau de mer sombre à front clair. Il pêche au large et revient nicher dans les falaises.", 40),
  f("oiseau", "🐦", "La frégate", "La frégate vole avec de très longues ailes pointues. Elle plane haut au-dessus de la mer et attrape ses proies à la surface.", 95),
  f("oiseau", "🐦", "Le puffin tropical", "Le puffin tropical est un petit oiseau de mer. Il rase les vagues et niche dans des terriers sur la côte.", 30),
  // Animaux
  f("animal", "🦔", "Le tangue", "Le tangue, ou tenrec, vient de Madagascar. Il a des piquants et dort pendant la saison fraîche. On le chasse parfois pour le cari.", 35),
  f("animal", "🦎", "Le gecko vert de Manapany", "Le gecko vert de Manapany ne vit que dans le sud de La Réunion. Il est très menacé et on le protège.", 15),
  f("animal", "🦎", "Le gecko vert de Bourbon", "Le gecko vert de Bourbon est une espèce de La Réunion. Il vit sur les arbres et sort le jour, avec sa peau verte tachée de rouge.", 20),
  f("animal", "🦎", "Le caméléon panthère", "Le caméléon panthère vient de Madagascar. Il change de couleur et attrape les insectes avec sa langue très longue.", 40),
  f("animal", "🦎", "Le lézard vert", "Le lézard vert est un petit gecko diurne. On le voit grimper sur les murs des kaz, la peau bien lisse et brillante.", 15),
  f("animal", "🦇", "Le petit molosse", "Le petit molosse de La Réunion est une petite chauve-souris qui vit seulement ici. Elle chasse les insectes au crépuscule.", 9),
  f("animal", "🐐", "Le cabri", "Le cabri, ou chèvre, est élevé dans les Hauts. Il est apprécié dans les caris et les sourires de ceux qui s'en occupent.", 80),
  f("animal", "🦌", "Le cerf de Java", "Le cerf de Java a été introduit à La Réunion. Il vit surtout dans les Hauts, dans des domaines gardés.", 150),
  f("animal", "🐄", "La vache créole", "La vache créole broute dans les prairies des Hauts. On la voit sur la Plaine-des-Cafres, autour de l'élevage du lait.", 120),
  f("animal", "🐖", "Le cochon créole", "Le cochon créole est élevé dans les fermes. Il est apprécié dans les caris, les rougails saucisses et les repas de famille.", 110),
  f("animal", "🐇", "Le lapin péi", "Le lapin péi est élevé dans les cours. On lui donne des herbes du jardin et de la brède.", 40),
  f("animal", "🐕", "Le chien créole", "Le chien créole garde la kaz, joyeux et fidèle. Beaucoup vivent en liberté dans les villages.", 50),
  f("animal", "🐈", "Le chat de kaz", "Le chat de kaz dort sur le bord des varangues. Il chasse les souris et les lézards.", 30),
  f("animal", "🐭", "Le rat de ravine", "Le rat vit dans les champs de canne et les ravines. Il a été amené par les bateaux, il y a longtemps.", 20),
  f("animal", "🐌", "L'escargot géant", "L'escargot géant d'Afrique, ou achatine, est arrivé par bateau. Sa coquille est grande et pointue. Il mange les feuilles des jardins.", 15),
  f("animal", "🐸", "La grenouille", "La grenouille chante la nuit près des bassins et des ravines. Elle arrive avec les pluies.", 8),
  f("animal", "🐟", "Le bichique", "Le bichique est un tout petit poisson qui remonte les rivières par bancs entiers. On le pêche pour le rougail.", 3),
  f("animal", "🐟", "Le cabot", "Le cabot, ou cabot bouche ronde, est le poisson adulte du bichique. Il grimpe les cascades avec sa ventouse.", 15),
  f("animal", "🦐", "La chevrette", "La chevrette est une grosse crevette d'eau douce. Elle vit dans les rivières, dans les eaux claires et fraîches.", 20),
  f("animal", "🐍", "L'anguille", "L'anguille vit dans les rivières, puis elle repart en mer pour se reproduire. On l'appelle parfois ang-yèl.", 80),
  f("animal", "🦆", "La poule d'eau", "La poule d'eau nage dans les bassins et les étangs. Elle a un front rouge et des pattes vertes.", 33),
  f("animal", "🐛", "Le ver à soie", "Le ver à soie a été élevé à La Réunion pour son fil. Il mange les feuilles du mûrier.", 7),
  f("animal", "🐝", "L'abeille péi", "L'abeille butine les fleurs de letchi, de baies roses et de bois de couleurs. Elle donne un miel parfumé.", 1),
  f("animal", "🐄", "La zébu", "Le zébu est un bovin à bosse venu de Madagascar. On le voit dans les chars à bœufs d'autrefois.", 130),
  f("animal", "🐴", "Le cheval des Hauts", "Le cheval des Hauts se promène dans les prairies et sur les sentiers de randonnée à cheval.", 150),
  f("animal", "🦎", "Le margouillat", "Le margouillat est un petit lézard gris des murs. Il court au plafond et mange les moustiques.", 12),
  // Insectes
  f("insecte", "🦋", "Le papillon La Pâture", "Le papillon La Pâture est un grand papillon noir à taches jaunes. Il ne vit qu'à La Réunion et à Maurice.", 9),
  f("insecte", "🦋", "Le papillon", "Le papillon se pose sur les fleurs pour boire le nectar. Il passe d'abord par la chenille puis par la chrysalide.", 6),
  f("insecte", "🐞", "La coccinelle", "La coccinelle mange les pucerons des jardins. C'est une amie du jardinier.", 1),
  f("insecte", "🪲", "Le scarabée", "Le scarabée a des ailes dures qui protègent ses ailes fines. Certains vivent dans la terre et dans les bois pourris.", 3),
  f("insecte", "🐜", "La fourmi", "La fourmi vit en colonie et transporte des charges bien plus lourdes qu'elle. Elle trace des chemins qui sentent.", 1),
  f("insecte", "🦗", "Le criquet", "Le criquet saute dans l'herbe haute et chante en frottant ses pattes sur ses ailes.", 4),
  f("insecte", "🪰", "La mouche", "La mouche goûte avec ses pattes. Elle aime les fruits mûrs et les fleurs.", 1),
  f("insecte", "🦟", "Le moustique", "Le moustique tigre pique le jour. Il se reproduit dans l'eau stagnante : on vide les coupelles pour l'éviter.", 1),
  f("insecte", "🪲", "La cétoine", "La cétoine est un scarabée brillant qui aime les fleurs. On la voit sur les fruits mûrs.", 2),
  f("insecte", "🕷️", "L'araignée", "L'araignée tisse sa toile entre les arbres. Elle attrape les insectes et, la plupart du temps, elle ne pique pas.", 3),
  f("insecte", "🪳", "Le cafard", "Le cafard vit la nuit dans les endroits sombres et chauds. Il est tout rapide et mange de tout.", 4),
  f("insecte", "🐝", "La guêpe jaune", "La guêpe jaune construit des nids en papier mâché. Elle pique si on la dérange.", 2),
  f("insecte", "🪲", "La luciole", "La luciole éclaire la nuit avec un petit feu froid. On la voit surtout dans les jardins en été.", 1),
  f("insecte", "🦋", "La chenille", "La chenille mange les feuilles, grandit vite, puis elle devient papillon dans la chrysalide.", 4),
  f("insecte", "🪶", "La libellule", "La libellule vole au bord de l'eau avec quatre ailes transparentes. Elle mange les moustiques.", 5),
  // Vie marine
  f("mer", "🐢", "La tortue verte", "La tortue verte pond sur les plages de l'ouest et du sud. Kélonia, à Saint-Leu, la soigne et l'étudie.", 100),
  f("mer", "🐬", "Le dauphin", "Le dauphin à long bec saute et tourne sur lui-même au large. On peut le voir depuis la côte ouest.", 200),
  f("mer", "🐋", "La baleine à bosse", "La baleine à bosse vient mettre bas dans les eaux chaudes de La Réunion, de juillet à octobre. Elle chante des airs très longs.", 1400),
  f("mer", "🦈", "Le requin", "Le requin vit au large et dans certains secteurs de la côte. On respecte les règles de baignade affichées sur les plages.", 250),
  f("mer", "🐠", "Le poisson-perroquet", "Le poisson-perroquet gratte le corail avec son bec dur. Il rend les plages de sable blanc plus belles.", 40),
  f("mer", "🐟", "Le poisson-clown", "Le poisson-clown vit entre les tentacules des anémones, qui ne le piquent pas.", 10),
  f("mer", "🐡", "Le poisson-ballon", "Le poisson-ballon se gonfle quand il a peur, pour paraître plus gros.", 25),
  f("mer", "🦞", "La langouste", "La langouste a de longues antennes. Elle se cache dans les trous des rochers, au fond de la mer.", 30),
  f("mer", "🦀", "Le crabe", "Le crabe marche de travers sur le sable et dans les rochers. Il a de grosses pinces pour se défendre.", 10),
  f("mer", "🐚", "Le coquillage", "Le coquillage est la maison d'un animal mou. On le trouve sur le sable après les vagues.", 8),
  f("mer", "🪸", "Le corail", "Le corail forme le récif au large de Saint-Gilles et de l'Hermitage. C'est un animal minuscule qui construit sa maison de pierre.", 30),
  f("mer", "🐙", "La pieuvre", "La pieuvre a huit bras et se cache dans les trous. Elle change de couleur pour se camoufler.", 60),
  f("mer", "🐟", "Le thon jaune", "Le thon jaune nage vite au large. On le pêche pour faire des steaks et des rougails.", 150),
  f("mer", "🐟", "Le capitaine", "Le capitaine est un poisson rouge du récif et du large. Sa chair est très appréciée.", 60),
  f("mer", "🐟", "La dorade coryphène", "La dorade coryphène a des couleurs vives et nage près de la surface. Elle est très rapide.", 100),
  f("mer", "🐟", "Le poisson volant", "Le poisson volant s'élance hors de l'eau avec ses nageoires larges. Il peut planer sur plusieurs mètres.", 25),
  f("mer", "🐟", "Le poisson-papillon", "Le poisson-papillon est jaune et blanc, aplati comme une feuille. Il nage entre les coraux.", 15),
  f("mer", "🐚", "L'oursin", "L'oursin est couvert de piquants. On marche avec des chaussons dans l'eau pour ne pas les toucher.", 8),
  f("mer", "⭐", "L'étoile de mer", "L'étoile de mer a cinq bras. Elle se déplace très lentement sur le fond du lagon.", 15),
  f("mer", "🐟", "La murène", "La murène se cache dans les trous du récif. Elle ouvre et ferme la bouche pour respirer.", 90),
  // Fleurs
  f("fleur", "🌺", "L'hibiscus", "L'hibiscus donne de grandes fleurs rouges, roses ou jaunes qui s'ouvrent le matin. On le trouve dans tous les jardins.", undefined),
  f("fleur", "🌸", "Le frangipanier", "Le frangipanier donne des fleurs blanches et jaunes très parfumées. Il perd ses feuilles à la saison fraîche.", undefined),
  f("fleur", "🌸", "Le bougainvillier", "Le bougainvillier est couvert de bractées roses, rouges ou violettes. Les vraies fleurs sont les petites blanches au centre.", undefined),
  f("fleur", "🌺", "L'anthurium", "L'anthurium a une fleur rouge brillante en forme de cœur. Il est cultivé à Salazie et on l'exporte.", undefined),
  f("fleur", "🌼", "La vanille", "La vanille est une orchidée dont on récolte la gousse. À Bourbon, en 1841, Edmond Albius trouva comment féconder la fleur à la main.", undefined),
  f("fleur", "🌼", "L'ylang-ylang", "L'ylang-ylang donne des fleurs jaunes très parfumées. On en tire une huile essentielle pour les parfums.", undefined),
  f("fleur", "🌼", "Le jasmin", "Le jasmin donne de petites fleurs blanches qui sentent fort le soir. On les met parfois dans les tisanes.", undefined),
  f("fleur", "🌹", "Le géranium rosat", "Le géranium rosat pousse dans les Hauts. On distille ses feuilles pour en tirer une huile essentielle qui sent la rose.", undefined),
  f("fleur", "🌺", "Le flamboyant", "Le flamboyant se couvre de fleurs rouge-orangé en fin d'année. Il donne une ombre large aux places de village.", undefined),
  f("fleur", "💐", "L'hortensia", "L'hortensia fleurit en grosses boules bleues, roses ou blanches. Il est très répandu à Cilaos et à Salazie.", undefined),
  f("fleur", "🌼", "La bruyère", "La bruyère pousse en grands buissons dans les Hauts. Elle fait de petites fleurs blanches ou roses et résiste au vent.", undefined),
  f("fleur", "🌼", "Le faham", "Le faham est une orchidée des Mascareignes aux feuilles parfumées. On les utilise pour faire une tisane ou arranger le rhum.", undefined),
  f("fleur", "🌼", "La fleur de canne", "La fleur de canne, ou flèche, est un panache argenté qui sort au bout de la tige. Elle annonce la fin de la croissance.", undefined),
  f("fleur", "🌺", "L'allamanda", "L'allamanda donne de grandes fleurs jaunes en trompette. Elle grimpe sur les clôtures.", undefined),
  f("fleur", "🌸", "Le camélia", "Le camélia fleurit à la saison fraîche dans les jardins des Hauts, en rose, rouge ou blanc.", undefined),
  f("fleur", "🌼", "L'ixora", "L'ixora porte des bouquets de petites fleurs rouges ou orange. Il fleurit presque toute l'année.", undefined),
  f("fleur", "🌺", "La rose de porcelaine", "La rose de porcelaine est une grande fleur rose dressée, dure comme de la cire. On l'admire dans les jardins.", undefined),
  f("fleur", "🌻", "Le tournesol", "Le tournesol suit le soleil. Sa grande fleur jaune donne des graines.", undefined),
  f("fleur", "🌼", "Le zinnia", "Le zinnia est une fleur colorée, facile à cultiver. Les papillons l'adorent.", undefined),
  f("fleur", "🌸", "L'agapanthe", "L'agapanthe fait des boules de fleurs bleues sur de longues tiges. On la voit au bord des routes dans les Hauts.", undefined),
  f("fleur", "🌼", "L'ajonc", "L'ajonc est un buisson épineux aux fleurs jaunes. Il pousse dans les Hauts, où il devient parfois envahissant.", undefined),
  f("fleur", "🌺", "Le lys", "Le lys fleurit en grandes trompettes parfumées. Il s'ouvre en fin de journée.", undefined),
  f("fleur", "🌺", "L'orchidée", "L'orchidée est une fleur aux formes étonnantes. La Réunion compte de nombreuses espèces, dont certaines poussent en forêt.", undefined),
  f("fleur", "🌸", "La fleur de letchi", "La fleur de letchi est minuscule, jaune-vert, en grappes. Les abeilles en tirent un miel très recherché.", undefined),
  f("fleur", "🌼", "La bégonia", "Le bégonia aime l'ombre et l'humidité. Ses fleurs roses ou blanches s'ouvrent dans la forêt de Bélouve.", undefined),
  // Plantes
  f("plante", "🌿", "Le vétiver", "Le vétiver est une herbe aux racines parfumées. On en tire une huile essentielle pour les parfums.", undefined),
  f("plante", "🌿", "Le géranium", "Le géranium est cultivé dans les Hauts depuis longtemps. Sa distillation fait vivre des familles.", undefined),
  f("plante", "🌿", "La brède mafane", "La brède mafane fait picoter la langue. On la met dans le rougail brède et les bouillons.", undefined),
  f("plante", "🥬", "La brède morelle", "La brède morelle est une feuille cuite en bouillon. Elle accompagne le riz et le grain.", undefined),
  f("plante", "🥒", "Le chouchou", "Le chouchou, ou christophine, pousse en liane à Salazie et dans les Hauts. On le mange en gratin ou en cari.", undefined),
  f("plante", "🌿", "Le songe", "Le songe, ou taro, est une plante à grosses feuilles. On mange sa racine cuite, en cari ou en bouillon.", undefined),
  f("plante", "🌿", "La fougère", "La fougère n'a pas de fleurs : elle se reproduit avec de minuscules spores. Elle aime l'ombre et l'humidité.", undefined),
  f("plante", "🌴", "Le fanjan", "Le fanjan est une fougère arborescente qui peut atteindre plusieurs mètres. On la voit dans les forêts humides.", undefined),
  f("plante", "🌿", "Le vacoa", "Le vacoa est un pandanus aux longues feuilles. On les tresse pour faire des paniers, des chapeaux et des sacs.", undefined),
  f("plante", "🌿", "Le choka", "Le choka, ou aloès vert, a de longues feuilles dures. Avec ses fibres, on faisait des cordes.", undefined),
  f("plante", "🎋", "Le bambou", "Le bambou pousse très vite. Ses tiges creuses servent à faire des clôtures, des cannes et des flûtes.", undefined),
  f("plante", "🌾", "La canne à sucre", "La canne à sucre est la grande culture de l'île. On en tire le sucre et le rhum. La campagne sucrière a lieu en hiver.", undefined),
  f("plante", "🌿", "La citronnelle", "La citronnelle sent le citron. On l'utilise en tisane et pour parfumer les plats.", undefined),
  f("plante", "🌿", "Le thym", "Le thym est une herbe de cuisine qui parfume les caris et les rougails. On en fait aussi des tisanes.", undefined),
  f("plante", "🌿", "Le romarin", "Le romarin a des feuilles en aiguilles qui sentent bon. Il pousse dans les jardins secs.", undefined),
  f("plante", "🌿", "Le basilic", "Le basilic parfume les salades et les sauces. Il aime le soleil et l'eau régulière.", undefined),
  f("plante", "🌿", "Le persil", "Le persil est une herbe fine, utilisée dans les caris et les rougails. Il fait aussi de jolies bordures de jardin.", undefined),
  f("plante", "🌿", "La menthe", "La menthe se répand vite dans le jardin. On en fait des tisanes et des sirops.", undefined),
  f("plante", "🌱", "Le gingembre", "Le gingembre est une racine piquante. On le râpe dans les caris, les tisanes et les jus.", undefined),
  f("plante", "🌱", "Le safran péi", "Le safran péi, ou curcuma, est une racine jaune. Il donne sa couleur et son parfum au cari.", undefined),
  f("plante", "🌶️", "Le piment", "Le piment pique : plus il est petit, plus il peut être fort. On le met dans le rougail et le piment-citron.", undefined),
  f("plante", "🌿", "Le combava", "Le combava donne de grosses feuilles en deux parties et un fruit à peau bosselée. Il parfume le rougail et les caris.", undefined),
  f("plante", "🌿", "La liane", "La liane s'enroule autour des arbres pour monter vers la lumière. Certaines sont très longues.", undefined),
  f("plante", "🍃", "La mousse", "La mousse tapisse les troncs et les roches humides. Elle garde l'eau comme une éponge.", undefined),
  f("plante", "🌿", "Le lichen", "Le lichen est un mariage entre un champignon et une algue. Il pousse sur les roches et les branches des Hauts.", undefined),
  f("plante", "🍄", "Le champignon", "Le champignon n'est ni une plante ni un animal. Il aide la forêt à recycler les feuilles mortes.", undefined),
  f("plante", "🌿", "L'aloès", "L'aloès a des feuilles épaisses pleines de gel. On l'utilise pour les brûlures légères et les soins de la peau.", undefined),
  f("plante", "🌱", "Le manioc", "Le manioc est un arbuste dont on mange la racine. On la cuit en bouillon ou en cari.", undefined),
  f("plante", "🌱", "La patate douce", "La patate douce est une racine sucrée. On la cuit à la vapeur ou on la mange en cari.", undefined),
  f("plante", "🥔", "La pomme de terre", "La pomme de terre pousse sous terre. On la cultive à Cilaos et dans les Hauts.", undefined),
  f("plante", "🥕", "La carotte", "La carotte est une racine orange. On la cultive dans les Hauts, où il fait plus frais.", undefined),
  // Arbres
  f("arbre", "🌳", "Le tamarin des Hauts", "Le tamarin des Hauts est un arbre de La Réunion. On l'appelle aussi bois de tamarin. Sa forêt couvre de grandes pentes du Maïdo.", undefined),
  f("arbre", "🌳", "Le bois de couleurs", "Le bois de couleurs a une écorce et des feuilles variées. Il pousse dans les forêts d'altitude de l'île.", undefined),
  f("arbre", "🌴", "Le palmiste rouge", "Le palmiste rouge est un palmier endémique de La Réunion. On en mange le cœur, mais l'arbre est protégé.", undefined),
  f("arbre", "🌴", "Le palmiste blanc", "Le palmiste blanc est un palmier élancé des Mascareignes. On le voit dans les jardins et les parcs.", undefined),
  f("arbre", "🌴", "Le latanier rouge", "Le latanier rouge est un grand palmier des Mascareignes, aux feuilles en éventail rouge. Il est rare dans la nature.", undefined),
  f("arbre", "🌴", "Le cocotier", "Le cocotier pousse au bord de la mer, dans le sud et l'ouest. Il donne des noix de coco pleines d'eau fraîche.", undefined),
  f("arbre", "🌲", "Le filao", "Le filao est un arbre à aiguilles qui pousse sur le littoral. Le vent y chante comme dans un orgue.", undefined),
  f("arbre", "🌳", "Le benjoin", "Le benjoin est un grand arbre de La Réunion. On le reconnaît à ses petites feuilles et à son tronc droit.", undefined),
  f("arbre", "🌳", "Le bois de nèfles", "Le bois de nèfles pousse dans les forêts humides. Il donne un bois solide, utilisé pour la menuiserie.", undefined),
  f("arbre", "🌳", "Le petit natte", "Le petit natte est un arbre des forêts de La Réunion. Son bois dur servait pour la charpente des kaz.", undefined),
  f("arbre", "🌳", "Le mapou", "Le mapou est un arbre de La Réunion qui pousse dans les forêts humides. Ses feuilles rondes sentent bon.", undefined),
  f("arbre", "🌳", "Le manguier", "Le manguier donne de l'ombre et des mangues sucrées en fin d'année. On le plante près des kaz.", undefined),
  f("arbre", "🌳", "Le letchi", "Le letchi est un arbre qui donne des fruits rouges en fin d'année. La chair est blanche, juteuse et sucrée.", undefined),
  f("arbre", "🌳", "Le jacquier", "Le jacquier donne de très gros fruits, les jaques, qui poussent sur le tronc. On les mange en cari ou crus.", undefined),
  f("arbre", "🌳", "L'avocatier", "L'avocatier donne des avocats à peau verte ou noire. Il aime la chaleur et le soleil.", undefined),
  f("arbre", "🌳", "L'arbre à pain", "L'arbre à pain donne de gros fruits ronds qu'on cuit comme un légume. Il a de grandes feuilles découpées.", undefined),
  f("arbre", "🌳", "Le goyavier", "Le goyavier donne des petites goyaves rouges, très acides. Il pousse dans les Hauts et sur les pentes.", undefined),
  f("arbre", "🌳", "Le bois d'olive", "Le bois d'olive vit dans les forêts des Hauts. Son bois est dur et sa feuille est étroite.", undefined),
  f("arbre", "🌳", "Le cryptomeria", "Le cryptomeria est un grand conifère. Il a été planté dans les Hauts pour son bois.", undefined),
  f("arbre", "🌳", "Le camphrier", "Le camphrier a des feuilles qui sentent le camphre quand on les froisse. Il est planté dans les Hauts.", undefined),
  f("arbre", "🌳", "Le bois noir", "Le bois noir est un grand arbre utilisé autrefois pour la charpente. Son bois est lourd et solide.", undefined),
  f("arbre", "🌳", "L'eucalyptus", "L'eucalyptus est un grand arbre aux feuilles parfumées. Il pousse vite dans les Hauts.", undefined),
  f("arbre", "🌳", "Le tulipier du Gabon", "Le tulipier du Gabon se couvre de fleurs orange en forme de tulipe. On le voit au bord des routes.", undefined),
  // Fruits et épices
  f("fruit", "🔴", "Le letchi rouge", "Le letchi est un fruit rouge, à peau rugueuse. Sa chair blanche et juteuse est sucrée. Il est mûr de novembre à janvier.", undefined),
  f("fruit", "🥭", "La mangue", "La mangue mûrit en été austral, de décembre à février. Elle se mange mûre, ou verte en achards.", undefined),
  f("fruit", "🍍", "L'ananas Victoria", "L'ananas Victoria est un petit ananas très sucré. Il pousse dans l'est de l'île.", undefined),
  f("fruit", "🍌", "La banane", "La banane pousse en régime sur un bananier. On la mange crue, cuite ou en cari quand elle est verte.", undefined),
  f("fruit", "🍈", "La papaye", "La papaye a une chair orange et des petites graines noires. On mange aussi la papaye verte en salade.", undefined),
  f("fruit", "🍇", "Le fruit de la passion", "Le fruit de la passion, ou grenadille, a une peau violette ou jaune. Sa pulpe est acidulée et pleine de graines.", undefined),
  f("fruit", "🍈", "Le corossol", "Le corossol est un gros fruit vert hérissé. Sa chair blanche est douce et un peu acide.", undefined),
  f("fruit", "🍋", "Le citron galet", "Le citron galet est un petit citron rond, très parfumé. On en fait des jus et des rougails.", undefined),
  f("fruit", "🍅", "La tomate", "La tomate est un fruit rouge qu'on mange comme un légume. Elle sert à faire le rougail tomate.", undefined),
  f("fruit", "🍆", "La bringelle", "La bringelle, ou aubergine, est un légume violet. On la cuit en cari et en rougail.", undefined),
  f("fruit", "🥥", "La noix de coco", "La noix de coco contient de l'eau fraîche et une chair blanche. On la râpe pour la cuisine.", undefined),
  f("fruit", "🍊", "La mandarine", "La mandarine est un petit agrume doux. On en trouve sur les marchés à la saison fraîche.", undefined),
  f("fruit", "🍓", "La fraise", "La fraise de la Plaine-des-Palmistes est très sucrée. Elle pousse dans les Hauts.", undefined),
  f("fruit", "🍑", "Le jamalac", "Le jamalac, ou pomme rose, a une peau fine rose et une chair croquante. On le mange frais.", undefined),
  f("fruit", "🍐", "La goyave", "La goyave a une chair rose ou blanche parfumée, pleine de petites graines. On en fait de la confiture.", undefined),
  f("fruit", "🍒", "La framboise", "La framboise pousse dans les Hauts. Elle est fragile et s'abîme vite.", undefined),
  f("fruit", "☕", "Le café Bourbon pointu", "Le café Bourbon pointu est un café rare, cultivé à La Réunion. Ses petits grains ont un goût fin et doux.", undefined),
  f("fruit", "🍫", "La vanille Bourbon", "La vanille Bourbon est la gousse noire et parfumée d'une orchidée. Elle est préparée à la main.", undefined),
  f("fruit", "🌿", "La cannelle", "La cannelle est l'écorce roulée d'un arbre. Elle parfume les desserts et les tisanes.", undefined),
  f("fruit", "🌿", "Le poivre des îles", "Le poivre des îles est un poivre rouge ou noir cultivé dans l'île. Il relève les plats.", undefined),
  f("fruit", "🍯", "Le miel de letchi", "Le miel de letchi vient des abeilles qui butinent les fleurs de letchi en hiver. Il est doux et parfumé.", undefined),
  f("fruit", "🍬", "Le sucre de canne", "Le sucre de canne s'extrait du jus de canne dans les usines sucrières. Il fait la fierté de l'île depuis longtemps.", undefined),
  // Objets lontan
  f("objet", "🪘", "Le kayamb", "Le kayamb est un instrument de maloya. C'est un cadre plein de graines, couvert de fleurs de canne. On le secoue pour faire le rythme.", undefined),
  f("objet", "🥁", "Le roulèr", "Le roulèr est un grand tambour du maloya. On le chauffe au feu pour tendre la peau.", undefined),
  f("objet", "🎶", "Le bobre", "Le bobre est un arc musical avec une calebasse. Sa corde frappée donne un son profond.", undefined),
  f("objet", "🏠", "La kaz lontan", "La kaz lontan est la maison créole d'autrefois, en bois ou en paille. Elle a une varangue pour recevoir.", undefined),
  f("objet", "🪔", "La lampe tempête", "La lampe tempête éclairait les kaz avant l'électricité. Elle brûlait du pétrole et ne s'éteignait pas au vent.", undefined),
  f("objet", "🧺", "Le panier vacoa", "Le panier vacoa est tressé avec des feuilles de vacoa. On l'emporte au marché et au bord de mer.", undefined),
  f("objet", "👒", "Le chapeau de paille", "Le chapeau de paille protège du soleil dans les champs de canne et au bord de mer.", undefined),
  f("objet", "🍲", "La marmite", "La marmite est la grosse casserole du cari. On la pose sur le feu de bois ou le foyer.", undefined),
  f("objet", "🥣", "Le pilon", "Le pilon écrase les épices et le piment dans un mortier. On l'utilise pour le rougail.", undefined),
  f("objet", "🔥", "Le fourneau à bois", "Le fourneau à bois servait à cuire le cari et le riz. On l'allumait avec des branches de bois sec.", undefined),
  f("objet", "👡", "La savate", "La savate, ou tong, se glisse entre les orteils. À La Réunion, on la porte toute l'année, même pour courir !", undefined),
  f("objet", "🎒", "Le bertel", "Le bertel est le sac à dos en créole. Il se porte dans le dos et libère les mains pour marcher dans les Hauts.", undefined),
  f("objet", "🛏️", "Le lit de camp", "Le lit de camp était un lit simple et pliant. On le dépliait dans les kaz pour accueillir les invités.", undefined),
  f("objet", "🧹", "Le balai coco", "Le balai coco est fait de nervures de feuilles de cocotier. On balaie la cour avec.", undefined),
  f("objet", "🚂", "Le petit train", "Le petit train de La Réunion a roulé de 1882 à 1963. Il longeait la côte et transportait les voyageurs et le sucre.", undefined),
  f("objet", "💣", "Le canon du Barachois", "Les canons du Barachois, à Saint-Denis, regardent la mer. Ils faisaient partie des batteries qui défendaient l'île.", undefined),
  f("objet", "🪨", "La pierre du chemin", "La pierre du chemin est un caillou de basalte. Les anciens s'en servaient pour bâtir des murs et des soubassements.", undefined),
  f("objet", "🛶", "La pirogue", "La pirogue est un bateau étroit, creusé ou construit en bois. Les pêcheurs s'en servaient près des côtes.", undefined),
  f("objet", "🎣", "La canne à pêche", "La canne à pêche sert à pêcher dans les rivières et au bord de mer. On y accroche un fil et un hameçon.", undefined),
  f("objet", "🧂", "Le rougail", "Le rougail est une sauce pilée de tomates, de piment et d'oignon. Elle accompagne les caris.", undefined),
  f("objet", "🍛", "Le cari", "Le cari est un plat mijoté aux épices, servi avec du riz et des grains. C'est le plat de tous les jours.", undefined),
  f("objet", "🍚", "Le riz", "Le riz accompagne tous les repas. Il est cuit à la vapeur, souvent avec des grains et du rougail.", undefined),
  f("objet", "🌽", "Le maïs", "Le maïs se mange grillé ou en soupe. Il pousse vite dans les champs ensoleillés.", undefined),
  f("objet", "🥘", "Le bouchon", "Le bouchon est un petit raviolis vapeur à la viande. On le mange avec de la sauce piment.", undefined),
  f("objet", "🧁", "Le gâteau patate", "Le gâteau patate est un dessert de fête à base de patate douce. Il se déguste tiède.", undefined),
  f("objet", "🥤", "Le jus de canne", "Le jus de canne est pressé à la main ou à la machine. Il est sucré et rafraîchissant.", undefined),
  // Lieux
  f("lieu", "🌋", "Le Piton de la Fournaise", "Le Piton de la Fournaise est l'un des volcans les plus actifs du monde. Il culmine à 2 632 mètres et il entre souvent en éruption.", undefined),
  f("lieu", "⛰️", "Le Piton des Neiges", "Le Piton des Neiges est le point culminant de l'île, à 3 070 mètres. C'est un ancien volcan éteint.", undefined),
  f("lieu", "🏞️", "Le cirque de Mafate", "Le cirque de Mafate est un cirque sans route. On y arrive à pied ou en hélicoptère. Les habitants vivent dans des îlets.", undefined),
  f("lieu", "🏞️", "Le cirque de Salazie", "Le cirque de Salazie est verdoyant, avec de nombreuses cascades. On y cultive le chouchou et on y voit le Voile de la Mariée.", undefined),
  f("lieu", "🏞️", "Le cirque de Cilaos", "Le cirque de Cilaos est connu pour ses lentilles, ses vins et ses sources chaudes. La route a des centaines de virages.", undefined),
  f("lieu", "🏔️", "Le Maïdo", "Le Maïdo est un belvédère à 2 205 mètres qui domine le cirque de Mafate. Les nuages montent souvent le matin.", undefined),
  f("lieu", "🌊", "Le Souffleur", "Le Souffleur, à Saint-Leu, est un trou dans la roche où la mer s'engouffre. Elle jaillit en gerbes à chaque vague.", undefined),
  f("lieu", "🏖️", "La plage de l'Hermitage", "La plage de l'Hermitage est protégée par un récif. Son lagon est calme et peu profond.", undefined),
  f("lieu", "🌋", "Le Grand Brûlé", "Le Grand Brûlé est la zone de coulées de lave du volcan, jusqu'à la mer. La lave y forme de grandes dalles noires.", undefined),
  f("lieu", "💧", "La cascade Niagara", "La cascade Niagara, à Sainte-Suzanne, tombe de plus de trente mètres. Elle est entourée de forêt tropicale.", undefined),
  f("lieu", "🏝️", "Le Barachois", "Le Barachois, à Saint-Denis, est une promenade en bord de mer. Ses canons regardent l'océan.", undefined),
  f("lieu", "⛪", "Notre-Dame-des-Laves", "L'église Notre-Dame-des-Laves, à Sainte-Rose, est restée intacte quand la lave de 1977 l'a contournée.", undefined),
  f("lieu", "🏖️", "Le sable noir d'Étang-Salé", "La plage d'Étang-Salé est faite de sable noir, formé de roche volcanique broyée par la mer.", undefined),
  f("lieu", "🌲", "La forêt de Bélouve", "La forêt de Bélouve est une forêt humide de bois de couleurs, près de Salazie. On y voit des tamarins des Hauts.", undefined),
  f("objet", "🏠", "La varangue", "La varangue est la terrasse couverte de la kaz créole. Son toit est soutenu par des poteaux et elle protège du soleil et de la pluie.", undefined),
  f("objet", "🏠", "Le lambrequin", "Le lambrequin est une frise découpée, en bois ou en tôle, qui borde le toit et la varangue de la kaz créole.", undefined),
  f("objet", "🏠", "La case pavillon", "La case pavillon est une grande case créole à toit à quatre pentes assez élevé. C'était une maison de gens aisés.", undefined),
  f("objet", "🏠", "Le guétali", "Le guétali est un petit kiosque ouvert d'où l'on pouvait regarder dehors sans être vu, dans l'ancienne société créole.", undefined),
  f("lieu", "🕌", "La mosquée Noor-e-Islam", "La mosquée Noor-e-Islam, à Saint-Denis, a été inaugurée en 1905. C'est la plus ancienne mosquée de France.", undefined),
  f("lieu", "⛪", "Notre-Dame-de-la-Délivrance", "Cette église de Saint-Denis a été bâtie entre 1893 et 1897. Sa façade est colorée, de style gothique toscan.", undefined),
  f("lieu", "🛕", "Le temple tamoul", "Le temple tamoul se reconnaît à son gopuram, une haute porte couverte de statues colorées. À Saint-Denis, le temple Kalikambal a été restauré par des artisans venus d'Inde.", undefined),
  f("lieu", "🏯", "La pagode chinoise", "Les pagodes de Saint-Denis et de Saint-Pierre accueillent la communauté chinoise. On y honore notamment Guan Di.", undefined),
];

export const N_BIBLIOTHEQUE = BIBLIOTHEQUE.length;
const PAR_ID = new Map(BIBLIOTHEQUE.map((x) => [x.id, x]));
export const ficheParId = (id: string) => PAR_ID.get(id);

/** Taille réelle d'une espèce en centimètres, si elle est connue. */
export function tailleReelle(id: string): number | undefined { return PAR_ID.get(id)?.cm; }

/** Largeur de dessin d'un animal rapportée à celle du coureur (1,70 m) : l'échelle suit la taille réelle, un peu gonflée pour rester visible. */
export function echelleAnimal(cm: number, base = 1): number {
  const ratio = Math.max(0.05, cm / 170);
  return base * Math.max(0.16, Math.min(1.2, Math.pow(ratio, 0.7)));
}

/** Choisit une fiche qu'on n'a pas encore ramassée (sinon n'importe laquelle), en préférant les catégories demandées. */
export function ficheAuHasard(rnd: () => number, vues: ReadonlySet<string>, cats?: CatFiche[]): Fiche {
  const pool = cats && cats.length ? BIBLIOTHEQUE.filter((x) => cats.includes(x.cat)) : BIBLIOTHEQUE;
  const neuves = pool.filter((x) => !vues.has(x.id));
  const liste = neuves.length ? neuves : pool;
  return liste[Math.floor(rnd() * liste.length)];
}

/** Vraies illustrations Kwélafé des fiches (fichiers du site) : à défaut, la fiche garde son emoji. */
const ILLU: Record<string, string> = {"Le zoizo blan": "/jeux/gardiens/zoizoblan.webp", "Le zoizo vert": "/jeux/gardiens/zoizover.webp", "Le tuit-tuit": "/pictos/savoirs/tuit-tuit.webp", "Le papangue": "/pictos/savoirs/papangue.webp", "Le paille-en-queue": "/pictos/savoirs/paille-en-queue.webp", "Le pétrel de Barau": "/jeux/gardiens/barau.webp", "Le martin": "/jeux/gardiens/martin.webp", "Le cardinal": "/jeux/gardiens/cardinal.webp", "Le puffin tropical": "/jeux/gardiens/puffin.webp", "Le tec-tec": "/jeux/gardiens/tektek.webp", "Le tangue": "/jeux/gardiens/tang.webp", "Le gecko vert de Manapany": "/jeux/gardiens/manapany.webp", "Le petit molosse": "/jeux/gardiens/molosse.webp", "Le cerf de Java": "/jeux/gardiens/cerf.webp", "Le cabot": "/jeux/gardiens/cabot.webp", "La chevrette": "/jeux/gardiens/chevrette.webp", "La poule d'eau": "/jeux/gardiens/pouledeau.webp", "La tortue verte": "/pictos/savoirs/tortue-verte.webp", "Le dauphin": "/jeux/gardiens/dauphin.webp", "La baleine à bosse": "/jeux/gardiens/baleine.webp", "Le requin": "/jeux/gardiens/requin.webp", "Le poisson-perroquet": "/jeux/gardiens/perroquet.webp", "L'oursin": "/jeux/gardiens/oursin.webp", "La murène": "/jeux/gardiens/murene.webp", "Le bichique": "/jeux/gardiens/bishik.webp", "L'anguille": "/jeux/gardiens/zanguille.webp", "Le papillon": "/jeux/gardiens/papiyon.webp", "Le papillon La Pâture": "/jeux/gardiens/papiyon.webp", "La pieuvre": "/jeux/gardiens/zourite.webp", "La vanille": "/jeux/fruits/vanille.webp", "La vanille Bourbon": "/jeux/fruits/vanille.webp", "Le chouchou": "/jeux/fruits/chouchou.webp", "La canne à sucre": "/jeux/fruits/canne.webp", "Le piment": "/jeux/fruits/piment.webp", "Le combava": "/jeux/fruits/combava.webp", "Le letchi": "/jeux/fruits/letchi.webp", "Le letchi rouge": "/jeux/fruits/letchi.webp", "Le goyavier": "/jeux/fruits/goyavier.webp", "La mangue": "/jeux/fruits/mangue.webp", "L'ananas Victoria": "/jeux/fruits/ananas.webp", "La banane": "/jeux/fruits/banane.webp", "La papaye": "/jeux/fruits/papaye.webp", "La bringelle": "/jeux/fruits/bringelle.webp", "La noix de coco": "/jeux/fruits/coco.webp", "La mandarine": "/jeux/fruits/mandarine.webp", "Le jamalac": "/jeux/fruits/jamalac.webp", "La goyave": "/jeux/fruits/goyave.webp", "La marmite": "/jeux/lontan/obj-marmit.webp", "Le bertel": "/jeux/lontan/obj-bertel.webp", "La lampe tempête": "/jeux/lontan/obj-lanp.webp"};
const IMGS = new Map<string, HTMLImageElement | null>();
/** Illustration de la fiche : la vraie image Kwélafé si elle existe, sinon le dessin en code (null tant que l'image charge, ou si rien ne convient). */
export function imageFiche(fi: Fiche): { src: CanvasImageSource; w: number; h: number } | null {
  const u = ILLU[fi.nom];
  if (u) {
    if (typeof Image === "undefined") return null;
    let im = IMGS.get(fi.id);
    if (im === undefined) { im = new Image(); im.src = u; IMGS.set(fi.id, im); }
    return im && im.complete && im.naturalWidth > 0 ? { src: im, w: im.naturalWidth, h: im.naturalHeight } : null;
  }
  const d = dessinFiche(fi.nom, fi.cat);
  return d ? { src: d, w: d.width, h: d.height } : null;
}

const CLE = "kw-bibliotheque-pei";
export function lireCollection(): Set<string> {
  try { const v = JSON.parse(localStorage.getItem(CLE) || "[]"); return new Set(Array.isArray(v) ? v.filter((x) => typeof x === "string" && PAR_ID.has(x)) : []); } catch { return new Set(); }
}
export function ecrireCollection(s: ReadonlySet<string>) { try { localStorage.setItem(CLE, JSON.stringify([...s])); } catch { /* rien */ } }
