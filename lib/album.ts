// Album péi : les cartes à collectionner avec les letchis précieux.
// Chaque carte raconte un fait vérifié (sources indiquées) et renvoie vers un livre Kwélafé.
import { executer, tous } from "./cf";
import type { Session } from "./session";
import { depenserLetchis, crediterLetchis, letchisActifs, etatLetchis } from "./letchis";

export const PRIX_CARTE = 40;
export const BONUS_THEME = 20;

export type Carte = { id: string; nom: string; fait: string; sources: string[] };
export type Theme = { id: string; titre: string; couleur: string; livre: { titre: string; recherche: string }; cartes: Carte[] };

export const THEMES: Theme[] = [
  {
    id: "oiseaux", titre: "Les oiseaux péi", couleur: "#1f6fb2",
    livre: { titre: "Oiseaux de La Réunion", recherche: "oiseaux" },
    cartes: [
      { id: "paille-en-queue", nom: "Le paille-en-queue",
        fait: "Il n'est pas endémique, mais c'est l'oiseau emblème de l'île. Ses deux longues plumes de queue lui donnent son nom. Il niche au sol ou dans les falaises, et on le voit voler jusqu'à 1 400 m d'altitude, dans les cirques. C'est une espèce protégée.",
        sources: ["Faune-Réunion (LPO), l'oiseau du mois, août 2025", "DEAL Réunion, espèces protégées"] },
      { id: "tec-tec", nom: "Le tec-tec",
        fait: "Le tarier de La Réunion ne vit nulle part ailleurs au monde. Son petit cri « tec-tec » lui a donné son nom créole, et même son nom savant : Saxicola tectes. On le croise des forêts du littoral jusqu'à 2 600 m, autour du Piton de la Fournaise.",
        sources: ["Wikipédia, Réunion stonechat", "Oiseaux-birds.com, Tarier de la Réunion"] },
      { id: "papangue", nom: "Le papangue",
        fait: "Le busard de Maillard est le seul rapace qui niche à La Réunion, et il est endémique. C'est le plus grand oiseau de l'île, avec jusqu'à 1,50 m d'envergure. Il est classé « en danger » et protégé par un plan national d'actions de 2022 à 2031.",
        sources: ["DEAL Réunion, plan national d'actions Papangue 2022-2031", "Futura Sciences, Busard de Maillard"] },
    ],
  },
  {
    id: "fruits", titre: "Les fruits péi", couleur: "#d6332a",
    livre: { titre: "Saveurs de La Réunion", recherche: "saveurs" },
    cartes: [
      { id: "letchi", nom: "Le letchi",
        fait: "Cultivé en Chine depuis plus de 4 000 ans, le letchi arrive à La Réunion en 1764, apporté par Joseph-François Charpentier de Cossigny. Aujourd'hui, les vergers de l'île couvrent environ 500 hectares et donnent près de 8 000 tonnes de fruits.",
        sources: ["Île de La Réunion Tourisme, le letchi", "Outremers 360, filières ananas Victoria et letchi"] },
      { id: "ananas-victoria", nom: "L'ananas Victoria",
        fait: "Arrivé sur l'île en 1668, le petit ananas Victoria pèse entre 500 g et 1 kg. En 2006, il devient le premier fruit tropical à recevoir le Label Rouge. Beaucoup le disent le meilleur ananas du monde.",
        sources: ["Gault&Millau, l'ananas", "Jardin botanique de Nancy, Ananas comosus"] },
      { id: "goyavier", nom: "Le goyavier",
        fait: "Le goyavier, venu du Brésil, pousse du bord de mer jusqu'à 1 300 m. Chaque année, la Plaine-des-Palmistes lui consacre une fête, et sa cueillette est devenue une vraie tradition, un peu comme les vendanges.",
        sources: ["CIRAD, revue Fruits (F. Normand, 1994)", "Île de La Réunion Tourisme, le goyavier"] },
    ],
  },
  {
    id: "communes", titre: "Les communes", couleur: "#2e9d4f",
    livre: { titre: "L'encyclopédie de La Réunion", recherche: "encyclopédie" },
    cartes: [
      { id: "saint-denis", nom: "Saint-Denis",
        fait: "En 1738, le gouverneur Mahé de La Bourdonnais installe le gouvernement à Saint-Denis, à la place de Saint-Paul. Depuis, c'est la capitale de l'île, et aujourd'hui la plus grande ville de l'outre-mer français.",
        sources: ["Insee, repères historiques de La Réunion", "Encyclopædia Universalis, Saint-Denis"] },
      { id: "cilaos", nom: "Cilaos",
        fait: "Son nom viendrait du malgache tsilaosa, « le lieu qu'on ne quitte pas ». D'où la devise : « Cilaos, on y revient toujours ». À 1 200 m d'altitude, on y cultive les fameuses lentilles et la vigne, et on y brode les « jours de Cilaos ».",
        sources: ["Wikipédia, Cilaos", "Île de La Réunion Tourisme, cirque de Cilaos"] },
      { id: "salazie", nom: "Salazie et Hell-Bourg",
        fait: "Dans le cirque de Salazie, le village de Hell-Bourg est le seul de l'outre-mer à faire partie des « Plus Beaux Villages de France ». Cette ancienne station thermale garde de très belles cases créoles.",
        sources: ["Wikipédia, Hell-Bourg", "Lonely Planet, Hell-Bourg"] },
    ],
  },
  {
    id: "lontan", titre: "Les objets lontan", couleur: "#a8692a",
    livre: { titre: "Les objets lontan de La Réunion", recherche: "objets lontan" },
    cartes: [
      { id: "bertel", nom: "Le bertel",
        fait: "Le bertel est un sac à dos plat, tressé en feuilles de vacoa. Autrefois, les écoliers de l'île le portaient pour aller à l'école. La tresse du vacoa est inscrite à l'inventaire du patrimoine culturel immatériel en France.",
        sources: ["Ministère de la Culture, fiche « La vannerie du vacoa à La Réunion »", "Lonely Planet, Maison de la tresse et du terroir"] },
      { id: "soubik", nom: "La soubik",
        fait: "La soubik est un panier à deux anses, lui aussi tressé en vacoa. Saint-Philippe s'est fait une spécialité de cette tresse : nattes, bertels et soubiks y sont fabriqués à la main.",
        sources: ["Île de La Réunion Tourisme, artisanat et maîtres artisans"] },
      { id: "gregue", nom: "La grègue",
        fait: "La grègue est la cafetière traditionnelle réunionnaise. On y prépare encore le café Bourbon pointu, que les connaisseurs comptent parmi les plus fins du monde.",
        sources: ["Île de La Réunion Tourisme, café Bourbon pointu"] },
    ],
  },
  {
    id: "plantes", titre: "Les plantes péi", couleur: "#f2b705",
    livre: { titre: "Voyage au cœur des fleurs de La Réunion", recherche: "fleurs" },
    cartes: [
      { id: "vanille", nom: "La vanille",
        fait: "En 1841, à Sainte-Suzanne, Edmond Albius, un enfant esclave de 12 ans, invente le geste qui permet de marier la fleur de vanille à la main. Ce geste est encore utilisé aujourd'hui dans toutes les plantations du monde.",
        sources: ["Département de La Réunion, Edmond Albius", "Linnean Society, Edmond Albius (2019)"] },
      { id: "geranium", nom: "Le géranium rosat",
        fait: "Venu d'Afrique du Sud au XIXe siècle, le géranium rosat est distillé dans les Hauts, dans de petits alambics, pour donner l'huile essentielle « géranium Bourbon ». Jusque dans les années 1970, La Réunion en était le premier producteur mondial.",
        sources: ["DAAF Réunion, filière plantes à parfum (2026)", "CIRAD, culture du géranium rosat"] },
      { id: "vacoa", nom: "Le vacoa",
        fait: "Ses feuilles servent à tresser bertels, soubiks et nattes, et son cœur se mange comme un légume. Chaque année, Saint-Philippe fête le vacoa et accueille environ 80 000 visiteurs, soit un Réunionnais sur dix.",
        sources: ["PROTA, Pandanus utilis", "Outremers 360, fête du vacoa 2025"] },
    ],
  },
  {
    id: "vanille-atelier", titre: "La vanille, de la gousse au bocal", couleur: "#7a4a1e",
    livre: { titre: "Saveurs de La Réunion", recherche: "vanille" },
    cartes: [
      { id: "ouvrir-gousse", nom: "Ouvrir une gousse",
        fait: "Pour récupérer les graines, on fend la gousse dans la longueur avec la pointe d'un couteau, puis on gratte l'intérieur avec le dos de la lame. Les petites graines noires concentrent le parfum. Une recette qui demande « une gousse » compte les graines d'une gousse entière.",
        sources: ["Île aux épices, comment utiliser les gousses de vanille"] },
      { id: "huile-vanille", nom: "L'huile de vanille",
        fait: "On fait infuser des gousses fendues dans une huile neutre, au frais et à l'abri de la lumière. Au repos, l'huile prend peu à peu le parfum de la vanille. Le même principe sert pour parfumer un rhum.",
        sources: ["Valrhona, les usages de la vanille (aromatisation dans huile ou rhum)"] },
      { id: "extrait-vanille", nom: "L'extrait de vanille",
        fait: "L'extrait de vanille est une macération de gousses dans de l'alcool. Il faut compter au moins deux mois, idéalement trois, au frais et à l'abri de la lumière, en secouant de temps en temps. On n'y ajoute pas de sucre, qui ferait fermenter le mélange. Préparation réservée aux grands.",
        sources: ["Île aux épices, extrait de vanille maison", "Du bocal à l'assiette, extrait de vanille maison"] },
      { id: "sucre-vanille", nom: "Le sucre vanillé",
        fait: "Une gousse vidée de ses graines, glissée dans un pot de sucre, le parfume en deux semaines environ. On peut aussi la sécher puis la mixer avec le sucre pour un parfum plus marqué.",
        sources: ["Noovo Moi, la vanille", "Cuisine d'Aubéry, le sucre vanillé maison"] },
      { id: "poudre-vanille", nom: "La poudre de vanille",
        fait: "La poudre vendue dans le commerce est souvent faite de gousses déjà vidées de leurs graines, séchées puis broyées, parfois mélangées à du sucre. La poudre faite avec la gousse entière et ses graines est plus parfumée.",
        sources: ["Île aux épices, bien choisir sa vanille"] },
      { id: "rhum-vanille", nom: "Le rhum à la vanille",
        fait: "Une gousse fendue glissée dans une bouteille de rhum, et le temps fait le reste : l'alcool prend peu à peu le goût de la vanille. Une préparation pour les adultes, à déguster avec modération.",
        sources: ["Valrhona, les usages de la vanille", "Du bocal à l'assiette, extrait de vanille maison"] },
    ],
  },
];

export const TOUTES = THEMES.flatMap((t) => t.cartes.map((c) => ({ ...c, theme: t.id })));
export const image = (id: string) => `/album/${id}.webp`;

let tablePrete = false;
async function preparer() {
  if (tablePrete) return;
  await executer(`CREATE TABLE IF NOT EXISTS album_cartes (
    client_id TEXT NOT NULL, carte TEXT NOT NULL, obtenue TEXT NOT NULL, PRIMARY KEY (client_id, carte))`);
  await executer(`CREATE TABLE IF NOT EXISTS album_bonus (
    client_id TEXT NOT NULL, theme TEXT NOT NULL, PRIMARY KEY (client_id, theme))`);
  tablePrete = true;
}

export async function cartesObtenues(session: Session): Promise<string[]> {
  if (!letchisActifs(session)) return [];
  await preparer();
  return (await tous<{ carte: string }>("SELECT carte FROM album_cartes WHERE client_id = ?", session.cid)).map((r) => r.carte);
}

/** Débloque une carte : retire les letchis puis ajoute la carte ; bonus si le thème est complet. */
export async function debloquerCarte(session: Session, id: string) {
  if (!letchisActifs(session)) return { ok: false as const, raison: "inactif" };
  const carte = TOUTES.find((c) => c.id === id);
  if (!carte) return { ok: false as const, raison: "inconnue" };
  await preparer();
  const ajout = await executer("INSERT OR IGNORE INTO album_cartes (client_id, carte, obtenue) VALUES (?, ?, ?)", session.cid, id, new Date().toISOString());
  if (!ajout) return { ok: false as const, raison: "deja" };
  if (!(await depenserLetchis(session.cid, PRIX_CARTE))) {
    await executer("DELETE FROM album_cartes WHERE client_id = ? AND carte = ?", session.cid, id);
    return { ok: false as const, raison: "solde" };
  }
  const obtenues = await cartesObtenues(session);
  const theme = THEMES.find((t) => t.id === carte.theme)!;
  let bonus = 0;
  if (theme.cartes.every((c) => obtenues.includes(c.id))) {
    const neuf = await executer("INSERT OR IGNORE INTO album_bonus (client_id, theme) VALUES (?, ?)", session.cid, theme.id);
    if (neuf) { bonus = BONUS_THEME; await crediterLetchis(session.cid, BONUS_THEME); }
  }
  const etat = await etatLetchis(session);
  return { ok: true as const, carte: id, bonus, themeComplet: bonus > 0 ? theme.titre : null, solde: etat.actif ? etat.solde : 0, obtenues };
}
