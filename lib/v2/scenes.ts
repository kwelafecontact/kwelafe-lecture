// Les illustrations et les couleurs de la nouvelle direction (validée le 5/12/2026).
// Une couleur par portail, une scène peinte par entrée. Les images sont celles du dépôt :
// bandeaux peints, captures des vrais jeux, pictogrammes des portes, médaillons des avatars.
// Quand KWélafé fournira de nouvelles illustrations, c'est ici qu'on les remplace.

import { premier } from "@/lib/cf";

export const COULEURS = {
  vert: "#18432d",
  lagon: "#17657f",
  prune: "#6c3452",
  ocre: "#b26e12",
  brun: "#8a4b1f",
  indigo: "#3a4a86",
  vegetal: "#147c7b",
} as const;

/** La scène de chaque catégorie de jeux (identifiants de lib/jeux/espace.ts). */
export const SCENE_JEUX: Record<string, { image: string; couleur: string }> = {
  pei: { image: "/jeux-3d/letchi-express/vignette.webp", couleur: COULEURS.vert },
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
  { href: "/apprendre", nom: "Mot créole du jour", sous: "Un mot, sa voix, son livre", image: "/kwelafe/portes/porte-creole.webp", couleur: COULEURS.prune, picto: true },
  { href: "/ecole/jeux/plantes", nom: "Nature et volcan", sous: "Les plantes péi, la faune, le Piton", image: "/kwelafe/univers/univers-biodiversite.webp", couleur: COULEURS.vert },
  { href: "/univers/patrimoine", nom: "Lontan et patrimoine", sous: "Les kaz, les objets, les gramoun", image: "/kwelafe/univers/univers-patrimoine.webp", couleur: COULEURS.ocre },
  { href: "/jeux/quiz", nom: "Quiz péi", sous: "Ce que tu sais de l'île, par thème", image: "/studio/jeux/oussa-i-le-3.webp", couleur: COULEURS.lagon },
];

/** Le dernier jeu auquel ce joueur a joué, pour la carte « Reprendre ». */
export async function dernierJeu(cid: string): Promise<{ jeu: string; record: number } | null> {
  try {
    const l = await premier<{ jeu: string; record: number }>(
      "SELECT jeu, record FROM scores_jeux WHERE client_id = ? ORDER BY maj DESC LIMIT 1", cid);
    return l ?? null;
  } catch { return null; }
}
