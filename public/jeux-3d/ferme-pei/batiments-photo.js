// Fèrm Péi : les bâtiments de travail modelés dans Blender, photographiés en vrai isométrique.
// Images fabriquées par outils/plantes-jeux/ (batiments.py, photographier-batiments.cjs). ?photos=0 rend les anciens dessins, ?iso=0 aussi (la photo est faite pour la vue isométrique).
import { BATS } from './batiments-photo-donnees.js';
const q = new URLSearchParams(location.search); export const actif = q.get('photos') !== '0' && q.get('iso') !== '0';
const imgs = new Map(), VERSION = 2;
function image(id) { let im = imgs.get(id); if (!im) { im = new Image(); im.decoding = 'async'; im.src = new URL('./img/batiments/' + id + '.webp?v=' + VERSION, import.meta.url).href; imgs.set(id, im); } return im.complete && im.naturalWidth > 0 ? im : null; }
export const connu = id => actif && !!BATS[id];
export function preparer(ids) { if (actif) for (const id of ids) if (BATS[id]) image(id); }
/** L'écriteau posé devant : nom, puis état en vert ou en rouge s'il y en a un. */
export function ecriteau(c, texte, x = 0, y = 26, etat = '', ok = true) {
  c.save(); c.font = '800 9px "Baloo 2", system-ui, sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'left'; const a = c.measureText(texte).width, b = etat ? c.measureText(etat).width + 7 : 0, l = a + b + 14;
  c.beginPath(); c.roundRect(x - l / 2, y, l, 14, 4); c.fillStyle = '#fff4d8'; c.fill(); c.lineWidth = 1.3; c.strokeStyle = '#5a3418'; c.stroke(); c.fillStyle = '#6b3f1c'; c.fillText(texte, x - l / 2 + 7, y + 7.5); if (etat) { c.fillStyle = ok ? '#2a7d43' : '#b8392b'; c.fillText(etat, x - l / 2 + 14 + a, y + 7.5); } c.restore();
}
/** Un gyrophare qui clignote, à la place de la fumée. */
export function gyrophare(c, id, t) { const b = BATS[id]; if (!b || b[4] == null || Math.sin(t * 13) < 0) return; const g = c.createRadialGradient(b[4], b[5], 1, b[4], b[5], 26); g.addColorStop(0, 'rgba(90,160,255,.95)'); g.addColorStop(1, 'rgba(60,120,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(b[4], b[5], 26, 0, 7); c.fill(); }
/** Un bâtiment, milieu de la façade en (0, 0). Rend false si l'image n'est pas là : le jeu garde alors son dessin. */
export function batiment(c, id, t, e = {}) {
  const b = actif && BATS[id], im = b && image(id); if (!im) return false; const [w, h, px, py, fx, fy] = b; c.drawImage(im, -px, -py, w, h);
  if (id === 'mare') { c.lineWidth = 1; for (let i = 0; i < 3; i++) { const p = (t * .16 + i / 3) % 1, x = [-30, 26, 4][i], y = [-14, -4, -22][i]; c.beginPath(); c.ellipse(x, y, 5 + p * 22, 2.5 + p * 11, 0, 0, 7); c.strokeStyle = `rgba(255,255,255,${.4 * (1 - p)})`; c.stroke(); } }
  if (fx != null && e.actif) for (let i = 0; i < 4; i++) { const p = (t * .32 + i / 4) % 1; c.beginPath(); c.ellipse(fx + Math.sin(p * 5 + i * 2) * 4 + p * 12, fy - 3 - p * 44, 4 + p * 10, 3.4 + p * 8, 0, 0, 7); c.fillStyle = `rgba(238,234,226,${.5 * Math.sin(Math.PI * Math.min(1, p + .12))})`; c.fill(); }
  return true;
}
