// Jeux ouverts sans abonnement. Décision du 30/11/2026 au soir : les jeux sont réservés aux
// abonnés. Les autres voient les couvertures avec un cadenas et l'invitation à essayer 7 jours.
// (Avant, du 29/11 au 30/11, tous les jeux publiés étaient offerts comme porte d'entrée.)
// Seul le mot péi du jour reste ouvert : il donne une raison de revenir chaque jour.
// 3 décembre 2026 : « Ramasse les letchis ! » est aussi ouvert à tous les visiteurs du site.
export const JEUX_GRATUITS = new Set<string>([
  "3d:mot-pei",
  "ramasse-les-letchis",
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
  return id === o.jeuDuJour ? "complet" : "essai";
}
