// Apiculteur péi : le moteur de simulation (aucun dessin ici, tout est testable sans écran).
// Les chiffres du jeu sont inspirés de la vraie apiculture et des sources de La Réunion : miellées (forêt toute l'année, baies roses de mars à mai,
// letchi en août et septembre), miel mûr sous 18 % d'eau, essaimage, loque américaine déclarée, cyclones, fourmis, transhumance.
// Les prix et les durées sont ceux du jeu (accélérés) : ils ne sont pas des prix réels.
export type IdLieu = "hauts" | "baies" | "letchi";
export type TypeMiel = "foret" | "baies" | "letchi" | "tan";
export type Meteo = "soleil" | "nuageux" | "pluie";

export const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const JM = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
export const ANNEE0 = 2027;
/** Le jeu commence le 1er mars de l'an 1 : la floraison des baies roses arrive. */
export function dateDe(jour: number) {
  let m = 2, an = ANNEE0, d = Math.max(0, Math.floor(jour));
  while (d >= JM[m]) { d -= JM[m]; m++; if (m === 12) { m = 0; an++; } }
  return { annee: an, mois: m, jour: d + 1, chaud: m >= 10 || m <= 3 };
}
export const libelleDate = (jour: number) => { const d = dateDe(jour); return `${d.jour} ${MOIS[d.mois]} ${d.annee}`; };

export const LIEUX: Record<IdLieu, { nom: string; court: string; desc: string; prix: number; emoji: string; cases: number }> = {
  hauts: { nom: "Rucher des Hauts", court: "Les Hauts", desc: "Forêt d'altitude : des fleurs variées toute l'année, mais peu de nectar à la fois. On peut y trouver du miel de tan rouge.", prix: 90, emoji: "🌲", cases: 8 },
  baies: { nom: "Rucher des baies roses", court: "Baies roses", desc: "Côte humide : les baies roses fleurissent de mars à mai, la grosse miellée de l'île.", prix: 0, emoji: "🌸", cases: 8 },
  letchi: { nom: "Verger de letchis", court: "Letchis", desc: "Les letchis fleurissent en août et septembre : un miel clair qui cristallise vite.", prix: 200, emoji: "🌳", cases: 8 },
};
export const IDS_LIEUX = Object.keys(LIEUX) as IdLieu[];

/** Ce que les fleurs offrent aux abeilles ce mois-ci : flux de nectar (0 à 1), miel produit, fleur du moment. */
export function flore(lieu: IdLieu, mois: number, annee: number): { flux: number; type: TypeMiel; fleur: string | null } {
  if (lieu === "baies") {
    if (mois >= 2 && mois <= 4) return { flux: annee % 3 === 1 ? 0.75 : 1.15, type: "baies", fleur: annee % 3 === 1 ? "Baies roses en fleurs (peu de nectar cette année : tenthrèdes)" : "Baies roses en fleurs" };
    if (mois >= 5 && mois <= 6) return { flux: 0.26, type: "foret", fleur: "Baies roses en fruits" };
    return { flux: 0.18, type: "foret", fleur: null };
  }
  if (lieu === "letchi") {
    if (mois === 7 || mois === 8) return { flux: 1.1, type: "letchi", fleur: "Letchis en fleurs" };
    return { flux: 0.2, type: "foret", fleur: null };
  }
  return { flux: 0.3, type: "foret", fleur: "Fleurs de forêt" };
}

export type Reine = { age: number; q: number; libre: boolean; fecondee: boolean };
export type Hausse = { kg: number; mat: number; src: Record<TypeMiel, number> };
export type Connu = { jour: number; pop: number; couv: number; corps: number; reine: "ok" | "absente" | "vieille" | "encagee"; royales: number; loque: number; fourmis: number; hausses: { kg: number; mat: number; hum: number }[]; vue: boolean; faim: boolean };
export type Colonie = {
  id: number; lieu: IdLieu; case_: number;
  etat: "vide" | "vive";
  reine: Reine | null; cagette: { jours: number; p: number } | null;
  pop: number; couv: number; corps: number;
  hausses: Hausse[];
  essaim: number; royales: number; orphJours: number; pondeuses: boolean;
  fourmis: number; kitJours: number; loque: number; loqueJours: number; teigne: number; faimJours: number;
  sangle: boolean; age: number; visite: number; stress: number; connu: Connu | null;
  /** varroas pour 100 abeilles (le vrai chiffre, caché), dernier comptage du joueur, jours de traitement restants. */
  acar: number; compte: { jour: number; v: number } | null; traite: number; coleo: number;
};
export type Lot = { id: number; type: TypeMiel; kg: number; hum: number; qual: number; ecume: boolean; jours: number; fermente: boolean };
export type Commande = { id: number; client: string; type: TypeMiel; pots: number; prix: number; qualMin: number; limite: number };
export type StockPots = { type: TypeMiel; nus: number; etiq: number; qual: number };
export type Evenement = { id: string; titre: string; texte: string; gravite: "bon" | "info" | "alerte"; fait?: string };

export type Etat = {
  jour: number; argent: number; reputation: number; vendu: number; gagne: number; meteo: Meteo; cyclone: { phase: 0 | 1 | 2 | 3; jours: number };
  colonies: Colonie[]; prochain: number; lieux: IdLieu[]; equip: Record<string, number>;
  recolte: { type: TypeMiel; kg: number; hum: number; qual: number }[];   // hausses récoltées, à désoperculer et extraire
  lots: Lot[]; pots: StockPots[]; commandes: Commande[]; prochaineCmd: number;
  faits: string[]; stats: Record<string, number>; etalSemaine: number; derniereVisiteJour: number; lotId: number;
};

export const ARTICLES: Record<string, { nom: string; ic: string; txt: string; prix: number[]; effet: string[] }> = {
  extracteur: { nom: "Extracteur", ic: "🌀", txt: "Combien de hausses tu extrais d'un coup.", prix: [0, 220, 600], effet: ["Manuel : 2 hausses", "Électrique : 4 hausses", "Professionnel : 8 hausses"] },
  maturateur: { nom: "Maturateur", ic: "🛢️", txt: "La cuve où le miel repose et décante.", prix: [0, 90, 200, 450], effet: ["30 kg", "60 kg", "120 kg", "250 kg"] },
  refracto: { nom: "Réfractomètre", ic: "🔬", txt: "Mesure l'eau du miel : plus de doute avant de récolter.", prix: [0, 60], effet: ["Pas encore", "Mesure l'humidité exacte"] },
  balance: { nom: "Balance de ruche", ic: "⚖️", txt: "Le poids de chaque ruche, en direct.", prix: [0, 150], effet: ["Pas encore", "Poids en direct"] },
  desh: { nom: "Déshumidificateur", ic: "💨", txt: "Sèche le miel trop humide dans la miellerie.", prix: [0, 180], effet: ["Pas encore", "Sèche le miel en maturation"] },
  aide: { nom: "Aide à la miellerie", ic: "🧑‍🍳", txt: "Un coup de main qui fait le travail à ta place, un peu moins bien.", prix: [0, 300, 650], effet: ["Seul", "Extrait et filtre seul", "Met aussi en pot et étiquette"] },
};
export const capExtracteur = (E: Etat) => [2, 4, 8][E.equip.extracteur || 0];
export const capMaturateur = (E: Etat) => [30, 60, 120, 250][E.equip.maturateur || 0];

export const PRIX_REVENTE: Record<TypeMiel, number> = { foret: 5, baies: 7, letchi: 8, tan: 14 };    // un pot de 250 g
export const PRIX_COOP: Record<TypeMiel, number> = { foret: 7, baies: 9, letchi: 11, tan: 16 };       // le kilo en vrac
export const NOM_MIEL: Record<TypeMiel, string> = { foret: "forêt", baies: "baies roses", letchi: "letchi", tan: "tan rouge" };
export const COULEUR_MIEL: Record<TypeMiel, string> = { foret: "#b9791f", baies: "#e3a13a", letchi: "#f7d27a", tan: "#a9a43a" };
export const ETIQ_MIEL: Record<TypeMiel, string> = { foret: "Forêt", baies: "Baies", letchi: "Letchi", tan: "Tan" };
export const COUT_POT = 0.4;
export const POTS_PAR_KG = 4;   // pots de 250 g
export const CAP_HAUSSE = 8;
export const CAP_CORPS = 9;
export const PRIX = { ruche: 60, hausse: 35, reine: 30, sirop: 6, kit: 12, sangle: 8, paquet: 90 };

export const TITRES: [number, string][] = [[0, "Apprenti apiculteur"], [30, "Apiculteur"], [120, "Miellier de l'île"], [400, "Maître miellier"], [1000, "Gardien des abeilles de l'île"]];
export const titreDe = (kg: number) => { let t = TITRES[0][1]; for (const [k, n] of TITRES) if (kg >= k) t = n; return t; };

// ---------------------------------------------------------------------------------------------------------------------------------
// Les faits du carnet (tirés des sources : DAAF Réunion, CARI, ADAR, Département, ITSAP, Purdue, etc.)
// ---------------------------------------------------------------------------------------------------------------------------------
export const FAITS_API: Record<string, { titre: string; texte: string }> = {
  cagette: { titre: "La cagette de la reine", texte: "La reine voyage dans une petite cage avec quelques ouvrières et du candi. On la glisse entre deux cadres : en mangeant le candi, les abeilles la libèrent en un ou deux jours, le temps de s'habituer à son odeur." },
  fumee: { titre: "La fumée de l'enfumoir", texte: "Un peu de fumée calme les abeilles : elles se mettent à manger du miel et deviennent plus douces. On enfume peu, jamais en colère." },
  reine: { titre: "Une seule reine", texte: "Dans une colonie il n'y a qu'une reine. En pleine saison elle peut pondre près de 2 000 œufs par jour." },
  couvain: { titre: "De l'œuf à l'abeille", texte: "Une ouvrière naît 21 jours après la ponte, la reine 16 jours, le faux-bourdon 24 jours. Le couvain est l'ensemble des œufs, des larves et des nymphes." },
  marquage: { titre: "La reine marquée", texte: "On marque la reine d'un point de peinture selon l'année de naissance : blanc (années finissant par 1 ou 6), jaune (2 ou 7), rouge (3 ou 8), vert (4 ou 9), bleu (0 ou 5). On la repère plus vite et on connaît son âge." },
  visite: { titre: "La visite de la ruche", texte: "Visiter, c'est vérifier le couvain, les réserves et la présence de la reine, puis tout noter. On ouvre vite, on enfume peu, on referme doucement." },
  essaimage: { titre: "L'essaimage", texte: "Quand la colonie est à l'étroit, les abeilles élèvent des cellules royales et l'ancienne reine part avec une partie des abeilles : c'est l'essaimage. Donner de la place avec une hausse aide à l'éviter." },
  division: { titre: "Diviser une colonie", texte: "À La Réunion, les essaims sont le plus souvent créés à partir d'un essaim déjà existant. On sépare quelques cadres de couvain et d'abeilles dans une nouvelle ruche : elle élèvera sa propre reine." },
  hausse: { titre: "La hausse", texte: "La hausse est une boîte posée au-dessus du corps de ruche. Les abeilles y stockent le miel que l'apiculteur récolte, sans toucher au couvain." },
  mur: { titre: "Un miel mûr", texte: "Le miel est mûr quand les alvéoles sont fermées par la cire (opercules) au moins aux trois quarts et que son eau est sous 18 %. Trop tôt, il fermente." },
  refracto: { titre: "Le réfractomètre", texte: "Cet instrument mesure la teneur en eau du miel. Au-delà de 18 %, le miel risque de fermenter. Sous les tropiques, chauds et humides, c'est un vrai défi." },
  desoperculer: { titre: "Désoperculer", texte: "Avant l'extraction, on retire l'opercule de cire au couteau. Cette cire se récupère : on la fond pour faire des bougies ou du baume." },
  extracteur: { titre: "L'extracteur", texte: "L'extracteur fait tourner les cadres : par la force centrifuge, le miel sort des alvéoles sans abîmer le rayon, que les abeilles réutilisent." },
  decanter: { titre: "Filtrer et décanter", texte: "Après l'extraction, on filtre le miel et on le laisse reposer quelques jours en maturateur : les bulles et les débris de cire remontent, on les écume." },
  fluide: { titre: "Chaud, le miel coule mieux", texte: "En passant de 20 à 32 °C, le miel devient environ quatre fois plus fluide : c'est plus facile à filtrer et à mettre en pot." },
  pots: { titre: "Des pots propres et secs", texte: "Les pots doivent être propres et secs. Le miel ne doit contenir ni morceaux de cire, ni pattes d'abeilles, ni fourmis. Il absorbe l'humidité : on ferme bien le couvercle." },
  forêt: { titre: "Le miel de forêt", texte: "Le miel de forêt est un miel « toutes fleurs » récolté dans les zones boisées d'altitude. Son goût change selon la zone et les fleurs du moment." },
  baies: { titre: "Le miel de baies roses", texte: "Le faux poivrier, appelé baie rose, fleurit de mars à mai. Son miel est légèrement poivré, avec une note de réglisse, et contient en moyenne 17,4 % d'eau. L'arbre est considéré comme une plante envahissante, mais les abeilles l'adorent." },
  letchi: { titre: "Le miel de letchi", texte: "Les letchis fleurissent en août et septembre. Leur miel est riche en glucose : il cristallise vite et on le trouve souvent finement cristallisé." },
  tan: { titre: "Le miel de tan rouge", texte: "Le tan rouge est un arbre endémique de La Réunion. Son miel aux reflets verts est présenté comme unique au monde : très rare, donc très recherché." },
  transhumance: { titre: "La transhumance", texte: "La transhumance consiste à déplacer les ruches pour suivre les floraisons. Elle offre aux abeilles une ressource toute l'année et donne plusieurs récoltes." },
  filiere: { titre: "Les apiculteurs de l'île", texte: "En 2020, 691 apiculteurs déclaraient 20 807 colonies réparties dans 1 241 ruchers à La Réunion. Plus de la moitié ont plus de 50 ans." },
  rendement: { titre: "Combien de miel par ruche ?", texte: "En 2020, un apiculteur professionnel réunionnais récoltait en moyenne autour de 12 kg de miel par ruche, un amateur autour de 6 kg. La production de l'île était estimée à environ 208 tonnes." },
  declaration: { titre: "Déclarer ses ruches", texte: "Chaque apiculteur doit déclarer ses ruches chaque année entre le 1er septembre et le 31 décembre. Un nouvel apiculteur déclare sa ruche dès qu'il l'obtient." },
  tenthrede: { titre: "Les tenthrèdes", texte: "Une petite guêpe, la tenthrède Cibdela janthina, a été introduite à La Réunion contre la vigne marronne. Elle s'est aussi attaquée aux feuilles de baies roses et des apiculteurs ont constaté de fortes baisses de récolte." },
  loque: { titre: "La loque américaine", texte: "C'est une maladie grave du couvain : opercules affaissés ou percés, couvain en mosaïque. À La Réunion elle est réglementée : on la déclare, on ne déplace pas les ruches suspectes et les colonies atteintes peuvent être détruites par le feu pour protéger les autres ruchers." },
  cyclone: { titre: "Les cyclones et les ruches", texte: "Les cyclones, comme celui de 1948, ont fait chuter le nombre de colonies de l'île. Avant l'alerte rouge, on cale les toits et on sangle les ruches, ou on les met à l'abri du vent." },
  fourmis: { titre: "Les fourmis", texte: "Les fourmis pillent les ruches. On pose les pieds de la ruche dans des coupelles d'eau ou d'huile et on coupe les herbes autour pour qu'elles ne passent pas." },
  nourrir: { titre: "Nourrir la colonie", texte: "Quand les fleurs manquent, on donne du sirop de sucre ou du candi pour éviter la famine. Jamais avec les hausses en place : le sucre se retrouverait dans le miel." },
  pollen: { titre: "Le pollen et la pollinisation", texte: "Les abeilles butinent le nectar (le sucre) et le pollen (les protéines). En passant de fleur en fleur, elles pollinisent les fruitiers, les letchis comme les légumes." },
  coop: { titre: "La coopérative", texte: "COOPEMIEL est la coopérative des apiculteurs de La Réunion : elle achète le miel de ses adhérents. C'est un débouché sûr, mais le prix du vrac est plus bas que la vente en pots." },
  aop: { titre: "Vers une AOP", texte: "Les apiculteurs et l'association ADAR travaillent à une appellation d'origine protégée pour les miels de La Réunion : baies roses, letchi et forêt." },
  reputation: { titre: "La confiance des clients", texte: "Un bon apiculteur vend un miel sans eau en trop, bien filtré, avec le bon nom de fleur sur le pot. C'est cela qui fait revenir les clients." },
  orpheline: { titre: "Une colonie orpheline", texte: "Sans reine, la colonie élève une nouvelle reine à partir d'œufs. Au bout de plusieurs semaines sans reine, des ouvrières se mettent à pondre : il devient presque impossible de faire accepter une nouvelle reine." },
  fusionreine: { titre: "Changer la reine", texte: "On remplace une reine trop âgée par une jeune reine fécondée. La colonie est d'abord rendue orpheline quelques jours, puis on glisse la nouvelle reine en cagette." },
  abeille: { titre: "Le corps de l'abeille", texte: "Trois parties : la tête (antennes, yeux, langue), le thorax (4 ailes, 6 pattes) et l'abdomen (cire, jabot, aiguillon). La pelote jaune sur la patte arrière, c'est du pollen." },
  castes: { titre: "Reine, ouvrière, faux-bourdon", texte: "La reine se développe en 16 jours, l'ouvrière en 21 et le faux-bourdon en 24. La reine pond jusqu'à 2 000 œufs par jour en pleine saison, les ouvrières font tout le reste." },
  metiers: { titre: "Les métiers d'une ouvrière", texte: "Nettoyeuse, nourrice, bâtisseuse puis butineuse : l'ouvrière change de métier en vieillissant. Ces âges sont des repères, la colonie s'adapte à ses besoins." },
  ruche: { titre: "La ruche pièce par pièce", texte: "Du bas vers le haut : plancher, corps de ruche avec ses cadres, grille à reine, hausses, toit. Les pieds trempent dans des coupelles d'eau contre les fourmis." },
  coupe: { titre: "Le cadre en coupe", texte: "Au centre le couvain, autour le pollen, au-dessus et sur les bords le miel. Cette organisation en arc de cercle se retrouve sur presque tous les cadres." },
  nectar: { titre: "Du nectar au miel", texte: "Le nectar contient 70 à 80 % d'eau. Les abeilles l'échangent de bouche en bouche, y ajoutent des enzymes, puis ventilent jusqu'à environ 18 % d'eau avant de fermer l'alvéole." },
  danse: { titre: "La danse des abeilles", texte: "Une butineuse danse pour montrer où sont les fleurs : l'angle du trait frétillé donne la direction par rapport au soleil, sa durée donne la distance. Karl von Frisch a reçu le prix Nobel en 1973 pour cette découverte." },
  varroa: { titre: "Le varroa", texte: "Cet acarien rouge brun est arrivé à La Réunion en 2017. Il se reproduit dans le couvain fermé, surtout celui des faux-bourdons, et affaiblit les abeilles. Compter puis traiter hors miellée protège la colonie." },
  compte: { titre: "Compter les varroas", texte: "On lave environ 300 abeilles au sucre glace ou à l'alcool et on compte les varroas tombés. Au-delà d'environ 3 pour 100 abeilles, il est temps d'agir (repère à comparer aux conseils du GDS)." },
  traitement: { titre: "Traiter sans abîmer le miel", texte: "On traite quand les hausses sont retirées : le produit ne doit jamais se retrouver dans le miel. Thymol, acide oxalique et acide formique sont admis en apiculture biologique." },
  coleoptere: { titre: "Le petit coléoptère des ruches", texte: "Aethina tumida, brun-noir et de moins d'un centimètre, a été signalé à La Réunion en 2022. Ses larves abîment miel et rayons. Une colonie forte se défend mieux, et on le déclare toujours." },
  miel_rayon: { titre: "Le miel en rayon", texte: "Une partie du miel se vend encore dans son rayon de cire, découpé en morceaux réguliers avec un couteau propre." },
  miel_fleur: { titre: "Chaque fleur son miel", texte: "Selon les fleurs butinées, le miel change de goût et de couleur : letchi clair et délicat, baies roses doré, tan rouge vert olive, forêt très variable." },
  miel_humidite: { titre: "Le miel aime l'humidité", texte: "Le miel absorbe l'humidité de l'air : on le met en pot sans tarder et on ferme bien le couvercle." },
  quiz: { titre: "Apprendre en s'amusant", texte: "Les questions de l'Atlas n'ont ni minuteur ni punition. Une bonne réponse la première fois rapporte quelques pièces, une mauvaise réponse t'apprend simplement quelque chose." },
};

// ---------------------------------------------------------------------------------------------------------------------------------
// Création
// ---------------------------------------------------------------------------------------------------------------------------------
export function nouvelEtat(): Etat {
  const e: Etat = {
    jour: 0, argent: 220, reputation: 30, vendu: 0, gagne: 0, meteo: "soleil", cyclone: { phase: 0, jours: 0 },
    colonies: [], prochain: 1, lieux: ["baies"], equip: { extracteur: 0, maturateur: 0, refracto: 0, balance: 0, desh: 0, aide: 0 },
    recolte: [], lots: [], pots: [], commandes: [], prochaineCmd: 6,
    faits: [], stats: { recoltes: 0, pots: 0, ventes: 0, commandes: 0, visites: 0, essaims: 0, divisions: 0 }, etalSemaine: 0, derniereVisiteJour: 0, lotId: 1,
  };
  ajouterRuche(e, "baies", 0);
  return e;
}

export function ajouterRuche(E: Etat, lieu: IdLieu, case_: number): Colonie {
  const c: Colonie = {
    id: E.prochain++, lieu, case_, etat: "vide", reine: null, cagette: null, pop: 0, couv: 0, corps: 0, hausses: [], essaim: 0, royales: 0, orphJours: 0, pondeuses: false,
    fourmis: 0, kitJours: 0, loque: 0, loqueJours: 0, teigne: 0, faimJours: 0, sangle: false, age: 0, visite: -99, stress: 0, connu: null, acar: 0.6, compte: null, traite: 0, coleo: 0,
  };
  E.colonies.push(c); return c;
}
export const ruchesDe = (E: Etat, lieu: IdLieu) => E.colonies.filter((c) => c.lieu === lieu);
export const caseLibre = (E: Etat, lieu: IdLieu) => { const pris = new Set(ruchesDe(E, lieu).map((c) => c.case_)); for (let i = 0; i < LIEUX[lieu].cases; i++) if (!pris.has(i)) return i; return -1; };

/** Installer la reine avec ses abeilles dans la ruche (p = chance que les abeilles l'acceptent). */
export function installerEssaim(c: Colonie, p: number, q = 0.7 + Math.random() * 0.25) {
  c.etat = "vive"; c.pop = 13; c.couv = 4; c.corps = 2.2; c.reine = { age: 0, q, libre: false, fecondee: true }; c.cagette = { jours: 2, p };
  c.orphJours = 0; c.pondeuses = false; c.royales = 0; c.essaim = 0; c.age = 0; c.loque = 0; c.teigne = 0; c.fourmis = 0; c.acar = 0.6 + Math.random() * 0.8; c.compte = null; c.traite = 0; c.coleo = 0;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Lecture de l'état d'une colonie (ce que le joueur peut voir ou mesurer)
// ---------------------------------------------------------------------------------------------------------------------------------
export const qReine = (c: Colonie) => (c.reine ? c.reine.q * (c.reine.age > 720 ? 0.65 : c.reine.age > 500 ? 0.85 : 1) : 0);
export const humHausse = (h: Hausse, E: Etat, mois: number) => 16.5 + 5.5 * (1 - h.mat) + (dateDe(E.jour).chaud && E.meteo === "pluie" ? 0.7 : dateDe(E.jour).chaud ? 0.35 : 0) + (mois < 0 ? 0 : 0);
export const operculation = (h: Hausse) => Math.max(0, Math.min(1, (h.mat - 0.3) / 0.6));
export const pretHausse = (h: Hausse) => h.kg >= 2.5 && h.mat >= 0.75;
export const kgTotal = (c: Colonie) => c.corps + c.hausses.reduce((a, h) => a + h.kg, 0);
export const force = (c: Colonie) => Math.min(1, c.pop / 45);

export function photographier(c: Colonie, E: Etat, vue: boolean): Connu {
  const reine: Connu["reine"] = !c.reine ? "absente" : c.cagette ? "encagee" : c.reine.age > 540 ? "vieille" : "ok";
  const k: Connu = { jour: E.jour, pop: c.pop, couv: c.couv, corps: c.corps, reine, royales: c.royales, loque: c.loque > 0 ? 1 : 0, fourmis: c.fourmis, vue, faim: c.faimJours > 0,
    hausses: c.hausses.map((h) => ({ kg: h.kg, mat: h.mat, hum: humHausse(h, E, -1) })) };
  c.connu = k; return k;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Un jour qui passe
// ---------------------------------------------------------------------------------------------------------------------------------
export function typeDe(h: Hausse): TypeMiel {
  let best: TypeMiel = "foret", m = -1;
  (Object.keys(h.src) as TypeMiel[]).forEach((t) => { const v = h.src[t] * (t === "foret" ? 0.9 : 1); if (v > m) { m = v; best = t; } });
  return best;
}
const vide = (): Record<TypeMiel, number> => ({ foret: 0, baies: 0, letchi: 0, tan: 0 });

export function jourSuivant(E: Etat, rnd: () => number = Math.random): Evenement[] {
  const ev: Evenement[] = [];
  E.jour++;
  const d = dateDe(E.jour);
  // météo : elle change doucement d'un jour à l'autre
  const pPluie = d.chaud ? 0.3 : 0.16;
  const r = rnd();
  E.meteo = E.meteo === "pluie" ? (r < 0.5 ? "pluie" : r < 0.8 ? "nuageux" : "soleil") : r < pPluie ? "pluie" : r < pPluie + 0.25 ? "nuageux" : "soleil";
  // cyclones : saison chaude, de l'alerte jaune à l'alerte rouge
  const cy = E.cyclone;
  if (cy.phase === 0 && E.jour > 30 && (d.mois === 11 || d.mois <= 2) && rnd() < 0.0085) { cy.phase = 1; cy.jours = 2; ev.push({ id: "cy1", titre: "Pré-alerte cyclonique (jaune)", texte: "Un système tropical approche. Pense à sangler tes ruches avant l'alerte rouge : touche une ruche puis « Sangler ».", gravite: "alerte", fait: "cyclone" }); }
  else if (cy.phase > 0) {
    cy.jours--; E.meteo = "pluie";
    if (cy.jours <= 0) {
      if (cy.phase === 1) { cy.phase = 2; cy.jours = 1; ev.push({ id: "cy2", titre: "Alerte orange", texte: "Le cyclone se rapproche : dernière chance de sangler les ruches.", gravite: "alerte" }); }
      else if (cy.phase === 2) { cy.phase = 3; cy.jours = 1; ev.push({ id: "cy3", titre: "Alerte rouge : le cyclone passe", texte: "On reste à l'abri. Les ruches sanglées résistent beaucoup mieux.", gravite: "alerte" }); }
      else {
        cy.phase = 0; let perdues = 0, abimees = 0;
        for (const c of E.colonies) {
          if (c.etat === "vide") continue;
          const p = c.sangle ? 0.06 : 0.5;
          if (rnd() < p) { if (rnd() < (c.sangle ? 0.1 : 0.3)) { c.etat = "vide"; c.pop = 0; c.hausses = []; c.reine = null; c.cagette = null; perdues++; } else { c.pop *= 0.65; c.hausses.forEach((h) => (h.kg *= 0.75)); abimees++; } }
          c.sangle = false;
        }
        ev.push({ id: "cy4", titre: "Le cyclone s'éloigne", texte: perdues + abimees === 0 ? "Aucune ruche abîmée : le sanglage a payé !" : `${perdues} colonie${perdues > 1 ? "s" : ""} perdue${perdues > 1 ? "s" : ""}, ${abimees} abîmée${abimees > 1 ? "s" : ""}. Les ruches non sanglées souffrent le plus.`, gravite: perdues ? "alerte" : "info" });
      }
    }
  }
  const mF = E.cyclone.phase >= 2 ? 0 : E.meteo === "soleil" ? 1 : E.meteo === "nuageux" ? 0.7 : 0.22;
  const nectarEnLieu: Record<string, { flux: number; type: TypeMiel }> = {};
  for (const l of IDS_LIEUX) { const f = flore(l, d.mois, d.annee); nectarEnLieu[l] = { flux: f.flux, type: f.type }; }
  const aide = E.equip.aide || 0;

  for (const c of E.colonies) {
    if (c.etat === "vide") continue;
    c.age++; c.stress = Math.max(0, c.stress - 0.5);
    const { flux, type } = nectarEnLieu[c.lieu];
    // la reine en cagette est libérée par les abeilles
    if (c.cagette) {
      c.cagette.jours--;
      if (c.cagette.jours <= 0) {
        if (rnd() < c.cagette.p) { if (c.reine) c.reine.libre = true; ev.push({ id: "reine" + c.id, titre: "La reine est acceptée", texte: "Les abeilles ont libéré la reine : elle commence à pondre.", gravite: "bon", fait: "reine" }); }
        else { c.reine = null; ev.push({ id: "rej" + c.id, titre: "Reine refusée", texte: "Les abeilles n'ont pas accepté la reine. Il faut en introduire une autre, plus doucement.", gravite: "alerte", fait: "orpheline" }); }
        c.cagette = null;
      }
    }
    // reine : âge, orpheline, nouvelle reine élevée par la colonie
    if (c.reine) { c.reine.age++; c.orphJours = 0; c.pondeuses = false; }
    else {
      c.orphJours++;
      if (c.orphJours === 3 && c.couv > 0.5 && c.royales < 2) c.royales = 2;
      if (c.orphJours === 18 && c.royales > 0) { c.reine = { age: 0, q: 0.45 + rnd() * 0.45, libre: true, fecondee: rnd() < 0.82 }; c.royales = 0; ev.push({ id: "nr" + c.id, titre: "Une nouvelle reine est née", texte: "Une colonie sans reine en élève une à partir d'un œuf. Cette jeune reine ponde déjà.", gravite: "bon" }); }
      if (c.orphJours === 32 && !c.reine) { c.pondeuses = true; ev.push({ id: "pond" + c.id, titre: "Ouvrières pondeuses", texte: "Trop longtemps sans reine : des ouvrières pondent. Il sera très difficile de faire accepter une reine.", gravite: "alerte", fait: "orpheline" }); }
    }
    // couvain et population
    const q = qReine(c), libre = !!c.reine && c.reine.libre && c.reine.fecondee;
    const emerge = c.couv / 21;
    let ponte = 0;
    if (libre) {
      const capCouv = 10 + 22 * Math.min(1, c.pop / 26);
      ponte = Math.min(1.9 * q, Math.max(0, capCouv - c.couv + emerge), Math.max(0.5, c.pop * 0.2));
      if (c.corps < 0.1 && flux * mF < 0.25) ponte *= 0.3;
      else if (flux < 0.3) ponte *= d.chaud ? 0.85 : 0.65;
      if (c.essaim > 0.6) ponte *= 0.8;
      if (c.loque) ponte *= 0.8;
    } else if (c.pondeuses) ponte = 0.12;
    c.couv = Math.max(0, c.couv + ponte - emerge);
    c.pop = Math.max(0, c.pop + emerge - c.pop / 36);
    // butinage
    const butin = c.pop * 0.33 / (1 + c.stress * 0.5);
    const nectar = butin * flux * mF * 0.055;
    const conso = c.pop * 0.0013 + c.couv * 0.001;
    let reste = nectar - conso;
    const hVide = c.hausses.filter((h) => h.kg < CAP_HAUSSE - 0.01);
    if (reste > 0) {
      const versHausse = hVide.length && c.corps >= 2.5 ? reste * (c.corps >= CAP_CORPS - 0.3 ? 1 : 0.6) : 0;
      let recu = versHausse;
      for (const h of hVide) { const place = CAP_HAUSSE - h.kg, ajout = Math.min(place, recu); if (ajout <= 0) continue; h.mat = h.mat * (h.kg / (h.kg + ajout)) ; h.kg += ajout; h.src[type] += ajout; recu -= ajout; }
      let corps = reste - (versHausse - recu);
      const place = CAP_CORPS - c.corps; if (corps > place) { const trop = corps - place; corps = place; if (!hVide.length || trop > 0.02) c.essaim += 0; }
      c.corps += corps; c.faimJours = 0;
    } else {
      c.corps += reste;
      if (c.corps < 0) {
        // on mange d'abord dans les hausses, jamais le miel récolté : on regarde la faim
        c.corps = 0; c.faimJours++;
        if (c.faimJours > 3) c.pop *= 0.975;
        if (c.faimJours === 4 && c.pop > 1) ev.push({ id: "faim" + c.id, titre: "Une colonie a faim", texte: "Il n'y a plus de réserves et presque pas de fleurs. Nourris la colonie avec du sirop (sans hausse en place).", gravite: "alerte", fait: "nourrir" });
      } else c.faimJours = 0;
    }
    // maturation du miel dans les hausses : les abeilles ventilent, l'eau s'évapore, la cire ferme les alvéoles
    for (const h of c.hausses) if (h.kg > 0) h.mat = Math.min(1, h.mat + 0.045 * (E.meteo === "pluie" ? 0.55 : 1) * (c.pop > 14 ? 1 : 0.55));
    // essaimage : à l'étroit en pleine miellée
    const espace = (CAP_CORPS - c.corps) + c.hausses.reduce((a, h) => a + (CAP_HAUSSE - h.kg), 0);
    if (c.pop > 32 && espace < 2.5 && flux > 0.2) c.essaim += 0.045 + (c.reine && c.reine.age > 400 ? 0.015 : 0);
    else c.essaim = Math.max(0, c.essaim - 0.03);
    if (c.essaim > 0.5 && c.royales < 2 && c.reine) c.royales = 2 + Math.floor(rnd() * 3);
    if (c.essaim >= 1 && c.reine) {
      c.pop *= 0.55; c.reine = null; c.cagette = null; c.essaim = 0; c.royales = 3; c.orphJours = 1; E.stats.essaims++;
      ev.push({ id: "ess" + c.id, titre: "Un essaim est parti !", texte: "La colonie était à l'étroit : la reine est partie avec la moitié des abeilles. Une nouvelle reine va naître.", gravite: "alerte", fait: "essaimage" });
    }
    // fourmis
    if (d.chaud && c.kitJours <= 0 && c.pop < 28) c.fourmis = Math.min(1.2, c.fourmis + 0.008 + rnd() * 0.02); else c.fourmis = Math.max(0, c.fourmis - 0.06);
    if (c.kitJours > 0) c.kitJours--;
    if (c.fourmis > 0.8) c.pop *= 0.992;
    if (c.fourmis > 0.85 && Math.floor(c.fourmis * 100) % 7 === 0) ev.push({ id: "fo" + c.id + E.jour, titre: "Des fourmis attaquent une ruche", texte: "Pose des coupelles aux pieds de la ruche : les fourmis ne traverseront plus.", gravite: "alerte", fait: "fourmis" });
    // varroa : il se cache dans le couvain, donc il progresse surtout quand la reine pond beaucoup ; le traitement le fait chuter
    if (c.traite > 0) { c.traite--; c.acar = Math.max(0, c.acar * 0.86 - 0.05); }
    else c.acar = Math.min(60, c.acar * (1 + 0.012 + Math.min(0.03, c.couv / 900)) + 0.004);
    if (c.acar > 3) c.pop *= 1 - Math.min(0.012, (c.acar - 3) / 3000);
    if (c.acar > 9 && c.stress < 1) c.stress = Math.min(1, c.stress + 0.01);
    if (c.acar > 6 && c.acar < 6.4 && !c.traite) ev.push({ id: "va" + c.id, titre: "Le varroa progresse dans une ruche", texte: "Fais un comptage (ouvre la ruche) : au-delà de 3 varroas pour 100 abeilles, il faut traiter, de préférence hors miellée.", gravite: "alerte", fait: "varroa" });
    // petit coléoptère des ruches (Aethina tumida) : rare, signalé à La Réunion depuis 2022
    if (c.coleo === 0 && c.age > 60 && rnd() < 0.00025) c.coleo = 1;
    else if (c.coleo > 0) { c.coleo += 0.02; if (c.pop > 26) c.coleo -= 0.015; if (c.coleo > 1.6) c.pop *= 0.985; }
    // teigne : les colonies très faibles se font piller
    if (c.pop < 6 && c.age > 20) { c.teigne += 0.03; if (c.teigne >= 1) { c.etat = "vide"; c.pop = 0; c.reine = null; c.hausses = []; ev.push({ id: "te" + c.id, titre: "Colonie perdue", texte: "Trop faible, la colonie a été envahie par la fausse teigne. Réinstalle un essaim : n'oublie pas de nourrir et de resserrer les colonies faibles.", gravite: "alerte" }); } } else c.teigne = Math.max(0, c.teigne - 0.02);
    // loque américaine : rare, cachée au début
    if (c.loque === 0 && c.age > 40 && rnd() < 0.0004 + (c.pop < 14 ? 0.0004 : 0)) { c.loque = 1; c.loqueJours = 0; }
    if (c.loque > 0) {
      c.loqueJours++; c.pop *= 0.985; c.couv *= 0.97;
      if (c.loqueJours === 14) ev.push({ id: "lq" + c.id, titre: "Une ruche va mal", texte: "Une colonie s'affaiblit sans raison : visite-la et regarde le couvain de près.", gravite: "alerte" });
      for (const o of E.colonies) if (o !== c && o.lieu === c.lieu && o.etat === "vive" && o.loque === 0 && rnd() < 0.0035) { o.loque = 1; o.loqueJours = 0; }
    }
    // sécurité des valeurs
    c.pop = Math.max(0, Math.min(60, c.pop)); c.couv = Math.max(0, Math.min(34, c.couv));
    if (c.pop < 0.4 && c.etat === "vive" && !c.cagette) { c.etat = "vide"; c.reine = null; c.hausses = c.hausses.filter((h) => h.kg > 0.5); ev.push({ id: "mort" + c.id, titre: "Colonie éteinte", texte: "Une ruche s'est vidée de ses abeilles. Tu peux y installer un nouvel essaim.", gravite: "alerte" }); }
  }
  // maturation du miel extrait (maturateur) : le miel trop humide peut fermenter
  const desh = E.equip.desh || 0;
  for (const l of E.lots) {
    l.jours++;
    if (desh && l.hum > 17.2) l.hum = Math.max(17.2, l.hum - 0.35);
    if (!desh && l.hum >= 18.5 && l.jours > 4 && !l.fermente && rnd() < (l.hum - 18) * 0.05) { l.fermente = true; l.qual *= 0.55; ev.push({ id: "fer" + l.id, titre: "Du miel fermente !", texte: "Un lot de miel contenait trop d'eau. Il a commencé à fermenter : vends-le vite à la coopérative.", gravite: "alerte", fait: "mur" }); }
  }
  // aide à la miellerie
  if (aide >= 1 && E.recolte.length) { const lot = traiterRecolte(E, capExtracteur(E), 0.8); if (lot) { lot.ecume = true; ev.push({ id: "aide" + lot.id, titre: "Ton aide a extrait du miel", texte: `${lot.kg.toFixed(1)} kg de miel de ${NOM_MIEL[lot.type]} reposent dans le maturateur.`, gravite: "bon" }); } }
  if (aide >= 2) {
    const l = E.lots.find((x) => x.jours >= 3 && x.kg >= 1 && !x.fermente && x.hum < 20);
    if (l) { const n = Math.floor((l.kg * POTS_PAR_KG) / 1); const f = mettreEnPots(E, l, Math.min(n, 24), 0.78); if (f) { etiqueter(E, l.type, 99, 0.78); ev.push({ id: "pot" + l.id, titre: "Ton aide a mis en pots", texte: `${f} pots de miel de ${NOM_MIEL[l.type]} sont prêts à vendre.`, gravite: "bon" }); } }
  }
  // commandes des clients
  E.commandes = E.commandes.filter((o) => { if (E.jour > o.limite) { const s = E.pots.find((p) => p.type === o.type); if (s && s.etiq >= o.pots) E.reputation = Math.max(0, E.reputation - 1); return false; } return true; });
  if (E.jour >= E.prochaineCmd && E.commandes.length < 4) { const o = nouvelleCommande(E, rnd); if (o) { E.commandes.push(o); ev.push({ id: "cmd" + o.id, titre: "Nouvelle commande", texte: `${o.client} voudrait ${o.pots} pots de miel de ${NOM_MIEL[o.type]}.`, gravite: "info" }); } E.prochaineCmd = E.jour + 3 + Math.floor(rnd() * (8 - Math.min(5, E.reputation / 20))); }
  if (d.jour === 1 && d.mois === 8) ev.push({ id: "decl" + d.annee, titre: "Déclaration annuelle des ruches", texte: "C'est la période de déclaration des ruches (du 1er septembre au 31 décembre).", gravite: "info", fait: "declaration" });
  if (E.jour % 7 === 0) E.etalSemaine = 0;
  // le quotidien de l'île : un fait de calendrier de temps en temps
  const fl = flore("baies", d.mois, d.annee);
  if (d.jour === 1 && d.mois === 2) ev.push({ id: "fl" + d.annee, titre: "Les baies roses fleurissent", texte: fl.flux < 0.8 ? "Les baies roses sont en fleurs, mais les tenthrèdes ont abîmé les feuilles : la miellée sera maigre." : "Les baies roses fleurissent : la grande miellée commence sur la côte.", gravite: "info", fait: fl.flux < 0.8 ? "tenthrede" : "baies" });
  if (d.jour === 1 && d.mois === 7) ev.push({ id: "lt" + d.annee, titre: "Les letchis fleurissent", texte: "Les vergers de letchis s'ouvrent. Pense à la transhumance : déplace des ruches vers le verger.", gravite: "info", fait: "letchi" });
  return ev;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Miellerie : récolte, extraction, mise en pot, étiquetage
// ---------------------------------------------------------------------------------------------------------------------------------
/** Retire les hausses prêtes (ou toutes) d'une colonie. Renvoie ce qui est récolté. */
export function recolterHausses(E: Etat, c: Colonie, qual: number, rnd: () => number = Math.random, tout = false) {
  const prises = c.hausses.filter((h) => h.kg >= 1.5 && (tout || pretHausse(h)));
  if (!prises.length) return null;
  c.hausses = c.hausses.filter((h) => !prises.includes(h));
  let kg = 0, hum = 0, tan = false;
  const src = vide();
  for (const h of prises) { kg += h.kg; hum += humHausse(h, E, -1) * h.kg; (Object.keys(h.src) as TypeMiel[]).forEach((t) => (src[t] += h.src[t])); }
  hum /= kg;
  let type = typeDe({ kg, mat: 0, src });
  if (c.lieu === "hauts" && type === "foret" && rnd() < 0.18) { type = "tan"; tan = true; }
  E.recolte.push({ type, kg, hum, qual });
  E.stats.recoltes++; c.stress += 1;
  return { kg, hum, type, tan, hausses: prises.length };
}
/** Désopercule, extrait et filtre : jusqu'à `cap` hausses sont versées dans un lot du maturateur. */
export function traiterRecolte(E: Etat, cap: number, qual: number): Lot | null {
  if (!E.recolte.length) return null;
  const libre = capMaturateur(E) - E.lots.reduce((a, l) => a + l.kg, 0);
  if (libre < 1) return null;
  const premier = E.recolte[0], mem = E.recolte.filter((r) => r.type === premier.type).slice(0, Math.max(1, cap));
  let kg = 0, hum = 0, q = 0;
  for (const r of mem) { kg += r.kg; hum += r.hum * r.kg; q += r.qual * r.kg; }
  hum /= kg; q /= kg;
  const rendement = 0.82 + 0.15 * qual;
  kg = Math.min(kg * rendement, libre);
  E.recolte = E.recolte.filter((r) => !mem.includes(r));
  const lot: Lot = { id: E.lotId++, type: premier.type, kg, hum, qual: Math.max(0.4, Math.min(1.05, 0.55 + 0.45 * qual)), ecume: false, jours: 0, fermente: false };
  E.lots.push(lot); return lot;
}
export function mettreEnPots(E: Etat, lot: Lot, n: number, qual: number): number {
  const pots = Math.min(n, Math.floor(lot.kg * POTS_PAR_KG), Math.floor(E.argent / COUT_POT));
  if (pots <= 0) return 0;
  lot.kg -= pots / POTS_PAR_KG; E.argent -= pots * COUT_POT;
  const q = Math.max(0.35, Math.min(1.1, lot.qual * (lot.ecume ? 1 : 0.9) * (0.7 + 0.3 * qual) * (lot.hum > 18 ? 0.85 : 1)));
  let s = E.pots.find((p) => p.type === lot.type);
  if (!s) { s = { type: lot.type, nus: 0, etiq: 0, qual: q }; E.pots.push(s); }
  s.qual = (s.qual * (s.nus + s.etiq) + q * pots) / (s.nus + s.etiq + pots); s.nus += pots;
  if (lot.kg < 0.12) E.lots = E.lots.filter((l) => l !== lot);
  E.stats.pots += pots; return pots;
}
export function etiqueter(E: Etat, type: TypeMiel, n: number, qual: number): number {
  const s = E.pots.find((p) => p.type === type); if (!s || s.nus <= 0) return 0;
  const k = Math.min(n, s.nus); s.nus -= k; s.etiq += k; s.qual = Math.max(0.3, s.qual * (0.9 + 0.1 * qual)); return k;
}
export const multRep = (E: Etat) => 0.85 + (E.reputation / 100) * 0.4;

const CLIENTS = ["Marché forain de Saint-Paul", "Épicerie fine de Saint-Pierre", "Table d'hôtes de Cilaos", "Boulangerie de Saint-Denis", "Gîte de Hell-Bourg", "Marché de Saint-Leu", "Cantine d'une école de Saint-Joseph", "Chambres d'hôtes de Salazie", "Marché couvert de Saint-André", "Épicerie du Tampon"];
export function nouvelleCommande(E: Etat, rnd: () => number): Commande | null {
  const lieu: TypeMiel[] = E.lieux.map((l) => (l === "baies" ? "baies" : l === "letchi" ? "letchi" : "foret"));
  const connus = Array.from(new Set<TypeMiel>([...E.pots.map((p) => p.type), ...E.lots.map((l) => l.type), ...E.recolte.map((r) => r.type), ...lieu]));
  const type = connus[Math.floor(rnd() * connus.length)];
  const pots = 2 + Math.floor(rnd() * 8);
  return { id: E.prochain++, client: CLIENTS[Math.floor(rnd() * CLIENTS.length)], type, pots, prix: Math.round(PRIX_REVENTE[type] * (1.05 + rnd() * 0.3) * multRep(E) * 10) / 10, qualMin: 0.55 + Math.floor(rnd() * 4) * 0.08, limite: E.jour + 12 + Math.floor(rnd() * 14) };
}
export function livrerCommande(E: Etat, o: Commande): { ok: boolean; gain: number; raison?: string } {
  const s = E.pots.find((p) => p.type === o.type);
  if (!s || s.etiq < o.pots) return { ok: false, gain: 0, raison: `Il te faut ${o.pots} pots étiquetés de miel de ${NOM_MIEL[o.type]}.` };
  if (s.qual < o.qualMin) return { ok: false, gain: 0, raison: "Ton miel n'est pas assez soigné pour ce client (sans eau en trop, bien écumé, bien étiqueté)." };
  s.etiq -= o.pots; const gain = Math.round(o.pots * o.prix * (0.9 + 0.2 * Math.min(1, s.qual)) * 10) / 10;
  E.argent += gain; E.gagne += gain; E.vendu += o.pots / POTS_PAR_KG; E.reputation = Math.min(100, E.reputation + 2); E.stats.commandes++;
  E.commandes = E.commandes.filter((c) => c !== o); return { ok: true, gain };
}
/** Vente à l'étal : pas de commande, mais seulement quelques pots par semaine à bon prix. */
export function vendreEtal(E: Etat, type: TypeMiel, n: number): { n: number; gain: number } {
  const s = E.pots.find((p) => p.type === type); if (!s) return { n: 0, gain: 0 };
  const k = Math.min(n, s.etiq, Math.max(0, 14 - E.etalSemaine)); if (k <= 0) return { n: 0, gain: 0 };
  const gain = Math.round(k * PRIX_REVENTE[type] * 0.92 * multRep(E) * Math.min(1.05, s.qual + 0.1) * 10) / 10;
  s.etiq -= k; E.etalSemaine += k; E.argent += gain; E.gagne += gain; E.vendu += k / POTS_PAR_KG; E.stats.ventes += k; E.reputation = Math.min(100, E.reputation + 0.2); return { n: k, gain };
}
/** Vente en vrac à la coopérative (toujours possible, prix plus bas). */
export function vendreCoop(E: Etat, lot: Lot): number {
  const mult = lot.fermente ? 0.35 : lot.hum >= 20 ? 0.4 : lot.hum > 18 ? 0.8 : 1;
  const gain = Math.round(lot.kg * PRIX_COOP[lot.type] * Math.max(0.5, Math.min(1.05, lot.qual)) * mult * 10) / 10;
  E.argent += gain; E.gagne += gain; E.vendu += lot.kg; E.lots = E.lots.filter((l) => l !== lot); return gain;
}
export const potsVendables = (E: Etat) => E.pots.reduce((a, p) => a + p.etiq, 0);
export const potsNus = (E: Etat) => E.pots.reduce((a, p) => a + p.nus, 0);

/** Débloque un fait du carnet. Renvoie true s'il est nouveau. */
export function debloquer(E: Etat, id?: string): boolean {
  if (!id || !FAITS_API[id] || E.faits.includes(id)) return false;
  E.faits.push(id); return true;
}

/** Ce que le joueur devrait faire maintenant (objectif du moment, jamais bloquant). */
export function objectifDuMoment(E: Etat): { texte: string; cible: "ruche" | "recolter" | "miellerie" | "marche" | "boutique" | "visiter" | "transhumance" | null } {
  const vives = E.colonies.filter((c) => c.etat === "vive");
  const vides = E.colonies.filter((c) => c.etat === "vide");
  if (!vives.length && E.jour === 0) return { texte: "Touche ta ruche vide, puis « Installer l'essaim » : pose la reine et les abeilles.", cible: "ruche" };
  if (!vives.length) return { texte: "Plus de colonie : touche une ruche vide pour installer un essaim.", cible: "ruche" };
  if (E.stats.visites === 0 && vives.every((c) => c.age < 6)) return { texte: "Laisse les abeilles s'installer quelques jours, puis visite la ruche.", cible: "visiter" };
  if (E.stats.visites === 0) return { texte: "Touche la ruche puis « Visiter » : regarde le couvain, les réserves et la reine.", cible: "visiter" };
  if (vives.some((c) => c.hausses.length === 0 && c.pop > 14)) return { texte: "La colonie grandit : ajoute une hausse pour qu'elle stocke du miel.", cible: "ruche" };
  if (vives.some((c) => c.hausses.some(pretHausse))) return { texte: "Du miel est prêt ! Touche la ruche puis « Récolter ».", cible: "recolter" };
  if (E.recolte.length) return { texte: "Tu as des hausses à extraire : va à la miellerie.", cible: "miellerie" };
  if (E.lots.some((l) => l.jours >= 3 && l.kg >= 1)) return { texte: "Le miel a reposé : mets-le en pots, puis étiquette-les.", cible: "miellerie" };
  if (potsNus(E) > 0) return { texte: "Étiquette tes pots à la miellerie pour pouvoir les vendre.", cible: "miellerie" };
  if (potsVendables(E) > 0) return { texte: "Tes pots sont prêts : vends-les au marché ou livre une commande.", cible: "marche" };
  if (E.lots.length) return { texte: "Le miel repose dans le maturateur : patiente quelques jours.", cible: null };
  if (vides.length && E.argent >= PRIX.paquet) return { texte: "Tu as de la place et des sous : installe un nouvel essaim dans une ruche vide.", cible: "ruche" };
  return { texte: "Surveille tes ruches : visite-les, ajoute des hausses, suis les floraisons.", cible: null };
}

/** Compter les varroas (lavage au sucre glace ou à l'alcool sur ~300 abeilles) : on lit une valeur proche de la vraie. */
export function compterVarroas(c: Colonie, E: Etat, rnd: () => number = Math.random): number {
  const v = Math.max(0, Math.round((c.acar * (0.85 + rnd() * 0.3)) * 10) / 10);
  c.compte = { jour: E.jour, v }; return v;
}
export const SEUIL_VARROA = 3;
/** Traiter contre le varroa : refusé si une hausse est en place (le produit contaminerait le miel). */
export function traiterVarroa(c: Colonie, E: Etat): { ok: boolean; raison?: string } {
  if (c.etat !== "vive") return { ok: false, raison: "Il n'y a pas de colonie ici." };
  if (c.hausses.length) return { ok: false, raison: "Retire d'abord les hausses : on ne traite jamais avec des hausses en place." };
  if (c.traite > 0) return { ok: false, raison: "Un traitement est déjà en cours." };
  if (E.argent < 8) return { ok: false, raison: "Il faut 8 pièces pour le traitement." };
  E.argent -= 8; c.traite = 14; E.stats.traitements = (E.stats.traitements || 0) + 1; return { ok: true };
}
/** Petit coléoptère trouvé : on déclare et on détruit les cadres atteints (la colonie en perd une partie). */
export function declarerColeoptere(c: Colonie, E: Etat): boolean {
  if (c.coleo <= 0) return false;
  c.coleo = 0; c.pop *= 0.8; c.corps *= 0.7; E.reputation = Math.min(100, E.reputation + 2); E.stats.coleo = (E.stats.coleo || 0) + 1; return true;
}

export function exporter(E: Etat) { return JSON.stringify(E); }
export function importer(s: string | null): Etat | null {
  if (!s) return null;
  try {
    const o = JSON.parse(s) as Etat;
    if (!o || !Array.isArray(o.colonies) || typeof o.jour !== "number") return null;
    const n = nouvelEtat();
    for (const c of o.colonies) { if (typeof c.acar !== "number") c.acar = 0.8; if (c.traite == null) c.traite = 0; if (c.coleo == null) c.coleo = 0; if (c.compte === undefined) c.compte = null; }
    return { ...n, ...o, equip: { ...n.equip, ...o.equip }, stats: { ...n.stats, ...o.stats }, cyclone: o.cyclone || n.cyclone };
  } catch { return null; }
}
