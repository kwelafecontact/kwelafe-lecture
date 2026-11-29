/** Jour en cours à l'heure de La Réunion (UTC+4), sous la forme AAAA-MM-JJ. */
export function jourReunion(decalage = 0): string {
  return new Date(Date.now() + 4 * 3600e3 + decalage * 86400e3).toISOString().slice(0, 10);
}
