// Le seul contenu ouvert sans abonnement (mode visiteur compris) : le jeu Nouvel an.
// Les livres ne sont jamais ouverts, on n'en montre que la couverture et le résumé.
export const JEUX_GRATUITS = new Set(["3d:pete-petard-v3"]);
export const jeuGratuit = (id: string, troisD = false) => JEUX_GRATUITS.has(troisD ? `3d:${id}` : id);
