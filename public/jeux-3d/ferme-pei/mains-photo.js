// Fèrm Péi : les outils tenus en main, les parapluies et la brouette, modelés dans Blender (outils/plantes-jeux/mains.py) et photographiés en vrai isométrique.
// ?photos=0 ou ?iso=0 rendent les anciens dessins.
import { OBJ, BROU, MAINS } from './mains-photo-donnees.js';
import * as HAB from './habitants-photo.js';
export const actif = HAB.actif;
const VERSION = 1, imgs = new Map();
function image(n) { let im = imgs.get(n); if (!im) { im = new Image(); im.decoding = 'async'; im.src = new URL('./img/mains/' + n + '.webp?v=' + VERSION, import.meta.url).href; imgs.set(n, im); } return im.complete && im.naturalWidth > 0 ? im : null; }
export function preparer() { if (actif) for (const n of [...Object.keys(OBJ), 'brouette', 'pousse']) image(n); }
/** La main d'un habitant sur une image (0 à 19), dans son repère : pieds en (0, 0), miroir compris. */
export function main(id, image_, dir = 1) { const m = MAINS[id] && MAINS[id][image_]; return m ? { x: m[0] * (dir < 0 ? -1 : 1), y: m[1], devant: !!m[2] } : null; }
/** Un objet tenu : (x, y) est la prise, angle en radians vers l'avant, dir -1 en miroir. Rend false si l'image n'est pas là. */
export function objet(c, n, x, y, dir = 1, angle = 0, taille = 1, apres) {
  const im = actif && OBJ[n] && image(n); if (!im) return false; const [w, h, ox, oy] = OBJ[n];
  c.save(); c.translate(x, y); c.scale(dir < 0 ? -taille : taille, taille); c.rotate(angle); c.drawImage(im, -ox, -oy, w, h); if (apres) apres(c); c.restore(); return true;
}
// réglage de chaque outil : angle au travail, amplitude du geste, vitesse du geste, angle au repos (négatif : vers l'arrière, pour ne pas passer devant le visage)
const PORT = { sabre: [.55, .9, 8, -2.3], hache: [.35, 1, 7, -.8], pioche: [.45, 1, 7, -.8], beche: [.3, .35, 6, -.75], perche: [.1, .18, 3, -.22], serpette: [.5, .5, 8, -2.2], marteau: [.45, .8, 10, -2.4], louche: [.2, .3, 6, -2.4], aiguillon: [.25, .3, 5, -.4], torche: [.1, .06, 5, -.45], ligne: [.45, .05, 2, -.1], arrosoir: [0, .35, 3, 0], panier: [0, .08, 4, 0], cabas: [0, .06, 4, 0], seau: [0, .08, 4, 0], balance: [0, .07, 3, 0] };
const HAUTEUR_PERCHE = .9;
/** L'outil d'un villageois, dans sa main. trav : il travaille. Le feu de la torche et le fil de la ligne restent animés. */
export function outil(c, o, m, dir, trav, t, id) {
  const r = PORT[o]; if (!r || !m) return false; const sw = trav ? Math.sin(t * r[2] + id) : 0, a = trav ? r[0] + sw * r[1] : r[3];
  return objet(c, o, m.x, m.y, dir, a, o === 'perche' ? HAUTEUR_PERCHE : 1.12, k => {
    if (o === 'torche') { const y = -12.4; for (const [col, l, h] of [['#ff7a1a', 3.6, 11], ['#ffd24a', 2, 7]]) { k.fillStyle = col; k.beginPath(); k.moveTo(-l, y); k.quadraticCurveTo(Math.sin(t * 13) * 2, y - h * 1.7 - Math.sin(t * 16) * 2, l, y); k.quadraticCurveTo(0, y + 3, -l, y); k.fill(); } }
    else if (o === 'ligne') { const x = 4.3, y = -36; k.strokeStyle = 'rgba(255,255,255,.85)'; k.lineWidth = .7; k.beginPath(); k.moveTo(x, y); k.quadraticCurveTo(x + 14, y + 8, x + 18, y + 34 + Math.sin(t * 3) * 1.5); k.stroke(); k.fillStyle = '#d83a3a'; k.beginPath(); k.arc(x + 18, y + 35 + Math.sin(t * 3) * 1.5, 2, 0, 7); k.fill(); }
  });
}
export const parapluie = (c, n, x, y, dir, t) => objet(c, 'parapluie' + n, x, y, dir, .06 + Math.sin(t * 2.2 + n) * .025);
/** La brouette et, s'il n'y en a pas déjà un, le coupeur qui la pousse. (0, 0) : les pieds du coupeur. Rend false si l'image n'est pas là. */
export function brouette(c, ph, charge, coupe, t) {
  const im = actif && image('brouette'), po = actif && image('pousse'); if (!im || !po) return false; const [bw, bh, ox, oy, px] = BROU, w = bw / px, h = bh / px;
  c.save(); c.fillStyle = 'rgba(28,36,18,.2)'; c.translate(22, 11); c.rotate(.46); c.beginPath(); c.ellipse(0, 0, 16, 6, 0, 0, 7); c.fill(); c.restore();
  const roue = coupe ? 0 : Math.floor((((ph * .55) % 1) + 1) % 1 * 8), pose = () => c.drawImage(im, roue * bw, charge > 0 ? bh : 0, bw, bh, -ox, -oy, w, h);
  if (coupe) { pose(); c.save(); c.translate(-20, -8); HAB.personne(c, 'coupeur', 9); const m = main('coupeur', 9); if (m) outil(c, 'sabre', m, 1, true, t, 0); c.restore(); }
  else { const W = po.naturalWidth / 8, H = po.naturalHeight, f = Math.floor((((ph / 6.283) % 1) + 1) % 1 * 8); c.save(); c.fillStyle = 'rgba(28,36,18,.26)'; c.beginPath(); c.ellipse(0, 0, 11, 5.5, 0, 0, 7); c.fill(); c.restore();
    HAB.poser(c, po, f * W, 0); pose(); }
  return true;
}
