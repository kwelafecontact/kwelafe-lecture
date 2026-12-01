// Le rendez-vous du mercredi : une sélection qui change toute seule chaque mercredi.
// Inspiré des applis jeunesse qui donnent un rendez-vous hebdomadaire aux enfants,
// pour qu'ils aient une raison de revenir sans qu'on ait besoin de rien publier à la main.
// La Réunion est à UTC+4 toute l'année.

const MS_JOUR = 86400000;
/** Premier mercredi de référence : 25 novembre 2026, minuit heure de La Réunion. */
const ORIGINE = Date.UTC(2026, 10, 24, 20, 0, 0);

/** Numéro de la semaine du rendez-vous (0 la semaine du 25 novembre 2026, puis +1 chaque mercredi). */
export function semaineRdv(maintenant = Date.now()): number {
  return Math.max(0, Math.floor((maintenant - ORIGINE) / (7 * MS_JOUR)));
}

/** Jours restants avant le prochain mercredi (0 = c'est aujourd'hui). */
export function joursAvantMercredi(maintenant = Date.now()): number {
  const j = new Date(maintenant + 4 * 3600000).getUTCDay(); // 0 dimanche … 3 mercredi
  return (3 - j + 7) % 7;
}

/** Tire `combien` éléments d'une liste, toujours les mêmes pendant une semaine, différents la semaine suivante. */
export function tirage<T>(liste: readonly T[], combien: number, graine = 0, maintenant = Date.now()): T[] {
  const n = liste.length;
  if (n === 0) return [];
  const depart = (semaineRdv(maintenant) + graine) * (n % 7 === 0 ? 5 : 7);
  const pris: T[] = [];
  for (let k = 0; k < Math.min(combien, n); k++) pris.push(liste[(depart + k) % n]);
  return pris;
}
