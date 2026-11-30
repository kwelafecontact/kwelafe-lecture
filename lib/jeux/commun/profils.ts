// Profils graphiques et vibrations des jeux 2D Kwélafé.
// Le choix est gardé sur l'appareil. « Auto » laisse le gestionnaire de performances décider (il baisse seul la qualité si le jeu ralentit).
// Les autres profils fixent le point de départ : résolution maximale et niveau de qualité initial. Le gestionnaire peut toujours baisser en dessous si l'appareil peine.

export type Profil = "auto" | "eco" | "equilibre" | "eleve" | "ultra";

export const PROFILS: { id: Profil; nom: string; txt: string }[] = [
  { id: "auto", nom: "Auto", txt: "Le jeu s'adapte à ton appareil" },
  { id: "eco", nom: "Éco", txt: "Économise la batterie, image simple" },
  { id: "equilibre", nom: "Équilibré", txt: "Bon compromis pour téléphone et tablette" },
  { id: "eleve", nom: "Élevé", txt: "Image nette et effets complets" },
  { id: "ultra", nom: "Ultra", txt: "Netteté maximale, pour les appareils puissants" },
];

/** Résolution maximale (points par pixel CSS) et niveau initial du gestionnaire de performances (0 bas, 1 moyen, 2 haut). */
export const REGLAGE_PROFIL: Record<Exclude<Profil, "auto">, { dpr: number; niveau: number }> = {
  eco: { dpr: 1, niveau: 0 },
  equilibre: { dpr: 1.25, niveau: 1 },
  eleve: { dpr: 1.75, niveau: 2 },
  ultra: { dpr: 2, niveau: 2 },
};

const CLE_PROFIL = "kw-profil-jeu";
const CLE_VIB = "kw-vibrations";

export function lireProfil(): Profil {
  try { const v = localStorage.getItem(CLE_PROFIL); if (v && PROFILS.some((p) => p.id === v)) return v as Profil; } catch { /* rien */ }
  return "auto";
}
export function ecrireProfil(p: Profil) { try { localStorage.setItem(CLE_PROFIL, p); } catch { /* rien */ } }

/** Vibrations légères : actives par défaut là où le navigateur les permet (Android), désactivables. iOS Safari ne les propose pas. */
export function vibrationsPossibles(): boolean { return typeof navigator !== "undefined" && typeof navigator.vibrate === "function"; }
export function vibrationsActives(): boolean { try { return localStorage.getItem(CLE_VIB) !== "0"; } catch { return true; } }
export function ecrireVibrations(v: boolean) { try { localStorage.setItem(CLE_VIB, v ? "1" : "0"); } catch { /* rien */ } }
export function vibrer(motif: number | number[]) {
  if (!vibrationsPossibles() || !vibrationsActives()) return;
  try { navigator.vibrate(motif); } catch { /* rien */ }
}
