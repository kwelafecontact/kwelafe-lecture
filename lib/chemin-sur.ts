/** Un chemin du site, jamais une adresse extérieure (évite les redirections piégées). Vide si le chemin n'est pas sûr. */
export function cheminSur(s: unknown): string {
  return typeof s === "string" && /^\/[A-Za-z0-9/_:\-.]*$/.test(s) && !s.startsWith("//") && !s.includes("..") ? s : "";
}
