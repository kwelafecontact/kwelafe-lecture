// Fèrm Péi : les habitants modelés dans Blender (outils/plantes-jeux/habitants.py), photographiés en marche, debout et au travail, de face et de dos, et leurs portraits.
// ?photos=0 ou ?iso=0 rendent les anciens dessins (les images sont faites pour la vue isométrique).
import { IDS, LARGE, HAUT, PX, PIED, PORTRAIT } from './habitants-photo-donnees.js';
const q = new URLSearchParams(location.search); export const actif = q.get('photos') !== '0' && q.get('iso') !== '0';
const VERSION = 1, imgs = new Map(), adresse = n => new URL('./img/habitants/' + n + '.webp?v=' + VERSION, import.meta.url).href, W = LARGE / PX, H = HAUT / PX, JUPE = /^v(0|2|5|7|9|10|12)$/;
function image(id) { let im = imgs.get(id); if (!im) { im = new Image(); im.decoding = 'async'; im.src = adresse(id); imgs.set(id, im); } return im.complete && im.naturalWidth > 0 ? im : null; }
export function preparer(ids = IDS) { if (actif) for (const id of ids) if (IDS.includes(id)) image(id); }
/** Une personne, pieds en (0, 0), tournée vers la droite. geste : 0 à 7 marche, 8 debout, 9 au travail ; dos : vue de dos. Rend false si l'image n'est pas là. */
export function personne(c, id, geste = 8, dos = false, dir = 1) {
  const im = actif && IDS.includes(id) && image(id); if (!im) return false;
  c.save(); c.fillStyle = 'rgba(28,36,18,.26)'; c.beginPath(); c.ellipse(0, 0, 11, 5.5, 0, 0, 7); c.fill(); if (dir < 0) c.scale(-1, 1); c.drawImage(im, geste * LARGE, dos ? HAUT : 0, LARGE, HAUT, -W * PIED[0], -H * PIED[1], W, H); c.restore(); return true;
}
/** Une image de la taille d'un habitant (planche à part), pieds en (0, 0). */
export function poser(c, im, sx, sy) { c.drawImage(im, sx, sy, LARGE, HAUT, -W * PIED[0], -H * PIED[1], W, H); }
const suivi = new WeakMap();
/** Un villageois du jeu. Le pas suit le chemin parcouru, pour que le pied posé ne glisse pas ; de dos quand il s'éloigne. */
export function villageois(c, p, t, avant) {
  if (!actif) return false; const id = 'v' + p.id; let s = suivi.get(p); if (!s) suivi.set(p, s = { x: p.x, y: p.y, pas: p.id * .37, dos: false, t: -9 });
  const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy); s.x = p.x; s.y = p.y;
  if (d > .02 && d < 60) { s.pas += d / (JUPE.test(id) ? 37 : 47); s.t = t; const e = dx - dy, a = dx + dy; if (Math.abs(e) > d * .15) p.dir = e > 0 ? 1 : -1; if (Math.abs(a) > d * .15) s.dos = a < 0; }
  const marche = t - s.t < .12, trav = p.trav > 0 || p.agit; if (!marche && !trav && t - s.t > .5) s.dos = false;
  const geste = marche ? Math.floor(((s.pas % 1) + 1) % 1 * 8) : trav ? 9 : 8, k = { id, image: geste + (s.dos ? 10 : 0), dir: p.dir || 1, trav: !!trav, pret: !!image(id) };
  if (avant && k.pret) avant(k);      // ce qui est tenu du côté caché passe derrière le corps
  return personne(c, id, geste, s.dos, k.dir) && k;
}
let planche = null;
export const pret = !actif ? Promise.resolve(false) : new Promise(ok => { const im = new Image(); im.onload = () => { planche = im; ok(true); }; im.onerror = () => ok(false); im.src = adresse('portraits'); });
/** Le portrait d'un villageois dans un carré de côté T ; false si la planche n'est pas là. */
export function portrait(c, n, T) { const i = IDS.indexOf('v' + n); if (!actif || !planche || i < 0) return false; c.drawImage(planche, i * PORTRAIT, 0, PORTRAIT, PORTRAIT, -T * .16, -T * .10, T * 1.32, T * 1.32); return true; }
