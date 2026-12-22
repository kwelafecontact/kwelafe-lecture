/** Un retour demandé dans l'adresse (?retour=/nouveau/enfants) : seulement un chemin de l'app, jamais un autre site. */
export function retourSur(valeur: string | string[] | undefined, defaut: string): string {
  const v = Array.isArray(valeur) ? valeur[0] : valeur;
  return v && v.startsWith("/") && !v.startsWith("//") && !v.includes("\\") ? v : defaut;
}
