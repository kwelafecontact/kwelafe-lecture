// =====================================================================
// Zardin Péi · décor peint (refonte, direction artistique)
// Le zardin de la kaz est une peinture gouache et aquarelle générée avec
// ElevenLabs (Seedream 5.5), au ciel détouré : le ciel vivant de KwFX passe
// derrière. Deux saisons : flamboyant en fleurs (saison des pluies) et
// flamboyant vert, herbe jaunie (saison sèche). La lumière du jour et la
// pluie teintent le calque ; le sol se prolonge sous la peinture.
// La planche de culture en bois sert à toutes les parcelles.
// Si une image manque, le jeu garde son dessin aquarelle d'origine.
// =====================================================================

const SOURCES = {
  pluies: './decor/kaz-pluies.webp',
  seche: './decor/kaz-seche.webp',
  planche: './decor/planche-bois.webp',
};
const IMAGES = {};
export function prechargerDecor() {
  for (const [nom, src] of Object.entries(SOURCES)) {
    if (IMAGES[nom]) continue;
    const im = new Image(); im.ok = false; im.decoding = 'async';
    im.onload = () => { im.ok = true; }; im.onerror = () => {};
    im.src = src; IMAGES[nom] = im;
  }
}
const pret = nom => (IMAGES[nom] && IMAGES[nom].ok ? IMAGES[nom] : null);

/** La peinture du zardin pour la saison (repli sur l'autre saison si elle n'est pas encore chargée). */
export function peinture(saison) { return pret(saison === 'seche' ? 'seche' : 'pluies') || pret('pluies') || pret('seche'); }
export function planche() { return pret('planche'); }
export const ratioPeinture = () => { const im = peinture('pluies'); return im ? im.naturalWidth / im.naturalHeight : 1.77; };

/** Couleur moyenne du bas de la peinture : le sol continue sous l'image avec la même herbe. */
const couleurs = new WeakMap();
export function couleurSol(im) {
  if (couleurs.has(im)) return couleurs.get(im);
  const c = document.createElement('canvas'); c.width = 64; c.height = 8; const g = c.getContext('2d');
  g.drawImage(im, 0, im.naturalHeight * 0.94, im.naturalWidth, im.naturalHeight * 0.06, 0, 0, 64, 8);
  const d = g.getImageData(0, 0, 64, 8).data; let r = 0, v = 0, b = 0, n = 0;
  for (let k = 0; k < d.length; k += 4) { r += d[k]; v += d[k + 1]; b += d[k + 2]; n++; }
  const out = [Math.round(r / n), Math.round(v / n), Math.round(b / n)]; couleurs.set(im, out); return out;
}

/**
 * Calque peint prêt à afficher, mis en cache : la peinture à la taille de l'écran, assombrie par la
 * nuit et l'orage, mouillée par la pluie. o : { lum (0..1), pluie (0..1), saison }.
 */
let calqueCache = null, calqueCle = '';
export function calque(w, h, dpr, o) {
  const im = peinture(o.saison); if (!im) return null;
  const cle = [im.src, Math.round(w), Math.round(h), dpr, Math.round(o.lum * 20), Math.round(o.pluie * 4)].join('|');
  if (cle === calqueCle) return calqueCache;
  const c = calqueCache || document.createElement('canvas');
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height);
  g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height);
  g.globalCompositeOperation = 'source-atop';           // la teinte ne touche que la peinture, pas le ciel détouré
  if (o.pluie > 0) { g.fillStyle = `rgba(40,62,90,${0.1 + o.pluie * 0.12})`; g.fillRect(0, 0, c.width, c.height); }
  if (o.lum < 0.98) { g.fillStyle = `rgba(22,30,58,${(1 - o.lum) * 0.78})`; g.fillRect(0, 0, c.width, c.height); }
  g.globalCompositeOperation = 'source-over';
  calqueCache = c; calqueCle = cle; return c;
}

// Zone de terre dans l'image de la planche (fractions de l'image) : là où l'on plante et où l'on teinte l'humidité.
export const TERRE = { x: 0.487, y: 0.4, rx: 0.4, ry: 0.235 };
export const BAS = 0.97;   // bas des planches de bois, en fraction de la hauteur de l'image
export const ratioPlanche = () => { const im = pret('planche'); return im ? im.naturalHeight / im.naturalWidth : 0.502; };
/** Distance entre le point d'ancrage de la parcelle (c.y) et le bas de la planche, en largeurs de parcelle. */
export const basPlanche = () => -0.153 + (BAS - TERRE.y) * 1.3 * ratioPlanche();

/** La planche assombrie par la nuit (cache par palier de lumière). */
const planches = new Map();
export function plancheTeintee(lum) {
  const im = pret('planche'); if (!im) return null;
  const n = Math.round(lum * 20); if (planches.has(n)) return planches.get(n);
  if (n >= 20) { planches.set(n, im); return im; }
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d');
  g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(22,30,58,${(1 - n / 20) * 0.78})`; g.fillRect(0, 0, c.width, c.height);
  planches.set(n, c); return c;
}
