// Atelier de cuisine péi : les fiches d'atelier (produits, technique, pourquoi) des spécialités de La Réunion.
// Les noms créoles suivent la graphie de l'Académie de La Réunion. À faire relire : « Kroket poulé » (nom proposé, la croquette est peu documentée).

export type Geste = "choisir" | "piler" | "melanger" | "couper" | "frire" | "mijoter" | "farcir";

export const PRODUITS: Record<string, { e: string; nom: string }> = {
  poisducap: { e: "🫘", nom: "Pois du Cap" }, oignon: { e: "🧅", nom: "Oignon" }, ciboule: { e: "🌱", nom: "Ciboule" },
  piman: { e: "🌶️", nom: "Piment" }, poulet: { e: "🍗", nom: "Poulet" }, thym: { e: "🌿", nom: "Thym" }, ail: { e: "🧄", nom: "Ail" },
  gingembre: { e: "🫚", nom: "Gingembre" }, safran: { e: "🟡", nom: "Safran péi" }, tomate: { e: "🍅", nom: "Tomate" },
  saucisse: { e: "🌭", nom: "Saucisse" }, chou: { e: "🥬", nom: "Chou" }, carotte: { e: "🥕", nom: "Carotte" }, haricot: { e: "🫛", nom: "Haricots verts" },
  farine: { e: "🌾", nom: "Farine" }, oeuf: { e: "🥚", nom: "Œuf" }, levure: { e: "🧁", nom: "Levure" }, miel: { e: "🍯", nom: "Miel" },
  vanille: { e: "🌼", nom: "Vanille" }, brick: { e: "🫓", nom: "Feuille de brick" }, viande: { e: "🥩", nom: "Viande hachée" }, chapelure: { e: "🍞", nom: "Chapelure" },
  persil: { e: "☘️", nom: "Persil" }, porc: { e: "🐖", nom: "Porc" }, huile: { e: "🫙", nom: "Huile" },
  // intrus
  fromage: { e: "🧀", nom: "Fromage" }, chocolat: { e: "🍫", nom: "Chocolat" }, lait: { e: "🥛", nom: "Lait" }, pomme: { e: "🍎", nom: "Pomme" },
  creme: { e: "🍦", nom: "Crème glacée" }, bonbon: { e: "🍬", nom: "Bonbons" }, pates: { e: "🍝", nom: "Pâtes" }, banane: { e: "🍌", nom: "Banane" },
};

export type Etape = { g: Geste; titre: string; pq: string };
export type Atelier = {
  id: string; nom: string; fr: string; e: string; accroche: string;
  produits: string[]; intrus: string[]; technique: string[]; etapes: Etape[];
  savoir: { titre: string; texte: string };
};

export const ATELIERS: Atelier[] = [
  {
    id: "bonbon-piman", nom: "Bonbon piman", fr: "Beignet de pois du Cap pimenté", e: "🌶️", accroche: "La bouchée du marché : croustillante dehors, tendre dedans.",
    produits: ["poisducap", "oignon", "ciboule", "piman"], intrus: ["chocolat", "pomme", "creme", "bonbon"],
    technique: ["Les pois du Cap trempent longtemps dans l'eau.", "On les écrase, puis on mêle oignon, ciboule et piment.", "On frit de petites boules dans l'huile chaude."],
    etapes: [
      { g: "choisir", titre: "Les bons produits", pq: "Le pois du Cap est la base du bonbon piment : il donne une pâte épaisse et goûteuse." },
      { g: "piler", titre: "Écrase les pois", pq: "Des pois bien trempés s'écrasent facilement. Plus la pâte est fine, plus la boule tient à la cuisson." },
      { g: "melanger", titre: "Mélange la pâte", pq: "Oignon, ciboule et piment hachés menu se répartissent dans toute la pâte : chaque bouchée a du goût." },
      { g: "frire", titre: "Sors au doré", pq: "Une huile bien chaude saisit l'extérieur : la boule dore et reste moelleuse dedans." },
    ],
    savoir: { titre: "Le bonbon piment", texte: "Le bonbon piment est un beignet salé fait avec des pois du Cap, de l'oignon, de la ciboule et du piment. On le mange chaud, souvent en bouchée de marché ou d'apéritif." },
  },
  {
    id: "samoussa", nom: "Samoussa", fr: "Samoussa", e: "🥟", accroche: "Venu d'Inde, devenu bouchée de fête dans toute l'île.",
    produits: ["viande", "oignon", "ciboule", "piman", "brick"], intrus: ["chocolat", "banane", "creme", "pomme"],
    technique: ["On prépare une farce bien assaisonnée.", "On plie la feuille de brick en triangle, bien fermée.", "On frit jusqu'au doré, sans que la farce s'échappe."],
    etapes: [
      { g: "choisir", titre: "Les bons produits", pq: "La farce de viande, d'oignon et de ciboule est relevée au piment. La feuille de brick fait le croustillant." },
      { g: "couper", titre: "Coupe menu", pq: "Oignon et ciboule coupés fin cuisent vite et ne percent pas la feuille." },
      { g: "farcir", titre: "Garnis les feuilles", pq: "Une petite cuillère par feuille suffit : trop de farce fait éclater le triangle à la friture." },
      { g: "frire", titre: "Sors au doré", pq: "Le samoussa bien fermé dore en quelques minutes. Trop longtemps, il brûle." },
    ],
    savoir: { titre: "Le samoussa", texte: "Le samoussa est un petit triangle farci puis frit. Il est arrivé avec la cuisine indienne et se mange chaud, souvent avec une sauce pimentée." },
  },
  {
    id: "kroket", nom: "Kroket poulé", fr: "Croquette de poulet", e: "🍗", accroche: "Dorée dehors, parfumée dedans, avec les herbes du jardin.",
    produits: ["poulet", "oignon", "ail", "persil", "chapelure"], intrus: ["chocolat", "banane", "bonbon", "creme"],
    technique: ["On hache le poulet cuit avec oignon, ail et herbes.", "On façonne de petits rouleaux, puis on les passe dans la chapelure.", "On frit jusqu'à une jolie couleur dorée."],
    etapes: [
      { g: "choisir", titre: "Les bons produits", pq: "Le poulet donne le goût, les herbes du jardin le parfum, la chapelure le croustillant." },
      { g: "couper", titre: "Hache menu", pq: "Des morceaux très petits se lient bien entre eux : la croquette ne s'émiette pas." },
      { g: "melanger", titre: "Mélange le hachis", pq: "Bien mélanger répartit l'ail, l'oignon et les herbes dans toute la croquette." },
      { g: "frire", titre: "Sors au doré", pq: "La chapelure dore vite : on sort la croquette dès que la couleur est belle." },
    ],
    savoir: { titre: "La croquette de poulet", texte: "Dans les snacks de l'île, la croquette de poulet est une bouchée panée et frite. Cette fiche montre la technique classique de la croquette avec des aromates péi." },
  },
  {
    id: "piman-farsi", nom: "Piman farsi", fr: "Piment farci", e: "🫑", accroche: "Un gros piment doux, une farce fine, un beignet à croquer.",
    produits: ["piman", "viande", "oignon", "ciboule"], intrus: ["chocolat", "pomme", "creme", "bonbon"],
    technique: ["On ouvre le piment et on le vide de ses graines.", "On remplit avec une farce d'oignon, de ciboule et de viande.", "On frit doucement jusqu'au doré."],
    etapes: [
      { g: "choisir", titre: "Les bons produits", pq: "Un piment doux et charnu se farcit bien. La farce est assaisonnée d'oignon et de ciboule." },
      { g: "couper", titre: "Ouvre les piments", pq: "On retire graines et membranes : c'est là que se cache le plus de force. Le piment devient plus doux." },
      { g: "farcir", titre: "Remplis chaque piment", pq: "Une farce bien tassée mais sans excès : le piment se referme et garde sa forme." },
      { g: "frire", titre: "Sors au doré", pq: "À feu moyen, la farce chauffe jusqu'au cœur pendant que l'extérieur dore." },
    ],
    savoir: { titre: "Le piment farci", texte: "Les graines et surtout les membranes blanches contiennent la chaleur du piment. Les retirer rend le piment farci beaucoup plus doux." },
  },
  {
    id: "bonbon-dimiel", nom: "Bonbon dimiel", fr: "Beignet au miel", e: "🍯", accroche: "Le beignet doux nappé de miel péi.",
    produits: ["farine", "oeuf", "levure", "miel", "vanille"], intrus: ["fromage", "piman", "oignon", "pates"],
    technique: ["On prépare une pâte souple avec farine, œuf et levure.", "On laisse la levure faire gonfler la pâte.", "On frit, puis on nappe de miel."],
    etapes: [
      { g: "choisir", titre: "Les bons produits", pq: "Farine, œuf et levure font la pâte. Le miel et la vanille de l'île la parfument." },
      { g: "melanger", titre: "Mélange la pâte", pq: "On mélange jusqu'à une pâte lisse, sans grumeaux : les beignets gonflent mieux." },
      { g: "frire", titre: "Sors au doré", pq: "La levure fait gonfler le beignet dans l'huile chaude. Doré clair, il reste moelleux." },
      { g: "farcir", titre: "Nappe de miel", pq: "Le miel se pose sur le beignet encore chaud : il glisse et colle bien." },
    ],
    savoir: { titre: "La vanille et le miel", texte: "La vanille de La Réunion est une vanille bourbon, cultivée à la main. Avec le miel de l'île, elle parfume les gourmandises sucrées." },
  },
  {
    id: "kari-poule", nom: "Kari poulé", fr: "Cari de poulet", e: "🍛", accroche: "Le plat du dimanche, mijoté avec le safran péi.",
    produits: ["poulet", "oignon", "ail", "gingembre", "safran", "thym"], intrus: ["chocolat", "lait", "pomme", "bonbon"],
    technique: ["On fait revenir poulet et oignon.", "On pile ail, gingembre et safran péi au kalou.", "On mijote doucement avec le thym."],
    etapes: [
      { g: "choisir", titre: "Les bons produits", pq: "Le safran péi, c'est le curcuma : il donne la couleur jaune et un goût doux." },
      { g: "couper", titre: "Coupe les aromates", pq: "Des morceaux réguliers cuisent en même temps : rien ne reste cru, rien ne brûle." },
      { g: "piler", titre: "Pile ail, gingembre, safran", pq: "Piler au kalou libère les parfums mieux qu'un couteau : le cari sera plus aromatique." },
      { g: "mijoter", titre: "Garde le feu doux", pq: "Un feu doux attendrit le poulet sans l'assécher et laisse la sauce épaissir." },
    ],
    savoir: { titre: "Le safran péi", texte: "Le safran péi n'est pas le vrai safran : c'est le curcuma, une racine qui colore les caris en jaune. On le pile avec l'ail et le gingembre." },
  },
  {
    id: "rougay-sosis", nom: "Rougay sosis", fr: "Rougail saucisses", e: "🌭", accroche: "Le rougail le plus célèbre de l'île.",
    produits: ["saucisse", "oignon", "tomate", "ail", "thym", "piman"], intrus: ["chocolat", "banane", "creme", "pomme"],
    technique: ["On coupe les saucisses en rondelles et on les fait dorer.", "On ajoute oignon, ail, thym et piment.", "On laisse mijoter avec les tomates."],
    etapes: [
      { g: "choisir", titre: "Les bons produits", pq: "Saucisses fumées, tomates et oignons : la base du rougail. Thym, ail et piment le relèvent." },
      { g: "couper", titre: "Coupe en rondelles", pq: "Les rondelles dorent de tous les côtés et donnent plus de goût à la sauce." },
      { g: "frire", titre: "Fais dorer", pq: "Dorer les saucisses d'abord concentre leur goût fumé dans la poêle." },
      { g: "mijoter", titre: "Garde le feu doux", pq: "Les tomates fondent à feu doux et lient la sauce autour des saucisses." },
    ],
    savoir: { titre: "Le rougail saucisses", texte: "Le rougail saucisses est un plat emblématique de l'île : saucisses fumées mijotées avec tomates, oignons, ail et piment, servies avec du riz." },
  },
  {
    id: "rougay-tomat", nom: "Rougay tomat", fr: "Rougail tomate", e: "🍅", accroche: "Le piment pilé de tous les repas.",
    produits: ["tomate", "oignon", "piman", "gingembre", "ciboule"], intrus: ["chocolat", "banane", "creme", "bonbon"],
    technique: ["On coupe tomates et oignon en petits morceaux.", "On pile piment et gingembre au kalou.", "On mélange le tout, cru, avec un filet d'huile."],
    etapes: [
      { g: "choisir", titre: "Les bons produits", pq: "Le rougail tomate est cru : tout repose sur des tomates fraîches et bien mûres." },
      { g: "couper", titre: "Coupe menu", pq: "Plus c'est petit, mieux les saveurs se mélangent." },
      { g: "piler", titre: "Pile piment et gingembre", pq: "Le kalou écrase le piment et le gingembre : le jus parfume tout le rougail." },
      { g: "melanger", titre: "Mélange", pq: "On mélange doucement pour garder les morceaux de tomate entiers." },
    ],
    savoir: { titre: "Le rougail tomate", texte: "Le rougail tomate accompagne le riz et les grains. On le pile au kalou, et le piment se dose selon les goûts de la maison." },
  },
  {
    id: "achar-legim", nom: "Achar légim", fr: "Achards de légumes", e: "🥬", accroche: "Légumes croquants, curcuma et piment : le condiment des fêtes.",
    produits: ["chou", "carotte", "haricot", "piman", "safran", "ail"], intrus: ["chocolat", "bonbon", "creme", "lait"],
    technique: ["On coupe les légumes en petits bâtonnets.", "On les passe quelques instants à l'eau chaude.", "On les mélange avec ail, piment et safran péi."],
    etapes: [
      { g: "choisir", titre: "Les bons produits", pq: "Chou, carotte et haricots verts : les légumes croquants. Le safran péi colore tout en jaune." },
      { g: "couper", titre: "Coupe en bâtonnets", pq: "Des bâtonnets de même taille gardent le même croquant à la cuisson." },
      { g: "mijoter", titre: "Cuis à peine", pq: "Un passage bref à l'eau chaude garde les légumes croquants et vifs." },
      { g: "melanger", titre: "Mélange l'assaisonnement", pq: "Ail, piment et safran enrobent chaque légume : l'achard se conserve et se parfume." },
    ],
    savoir: { titre: "Les achards", texte: "Les achards sont des légumes assaisonnés au safran péi, à l'ail et au piment. Ils accompagnent les caris et les rougails, surtout les jours de fête." },
  },
  {
    id: "bouchon", nom: "Boushon", fr: "Bouchon à la vapeur", e: "🥠", accroche: "La petite bouchée vapeur des repas de fête.",
    produits: ["porc", "oignon", "ciboule", "gingembre", "ail"], intrus: ["chocolat", "banane", "creme", "pomme"],
    technique: ["On hache viande, oignon et aromates.", "On enferme la farce dans une petite pâte.", "On cuit doucement à la vapeur."],
    etapes: [
      { g: "choisir", titre: "Les bons produits", pq: "Une farce de viande parfumée au gingembre, à l'ail et à la ciboule." },
      { g: "couper", titre: "Hache menu", pq: "Une farce fine garnit bien la pâte et cuit de façon régulière." },
      { g: "farcir", titre: "Garnis les pâtes", pq: "Une petite cuillère de farce : la pâte se ferme sans se déchirer." },
      { g: "mijoter", titre: "Cuis à la vapeur", pq: "La vapeur cuit en douceur : la pâte reste souple et la farce juteuse." },
    ],
    savoir: { titre: "Les bouchons", texte: "Les bouchons sont de petites bouchées farcies cuites à la vapeur. Ils viennent de la cuisine chinoise de l'île, qui fait partie de la table créole." },
  },
];

export const NB_ATELIERS = ATELIERS.length;
