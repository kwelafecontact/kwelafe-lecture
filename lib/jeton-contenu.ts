// Jeton court qui autorise la lecture d'un livre précis (30 minutes).
import { signer, verifier } from "./session";

// Les livres-applications web chargent leurs pages au fil de la lecture : jeton de 8 heures.
export async function creerJetonContenu(clientId: string, livreId: string, email: string, duree = 30 * 60, extrait = 0) {
  return signer(extrait ? { c: clientId, l: livreId, e: email, x: extrait } : { c: clientId, l: livreId, e: email }, duree);
}

/** Pages offertes en extrait. Décision du 28/11/2026 : aucun extrait gratuit, on ne montre
 *  que la couverture et le résumé. La fonction est gardée pour pouvoir rouvrir les extraits
 *  d'une seule ligne si l'on change d'avis. */
export function tailleExtrait(_m: { type: string; pages?: unknown; fixe?: boolean }) {
  return 0;
}

export async function lireJetonContenu(jeton: string) {
  return verifier<{ c: string; l: string; e: string; x?: number }>(jeton);
}
