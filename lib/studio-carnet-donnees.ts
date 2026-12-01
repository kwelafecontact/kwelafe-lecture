// Kwélafé Studio : « Mon carnet de l'île ».
// Dix collections de fiches. Chaque fiche se débloque quand le joueur a assez joué au jeu indiqué
// (jeu "*" = nombre de parties au total). Rien ne se perd et rien n'est payant.
// Les textes viennent en priorité de l'album péi (faits sourcés, lib/album.ts). Les fiches écrites
// ici sont marquées « aVerifier » : à relire avec leurs sources avant de les mettre en avant.
import { TOUTES } from "./album";

export type Collection = { id: string; titre: string; prefixe: string; phrase: string };
export type Fiche = { id: string; collection: string; titre: string; texte: string; sources: string[]; jeu: string; parties: number; aVerifier?: boolean };

export const COLLECTIONS: Collection[] = [
  { id: "fruits", titre: "Fruits péi", prefixe: "fruit", phrase: "Letchis, ananas, goyaviers : les fruits de l'île." },
  { id: "legumes", titre: "Légumes", prefixe: "legume", phrase: "Ce qui pousse dans les jardins et les Hauts." },
  { id: "plantes", titre: "Plantes", prefixe: "plante", phrase: "Vanille, géranium, vacoa : des plantes qui ont fait l'île." },
  { id: "animaux", titre: "Animaux", prefixe: "animal", phrase: "Les oiseaux et les bêtes de La Réunion." },
  { id: "lieux", titre: "Lieux", prefixe: "lieu", phrase: "Villes, cirques et villages à découvrir." },
  { id: "volcans", titre: "Volcans", prefixe: "lieu", phrase: "Deux montagnes, un volcan toujours actif." },
  { id: "metiers", titre: "Métiers lontan", prefixe: "metier", phrase: "Les gestes d'autrefois." },
  { id: "objets", titre: "Objets du patrimoine", prefixe: "objet-patrimoine", phrase: "Des objets de la vie lontan." },
  { id: "mots", titre: "Mots créoles", prefixe: "mot", phrase: "Des mots péi à garder." },
  { id: "personnages", titre: "Personnages historiques", prefixe: "personnage", phrase: "Celles et ceux dont on se souvient." },
];

function deAlbum(id: string, collection: string, jeu: string, parties: number): Fiche {
  const c = TOUTES.find((x) => x.id === id);
  if (!c) throw new Error("Carte d'album introuvable : " + id);
  return { id, collection, titre: c.nom, texte: c.fait, sources: c.sources, jeu, parties };
}

export const FICHES: Fiche[] = [
  // Fruits : faits de l'album
  deAlbum("letchi", "fruits", "ramasse-les-letchis", 1),
  deAlbum("ananas-victoria", "fruits", "marche-des-jus-v2", 1),
  deAlbum("goyavier", "fruits", "memory-pei", 1),
  // Légumes
  { id: "chouchou", collection: "legumes", titre: "Le chouchou", jeu: "zardin-pei", parties: 2, aVerifier: true, sources: [],
    texte: "Le chouchou pousse en liane, surtout dans les Hauts de l'île. On mange le fruit, mais aussi les jeunes pousses, en carri ou en gratin." },
  // Plantes
  deAlbum("vanille", "plantes", "zardin-pei", 1),
  deAlbum("geranium", "plantes", "zardin-pei", 3),
  deAlbum("vacoa", "plantes", "koup-kann-v2", 2),
  // Animaux
  deAlbum("paille-en-queue", "animaux", "memory-pei", 2),
  deAlbum("tec-tec", "animaux", "memory-pei", 3),
  deAlbum("papangue", "animaux", "memory-pei", 4),
  // Lieux
  deAlbum("saint-denis", "lieux", "oussa-i-le", 1),
  deAlbum("cilaos", "lieux", "oussa-i-le", 2),
  deAlbum("salazie", "lieux", "oussa-i-le", 3),
  // Volcans
  { id: "piton-de-la-fournaise", collection: "volcans", titre: "Le Piton de la Fournaise", jeu: "bouclier-volcan-v2", parties: 1, aVerifier: true, sources: [],
    texte: "C'est un volcan bouclier, l'un des plus actifs du monde. Il s'élève à environ 2 630 mètres, dans le sud-est de l'île, et ses éruptions se surveillent de près." },
  { id: "piton-des-neiges", collection: "volcans", titre: "Le Piton des Neiges", jeu: "bouclier-volcan-v2", parties: 2, aVerifier: true, sources: [],
    texte: "Ce volcan éteint culmine à environ 3 070 mètres : c'est le point le plus haut de l'île et de tout l'océan Indien occidental. Ses effondrements ont formé les trois cirques." },
  // Métiers lontan
  { id: "tresseur-vacoa", collection: "metiers", titre: "Le tresseur de vacoa", jeu: "puzzle-pei", parties: 1, aVerifier: true, sources: ["Île de La Réunion Tourisme, artisanat et maîtres artisans"],
    texte: "À Saint-Philippe, on tresse encore les feuilles de vacoa pour fabriquer nattes, bertels et soubiks. C'est un savoir-faire transmis de génération en génération." },
  { id: "distillateur-geranium", collection: "metiers", titre: "Le distillateur de géranium", jeu: "zardin-pei", parties: 4, aVerifier: true, sources: ["DAAF Réunion, filière plantes à parfum (2026)"],
    texte: "Dans les Hauts, de petits alambics distillent le géranium rosat pour en tirer une huile essentielle très recherchée en parfumerie." },
  // Objets du patrimoine
  deAlbum("bertel", "objets", "memory-pei", 5),
  deAlbum("soubik", "objets", "memory-pei", 6),
  deAlbum("gregue", "objets", "memory-pei", 7),
  // Mots créoles : se débloquent avec le nombre total de parties
  { id: "mot-pei", collection: "mots", titre: "Péi", jeu: "*", parties: 3, aVerifier: true, sources: [],
    texte: "« Péi » veut dire « pays ». Un fruit péi, un jeu péi : quelque chose qui vient de chez nous." },
  { id: "mot-lontan", collection: "mots", titre: "Lontan", jeu: "*", parties: 8, aVerifier: true, sources: [],
    texte: "« Lontan » veut dire « autrefois ». On parle des objets lontan, des métiers lontan, du temps lontan." },
  { id: "mot-kaz", collection: "mots", titre: "Kaz", jeu: "*", parties: 15, aVerifier: true, sources: [],
    texte: "« Kaz » veut dire « maison ». La kaz créole est un des symboles du patrimoine de l'île." },
  // Personnages historiques
  { id: "edmond-albius", collection: "personnages", titre: "Edmond Albius", jeu: "mariaz-la-vanille-v2", parties: 1, sources: TOUTES.find((c) => c.id === "vanille")!.sources,
    texte: "En 1841, à Sainte-Suzanne, Edmond Albius, un enfant esclave de 12 ans, invente le geste qui permet de marier la fleur de vanille à la main. Ce geste est encore utilisé aujourd'hui." },
];

/** Jeux dont les parties comptent pour une fiche (les identifiants du jeu sont sans « 3d: »). */
export const nettoyerJeu = (j: string) => j.replace("3d:", "");

/** Nombre de parties qu'il faut encore jouer pour débloquer une fiche (0 = débloquée). */
export function reste(f: Fiche, parJeu: Record<string, number>, total: number): number {
  const fait = f.jeu === "*" ? total : parJeu[nettoyerJeu(f.jeu)] || 0;
  return Math.max(0, f.parties - fait);
}

/** Nom du visuel futur d'une fiche (PNG à fournir plus tard), par exemple fruit-letchi.png. */
export function visuelFiche(f: Fiche): string {
  const c = COLLECTIONS.find((x) => x.id === f.collection)!;
  const nom = f.id.replace(/^mot-/, "");
  const prefixe = f.collection === "animaux" ? "animal" : c.prefixe;
  return `${prefixe}-${nom}.png`;
}
