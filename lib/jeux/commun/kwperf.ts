// Branchement de KwFX Perf (public/jeux-3d/commun/kwelafe-fx-perf.js) dans les jeux dessinés en 2D.
// Chargement discret : si le fichier ne vient pas, le jeu continue sans (aucune erreur, aucun écran noir).
// Ce qu'apporte KwFX Perf à un jeu 2D : pas de temps fixe (le même jeu sur iPad 120 Hz et iPhone 30 Hz),
// vent par curl noise (les fruits se balancent naturellement), pools d'objets (moins de saccades).

export type KwPerf = {
  version: string;
  bruit: (graine: number) => { simplex2: (x: number, y: number) => number };
  curl2: (x: number, y: number, t: number, graine?: number) => { x: number; y: number };
  pasFixe: (o: { pas?: number; maxPas?: number; maj: (dt: number) => void }) => { avancer: (dt: number) => number; pasFaits: () => number; reinitialiser: () => void };
  pool: <T>(creer: () => T, reinit?: (o: T) => void, max?: number) => { prendre: () => T; rendre: (o: T) => void; stats: () => { crees: number; reutilises: number; rendus: number; libres: number } };
};

let promesse: Promise<KwPerf | null> | null = null;

/** Charge KwFX Perf une seule fois. Renvoie null s'il est absent : le jeu doit alors se passer de lui. */
export function chargerKwPerf(): Promise<KwPerf | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  const w = window as unknown as { KwFX_PERF?: KwPerf };
  if (w.KwFX_PERF) return Promise.resolve(w.KwFX_PERF);
  if (!promesse) promesse = new Promise((ok) => {
    const s = document.createElement("script");
    s.src = "/jeux-3d/commun/kwelafe-fx-perf.js?v=1"; s.async = true;
    s.onload = () => ok(w.KwFX_PERF ?? null);
    s.onerror = () => ok(null);
    document.head.appendChild(s);
  });
  return promesse;
}

/** Version synchrone : ce qui est déjà chargé, sans attendre. */
export const kwPerfPret = (): KwPerf | null => (typeof window === "undefined" ? null : ((window as unknown as { KwFX_PERF?: KwPerf }).KwFX_PERF ?? null));
