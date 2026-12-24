// Fèrm Péi : les produits du grenier, modelés et photographiés dans Blender (outils/plantes-jeux/ferme-produits.py). ?photos=0 garde les anciens dessins.
import { CASE, COLONNES, PRODUITS } from './produits-photo-donnees.js';
export const actif = new URLSearchParams(location.search).get('photos') !== '0';
const VERSION = 1;
/** Rend { id: canvas } une fois la planche chargée, ou null (ancien dessin). */
export const pret = !actif ? Promise.resolve(null) : new Promise(ok => {
  const im = new Image();
  im.onload = () => { const o = {}; PRODUITS.forEach((id, i) => { const c = document.createElement('canvas'); c.width = c.height = CASE; c.getContext('2d').drawImage(im, i % COLONNES * CASE, Math.floor(i / COLONNES) * CASE, CASE, CASE, 0, 0, CASE, CASE); o[id] = c; }); ok(o); };
  im.onerror = () => ok(null); im.src = new URL('./img/produits.webp?v=' + VERSION, import.meta.url).href;
});
