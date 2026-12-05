// RÈGLE DU 5 DÉCEMBRE 2026 : tous les jeux publiés sont gratuits, en entier, pour tout le monde
// (abonné ou non, avec ou sans compte). Plus de cadenas, plus d'essai de trois minutes, plus de
// niveaux bloqués par l'absence d'abonnement. Ce qui peut se payer, ce sont uniquement les extras
// optionnels (voir lib/extras.ts) : jamais le jeu de base, jamais ce qui est nécessaire pour finir
// ou comprendre le jeu.
// (Historique : 29-30/11 tous ouverts, 30/11 au soir jeux réservés aux abonnés, 2-4/12 essais gratuits.)
export const jeuGratuit = (_id?: string, _troisD = false): boolean => true;

/**
 * Accès à un jeu. Toujours « complet » : la valeur « essai » et la valeur « ferme » ne sont plus
 * renvoyées, mais le type les garde pour que les cadres de jeu existants compilent sans changement.
 */
export function modeAcces(_id: string, _troisD: boolean, _o?: { abonne?: boolean; admin?: boolean; demo?: boolean; studio?: boolean; jeuDuJour?: string }): "complet" | "essai" | "ferme" {
  return "complet";
}

/** Plus aucun essai chronométré : liste vide, conservée pour CadreJeu.tsx. */
export const JEUX_ESSAI_3_MIN = new Set<string>();
