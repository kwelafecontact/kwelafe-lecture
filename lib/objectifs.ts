// Objectifs de partie à étoiles et « Mon tour de l'île ».
// Chaque jeu a deux pistes de niveaux : « trankil » et « problèm ». Avant de jouer, le joueur voit
// l'objectif du niveau ; à la fin, le serveur calcule les étoiles (1, 2 ou 3) à partir des chiffres
// de la partie. Une étoile suffit pour passer au niveau suivant. Les étoiles de tous les jeux
// s'additionnent et débloquent, une par une, les 24 communes du tour de l'île.
// Rien ne se perd : pas de minuteur, pas de niveau qui redescend.
import { executer, tous } from "./cf";
import { JEUX_PUBLIES } from "./jeux/publies";
import { fiche } from "./jeux/catalogue";

export type Mode = "trankil" | "probleme";
type Champ = "score" | "coupes" | "precieux" | "multi";
type Type = { champ: Champ; libelle: string; base: [number, number, number]; max?: number };

/** Les objectifs de chaque jeu, par piste. Les niveaux tournent sur cette liste et la cible grandit peu à peu. */
const PISTES: Record<string, Record<Mode, Type[]>> = {
  "koup-koup": {
    trankil: [
      { champ: "coupes", libelle: "Coupe des fruits péi", base: [30, 55, 85] },
      { champ: "precieux", libelle: "Brise des letchis précieux", base: [1, 2, 3], max: 3 },
      { champ: "coupes", libelle: "Remplis ton panier de fruits", base: [35, 65, 100] },
    ],
    probleme: [
      { champ: "score", libelle: "Fais des points", base: [150, 300, 450] },
      { champ: "multi", libelle: "Réussis un gros Multi (plusieurs fruits d'un geste)", base: [3, 4, 5], max: 9 },
      { champ: "coupes", libelle: "Coupe des fruits sans t'arrêter", base: [35, 60, 90] },
    ],
  },
  "koup-kann-v2": {
    trankil: [
      { champ: "coupes", libelle: "Coupe des cannes", base: [15, 40, 80] },
      { champ: "coupes", libelle: "Remplis le cachalot de cannes", base: [20, 45, 90] },
    ],
    probleme: [
      { champ: "score", libelle: "Livre du sucre à l'usine (points)", base: [40, 150, 400] },
      { champ: "coupes", libelle: "Coupe des cannes", base: [15, 40, 80] },
    ],
  },
  "mariaz-la-vanille-v2": {
    trankil: [
      { champ: "coupes", libelle: "Marie des fleurs de vanille", base: [10, 20, 35] },
      { champ: "coupes", libelle: "Remplis ton panier de gousses", base: [12, 24, 40] },
    ],
    probleme: [
      { champ: "score", libelle: "Fais des points avant midi", base: [130, 300, 500] },
      { champ: "coupes", libelle: "Marie des fleurs sans en laisser faner", base: [10, 20, 35] },
    ],
  },
  "koup-rougail-v2": {
    trankil: [
      { champ: "coupes", libelle: "Coupe les bons ingrédients de tes recettes", base: [20, 40, 70] },
      { champ: "precieux", libelle: "Brise des letchis précieux", base: [1, 2, 3], max: 3 },
    ],
    probleme: [
      { champ: "score", libelle: "Fais des points en cuisine", base: [150, 350, 600] },
      { champ: "multi", libelle: "Réussis un Multi (plusieurs ingrédients d'un geste)", base: [3, 4, 5], max: 9 },
      { champ: "coupes", libelle: "Coupe les bons ingrédients sans brûler le plat", base: [25, 45, 75] },
    ],
  },
  "bichik-rush-v2": {
    trankil: [
      { champ: "coupes", libelle: "Attrape des bichiques à la vouve", base: [20, 45, 80] },
    ],
    probleme: [
      { champ: "score", libelle: "Fais une belle pêche (points)", base: [160, 360, 600] },
      { champ: "coupes", libelle: "Attrape des bichiques sans rater la remontée", base: [20, 45, 80] },
    ],
  },
  "desanm-1848": {
    trankil: [
      { champ: "coupes", libelle: "Attrape des letchis en chemin", base: [6, 15, 30] },
    ],
    probleme: [
      { champ: "score", libelle: "Fais des points avec les lettres", base: [300, 700, 1400] },
      { champ: "coupes", libelle: "Attrape des letchis en chemin", base: [4, 10, 20] },
    ],
  },
  "ma-kaz-liberte": {
    trankil: [
      { champ: "coupes", libelle: "Pose des pièces de ta kaz", base: [5, 12, 25] },
    ],
    probleme: [
      { champ: "score", libelle: "Fais des points en construisant", base: [300, 700, 1400] },
      { champ: "coupes", libelle: "Pose des pièces de ta kaz", base: [4, 9, 18] },
    ],
  },
  "tresor-de-la-buse": {
    trankil: [
      { champ: "coupes", libelle: "Trouve des coffres et des trouvailles", base: [8, 20, 40] },
    ],
    probleme: [
      { champ: "score", libelle: "Déterre le butin (points)", base: [600, 1500, 3000] },
      { champ: "coupes", libelle: "Trouvailles sans te faire voler", base: [10, 25, 45] },
    ],
  },
  "canons-barachois": {
    trankil: [
      { champ: "coupes", libelle: "Coule des navires envahisseurs", base: [8, 20, 40] },
    ],
    probleme: [
      { champ: "score", libelle: "Défends le Barachois (points)", base: [800, 2000, 4000] },
      { champ: "coupes", libelle: "Coule des navires avant qu'ils accostent", base: [10, 25, 45] },
    ],
  },
  "cascade-pei-v2": {
    trankil: [
      { champ: "coupes", libelle: "Fais des alignements de fruits péi", base: [15, 35, 60] },
      { champ: "precieux", libelle: "Libère des letchis précieux dans la grille", base: [1, 2, 3], max: 3 },
    ],
    probleme: [
      { champ: "score", libelle: "Fais des points au bazar", base: [1500, 3500, 6000] },
      { champ: "multi", libelle: "Enchaîne une grande kaskad", base: [3, 4, 5], max: 9 },
      { champ: "coupes", libelle: "Fais des alignements sans perdre tes cœurs", base: [20, 40, 70] },
    ],
  },
  "match3-pei": {
    trankil: [
      { champ: "coupes", libelle: "Fais des alignements de fruits péi", base: [15, 35, 60] },
      { champ: "multi", libelle: "Enchaîne une belle kaskad", base: [2, 3, 4], max: 9 },
    ],
    probleme: [
      { champ: "score", libelle: "Fais des points dans Match-3 Péi", base: [1500, 3500, 6000] },
      { champ: "multi", libelle: "Enchaîne une grande kaskad", base: [3, 4, 5], max: 9 },
      { champ: "coupes", libelle: "Fais des alignements de fruits péi", base: [20, 40, 70] },
    ],
  },
  "zoizodoku": {
    trankil: [
      { champ: "coupes", libelle: "Pose des oiseaux au bon endroit", base: [10, 16, 22], max: 24 },
      { champ: "multi", libelle: "Termine plusieurs groupes avec un seul oiseau", base: [1, 2, 3], max: 3 },
      { champ: "coupes", libelle: "Complète ta grille d'oiseaux", base: [12, 18, 24], max: 24 },
    ],
    probleme: [
      { champ: "score", libelle: "Fais des points dans la forêt", base: [600, 1200, 1800] },
      { champ: "coupes", libelle: "Pose des oiseaux sans te tromper", base: [10, 16, 22], max: 24 },
    ],
  },
  "kosa-in-shoz": {
    trankil: [
      { champ: "coupes", libelle: "Trouve les bons objets", base: [8, 15, 25] },
      { champ: "precieux", libelle: "Brise des letchis précieux", base: [1, 2, 3], max: 3 },
      { champ: "multi", libelle: "Enchaîne des bonnes réponses d'affilée", base: [4, 7, 10], max: 30 },
    ],
    probleme: [
      { champ: "score", libelle: "Fais des points aux devinettes", base: [3000, 7000, 12000] },
      { champ: "coupes", libelle: "Trouve les bons objets sans perdre tes vies", base: [8, 14, 22] },
      { champ: "multi", libelle: "Enchaîne des bonnes réponses d'affilée", base: [4, 6, 9], max: 30 },
    ],
  },
  "zardin-pei": {
    trankil: [
      { champ: "coupes", libelle: "Récolte cette semaine", base: [3, 6, 10] },
      { champ: "multi", libelle: "Gagne des étoiles au zardin cette semaine", base: [2, 4, 6], max: 12 },
    ],
    probleme: [
      { champ: "coupes", libelle: "Récolte cette semaine", base: [4, 8, 12] },
      { champ: "multi", libelle: "Gagne des étoiles au zardin cette semaine", base: [3, 5, 8], max: 14 },
    ],
  },
  "ferme-pei": {
    trankil: [
    { champ: "coupes", libelle: "Livre des commandes et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
    probleme: [
    { champ: "coupes", libelle: "Livre des commandes et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
  },
  "tap-tap-moustik-v2": {
    trankil: [
    { champ: "coupes", libelle: "Écrase les moustiques et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
    probleme: [
    { champ: "coupes", libelle: "Écrase les moustiques et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
  },
  "marche-des-jus-v2": {
    trankil: [
    { champ: "coupes", libelle: "Sers les clients et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
    probleme: [
    { champ: "coupes", libelle: "Sers les clients et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
  },
  "bouclier-volcan-v2": {
    trankil: [
    { champ: "coupes", libelle: "Protège les randonneurs et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
    probleme: [
    { champ: "coupes", libelle: "Protège les randonneurs et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
  },
  "kiz-pei": {
    trankil: [
    { champ: "coupes", libelle: "Réponds juste et gagne des étoiles", base: [6, 8, 10], max: 10 },
    ],
    probleme: [
    { champ: "score", libelle: "Reste sur la plateforme jusqu'au bout", base: [400, 800, 1300], max: 1300 },
    { champ: "coupes", libelle: "Enchaîne les bonnes réponses", base: [4, 8, 12], max: 12 },
    ],
  },
  "kass-koko-v2": {
    trankil: [
    { champ: "coupes", libelle: "Casse les cocos et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
    probleme: [
    { champ: "coupes", libelle: "Casse les cocos et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
  },
  "pete-petard-v3": {
    trankil: [
    { champ: "coupes", libelle: "Allume les feux d'artifice et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
    probleme: [
    { champ: "coupes", libelle: "Allume les feux d'artifice et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
  },
  "volcan-cycle3": {
    trankil: [
    { champ: "coupes", libelle: "Réussis les défis du volcan et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
    probleme: [
    { champ: "coupes", libelle: "Réussis les défis du volcan et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
  },
  "plas-pei": {
    trankil: [
    { champ: "coupes", libelle: "Place les lieux sur la carte et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
    probleme: [
    { champ: "coupes", libelle: "Place les lieux sur la carte et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
  },
  "kar-pei": {
    trankil: [
    { champ: "coupes", libelle: "Fais monter les voyageurs et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
    probleme: [
    { champ: "coupes", libelle: "Fais monter les voyageurs et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
  },
  "route-littoral": {
    trankil: [
    { champ: "coupes", libelle: "Libère la route et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
    probleme: [
    { champ: "coupes", libelle: "Libère la route et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
  },
  "pixel-pei": {
    trankil: [
    { champ: "coupes", libelle: "Termine tes images et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
    probleme: [
    { champ: "coupes", libelle: "Termine tes images et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
  },
  "kaz-gramoun": {
    trankil: [
    { champ: "coupes", libelle: "Restaure ta kaz et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
    probleme: [
    { champ: "coupes", libelle: "Restaure ta kaz et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
  },
  "mot-pei": {
    trankil: [
    { champ: "coupes", libelle: "Trouve le mot du jour et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
    probleme: [
    { champ: "coupes", libelle: "Trouve le mot du jour et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
  },
  "tang-i-kour": {
    trankil: [
    { champ: "coupes", libelle: "Cours loin avec le tangue et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
    probleme: [
    { champ: "coupes", libelle: "Cours loin avec le tangue et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
  },
  "apres-cyclone": {
    trankil: [
    { champ: "coupes", libelle: "Remets la kaz en état et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
    probleme: [
    { champ: "coupes", libelle: "Remets la kaz en état et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
  },
  "blocs-de-kaz": {
    trankil: [
    { champ: "coupes", libelle: "Reconstruis tes kaz et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
    probleme: [
    { champ: "coupes", libelle: "Reconstruis tes kaz et gagne des étoiles", base: [1, 2, 3], max: 3 },
    ],
  },
};

export const JEUX_OBJECTIFS = new Set(Object.keys(PISTES));

const NOMS_JEUX: Record<string, string> = { "ma-kaz-liberte": "Ma kaz, ma liberté", "desanm-1848": "20 désanm 1848", "koup-koup": "Koup Koup 2 foi", "koup-kann-v2": "Koup Kann", "mariaz-la-vanille-v2": "M. Edmond Albius", "bichik-rush-v2": "Bisik rush", "zardin-pei": "Zardin Péi", "ferme-pei": "Fèrm Péi", "cascade-pei-v2": "Kaskad péi", "zoizodoku": "Zoizodoku", "koup-rougail-v2": "Koup Rougail", "kosa-in-shoz": "Kosa in shoz", "kar-pei": "Kar Péi", "route-littoral": "Route du Littoral", "pixel-pei": "Pixel Péi", "kaz-gramoun": "La kaz gramoun", "mot-pei": "Le mot péi du jour", "tang-i-kour": "Tang i kour", "apres-cyclone": "Après le cyclone", "blocs-de-kaz": "Blocs de kaz", "tap-tap-moustik-v2": "Tap Tap Moustik", "marche-des-jus-v2": "Le marché des jus", "bouclier-volcan-v2": "Bouclier volcan", "kass-koko-v2": "Kass Koko", "pete-petard-v3": "Nouvel an", "volcan-cycle3": "Le volcan cycle 3", "plas-pei": "Plas Péi", "match3-pei": "Match-3 Péi", "canons-barachois": "Canons du Barachois", "tresor-de-la-buse": "Le trésor de la Buse", "kiz-pei": "Kiz Péi" };

// ------------------------------------------------------------------ étoiles des jeux 2D
// Les jeux 2D à niveaux (Le marché des jus, Memory péi, Rékolt la…) ont déjà leurs étoiles par niveau,
// rangées dans scores_jeux.donnees.etoiles (clés « 3 » en trankil, « p3 » en problèm).
// Elles comptent aussi pour le tour de l'île.
export const JEUX_2D_ETOILES = [...JEUX_PUBLIES].filter((id) => !id.startsWith("3d:") && (fiche(id)?.id));

/** Somme des étoiles d'un objet { "1": 3, "p2": 1, … } (valeurs bornées de 0 à 3). Plafond de 320 entrées (150 niveaux x 2 modes) pour que les niveaux 101 à 150 comptent aussi. */
export function sommeEtoiles(donnees: unknown): number {
  const e = (donnees && typeof donnees === "object" ? (donnees as { etoiles?: unknown }).etoiles : null) as Record<string, unknown> | null;
  if (!e || typeof e !== "object") return 0;
  let s = 0, n = 0;
  for (const [k, v] of Object.entries(e)) {
    if (!/^p?\d{1,3}$/.test(k) || ++n > 320) continue;
    s += Math.max(0, Math.min(3, Math.round(Number(v) || 0)));
  }
  return s;
}

async function etoiles2D(cid: string): Promise<{ jeu: string; nom: string; etoiles: number }[]> {
  if (!JEUX_2D_ETOILES.length) return [];
  const rs = await tous<{ jeu: string; donnees: string }>(
    `SELECT jeu, donnees FROM scores_jeux WHERE client_id = ? AND jeu IN (${JEUX_2D_ETOILES.map(() => "?").join(",")})`, cid, ...JEUX_2D_ETOILES
  ).catch(() => [] as { jeu: string; donnees: string }[]);
  return rs.map((r) => {
    let d: unknown = {}; try { d = JSON.parse(r.donnees || "{}"); } catch { /* données illisibles */ }
    return { jeu: r.jeu, nom: fiche(r.jeu)?.titre || r.jeu, etoiles: sommeEtoiles(d) };
  });
}
const total2D = async (cid: string) => (await etoiles2D(cid)).reduce((s, j) => s + j.etoiles, 0);

const GAIN_ETOILE = 3;           // letchis par nouvelle étoile, niveaux 1 à 12
const GAIN_ETOILE_APRES = 1;     // au-delà du niveau 12
const GAIN_COMMUNE = 15;

/** Arrondi lisible : 37 → 35, 143 → 140, 4 → 4. */
function joli(n: number): number {
  if (n < 10) return Math.max(1, Math.round(n));
  if (n < 50) return Math.round(n / 5) * 5;
  return Math.round(n / 10) * 10;
}

export type Objectif = { jeu: string; mode: Mode; niveau: number; champ: Champ; libelle: string; cibles: [number, number, number] };

/** L'objectif du niveau n d'une piste : 60 % de la cible de base au niveau 1, puis +12 % par niveau. */
export function objectifNiveau(jeu: string, mode: Mode, niveau: number): Objectif | null {
  const types = PISTES[jeu]?.[mode];
  if (!types) return null;
  const t = types[(niveau - 1) % types.length];
  const f = 0.6 + 0.12 * (niveau - 1);
  let cibles = t.base.map((b) => joli(b * f)) as [number, number, number];
  if (t.max) cibles = cibles.map((c, i) => Math.min(c, t.max! - 2 + i)) as [number, number, number];
  // toujours trois marches distinctes
  if (cibles[1] <= cibles[0]) cibles[1] = cibles[0] + 1;
  if (cibles[2] <= cibles[1]) cibles[2] = cibles[1] + 1;
  return { jeu, mode, niveau, champ: t.champ, libelle: t.libelle, cibles };
}

// ------------------------------------------------------------------ Mon tour de l'île
export type Commune = { id: string; nom: string; region: string; fait: string };

/** Les 24 communes, dans l'ordre du tour : on part de l'Est (Koup Kann) et on fait le tour de l'île. */
export const COMMUNES: Commune[] = [
  { id: "saint-andre", nom: "Saint-André", region: "Est", fait: "Le temple du Colosse et la fête de Dipavali y font vivre l'héritage indien de l'île." },
  { id: "bras-panon", nom: "Bras-Panon", region: "Est", fait: "C'est la capitale de la vanille : on la fait sécher et masser pendant des mois." },
  { id: "saint-benoit", nom: "Saint-Benoît", region: "Est", fait: "À l'embouchure de la rivière des Marsouins, on pêche les bichiques à la vouve." },
  { id: "sainte-rose", nom: "Sainte-Rose", region: "Est", fait: "En 1977, la lave s'est arrêtée à la porte de l'église Notre-Dame-des-Laves." },
  { id: "plaine-des-palmistes", nom: "La Plaine-des-Palmistes", region: "Est", fait: "La route des Plaines la traverse, au pied de la forêt de Bébour-Bélouve." },
  { id: "salazie", nom: "Salazie", region: "Est", fait: "Le cirque du chouchou, avec la cascade du Voile de la Mariée et le village d'Hell-Bourg." },
  { id: "sainte-suzanne", nom: "Sainte-Suzanne", region: "Nord", fait: "La cascade Niagara et le phare de Bel-Air, le seul phare de l'île." },
  { id: "sainte-marie", nom: "Sainte-Marie", region: "Nord", fait: "C'est là que se trouve l'aéroport Roland-Garros." },
  { id: "saint-denis", nom: "Saint-Denis", region: "Nord", fait: "Le chef-lieu depuis 1738, avec le Barachois et la rue de Paris." },
  { id: "la-possession", nom: "La Possession", region: "Ouest", fait: "Le chemin des Anglais, pavé de pierres, part d'ici vers la Grande Chaloupe." },
  { id: "le-port", nom: "Le Port", region: "Ouest", fait: "C'est la plus petite commune de l'île, et c'est là que se trouve le grand port." },
  { id: "saint-paul", nom: "Saint-Paul", region: "Ouest", fait: "La première capitale, avec la grotte des Premiers Français et son marché du bord de mer." },
  { id: "trois-bassins", nom: "Trois-Bassins", region: "Ouest", fait: "Le sommet du Grand Bénare, l'un des plus hauts de l'île, se trouve sur son territoire." },
  { id: "saint-leu", nom: "Saint-Leu", region: "Ouest", fait: "Kélonia y soigne et fait connaître les tortues marines." },
  { id: "les-avirons", nom: "Les Avirons", region: "Ouest", fait: "Ses pentes montent jusqu'au village de Tévelave, au bord de la forêt." },
  { id: "etang-sale", nom: "L'Étang-Salé", region: "Sud", fait: "Sa plage de sable noir est faite de roche volcanique." },
  { id: "saint-louis", nom: "Saint-Louis", region: "Sud", fait: "La sucrerie du Gol y broie encore la canne à chaque campagne." },
  { id: "cilaos", nom: "Cilaos", region: "Sud", fait: "Le cirque des lentilles, du vin et de la broderie." },
  { id: "entre-deux", nom: "L'Entre-Deux", region: "Sud", fait: "Le village est posé entre le Bras de la Plaine et le Bras de Cilaos, avec ses belles cases créoles." },
  { id: "saint-pierre", nom: "Saint-Pierre", region: "Sud", fait: "La capitale du Sud, avec son front de mer et son marché couvert." },
  { id: "le-tampon", nom: "Le Tampon", region: "Sud", fait: "Ses hauts mènent à la Plaine des Cafres, en route vers le Piton de la Fournaise." },
  { id: "petite-ile", nom: "Petite-Île", region: "Sud", fait: "Elle tire son nom du petit îlot rocheux posé au large de sa côte." },
  { id: "saint-joseph", nom: "Saint-Joseph", region: "Sud", fait: "C'est la terre du curcuma, que l'on appelle safran péi." },
  { id: "saint-philippe", nom: "Saint-Philippe", region: "Sud", fait: "La forêt de Mare-Longue y pousse sur d'anciennes coulées de lave." },
];

/** Étoiles nécessaires pour débloquer la commune n (0 = la première). */
export const seuilCommune = (i: number) => 3 + 4 * i;
export const GAIN_ETOILE_2D = 3;
export const GAIN_COMMUNE_TOUR = GAIN_COMMUNE;

// ------------------------------------------------------------------ Les Gardiens de l'île : album et médailles
// Le jeu envoie dans ses données l'album (animaux découverts) et l'avancement des habitats (bonnes réponses, 15 = médaille).
// Le serveur garde l'union des albums et le meilleur de chaque habitat, et ne paie que ce qui est nouveau :
// 1 letchi précieux par nouvelle page, 10 par médaille d'habitat, 20 une seule fois à l'album complet (121 au total avec 41 animaux et 6 habitats, une fois par compte).
export const ANIMAUX_GARDIENS = ["tuittuit", "papang", "barau", "tektek", "zoizoblan", "zoizover", "merlepei", "zoizolavierz", "manapany", "geckohauts", "molosse", "papiyon", "payanke", "bishik", "tortivert", "baleine", "martin", "merlemaurice", "agame", "tang", "rat", "shatmaron", "achatine", "geckomada", "kouleuv", "endormi", "cerf", "moino", "cardinal", "pouledeau", "chevrette", "zanguille", "cabot", "puffin", "dauphin", "tortimbriquee", "requin", "zourite", "murene", "perroquet", "oursin"];
export const HABITATS_GARDIENS = ["belouve", "lagon", "falaise", "riviere", "volcan", "cirques"];
export const OBJ_HABITAT_GARDIENS = 15;
export const GAIN_PAGE_ALBUM = 1;
export const GAIN_MEDAILLE_HABITAT = 10;
export const GAIN_ALBUM_COMPLET = 20;
/** Au plus 8 nouvelles pages et 2 médailles payées par envoi : une partie en ouvre 6 au maximum. */
const MAX_PAGES_PAR_ENVOI = 8, MAX_MEDAILLES_PAR_ENVOI = 2;
export type AlbumGardiens = { album: string[]; hab: Record<string, number> };
export type GainAlbum = { pages: number; medailles: string[]; complet: boolean; gain: number };

/** Ne garde de données reçues que des identifiants connus et des nombres bornés. */
export function nettoyerAlbum(d: unknown): AlbumGardiens {
  const o = (d && typeof d === "object" ? d : {}) as { album?: unknown; hab?: unknown };
  const album = Array.isArray(o.album) ? [...new Set(o.album.filter((x): x is string => typeof x === "string" && ANIMAUX_GARDIENS.includes(x)))] : [];
  const hab: Record<string, number> = {};
  if (o.hab && typeof o.hab === "object") for (const id of HABITATS_GARDIENS) {
    const v = Math.round(Number((o.hab as Record<string, unknown>)[id]) || 0);
    if (v > 0) hab[id] = Math.min(OBJ_HABITAT_GARDIENS, v);
  }
  return { album, hab };
}
/** Union des albums et meilleur de chaque habitat : un appareil en retard n'efface rien. */
export function fusionAlbum(a: AlbumGardiens, b: AlbumGardiens): AlbumGardiens {
  const hab: Record<string, number> = { ...a.hab };
  for (const [id, v] of Object.entries(b.hab)) hab[id] = Math.max(hab[id] || 0, v);
  return { album: [...new Set([...a.album, ...b.album])], hab };
}
/** Limite ce qui est accepté en une fois : 8 nouvelles pages et 2 nouvelles médailles par envoi. Le reste n'est pas perdu : le jeu le renvoie
 *  avec la partie suivante (il garde tout sur l'appareil), donc un joueur resté hors ligne est payé en plusieurs fois. */
export function accepterAlbum(avant: AlbumGardiens, fusion: AlbumGardiens): AlbumGardiens {
  const nouvelles = fusion.album.filter((id) => !avant.album.includes(id)).slice(0, MAX_PAGES_PAR_ENVOI);
  const hab = { ...fusion.hab };
  let medailles = 0;
  for (const id of HABITATS_GARDIENS) {
    if ((hab[id] || 0) >= OBJ_HABITAT_GARDIENS && (avant.hab[id] || 0) < OBJ_HABITAT_GARDIENS) {
      if (++medailles > MAX_MEDAILLES_PAR_ENVOI) hab[id] = Math.max(avant.hab[id] || 0, OBJ_HABITAT_GARDIENS - 1);
    }
  }
  return { album: [...avant.album, ...nouvelles], hab };
}
/** Letchis dus pour ce qui est nouveau entre l'état enregistré (avant) et l'état fusionné (apres). */
export function gainAlbum(avant: AlbumGardiens, apres: AlbumGardiens): GainAlbum {
  const pages = Math.min(MAX_PAGES_PAR_ENVOI, apres.album.filter((id) => !avant.album.includes(id)).length);
  const medailles = HABITATS_GARDIENS.filter((id) => (apres.hab[id] || 0) >= OBJ_HABITAT_GARDIENS && (avant.hab[id] || 0) < OBJ_HABITAT_GARDIENS).slice(0, MAX_MEDAILLES_PAR_ENVOI);
  const complet = apres.album.length >= ANIMAUX_GARDIENS.length && avant.album.length < ANIMAUX_GARDIENS.length;
  return { pages, medailles, complet, gain: pages * GAIN_PAGE_ALBUM + medailles.length * GAIN_MEDAILLE_HABITAT + (complet ? GAIN_ALBUM_COMPLET : 0) };
}
/** Étoiles totales du joueur (jeux 3D + jeux 2D). */
export async function etoilesTotales(cid: string): Promise<number> { return totalEtoiles(await lignes(cid)) + await total2D(cid); }
export { vueTour as tourPour };
export const communesDebloquees = (etoiles: number) => COMMUNES.filter((_, i) => etoiles >= seuilCommune(i)).length;

// ------------------------------------------------------------------ stockage
let tablePrete = false;
async function preparer() {
  if (tablePrete) return;
  await executer(`CREATE TABLE IF NOT EXISTS objectifs (
    client_id TEXT NOT NULL, piste TEXT NOT NULL, niveau INTEGER NOT NULL, etoiles INTEGER NOT NULL DEFAULT 0, maj TEXT NOT NULL,
    PRIMARY KEY (client_id, piste, niveau))`);
  tablePrete = true;
}

type Ligne = { piste: string; niveau: number; etoiles: number };
const piste = (jeu: string, mode: Mode) => `${jeu}:${mode}`;
export const lireMode = (m: unknown): Mode => (m === "trankil" ? "trankil" : "probleme");

async function lignes(cid: string): Promise<Ligne[]> {
  await preparer();
  return tous<Ligne>("SELECT piste, niveau, etoiles FROM objectifs WHERE client_id = ?", cid);
}

function niveauCourant(ls: Ligne[], p: string): number {
  let max = 0;
  for (const l of ls) if (l.piste === p && l.etoiles > 0) max = Math.max(max, l.niveau);
  return max + 1;
}
const totalEtoiles = (ls: Ligne[]) => ls.reduce((s, l) => s + l.etoiles, 0);

function vueTour(etoiles: number) {
  const n = communesDebloquees(etoiles);
  const prochaine = COMMUNES[n];
  return {
    etoiles, debloquees: n, total: COMMUNES.length,
    prochaine: prochaine ? { nom: prochaine.nom, seuil: seuilCommune(n), manque: seuilCommune(n) - etoiles } : null,
  };
}

/** Les objectifs du moment pour un jeu (les deux pistes) et l'avancée du tour de l'île. */
export async function objectifsDuJeu(cid: string, jeu: string) {
  if (!JEUX_OBJECTIFS.has(jeu)) return null;
  const ls = await lignes(cid);
  return {
    trankil: objectifNiveau(jeu, "trankil", niveauCourant(ls, piste(jeu, "trankil"))),
    probleme: objectifNiveau(jeu, "probleme", niveauCourant(ls, piste(jeu, "probleme"))),
    tour: vueTour(totalEtoiles(ls) + await total2D(cid)),
  };
}

/** Évalue la partie : étoiles du niveau en cours, letchis gagnés, communes débloquées. */
export async function evaluerPartie(cid: string, jeu: string, mode: Mode, stats: Record<Champ, number>) {
  if (!JEUX_OBJECTIFS.has(jeu)) return null;
  const ls = await lignes(cid);
  const p = piste(jeu, mode);
  const niveau = niveauCourant(ls, p);
  const obj = objectifNiveau(jeu, mode, niveau)!;
  const valeur = stats[obj.champ] || 0;
  const etoiles = obj.cibles.filter((c) => valeur >= c).length;
  const avant = totalEtoiles(ls) + await total2D(cid);
  const ancien = ls.find((l) => l.piste === p && l.niveau === niveau)?.etoiles || 0;
  const nouvelles = Math.max(0, etoiles - ancien);
  if (nouvelles > 0) {
    await executer(
      `INSERT INTO objectifs (client_id, piste, niveau, etoiles, maj) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(client_id, piste, niveau) DO UPDATE SET etoiles = MAX(objectifs.etoiles, excluded.etoiles), maj = excluded.maj`,
      cid, p, niveau, etoiles, new Date().toISOString()
    );
  }
  const apres = avant + nouvelles;
  const communes = COMMUNES.slice(communesDebloquees(avant), communesDebloquees(apres)).map((c) => c.nom);
  const gainEtoiles = nouvelles * (niveau <= 12 ? GAIN_ETOILE : GAIN_ETOILE_APRES);
  const gainCommunes = communes.length * GAIN_COMMUNE;
  const suivant = objectifNiveau(jeu, mode, etoiles > 0 ? niveau + 1 : niveau)!;
  return {
    jeu: NOMS_JEUX[jeu] || jeu, mode, niveau, objectif: obj, valeur, etoiles, nouvelles, reussi: etoiles > 0,
    manque: etoiles < 3 ? obj.cibles[etoiles] - valeur : 0,
    gainEtoiles, communes, gainCommunes, suivant, tour: vueTour(apres),
  };
}

/** Pour la page du tour de l'île : étoiles par jeu et total. */
export async function bilanTour(cid: string) {
  const ls = await lignes(cid);
  const parJeu: { jeu: string; nom: string; etoiles: number; lien: string; detail: string }[] = Object.keys(PISTES).map((jeu) => ({
    jeu, nom: NOMS_JEUX[jeu] || jeu, lien: "/jeux/3d/" + jeu,
    etoiles: ls.filter((l) => l.piste.startsWith(jeu + ":")).reduce((s, l) => s + l.etoiles, 0),
    detail: `Trankil niv. ${niveauCourant(ls, piste(jeu, "trankil"))} · Problèm niv. ${niveauCourant(ls, piste(jeu, "probleme"))}`,
  }));
  const deux = await etoiles2D(cid);
  for (const id of JEUX_2D_ETOILES) {
    const d = deux.find((x) => x.jeu === id);
    parJeu.push({ jeu: id, nom: fiche(id)?.titre || id, lien: "/jeux/" + id, etoiles: d?.etoiles || 0, detail: "Étoiles des niveaux" });
  }
  return { ...vueTour(totalEtoiles(ls) + deux.reduce((s, j) => s + j.etoiles, 0)), parJeu };
}
