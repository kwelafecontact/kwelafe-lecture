import { config } from "./config";
import type { Session } from "./session";

/** 29/11/2026 : le Coin des enfants est ouvert à tout le monde. Deux ateliers restent
 *  réservés à l'abonnement, « Mon premier créole » et la Fabrique à zistoir : cette fonction
 *  dit si la personne y a droit (abonnée, éditeur, démonstration ou élève d'une classe). */
export function accesEnfants(session: Session, abonne: boolean) {
  return abonne || !!session.admin || !!config.demo || !!session.eleve;
}
