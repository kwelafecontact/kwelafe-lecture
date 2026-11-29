// Mode découverte : décision du 29/11/2026 au soir, tous les jeux publiés sont ouverts sans
// abonnement. Les jeux sont la porte d'entrée : on joue d'abord, on s'abonne ensuite pour les
// livres, le Coin des enfants et les leçons de créole.
import { JEUX_PUBLIES } from "./publies";

export const JEUX_GRATUITS = new Set<string>([
  ...JEUX_PUBLIES,
  "3d:mot-pei", // le mot péi du jour, qui donne une raison de revenir chaque jour
]);
export const jeuGratuit = (id: string, troisD = false) => JEUX_GRATUITS.has(troisD ? `3d:${id}` : id);
