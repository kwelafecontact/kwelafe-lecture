// Jeux ouverts sans abonnement. Décision du 30/11/2026 au soir : les jeux sont réservés aux
// abonnés. Les autres voient les couvertures avec un cadenas et l'invitation à essayer 7 jours.
// (Avant, du 29/11 au 30/11, tous les jeux publiés étaient offerts comme porte d'entrée.)
// Seul le mot péi du jour reste ouvert : il donne une raison de revenir chaque jour.
export const JEUX_GRATUITS = new Set<string>([
  "3d:mot-pei",
]);
export const jeuGratuit = (id: string, troisD = false) => JEUX_GRATUITS.has(troisD ? `3d:${id}` : id);
