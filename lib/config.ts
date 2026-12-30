// Lecture centralisée des réglages (variables d'environnement).
export const config = {
  // Mode de l'application : « studio » pour Kwélafé Studio (jeux seuls, 2,99 €/mois), sinon Kwélafé.
  studio: process.env.APP_MODE === "studio",
  // Mot qui, dans le nom du produit d'un contrat d'abonnement, désigne l'abonnement Studio.
  studioMot: (process.env.STUDIO_MOT || "studio").toLowerCase(),
  // 8/12/2026 : l'abonnement Kwélafé Studio est supprimé, les jeux sont gratuits. Plus aucun lien de paiement ici.
  // Adresse de Kwélafé Studio, pour le lien depuis l'app Kwélafé.
  studioUrl: (process.env.STUDIO_URL || "https://kwelafe-studio.kwelafe-contact.workers.dev").replace(/\/$/, ""),
  // Vente des jeux à l'unité (lib/studio-prix.ts). Fermée par défaut : tous les jeux restent offerts.
  studioVente: process.env.APP_MODE === "studio" && process.env.STUDIO_VENTE === "1",
  appUrl: (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, ""),
  sessionSecret: process.env.SESSION_SECRET || "",
  demo: process.env.DEMO_MODE === "1",
  adminEmails: (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
  // Empreinte (SHA-256) du code d'entrée administrateur de Studio : le code lui-même n'est écrit nulle part.
  studioAdminEmpreinte: process.env.STUDIO_ADMIN_EMPREINTE || "",
  shopUrl: (process.env.SHOPIFY_SHOP_URL || "https://kwelafeproduction.com").replace(/\/$/, ""),
  storeDomain: process.env.SHOPIFY_STORE_DOMAIN || "",
  shopId: process.env.SHOPIFY_SHOP_ID || "",
  abonnementUrl:
    process.env.SHOPIFY_BOUTIQUE_ABONNEMENT_URL ||
    "https://kwelafeproduction.com/pages/abonnement-bibliotheque-creole",
  caClientId: process.env.SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID || "",
  caClientSecret: process.env.SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_SECRET || "",
  adminClientId: process.env.SHOPIFY_ADMIN_CLIENT_ID || "",
  adminClientSecret: process.env.SHOPIFY_ADMIN_CLIENT_SECRET || "",
  adminToken: process.env.SHOPIFY_ADMIN_TOKEN || "",
  apiVersion: process.env.SHOPIFY_API_VERSION || "2026-10",
  webhookSecret: process.env.SHOPIFY_WEBHOOK_SECRET || "",
  abonneTags: (process.env.ABONNE_TAGS || "kwelafe-abonne")
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean),
};

export const UNIVERS = [
  { id: "horreur", nom: "Horreur et superstitions", emoji: "🌙", image: "/kwelafe/univers/univers-horreur.webp", couleur: "#4b3a78", clair: "#ece8f6" },
  { id: "biodiversite", nom: "Biodiversité", emoji: "🌿", image: "/kwelafe/univers/univers-biodiversite.webp", couleur: "#2e9d4f", clair: "#e2f4e7" },
  { id: "jeunesse", nom: "Enfants et jeunesse", emoji: "🧸", image: "/kwelafe/univers/univers-jeunesse.webp", couleur: "#e8a200", clair: "#fdf2d6" },
  { id: "creole", nom: "Apprendre le créole", emoji: "💬", image: "/kwelafe/univers/univers-creole.webp", couleur: "#1f6fb2", clair: "#e3effa" },
  { id: "patrimoine", nom: "Culture et patrimoine", emoji: "🏡", image: "/kwelafe/univers/univers-patrimoine.webp", couleur: "#b5562e", clair: "#f8e7dd" },
  { id: "cuisine", nom: "Cuisine et saveurs", emoji: "🍲", image: "/kwelafe/univers/univers-cuisine.webp", couleur: "#d6332a", clair: "#fde6e3" },
] as const;

export const CADEAUX: Record<string, number> = {
  "KW-BIB-CADEAU-3M": 3,
  "KW-BIB-CADEAU-6M": 6,
  "KW-BIB-CADEAU-12M": 12,
};
