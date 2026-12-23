// Fèrm Péi : les vraies plantes du Directeur d'effets (modèles Blender), photographiées à huit âges, et leurs récoltes.
// Images fabriquées par outils/plantes-jeux/ (photographier.cjs --jeu ferme, epices.py, ranger-ferme.cjs). ?photos=0 rend les anciens dessins.
import { PIED, RECOLTES, CASE, COLONNES } from './plantes-photo-donnees.js';
export const RECOLTES_ID = RECOLTES;
export const actif = new URLSearchParams(location.search).get('photos') !== '0';
const AGES = [0.08, 0.18, 0.3, 0.43, 0.56, 0.7, 0.85, 1], C = 256, imgs = new Map(), VERSION = 1;
const adresse = nom => new URL('./img/plantes/' + nom + '.webp?v=' + VERSION, import.meta.url).href;
function image(nom) {
  let im = imgs.get(nom); if (!im) { im = new Image(); im.decoding = 'async'; im.src = adresse(nom); imgs.set(nom, im); }
  return im.complete && im.naturalWidth > 0 ? im : null;
}
/** À appeler dès qu'une graine est débloquée : l'image est là quand on sème. */
export function preparer(ids) { if (actif) for (const id of ids) if (PIED[id]) image(id); }
// t : taille à l'image par rapport à la taille du jeu ; tuteur : le piquet ou la tonnelle a sa taille dès le premier jour ;
// fruits : où montrer la récolte quand la plante est mûre [x, y, taille] en parts de la taille, pour savoir quoi cueillir.
const REG = {
  mayi: { t: 1.45, fruits: [[-0.16, -0.30, 0.42], [0.20, -0.36, 0.38]] }, fouraj: { t: 1.45 }, patat: { t: 1.55, fruits: [[-0.20, 0.02, 0.36], [0.16, 0.05, 0.32]] },
  kann: { t: 1.75 }, frez: { t: 1.35, fruits: [[-0.26, -0.03, 0.22], [0.10, 0.03, 0.24], [0.28, -0.08, 0.20]] }, anana: { t: 1.45, fruits: [[0, -0.34, 0.50]] },
  letchi: { t: 1.75, fruits: [[-0.46, -0.52, 0.15], [-0.36, -0.44, 0.16], [-0.12, -0.78, 0.15], [-0.02, -0.68, 0.16], [0.34, -0.62, 0.15], [0.44, -0.52, 0.16], [0.14, -0.38, 0.16], [0.22, -0.98, 0.14], [-0.30, -0.94, 0.14]] },
  vanilie: { t: 1.35, tuteur: 1 }, tomat: { t: 1.45, tuteur: 1, fruits: [[-0.24, -0.26, 0.24], [0.04, -0.42, 0.24], [0.26, -0.20, 0.24]] }, piman: { t: 1.4, fruits: [[-0.26, -0.52, 0.26], [0.22, -0.62, 0.26], [0.04, -0.40, 0.24]] },
  bred: { t: 1.3 }, manyok: { t: 1.5, fruits: [[0.02, 0.0, 0.46]] }, kristofin: { t: 2.7, tuteur: 1, fruits: [[-0.55, -0.62, 0.30], [-0.10, -0.40, 0.32], [0.35, -0.55, 0.30], [0.66, -0.78, 0.28]] },
  giraumon: { t: 1.65, fruits: [[-0.06, 0.0, 0.42]] }, lentil: { t: 1.25 }, kafecerize: { t: 1.4 }, jirof: { t: 1.55 }, mizkad: { t: 1.5 }, pwav: { t: 1.45, tuteur: 1 }, kanel: { t: 1.4 },
  geranium: { t: 1.35 }, vetiver: { t: 1.5 }, baierose: { t: 1.4 }, ylang: { t: 1.5 },
};
/** Plantes montrées une seule fois au milieu de la parcelle. */
export const SEULES = { letchi: 1, kristofin: 1 };
let planche = null; const cases = new Map();
/** La récolte d'une culture (ou un produit de la réserve) sur un petit canevas ; null tant que la planche n'est pas arrivée. */
export function recolte(id) {
  if (!actif || !planche) return null; if (cases.has(id)) return cases.get(id);
  const i = RECOLTES.indexOf(id); if (i < 0) return null;
  const cv = document.createElement('canvas'); cv.width = cv.height = CASE; cv.getContext('2d').drawImage(planche, i % COLONNES * CASE, Math.floor(i / COLONNES) * CASE, CASE, CASE, 0, 0, CASE, CASE); cases.set(id, cv); return cv;
}
export const pret = !actif ? Promise.resolve(false) : new Promise(ok => { const im = new Image(); im.onload = () => { planche = im; ok(true); }; im.onerror = () => ok(false); im.src = adresse('recoltes'); });
/** Dessine la plante, pied au sol en (0, 0). g : âge de 0 à 1 ; s : taille du jeu ; mur : prête à cueillir. Rend false si l'image n'est pas là. */
export function plante(c, id, g, s, mur) {
  if (!actif || !PIED[id]) return false; const im = image(id); if (!im) return false;
  const a = Math.max(0, Math.min(1, g)), r = REG[id] || { t: 1.4 }, n = AGES.length - 1; let i = AGES.findIndex(x => x > a) - 1; if (a >= 1) i = n; else if (i < 0) i = 0;
  const suiv = Math.min(n, i + 1), u = suiv === i ? 0 : Math.max(0, (a - AGES[i]) / (AGES[suiv] - AGES[i])), f = Math.max(0, (u - 0.7) / 0.3), T = s * r.t * (r.tuteur ? 1 : 0.38 + 0.62 * Math.min(1, a / 0.75)), al = c.globalAlpha;
  const vue = (k, o) => { if (o > 0.01) { c.globalAlpha = al * o; c.drawImage(im, k * C, 0, C, C, -T / 2, -T * PIED[id][k], T, T); } };
  vue(i, 1 - f * f); if (suiv !== i) vue(suiv, 1 - (1 - f) * (1 - f)); c.globalAlpha = al;
  if ((mur || a >= 0.995) && r.fruits) { const p = recolte(id); if (p) for (const [x, y, k] of r.fruits) { const d = k * s; c.drawImage(p, x * s - d / 2, y * s - d / 2, d, d); } }
  return true;
}
