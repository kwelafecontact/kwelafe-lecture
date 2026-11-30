// Nout Léritaz : les carnets de recueil de la mémoire (nov. 2026).
// Types et nettoyage partagés entre l'application (navigateur) et le serveur.
// Un carnet n'est pas un journal intime : c'est un cahier de transmission entre un gramoun (ou un parent)
// qui raconte et un enfant qui recueille.

export type Auteur = "enfant" | "gramoun";
export type PageCarnet = { t: string; par: Auteur };

export type Carnet = {
  id: string;                          // identifiant du modèle de carnet (ex. obj-kalou)
  maj: number;                         // date de dernière modification (ms), sert à fusionner les appareils
  raconte: string;                     // prénom de celui ou celle qui raconte
  lien: string;                        // Grand-mère, Grand-père, Maman…
  recueille: string;                   // prénom de l'enfant qui recueille
  commune: string;
  date: string;                        // AAAA-MM-JJ
  pages: Record<string, PageCarnet>;   // "0".."9" (feuillets), "mot" (mot de la fin), "promesse"
  scelle: boolean;                     // carnet terminé et signé
};

export const LIENS = ["Grand-mère", "Grand-père", "Maman", "Papa", "Tante", "Oncle", "Voisin ou voisine", "Autre"] as const;

export const LIMITES = { nom: 40, lien: 30, commune: 40, page: 700, mot: 500, promesse: 200, carnets: 80 };

export const COMMUNES = [
  "Les Avirons", "Bras-Panon", "Cilaos", "L'Entre-Deux", "L'Étang-Salé", "La Plaine-des-Palmistes", "La Possession", "Le Port",
  "Le Tampon", "Les Trois-Bassins", "Petite-Île", "Saint-André", "Saint-Benoît", "Saint-Denis", "Saint-Joseph", "Saint-Leu",
  "Saint-Louis", "Saint-Paul", "Saint-Philippe", "Saint-Pierre", "Sainte-Marie", "Sainte-Rose", "Sainte-Suzanne", "Salazie",
];

export const ID_VALIDE = /^[a-z0-9-]{3,48}$/;
const CLES_PAGES = /^(\d|mot|promesse)$/;

export function carnetVide(id: string, aujourdhui: string): Carnet {
  return { id, maj: 0, raconte: "", lien: "", recueille: "", commune: "", date: aujourdhui, pages: {}, scelle: false };
}

const texte = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

/** Nettoie ce qui vient du navigateur ou de la base : types, longueurs, clés connues seulement. */
export function nettoyer(x: unknown): Carnet | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  const id = typeof o.id === "string" ? o.id : "";
  if (!ID_VALIDE.test(id)) return null;
  const pages: Record<string, PageCarnet> = {};
  if (o.pages && typeof o.pages === "object") {
    for (const [k, v] of Object.entries(o.pages as Record<string, unknown>)) {
      if (!CLES_PAGES.test(k) || !v || typeof v !== "object") continue;
      const p = v as Record<string, unknown>;
      const max = k === "mot" ? LIMITES.mot : k === "promesse" ? LIMITES.promesse : LIMITES.page;
      const t = texte(p.t, max);
      if (t.trim() === "") continue;
      pages[k] = { t, par: p.par === "gramoun" ? "gramoun" : "enfant" };
    }
  }
  const date = typeof o.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(o.date) ? o.date : "";
  return {
    id, pages, date,
    maj: Math.max(0, Math.min(Number(o.maj) || 0, 4_102_444_800_000)),
    raconte: texte(o.raconte, LIMITES.nom), lien: texte(o.lien, LIMITES.lien),
    recueille: texte(o.recueille, LIMITES.nom), commune: texte(o.commune, LIMITES.commune),
    scelle: o.scelle === true,
  };
}

/** Nombre de feuillets (questions) déjà écrits. */
export function feuilletsEcrits(c: Carnet, nb: number): number {
  let n = 0;
  for (let i = 0; i < nb; i++) if (c.pages[String(i)]?.t.trim()) n++;
  return n;
}

export const aDuContenu = (c: Carnet) => c.scelle || Object.values(c.pages).some((p) => p.t.trim() !== "");

/** Le rang de gardien selon le nombre de carnets scellés. */
export function rang(scelles: number): string {
  if (scelles >= 30) return "Gramoun de la mémoire";
  if (scelles >= 15) return "Grand gardien";
  if (scelles >= 5) return "Gardien de la mémoire";
  if (scelles >= 1) return "Ti gardien";
  return "Apprenti gardien";
}
