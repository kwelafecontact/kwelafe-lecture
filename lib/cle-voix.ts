// La façon de fabriquer la clé d'un enregistrement. Partagée entre le studio, qui range,
// et l'app, qui joue : si les deux ne calculent pas la même clé, le son ne se retrouve pas.
export type Langue = "kr" | "fr";

/** Un identifiant court, lisible et stable, tiré du texte. */
export function identVoix(texte: string, secours = "mot") {
  const s = texte.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  return s || secours;
}

export const cleVoix = (serie: string, id: string, langue: Langue) => `${serie}/${id}/${langue}`;
export const cleValide = (c: string) => /^[a-z0-9-]+\/[a-z0-9-]{1,60}\/(kr|fr)$/.test(c);
