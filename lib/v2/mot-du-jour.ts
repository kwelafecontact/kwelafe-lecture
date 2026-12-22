// Le mot kréol du jour du Coin des enfants, tiré des mots des livres. Change à minuit, heure de La Réunion.
import { mots } from "@/lib/apprendre";

export function motDuJour() {
  const tous = mots();
  const n = Math.floor((Date.now() + 4 * 3600 * 1000) / 86400000);
  return tous[n % tous.length];
}
