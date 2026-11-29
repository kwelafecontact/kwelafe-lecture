// Mode découverte : ce qu'un visiteur peut vraiment essayer avant de s'abonner.
// Décision du 29/11/2026 : les cadenas partout décourageaient les visiteurs de la page
// abonnement. Sont ouverts à tous les jeux péi, le Coin des enfants (sauf « Mon premier
// créole » et la Fabrique à zistoir), les leçons de créole et le début de huit livres.
// L'abonnement, lui, ouvre toute la bibliothèque.

/** Nombre de pages offertes au début de ces livres (5 depuis le 29/11/2026 au soir : 12 pages, c'est trop pour un roman). Les autres livres gardent couverture et résumé.
 *  Les deux formats d'un même livre (EPUB et PDF) sont listés, pour que l'extrait existe des deux côtés. */
export const EXTRAITS: Record<string, number> = {
  // Les huit livres choisis le 29/11/2026 pour porter l'extrait gratuit
  "50-superstitions-et-interdits-reunionnais-tome-i-la-nuit": 5,
  "30-contes-de-noel-a-la-reunion": 5,
  "mon-abecedaire-creole-reunionnais": 5,
  "kosa-in-shoz-80-devinettes-de-la-reunion": 5,
  "le-creole-reunionnais-tome-1-les-bases-essentielles": 5,
  "la-reunion-en-fleurs-voyage-illustre": 5,
  "saveurs-de-la-reunion-tome-1": 5,
  "saveurs-de-la-reunion-tome-1-epices-produits-et-accompagnements": 5,
  // Déjà ouverts depuis le mode découverte
  "100-proverbes-et-expressions-de-la-reunion-volume-1": 5,
};

export const extraitLivre = (slug?: string) => (slug && EXTRAITS[slug]) || 0;

/** Ce que l'abonnement ouvre, en trois lignes, pour la fiche d'un livre. */
export const AVANTAGES = [
  "Toute la bibliothèque Kwélafé, livres et nouveautés",
  "« Mon premier créole » et la Fabrique à zistoir pour les enfants",
  "Sur téléphone, tablette et ordinateur, jusqu'à 3 appareils",
];

/** Prix de l'abonnement, tels qu'affichés sur la boutique. */
export const PRIX = { mois: "12,90 €", an: "115 €", anParMois: "9,58 €" };

/** Ce qui est offert, en une phrase, pour les encarts de l'app. */
export const PHRASE_DECOUVERTE =
  "Essayez gratuitement : tous les jeux péi, le Coin des enfants, les leçons de créole et les cinq premières pages de huit livres.";
