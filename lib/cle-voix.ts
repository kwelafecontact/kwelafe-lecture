// La façon de fabriquer la clé d'un enregistrement. Partagée entre le studio, qui range,
// et l'app, qui joue : si les deux ne calculent pas la même clé, le son ne se retrouve pas.
//
// Quatre prises possibles par ligne :
//   kr    le créole, dit seul
//   kr-p  le créole dit dans une petite phrase, pour entendre l'intonation
//   fr    le français, dit seul
//   fr-p  le français dans une petite phrase
// Un mot dit tout seul sonne sec ; la phrase lui rend sa musique. Les deux servent :
// le mot seul pour vérifier une prononciation, la phrase pour apprendre à parler.
export type Langue = "kr" | "fr" | "kr-p" | "fr-p";

export const LANGUES: { id: Langue; nom: string; base: "kr" | "fr"; phrase: boolean }[] = [
  { id: "kr", nom: "Créole, mot seul", base: "kr", phrase: false },
  { id: "kr-p", nom: "Créole, dans une phrase", base: "kr", phrase: true },
  { id: "fr", nom: "Français, mot seul", base: "fr", phrase: false },
  { id: "fr-p", nom: "Français, dans une phrase", base: "fr", phrase: true },
];

/** Un identifiant court, lisible et stable, tiré du texte. */
export function identVoix(texte: string, secours = "mot") {
  const s = texte.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  return s || secours;
}

export const cleVoix = (serie: string, id: string, langue: Langue) => `${serie}/${id}/${langue}`;
export const cleValide = (c: string) => /^[a-z0-9-]+\/[a-z0-9-]{1,60}\/(kr|fr)(-p)?$/.test(c);
