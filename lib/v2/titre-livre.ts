/** Certaines fiches importées ont encore un slug technique comme titre. */
export function titreLivreAffiche(livre: { titre: string; slug: string }): string {
  const { titre, slug } = livre;
  const base = slug.replace(/-\d+$/, "");
  const normalise = titre.toLocaleLowerCase("fr-FR");
  if (normalise !== base.toLocaleLowerCase("fr-FR") && normalise !== slug.toLocaleLowerCase("fr-FR")) return titre;
  return titre.replace(/-/g, " ").replace(/^\p{L}/u, (lettre) => lettre.toLocaleUpperCase("fr-FR"));
}
