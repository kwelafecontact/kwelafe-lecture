// Qui est « interne » : l'équipe, les codes de test, les démonstrations d'école.
// Sans ce tri, le tableau de bord confond nos propres essais avec de vrais lecteurs.
// C'est ce qui s'est passé le 1er décembre : 27 des 31 lectures enregistrées étaient les nôtres.
import type { Session } from "./session";
import { config } from "./config";

export function sessionInterne(s: Session | null): boolean {
  if (!s) return false;
  if (s.admin || s.testeur || s.eleve) return true;
  return config.adminEmails.includes((s.email || "").toLowerCase());
}

/** Condition SQL pour écarter les comptes internes d'un décompte portant sur `clients c`. */
export const SQL_PAS_INTERNE = `(c.id NOT LIKE 'eleve-%' AND c.id NOT LIKE 'test-%' AND LOWER(COALESCE(c.email,'')) NOT LIKE 'kwelafe%')`;
