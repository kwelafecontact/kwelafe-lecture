// Kwélafé Studio : les quatre catégories et le classement des jeux.
// Classement proposé le 30/11/2026, à confirmer en jouant. Un jeu peut figurer dans deux catégories.
// Les identifiants « 3d:xxx » sont les jeux 3D (voir lib/jeux/jeux3d.ts), les autres les jeux 2D du catalogue.
export type CategorieStudio = { id: string; titre: string; accroche: string; couleur: string; jeux: string[] };

export const CATEGORIES_STUDIO: CategorieStudio[] = [
  { id: "anti-stress", titre: "Anti-stress", accroche: "Se détendre, sans compter les points.", couleur: "linear-gradient(135deg,#8fe0c8,#2a9d8f)",
    jeux: ["3d:canons-barachois", "3d:cascade-pei-v2", "3d:koup-kann-v2", "ramasse-les-letchis", "fusion-pei", "3d:zardin-pei", "puzzle-pei", "3d:match3-pei", "3d:kass-koko-v2", "3d:bichik-rush-v2"] },
  { id: "strategie", titre: "Stratégie", accroche: "Réfléchir un coup à l'avance.", couleur: "linear-gradient(135deg,#9aa8ff,#4a4ab0)",
    jeux: ["2048-pei", "3d:bouclier-volcan-v2", "3d:mariaz-la-vanille-v2", "3d:kar-pei", "rekolt-la", "3d:zoizodoku", "3d:blocs-de-kaz", "3d:route-littoral", "3d:plas-pei", "coulee-de-lave"] },
  { id: "quiz-famille", titre: "Quiz famille", accroche: "Qui connaît le mieux La Réunion ?", couleur: "linear-gradient(135deg,#ffb08a,#d9442b)",
    jeux: ["3d:kiz-pei", "3d:plas-pei", "oussa-i-le", "marche-des-jus", "memory-pei", "kel-fri-sa", "let-melanze"] },
  { id: "enfants", titre: "Coin des enfants", accroche: "Des jeux doux pour les petits.", couleur: "linear-gradient(135deg,#ffe08a,#e8a200)",
    jeux: ["3d:pourquoi-enfants", "3d:memory-faune-pei", "tap-tap-moustik", "memory-pei", "puzzle-pei", "3d:koup-koup", "3d:pete-petard-v3", "3d:kar-pei"] },
  { id: "nout-volcan", titre: "Nout Volcan", accroche: "Le Piton de la Fournaise et ses coulées, en 2D et en 3D.", couleur: "linear-gradient(135deg,#ff9a5a,#7a1a0e)",
    jeux: ["3d:bouclier-volcan-v2", "coulee-de-lave", "3d:volkan-la-pete"] },
  { id: "prevention", titre: "Prévention", accroche: "Protéger l'île, ses plantes et ses habitants.", couleur: "linear-gradient(135deg,#8bc34a,#2f8a6a)",
    jeux: ["3d:defrichage-pei"] },
];

/** Tous les jeux de Studio, sans doublon, dans l'ordre des catégories. */
export const JEUX_STUDIO: string[] = [...new Set(CATEGORIES_STUDIO.flatMap((c) => c.jeux))];

/** Les jeux qui ont leur propre page (pas de fiche) : on y entre directement. Images : public/studio/v3/<id>-c.webp. */
export type PageJeu = { id: string; titre: string; accroche: string; rayon: string; lien: string; image: string };
export const PAGES_JEUX_STUDIO: PageJeu[] = [
  { id: "quiz", titre: "Quiz péi", accroche: "Dix questions tirées des livres Kwélafé.", rayon: "quiz-famille", lien: "/jeux/quiz", image: "/studio/v3/quiz-c.webp" },
  { id: "devine-vite", titre: "Dévine vite !", accroche: "Une minute pour faire deviner un maximum de mots à son équipe.", rayon: "quiz-famille", lien: "/jeux/devine-vite", image: "/studio/v3/devine-vite-c.webp" },
  { id: "mots-fleches", titre: "Mo fléshé", accroche: "Les définitions en français, les réponses en créole.", rayon: "quiz-famille", lien: "/jeux/mots-fleches", image: "/studio/v3/mots-fleches-c.webp" },
];
