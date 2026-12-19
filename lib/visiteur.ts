import type { Session } from "./session";
import type { Client } from "./donnees";

// Visiteur anonyme (KW-04a) : quelqu'un qui arrive sans cookie voit le gratuit sans cliquer
// sur « Essayer sans compte ». Il n'a ni cookie, ni ligne en base, ni droit : aucun livre
// payant ne s'ouvre, aucune écriture n'est possible (les API exigent une vraie session).

export const SESSION_VISITEUR_ANONYME: Session = {
  cid: "visiteur-anonyme",
  email: "visiteur@kwelafe.invalid",
  prenom: "",
  visiteur: true,
};

export function clientAnonyme(): Client {
  return { id: SESSION_VISITEUR_ANONYME.cid, email: SESSION_VISITEUR_ANONYME.email, prenom: null, achats: [], abonne: false, cadeau_jusqu: null, maj: null };
}
