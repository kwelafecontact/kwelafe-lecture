// Jeux ouverts sans abonnement. Décision du 30/11/2026 au soir : les jeux sont réservés aux
// abonnés. Les autres voient les couvertures avec un cadenas et l'invitation à essayer 7 jours.
// (Avant, du 29/11 au 30/11, tous les jeux publiés étaient offerts comme porte d'entrée.)
// Seul le mot péi du jour reste ouvert : il donne une raison de revenir chaque jour.
export const JEUX_GRATUITS = new Set<string>([
  "3d:mot-pei",
]);
export const jeuGratuit = (id: string, troisD = false) => JEUX_GRATUITS.has(troisD ? `3d:${id}` : id);

/**
 * Kwélafé Studio (2 décembre 2026) : pour que les visiteurs puissent goûter avant de s'abonner,
 *  - le jeu du jour est jouable en entier, sans abonnement ;
 *  - tous les autres jeux terminés s'essaient : premier niveau (jeux en niveaux), une partie
 *    (jeux sans niveaux) ou trois minutes (jeux 3D).
 * Renvoie "complet", "essai" ou "ferme".
 */
export function modeAcces(id: string, troisD: boolean, o: { abonne: boolean; admin: boolean; demo: boolean; studio: boolean; jeuDuJour: string }): "complet" | "essai" | "ferme" {
  if (o.abonne || o.admin || o.demo || jeuGratuit(id, troisD)) return "complet";
  if (!o.studio) return "ferme";
  // 4 décembre 2026 : sur Studio, tous les jeux terminés sont gratuits. Les jeux pas finis restent dans « Bientôt disponibles ».
  // L'abonnement est un soutien au projet (voir la fenêtre d'accueil).
  return "complet";
}

/** Jeux 2D réservés aux abonnés dont l'essai gratuit est de 3 minutes de jeu (au lieu du premier niveau ou d'une partie). */
export const JEUX_ESSAI_3_MIN = new Set<string>(["ramasse-les-letchis"]);
