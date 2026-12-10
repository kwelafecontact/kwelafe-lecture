/* Cadence commune des letchis précieux des jeux 2D : un toutes les 3 à 5 minutes de jeu.
   Même règle que public/jeux-3d/commun/letchi-precieux.js (cadencePrecieux) : délai tiré au hasard
   entre 180 et 300 s, compté seulement quand la page est visible, mémorisé par jeu sur l'appareil. */
const MIN = 180, MAX = 300;
type Etat = { t: number; cible: number };
const tirer = () => MIN + Math.random() * (MAX - MIN);
let etat: Etat | null = null, cle = "", dernier = 0, depuisSauvegarde = 0, minuteur: ReturnType<typeof setInterval> | null = null;

function sauver() { try { localStorage.setItem(cle, JSON.stringify({ t: Math.round(etat!.t), cible: Math.round(etat!.cible) })); } catch { /* rien */ } }

function init() {
  if (typeof window === "undefined") return false;
  const nouvelleCle = "kw_precieux_cadence_2d_" + (location.pathname.split("/").filter(Boolean).pop() || "jeu");
  if (etat && cle === nouvelleCle) return true;
  cle = nouvelleCle; etat = { t: 0, cible: tirer() };
  try { const v = JSON.parse(localStorage.getItem(cle) || "null"); if (v && Number.isFinite(v.t) && Number.isFinite(v.cible) && v.cible >= MIN && v.cible <= MAX) etat = v; } catch { /* départ à zéro */ }
  dernier = performance.now(); depuisSauvegarde = 0;
  if (minuteur) clearInterval(minuteur);
  minuteur = setInterval(() => {
    const n = performance.now(), dt = Math.min(2, (n - dernier) / 1000); dernier = n;
    if (document.hidden || !etat) return;
    etat.t = Math.min(MAX, etat.t + dt); depuisSauvegarde += dt;
    if (depuisSauvegarde >= 5) { depuisSauvegarde = 0; sauver(); }
  }, 1000);
  return true;
}

export const cadencePrecieux = {
  MIN, MAX,
  /** Le délai est écoulé : un letchi précieux peut apparaître. */
  permis(): boolean { return init() && etat!.t >= etat!.cible; },
  /** Un letchi précieux vient d'apparaître : nouveau délai de 3 à 5 minutes. */
  utilise() { if (init()) { etat = { t: 0, cible: tirer() }; sauver(); } },
  /** permis() puis utilise() : renvoie true une seule fois par délai. */
  demander(): boolean { if (!init() || etat!.t < etat!.cible) return false; etat = { t: 0, cible: tirer() }; sauver(); return true; },
};
