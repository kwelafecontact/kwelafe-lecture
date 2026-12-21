import { config } from "./config";
import type { Session } from "./session";

/** 29/11/2026 : le Coin des enfants est ouvert à tout le monde. Deux ateliers restent
 *  réservés à l'abonnement, « Mon premier créole » et la Fabrique à zistoir : cette fonction
 *  dit si la personne y a droit (abonnée, éditeur, démonstration ou élève d'une classe). */
/** 21/12/2026 : plus d'abonnement, l'app est offerte. Tout le Coin des enfants est ouvert à tout le monde. */
export function accesEnfants(_session: Session, _abonne: boolean) {
  void config;
  return true;
}
