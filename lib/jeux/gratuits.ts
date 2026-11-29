// Mode découverte (29/11/2026) : trois jeux ouverts sans abonnement, pour que le visiteur
// puisse jouer tout de suite. Le mot péi du jour donne une raison de revenir chaque jour.
export const JEUX_GRATUITS = new Set(["3d:pete-petard-v3", "3d:mot-pei", "2048-pei"]);
export const jeuGratuit = (id: string, troisD = false) => JEUX_GRATUITS.has(troisD ? `3d:${id}` : id);
