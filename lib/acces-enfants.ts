import { config } from "./config";
import type { Session } from "./session";

/** Le Coin des enfants fait partie de l'abonnement. Restent ouverts : l'éditeur,
 *  le mode démonstration et les élèves, qui entrent par le code de leur classe. */
export function accesEnfants(session: Session, abonne: boolean) {
  return abonne || !!session.admin || !!config.demo || !!session.eleve;
}
