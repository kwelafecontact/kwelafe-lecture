// Mode découverte : ce qu'un visiteur peut vraiment essayer avant de s'abonner.
// Décision du 29/11/2026 : les cadenas partout décourageaient les visiteurs de la page
// abonnement. On ouvre donc un vrai avant-goût (une première étape, quelques jeux, le début
// de trois livres), le reste reste dans l'abonnement.

/** Nombre de pages offertes au début de ces livres. Les autres livres gardent couverture et résumé. */
export const EXTRAITS: Record<string, number> = {
  "le-creole-reunionnais-tome-1-les-bases-essentielles": 14,
  "kosa-in-shoz-80-devinettes-de-la-reunion": 12,
  "100-proverbes-et-expressions-de-la-reunion-volume-1": 12,
};

export const extraitLivre = (slug?: string) => (slug && EXTRAITS[slug]) || 0;

/** Prix de l'abonnement, tels qu'affichés sur la boutique. */
export const PRIX = { mois: "12,90 €", an: "115 €", anParMois: "9,58 €" };

/** Ce qui est offert, en une phrase, pour les encarts de l'app. */
export const PHRASE_DECOUVERTE =
  "Essayez gratuitement : la première étape de « Mon île, pas à pas », le début de trois livres, les leçons de créole et trois jeux péi.";
