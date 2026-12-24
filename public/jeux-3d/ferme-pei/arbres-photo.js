// Fèrm Péi : les arbres en images isométriques. Tamarin des Hauts, tan rouge, filao, manguier, cocotier, bananier et bougainvillier viennent des plantes vivantes du Directeur d'effets ;
// flamboyant, eucalyptus, souche et jeune plant de outils/plantes-jeux/arbres.py. Images : photographier-arbres.cjs. ?photos=0 ou ?iso=0 rendent les anciens dessins.
import { ARBRES } from './arbres-photo-donnees.js';
const q = new URLSearchParams(location.search); export const actif = q.get('photos') !== '0' && q.get('iso') !== '0';
const imgs = new Map(), VERSION = 1;
function image(id) { let im = imgs.get(id); if (!im) { im = new Image(); im.decoding = 'async'; im.src = new URL('./img/arbres/' + id + '.webp?v=' + VERSION, import.meta.url).href; imgs.set(id, im); } return im.complete && im.naturalWidth > 0 ? im : null; }
export function preparer(ids = Object.keys(ARBRES)) { if (actif) for (const id of ids) if (ARBRES[id]) image(id); }
// (x, y) : sa place sur la carte, qui le retourne une fois sur deux pour que deux voisins ne soient pas jumeaux. Rend false si l'image n'est pas là. */
/** Une fleur de plate-bande, de la jeune pousse à la touffe fleurie ; elle penche et pâlit quand elle a soif. */
export function fleur(c, nom, g, soif, bal, graine = 0) {
  const a = actif && ARBRES['fl-' + nom], im = a && image('fl-' + nom); if (!im) return false; const [w, h, px, py] = a, k = .36 + .64 * g; c.save(); c.rotate(bal); c.scale(graine % 2 ? -k : k, k); if (soif) c.globalAlpha *= .72; c.drawImage(im, -px, -py, w, h); c.restore(); return true;
}
/** Un arbre, pied au sol en (0, 0). */
export function arbre(c, id, x = 0, y = 0) {
  const a = actif && ARBRES[id], im = a && image(id); if (!im) return false; const [w, h, px, py] = a, n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453, r = n - Math.floor(n), k = .93 + .14 * ((r * 7) % 1);
  c.save(); c.scale(r < .5 ? -k : k, k); c.drawImage(im, -px, -py, w, h); c.restore(); return true;
}
