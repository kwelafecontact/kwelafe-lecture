// Kwélafé Studio : les dix badges. Chacun a un nom, une description, une condition et un état
// (verrouillé ou débloqué). L'état se calcule à partir des parties jouées et des fiches du carnet :
// il ne peut pas se perdre. Les conditions marquées « à valider » sont des choix de départ.
import { FICHES, COLLECTIONS, reste } from "./studio-carnet-donnees";
import { CATEGORIES_STUDIO } from "./studio";

export type Stats = { etoiles: number; parJeu: Record<string, number>; total: number; communes: number };
export type Badge = { id: string; nom: string; description: string; condition: string; visuel: string; progres: (s: Stats) => [number, number] };

const parties = (jeu: string, n: number) => (s: Stats): [number, number] => [Math.min(n, s.parJeu[jeu] || 0), n];
const collection = (id: string) => (s: Stats): [number, number] => {
  const fs = FICHES.filter((f) => f.collection === id);
  return [fs.filter((f) => reste(f, s.parJeu, s.total) === 0).length, fs.length];
};
const collections = (ids: string[]) => (s: Stats): [number, number] =>
  ids.map((i) => collection(i)(s)).reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
const anti = CATEGORIES_STUDIO.find((c) => c.id === "anti-stress")!.jeux.map((j) => j.replace("3d:", ""));

export const BADGES: Badge[] = [
  { id: "gardien-du-volcan", nom: "Gardien du volcan", description: "Tu veilles sur le Piton de la Fournaise.", condition: "Jouer 5 parties à Bouclier volcan", visuel: "badge-volcan.png", progres: parties("bouclier-volcan-v2", 5) },
  { id: "petit-planteur", nom: "Petit planteur", description: "Ton jardin péi pousse bien.", condition: "Jouer 5 parties à Zardin Péi", visuel: "badge-planteur.png", progres: parties("zardin-pei", 5) },
  { id: "expert-vanille", nom: "Expert de la vanille", description: "Tu maries les fleurs comme Edmond Albius.", condition: "Jouer 5 parties à M. Edmond Albius", visuel: "badge-vanille.png", progres: parties("mariaz-la-vanille-v2", 5) },
  { id: "explorateur-cirques", nom: "Explorateur des cirques", description: "Tu connais les lieux de l'île.", condition: "Jouer 5 parties à Oussa i lé ?", visuel: "badge-cirques.png", progres: parties("oussa-i-le", 5) },
  { id: "ami-du-lagon", nom: "Ami du lagon", description: "Des heures de jeux tranquilles.", condition: "Jouer 8 parties dans les jeux anti-stress (à valider)", visuel: "badge-lagon.png",
    progres: (s) => [Math.min(8, anti.reduce((a, j) => a + (s.parJeu[j] || 0), 0)), 8] },
  { id: "maitre-des-fruits", nom: "Maître des fruits péi", description: "Tous les fruits du carnet sont à toi.", condition: "Découvrir toutes les fiches Fruits péi", visuel: "badge-fruits.png", progres: collection("fruits") },
  { id: "memoire-des-gramouns", nom: "Mémoire des gramouns", description: "Tu gardes les objets et les gestes d'autrefois.", condition: "Découvrir les fiches Objets du patrimoine et Métiers lontan", visuel: "badge-patrimoine.png", progres: collections(["objets", "metiers"]) },
  { id: "champion-du-creole", nom: "Champion du créole", description: "Tu collectionnes les mots péi.", condition: "Découvrir toutes les fiches Mots créoles", visuel: "badge-creole.png", progres: collection("mots") },
  { id: "protecteur-biodiversite", nom: "Protecteur de la biodiversité", description: "Tu connais les plantes et les animaux de l'île.", condition: "Découvrir les fiches Plantes et Animaux", visuel: "badge-biodiversite.png", progres: collections(["plantes", "animaux"]) },
  { id: "voyageur", nom: "Voyageur de La Réunion", description: "Tu as fait un bon bout du tour de l'île.", condition: "Débloquer 12 communes du Tour de l'île", visuel: "badge-voyageur.png", progres: (s) => [Math.min(12, s.communes), 12] },
];
export const debloque = (b: Badge, s: Stats) => { const [a, c] = b.progres(s); return c > 0 && a >= c; };
void COLLECTIONS;
