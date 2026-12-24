// =====================================================================
// Fèrm Péi · Kwélafé Production · les dessins
// Tout est dessiné en vectoriel par le jeu (plantes, bêtes, bâtiments,
// villageois, icônes). Style dessin animé : contour brun, couleurs vives.
// Pour remplacer un dessin par un visuel fait avec ChatGPT ou ElevenLabs,
// déposer une image dans ./visuels/ puis la brancher dans dessinerImage().
// =====================================================================

import * as PH from './plantes-photo.js';
import * as BP from './betes-photo.js';
import * as BAP from './batiments-photo.js';
import * as ARP from './arbres-photo.js';
import * as HAB from './habitants-photo.js';
import * as PROD from './produits-photo.js';
import { VILLAGEOIS } from './donnees.js';
import { CULTURES, ITEMS } from './donnees.js';
const CONTOUR = '#594535';
const TAU = Math.PI * 2;

// ------------------------------------------------------------ outils
function lg(c, x0, y0, x1, y1, a, b) { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
// relief : lumière chaude en haut à gauche, ombre douce bleutée en bas à droite (refait le remplissage du chemin courant)
export const rendu = { relief: true }; // coupé automatiquement en mode économie
function relief(c, x, y, w, h, fill) {
  if (!rendu.relief || w < 9 || h < 9 || typeof fill !== 'string' && !fill) return;
  if (typeof fill === 'string' && fill.charCodeAt(0) === 114 && fill.indexOf('rgba') === 0) return;
  const g = c.createLinearGradient(x, y, x + w * 0.45, y + h);
  g.addColorStop(0, 'rgba(255,246,214,.22)'); g.addColorStop(0.4, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(36,28,70,.22)');
  c.fillStyle = g; c.fill();
}
function ell(c, x, y, rx, ry, fill, trait = true, lw = 2) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); relief(c, x - rx, y - ry, rx * 2, ry * 2, fill); if (rendu.relief && rx > 7 && ry > 7) { c.beginPath(); c.ellipse(x - rx * 0.28, y - ry * 0.36, rx * 0.42, ry * 0.26, -0.5, 0, TAU); c.fillStyle = 'rgba(255,255,240,.16)'; c.fill(); } } if (trait) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU); c.lineWidth = lw; c.strokeStyle = CONTOUR; c.stroke(); } }
function rr(c, x, y, w, h, r, fill, trait = true, lw = 2) { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); relief(c, x, y, w, h, fill); } if (trait) { c.lineWidth = lw; c.strokeStyle = CONTOUR; c.stroke(); } }
function poly(c, pts, fill, trait = true, lw = 2) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of pts) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; } relief(c, x0, y0, x1 - x0, y1 - y0, fill); } if (trait) { c.lineWidth = lw; c.strokeStyle = CONTOUR; c.lineJoin = 'round'; c.stroke(); } }
function brillance(c, x, y, rx, ry, a = 0.55) { c.beginPath(); c.ellipse(x, y, rx, ry, -0.5, 0, TAU); c.fillStyle = `rgba(255,255,255,${a})`; c.fill(); }
function feuille(c, x, y, long, angle, large, fill) {
  c.save(); c.translate(x, y); c.rotate(angle);
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(long * 0.5, -large, long, 0); c.quadraticCurveTo(long * 0.5, large, 0, 0); c.closePath();
  c.fillStyle = fill; c.fill();
  if (rendu.relief && long > 9) { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(long * 0.5, -large, long, 0); c.quadraticCurveTo(long * 0.5, -large * 0.25, 0, 0); c.fillStyle = 'rgba(255,255,210,.2)'; c.fill(); }
  c.lineWidth = 1.3; c.strokeStyle = CONTOUR; c.stroke();
  c.beginPath(); c.moveTo(long * 0.08, 0); c.lineTo(long * 0.85, 0); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.2; c.stroke();
  if (long > 18 && large > 2) { c.beginPath(); for(let i=1;i<=3;i++){const u=i/5; c.moveTo(long*u,0); c.lineTo(long*(u+.12),-large*.45); c.moveTo(long*u,0); c.lineTo(long*(u+.12),large*.45);} c.lineWidth=.65; c.strokeStyle='rgba(245,245,210,.24)'; c.stroke(); }
  c.restore();
}
function ombre(c, x, y, rx, ry, a = 0.22) {
  c.save(); c.translate(x + rx * .12, y); c.scale(rx, ry);
  const g = c.createRadialGradient(0,0,0,0,0,1); g.addColorStop(0,`rgba(35,42,26,${a})`); g.addColorStop(.55,`rgba(35,42,26,${a*.75})`); g.addColorStop(1,'rgba(35,42,26,0)');
  c.fillStyle=g; c.beginPath(); c.arc(0,0,1,0,TAU); c.fill(); c.restore();
}
export function bruit(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

// ------------------------------------------------------------ plantes
// g : croissance 0..1 (1 = mûr). t : temps pour le balancement. (x, y) : pied de la plante. s : taille.
export function dessinerPlante(c, id, g, x, y, s, t = 0, mur = false) {
  const v = Math.sin(t * 1.6 + x * 0.05) * 0.04;
  const k = 0.3 + 0.7 * Math.min(1, g);
  if (!mur && rendu.relief) { c.save(); c.translate(x, y); ell(c, 0, 1.5, 5 + 7 * k * s / 30, 2.2 + 1.6 * k, 'rgba(46,26,10,.38)', false); ell(c, -0.6, 0, 3.6 + 4 * k * s / 30, 1.7 + 1.1 * k, 'rgba(176,134,98,.55)', false); c.restore(); }
  c.save(); c.translate(x, y); c.rotate(v);
  ombre(c, 0, 1, s * 0.22 * k + 2, s * 0.06 * k + 1);
  if (VEG.size) { const st = mur ? 3 : g < 0.22 ? -1 : g < 0.5 ? 0 : g < 0.78 ? 1 : 2, v = st >= 2 ? variante(x, y) : 0, sp = st < 0 ? VEG.get('p:pousse:-1:' + variante(x, y)) : VEG.get('p:' + id + ':' + st + ':' + v); if (sp) { poser(c, sp, s); c.restore(); return; } }
  if (PH.actif) {        // vraies plantes du Directeur ; le dessin d'avant reste le repli tant que l'image n'est pas là
    if (mur || g >= 0.995) { const hr = s * 0.7, gr = c.createRadialGradient(0, -s * 0.45, 0, 0, -s * 0.45, hr); gr.addColorStop(0, 'rgba(255,236,150,.38)'); gr.addColorStop(1, 'rgba(255,236,150,0)'); c.fillStyle = gr; c.fillRect(-hr, -s * 0.45 - hr, hr * 2, hr * 2); }
    if (PH.plante(c, id, g, s, mur)) { c.restore(); return; }
  }
  if (g < 0.22) { // jeune pousse commune
    const h = s * 0.16 * (0.6 + g * 3);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -h); c.lineWidth = 2.2; c.strokeStyle = '#4a8a2a'; c.stroke();
    feuille(c, 0, -h, h * 0.9, -2.6, h * 0.28, '#7ccc4a'); feuille(c, 0, -h, h * 0.9, -0.55, h * 0.28, '#8ede58');
    c.restore(); return;
  }
  const mure = !mur && g >= 0.995;
  if (mure && rendu.relief) { const hr = s * 0.55, gr = c.createRadialGradient(0, -s * 0.4, 0, 0, -s * 0.4, hr); gr.addColorStop(0, 'rgba(255,236,150,.42)'); gr.addColorStop(1, 'rgba(255,236,150,0)'); c.fillStyle = gr; c.beginPath(); c.arc(0, -s * 0.4, hr, 0, TAU); c.fill(); }
  const f = PLANTES[id] || ((c2, s2, g2, m2) => plantegen(c2, s2, g2, m2, id)); f(c, s * k, g, mur, t);
  if (mure && rendu.relief) { const ph = (t * 1.3 + x * 0.07) % 3.2; if (ph < 1) { const a = Math.sin(ph * Math.PI), px = s * 0.16, py = -s * 0.62; c.save(); c.translate(px, py); c.rotate(ph * 1.6); c.fillStyle = `rgba(255,252,220,${0.9 * a})`; const r = 2 + 3.2 * a; c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.28, -r * 0.28); c.lineTo(r, 0); c.lineTo(r * 0.28, r * 0.28); c.lineTo(0, r); c.lineTo(-r * 0.28, r * 0.28); c.lineTo(-r, 0); c.lineTo(-r * 0.28, -r * 0.28); c.closePath(); c.fill(); c.restore(); } }
  c.restore();
}
const PLANTES = {
  mayi(c, s, g, mur) {
    c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -s * 0.9); c.lineWidth = 4; c.strokeStyle = CONTOUR; c.stroke();
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -s * 0.9); c.lineWidth = 2.4; c.strokeStyle = '#6ab43a'; c.stroke();
    for (let i = 0; i < 4; i++) { const yy = -s * (0.25 + i * 0.17), d = i % 2 ? 1 : -1; feuille(c, 0, yy, s * 0.5, d > 0 ? -0.35 - i * 0.05 : -2.8 + i * 0.05, s * 0.07, i % 2 ? '#78c43e' : '#5eae34'); }
    if (mur || g > 0.75) { // épi
      c.save(); c.translate(s * 0.1, -s * 0.55); c.rotate(0.35);
      ell(c, 0, 0, s * 0.09, s * 0.2, lg(c, 0, -s * 0.2, 0, s * 0.2, '#ffe36a', '#f0b020'));
      for (let i = -2; i <= 2; i++) for (let j = -3; j <= 3; j++) { c.fillStyle = 'rgba(160,100,0,.25)'; c.fillRect(i * s * 0.03 - 1, j * s * 0.05 - 1, 2, 2); }
      feuille(c, 0, s * 0.18, s * 0.28, -2.2, s * 0.06, '#68b438'); feuille(c, 0, s * 0.18, s * 0.28, -0.9, s * 0.06, '#7ccc4a');
      c.restore();
    } else { feuille(c, 0, -s * 0.5, s * 0.2, -0.3, s * 0.05, '#68b438'); }
  },
  fouraj(c, s, g, mur) {
    const n = 11;
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.17, h = s * (0.55 + 0.25 * bruit(i + 3)); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(Math.cos(a) * h * 0.4, Math.sin(a) * h * 0.6, Math.cos(a) * h * 0.85 + (i % 2 ? 4 : -4), Math.sin(a) * h); c.lineWidth = 3.4; c.strokeStyle = i % 2 ? '#6ab030' : '#86c840'; c.lineCap = 'round'; c.stroke(); }
    if (mur) for (let i = 0; i < 5; i++) { c.fillStyle = '#d8e070'; c.beginPath(); c.arc((i - 2) * s * 0.09, -s * 0.6 - (i % 2) * 6, 2.2, 0, TAU); c.fill(); }
  },
  patat(c, s, g, mur) {
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, rx = Math.cos(a) * s * 0.3, ry = Math.sin(a) * s * 0.1 - s * 0.14; ell(c, rx, ry, s * 0.16, s * 0.11, i % 2 ? '#58b042' : '#6cc44e', true, 1.6); }
    ell(c, 0, -s * 0.24, s * 0.2, s * 0.13, '#7ad45a', true, 1.6);
    if (mur) { ell(c, s * 0.2, s * 0.02, s * 0.16, s * 0.07, '#b0508c', true, 1.6); brillance(c, s * 0.16, 0, 5, 2); ell(c, -s * 0.22, s * 0.0, s * 0.12, s * 0.06, '#c8609a', true, 1.6); }
  },
  kann(c, s, g, mur) {
    const h = s * 1.05; c.lineCap = 'butt';
    for (const dx of [-s * 0.1, s * 0.08]) {
      for (let i = 0; i < 7; i++) { const y0 = -i * h / 7, y1 = -(i + 1) * h / 7 + 1; c.beginPath(); c.moveTo(dx, y0); c.lineTo(dx + (i % 2 ? 1.5 : -1), y1); c.lineWidth = 6; c.strokeStyle = CONTOUR; c.stroke(); c.lineWidth = 3.8; c.strokeStyle = i % 2 ? '#6a8a30' : '#8a5a8a'; c.stroke(); c.beginPath(); c.moveTo(dx - 3, y1 + 0.5); c.lineTo(dx + 3, y1 + 0.5); c.lineWidth = 1.2; c.strokeStyle = '#d8d8a0'; c.stroke(); }
    }
    for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.52; feuille(c, 0, -h, s * 0.62, a - 0.1, s * 0.05, i % 2 ? '#7cc040' : '#5ca830'); }
    if (mur) { c.fillStyle = 'rgba(255,250,200,.9)'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc((i - 1.5) * 5, -h - s * 0.28 - (i % 2) * 6, 2.4, 0, TAU); c.fill(); } }
  },
  frez(c, s, g, mur) {
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, rx = Math.cos(a) * s * 0.26, ry = Math.sin(a) * s * 0.07 - s * 0.12; ell(c, rx, ry, s * 0.15, s * 0.1, '#4ea43a', true, 1.5); }
    ell(c, 0, -s * 0.22, s * 0.2, s * 0.13, '#62b84a', true, 1.5);
    if (mur) for (const [dx, dy] of [[-0.24, -0.06], [0.2, -0.04], [0.02, 0.0], [-0.08, -0.2], [0.18, -0.2]]) { const px = dx * s, py = dy * s; c.beginPath(); c.moveTo(px - s * 0.07, py - s * 0.04); c.quadraticCurveTo(px, py + s * 0.2, px + s * 0.07, py - s * 0.04); c.quadraticCurveTo(px, py - s * 0.1, px - s * 0.07, py - s * 0.04); c.fillStyle = lg(c, px, py - s * 0.1, px, py + s * 0.1, '#ff5a6a', '#d02a3e'); c.fill(); c.lineWidth = 1.5; c.strokeStyle = CONTOUR; c.stroke(); c.fillStyle = '#ffe890'; c.fillRect(px - 2, py, 1.6, 1.6); c.fillRect(px + 2, py + 3, 1.6, 1.6); }
  },
  anana(c, s, g, mur) {
    const n = 9;
    if (mur || g > 0.7) { ell(c, 0, -s * 0.28, s * 0.2, s * 0.3, lg(c, -s * 0.2, 0, s * 0.2, 0, '#ffd84a', '#e8a020')); c.save(); c.beginPath(); c.ellipse(0, -s * 0.28, s * 0.2, s * 0.3, 0, 0, TAU); c.clip(); c.strokeStyle = 'rgba(160,90,0,.5)'; c.lineWidth = 1.4; for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(i * 6 - 20, -s * 0.6); c.lineTo(i * 6 + 20, 0); c.stroke(); c.beginPath(); c.moveTo(i * 6 + 20, -s * 0.6); c.lineTo(i * 6 - 20, 0); c.stroke(); } c.restore(); }
    const base = mur || g > 0.7 ? -s * 0.55 : -s * 0.12;
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.34; feuille(c, 0, base, s * (0.42 + 0.08 * bruit(i)), a, s * 0.035, i % 2 ? '#4a9a5a' : '#62b070'); }
    if (!(mur || g > 0.7)) for (let i = 0; i < 6; i++) { const a = Math.PI + (i / 5) * Math.PI; feuille(c, 0, -s * 0.04, s * 0.42, a, s * 0.04, i % 2 ? '#4a9a5a' : '#62b070'); }
  },
  letchi(c, s, g, mur) {
    rr(c, -s * 0.05, -s * 0.5, s * 0.1, s * 0.5, 3, '#8a5a30');
    ell(c, 0, -s * 0.62, s * 0.4, s * 0.32, lg(c, 0, -s * 0.95, 0, -s * 0.3, '#5cb040', '#2f7a2a'), true, 2);
    ell(c, -s * 0.18, -s * 0.5, s * 0.22, s * 0.2, '#4a9a38', false); ell(c, s * 0.2, -s * 0.52, s * 0.22, s * 0.2, '#58aa3e', false);
    if (mur || g > 0.8) for (const [dx, dy] of [[-0.2, -0.55], [0.15, -0.7], [0.24, -0.46], [-0.02, -0.5], [-0.28, -0.7], [0.0, -0.8]]) { const sp = SPRITES.get('letchi'); if (sp) { const d = s * 0.17; c.drawImage(sp, dx * s - d / 2, dy * s - d / 2, d, d); continue; } ell(c, dx * s, dy * s, s * 0.065, s * 0.065, lg(c, dx * s, dy * s - 5, dx * s, dy * s + 6, '#ff6a7a', '#c81e3a'), true, 1.4); brillance(c, dx * s - 2, dy * s - 2, 2, 1.2, 0.7); }
  },
  vanilie(c, s, g, mur) {
    c.lineWidth = 3; c.strokeStyle = CONTOUR; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -s * 1.0); c.stroke();
    c.lineWidth = 1.6; c.strokeStyle = '#8a5a30'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -s * 1.0); c.stroke();
    c.strokeStyle = '#3f9a3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); for (let i = 1; i <= 8; i++) c.lineTo(Math.sin(i * 1.4) * s * 0.18, -i * s * 0.12); c.stroke();
    for (let i = 0; i < 6; i++) feuille(c, Math.sin((i + 1) * 1.4) * s * 0.18, -(i + 1) * s * 0.14, s * 0.3, i % 2 ? -0.3 : -2.85, s * 0.07, '#4fae44');
    if (mur || g > 0.8) { for (const dx of [-0.18, 0.1, 0.22]) { c.beginPath(); c.moveTo(dx * s, -s * 0.7); c.quadraticCurveTo(dx * s + 8, -s * 0.5, dx * s - 2, -s * 0.28); c.lineWidth = 4.4; c.strokeStyle = CONTOUR; c.stroke(); c.lineWidth = 2.6; c.strokeStyle = '#6a8a28'; c.stroke(); }
      for (const dx of [-0.05, 0.14]) { ell(c, dx * s, -s * 0.9, 3, 3, '#fffbe0', true, 1.2); } }
  },
};

// ------------------------------------------------------------ parcelle
export function dessinerParcelle(c, x, y, w, h, etat = {}) {
  // x, y : centre. Terre labourée avec trois sillons.
  c.save(); c.translate(x, y);
  const r = h * 0.28;
  c.beginPath(); c.roundRect(-w / 2 + 2, -h / 2 + 5, w - 4, h - 4, r); c.fillStyle = 'rgba(40,24,8,.28)'; c.fill();
  c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h - 4, r); c.fillStyle = lg(c, 0, -h / 2, 0, h / 2, etat.arrose ? '#625044' : '#a07b60', etat.arrose ? '#382d29' : '#70513e'); c.fill();
  c.lineWidth = 2.2; c.strokeStyle = '#5a3418'; c.stroke();
  c.save(); c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h - 4, r); c.clip();
  for (let i = 0; i < 3; i++) { const yy = -h * 0.24 + i * h * 0.26; c.beginPath(); c.moveTo(-w / 2 + 8, yy); c.quadraticCurveTo(0, yy + 3, w / 2 - 8, yy); c.lineWidth = 3; c.strokeStyle = 'rgba(40,20,6,.35)'; c.stroke(); c.beginPath(); c.moveTo(-w / 2 + 8, yy - 3); c.quadraticCurveTo(0, yy, w / 2 - 8, yy - 3); c.lineWidth = 1.6; c.strokeStyle = 'rgba(255,220,160,.22)'; c.stroke(); }
  for (let i = 0; i < 38; i++) { const px=-w/2+bruit(i*2+x)*w, py=-h/2+bruit(i*5+y)*h; c.fillStyle=i%2?'rgba(246,219,177,.20)':'rgba(38,28,24,.23)'; c.fillRect(px,py,1+bruit(i+7)*2,1); }
  // relief de la planche : mottes, reflet de lumière, lèvre avant, éclat de la terre mouillée
  for (let i = 0; i < (rendu.relief ? 12 : 0); i++) {
    const px = -w / 2 + 8 + bruit(i * 3 + x * 0.7) * (w - 16), py = -h / 2 + 6 + bruit(i * 7 + y * 0.3) * (h - 18), rx = 2 + bruit(i + 3) * 3.2;
    c.beginPath(); c.ellipse(px + 0.7, py + 0.9, rx, rx * 0.6, 0, 0, TAU); c.fillStyle = 'rgba(30,16,6,.22)'; c.fill();
    c.beginPath(); c.ellipse(px, py, rx, rx * 0.6, 0, 0, TAU); c.fillStyle = etat.arrose ? 'rgba(120,100,88,.28)' : 'rgba(224,186,146,.30)'; c.fill();
  }
  const lum = c.createLinearGradient(-w / 2, -h / 2, w * 0.2, h * 0.4); lum.addColorStop(0, 'rgba(255,238,205,.20)'); lum.addColorStop(1, 'rgba(255,238,205,0)');
  c.fillStyle = lum; c.fillRect(-w / 2, -h / 2, w, h);
  if (etat.arrose) { c.beginPath(); c.ellipse(-w * 0.12, -h * 0.28, w * 0.34, h * 0.09, -0.04, 0, TAU); c.fillStyle = 'rgba(190,215,240,.13)'; c.fill(); }
  c.fillStyle = 'rgba(32,18,6,.26)'; c.fillRect(-w / 2, h / 2 - 13, w, 9);
  c.fillStyle = 'rgba(255,225,180,.16)'; c.fillRect(-w / 2, h / 2 - 14, w, 1.4);
  c.restore();
  c.restore();
}

export function dessinerParcelleVerrouillee(c, x, y, w, h, niv) {
  c.save(); c.translate(x, y);
  c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h - 4, h * 0.28); c.fillStyle = 'rgba(120,150,70,.55)'; c.fill(); c.setLineDash([6, 5]); c.lineWidth = 2; c.strokeStyle = 'rgba(70,90,30,.6)'; c.stroke(); c.setLineDash([]);
  if (niv != null) {
  ell(c, 0, 2, 17, 17, 'rgba(251,243,226,.92)', true, 1.8);
  c.fillStyle = '#7a5232'; c.font = '800 13px "Baloo 2", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Niv ' + niv, 0, 2);
  }
  c.restore();
}

// ------------------------------------------------------------ animaux
// (x, y) : pieds. dir : 1 vers la droite, -1 vers la gauche. marche : phase de marche. mange : tête baissée.
export function dessinerBete(c, type, x, y, s, dir = 1, marche = 0, mange = 0, heureux = 0, n = 0) {
  c.save(); c.translate(x, y); c.scale(dir, 1);
  const rebond = BP.actif ? 0 : Math.abs(Math.sin(marche)) * s * 0.06;
  ombre(c, 0, 1, s * (BP.actif ? 0.42 : 0.34), s * (BP.actif ? 0.10 : 0.07), 0.25);
  c.translate(0, -rebond);
  if (BP.bete(c, type, s, marche, mange, n)) { /* la vraie bête du Directeur ; les dessins suivants restent le repli */ }
  else if (BETES_PLUS[type]) { BETES_PLUS[type](c, s, marche, mange); }
  else if (type === 'poule') {
    const pat = Math.sin(marche) * 3;
    c.lineWidth = 2.2; c.strokeStyle = '#e08a20'; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-s * 0.06, -s * 0.18); c.lineTo(-s * 0.06 + pat, rebond * 0 + 0); c.moveTo(s * 0.06, -s * 0.18); c.lineTo(s * 0.06 - pat, 0); c.stroke();
    ell(c, 0, -s * 0.36, s * 0.3, s * 0.24, lg(c, 0, -s * 0.6, 0, -s * 0.15, '#fffdf4', '#e8dcc0'));
    poly(c, [[-s * 0.28, -s * 0.42], [-s * 0.46, -s * 0.54], [-s * 0.34, -s * 0.3]], '#f4ecd8');
    ell(c, -s * 0.04, -s * 0.34, s * 0.14, s * 0.1, '#ece0c4', true, 1.4);
    const th = mange ? s * 0.2 : 0;
    ell(c, s * 0.22, -s * 0.58 + th, s * 0.14, s * 0.14, '#fffdf4');
    poly(c, [[s * 0.33, -s * 0.6 + th], [s * 0.44, -s * 0.56 + th], [s * 0.33, -s * 0.54 + th]], '#f0a020', true, 1.4);
    ell(c, s * 0.2, -s * 0.74 + th, s * 0.05, s * 0.06, '#e03030', true, 1.2); ell(c, s * 0.25, -s * 0.72 + th, s * 0.04, s * 0.05, '#e03030', true, 1.2);
    ell(c, s * 0.26, -s * 0.46 + th, s * 0.03, s * 0.05, '#e03030', true, 1.2);
    c.fillStyle = '#222'; c.beginPath(); c.arc(s * 0.25, -s * 0.6 + th, 1.7, 0, TAU); c.fill();
  } else if (type === 'canard') {
    const pat = Math.sin(marche) * 3;
    c.lineWidth = 2.4; c.strokeStyle = '#f09a20'; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-s * 0.06, -s * 0.12); c.lineTo(-s * 0.06 + pat, 0); c.moveTo(s * 0.06, -s * 0.12); c.lineTo(s * 0.06 - pat, 0); c.stroke();
    ell(c, 0, -s * 0.3, s * 0.32, s * 0.2, lg(c, 0, -s * 0.5, 0, -s * 0.1, '#fffef8', '#e6dcc4'));
    poly(c, [[-s * 0.3, -s * 0.34], [-s * 0.48, -s * 0.42], [-s * 0.3, -s * 0.24]], '#f2ead4');
    ell(c, -s * 0.02, -s * 0.28, s * 0.15, s * 0.09, '#d6c8a8', true, 1.3);
    const th = mange ? s * 0.18 : 0;
    ell(c, s * 0.24, -s * 0.5 + th, s * 0.13, s * 0.13, '#3a8a4a');
    ell(c, s * 0.34, -s * 0.46 + th, s * 0.1, s * 0.05, '#ffb020', true, 1.4);
    c.fillStyle = '#111'; c.beginPath(); c.arc(s * 0.27, -s * 0.52 + th, 1.6, 0, TAU); c.fill();
  } else if (type === 'vache') {
    const pat = Math.sin(marche) * 3;
    for (const [dx, d] of [[-0.24, 1], [-0.1, -1], [0.14, 1], [0.28, -1]]) { rr(c, dx * s - 3, -s * 0.24, 7, s * 0.24, 2, '#f4ecd8', true, 1.6); c.fillStyle = '#4a3a2a'; c.fillRect(dx * s - 3 + (d * pat > 0 ? 0 : 0), -2, 7, 3); }
    ell(c, 0, -s * 0.38, s * 0.42, s * 0.26, lg(c, 0, -s * 0.64, 0, -s * 0.12, '#fffdf6', '#ece2cc'));
    ell(c, -s * 0.12, -s * 0.46, s * 0.12, s * 0.09, '#6a4a30', false); ell(c, s * 0.12, -s * 0.3, s * 0.1, s * 0.08, '#6a4a30', false); ell(c, -s * 0.28, -s * 0.3, s * 0.07, s * 0.06, '#6a4a30', false);
    ell(c, -s * 0.2, -s * 0.18, s * 0.06, s * 0.05, '#f4a0a0', true, 1.3);
    const th = mange ? s * 0.22 : 0;
    ell(c, s * 0.44, -s * 0.52 + th, s * 0.17, s * 0.15, '#fffdf6');
    ell(c, s * 0.54, -s * 0.46 + th, s * 0.1, s * 0.08, '#f4a8a8');
    poly(c, [[s * 0.36, -s * 0.66 + th], [s * 0.34, -s * 0.78 + th], [s * 0.42, -s * 0.68 + th]], '#f4ecd8', true, 1.4);
    ell(c, s * 0.33, -s * 0.6 + th, s * 0.06, s * 0.04, '#6a4a30', true, 1.3);
    c.fillStyle = '#222'; c.beginPath(); c.arc(s * 0.46, -s * 0.56 + th, 1.8, 0, TAU); c.fill();
  } else if (type === 'cabri') {
    const pat = Math.sin(marche) * 2;
    for (const [dx] of [[-0.2], [-0.08], [0.1], [0.2]]) rr(c, dx * s - 2.5, -s * 0.22, 5, s * 0.22, 2, '#e8dcc0', true, 1.5);
    ell(c, 0, -s * 0.34, s * 0.3, s * 0.18, lg(c, 0, -s * 0.52, 0, -s * 0.16, '#f6ecd0', '#d8c8a4'));
    const th = mange ? s * 0.16 : 0;
    ell(c, s * 0.3, -s * 0.5 + th, s * 0.12, s * 0.11, '#f6ecd0');
    ell(c, s * 0.38, -s * 0.46 + th, s * 0.07, s * 0.06, '#f0d8c0');
    c.lineWidth = 3; c.strokeStyle = CONTOUR; c.lineCap = 'round'; c.beginPath(); c.moveTo(s * 0.26, -s * 0.6 + th); c.quadraticCurveTo(s * 0.18, -s * 0.78 + th, s * 0.1, -s * 0.74 + th); c.stroke();
    c.lineWidth = 1.6; c.strokeStyle = '#b89a6a'; c.stroke();
    poly(c, [[s * 0.36, -s * 0.4 + th], [s * 0.34, -s * 0.28 + th], [s * 0.4, -s * 0.38 + th]], '#ece0c4', true, 1.2);
    c.fillStyle = '#222'; c.beginPath(); c.arc(s * 0.33, -s * 0.53 + th, 1.6, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(-s * 0.3, -s * 0.36); c.lineTo(-s * 0.38, -s * 0.42 + pat * 0.3); c.lineWidth = 3; c.strokeStyle = '#e8dcc0'; c.stroke();
  }
  if (heureux > 0) { c.fillStyle = `rgba(255,120,150,${Math.min(1, heureux)})`; c.font = `${s * 0.3}px sans-serif`; c.textAlign = 'center'; c.fillText('♥', s * 0.1, -s * 0.9 - (1 - heureux) * 10); }
  c.restore();
}

// ------------------------------------------------------------ bâtiments (pieds au point x, y)
function toitPlat(c, x, y, w, h, coul, coul2) { poly(c, [[x - w / 2 - 6, y], [x + w / 2 + 6, y], [x + w / 2 - 8, y - h], [x - w / 2 + 8, y - h]], lg(c, 0, y - h, 0, y, coul, coul2)); }
function planches(c, x, y, w, h, coul, coul2) {
  rr(c, x - w / 2, y - h, w, h, 3, lg(c, 0, y - h, 0, y, coul, coul2));
  c.save(); c.beginPath(); c.roundRect(x - w / 2, y - h, w, h, 3); c.clip(); c.strokeStyle = 'rgba(60,30,8,.3)'; c.lineWidth = 1.4; for (let i = 1; i < w / 14; i++) { c.beginPath(); c.moveTo(x - w / 2 + i * 14, y - h); c.lineTo(x - w / 2 + i * 14, y); c.stroke(); } c.restore();
}
function fenetre(c, x, y, w, h) { rr(c, x - w / 2, y - h / 2, w, h, 3, lg(c,x,y-h/2,x,y+h/2,'#d9eee8','#8caeb0'), true, 1.8); c.beginPath(); c.moveTo(x, y - h / 2); c.lineTo(x, y + h / 2); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.lineWidth = 1.4; c.strokeStyle = CONTOUR; c.stroke(); brillance(c, x - w * 0.2, y - h * 0.2, w * 0.12, h * 0.1, 0.6); }
function porte(c, x, y, w, h, coul = '#9a5a2a') { rr(c, x - w / 2, y - h, w, h, [w / 2, w / 2, 2, 2], coul, true, 1.8); ell(c, x + w * 0.22, y - h * 0.45, 2, 2, '#f2d060', false); }

const ENSEIGNES = { moulin: 'MOULIN', fournil: 'FOURNIL', fromagerie: 'FROMAGE', pressoir: 'PRESSOIR', rhumerie: 'RHUMERIE', kazcari: 'KAZ CARI', usine: 'USINE', moulinmayi: 'FARINE', sechoir: 'VANILLE', torrefaction: 'CAFÉ', distillerie: 'DISTILLERIE', scierie: 'SCIERIE', ebenisterie: 'ÉBÉNISTE' };
function enseigne(c, id) { if (ENSEIGNES[id]) BAP.ecriteau(c, ENSEIGNES[id], ...({ rhumerie: [74, 53], distillerie: [-74, 12] }[id] || [])); }
export function dessinerBatiment(c, id, x, y, t = 0, etat = {}) {
  c.save(); c.translate(x, y);
  const B = BATIMENTS[id]; if (BAP.batiment(c, id, t, etat)) enseigne(c, id); else if (B) B(c, t, etat); else if (GEN[id]) batGen(c, t, etat, GEN[id]);
  c.restore();
}
const BATIMENTS = {
  poulailler(c, t, e) {
    ombre(c, 0, 4, 82, 14, 0.25);
    planches(c, 0, 0, 120, 70, '#d89a58', '#b8743a');
    poly(c, [[-72, -66], [0, -112], [72, -66]], lg(c, 0, -112, 0, -66, '#d8503a', '#a8301e'));
    c.beginPath(); c.moveTo(-60, -72); c.lineTo(0, -106); c.moveTo(0, -106); c.lineTo(60, -72); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 3; c.stroke();
    porte(c, 0, 0, 30, 36, '#7a4a22'); rr(c, -9, -12, 18, 6, 2, '#5a3418', false); fenetre(c, -40, -40, 22, 20); fenetre(c, 40, -40, 22, 20);
    rr(c, -86, -2, 12, 4, 1, '#c89a5a', true, 1.4); // perchoir
    for (let i = 0; i < 4; i++) { rr(c, -112 + i * 14, -30, 6, 34, 2, '#e8c890', true, 1.4); rr(c, 78 + i * 14, -30, 6, 34, 2, '#e8c890', true, 1.4); }
    rr(c, -114, -22, 62, 4, 1, '#d8b070', false); rr(c, 52, -22, 62, 4, 1, '#d8b070', false);
  },
  etable(c, t, e) {
    ombre(c, 0, 4, 100, 16, 0.25);
    planches(c, 0, 0, 160, 86, '#d84a3a', '#a8281c');
    poly(c, [[-92, -82], [0, -140], [92, -82]], lg(c, 0, -140, 0, -82, '#8a5a3a', '#5a3820'));
    poly(c, [[-92, -82], [0, -140], [0, -128], [-80, -80]], 'rgba(255,255,255,.12)', false);
    rr(c, -34, -64, 68, 64, [6, 6, 0, 0], '#f4e8d0', true, 2);
    c.beginPath(); c.moveTo(-34, -64); c.lineTo(34, 0); c.moveTo(34, -64); c.lineTo(-34, 0); c.lineWidth = 3; c.strokeStyle = '#d84a3a'; c.stroke();
    rr(c, -34, -64, 68, 64, [6, 6, 0, 0], null, true, 2);
    ell(c, 0, -102, 14, 14, '#f4e8d0', true, 1.8); c.beginPath(); c.moveTo(-6, -102); c.lineTo(6, -102); c.moveTo(0, -108); c.lineTo(0, -96); c.strokeStyle = '#d84a3a'; c.lineWidth = 2; c.stroke();
    rr(c, -86, -34, 24, 34, 3, '#f4e8d0', true, 1.8); rr(c, 62, -34, 24, 34, 3, '#f4e8d0', true, 1.8);
    for (const dx of [-78, 78]) { c.beginPath(); c.arc(dx, -20, 8, 0, TAU); c.fillStyle = '#e8c850'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = CONTOUR; c.stroke(); }
  },
  cabris(c, t, e) {
    ombre(c, 0, 6, 120, 18, 0.2);
    // enclos en bois, vu de face
    for (let i = 0; i <= 11; i++) { const px = -110 + i * 20; rr(c, px - 4, -34, 8, 40, 2, '#c8884a', true, 1.5); }
    rr(c, -114, -28, 228, 6, 2, '#e0a860', true, 1.4); rr(c, -114, -12, 228, 6, 2, '#e0a860', true, 1.4);
    // abri
    planches(c, 70, -32, 62, 40, '#d8a060', '#b07838'); poly(c, [[34, -72], [70, -96], [106, -72]], lg(c, 0, -96, 0, -72, '#8a5a3a', '#6a4028'));
    // botte de foin
    ell(c, -70, -8, 22, 12, '#e8d060', true, 1.8); c.beginPath(); c.moveTo(-86, -10); c.lineTo(-54, -6); c.strokeStyle = 'rgba(160,110,20,.6)'; c.lineWidth = 2; c.stroke();
    rr(c, -62, -100, 12, 0.1, 0, null, false);
  },
  mare(c, t, e) {
    ombre(c, 0, 8, 120, 24, 0.15);
    ell(c, 0, -14, 118, 44, '#8a6a3a', true, 2.2);
    ell(c, 0, -16, 108, 38, lg(c, 0, -50, 0, 14, '#8ad0e8', '#3a94c0'), false);
    for (let i = 0; i < 4; i++) { const a = t * 0.6 + i * 1.7; c.beginPath(); c.ellipse(Math.cos(a) * 60, -16 + Math.sin(a * 1.3) * 12, 20 + 5 * Math.sin(a * 2), 4, 0, 0, TAU); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2; c.stroke(); }
    for (const [dx, dy] of [[-60, -8], [50, -26], [20, 0]]) { ell(c, dx, dy, 14, 6, '#4aa84a', true, 1.4); ell(c, dx + 3, dy - 2, 4, 2, '#f8a0c0', false); }
    for (let i = 0; i < 5; i++) { const px = -100 + i * 8; c.beginPath(); c.moveTo(px, -4); c.quadraticCurveTo(px + 3, -34, px - 4, -50); c.lineWidth = 2.4; c.strokeStyle = '#4a8a3a'; c.stroke(); ell(c, px - 4, -52, 2.6, 7, '#8a5a30', true, 1.2); }
  },
  moulin(c, t, e) {
    ombre(c, 0, 6, 70, 12, 0.25);
    planches(c, 0, 0, 100, 76, '#e8d8b0', '#c8b080');
    c.save(); c.beginPath(); c.roundRect(-50, -76, 100, 76, 3); c.clip(); c.strokeStyle = 'rgba(120,80,30,.25)'; c.lineWidth = 1.6; for (let j = 1; j < 5; j++) { c.beginPath(); c.moveTo(-50, -j * 15); c.lineTo(50, -j * 15); c.stroke(); } c.restore();
    poly(c, [[-60, -72], [0, -112], [60, -72]], lg(c, 0, -112, 0, -72, '#c85a3a', '#9a3a22'));
    porte(c, -14, 0, 26, 38, '#8a5a2a'); fenetre(c, 26, -42, 20, 20);
    // roue
    c.save(); c.translate(62, -32); c.rotate(t * 0.7 * (e.actif ? 1 : 0.15)); ell(c, 0, 0, 26, 26, '#a8743a', true, 2.2); ell(c, 0, 0, 20, 20, '#d8a868', true, 1.5);
    for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -20); c.lineWidth = 3; c.strokeStyle = CONTOUR; c.stroke(); } ell(c, 0, 0, 5, 5, '#5a3418', false); c.restore();
    // cannes empilées
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-86 + i * 5, 2); c.lineTo(-70 + i * 5, -34 - i * 2); c.lineWidth = 5; c.strokeStyle = CONTOUR; c.stroke(); c.lineWidth = 3; c.strokeStyle = i % 2 ? '#8a5a8a' : '#7a9a3a'; c.stroke(); }
  },
  fournil(c, t, e) {
    ombre(c, 0, 6, 70, 12, 0.25);
    planches(c, 0, 0, 100, 70, '#f0d8b0', '#d0a878');
    poly(c, [[-60, -66], [0, -108], [60, -66]], lg(c, 0, -108, 0, -66, '#7a4a8a', '#52306a'));
    rr(c, 22, -126, 18, 40, 2, '#b8683a', true, 1.8);
    porte(c, -14, 0, 28, 38, '#6a3a1a'); fenetre(c, 28, -38, 22, 20);
    rr(c, -46, -50, 32, 12, 3, '#fff4d8', true, 1.5); c.fillStyle = '#7a4a22'; c.font = '800 9px "Baloo 2", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PAIN', -30, -44);
    if (e.actif) for (let i = 0; i < 3; i++) { const p = (t * 0.5 + i / 3) % 1; ell(c, 31 + Math.sin(p * 6 + i) * 6, -128 - p * 40, 6 + p * 10, 5 + p * 8, `rgba(255,255,255,${0.5 * (1 - p)})`, false); }
  },
  fromagerie(c, t, e) {
    ombre(c, 0, 6, 70, 12, 0.25);
    planches(c, 0, 0, 100, 68, '#fff0c8', '#e0c890');
    poly(c, [[-60, -64], [0, -102], [60, -64]], lg(c, 0, -102, 0, -64, '#3f9a5a', '#2a7040'));
    porte(c, -16, 0, 26, 36, '#7a4a22'); fenetre(c, 26, -36, 22, 20);
    ell(c, 38, -66, 16, 12, '#ffd84a', true, 1.8); c.fillStyle = '#d8a020'; for (const [dx, dy] of [[-5, -3], [4, 2], [-1, 4], [6, -4]]) { c.beginPath(); c.arc(38 + dx, -66 + dy, 2, 0, TAU); c.fill(); }
    ell(c, -64, -8, 10, 12, '#f4f4f4', true, 1.6); rr(c, -68, -28, 8, 8, 2, '#f4f4f4', true, 1.4);
  },
  pressoir(c, t, e) {
    ombre(c, 0, 6, 74, 12, 0.25);
    planches(c, 0, 0, 100, 66, '#e8c890', '#c89858');
    poly(c, [[-60, -62], [0, -98], [60, -62]], lg(c, 0, -98, 0, -62, '#e86a2a', '#b84418'));
    porte(c, -14, 0, 26, 36, '#6a3a1a');
    ell(c, 38, -16, 20, 28, '#a8743a', true, 2); for (const dy of [-34, -18, -2]) { c.beginPath(); c.ellipse(38, dy, 20, 5, 0, 0, TAU); c.strokeStyle = '#5a3418'; c.lineWidth = 2; c.stroke(); }
    ell(c, 76, -4, 10, 8, '#ffd24a', true, 1.4); ell(c, 88, -2, 9, 7, '#e8405a', true, 1.4);
  },
  grenier(c, t, e) {
    ombre(c, 0, 6, 54, 11, 0.25);
    rr(c, -42, -88, 84, 88, 6, lg(c, -42, 0, 42, 0, '#d8d4c8', '#a8a498'));
    for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(-42, -i * 17); c.lineTo(42, -i * 17); c.strokeStyle = 'rgba(80,70,50,.35)'; c.lineWidth = 1.6; c.stroke(); }
    poly(c, [[-50, -86], [0, -132], [50, -86]], lg(c, 0, -132, 0, -86, '#c84a3a', '#982a1e'));
    porte(c, 0, 0, 28, 36, '#6a3a1a');
    c.fillStyle = '#fff'; c.font = '800 11px "Baloo 2", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GRENIER', 0, -52);
  },
  etal(c, t, e) {
    ombre(c, 0, 6, 72, 12, 0.25);
    rr(c, -62, -34, 124, 34, 4, lg(c, 0, -34, 0, 0, '#d8a060', '#a87438'));
    for (let i = 0; i < 6; i++) { const col = i % 2 ? '#fff' : '#e03a3a'; poly(c, [[-66 + i * 22, -92], [-66 + (i + 1) * 22, -92], [-62 + (i + 1) * 22, -60], [-62 + i * 22, -60]], col, true, 1.6); }
    rr(c, -64, -96, 128, 8, 3, '#8a5a30', true, 1.8);
    rr(c, -58, -92, 4, 60, 1, '#8a5a30', false); rr(c, 54, -92, 4, 60, 1, '#8a5a30', false);
    // caisses de fruits
    for (const [dx, col] of [[-36, '#f0b020'], [-6, '#e8405a'], [24, '#5cb040']]) { rr(c, dx - 13, -48, 26, 16, 3, '#c89050', true, 1.5); for (let i = 0; i < 3; i++) ell(c, dx - 7 + i * 7, -50, 5, 5, col, true, 1.2); }
    c.fillStyle = '#fff8e0'; rr(c, -26, -22, 52, 14, 3, '#fff8e0', true, 1.5); c.fillStyle = '#7a4a22'; c.font = '800 10px "Baloo 2", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('MARCHÉ', 0, -15);
  },
};


// ---- arbres modelés une fois puis recopiés (cocotier, flamboyant) : beaucoup plus de détails sans coût par image
const hz = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const CACHE_ARBRE = new Map();
function spriteArbre(type, v, dessiner, o = {}) {
  const cle = type + v; let e = CACHE_ARBRE.get(cle);
  if (!e) {
    const K = 2, W = o.W || 260, H = o.H || 270, cx = o.cx ?? W / 2, bas = o.bas ?? 14, cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W * K, H * K) : Object.assign(document.createElement('canvas'), { width: W * K, height: H * K }), g = cv.getContext('2d');
    g.scale(K, K); g.translate(cx, H - bas); dessiner(g, v); e = { cv, K, W, H, cx, bas }; CACHE_ARBRE.set(cle, e);
  }
  return e;
}
function poserSprite(c, e) { c.drawImage(e.cv, -e.cx, -(e.H - e.bas), e.W, e.H); }
function frondePalme(g, ox, oy, ang, L, tomb, vert1, vert2, f) {
  // un palme : nervure arquée puis folioles qui retombent de chaque côté
  const ex = ox + Math.cos(ang) * L, ey = oy + Math.sin(ang) * L * 0.55 + tomb, cx = ox + Math.cos(ang) * L * 0.55, cy = oy + Math.sin(ang) * L * 0.9 - 8;
  g.lineCap = 'round'; g.strokeStyle = '#4a6a2a'; g.lineWidth = 4; g.beginPath(); g.moveTo(ox, oy); g.quadraticCurveTo(cx, cy, ex, ey); g.stroke();
  const n = 15;
  for (let i = 1; i <= n; i++) {
    const u = i / (n + 1), px = (1 - u) * (1 - u) * ox + 2 * u * (1 - u) * cx + u * u * ex, py = (1 - u) * (1 - u) * oy + 2 * u * (1 - u) * cy + u * u * ey;
    const tx = 2 * (1 - u) * (cx - ox) + 2 * u * (ex - cx), ty = 2 * (1 - u) * (cy - oy) + 2 * u * (ey - cy), tl = Math.hypot(tx, ty) || 1, nx = -ty / tl, ny = tx / tl;
    const lf = (15 - u * 7) * f; g.lineWidth = 3; g.strokeStyle = i % 2 ? vert1 : vert2;
    for (const sg of [1, -1]) { g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + nx * sg * lf * 0.7 + tx / tl * 3, py + ny * sg * lf * 0.7 + 3, px + nx * sg * lf * 0.8 + tx / tl * 6, py + ny * sg * lf + 9 + u * 4); g.stroke(); }
  }
}
function dessinerCocotierSprite(g, v) {
  const lean = (v - 1.5) * 16, top = { x: lean, y: -132 };
  // fût : conique, courbe, annelé
  const bords = [];
  for (let i = 0; i <= 14; i++) { const u = i / 14, x = lean * u * u + 6 * Math.sin(u * 2.2) * (1 - u * 0.4), y = -132 * u, w = 8.5 - u * 3.4 + (u < 0.1 ? (0.1 - u) * 26 : 0); bords.push([x, y, w]); }
  g.beginPath(); bords.forEach(([x, y, w], i) => i ? g.lineTo(x - w, y) : g.moveTo(x - w, y)); for (let i = bords.length - 1; i >= 0; i--) g.lineTo(bords[i][0] + bords[i][2], bords[i][1]); g.closePath();
  const gr = g.createLinearGradient(-12, 0, 12, 0); gr.addColorStop(0, '#8a6a42'); gr.addColorStop(0.5, '#c4a068'); gr.addColorStop(1, '#8a6a42'); g.fillStyle = gr; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(60,36,14,.8)'; g.stroke();
  g.strokeStyle = 'rgba(70,44,18,.5)'; g.lineWidth = 1.4; for (let i = 1; i < 14; i++) { const [x, y, w] = bords[i]; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y + 3.2, x + w, y); g.stroke(); }
  // couronne de palmes : vieilles retombantes derrière, jeunes dressées devant
  const cols = [['#1f6a2a', '#2f8230'], ['#2a7a30', '#3f9a3a'], ['#38903a', '#52ae44']];
  for (let i = 0; i < 12; i++) { const a = Math.PI + (i + 0.5) * Math.PI / 12 + (hz(i, v) - 0.5) * 0.25, L = 70 + hz(i * 3, v) * 20, haut = Math.sin(a) < -0.7; const k = cols[i % 3]; frondePalme(g, top.x, top.y, a, L * (haut ? 0.8 : 1), haut ? -4 : 14 + hz(i, 9) * 12, k[0], k[1], haut ? 0.8 : 1); }
  for (const a of [Math.PI + 0.12, 2 * Math.PI - 0.12]) { g.strokeStyle = '#9a8a40'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(top.x, top.y); g.quadraticCurveTo(top.x + Math.cos(a) * 26, top.y + 6, top.x + Math.cos(a) * 34, top.y + 30); g.stroke(); }   // palmes sèches
  // régimes de noix de coco
  for (const [dx, dy, r] of [[-5, 5, 6.5], [5, 6, 6.5], [0, 11, 6.5], [-9, 12, 5.5], [8, 13, 5.5]]) { const gg = g.createRadialGradient(top.x + dx - 2, top.y + dy - 2, 1, top.x + dx, top.y + dy, r); gg.addColorStop(0, '#9aa850'); gg.addColorStop(1, '#5a6a2a'); g.fillStyle = gg; g.beginPath(); g.arc(top.x + dx, top.y + dy, r, 0, 7); g.fill(); g.lineWidth = 1.4; g.strokeStyle = 'rgba(40,40,10,.7)'; g.stroke(); }
}
function dessinerFlamboyantSprite(g, v) {
  const brun = '#6a4426';
  g.lineCap = 'round'; g.lineJoin = 'round';
  // tronc et grosses branches en candélabre
  for (const [w, pts] of [[13, [[0, 4], [-3, -34], [-6, -60]]], [8, [[-3, -38], [-24, -62], [-42, -80]]], [8, [[-4, -52], [24, -68], [46, -86]]], [6, [[-6, -60], [-8, -88], [-4, -104]]]]) {
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); g.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]); g.lineWidth = w + 3; g.strokeStyle = CONTOUR; g.stroke(); g.lineWidth = w; g.strokeStyle = brun; g.stroke();
  }
  // contreforts
  g.fillStyle = brun; g.beginPath(); g.moveTo(-14, 4); g.quadraticCurveTo(-8, -6, -5, -26); g.lineTo(5, -26); g.quadraticCurveTo(8, -6, 14, 4); g.closePath(); g.fill();
  // ombrelle de feuillage fin, large et plate
  const verts = ['#3f8a34', '#4f9c3c', '#62ad46', '#2f7a30'];
  for (let i = 0; i < 26; i++) { const a = hz(i, v) * 6.283, r = Math.sqrt(hz(i, v + 5)) * 92, x = Math.cos(a) * r, y = -96 + Math.sin(a) * r * 0.34 - Math.max(0, 1 - r / 92) * 14; g.fillStyle = verts[i % 4]; g.beginPath(); g.ellipse(x, y, 26 + hz(i, 7) * 12, 13 + hz(i, 8) * 5, (hz(i, 3) - 0.5) * 0.4, 0, 7); g.fill(); }
  // folioles fines sur le dessus (bipennées)
  g.lineWidth = 1.5; for (let i = 0; i < 70; i++) { const a = hz(i, v + 2) * 6.283, r = Math.sqrt(hz(i, v + 9)) * 96, x = Math.cos(a) * r, y = -100 + Math.sin(a) * r * 0.32 - Math.max(0, 1 - r / 96) * 14; g.strokeStyle = i % 2 ? '#7cc255' : '#4a9a3a'; g.beginPath(); g.moveTo(x - 8, y + 2); g.lineTo(x + 8, y - 2); g.stroke(); }
  // fleurs rouge orangé, par grappes sur tout le dessus
  const fl = ['#e8281c', '#f0401c', '#ff6a1c', '#d81e1e', '#ff8a24'];
  for (let i = 0; i < 150; i++) {
    const a = hz(i, v + 11) * 6.283, r = Math.sqrt(hz(i, v + 13)) * 92, x = Math.cos(a) * r, y = -104 + Math.sin(a) * r * 0.33 - Math.max(0, 1 - r / 92) * 14 + hz(i, 4) * 6;
    g.fillStyle = fl[i % 5]; for (let k = 0; k < 5; k++) { const b = k * 1.2566 + hz(i, 6), px = x + Math.cos(b) * 3.2, py = y + Math.sin(b) * 2.4; g.beginPath(); g.ellipse(px, py, 3.2, 2.4, b, 0, 7); g.fill(); }
    if (i % 4 === 0) { g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(x, y, 1.1, 0, 7); g.fill(); }
  }
  // pétales tombés au sol
  for (let i = 0; i < 26; i++) { g.fillStyle = fl[i % 5]; g.globalAlpha = 0.75; g.beginPath(); g.ellipse((hz(i, v + 21) - 0.5) * 120, 4 + hz(i, v + 22) * 12, 3, 1.8, hz(i, 1), 0, 7); g.fill(); } g.globalAlpha = 1;
}

// ------------------------------------------------------------ les kaz créoles (cases réunionnaises)
// Sept maisons différentes : bois sous tôle, case pavillon à quatre pentes, case à varangue. Chacune a ses lambrequins,
// ses fenêtres à petits bois et volets à Z, sa porte à Z, son jardin avec barrière et son parc animal.
export const KAZ_STYLES = [
  { mur: '#f4d870', clin: '#d8b24a', toit: '#b8402c', bois: '#fff4dc', volet: '#2f8a5a', forme: 'tole',     lamb: 0, W: 128, fen: [-42, 42], fleur: '#e8348a', plante: 'banane' },
  { mur: '#8ec8d8', clin: '#62a4ba', toit: '#6a7a86', bois: '#fffaf0', volet: '#c8402a', forme: 'varangue', lamb: 1, W: 152, fen: [-52, 52], fleur: '#ff7a1c', plante: 'papaye' },
  { mur: '#f2b8c0', clin: '#d890a0', toit: '#a84030', bois: '#ffffff', volet: '#3a7ab0', forme: 'pavillon', lamb: 2, W: 140, fen: [-46, 46], fleur: '#c82a2a', plante: 'banane' },
  { mur: '#a8d890', clin: '#78b060', toit: '#c8503a', bois: '#fff8e0', volet: '#8a4a9a', forme: 'tole',     lamb: 3, W: 118, fen: [-38, 38], fleur: '#ffd02a', plante: 'papaye' },
  { mur: '#f6efe0', clin: '#d4c8a8', toit: '#2f6a8a', bois: '#c8402a', volet: '#2f8a5a', forme: 'varangue', lamb: 4, W: 146, fen: [-50, 50], fleur: '#d83a8a', plante: 'banane' },
  { mur: '#e8a868', clin: '#c08040', toit: '#8a3a2a', bois: '#fff4dc', volet: '#2a6a9a', forme: 'pavillon', lamb: 0, W: 134, fen: [-44, 44], fleur: '#f04a2a', plante: 'papaye' },
  { mur: '#c8b8e0', clin: '#a090c0', toit: '#a8402e', bois: '#fffaf0', volet: '#e8a020', forme: 'tole',     lamb: 1, W: 124, fen: [-40, 40], fleur: '#ff5a8a', plante: 'banane' },
];
function lambrequin(g, x0, x1, y, style, col, h = 12) {
  g.save(); g.fillStyle = col; g.strokeStyle = 'rgba(90,60,30,.55)'; g.lineWidth = 0.9;
  g.fillRect(x0, y, x1 - x0, 3); g.strokeRect(x0, y, x1 - x0, 3);
  const p = [10, 12, 12, 14, 9][style]; const n = Math.max(1, Math.floor((x1 - x0) / p)), st = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * st, yy = y + 3; g.beginPath();
    if (style === 0) { g.moveTo(x, yy); g.lineTo(x + st, yy); g.lineTo(x + st / 2, yy + h); }                                           // dents
    else if (style === 1) { g.moveTo(x, yy); g.quadraticCurveTo(x + st / 2, yy + h * 1.5, x + st, yy); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.arc(x + st / 2, yy + h * 0.78, 1.6, 0, 7); }   // ogives et perle
    else if (style === 2) { g.moveTo(x + st / 2, yy); g.lineTo(x + st, yy + h / 2); g.lineTo(x + st / 2, yy + h); g.lineTo(x, yy + h / 2); }  // losanges
    else if (style === 3) { g.moveTo(x + 1, yy); g.lineTo(x + st - 1, yy); g.lineTo(x + st - 1, yy + h * 0.45); g.quadraticCurveTo(x + st / 2, yy + h * 1.15, x + 1, yy + h * 0.45); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.arc(x + st / 2, yy + h * 0.4, 2, 0, 7); g.fillStyle = 'rgba(120,80,40,.5)'; g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x + st / 2, yy + h * 0.95, 1.4, 0, 7); }   // dentelle florale
    else { g.moveTo(x + 1, yy); g.lineTo(x + st - 1, yy); g.lineTo(x + st - 1, yy + h * 0.8); g.arc(x + st / 2, yy + h * 0.8, st / 2 - 1, 0, Math.PI); g.closePath(); }   // balustres
    g.closePath(); g.fill(); g.stroke();
  }
  g.restore();
}
function zBrace(g, x, y, w, h, col) {
  g.save(); g.strokeStyle = col; g.lineWidth = 2.4; g.lineCap = 'butt'; g.beginPath(); g.moveTo(x + 1.5, y + 3.5); g.lineTo(x + w - 1.5, y + 3.5); g.lineTo(x + 1.5, y + h - 3.5); g.lineTo(x + w - 1.5, y + h - 3.5); g.stroke(); g.restore();   // le Z : barre haute, diagonale, barre basse
}
function porteZ(g, x, y, w, h, st) {
  g.fillStyle = st.volet; g.fillRect(x - 2, y - 2, w + 4, h + 2); g.fillStyle = '#7a4a28'; g.fillRect(x, y, w, h);
  g.strokeStyle = 'rgba(40,20,8,.45)'; g.lineWidth = 0.9; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(x + i * w / 5, y); g.lineTo(x + i * w / 5, y + h); g.stroke(); }   // planches
  zBrace(g, x, y, w, h, st.bois); g.fillStyle = '#e8c04a'; g.beginPath(); g.arc(x + w - 4, y + h / 2, 1.8, 0, 7); g.fill();
  g.fillStyle = st.bois; g.strokeStyle = 'rgba(90,60,30,.55)'; g.beginPath(); g.arc(x + w / 2, y - 3, w / 2 + 1, Math.PI, 0); g.fill(); g.stroke();   // imposte en éventail
  g.strokeStyle = 'rgba(90,60,30,.5)'; for (let i = 0; i < 4; i++) { const a = Math.PI + (i + 1) * Math.PI / 5; g.beginPath(); g.moveTo(x + w / 2, y - 3); g.lineTo(x + w / 2 + Math.cos(a) * (w / 2 + 1), y - 3 + Math.sin(a) * (w / 2 + 1)); g.stroke(); }
}
function dessinerKazSprite(g, i) {
  const st = KAZ_STYLES[i % KAZ_STYLES.length], W = st.W, hm = 56, v = hz(i, 3);
  g.lineCap = 'round'; g.lineJoin = 'round';
  // jardin : sol, allée, plantes du fond
  g.fillStyle = 'rgba(0,0,0,.14)'; g.beginPath(); g.ellipse(0, 6, W / 2 + 18, 9, 0, 0, 7); g.fill();
  if (st.plante === 'banane') { for (const px of [-W / 2 - 22, -W / 2 - 4]) { g.strokeStyle = '#a8c060'; g.lineWidth = 6; g.beginPath(); g.moveTo(px, 4); g.lineTo(px + 2, -52); g.stroke(); for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * 0.7; g.strokeStyle = k % 2 ? '#4aa03a' : '#5cb040'; g.lineWidth = 6; g.beginPath(); g.moveTo(px + 2, -52); g.quadraticCurveTo(px + Math.cos(a) * 18, -52 + Math.sin(a) * 14 - 6, px + Math.cos(a) * 34, -50 + Math.sin(a) * 22 + 12); g.stroke(); } } }
  else { const px = -W / 2 - 14; g.strokeStyle = '#9a7a4a'; g.lineWidth = 5; g.beginPath(); g.moveTo(px, 4); g.lineTo(px, -50); g.stroke(); for (let k = 0; k < 6; k++) { const a = k * 1.047; g.strokeStyle = '#4a9a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(px, -50); g.lineTo(px + Math.cos(a) * 22, -54 + Math.sin(a) * 8 - 4); g.stroke(); g.fillStyle = '#d8a030'; g.beginPath(); g.arc(px + Math.cos(a) * 5, -46 + Math.sin(a) * 2, 3.4, 0, 7); g.fill(); } }
  // murs en clins de bois
  g.fillStyle = '#9a8a7a'; g.fillRect(-W / 2 - 2, -4, W + 4, 6);
  g.fillStyle = st.mur; g.fillRect(-W / 2, -hm, W, hm - 3); g.strokeStyle = st.clin; g.lineWidth = 1; for (let y = -hm + 5; y < -4; y += 5) { g.beginPath(); g.moveTo(-W / 2, y); g.lineTo(W / 2, y); g.stroke(); }
  g.strokeStyle = 'rgba(70,40,20,.6)'; g.lineWidth = 1.6; g.strokeRect(-W / 2, -hm, W, hm - 3);
  g.fillStyle = st.bois; g.fillRect(-W / 2 - 2, -hm, 4, hm - 3); g.fillRect(W / 2 - 2, -hm, 4, hm - 3);   // planches de rive
  // toit selon la forme
  const tl = (x, y, w, h) => { g.fillStyle = st.toit; g.fill(); g.strokeStyle = 'rgba(40,20,10,.6)'; g.lineWidth = 1.8; g.stroke(); void x; void y; void w; void h; };
  if (st.forme === 'tole') {
    g.beginPath(); g.moveTo(-W / 2 - 14, -hm + 2); g.lineTo(0, -hm - 46); g.lineTo(W / 2 + 14, -hm + 2); g.closePath(); tl();
    g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1.2; for (let k = -W / 2 - 8; k < W / 2 + 10; k += 5) { const t0 = (k + W / 2 + 14) / (W + 28), ya = -hm + 2 - Math.min(t0, 1 - t0) * 2 * 48; g.beginPath(); g.moveTo(k, -hm + 2); g.lineTo(k, ya + 2); g.stroke(); }   // tôle ondulée
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(-W / 2 - 14, -hm, W + 28, 3);
    g.fillStyle = st.bois; g.beginPath(); g.moveTo(-14, -hm - 18); g.lineTo(0, -hm - 34); g.lineTo(14, -hm - 18); g.closePath(); g.fill(); g.fillStyle = '#9fd0e8'; g.beginPath(); g.arc(0, -hm - 22, 4, 0, 7); g.fill();   // lucarne de pignon
    lambrequin(g, -W / 2 - 10, W / 2 + 10, -hm + 1, st.lamb, st.bois, 12);
  } else if (st.forme === 'pavillon') {
    g.beginPath(); g.moveTo(-W / 2 - 14, -hm + 2); g.lineTo(-W / 4, -hm - 44); g.lineTo(W / 4, -hm - 44); g.lineTo(W / 2 + 14, -hm + 2); g.closePath(); tl();
    g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-W / 2 - 14, -hm + 2); g.lineTo(-W / 4, -hm - 44); g.moveTo(W / 2 + 14, -hm + 2); g.lineTo(W / 4, -hm - 44); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 1.2; for (let k = -W / 2 + 4; k < W / 2; k += 6) { g.beginPath(); g.moveTo(k, -hm + 2); g.lineTo(k * 0.55, -hm - 43); g.stroke(); }
    for (const sx of [-W / 4, W / 4]) { g.fillStyle = '#5a3a1a'; g.beginPath(); g.moveTo(sx - 3, -hm - 44); g.lineTo(sx, -hm - 62); g.lineTo(sx + 3, -hm - 44); g.closePath(); g.fill(); g.fillStyle = st.bois; g.beginPath(); g.arc(sx, -hm - 62, 2.6, 0, 7); g.fill(); }   // bonnets de poinçon
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(-W / 2 - 14, -hm, W + 28, 3);
    lambrequin(g, -W / 2 - 10, W / 2 + 10, -hm + 1, st.lamb, st.bois, 12);
  } else {  // varangue : grand auvent soutenu par des piliers, balustrade et marches
    g.beginPath(); g.moveTo(-W / 2 - 10, -hm - 2); g.lineTo(-W / 3, -hm - 38); g.lineTo(W / 3, -hm - 38); g.lineTo(W / 2 + 10, -hm - 2); g.closePath(); tl();
    g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 1.2; for (let k = -W / 2; k < W / 2; k += 6) { g.beginPath(); g.moveTo(k, -hm - 2); g.lineTo(k * 0.66, -hm - 37); g.stroke(); }
    g.fillStyle = st.toit; g.fillRect(-W / 2 - 14, -hm - 4, W + 28, 8); g.strokeStyle = 'rgba(40,20,10,.6)'; g.lineWidth = 1.6; g.strokeRect(-W / 2 - 14, -hm - 4, W + 28, 8);
    lambrequin(g, -W / 2 - 12, W / 2 + 12, -hm + 4, st.lamb, st.bois, 13);
  }
  // porte à Z au centre, deux fenêtres à petits bois et volets à Z
  if (st.forme === 'varangue') {
    for (const px of [-W / 2 + 4, -W / 6, W / 6, W / 2 - 4]) { g.fillStyle = st.bois; g.fillRect(px - 3, -hm + 8, 6, hm - 4); g.strokeStyle = 'rgba(90,60,30,.6)'; g.lineWidth = 1; g.strokeRect(px - 3, -hm + 8, 6, hm - 4); g.fillRect(px - 5, -hm + 6, 10, 3); }
    g.fillStyle = st.bois; g.fillRect(-W / 2 + 4, -18, W - 8, 2.4); g.fillRect(-W / 2 + 4, -4, W - 8, 2.4); for (let x = -W / 2 + 8; x < W / 2 - 4; x += 5) { if (Math.abs(x) < 14) continue; g.beginPath(); g.ellipse(x, -11, 1.5, 7, 0, 0, 7); g.fill(); }   // balustres tournés
    g.fillStyle = '#c8b090'; for (let k = 0; k < 3; k++) g.fillRect(-16 - k * 3, -3 + k * 3, 32 + k * 6, 3);   // marches
  } else { g.fillStyle = '#c8b090'; g.fillRect(-18, -4, 36, 4); g.fillRect(-22, 0, 44, 3); }
  // chat sur le muret ? (dessiné en direct) — jardin : allée, barrière créole et parterres
  g.fillStyle = '#e8d8a8'; g.beginPath(); g.moveTo(-14, 3); g.lineTo(14, 3); g.lineTo(22, 26); g.lineTo(-22, 26); g.closePath(); g.fill();
  const bx0 = -W / 2 - 30, bx1 = W / 2 + 134, fy = 26, gx = W / 2 + 73;
  g.fillStyle = st.bois; g.strokeStyle = 'rgba(90,60,30,.6)'; g.lineWidth = 0.9;
  for (let x = bx0; x < bx1; x += 7.5) { if ((x > -22 && x < 22) || (x > gx - 10 && x < gx + 8)) continue; g.beginPath(); g.moveTo(x, fy + 2); g.lineTo(x, fy - 12); g.lineTo(x + 2.2, fy - 15); g.lineTo(x + 4.4, fy - 12); g.lineTo(x + 4.4, fy + 2); g.closePath(); g.fill(); g.stroke(); }
  g.fillStyle = st.bois; g.fillRect(bx0, fy - 8, -22 - bx0, 2.2); g.fillRect(22, fy - 8, gx - 10 - 22, 2.2); g.fillRect(gx + 8, fy - 8, bx1 - gx - 8, 2.2);
  for (const sx of [gx - 11, gx + 9]) { g.fillStyle = st.volet; g.fillRect(sx - 2, fy - 17, 4, 21); }
  for (const sg of [-1, 1]) { g.fillStyle = st.volet; g.fillRect(sg * 24 - 3, fy - 18, 6, 22); g.fillStyle = st.bois; g.beginPath(); g.arc(sg * 24, fy - 19, 3.6, 0, 7); g.fill(); }   // piliers du portail
  // parterres de fleurs devant la maison
  for (let k = 0; k < 7; k++) { const fx = (k - 3) * 17 + (k > 3 ? 14 : -14), fyy = 14 + (k % 2) * 4; if (Math.abs(fx) < 20) continue; g.fillStyle = '#3f8a30'; g.beginPath(); g.ellipse(fx, fyy, 9, 6, 0, 0, 7); g.fill(); g.fillStyle = k % 2 ? st.fleur : '#fff2d0'; for (let q = 0; q < 4; q++) { g.beginPath(); g.arc(fx - 5 + q * 3.4, fyy - 3 + (q % 2) * 3, 2.2, 0, 7); g.fill(); } }
  // parc animal : grillage, piquets, poulailler, abreuvoir, paille
  const px0 = W / 2 + 28, px1 = W / 2 + 118, py0 = 2, py1 = 24;
  g.fillStyle = 'rgba(214,190,120,.55)'; g.fillRect(px0, py0, px1 - px0, py1 - py0);
  g.strokeStyle = 'rgba(70,50,30,.5)'; g.lineWidth = 0.8; for (let x = px0; x < px1; x += 5) { g.beginPath(); g.moveTo(x, py0); g.lineTo(x + 8, py1); g.stroke(); }
  g.fillStyle = '#8a6a40'; for (const x of [px0, (px0 + px1) / 2, px1]) g.fillRect(x - 1.6, py0 - 8, 3.2, py1 - py0 + 12); g.fillRect(px0, py0 - 5, px1 - px0, 1.8);
  g.fillStyle = '#b8884a'; g.fillRect(px1 - 26, py0 - 14, 22, 16); g.fillStyle = '#8a3a2a'; g.beginPath(); g.moveTo(px1 - 29, py0 - 14); g.lineTo(px1 - 15, py0 - 23); g.lineTo(px1 - 1, py0 - 14); g.closePath(); g.fill(); g.fillStyle = '#4a2a10'; g.fillRect(px1 - 18, py0 - 8, 6, 10);   // poulailler
  g.fillStyle = '#6aa8c8'; g.beginPath(); g.ellipse(px0 + 14, py1 - 5, 9, 3.4, 0, 0, 7); g.fill(); g.strokeStyle = '#4a6a80'; g.lineWidth = 1.2; g.stroke();   // abreuvoir
  void v;
}
export function dessinerKaz(c, i) {
  poserSprite(c, spriteArbre('kaz', i % KAZ_STYLES.length, dessinerKazSprite, { W: 420, H: 200, cx: 140, bas: 40 }));
}
export const kazGeom = i => { const st = KAZ_STYLES[i % KAZ_STYLES.length]; return { W: st.W, px0: st.W / 2 + 28, px1: st.W / 2 + 118, py0: 2, py1: 24, gx: st.W / 2 + 73, gy: 26, fen: st.fen }; };
// les parties qui bougent : porte, fenêtres, portail du parc (dessinées en direct)
export function dessinerKazVivant(c, i, e) {
  const st = KAZ_STYLES[i % KAZ_STYLES.length], gm = kazGeom(i); c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  for (const fx of st.fen) fenetreVivante(c, fx, -44, st, e.fen, e.lit);
  porteVivante(c, -11, -42, 22, 40, st, e.porte, e.lit);
  // portail du parc animal : un vantail qui pivote
  c.save(); c.translate(gm.gx - 9, gm.gy); c.rotate(-e.portail * 1.45); c.fillStyle = st.bois; c.strokeStyle = 'rgba(90,60,30,.7)'; c.lineWidth = 1; c.fillRect(0, -12, 17, 13); c.strokeRect(0, -12, 17, 13); c.strokeStyle = st.volet; c.lineWidth = 1.6; c.beginPath(); c.moveTo(1, -2); c.lineTo(16, -11); c.stroke(); c.restore();
  c.restore();
}
function porteVivante(g, x, y, w, h, st, o, lit) {
  g.fillStyle = st.volet; g.fillRect(x - 2, y - 2, w + 4, h + 2);
  g.fillStyle = lit ? '#6a4a20' : '#2a1a10'; g.fillRect(x, y, w, h);
  if (lit && o > 0.05) { const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, 'rgba(255,214,120,.9)'); gr.addColorStop(1, 'rgba(255,170,70,.5)'); g.fillStyle = gr; g.fillRect(x, y, w, h); }
  g.save(); g.translate(x, y); g.scale(Math.max(0.12, 1 - 0.88 * o), 1);          // le vantail pivote sur ses gonds
  g.fillStyle = '#7a4a28'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(40,20,8,.45)'; g.lineWidth = 0.9; for (let i2 = 1; i2 < 5; i2++) { g.beginPath(); g.moveTo(i2 * w / 5, 0); g.lineTo(i2 * w / 5, h); g.stroke(); }
  zBrace(g, 0, 0, w, h, st.bois); g.fillStyle = '#e8c04a'; g.beginPath(); g.arc(w - 4, h / 2, 1.8 / Math.max(0.3, 1 - 0.88 * o), 0, 7); g.fill(); g.restore();
  g.fillStyle = st.bois; g.strokeStyle = 'rgba(90,60,30,.55)'; g.lineWidth = 0.9; g.beginPath(); g.arc(x + w / 2, y - 3, w / 2 + 1, Math.PI, 0); g.fill(); g.stroke();
  g.strokeStyle = 'rgba(90,60,30,.5)'; for (let i2 = 0; i2 < 4; i2++) { const a = Math.PI + (i2 + 1) * Math.PI / 5; g.beginPath(); g.moveTo(x + w / 2, y - 3); g.lineTo(x + w / 2 + Math.cos(a) * (w / 2 + 1), y - 3 + Math.sin(a) * (w / 2 + 1)); g.stroke(); }
}
function fenetreVivante(g, cx, y, st, o, lit) {
  const w = 22, h = 28, x = cx - w / 2;
  g.fillStyle = st.bois; g.fillRect(x - 3, y - 3, w + 6, h + 6);
  g.fillStyle = lit ? '#ffd878' : '#9fd0e8'; g.fillRect(x, y, w, h); if (!lit) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 2, y + 2, 5, h - 4); }
  g.strokeStyle = st.bois; g.lineWidth = 1.6; for (const [a, b, c2, d] of [[x + w / 2, y, x + w / 2, y + h], [x, y + h / 3, x + w, y + h / 3], [x, y + 2 * h / 3, x + w, y + 2 * h / 3]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c2, d); g.stroke(); }
  for (const sg of [-1, 1]) { const sx = sg < 0 ? x - 11 * o : x + 11 + 11 * o; g.fillStyle = st.volet; g.fillRect(sx, y - 1, 11, h + 2); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 0.8; g.strokeRect(sx, y - 1, 11, h + 2); zBrace(g, sx, y - 1, 11, h + 2, st.bois); }   // volets à Z qui s'ouvrent ou se ferment
  g.fillStyle = '#8a5a30'; g.fillRect(x - 4, y + h + 3, w + 8, 3); g.fillStyle = '#4a9a38'; g.beginPath(); g.arc(x + 4, y + h + 1, 3.4, Math.PI, 0); g.arc(x + w - 4, y + h + 1, 3.4, Math.PI, 0); g.fill();
  lambrequin(g, x - 5, x + w + 5, y - 9, 0, st.bois, 5);
}
export function dessinerAnimalKaz(c, k, x, y, dir, ph, t, haut = 0) {
  c.save(); c.translate(x, y - haut); c.scale(dir, 1); const m = Math.sin(ph) * 1.2;
  const ell2 = (cx, cy, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, 7); c.fill(); };
  c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(0, 1, 7, 2, 0, 0, 7); c.fill();
  if (BP.village(c, k, ph)) { c.restore(); return; }
  if (k.t === 'poule') { c.strokeStyle = '#d89a3a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-1, -3); c.lineTo(-1 + m * 0.4, 0); c.moveTo(2, -3); c.lineTo(2 - m * 0.4, 0); c.stroke(); ell2(0, -6, 5.6, 4.4, k.c); c.fillStyle = k.c; c.beginPath(); c.moveTo(-5, -7); c.lineTo(-9, -12 + m * 0.3); c.lineTo(-4, -4); c.fill(); ell2(5, -10 - m * 0.2, 2.5, 2.5, k.c); ell2(5.4, -13, 1.1, 1.6, '#d8281c'); c.fillStyle = '#f0b020'; c.beginPath(); c.moveTo(7.4, -10.4); c.lineTo(10, -9.6); c.lineTo(7.4, -9); c.fill(); }
  else if (k.t === 'canard') { ell2(0, -5, 6.4, 3.8, k.c); ell2(-6, -7, 2.2, 2, k.c); ell2(5.4, -9, 2.6, 2.6, k.c === '#f6f2e6' ? '#f6f2e6' : '#2a6a4a'); c.fillStyle = '#f09a1c'; c.beginPath(); c.moveTo(7.6, -9.4); c.lineTo(11, -8.6); c.lineTo(7.6, -7.6); c.fill(); c.fillStyle = '#f09a1c'; c.fillRect(-2, -2, 1.6, 2); c.fillRect(1.4, -2, 1.6, 2 + m * 0.2); }
  else if (k.t === 'oie') { ell2(0, -8, 8.6, 5.4, '#fafaf4'); ell2(-8, -11, 3, 2.4, '#fafaf4'); c.strokeStyle = '#fafaf4'; c.lineWidth = 3; c.beginPath(); c.moveTo(6, -10); c.quadraticCurveTo(10, -16, 8.6, -21); c.stroke(); ell2(8.8, -22, 2.8, 2.5, '#fafaf4'); c.fillStyle = '#f08a1c'; c.beginPath(); c.moveTo(10.8, -22.4); c.lineTo(14, -21.4); c.lineTo(10.8, -20.4); c.fill(); c.strokeStyle = '#f08a1c'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-1, -3); c.lineTo(-1 + m * 0.5, 1); c.moveTo(3, -3); c.lineTo(3 - m * 0.5, 1); c.stroke(); c.strokeStyle = 'rgba(80,80,70,.5)'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(0, -8, 8.6, 5.4, 0, 0, 7); c.stroke(); }
  else if (k.t === 'chien') { ell2(0, -9, 9, 4.6, k.c); c.fillStyle = k.c; c.fillRect(-6, -6, 2.6, 6 + m * 0.3); c.fillRect(4, -6, 2.6, 6 - m * 0.3); ell2(9, -13, 4, 3.6, k.c); ell2(12.6, -12, 2, 1.6, '#f2e0c8'); ell2(8, -17, 1.8, 3, '#3a2410'); ell2(13, -13.4, 0.9, 0.9, '#1a1008'); c.strokeStyle = k.c; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-9, -10); c.quadraticCurveTo(-13, -16 + Math.sin(t * 9) * 2, -11, -18); c.stroke(); ell2(-1, -9, 3.4, 2.4, '#f2e0c8'); }
  else { ell2(0, -6, 6, 3.4, k.c); c.fillStyle = k.c; c.fillRect(-4, -4, 2, 4); c.fillRect(3, -4, 2, 4 - m * 0.2); ell2(6, -9, 3, 2.8, k.c); c.beginPath(); c.moveTo(4.4, -11); c.lineTo(5, -14.4); c.lineTo(6.6, -11.4); c.fill(); c.beginPath(); c.moveTo(6.6, -11); c.lineTo(8, -14.2); c.lineTo(8.6, -10.4); c.fill(); c.strokeStyle = k.c; c.lineWidth = 2; c.beginPath(); c.moveTo(-6, -6); c.quadraticCurveTo(-11, -9 + Math.sin(t * 3) * 3, -10, -14); c.stroke(); ell2(7.8, -9.4, 0.7, 0.7, '#2a8a3a'); }
  c.restore();
}

// une tige de canne (base en (x, y)) : tige, feuilles, flèche mauve
function tigeCanne(c, x, y) {
  const h1 = hz(x, y), h2 = hz(y, x), ht = 52 + h1 * 30, lean = (h2 - 0.5) * 12, bx = x + (h1 - 0.5) * 4, by = y + h2 * 3, tx = bx + lean, ty = by - ht;
  c.lineWidth = 3.2; c.strokeStyle = h1 > 0.5 ? '#7aa832' : '#9ab83c'; c.beginPath(); c.moveTo(bx, by); c.lineTo(tx, ty + 8); c.stroke();
  c.lineWidth = 2.3; c.strokeStyle = h2 > 0.5 ? '#3f7a24' : '#5a9a30';
  for (const sg of [-1, 1, 0.5]) { c.beginPath(); c.moveTo(tx, ty + 12 + (sg === 0.5 ? 14 : 0)); c.quadraticCurveTo(tx + sg * 12, ty - 6, tx + sg * 26, ty + 16 + h1 * 6); c.stroke(); }
  if (h1 > 0.82) { c.strokeStyle = '#cfc6e0'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(tx, ty + 6); c.lineTo(tx + lean * 0.3, ty - 22); c.stroke(); c.fillStyle = 'rgba(214,200,232,.9)'; c.beginPath(); c.ellipse(tx + lean * 0.3, ty - 28, 2.8, 9, 0, 0, 7); c.fill(); }
}
function frangeCanne(c, x, y1) { const h = hz(x, y1); c.strokeStyle = '#5aa030'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x, y1 + 14); c.lineTo(x + (h - 0.5) * 8, y1 + 4 - h * 8); c.stroke(); }
// mode : 'tout' (sol et tiges, vue d'origine), 'sol' (le sol seulement, pour la vue isométrique : les tiges sont alors debout, voir champCanneIso)
export function dessinerChampCanne(c, x0, y0, x1, y1, mode = 'tout') {
  // un très grand champ de canne à sucre : sol rouge brun, rangs serrés, tiges et feuilles, flèches mauves
  c.save(); c.lineCap = 'round';
  const sol = c.createLinearGradient(0, y0, 0, y1); sol.addColorStop(0, '#6a4528'); sol.addColorStop(1, '#85603a'); c.fillStyle = sol; c.fillRect(x0 - 16, y0 - 6, x1 - x0 + 32, y1 - y0 + 22);
  c.fillStyle = 'rgba(0,0,0,.14)'; for (let y = y0 + 8; y < y1 + 10; y += 20) c.fillRect(x0 - 10, y, x1 - x0 + 20, 3);
  if (mode === 'sol') { c.restore(); return; }
  for (let y = y0 + 34; y <= y1 + 6; y += 17) for (let x = x0 + 4; x < x1; x += 7.5) tigeCanne(c, x, y);
  for (let x = x0 - 10; x < x1 + 14; x += 6) frangeCanne(c, x, y1);
  c.restore();
}
// Vue isométrique : les tiges d'un champ debout, en bandes diagonales (profondeur x + y) à trier avec les autres objets.
// Chaque bande est une image dessinée une fois, à l'échelle SC ; le point (minX, minY) est son coin dans le plan d'écran à l'échelle 1.
export function champCanneIso(x0, y0, x1, y1, KI, SC = 1.5, bande = 170) {
  const L = [];
  for (let y = y0 + 34; y <= y1 + 6; y += 17) for (let x = x0 + 4; x < x1; x += 7.5) L.push({ x, y, f: 0 });
  for (let x = x0 - 10; x < x1 + 14; x += 6) L.push({ x, y: y1 + 8, f: 1 });
  L.sort((a, b) => (a.x + a.y) - (b.x + b.y));
  const groupes = new Map(); for (const q of L) { const g = Math.floor((q.x + q.y) / bande); (groupes.get(g) || groupes.set(g, []).get(g)).push(q); }
  const pr = (x, y) => ({ x: KI * (x - y), y: KI * 0.5 * (x + y) }), out = [];
  for (const [, G] of groupes) {
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (const q of G) { const p = pr(q.x, q.y); minX = Math.min(minX, p.x - 40); maxX = Math.max(maxX, p.x + 40); minY = Math.min(minY, p.y - 130); maxY = Math.max(maxY, p.y + 24); }
    const cv = document.createElement('canvas'); cv.width = Math.ceil((maxX - minX) * SC); cv.height = Math.ceil((maxY - minY) * SC);
    const c = cv.getContext('2d'); c.lineCap = 'round';
    for (const q of G) { const p = pr(q.x, q.y); c.setTransform(SC, 0, 0, SC, SC * (p.x - q.x - minX), SC * (p.y - q.y - minY)); if (q.f) frangeCanne(c, q.x, y1 + 8 - 8); else tigeCanne(c, q.x, q.y); }
    out.push({ k: G.reduce((s, q) => s + q.x + q.y, 0) / G.length, cv, minX, minY, w: maxX - minX, h: maxY - minY });
  }
  return out;
}

// ------------------------------------------------------------ décor
export function dessinerArbre(c, type, x, y, s = 1, t = 0, sansOmbre = false) {
  c.save(); c.translate(x, y); c.scale(s, s);
  if (!sansOmbre) { const petit = type === 'pousse' || type === 'souche'; ombre(c, 0, 3, petit ? 16 : 34, petit ? 6 : ARP.actif ? 15 : 8, 0.25); }
  if (ARP.arbre(c, type, x, y)) { c.restore(); return; }
  if (VEG.size) { const sp = VEG.get('a:' + type + ':' + variante(x, y)) || VEG.get('a:' + type + ':0'); if (sp) { poser(c, sp, 100); c.restore(); return; } }
  if (ARBRES_PLUS[type]) { ARBRES_PLUS[type](c, t, x); }
  else if (type === 'cocotier') { const v = Math.floor(hz(x, y) * 4); poserSprite(c, spriteArbre('cocotier', v, dessinerCocotierSprite)); }
  else if (type === 'flamboyant') { const v = Math.floor(hz(x, y) * 3); poserSprite(c, spriteArbre('flamboyant', v, dessinerFlamboyantSprite)); }
  else if (type === 'manguier') {
    rr(c, -6, -34, 12, 36, 3, '#8a5a30');
    ell(c, 0, -62, 44, 36, lg(c, 0, -98, 0, -26, '#4a9a38', '#2a6a2a'));
    ell(c, -18, -54, 22, 18, '#3a8a30', false); ell(c, 20, -58, 22, 18, '#58aa3e', false);
    for (const [dx, dy] of [[-18, -52], [10, -70], [22, -48]]) ell(c, dx, dy, 5, 6, '#f2a020', true, 1.2);
  } else if (type === 'bananier') {
    const bal = Math.sin(t * 1.1 + x) * 0.03; c.save(); c.rotate(bal);
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-6, -40, 2, -84); c.lineWidth = 14; c.strokeStyle = CONTOUR; c.stroke(); c.lineWidth = 10; c.strokeStyle = '#a8c060'; c.stroke();
    for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.7; feuille(c, 2, -84, 64, a, 15, i % 2 ? '#5cb040' : '#4aa03a'); }
    c.beginPath(); c.moveTo(6, -80); c.quadraticCurveTo(22, -72, 20, -52); c.lineWidth = 3; c.strokeStyle = '#7a5a30'; c.stroke();
    for (let r = 0; r < 3; r++) for (let k = 0; k < 4 - r; k++) { c.save(); c.translate(14 + k * 5 - r * 2, -66 + r * 6); c.rotate(0.35); ell(c, 0, 0, 3.6, 8.6, '#ffd83a', true, 1.3); c.restore(); }
    ell(c, 22, -48, 5, 7, '#9a3a5a', true, 1.3);
    c.restore();
  } else if (type === 'filao') {
    rr(c, -4, -50, 8, 52, 2, '#8a6a40');
    for (let i = 0; i < 5; i++) { const w = 30 - i * 4; ell(c, 0, -52 - i * 16, w, 10, i % 2 ? '#5a9a5a' : '#4a8a4e', true, 1.4); }
  } else { // buisson
    ell(c, 0, -14, 30, 20, '#4a9a38'); ell(c, -14, -12, 16, 14, '#58aa42', false); ell(c, 14, -14, 16, 14, '#3a8a30', false);
    for (const [dx, dy] of [[-12, -14], [8, -22], [16, -8]]) ell(c, dx, dy, 3.4, 3.4, '#ff6a8a', true, 1);
  }
  c.restore();
}

export function dessinerMontagnes(c, W, y0) {
  // le Piton des Neiges et la ligne de crête, en dégradés bleu-vert
  const g = c.createLinearGradient(0, y0 - 150, 0, y0);
  g.addColorStop(0, '#7896a0'); g.addColorStop(1, '#bfd0cc');
  c.fillStyle = g; c.beginPath(); c.moveTo(0, y0);
  c.lineTo(0, y0 - 70); c.lineTo(120, y0 - 100); c.lineTo(250, y0 - 78); c.lineTo(380, y0 - 130); c.lineTo(470, y0 - 150); c.lineTo(560, y0 - 112); c.lineTo(700, y0 - 92); c.lineTo(840, y0 - 120); c.lineTo(980, y0 - 84); c.lineTo(1120, y0 - 100); c.lineTo(W, y0 - 70); c.lineTo(W, y0); c.closePath(); c.fill();
  // Facettes rocheuses, sans sommet enneigé permanent.
  poly(c, [[380,y0-130],[470,y0-150],[443,y0-78],[405,y0]], 'rgba(56,85,87,.18)', false);
  poly(c, [[470,y0-150],[560,y0-112],[522,y0-54],[443,y0-78]], 'rgba(235,240,222,.18)', false);
  poly(c, [[700,y0-92],[840,y0-120],[805,y0-35],[755,y0]], 'rgba(56,85,87,.15)', false);
  const g2 = c.createLinearGradient(0, y0 - 80, 0, y0);
  g2.addColorStop(0, '#64856c'); g2.addColorStop(1, '#97ad83');
  c.fillStyle = g2; c.beginPath(); c.moveTo(0, y0);
  c.lineTo(0, y0 - 40); c.quadraticCurveTo(160, y0 - 78, 330, y0 - 44); c.quadraticCurveTo(520, y0 - 18, 690, y0 - 52); c.quadraticCurveTo(900, y0 - 84, 1080, y0 - 46); c.quadraticCurveTo(1200, y0 - 32, W, y0 - 50); c.lineTo(W, y0); c.closePath(); c.fill();
}

export function dessinerNuage(c, x, y, s, a = 0.9) {
  c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath();
  c.arc(x, y, 22 * s, 0, TAU); c.arc(x + 26 * s, y - 10 * s, 28 * s, 0, TAU); c.arc(x + 58 * s, y, 22 * s, 0, TAU); c.rect(x, y, 58 * s, 22 * s); c.fill();
}

// ------------------------------------------------------------ villageois
export function dessinerPersonne(c, look, x, y, s, humeur = 0, t = 0) {
  // (x, y) : bas du buste. s : taille de la tête.
  c.save(); c.translate(x, y);
  rr(c, -s * 0.9, -s * 0.2, s * 1.8, s * 1.1, [s * 0.7, s * 0.7, 0, 0], look.chemise, true, 1.8);
  rr(c, -s * 0.18, -s * 0.34, s * 0.36, s * 0.3, 3, look.peau, true, 1.5);
  ell(c, 0, -s * 0.9, s * 0.62, s * 0.66, look.peau);
  // cheveux
  c.beginPath(); c.ellipse(0, -s * 1.12, s * 0.66, s * 0.46, 0, Math.PI, TAU); c.fillStyle = look.cheveux; c.fill(); c.lineWidth = 1.8; c.strokeStyle = CONTOUR; c.stroke();
  if (look.chapeau === 'paille') {
    ell(c, 0, -s * 1.28, s * 1.15, s * 0.22, '#e8c868', true, 1.8); c.beginPath(); c.ellipse(0, -s * 1.38, s * 0.56, s * 0.42, 0, Math.PI, TAU); c.fillStyle = '#f0d478'; c.fill(); c.lineWidth = 1.8; c.strokeStyle = CONTOUR; c.stroke(); rr(c, -s * 0.56, -s * 1.42, s * 1.12, s * 0.14, 2, '#c8402a', false);
  } else if (look.chapeau === 'casquette') {
    c.beginPath(); c.ellipse(0, -s * 1.22, s * 0.62, s * 0.4, 0, Math.PI, TAU); c.fillStyle = '#2f7fb0'; c.fill(); c.lineWidth = 1.8; c.strokeStyle = CONTOUR; c.stroke(); ell(c, s * 0.46, -s * 1.2, s * 0.4, s * 0.1, '#2a6a96', true, 1.5);
  } else if (look.chapeau === 'foulard') {
    c.beginPath(); c.ellipse(0, -s * 1.16, s * 0.68, s * 0.46, 0, Math.PI, TAU); c.fillStyle = '#e8a020'; c.fill(); c.lineWidth = 1.8; c.strokeStyle = CONTOUR; c.stroke(); poly(c, [[s * 0.55, -s * 1.1], [s * 0.9, -s * 1.0], [s * 0.7, -s * 0.8]], '#e8a020', true, 1.5);
  }
  // visage
  const cl = Math.sin(t * 0.8 + x) > 0.97 ? 0.2 : 1;
  c.fillStyle = '#2a1a10'; c.beginPath(); c.ellipse(-s * 0.22, -s * 0.9, s * 0.07, s * 0.09 * cl, 0, 0, TAU); c.ellipse(s * 0.22, -s * 0.9, s * 0.07, s * 0.09 * cl, 0, 0, TAU); c.fill();
  ell(c, -s * 0.38, -s * 0.72, s * 0.1, s * 0.06, 'rgba(230,100,100,.4)', false); ell(c, s * 0.38, -s * 0.72, s * 0.1, s * 0.06, 'rgba(230,100,100,.4)', false);
  c.beginPath(); c.arc(0, -s * 0.74, s * (humeur > 0 ? 0.2 : 0.14), 0.15, Math.PI - 0.15); c.lineWidth = 2; c.strokeStyle = '#7a3a2a'; c.stroke();
  c.restore();
}

// Silhouette qui marche, pour les passants du chemin
export function dessinerPassant(c, look, x, y, s, dir, marche) {
  c.save(); c.translate(x, y); c.scale(dir, 1);
  ombre(c, 0, 1, s * 0.5, s * 0.12, 0.25);
  const p = Math.sin(marche) * s * 0.35;
  c.lineCap = 'round'; c.lineWidth = 5; c.strokeStyle = '#3a4a6a'; c.beginPath(); c.moveTo(-s * 0.12, -s * 0.8); c.lineTo(-s * 0.12 + p, 0); c.moveTo(s * 0.12, -s * 0.8); c.lineTo(s * 0.12 - p, 0); c.stroke();
  rr(c, -s * 0.34, -s * 1.5, s * 0.68, s * 0.8, s * 0.2, look.chemise, true, 1.6);
  c.lineWidth = 4; c.strokeStyle = look.peau; c.beginPath(); c.moveTo(-s * 0.3, -s * 1.38); c.lineTo(-s * 0.3 - p * 0.5, -s * 0.9); c.moveTo(s * 0.3, -s * 1.38); c.lineTo(s * 0.3 + p * 0.5, -s * 0.9); c.stroke();
  ell(c, 0, -s * 1.76, s * 0.3, s * 0.32, look.peau, true, 1.6);
  c.beginPath(); c.ellipse(0, -s * 1.86, s * 0.3, s * 0.2, 0, Math.PI, TAU); c.fillStyle = look.cheveux; c.fill(); c.lineWidth = 1.5; c.strokeStyle = CONTOUR; c.stroke();
  if (look.chapeau === 'paille') { ell(c, 0, -s * 1.92, s * 0.56, s * 0.1, '#e8c868', true, 1.5); c.beginPath(); c.ellipse(0, -s * 1.98, s * 0.28, s * 0.2, 0, Math.PI, TAU); c.fillStyle = '#f0d478'; c.fill(); c.stroke(); }
  c.fillStyle = '#2a1a10'; c.beginPath(); c.arc(s * 0.12, -s * 1.76, 1.6, 0, TAU); c.fill();
  c.restore();
}

// ------------------------------------------------------------ icônes d'objets (64 x 64)
function verre(c, coul, niveau = 0.7) {
  c.beginPath(); c.moveTo(18, 14); c.lineTo(46, 14); c.lineTo(41, 54); c.lineTo(23, 54); c.closePath(); c.fillStyle = 'rgba(230,246,252,.85)'; c.fill(); c.lineWidth = 2.4; c.strokeStyle = CONTOUR; c.stroke();
  c.beginPath(); const h = 40 * niveau; c.moveTo(20, 54 - h); c.lineTo(44, 54 - h); c.lineTo(41, 52); c.lineTo(23, 52); c.closePath(); c.fillStyle = coul; c.fill();
  brillance(c, 26, 28, 2.4, 10, 0.6);
}
function bocal(c, coul) {
  rr(c, 16, 22, 32, 34, 8, 'rgba(230,246,252,.85)', true, 2.4); rr(c, 18, 32, 28, 22, 6, coul, false); rr(c, 14, 14, 36, 10, 3, '#e8c850', true, 2); rr(c, 22, 38, 20, 12, 2, '#fff8e0', true, 1.3); brillance(c, 22, 30, 2, 8, 0.6);
}
function part(c, a, b) { poly(c, [[10, 50], [32, 12], [54, 50]], lg(c, 0, 12, 0, 50, a, b)); c.beginPath(); c.moveTo(14, 44); c.lineTo(50, 44); c.lineWidth = 2.4; c.strokeStyle = CONTOUR; c.stroke(); ell(c, 32, 30, 3, 3, '#7a3a8a', false); ell(c, 22, 40, 2.4, 2.4, '#7a3a8a', false); }

const ICONES = {
  mayi(c) { feuille(c, 32, 50, 36, -2.4, 9, '#68b438'); feuille(c, 32, 50, 36, -0.7, 9, '#7ccc4a'); ell(c, 32, 30, 11, 24, lg(c, 0, 6, 0, 54, '#ffe66a', '#f0b020')); for (let i = -1; i <= 1; i++) for (let j = -3; j <= 3; j++) { c.fillStyle = 'rgba(170,100,0,.28)'; c.fillRect(32 + i * 6 - 1, 30 + j * 7 - 1, 3, 3); } brillance(c, 28, 20, 2.4, 9, 0.5); },
  fouraj(c) { for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(32 + i * 2, 52); c.lineTo(32 + i * 5.5, 10 + Math.abs(i) * 3); c.lineWidth = 4; c.strokeStyle = CONTOUR; c.stroke(); c.lineWidth = 2.4; c.strokeStyle = i % 2 ? '#6ab030' : '#92cc48'; c.stroke(); } rr(c, 20, 34, 24, 7, 3, '#e04a3a', true, 1.8); },
  patat(c) { c.save(); c.translate(32, 32); c.rotate(-0.4); ell(c, 0, 0, 12, 25, lg(c, 0, -25, 0, 25, '#c8609a', '#8a3a72')); brillance(c, -4, -10, 2.6, 9, 0.45); c.restore(); feuille(c, 40, 14, 14, -1.1, 4, '#5cb040'); },
  kann(c) { for (const [dx, a] of [[-8, -0.12], [8, 0.1]]) { c.save(); c.translate(32 + dx, 54); c.rotate(a); for (let i = 0; i < 5; i++) { rr(c, -4, -i * 9.6 - 9.6, 8, 10, 1, i % 2 ? '#6a8a30' : '#8a5a8a', true, 1.6); } c.restore(); } },
  frez(c) { c.beginPath(); c.moveTo(14, 22); c.quadraticCurveTo(32, 66, 50, 22); c.quadraticCurveTo(32, 10, 14, 22); c.fillStyle = lg(c, 0, 10, 0, 56, '#ff6a7a', '#c81e3a'); c.fill(); c.lineWidth = 2.4; c.strokeStyle = CONTOUR; c.stroke(); for (const [dx, dy] of [[24, 28], [38, 28], [31, 36], [26, 44], [37, 44], [31, 24]]) { c.fillStyle = '#ffe890'; c.fillRect(dx, dy, 2.4, 3); } feuille(c, 32, 16, 12, -2.2, 4, '#4ea43a'); feuille(c, 32, 16, 12, -0.9, 4, '#62b84a'); feuille(c, 32, 16, 12, -1.55, 4, '#4ea43a'); brillance(c, 22, 26, 2.4, 6, 0.55); },
  anana(c) { for (let i = 0; i < 5; i++) feuille(c, 32, 22, 22, -Math.PI / 2 + (i - 2) * 0.4, 3.5, i % 2 ? '#4a9a5a' : '#62b070'); ell(c, 32, 40, 16, 20, lg(c, 16, 0, 48, 0, '#ffd84a', '#e8a020')); c.save(); c.beginPath(); c.ellipse(32, 40, 16, 20, 0, 0, TAU); c.clip(); c.strokeStyle = 'rgba(160,90,0,.55)'; c.lineWidth = 1.6; for (let i = -5; i <= 5; i++) { c.beginPath(); c.moveTo(i * 7 + 10, 18); c.lineTo(i * 7 + 54, 62); c.stroke(); c.beginPath(); c.moveTo(i * 7 + 54, 18); c.lineTo(i * 7 + 10, 62); c.stroke(); } c.restore(); },
  letchi(c) { ell(c, 32, 36, 19, 19, lg(c, 0, 16, 0, 56, '#ff6a7a', '#c01a38')); c.save(); c.beginPath(); c.arc(32, 36, 19, 0, TAU); c.clip(); c.fillStyle = 'rgba(120,10,30,.3)'; for (let i = 0; i < 16; i++) { c.beginPath(); c.arc(16 + (i % 4) * 11 + (Math.floor(i / 4) % 2) * 5, 20 + Math.floor(i / 4) * 11, 2.6, 0, TAU); c.fill(); } c.restore(); brillance(c, 25, 28, 4, 7, 0.55); feuille(c, 32, 18, 14, -0.6, 4, '#4ea43a'); },
  vanilie(c) { for (const [dx, a] of [[-10, -0.15], [0, 0.0], [10, 0.15]]) { c.save(); c.translate(32 + dx, 10); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(5, 24, -2, 46); c.lineWidth = 6; c.strokeStyle = CONTOUR; c.stroke(); c.lineWidth = 3.4; c.strokeStyle = '#4a3020'; c.stroke(); c.restore(); } ell(c, 44, 52, 5, 5, '#fffbe0', true, 1.4); ell(c, 20, 54, 4, 4, '#fffbe0', true, 1.4); },
  ze(c) { ell(c, 32, 34, 15, 20, lg(c, 0, 14, 0, 54, '#fffaf0', '#e8d4b0')); brillance(c, 26, 26, 3, 8, 0.7); },
  zecane(c) { ell(c, 32, 34, 15, 20, lg(c, 0, 14, 0, 54, '#f0fbf4', '#b8dcc8')); brillance(c, 26, 26, 3, 8, 0.7); },
  lait(c) { rr(c, 20, 18, 24, 38, 6, lg(c, 20, 0, 44, 0, '#ffffff', '#dde8f0')); rr(c, 24, 8, 16, 12, 3, '#3a8ad0', true, 2); rr(c, 22, 32, 20, 12, 2, '#3a8ad0', false); ell(c, 32, 38, 4, 4, '#fff', false); },
  laitkabri(c) { rr(c, 20, 18, 24, 38, 6, lg(c, 20, 0, 44, 0, '#fff8e8', '#e8dcc0')); rr(c, 24, 8, 16, 12, 3, '#4aa84a', true, 2); rr(c, 22, 32, 20, 12, 2, '#4aa84a', false); ell(c, 32, 38, 4, 4, '#fff', false); },
  sik(c) { poly(c, [[10, 52], [20, 28], [32, 14], [44, 28], [54, 52]], lg(c, 0, 14, 0, 52, '#c88a4a', '#8a5a2a')); for (const [dx, dy] of [[24, 40], [38, 36], [32, 28], [30, 46], [44, 46]]) { c.fillStyle = 'rgba(255,230,180,.6)'; c.fillRect(dx, dy, 3, 3); } },
  jukann(c) { verre(c, '#9ad050', 0.72); },
  gatopatat(c) { part(c, '#e8a040', '#b8662a'); },
  gatomayi(c) { part(c, '#ffe27a', '#e0a82a'); },
  fromaj(c) { poly(c, [[8, 48], [56, 48], [56, 30], [20, 16]], lg(c, 0, 16, 0, 48, '#fff2a0', '#f0c840')); rr(c, 8, 44, 48, 8, 2, '#f0c840', true, 1.8); for (const [dx, dy] of [[28, 34], [42, 40], [20, 42], [46, 32]]) ell(c, dx, dy, 3, 3, '#d8a020', true, 1); },
  beur(c) { c.beginPath(); c.moveTo(10, 28); c.lineTo(36, 18); c.lineTo(56, 28); c.lineTo(30, 40); c.closePath(); c.fillStyle = '#fff2a0'; c.fill(); c.lineWidth = 2.2; c.strokeStyle = CONTOUR; c.stroke(); poly(c, [[10, 28], [30, 40], [30, 54], [10, 42]], '#f0c840'); poly(c, [[30, 40], [56, 28], [56, 42], [30, 54]], '#e0b028'); },
  jusanana(c) { verre(c, '#ffc830', 0.72); poly(c, [[40, 8], [52, 14], [44, 20]], '#ffd84a', true, 1.5); },
  konfitir(c) { bocal(c, '#e03050'); },
  jusletchi(c) { verre(c, '#ff8aa8', 0.72); },
};
const cacheIcones = new Map();
// Objets rendus par l'Atelier d'iakwfx (atelier-sprites.js, seulement avec ?atelier=1) : canvas par identifiant.
const SPRITES = new Map();
export function surchargerObjet(id, canvas) { SPRITES.set(id, canvas); for (const k of [...cacheIcones.keys()]) if (k.startsWith(id + '@')) cacheIcones.delete(k); }
// Les récoltes photographiées remplacent les icônes dessinées. Au plus 2,5 s d'attente au chargement, puis elles arrivent en route.
const iconesPhoto = PH.pret.then(ok => { if (ok) for (const id of PH.RECOLTES_ID) { const cv = PH.recolte(id); if (cv) surchargerObjet(id, cv); } });
const produitsPhoto = PROD.pret.then(o => { if (o) for (const [id, cv] of Object.entries(o)) surchargerObjet(id, cv); });
await Promise.race([Promise.all([iconesPhoto, produitsPhoto, HAB.pret]), new Promise(r => setTimeout(r, 2500))]);
export function objetAtelier(id) { return SPRITES.get(id) || null; }
// Végétation 3D de l'Atelier (vegetation-3d.js) : { cv, ax, ay, ppu } par clé ; le dessin vectoriel reste le repli.
const VEG = new Map();
export function poserVegetation(cle, sp) { VEG.set(cle, sp); }
export function nbVegetation() { return VEG.size; }
function poser(c, sp, unite) { const k = unite / sp.ppu; c.drawImage(sp.cv, -sp.ax * k, -sp.ay * k, sp.cv.width * k, sp.cv.height * k); }
const variante = (x, y) => Math.abs(Math.floor(x * 0.1 + y * 0.07)) % 2;
export function icone(id, taille = 64) {
  const cle = id + '@' + taille;
  if (cacheIcones.has(cle)) return cacheIcones.get(cle);
  const cv = document.createElement('canvas'); cv.width = cv.height = taille * 2; const c = cv.getContext('2d'); c.scale(taille * 2 / 64, taille * 2 / 64);
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.save(); c.translate(0, 2); ombre(c, 32, 58, 16, 3.4, 0.3); c.restore();
  const sp = SPRITES.get(id); if (sp) { c.drawImage(sp, 6, 4, 52, 52); const u = cv.toDataURL('image/png'); cacheIcones.set(cle, u); return u; }
  const f = ICONES[id]; if (f) f(c); else iconeAuto(c, id);
  const url = cv.toDataURL('image/png'); cacheIcones.set(cle, url); return url;
}
export function iconeCulture(id, taille = 64) { return icone(id, taille); }

export function portrait(look, taille = 56) {
  const cle = 'p:' + look.nom + '@' + taille;
  if (cacheIcones.has(cle)) return cacheIcones.get(cle);
  const cv = document.createElement('canvas'); cv.width = cv.height = taille * 2; const c = cv.getContext('2d'); c.scale(taille * 2 / 64, taille * 2 / 64);
  c.fillStyle = 'rgba(255,248,226,.0)'; c.fillRect(0, 0, 64, 64);
  c.save(); c.beginPath(); c.roundRect(0, 0, 64, 64, 12); c.clip();
  const g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, '#bfe6f6'); g.addColorStop(1, '#d8f0c8'); c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  if (!HAB.portrait(c, VILLAGEOIS.findIndex(v => v.nom === look.nom), 64)) dessinerPersonne(c, look, 32, 66, 20, 1, 0);
  c.restore();
  const url = cv.toDataURL('image/png'); cacheIcones.set(cle, url); return url;
}


// =====================================================================
// Grande carte : nouvelles plantes, icônes, sources, bateau, décors
// =====================================================================
PLANTES.tomat = (c, s, g, mur) => {
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -s * 0.8); c.lineWidth = 4; c.strokeStyle = CONTOUR; c.stroke(); c.lineWidth = 2.4; c.strokeStyle = '#5aa23a'; c.stroke();
  for (let i = 0; i < 5; i++) { const yy = -s * (0.18 + i * 0.14), d = i % 2 ? 1 : -1; feuille(c, 0, yy, s * 0.36, d > 0 ? -0.45 : -2.7, s * 0.1, i % 2 ? '#58b042' : '#6cc44e'); }
  if (g > 0.5) for (const [dx, dy] of [[-0.2, -0.32], [0.2, -0.46], [-0.06, -0.66]]) { const k = mur ? 1 : Math.min(1, (g - 0.4) * 2); ell(c, dx * s, dy * s, s * 0.11 * k, s * 0.1 * k, mur ? lg(c, 0, dy * s - 6, 0, dy * s + 6, '#ff6a5a', '#d02a1a') : '#9acd4a', true, 1.5); if (mur) brillance(c, dx * s - 2, dy * s - 3, 2, 3, 0.6); }
};
PLANTES.piman = (c, s, g, mur) => {
  const n = 5;
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - 2) * 0.42, h = s * (0.5 + 0.1 * bruit(i + 9)); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * h, Math.sin(a) * h); c.lineWidth = 3.4; c.strokeStyle = '#5aa23a'; c.stroke(); feuille(c, Math.cos(a) * h * 0.7, Math.sin(a) * h * 0.7, s * 0.3, a + 0.9, s * 0.07, '#6cc44e'); }
  if (g > 0.5) for (let i = 0; i < 4; i++) { const k = mur ? 1 : Math.min(1, (g - 0.4) * 2), x = (i - 1.5) * s * 0.16, y = -s * (0.4 + 0.07 * (i % 2)); c.save(); c.translate(x, y); c.rotate(0.15 * (i - 1.5)); ell(c, 0, s * 0.06 * k, s * 0.045 * k, s * 0.12 * k, mur ? '#e8281a' : '#8ac04a', true, 1.4); c.restore(); }
};

function poisson(c, a, b) {
  c.save(); c.translate(34, 34);
  poly(c, [[-22, 0], [-32, -12], [-32, 12]], b, true, 2);
  ell(c, -2, 0, 26, 14, lg(c, 0, -14, 0, 14, a, b));
  poly(c, [[-6, -12], [4, -22], [10, -10]], b, true, 1.6);
  ell(c, 14, -3, 3.4, 3.4, '#fff', true, 1.4); ell(c, 15, -3, 1.4, 1.4, '#222', false); brillance(c, -4, -6, 9, 2.6, 0.4);
  c.restore();
}
function bol(c, coul, garn) {
  c.beginPath(); c.moveTo(8, 30); c.quadraticCurveTo(10, 58, 32, 58); c.quadraticCurveTo(54, 58, 56, 30); c.closePath(); c.fillStyle = lg(c, 0, 30, 0, 58, '#fff8ec', '#e0d0b4'); c.fill(); c.lineWidth = 2.4; c.strokeStyle = CONTOUR; c.stroke();
  ell(c, 32, 30, 24, 8, coul); if (garn) garn(c); brillance(c, 18, 34, 2.4, 6, 0.5);
  for (let i = 0; i < 2; i++) { c.beginPath(); c.moveTo(26 + i * 12, 22); c.quadraticCurveTo(22 + i * 12, 14, 28 + i * 12, 6); c.lineWidth = 2.4; c.strokeStyle = 'rgba(255,255,255,.55)'; c.stroke(); }
}
function bouteille(c, liquide, etiquette) {
  rr(c, 28, 6, 8, 12, 2, '#c8a070', true, 1.8); rr(c, 21, 16, 22, 40, 6, 'rgba(230,246,252,.85)', true, 2.4); rr(c, 23, 26, 18, 28, 4, liquide, false);
  rr(c, 24, 34, 16, 12, 2, etiquette, true, 1.2); brillance(c, 26, 30, 2, 9, 0.55);
}
Object.assign(ICONES, {
  tomat(c) { ell(c, 32, 37, 19, 17, lg(c, 0, 20, 0, 54, '#ff6a5a', '#c8281a')); for (let i = 0; i < 5; i++) feuille(c, 32, 21, 12, i * 1.26 - 1.9, 3.4, '#4aa04a'); brillance(c, 25, 31, 3, 6, 0.55); },
  piman(c) { c.save(); c.translate(32, 32); c.rotate(0.55); c.beginPath(); c.moveTo(-8, -22); c.quadraticCurveTo(14, -14, 6, 10); c.quadraticCurveTo(2, 26, -4, 31); c.quadraticCurveTo(-8, 14, -14, -6); c.closePath(); c.fillStyle = lg(c, -14, -20, 10, 30, '#ff5a3a', '#b01810'); c.fill(); c.lineWidth = 2.4; c.strokeStyle = CONTOUR; c.stroke(); rr(c, -13, -29, 10, 9, 3, '#4aa04a'); brillance(c, -6, -8, 2, 8, 0.5); c.restore(); },
  banann(c) { c.save(); c.translate(32, 34); c.lineCap = 'round'; for (const [dx, dy, col] of [[-3, 6, '#f2c230'], [3, -4, '#ffd83a']]) { c.beginPath(); c.moveTo(-22 + dx, dy - 8); c.quadraticCurveTo(dx, dy + 24, 24 + dx, dy - 12); c.lineWidth = 13; c.strokeStyle = CONTOUR; c.stroke(); c.lineWidth = 9; c.strokeStyle = col; c.stroke(); } rr(c, 18, -26, 8, 8, 2, '#6a4a20', true, 1.4); c.restore(); },
  mang(c) { c.save(); c.translate(32, 36); c.rotate(-0.4); ell(c, 0, 0, 18, 22, lg(c, 0, -22, 0, 22, '#ffcf3a', '#e8501a')); brillance(c, -6, -8, 3, 9, 0.5); c.restore(); feuille(c, 38, 14, 16, -0.6, 4, '#4aa04a'); },
  kok(c) { ell(c, 32, 36, 20, 20, lg(c, 0, 16, 0, 56, '#9a6a3a', '#5a3818')); for (const [dx, dy] of [[-5, -4], [5, -4], [0, 4]]) ell(c, 32 + dx, 36 + dy, 2.6, 2.6, '#2a1608', false); brillance(c, 24, 26, 3, 7, 0.4); },
  miel(c) { bocal(c, '#f0a818'); poly(c, [[26, 40], [30, 37], [34, 40], [34, 45], [30, 48], [26, 45]], '#f2c230', true, 1); },
  kamaron(c) { c.save(); c.translate(32, 34); c.lineCap = 'round'; c.beginPath(); c.moveTo(-22, 8); c.quadraticCurveTo(-22, -24, 6, -22); c.quadraticCurveTo(26, -18, 22, 8); c.lineWidth = 14; c.strokeStyle = CONTOUR; c.stroke(); c.lineWidth = 10; c.strokeStyle = '#ff8a4a'; c.stroke(); poly(c, [[-22, 8], [-30, 20], [-14, 18]], '#ff9a5a', true, 1.6); ell(c, 20, -12, 2.6, 2.6, '#222', false); c.beginPath(); c.moveTo(24, -16); c.quadraticCurveTo(36, -28, 40, -22); c.lineWidth = 1.8; c.strokeStyle = CONTOUR; c.stroke(); c.restore(); },
  vivano(c) { poisson(c, '#ff7a6a', '#c8302a'); },
  ton(c) { poisson(c, '#7a9ab8', '#3a5a7a'); },
  zourit(c) { ell(c, 32, 22, 16, 16, lg(c, 0, 6, 0, 38, '#b070d0', '#7a3a9a')); for (let i = 0; i < 5; i++) { const x0 = 18 + i * 7; c.beginPath(); c.moveTo(x0, 34); c.quadraticCurveTo(x0 + (i % 2 ? 7 : -7), 48, x0 + (i - 2) * 3, 56); c.lineWidth = 6; c.strokeStyle = CONTOUR; c.lineCap = 'round'; c.stroke(); c.lineWidth = 3.4; c.strokeStyle = '#9a50b8'; c.stroke(); } ell(c, 26, 24, 3.6, 3.6, '#fff', true, 1.2); ell(c, 38, 24, 3.6, 3.6, '#fff', true, 1.2); ell(c, 26.6, 24.4, 1.4, 1.4, '#222', false); ell(c, 38.6, 24.4, 1.4, 1.4, '#222', false); brillance(c, 26, 14, 4, 2.4, 0.5); },
  konfimang(c) { bocal(c, '#f08a20'); },
  gatokok(c) { part(c, '#fff8e8', '#e0cfa8'); },
  gatomiel(c) { part(c, '#f0b830', '#b87a10'); },
  rom(c) { bouteille(c, '#b8601a', '#fff4d8'); },
  romarranze(c) { bouteille(c, '#8a3a12', '#ffe8b0'); for (const dx of [-4, 2]) { c.beginPath(); c.moveTo(32 + dx, 30); c.quadraticCurveTo(36 + dx, 42, 31 + dx, 52); c.lineWidth = 2.6; c.strokeStyle = '#2a1608'; c.stroke(); } },
  rougay(c) { bol(c, '#e8402a', c => { for (const [dx, dy] of [[-10, -1], [0, 2], [10, -1], [-4, -3]]) ell(c, 32 + dx, 30 + dy, 4, 2.4, '#ff6a4a', false); }); },
  rougaipwason(c) { bol(c, '#f09a50', c => { ell(c, 30, 30, 9, 3, '#ffd0a0', false); ell(c, 38, 29, 5, 2, '#e8402a', false); }); },
  kamaronpiman(c) { bol(c, '#ee5a2a', c => { for (const dx of [-10, 0, 10]) ell(c, 32 + dx, 30, 4.4, 2.4, '#ff9a5a', true, 1); ell(c, 44, 28, 3, 1.6, '#c8180a', false); }); },
  karizourit(c) { bol(c, '#c8601a', c => { for (const dx of [-10, 0, 9]) { c.beginPath(); c.moveTo(32 + dx, 32); c.quadraticCurveTo(34 + dx, 26, 38 + dx, 30); c.lineWidth = 3.4; c.strokeStyle = '#8a3a9a'; c.lineCap = 'round'; c.stroke(); } }); },
});

// ------------------------------------------------------------ sources (verger, ruches, bassin, filet)
export function dessinerSource(c, dessin, x, y, t, pret = false) {
  if (dessin === 'manguier' || dessin === 'cocotier' || dessin === 'bananier') { dessinerArbre(c, dessin, x, y, dessin === 'cocotier' ? 1.1 : 1.15, t); return; }
  c.save(); c.translate(x, y);
  if (BAP.actif && dessin === 'bassin') { if (pret) BAP.camarons(c, t); c.restore(); return; }
  if (BAP.batiment(c, dessin, t)) {
    if (dessin === 'ruche') for (let i = 0, n = pret ? 9 : 5; i < n; i++) { const a = t * (1.5 + (i % 3) * .3) + i * 2.4, bx = 4 + Math.cos(a) * (20 + (i % 4) * 6), by = -20 + Math.sin(a * 1.37) * 15, v = Math.sin(t * 60 + i) > 0 ? 1.5 : .7; ell(c, bx, by, 1.9, 1.3, i % 2 ? '#c98a1e' : '#5a3c14', false); ell(c, bx - .5, by - 1.5, 1.5, v, 'rgba(255,255,255,.75)', false); }
    if (dessin === 'filet' && pret) for (let i = 0; i < 3; i++) { c.save(); c.translate(-20 + i * 20, -34 + i * 10 + Math.sin(t * 3 + i) * 1.2); c.scale(.32, .32); c.translate(-34, -34); poisson(c, '#ff7a6a', '#c8302a'); c.restore(); }
    c.restore(); return;
  }
  if (dessin === 'ruche') {
    ombre(c, 0, 4, 36, 8, 0.25);
    for (const dx of [-26, 26]) rr(c, dx - 3, -16, 6, 18, 2, '#8a5a30', true, 1.4);
    planches(c, 0, -14, 64, 20, '#f2d060', '#d0a830'); planches(c, 0, -34, 60, 20, '#f6dc78', '#d8b238'); planches(c, 0, -54, 56, 18, '#fae28a', '#dcb840');
    poly(c, [[-34, -54], [34, -54], [28, -68], [-28, -68]], lg(c, 0, -68, 0, -54, '#d8503a', '#a8301e'));
    rr(c, -8, -24, 16, 7, 3, '#4a2a10', true, 1.2);
    const n = pret ? 6 : 3; for (let i = 0; i < n; i++) { const a = t * 2.4 + i * 1.7, bx = Math.cos(a) * (26 + i * 3), by = -40 + Math.sin(a * 1.3) * 18; ell(c, bx, by, 3.6, 2.6, '#ffd83a', true, 1); ell(c, bx - 1, by - 3, 3, 1.8, 'rgba(255,255,255,.7)', false); }
  } else if (dessin === 'bassin') {
    ell(c, 0, -2, 112, 42, 'rgba(60,100,50,.35)', false);
    ell(c, 0, -6, 104, 36, lg(c, 0, -42, 0, 30, '#6ad0e0', '#2a8ab8'), true, 3);
    for (let i = 0; i < 3; i++) { const p = (t * 0.35 + i / 3) % 1; c.beginPath(); c.ellipse(-30 + i * 34, -8, 12 + p * 22, 4 + p * 7, 0, 0, TAU); c.strokeStyle = `rgba(255,255,255,${0.7 * (1 - p)})`; c.lineWidth = 2; c.stroke(); }
    for (const dx of [-70, 66]) for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(dx + k * 5 - 5, -30); c.quadraticCurveTo(dx + k * 5 - 8, -58, dx + k * 5 - 2, -72 + k * 6); c.lineWidth = 3; c.strokeStyle = '#4a8a3a'; c.stroke(); }
    for (const [dx, dy] of [[-40, 12], [30, 16]]) { rr(c, dx - 10, dy - 12, 20, 16, 5, '#c89a5a', true, 1.6); c.strokeStyle = 'rgba(90,52,24,.6)'; c.lineWidth = 1.2; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(dx - 10 + i * 5, dy - 12); c.lineTo(dx - 10 + i * 5, dy + 4); c.stroke(); } }
    if (pret) for (let i = 0; i < 3; i++) { const p = (t * 0.9 + i * 0.33) % 1; ell(c, -24 + i * 24, -10 - Math.sin(p * 3.14) * 12, 5, 3, '#ff8a4a', true, 1.2); }
  } else if (dessin === 'filet') {
    ell(c, 0, 4, 80, 18, 'rgba(255,255,255,.35)', false);
    for (const dx of [-52, 52]) { rr(c, dx - 4, -62, 8, 66, 2, '#8a5a30', true, 1.6); }
    c.beginPath(); c.moveTo(-52, -54); c.quadraticCurveTo(0, -30, 52, -54); c.lineTo(52, -4); c.quadraticCurveTo(0, 14, -52, -4); c.closePath(); c.fillStyle = 'rgba(240,240,220,.28)'; c.fill(); c.lineWidth = 2; c.strokeStyle = CONTOUR; c.stroke();
    c.strokeStyle = 'rgba(90,52,24,.55)'; c.lineWidth = 1.2; for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(-52 + i * 13, -52 + Math.sin(i / 8 * 3.14) * 14); c.lineTo(-52 + i * 13, -2 + Math.sin(i / 8 * 3.14) * 6); c.stroke(); }
    if (pret) for (let i = 0; i < 3; i++) { c.save(); c.translate(-26 + i * 26, -22 + Math.sin(t * 3 + i) * 3); c.scale(0.5, 0.5); c.translate(-34, -34); poisson(c, '#ff7a6a', '#c8302a'); c.restore(); }
  }
  c.restore();
}

export function dessinerBateau(c, x, y, t, echelle = 1) {
  c.save(); c.translate(x, y); c.scale(echelle, echelle); if (BAP.navire(c, 'bateau', t, { demi: 3.4, moteur: echelle < .99 })) { c.restore(); return; } c.restore();
  c.save(); c.translate(x, y + Math.sin(t * 1.4 + x) * 3); c.scale(echelle, echelle); c.rotate(Math.sin(t * 1.1 + x) * 0.03);
  ell(c, 0, 8, 70, 11, 'rgba(255,255,255,.35)', false);
  c.beginPath(); c.moveTo(-70, -16); c.lineTo(70, -16); c.quadraticCurveTo(54, 14, 20, 14); c.lineTo(-30, 14); c.quadraticCurveTo(-60, 12, -70, -16); c.closePath(); c.fillStyle = lg(c, 0, -16, 0, 14, '#3a8ad0', '#1f5a9a'); c.fill(); c.lineWidth = 2.6; c.strokeStyle = CONTOUR; c.stroke();
  rr(c, -70, -22, 140, 8, 3, '#fff8e8', true, 2); rr(c, -22, -48, 38, 28, 4, '#fff8e8', true, 2); rr(c, -14, -42, 12, 12, 2, '#bfe6f6', true, 1.4);
  rr(c, 40, -90, 4, 70, 1, '#8a5a30', true, 1.4); poly(c, [[44, -88], [44, -30], [74, -30]], '#fff', true, 1.8); poly(c, [[40, -88], [40, -40], [12, -40]], '#f2c230', true, 1.8);
  ell(c, 36, -6, 9, 6, '#e8402a', true, 1.4);
  c.restore();
}

export function dessinerCascade(c, x, y, t = 0) {
  c.save(); c.translate(x, y); if (BAP.cascade(c, t)) { c.restore(); return; }
  // bassin d'écume et brume au pied
  ell(c, -4, 6, 150, 26, lg(c, 0, -14, 0, 30, '#9fe0e8', '#4aa6c0'), false);
  ell(c, -4, 4, 118, 17, 'rgba(255,255,255,.28)', false);
  // falaise : trois strates de roche
  poly(c, [[-124, 2], [-106, -92], [-62, -124], [-14, -154], [42, -144], [92, -110], [124, -62], [136, 2]], lg(c, -90, -150, 90, 0, '#b3a592', '#6a5e52'));
  poly(c, [[-124, 2], [-112, -50], [-76, -70], [-40, -40], [-30, 2]], lg(c, -110, -70, -30, 0, 'rgba(255,240,215,.22)', 'rgba(60,48,40,.28)'), false);
  poly(c, [[136, 2], [124, -62], [96, -40], [60, -30], [52, 2]], 'rgba(40,34,48,.26)', false);
  c.strokeStyle = 'rgba(70,56,44,.45)'; c.lineWidth = 1.6; c.lineCap = 'round';
  for (const [a, b, e, f] of [[-96, -80, -60, -70], [-70, -46, -40, -38], [60, -90, 96, -78], [70, -52, 108, -44], [-90, -20, -62, -14], [74, -16, 110, -10]]) { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo((a + e) / 2, b - 6, e, f); c.stroke(); }
  // mousse sur les rochers
  for (const [mx, my, r] of [[-100, -60, 16], [-60, -112, 14], [88, -92, 14], [112, -40, 12], [-80, -10, 12]]) ell(c, mx, my, r, r * 0.45, 'rgba(78,142,58,.55)', false);
  // chute : trois filets d'eau avec reflets
  const fil = [[-28, 14, '#e8f9fd', '#6cc4e6'], [-6, 20, '#ffffff', '#8ad2ee'], [18, 16, '#e1f6fc', '#62bee2']];
  for (const [dx, w, a, b] of fil) { poly(c, [[dx - w * 0.38, -148], [dx + w * 0.38, -148], [dx + w * 0.55, 2], [dx - w * 0.55, 2]], lg(c, 0, -150, 0, 2, a, b), false); }
  c.lineCap = 'round';
  for (let i = 0; i < 9; i++) { const p = (t * 0.6 + i * 0.113) % 1, dx = -30 + i * 7; c.strokeStyle = i % 2 ? 'rgba(255,255,255,.85)' : 'rgba(190,232,250,.8)'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(dx, -146 + p * 96); c.lineTo(dx, -146 + p * 96 + 22); c.stroke(); }
  // éclaboussures, anneaux et brume
  for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(-6, 8, 18 + i * 20, 4 + i * 3.2, 0, 0, TAU); c.strokeStyle = `rgba(255,255,255,${0.55 - i * 0.09})`; c.lineWidth = 2.2 - i * 0.28; c.stroke(); }
  for (const [mx, my, r, a] of [[-30, -4, 34, 0.5], [18, -8, 38, 0.46], [-6, -22, 30, 0.34], [-52, 0, 24, 0.3], [40, 0, 26, 0.3]]) { const g = c.createRadialGradient(mx, my, 0, mx, my, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(mx, my, r, 0, TAU); c.fill(); }
  // rochers du bord éclairés en haut à gauche
  for (const [dx, dy, r] of [[-104, -4, 16], [-76, 4, 11], [70, -2, 18], [102, 2, 12], [-4, 14, 9]]) { ell(c, dx, dy, r, r * 0.68, lg(c, dx - r, dy - r, dx + r, dy + r, '#a8988a', '#5e5248'), true, 1.6); ell(c, dx - r * 0.3, dy - r * 0.3, r * 0.4, r * 0.22, 'rgba(255,248,230,.45)', false); }
  // fougères et feuillage
  for (let i = 0; i < 8; i++) feuille(c, -118 + i * 33, -18 - (i % 3) * 18, 24, -1.15 - (i % 2) * 0.55, 5.5, i % 2 ? '#3f9a46' : '#56b24c');
  for (let i = 0; i < 4; i++) feuille(c, -112 + i * 7, -8 - i * 5, 16, -0.4 - i * 0.2, 3.4, '#6cc05a');
  c.restore();
}

BATIMENTS.rhumerie = (c, t, e) => {
  ombre(c, 0, 6, 86, 13, 0.25);
  planches(c, 0, 0, 120, 74, '#cfc4b0', '#a89c86');
  c.save(); c.beginPath(); c.roundRect(-60, -74, 120, 74, 3); c.clip(); c.strokeStyle = 'rgba(90,70,50,.3)'; c.lineWidth = 1.4; for (let j = 1; j < 5; j++) { c.beginPath(); c.moveTo(-60, -j * 15); c.lineTo(60, -j * 15); c.stroke(); } c.restore();
  poly(c, [[-70, -70], [0, -112], [70, -70]], lg(c, 0, -112, 0, -70, '#7a3a2a', '#52241a'));
  porte(c, -22, 0, 28, 38, '#5a3418'); fenetre(c, 22, -42, 20, 20);
  // alambic en cuivre
  c.save(); c.translate(86, -4);
  ell(c, 0, -20, 24, 24, lg(c, -24, -40, 24, 0, '#f0a060', '#a85a2a'), true, 2.2); rr(c, -9, -64, 18, 22, 5, lg(c, -9, 0, 9, 0, '#e89050', '#a85a2a'), true, 2); c.beginPath(); c.moveTo(0, -60); c.quadraticCurveTo(28, -70, 26, -36); c.lineWidth = 7; c.strokeStyle = CONTOUR; c.stroke(); c.lineWidth = 4; c.strokeStyle = '#d88a50'; c.stroke(); brillance(c, -8, -28, 4, 9, 0.5);
  if (e.actif) for (let i = 0; i < 3; i++) { const p = (t * 0.5 + i / 3) % 1; ell(c, Math.sin(p * 5 + i) * 6, -70 - p * 38, 5 + p * 9, 4 + p * 7, `rgba(255,255,255,${0.5 * (1 - p)})`, false); }
  c.restore();
  for (let i = 0; i < 2; i++) { rr(c, -96 + i * 22, -26, 20, 28, 6, lg(c, 0, -26, 0, 2, '#b07a40', '#7a4a22'), true, 1.8); c.beginPath(); c.moveTo(-96 + i * 22, -16); c.lineTo(-76 + i * 22, -16); c.moveTo(-96 + i * 22, -6); c.lineTo(-76 + i * 22, -6); c.lineWidth = 1.8; c.strokeStyle = CONTOUR; c.stroke(); }
  rr(c, -46, -62, 36, 12, 3, '#fff4d8', true, 1.5); c.fillStyle = '#7a4a22'; c.font = '800 9px "Baloo 2", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('RHUM', -28, -56);
};
BATIMENTS.kazcari = (c, t, e) => {
  ombre(c, 0, 6, 92, 14, 0.25);
  planches(c, 0, 0, 120, 66, '#f6e6b8', '#dcc080');
  poly(c, [[-76, -62], [0, -112], [76, -62]], lg(c, 0, -112, 0, -62, '#d8503a', '#a8301e'));
  c.beginPath(); c.moveTo(-64, -68); c.lineTo(0, -104); c.lineTo(64, -68); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 3; c.stroke();
  porte(c, 0, 0, 28, 38, '#7a4a22'); fenetre(c, -40, -36, 22, 20); fenetre(c, 40, -36, 22, 20);
  // varangue
  for (const dx of [-84, 84]) rr(c, dx - 3, -44, 6, 46, 1, '#d8b878', true, 1.4);
  poly(c, [[-92, -44], [92, -44], [84, -56], [-84, -56]], lg(c, 0, -56, 0, -44, '#c8603a', '#9a3a22'));
  // marmite sur le feu
  c.save(); c.translate(-108, 2); ell(c, 0, -4, 20, 6, '#3a2a1a', true, 1.4); rr(c, -16, -30, 32, 26, 8, lg(c, 0, -30, 0, -4, '#6a6a72', '#3a3a42'), true, 2); rr(c, -18, -34, 36, 6, 3, '#8a8a92', true, 1.6);
  for (let i = 0; i < 3; i++) { const p = (t * 0.6 + i / 3) % 1; ell(c, Math.sin(p * 5 + i) * 5, -38 - p * 34, 5 + p * 8, 4 + p * 6, `rgba(255,255,255,${(e.actif ? 0.55 : 0.2) * (1 - p)})`, false); }
  if (e.actif) for (let i = 0; i < 3; i++) poly(c, [[-9 + i * 9, -2], [-4 + i * 9, -14 - 3 * Math.sin(t * 9 + i)], [1 + i * 9, -2]], '#ff8a2a', false);
  c.restore();
  rr(c, -24, -88, 48, 12, 3, '#fff4d8', true, 1.5); c.fillStyle = '#7a4a22'; c.font = '800 9px "Baloo 2", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('KAZ À CARI', 0, -82);
};

// paillote de plage, décor non cliquable
export function dessinerPaillote(c, x, y) {
  c.save(); c.translate(x, y); if (BAP.batiment(c, 'paillote', 0)) { c.restore(); return; } ombre(c, 0, 4, 50, 9, 0.25);
  for (const dx of [-34, 34]) rr(c, dx - 3, -44, 6, 46, 1, '#a8743a', true, 1.4);
  poly(c, [[-58, -40], [0, -84], [58, -40]], lg(c, 0, -84, 0, -40, '#d8b060', '#a8803a'));
  c.strokeStyle = 'rgba(90,52,24,.45)'; c.lineWidth = 1.6; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 4, -80 + Math.abs(i) * 2); c.lineTo(i * 15, -40); c.stroke(); }
  rr(c, -30, -20, 60, 8, 3, '#e8402a', true, 1.6); rr(c, -26, -12, 6, 14, 1, '#8a5a30', false); rr(c, 20, -12, 6, 14, 1, '#8a5a30', false);
  c.restore();
}


// =====================================================================
// LA GRANDE SAGA : dessins génériques et nouveaux motifs
// Tout est dessiné par le jeu, en attendant les visuels faits par Kwélafé Production.
// =====================================================================
const EMOJI = {
  foin: '🌾', fumier: '💩', bred: '🥬', manyok: '🥔', kristofin: '🥒', giraumon: '🎃', lentil: '🫘', kafecerize: '☕', kafeverd: '🫘', kafetorref: '☕',
  jirof: '🌸', mizkad: '🌰', pwav: '⚫', kanel: '🪵', geranium: '🌿', vetiver: '🌾', baierose: '🔴', ylang: '🌼', ilgeran: '🧴', ilvetiver: '🧴', ilylang: '🧴',
  vaniprep: '🌿', sikblon: '🍬', sikblan: '🧂', sirokann: '🍯', melas: '🍯', farinmayi: '🌽', farinmanyok: '🥔',
  boistamarin: '🪵', boiscoul: '🪵', boisfilao: '🪵', boiseuca: '🪵', planche: '🪚', bardeau: '🧱', chaise: '🪑', banc: '🛋️', table: '🍽️', armoire: '🚪',
  viandeporc: '🐖', viandezebu: '🐂', laine: '🐑', bagasse: '🔥',
};
const COUL_KIND = { culture: '#9ad06a', fabrique: '#e8b060', bois: '#c89a62', meuble: '#d8a870', animal: '#f0d8a8', peche: '#7ac8e8', sol: '#b8a070', verger: '#f0c060', bassin: '#7ac8e8' };
function iconeAuto(c, id) {
  const it = ITEMS[id] || {}, cu = CULTURES[id], base = cu ? cu.couleur : (COUL_KIND[it.kind] || '#d8c8a0');
  if (it.kind === 'peche') { poisson(c, base === '#7ac8e8' ? ['#6ab8d8', '#3a88b8', '#58a8c8', '#e89a4a', '#8a98d8', '#d8584a'][Math.abs([...id].reduce((a, ch) => a + ch.charCodeAt(0), 0)) % 6] : base, '#2a6a98'); return; }
  ell(c, 32, 34, 22, 22, lg(c, 0, 12, 0, 56, '#ffffff', base)); brillance(c, 24, 24, 4, 9, 0.5);
  c.font = '30px "Apple Color Emoji","Segoe UI Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.fillText(EMOJI[id] || '•', 32, 36);
}
function plantegen(c, s, g, mur, id) {
  const cu = CULTURES[id], col = cu ? cu.couleur : '#7ccc4a', mat = Math.min(1, g), h = s * (0.35 + 0.5 * mat);
  const arbuste = ['kafecerize', 'jirof', 'mizkad', 'kanel', 'ylang', 'pwav'].includes(id), touffe = ['geranium', 'vetiver', 'bred', 'lentil'].includes(id);
  c.lineCap = 'round';
  if (arbuste) { rr(c, -2.5, -h * 0.55, 5, h * 0.55, 2, '#7a5230', false); ell(c, 0, -h * 0.72, s * 0.24, h * 0.34, lg(c, 0, -h, 0, -h * 0.4, '#58aa42', '#2f7a30')); if (mur) for (const [dx, dy] of [[-8, -0.7], [6, -0.82], [10, -0.6], [-2, -0.95]]) ell(c, dx, -h * -dy * 1 - 0, 3.6, 3.6, col, true, 1); }
  else if (touffe) { for (let i = -3; i <= 3; i++) feuille(c, i * 3, 0, h * (0.7 + 0.1 * Math.abs(i)), -Math.PI / 2 + i * 0.28, 4, i % 2 ? '#6cb84a' : '#4a9a3a'); if (mur && id === 'geranium') for (const [dx, dy] of [[-6, -0.8], [8, -0.7]]) ell(c, dx, -h * -dy * 0.9, 3.5, 3.5, '#f080a8', true, 1); }
  else { c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -h); c.lineWidth = 3; c.strokeStyle = '#4a8a2a'; c.stroke(); for (let i = 0; i < 4; i++) feuille(c, 0, -h * (0.3 + i * 0.18), s * 0.3, i % 2 ? -0.3 : -2.8, 5, i % 2 ? '#7ccc4a' : '#58aa3e'); if (mur) ell(c, 0, -h - 2, 6, 6, col, true, 1.4); }
}
const GEN = {
  usine:        { mur: '#d8d0c0', mur2: '#a8a090', toit: '#6a7a8a', toit2: '#4a5a6a', w: 190, h: 90, txt: 'USINE', cheminee: true },
  moulinmayi:   { mur: '#f0e2b8', mur2: '#d0b878', toit: '#c8803a', toit2: '#985a22', w: 130, h: 70, txt: 'FARINE' },
  sechoir:      { mur: '#e8d8b0', mur2: '#c8b078', toit: '#8a9a4a', toit2: '#627030', w: 120, h: 62, txt: 'SÉCHOIR' },
  torrefaction: { mur: '#f0d8c0', mur2: '#c8a078', toit: '#8a4a2a', toit2: '#5a2a14', w: 130, h: 70, txt: 'CAFÉ', cheminee: true },
  distillerie:  { mur: '#e8e0c8', mur2: '#c0b490', toit: '#5a8a6a', toit2: '#3a6a4a', w: 140, h: 70, txt: 'DISTILLERIE', cheminee: true },
  scierie:      { mur: '#d8b078', mur2: '#b08848', toit: '#9a6a3a', toit2: '#6a4220', w: 150, h: 66, txt: 'SCIERIE' },
  ebenisterie:  { mur: '#e8c890', mur2: '#c09858', toit: '#a8502a', toit2: '#783418', w: 140, h: 70, txt: 'ÉBÉNISTE' },
  foyer:        { mur: '#f8e8c0', mur2: '#e0c080', toit: '#d85a3a', toit2: '#a8341e', w: 100, h: 56, txt: '' },
  puits:        null, citerne: null,
};
function batGen(c, t, e, d) {
  const hw = d.w / 2; ombre(c, 0, 6, hw * 0.9, 12, 0.25);
  planches(c, 0, 0, d.w, d.h, d.mur, d.mur2);
  poly(c, [[-hw - 8, -d.h + 4], [0, -d.h - 38], [hw + 8, -d.h + 4]], lg(c, 0, -d.h - 38, 0, -d.h, d.toit, d.toit2));
  porte(c, -hw * 0.3, 0, 26, 36, '#6a3a1a'); fenetre(c, hw * 0.4, -d.h * 0.55, 20, 20);
  if (d.cheminee) { rr(c, hw * 0.55, -d.h - 44, 16, 34, 2, '#8a7a6a', true, 1.8); if (e.actif) for (let i = 0; i < 3; i++) { const p = (t * 0.5 + i / 3) % 1; ell(c, hw * 0.55 + 8 + Math.sin(p * 5 + i) * 5, -d.h - 54 - p * 40, 6 + p * 9, 5 + p * 7, `rgba(255,255,255,${0.55 * (1 - p)})`, false); } }
  if (d.txt) { rr(c, -hw * 0.45, -d.h * 0.85, hw * 0.9, 13, 3, '#fff4d8', true, 1.4); c.fillStyle = '#7a4a22'; c.font = '800 9px "Baloo 2", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(d.txt, 0, -d.h * 0.85 + 7); }
}
// points d'eau, forêt, pêche
export function dessinerPoint(c, type, x, y, t = 0, plein = 1) {
  c.save(); c.translate(x, y);
  const photo = { ravine: 'berge', riviere: 'berge', pecheur: 'ponton', foretpanneau: 'panneaubois' }[type] || type;
  if (BAP.batiment(c, photo, t)) { if (type === 'foretpanneau') { c.save(); c.transform(.707, .354, 0, 1, 0, -36); c.fillStyle = '#4a2c14'; c.font = '800 11px "Baloo 2", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('FORÊT', 0, 0); c.restore(); } if (type === 'citerne') { rr(c, -20, 8, 40, 6, 3, 'rgba(40,60,70,.55)', false); rr(c, -19, 9, 38 * Math.max(.04, plein), 4, 2, '#6fc3e6', false); } }
  else if (type === 'puits') {
    ombre(c, 0, 5, 40, 9, 0.25); rr(c, -26, -26, 52, 28, 6, lg(c, 0, -26, 0, 2, '#b8b0a0', '#807868'), true, 2);
    ell(c, 0, -26, 26, 9, '#3a6a8a', true, 2); rr(c, -30, -64, 5, 40, 1, '#8a5a30'); rr(c, 25, -64, 5, 40, 1, '#8a5a30'); poly(c, [[-38, -60], [0, -84], [38, -60]], '#a8502a');
    c.beginPath(); c.moveTo(0, -60); c.lineTo(0, -34); c.lineWidth = 2; c.strokeStyle = '#5a3418'; c.stroke(); rr(c, -6, -36, 12, 10, 3, '#c89050', true, 1.4);
  } else if (type === 'citerne') {
    ombre(c, 0, 5, 40, 9, 0.25); rr(c, -30, -64, 60, 66, 12, lg(c, -30, 0, 30, 0, '#6a98c8', '#3a68a0'), true, 2.4); for (const dy of [-46, -26, -8]) { c.beginPath(); c.moveTo(-30, dy); c.lineTo(30, dy); c.strokeStyle = 'rgba(30,50,90,.5)'; c.lineWidth = 2; c.stroke(); }
    rr(c, -24, -30 + (1 - plein) * 0, 48, 4 + 24 * plein, 4, 'rgba(160,220,250,.45)', false); ell(c, 0, -64, 28, 7, '#8ab8e0', true, 2); rr(c, 24, -22, 12, 6, 2, '#5a6a7a');
  } else if (type === 'ravine') {
    poly(c, [[-80, -30], [-40, -60], [10, -50], [60, -64], [96, -30], [64, 0], [-10, 8], [-70, 0]], 'rgba(90,70,50,.35)', false);
    c.beginPath(); c.moveTo(-60, -50); c.bezierCurveTo(-20, -30, 20, -20, 70, -40); c.lineWidth = 22; c.strokeStyle = '#5ab8d8'; c.stroke(); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.7)'; c.setLineDash([10, 12]); c.lineDashOffset = -t * 20; c.stroke(); c.setLineDash([]);
    for (const [dx, dy, r] of [[-70, -10, 10], [-30, -2, 8], [70, -6, 11]]) ell(c, dx, dy, r, r * 0.7, '#8a7a68', true, 1.6);
  } else if (type === 'riviere') {
    c.beginPath(); c.moveTo(-90, -40); c.bezierCurveTo(-30, -10, 30, -50, 94, -10); c.lineWidth = 34; c.strokeStyle = '#4aa8d0'; c.stroke(); c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.65)'; c.setLineDash([12, 14]); c.lineDashOffset = -t * 24; c.stroke(); c.setLineDash([]);
    for (const [dx, dy, r] of [[-60, 6, 11], [10, 14, 9], [74, 8, 12]]) ell(c, dx, dy, r, r * 0.7, '#8a7a68', true, 1.6);
  } else if (type === 'pecheur') { // ponton de pêche
    ombre(c, 0, 5, 50, 9, 0.2); for (const dx of [-36, 36]) rr(c, dx - 4, -8, 8, 22, 2, '#6a4220'); rr(c, -52, -14, 104, 16, 3, '#a8743a', true, 1.8);
    c.beginPath(); c.moveTo(-12, -14); c.lineTo(34, -64); c.lineWidth = 3.4; c.strokeStyle = '#6a4220'; c.stroke(); c.beginPath(); c.moveTo(34, -64); c.quadraticCurveTo(54, -40, 52, -6); c.lineWidth = 1.4; c.strokeStyle = 'rgba(40,24,8,.7)'; c.stroke(); ell(c, 52, -2 + Math.sin(t * 3) * 2, 4, 3, '#e8402a', true, 1.2);
  } else if (type === 'foretpanneau') {
    rr(c, -3, -56, 6, 56, 1, '#8a5a30'); rr(c, -40, -78, 80, 28, 5, '#d8b078', true, 2); c.fillStyle = '#5a3418'; c.font = '800 11px "Baloo 2", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('FORÊT', 0, -64);
  }
  c.restore();
}
// herbe : g de 0 (coupée) à 1 (haute) ; zerbaz : mauvaises herbes touffues et sombres
export function dessinerHerbe(c, x, y, g, t = 0, s = 1) {
  if (BAP.actif && PH.actif) { c.save(); c.translate(x, y); let ok = true; for (const [dx, dy, k] of [[-13, -4, .8], [14, -1, .88], [0, 5, 1]]) { c.save(); c.translate(dx * s, dy * s); ok = PH.plante(c, 'fouraj', .12 + .88 * g, 46 * s * k) && ok; c.restore(); } c.restore(); if (ok) return; }
  if (VEG.size) { const sp = VEG.get('h:' + Math.max(0, Math.min(4, Math.round(g * 4)))); if (sp) { c.save(); c.translate(x, y); poser(c, sp, 100 * s); c.restore(); return; } }
  c.save(); c.translate(x, y); c.lineCap = 'round';
  const n = 7, h = (8 + 26 * g) * s;
  for (let i = -n; i <= n; i += 2) { const o = Math.sin(t * 1.8 + i + x * 0.05) * 3 * g; c.beginPath(); c.moveTo(i * 2.2 * s, 0); c.quadraticCurveTo(i * 2.6 * s + o, -h * 0.6, i * 3 * s + o * 1.8, -h * (0.7 + 0.3 * Math.abs(Math.sin(i * 7)))); c.lineWidth = 2.6; c.strokeStyle = i % 4 ? '#4f9a30' : '#7cc040'; c.stroke(); }
  c.restore();
}
export function dessinerZerbaz(c, x, y, w, h, t = 0) {
  c.save(); c.translate(x, y);
  c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h - 4, h * 0.28); c.fillStyle = 'rgba(60,110,40,.55)'; c.fill();
  { const sp = VEG.get('z'); if (sp) { c.save(); c.translate(0, h * 0.14); poser(c, sp, w); c.restore(); c.restore(); return; } }
  c.lineCap = 'round';
  for (let i = 0; i < 26; i++) { const bx = (bruit(i * 3.1) - 0.5) * (w - 16), by = (bruit(i * 5.7 + 2) - 0.5) * (h - 20) + 10, hh = 18 + bruit(i * 1.7) * 20, o = Math.sin(t * 1.6 + i) * 2.6; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx + o, by - hh * 0.5, bx + o * 2 + (i % 2 ? 6 : -6), by - hh); c.lineWidth = 3; c.strokeStyle = i % 3 ? '#3f8a28' : '#6aa83a'; c.stroke(); }
  c.restore();
}
export function dessinerFane(c, x, y, w, h) { c.save(); c.translate(x, y); c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h - 4, h * 0.28); c.fillStyle = 'rgba(150,120,60,.38)'; c.fill(); c.restore(); }
// arbres de la forêt et pousse
const ARBRES_PLUS = {
  tamarin(c, t, x) { rr(c, -7, -70, 14, 72, 4, '#8a6a48'); for (let i = 0; i < 4; i++) ell(c, (i % 2 ? 14 : -14), -90 - i * 14, 34 - i * 4, 14, i % 2 ? '#3f8a4a' : '#2f7a3e'); ell(c, 0, -142, 22, 12, '#58aa5a'); },
  couleur(c, t, x) { rr(c, -6, -56, 12, 58, 3, '#7a5a38'); ell(c, 0, -84, 40, 34, lg(c, 0, -118, 0, -50, '#58a84a', '#2f7a34')); for (const [dx, dy] of [[-16, -80], [12, -96], [20, -70]]) ell(c, dx, dy, 4, 4, '#f0a0c0', true, 1); },
  eucalyptus(c, t, x) { rr(c, -5, -100, 10, 102, 3, '#d8d0c0'); for (let i = 0; i < 5; i++) feuille(c, 0, -100 - i * 4, 54, -Math.PI / 2 + (i - 2) * 0.55, 8, i % 2 ? '#7a9a70' : '#5a8a5a'); },
  pousse(c, t, x) { c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -26); c.lineWidth = 3; c.strokeStyle = '#4a8a2a'; c.stroke(); feuille(c, 0, -26, 20, -2.6, 5, '#7ccc4a'); feuille(c, 0, -26, 20, -0.55, 5, '#8ede58'); },
  souche(c, t, x) { ell(c, 0, -6, 18, 8, '#9a7248'); ell(c, 0, -12, 15, 6, '#d8b078'); c.beginPath(); c.ellipse(0, -12, 8, 3, 0, 0, TAU); c.strokeStyle = '#8a6030'; c.lineWidth = 1.2; c.stroke(); },
};
// nouvelles bêtes : porc, zébu, brebis
const BETES_PLUS = {
  cochon(c, s, marche, mange) {
    for (const dx of [-0.2, -0.08, 0.1, 0.2]) rr(c, dx * s - 3, -s * 0.16, 6, s * 0.16, 2, '#f0a8a0', true, 1.4);
    ell(c, 0, -s * 0.3, s * 0.34, s * 0.2, lg(c, 0, -s * 0.5, 0, -s * 0.1, '#ffc8c0', '#f0a098')); const th = mange ? s * 0.12 : 0;
    ell(c, s * 0.32, -s * 0.34 + th, s * 0.14, s * 0.12, '#ffc8c0'); ell(c, s * 0.43, -s * 0.31 + th, s * 0.07, s * 0.06, '#f0908a'); poly(c, [[s * 0.28, -s * 0.46 + th], [s * 0.34, -s * 0.54 + th], [s * 0.38, -s * 0.44 + th]], '#f0a098', true, 1.2);
    c.beginPath(); c.arc(-s * 0.34, -s * 0.34, s * 0.04, 0, TAU); c.strokeStyle = '#f0908a'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#222'; c.beginPath(); c.arc(s * 0.35, -s * 0.38 + th, 1.6, 0, TAU); c.fill();
  },
  zebu(c, s, marche, mange) {
    for (const dx of [-0.26, -0.12, 0.14, 0.28]) { rr(c, dx * s - 3, -s * 0.24, 7, s * 0.24, 2, '#c8a478', true, 1.5); }
    ell(c, 0, -s * 0.38, s * 0.42, s * 0.25, lg(c, 0, -s * 0.64, 0, -s * 0.12, '#e8d8b8', '#bca078')); ell(c, s * 0.18, -s * 0.62, s * 0.12, s * 0.12, '#c8a478'); // bosse
    const th = mange ? s * 0.2 : 0; ell(c, s * 0.44, -s * 0.5 + th, s * 0.16, s * 0.13, '#e8d8b8'); ell(c, s * 0.54, -s * 0.45 + th, s * 0.09, s * 0.07, '#d8a898');
    poly(c, [[s * 0.38, -s * 0.62 + th], [s * 0.36, -s * 0.74 + th], [s * 0.45, -s * 0.64 + th]], '#f4ecd8', true, 1.3); ell(c, s * 0.3, -s * 0.52 + th, s * 0.08, s * 0.04, '#a88858', true, 1.2);
    c.fillStyle = '#222'; c.beginPath(); c.arc(s * 0.46, -s * 0.54 + th, 1.7, 0, TAU); c.fill();
  },
  brebis(c, s, marche, mange) {
    for (const dx of [-0.16, -0.06, 0.1, 0.18]) rr(c, dx * s - 2.5, -s * 0.2, 5, s * 0.2, 2, '#4a3a2a', true, 1.3);
    for (const [dx, dy, r] of [[-0.14, -0.38, 0.17], [0.02, -0.42, 0.19], [0.16, -0.36, 0.16], [-0.04, -0.3, 0.17]]) ell(c, dx * s, dy * s, r * s, r * s, '#fffdf4', true, 1.6);
    const th = mange ? s * 0.14 : 0; ell(c, s * 0.3, -s * 0.44 + th, s * 0.11, s * 0.1, '#4a3a2a'); poly(c, [[s * 0.27, -s * 0.52 + th], [s * 0.22, -s * 0.46 + th], [s * 0.3, -s * 0.46 + th]], '#3a2a1c', true, 1.1); c.fillStyle = '#fff'; c.beginPath(); c.arc(s * 0.33, -s * 0.46 + th, 1.5, 0, TAU); c.fill();
  },
};

// ------------------------------------------------------------- toutes les maisonnettes : style kaz créole de La Réunion
// murs en bardeaux de bois peints, toit de tôle à nervures, lambrequins sculptés, fenêtres à persiennes, varangue et marches.
function kazCreole(c, t, e, o) {
  const hw = o.w / 2, h = o.h, ombreT = 'rgba(60,30,10,.32)';
  ombre(c, 0, 6, hw * 0.98, 12, 0.28);
  rr(c, -hw - 2, -7, o.w + 4, 9, 2, '#a89c8c', true, 1.4);                                     // soubassement en pierre
  rr(c, -hw, -h, o.w, h - 4, 2, lg(c, 0, -h, 0, 0, o.mur, o.clin), true, 2);                    // murs
  for (let y = -h + 7; y < -8; y += 7) { c.beginPath(); c.moveTo(-hw + 1, y); c.lineTo(hw - 1, y); c.strokeStyle = 'rgba(90,60,30,.30)'; c.lineWidth = 1; c.stroke(); }   // bardeaux
  poly(c, [[-hw - 12, -h + 4], [-hw + 8, -h - 34], [hw - 8, -h - 34], [hw + 12, -h + 4]], lg(c, 0, -h - 34, 0, -h + 4, o.toit, 'rgba(60,20,10,.9)'), true, 2);   // toit de tôle
  for (let x = -hw + 2; x < hw - 2; x += 9) { c.beginPath(); c.moveTo(x, -h - 32); c.lineTo(x - 2.5, -h + 2); c.strokeStyle = 'rgba(255,255,255,.24)'; c.lineWidth = 2; c.stroke(); }
  rr(c, -hw + 4, -h - 36, o.w - 8, 4, 2, 'rgba(255,255,255,.35)', false);                      // faîtage luisant
  lambrequin(c, -hw - 8, hw + 8, -h + 4, o.lamb || 0, o.bois || '#fff6e2', 10);                 // dentelle de bois sous le toit
  const fen = (x) => { rr(c, x - 17, -h * 0.74, 7, 22, 2, o.volet, true, 1.4); rr(c, x + 10, -h * 0.74, 7, 22, 2, o.volet, true, 1.4); for (const dx of [-17, 10]) for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(x + dx + 1, -h * 0.74 + 4 + k * 5); c.lineTo(x + dx + 6, -h * 0.74 + 4 + k * 5); c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 1; c.stroke(); } fenetre(c, x, -h * 0.74 + 11, 16, 20); };
  const pos = hw > 70 ? [-hw * 0.62, hw * 0.62] : [hw * 0.55];
  pos.forEach(fen);
  porte(c, hw > 70 ? 0 : -hw * 0.3, -4, 24, Math.min(40, h * 0.72), o.volet);
  for (const sx of [-1, 1]) { rr(c, sx * (hw * 0.28) - 2, -h * 0.5, 4, h * 0.5 - 4, 1, o.bois || '#fff6e2', true, 1.2); }   // poteaux de varangue
  rr(c, -hw * 0.3, -2, hw * 0.6, 4, 1, '#d8c8a8', true, 1.2);                                    // marche
  if (o.cheminee) { rr(c, hw * 0.55, -h - 44, 15, 32, 2, '#9a8a7a', true, 1.8); if (e.actif) for (let i = 0; i < 3; i++) { const p = (t * 0.5 + i / 3) % 1; ell(c, hw * 0.55 + 8 + Math.sin(p * 5 + i) * 5, -h - 54 - p * 40, 6 + p * 9, 5 + p * 7, `rgba(230,230,230,${0.5 - p * 0.45})`, false); } }
  if (o.txt) { rr(c, -hw * 0.42, -h - 24, hw * 0.84, 13, 3, '#fff4d8', true, 1.4); c.fillStyle = '#7a4a22'; c.font = '800 9px "Baloo 2", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.txt, 0, -h - 17); }
  if (e.actif && !o.cheminee) { ell(c, hw * 0.7, -h - 40, 5, 5, '#ffd84a', false); }
  // jardin fleuri devant chaque kaz : massifs d'hibiscus, bougainvilliers et roses de Chine, petite barrière blanche, allée vers la porte
  const gx0 = -hw - 6, gx1 = hw + 6, gy = 6;
  c.fillStyle = '#86c85a'; c.beginPath(); c.roundRect(gx0, gy, gx1 - gx0, 16, 6); c.fill();
  c.fillStyle = '#e8d4a8'; c.fillRect(-hw * 0.3 - 2, gy - 4, 24, 20);
  const FL = ['#ff3a5a', '#ff8ab0', '#ffd02a', '#ffffff', '#c05ad8', '#ff7a2a'];
  const n = Math.round((gx1 - gx0) / 7);
  for (let i = 0; i < n; i++) { const x = gx0 + 5 + i * ((gx1 - gx0 - 10) / (n - 1)); if (x > -hw * 0.3 - 6 && x < -hw * 0.3 + 28) continue; const k = bruit(i * 3.7 + o.w), y = gy + 5 + (i % 2) * 6 + k * 3, col = FL[Math.floor(bruit(i * 1.9 + o.h) * FL.length)];
    c.strokeStyle = '#3f8a3c'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, y + 3); c.lineTo(x, y - 3); c.stroke();
    c.fillStyle = col; for (let q = 0; q < 5; q++) { const a2 = q * 1.256; c.beginPath(); c.arc(x + Math.cos(a2) * 2.4, y - 4 + Math.sin(a2) * 2, 1.8, 0, 7); c.fill(); } c.fillStyle = '#ffe070'; c.beginPath(); c.arc(x, y - 4, 1.2, 0, 7); c.fill(); }
  c.fillStyle = '#ffffff'; c.strokeStyle = 'rgba(90,60,30,.5)'; c.lineWidth = 0.8;
  for (let x = gx0; x <= gx1; x += 8) { if (x > -hw * 0.3 - 6 && x < -hw * 0.3 + 28) continue; c.fillRect(x, gy + 11, 3, 9); c.strokeRect(x, gy + 11, 3, 9); }
  c.fillRect(gx0, gy + 13, gx1 - gx0, 2);
}
{
  const K = (i, o) => (c, t, e) => kazCreole(c, t, e || {}, { ...KAZ_STYLES[i % KAZ_STYLES.length], ...o });
  BATIMENTS.moulin = K(0, { w: 170, h: 78, txt: 'MOULIN' });
  BATIMENTS.fournil = K(1, { w: 120, h: 70, txt: 'FOURNIL', cheminee: true });
  BATIMENTS.fromagerie = K(2, { w: 120, h: 66, txt: 'FROMAGE' });
  BATIMENTS.pressoir = K(3, { w: 140, h: 66, txt: 'PRESSOIR' });
  BATIMENTS.rhumerie = K(4, { w: 190, h: 84, txt: 'RHUMERIE', cheminee: true });
  BATIMENTS.kazcari = K(5, { w: 176, h: 72, txt: 'KAZ CARI', cheminee: true });
  BATIMENTS.foyer = K(2, { w: 112, h: 72 });
  let n = 0; for (const k in GEN) { const d = GEN[k]; if (!d) continue; BATIMENTS[k] = K(n++ + 1, { w: d.w, h: d.h, txt: d.txt, cheminee: d.cheminee }); }
}
