// Réglages de l'app, gardés sur l'appareil (localStorage) ; certains copiés en cookie pour que le serveur les lise.
export type Reglages = {
  taille: "normal" | "grand" | "tres-grand";
  theme: "clair" | "sepia" | "nuit";
  couleur: "lave" | "lagon" | "cirques" | "flamboyant" | "vanille" | "bourbon"; // couleur principale, aux couleurs de l'île
  animations: boolean;
  sons: boolean;
  format: "epub" | "pdf";
  objectif: number; // minutes de lecture par jour
  sansHorreur: boolean;
  limiteEnfants: number; // minutes par session dans le coin des enfants (0 = sans limite)
  profilAuto: boolean; // demander « qui joue ? » à chaque ouverture
  apprendreSansCoeurs: boolean;
  dys: boolean; // lecture facile : police OpenDyslexic, lettres et lignes espacées, texte aligné à gauche
  // Accessibilité de Studio (phase 3) : ne change rien tant qu'elle n'est pas activée
  contraste: boolean; // contraste renforcé
  daltonien: boolean; // couleurs lisibles par les daltoniens, avec un signe en plus de la couleur
  uneMain: boolean; // boutons principaux en bas de l'écran, à portée du pouce
  particulesReduites: boolean; // moins d'effets de confettis et de particules
  manette: boolean; // naviguer et jouer à la manette
};
export const DEFAUT: Reglages = { taille: "normal", theme: "clair", couleur: "lave", animations: true, sons: true, format: "epub", objectif: 15, sansHorreur: false, limiteEnfants: 0, profilAuto: true, apprendreSansCoeurs: false, dys: false, contraste: false, daltonien: false, uneMain: false, particulesReduites: false, manette: true };
const CLE = "kw-reglages";
export function lireReglages(): Reglages {
  try { return { ...DEFAUT, ...JSON.parse(localStorage.getItem(CLE) || "{}") }; } catch { return DEFAUT; }
}
export function appliquerReglages(r: Reglages) {
  const h = document.documentElement;
  h.dataset.taille = r.taille; h.dataset.theme = r.theme; h.dataset.couleur = r.couleur || "lave"; h.dataset.animations = r.animations ? "oui" : "non"; h.dataset.dys = r.dys ? "oui" : "non";
  h.dataset.contraste = r.contraste ? "oui" : "non"; h.dataset.daltonien = r.daltonien ? "oui" : "non"; h.dataset.unemain = r.uneMain ? "oui" : "non"; h.dataset.particules = r.particulesReduites ? "reduit" : "normal";
  const an = "; path=/; max-age=31536000; samesite=lax";
  document.cookie = `kw_sans_horreur=${r.sansHorreur ? 1 : 0}${an}`;
  document.cookie = `kw_format=${r.format}${an}`;
  document.cookie = `kw_objectif=${r.objectif}${an}`;
  document.cookie = `kw_dys=${r.dys ? 1 : 0}${an}`;
}
export function ecrireReglages(r: Reglages) {
  try { localStorage.setItem(CLE, JSON.stringify(r)); } catch {}
  appliquerReglages(r);
}
