// Studio, phase 3 : capacités de l'appareil et profil de performance des jeux 3D.
// Le profil est écrit dans la même clé que public/jeux-3d/commun/premium.js (kw-profil-jeu) :
// les jeux le lisent déjà, rien à modifier de leur côté.
export type ProfilPerf = "auto" | "eco" | "equilibre" | "premium";

const CLE = "kw-profil-jeu";
// « Premium » correspond au profil « Élevé » du cadre commun des jeux.
const VERS_JEUX: Record<ProfilPerf, string> = { auto: "auto", eco: "eco", equilibre: "equilibre", premium: "eleve" };

export function lireProfilPerf(): ProfilPerf {
  try {
    const v = localStorage.getItem(CLE);
    if (v === "eco") return "eco";
    if (v === "equilibre") return "equilibre";
    if (v === "eleve" || v === "ultra") return "premium";
  } catch {}
  return "auto";
}

export function ecrireProfilPerf(p: ProfilPerf) {
  try { localStorage.setItem(CLE, VERS_JEUX[p]); } catch {}
}

export type Capacites = { webgl2: boolean; webgl: boolean; memoireGo: number | null; coeurs: number | null; tactile: boolean; mouvementReduit: boolean };

export function capacites(): Capacites {
  let webgl2 = false, webgl = false;
  try {
    const c = document.createElement("canvas");
    webgl2 = !!c.getContext("webgl2");
    webgl = webgl2 || !!(c.getContext("webgl") || c.getContext("experimental-webgl"));
  } catch {}
  const n = navigator as Navigator & { deviceMemory?: number };
  return {
    webgl2, webgl,
    memoireGo: typeof n.deviceMemory === "number" ? n.deviceMemory : null,
    coeurs: typeof n.hardwareConcurrency === "number" ? n.hardwareConcurrency : null,
    tactile: navigator.maxTouchPoints > 0,
    mouvementReduit: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false,
  };
}

/** Profil conseillé : Éco si l'appareil est modeste ou sans WebGL2, Équilibré sinon. Jamais Premium d'office. */
export function profilConseille(c: Capacites): { profil: ProfilPerf; raison: string } {
  if (!c.webgl) return { profil: "eco", raison: "Ton navigateur n'affiche pas les jeux 3D : les jeux 2D restent disponibles." };
  if (!c.webgl2) return { profil: "eco", raison: "Ton appareil utilise l'ancien mode d'affichage (WebGL 1) : le profil Éco est le plus fluide." };
  if ((c.memoireGo !== null && c.memoireGo <= 2) || (c.coeurs !== null && c.coeurs <= 4)) return { profil: "eco", raison: "Appareil modeste détecté : le profil Éco économise aussi la batterie." };
  return { profil: "equilibre", raison: "Ton appareil gère bien les jeux 3D : Équilibré est un bon compromis. Premium donne l'image la plus nette." };
}
