// Mode découverte : ce qu'un visiteur peut vraiment essayer avant de s'abonner.
// Décision du 29/11/2026 : les cadenas partout décourageaient les visiteurs de la page
// abonnement. On ouvre donc un vrai avant-goût (une première étape, quelques jeux, le début
// de huit livres), le reste reste dans l'abonnement.

/** Nombre de pages offertes au début de ces livres. Les autres livres gardent couverture et résumé.
 *  Les deux formats d'un même livre (EPUB et PDF) sont listés, pour que l'extrait existe des deux côtés. */
export const EXTRAITS: Record<string, number> = {
  // Les huit livres choisis le 29/11/2026 pour porter l'extrait gratuit
  "50-superstitions-et-interdits-reunionnais-tome-i-la-nuit": 12,
  "30-contes-de-noel-a-la-reunion": 12,
  "mon-abecedaire-creole-reunionnais": 12,
  "kosa-in-shoz-80-devinettes-de-la-reunion": 12,
  "le-creole-reunionnais-tome-1-les-bases-essentielles": 12,
  "la-reunion-en-fleurs-voyage-illustre": 12,
  "saveurs-de-la-reunion-tome-1": 12,
  "saveurs-de-la-reunion-tome-1-epices-produits-et-accompagnements": 12,
  // Déjà ouverts depuis le mode découverte
  "100-proverbes-et-expressions-de-la-reunion-volume-1": 12,
};

export const extraitLivre = (slug?: string) => (slug && EXTRAITS[slug]) || 0;

/** Ce que l'abonnement ouvre, en trois lignes, pour la fiche d'un livre. */
export const AVANTAGES = [
  "Toute la bibliothèque Kwélafé, livres et nouveautés",
  "Le Coin des enfants, les jeux péi et les leçons de créole",
  "Sur téléphone, tablette et ordinateur, jusqu'à 3 appareils",
];

/** Prix de l'abonnement, tels qu'affichés sur la boutique. */
export const PRIX = { mois: "12,90 €", an: "115 €", anParMois: "9,58 €" };

/** Ce qui est offert, en une phrase, pour les encarts de l'app. */
export const PHRASE_DECOUVERTE =
  "Essayez gratuitement : la première étape de « Mon île, pas à pas », les douze premières pages de huit livres, les leçons de créole et trois jeux péi.";
