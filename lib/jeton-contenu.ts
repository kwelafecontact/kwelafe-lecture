// Jeton court qui autorise la lecture d'un livre précis (30 minutes).
import { signer, verifier } from "./session";
import { extraitLivre } from "./decouverte";

// Les livres-applications web chargent leurs pages au fil de la lecture : jeton de 8 heures.
export async function creerJetonContenu(clientId: string, livreId: string, email: string, duree = 30 * 60, extrait = 0) {
  return signer(extrait ? { c: clientId, l: livreId, e: email, x: extrait } : { c: clientId, l: livreId, e: email }, duree);
}

/** Pages offertes en extrait. Mode découverte du 29/11/2026 : seuls les livres listés dans
 *  lib/decouverte.ts sont ouverts en début de lecture, les autres gardent couverture et résumé. */
export function tailleExtrait(_m: { type: string; pages?: unknown; fixe?: boolean }, slug?: string) {
  return extraitLivre(slug);
}

export async function lireJetonContenu(jeton: string) {
  return verifier<{ c: string; l: string; e: string; x?: number }>(jeton);
}
