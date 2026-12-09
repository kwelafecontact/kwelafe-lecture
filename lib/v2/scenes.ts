// Les illustrations et les couleurs de la nouvelle direction (validée le 5/12/2026).
// Une couleur par portail, une scène peinte par entrée. Les images sont celles du dépôt :
// bandeaux peints, captures des vrais jeux, pictogrammes des portes, médaillons des avatars.
// Quand KWélafé fournira de nouvelles illustrations, c'est ici qu'on les remplace.

import { premier } from "@/lib/cf";
import { titreOuvert } from "@/lib/studio-jeu";

export const COULEURS = {
  vert: "#295c48",
  lagon: "#187c9b",
  prune: "#6949a0",
  ocre: "#b84d2e",
  brun: "#a84f63",
  indigo: "#365a9a",
  vegetal: "#0c7169",
} as const;

/** La scène de chaque catégorie de jeux (identifiants de lib/jeux/espace.ts). */
export const SCENE_JEUX: Record<string, { image: string; couleur: string }> = {
  pei: { image: "/studio/jeux/letchi-express-2.webp", couleur: COULEURS.vert },
  quiz: { image: "/studio/jeux/oussa-i-le-3.webp", couleur: COULEURS.lagon },
  mots: { image: "/kwelafe/bandeaux/bandeau-creole.webp", couleur: COULEURS.prune },
  patrimoine: { image: "/studio/jeux/puzzle-pei-2.webp", couleur: COULEURS.brun },
  strategie: { image: "/studio/jeux/plas-pei-3.webp", couleur: COULEURS.indigo },
  famille: { image: "/visuels/jeux-famille.webp", couleur: COULEURS.ocre },
};
/** Scène de repli quand une catégorie neuve n'a pas encore son illustration. */
export const SCENE_DEFAUT = { image: "/kwelafe/bandeaux/bandeau-jeux.webp", couleur: COULEURS.vert };

/** Les quatre grandes portes du Coin des enfants. */
export const PORTES_ENFANTS = [
  { href: "/enfants/zistoir", nom: "Mes zistoir", image: "/kwelafe/portes/porte-zistoir.webp", couleur: COULEURS.vert },
  { href: "/enfants/puzzle", nom: "Mes jeux", image: "/kwelafe/portes/porte-puzzle.webp", couleur: COULEURS.vegetal },
  { href: "/enfants/coloriage", nom: "Mes coloriages", image: "/kwelafe/portes/porte-colorier.webp", couleur: COULEURS.prune },
  { href: "/enfants/creole", nom: "Mes mots créoles", image: "/kwelafe/portes/porte-creole.webp", couleur: COULEURS.ocre },
];

/** Les rayons du portail Apprendre, sous le parcours de créole. */
export const RAYONS_APPRENDRE = [
  { href: "/apprendre", nom: "Mots et expressions créoles", sous: "Écouter et apprendre à son rythme", image: "/kwelafe/portes/porte-creole.webp", couleur: COULEURS.prune, picto: true },
  { href: "/ecole/jeux/plantes", nom: "Les plantes péi", sous: "Reconnais les plantes de La Réunion", image: "/kwelafe/univers/univers-biodiversite.webp", couleur: COULEURS.vert },
  { href: "/univers/patrimoine", nom: "Lontan et patrimoine", sous: "Les kaz, les objets, les gramoun", image: "/kwelafe/univers/univers-patrimoine.webp", couleur: COULEURS.ocre },
  { href: "/jeux/quiz", nom: "Quiz péi", sous: "Ce que tu sais de l'île, par thème", image: "/studio/jeux/oussa-i-le-3.webp", couleur: COULEURS.lagon },
];

/** Le dernier jeu auquel ce joueur a joué, pour la carte « Reprendre ». */
export async function dernierJeu(cid: string, admin = false): Promise<{ jeu: string; record: number } | null> {
  try {
    const l = await premier<{ jeu: string; record: number }>(
      "SELECT jeu, record FROM scores_jeux WHERE client_id = ? ORDER BY maj DESC LIMIT 1", cid);
    // Un jeu encore en chantier n'est jamais proposé en « Reprendre », sauf à l'éditeur.
    if (l && !admin && titreOuvert(l.jeu) === null) return null;
    return l ?? null;
  } catch { return null; }
}
