// Les deux seuls contenus ouverts sans abonnement (mode visiteur compris) : deux jeux 2D.
// Les livres ne sont jamais ouverts, on n'en montre que la couverture et le résumé.
export const JEUX_GRATUITS = new Set(["memory-pei", "kosa-in-shoz"]);
export const jeuGratuit = (id: string, troisD = false) => JEUX_GRATUITS.has(troisD ? `3d:${id}` : id);
