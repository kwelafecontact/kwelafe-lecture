// Branchement de KwFX Gardiens (public/jeux-3d/commun/kwelafe-fx-gardiens.js) dans les jeux dessinés en 2D.
// Chargement discret : si le fichier ne vient pas, le jeu continue sans (aucune erreur, aucun écran noir).
// Seuls les gestes réellement faits par le joueur sont comptés.

export type FicheGardiens = {
  nom: string; richesse: string; menace: string; action: string; savoir: string; responsabilite: string; sources: string[];
  piliers: { nature: string; patrimoine: string; richesse: string; histoire: string; langue: string; gardien: string };
};
type Gd = { declarer: (f: FicheGardiens) => unknown; geste: (pilier: string, libelle: string, n?: number) => unknown; bilan: () => { lignes: { texte: string }[]; total: number } };

let promesse: Promise<Gd | null> | null = null;
const lu = (): Gd | null => (typeof window === "undefined" ? null : ((window as unknown as { KwFX_GARDIENS?: Gd }).KwFX_GARDIENS ?? null));

export function chargerKwGardiens(): Promise<Gd | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (lu()) return Promise.resolve(lu());
  if (!promesse) promesse = new Promise((ok) => {
    const s = document.createElement("script");
    s.src = "/jeux-3d/commun/kwelafe-fx-gardiens.js?v=1"; s.async = true;
    s.onload = () => ok(lu()); s.onerror = () => ok(null);
    document.head.appendChild(s);
  });
  return promesse;
}

/** Déclare la fiche du jeu une seule fois, puis compte un geste. Ne fait rien si le module n'est pas encore là. */
export function geste(fiche: FicheGardiens, pilier: keyof FicheGardiens["piliers"], libelle: string, n = 1) {
  const g = lu(); if (!g) return;
  try {
    const w = window as unknown as { __kwGdFiches?: Record<string, number> };
    const m = (w.__kwGdFiches ||= {});
    if (!m[fiche.nom]) { m[fiche.nom] = 1; g.declarer(fiche); }
    g.geste(pilier, libelle, Math.max(1, Math.round(n)));
  } catch { /* le jeu continue sans */ }
}

/** Lignes du bilan « Ce que tu as protégé aujourd'hui » ; liste vide si rien n'a été compté. */
export function lignesBilan(): string[] {
  const g = lu(); if (!g) return [];
  try { const b = g.bilan(); return b.total > 0 ? b.lignes.map((l) => l.texte).slice(0, 4) : []; } catch { return []; }
}
