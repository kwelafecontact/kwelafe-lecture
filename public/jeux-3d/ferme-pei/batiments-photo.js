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
/** Une barque ou le bateau : balancement sur l'eau, sillage, nom peint sur le bordé, lampe la nuit. dir -1 : vers la gauche. */
export function navire(c, id, t, { dir = 1, echoue = false, moteur = false, nuit = false, nom = '', demi = 2.7 } = {}) {
  const b = actif && BATS[id], im = b && image(id); if (!im) return false; const L = demi * 28 * .707; c.save(); c.scale(dir < 0 ? -1 : 1, 1);
  if (!echoue) { c.lineWidth = 1.3; for (let i = 0; i < 2; i++) { const p = (t * .22 + i / 2) % 1; c.save(); c.transform(.707, .354, -.707, .354, 0, 0); c.beginPath(); c.ellipse(0, 0, demi * 28 + 6 + p * 16, demi * 7.5 + 5 + p * 12, 0, 0, 7); c.strokeStyle = `rgba(255,255,255,${.5 * (1 - p)})`; c.stroke(); c.restore(); }
    if (moteur) for (let k = 1; k <= 4; k++) { const p = (t * .9 + k / 4) % 1; c.beginPath(); c.ellipse(-L - 6 - p * 40, -L / 2 - 2 - p * 20, 5 + p * 11, 2.4 + p * 5, .46, 0, 7); c.fillStyle = `rgba(255,255,255,${.55 * (1 - p)})`; c.fill(); }
    c.translate(0, Math.sin(t * 1.6) * 1.3); c.rotate(Math.sin(t * 1.1) * .012); }
  c.drawImage(im, -b[2], -b[3], b[0], b[1]);
  if (nom) { c.save(); c.transform(.707, .354, 0, 1, -8, 6); if (dir < 0) c.scale(-1, 1); c.font = '800 7.5px "Baloo 2", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 1.6; c.strokeStyle = 'rgba(20,24,40,.55)'; c.strokeText(nom, 0, 0); c.fillStyle = '#fff'; c.fillText(nom, 0, 0); c.restore(); }
  if (nuit && b[4] != null) { const g = c.createRadialGradient(b[4], b[5], 1, b[4], b[5], 30); g.addColorStop(0, 'rgba(255,226,140,.9)'); g.addColorStop(1, 'rgba(255,190,80,0)'); c.fillStyle = g; c.beginPath(); c.arc(b[4], b[5], 30, 0, 7); c.fill(); }
  c.restore(); return true;
}
/** Un bâtiment, milieu de la façade en (0, 0). Rend false si l'image n'est pas là : le jeu garde alors son dessin. */
export function batiment(c, id, t, e = {}) {
  const b = actif && BATS[id], im = b && image(id); if (!im) return false; const [w, h, px, py, fx, fy] = b; c.drawImage(im, -px, -py, w, h);
  if (id === 'mare') { c.lineWidth = 1; for (let i = 0; i < 3; i++) { const p = (t * .16 + i / 3) % 1, x = [-30, 26, 4][i], y = [-14, -4, -22][i]; c.beginPath(); c.ellipse(x, y, 5 + p * 22, 2.5 + p * 11, 0, 0, 7); c.strokeStyle = `rgba(255,255,255,${.4 * (1 - p)})`; c.stroke(); } }
  if (fx != null && e.actif) for (let i = 0; i < 4; i++) { const p = (t * .32 + i / 4) % 1; c.beginPath(); c.ellipse(fx + Math.sin(p * 5 + i * 2) * 4 + p * 12, fy - 3 - p * 44, 4 + p * 10, 3.4 + p * 8, 0, 0, 7); c.fillStyle = `rgba(238,234,226,${.5 * Math.sin(Math.PI * Math.min(1, p + .12))})`; c.fill(); }
  return true;
}

// ------------------------------------------------------------ l'eau qui bouge sur les photos : x, y (hauteur), z en mètres, comme dans batiments.py
const pt = (x, y, z) => [(x - z) * 19.8, (x + z) * 9.9 - y * 24.25];
const paroi = (x, y) => { const t = Math.max(0, Math.min(1, y / 5.6)), m = a => 1 / (1 + Math.exp(-(t - a) * 26)); return -.25 - t - .75 * m(.34) - .65 * m(.72) - .38 * Math.exp(-((x / 1.15) ** 2)); };
const FILETS = [[-.66, .34], [.02, .6], [.74, .28]].map(([x, w]) => ({ w, p: Array.from({ length: 15 }, (_, i) => { const t = i / 14, y = 5.2 * (1 - t) + .15 * t; return pt(x, y, paroi(x, y) + .42 + .3 * Math.sin(Math.min(1, t * 1.5) * Math.PI / 2)); }) }));
function anneaux(c, [x, y], r, t, k = 3, a = .5) { c.lineWidth = 1.1; for (let i = 0; i < k; i++) { const p = (t * .32 + i / k) % 1; c.beginPath(); c.ellipse(x, y, r * (.2 + p), r * (.1 + p / 2), 0, 0, 7); c.strokeStyle = `rgba(255,255,255,${a * (1 - p)})`; c.stroke(); } }
/** La cascade : l'eau court le long des trois filets, l'écume et la brume montent au pied. */
export function cascade(c, t) {
  if (!batiment(c, 'cascade', t)) return false; c.lineCap = 'round';
  for (const { w, p } of FILETS) { const n = Math.round(w * 26); for (let i = 0; i < n; i++) { const u = ((i * .618) % 1 - .5) * w * 22, f = ((t * (.55 + (i % 3) * .09) + i * .381) % 1) * 13, j = Math.floor(f), g = f - j, a = p[j], b = p[j + 1]; const k = .75 + .75 * j / 14, x = a[0] + (b[0] - a[0]) * g + u * k, y = a[1] + (b[1] - a[1]) * g + u * k * .5; c.strokeStyle = i % 3 ? 'rgba(255,255,255,.85)' : 'rgba(150,200,212,.7)'; c.lineWidth = i % 3 ? 1.5 : 1.1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (b[0] - a[0]) * .7, y + (b[1] - a[1]) * .7); c.stroke(); } }
  anneaux(c, pt(0, .15, .75), 46, t, 4, .55);
  for (let i = 0; i < 6; i++) { const p = (t * .22 + i / 6) % 1, b = pt((i % 3 - 1) * .7, .2, .35), r = 9 + p * 17, x = b[0] + Math.sin(i * 2.4 + t * .4) * 9, y = b[1] - p * 22, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,255,255,${.34 * Math.sin(Math.PI * p)})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  return true;
}
/** Les camarons qui sautent devant la cascade quand ils sont prêts. */
export function camarons(c, t) { for (let i = 0; i < 3; i++) { const p = (t * .8 + i / 3) % 1, x = -34 + i * 26, y = -8 + i * 13, h = Math.sin(p * Math.PI) * 15; if (p < .1 || p > .9) anneaux(c, [x, y], 9, t * 3, 1, .7); c.save(); c.translate(x, y - h); c.rotate(p * 3 - 1.4); c.lineCap = 'round'; c.lineWidth = 3.4; c.strokeStyle = '#c96a3a'; c.beginPath(); c.arc(0, 4, 5, 3.6, 5.9); c.stroke(); c.lineWidth = .7; c.strokeStyle = '#8a3a1c'; c.beginPath(); c.moveTo(4, 1); c.lineTo(11, -3); c.moveTo(4, 1); c.lineTo(11, 0); c.stroke(); c.restore(); } }
/** Fontaine ou bassin : jet en gerbe et ronds sur l'eau. */
export function jet(c, id, t, s = 1) {
  const b = actif && BATS[id]; if (!b) return false; c.save(); c.scale(s, s); if (!batiment(c, id, t)) { c.restore(); return false; }
  const grand = id === 'bassinrond', x = b[4], y = b[5], sol = grand ? 0 : 8.5, H = grand ? 44 : 22, L = grand ? 26 : 13; anneaux(c, [0, grand ? -2 : -12], grand ? 52 : 26, t, 3, .45); c.lineCap = 'round';
  for (let i = 0; i < 11; i++) { const a = i * 2.39996, dx = Math.cos(a) * L, dy = Math.sin(a) * L * .5 + sol; for (let k = 0; k < 4; k++) { const p = (t * .85 + k / 4 + i * .13) % 1, q = Math.min(1, p + .09), f = v => [x + dx * v, y + dy * v - 4 * H * v * (1 - v)]; const [x0, y0] = f(p), [x1, y1] = f(q); c.strokeStyle = `rgba(255,255,255,${.85 - .45 * p})`; c.lineWidth = 1.7 - p * .7; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); } }
  c.restore(); return true;
}
export const lampe = () => actif && BATS.lampadaire && image('lampadaire') ? [BATS.lampadaire[4], BATS.lampadaire[5]] : null;
