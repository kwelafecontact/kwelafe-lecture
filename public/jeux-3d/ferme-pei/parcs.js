// Fèrm Péi : routes sinueuses, lampadaires (allumés à la tombée de la nuit), parcs fleuris avec fontaine et points d'eau, collines et montées.
import * as BAP from './batiments-photo.js';
const bruit = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
// lisse une ligne brisée en courbe (Catmull-Rom) : virages naturels
export function lisse(pts, n = 12) {
  const o = [], P = [pts[0], ...pts, pts[pts.length - 1]];
  for (let i = 1; i < P.length - 2; i++) for (let k = 0; k < n; k++) {
    const t = k / n, t2 = t * t, t3 = t2 * t, a = P[i - 1], b = P[i], c = P[i + 1], d = P[i + 2];
    o.push([0, 1].map(j => 0.5 * ((2 * b[j]) + (-a[j] + c[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t3)));
  }
  o.push(pts[pts.length - 1]); return o;
}
// nouvelles routes et sentiers : [points, largeur, groupe]
export const ROUTES_NEUVES = [
  { pts: lisse([[1800, 930], [1960, 948], [2200, 962], [2480, 958], [2760, 962]]), l: 30, gr: 7 },                       // centre-bourg
  { pts: lisse([[1240, 2190], [1480, 2150], [1700, 2112], [1880, 2146], [1990, 2236], [2080, 2336]]), l: 30, gr: 8 },     // route sinueuse du sud-est
  { pts: lisse([[700, 930], [668, 985], [640, 1060], [600, 1120]]), l: 18, gr: 9 },                            // sentier vers le parc de l'ouest
  { pts: lisse([[1010, 1250], [1120, 1330], [1070, 1420], [1160, 1500], [1240, 1560]]), l: 18, gr: 10 },                 // sentier en lacets
  { pts: lisse([[2080, 2336], [2300, 2372], [2520, 2336], [2740, 2300], [2900, 2290]]), l: 30, gr: 12 },                 // jusqu'aux grands champs de canne
  { pts: lisse([[1600, 2126], [1640, 2078], [1700, 2050], [1770, 2044]]), l: 16, gr: 11, montee: true },                 // montée de la colline
];
// routes principales (pour poser les lampadaires) : [points, côté]
const MAIN = [[[[0, 417], [700, 408], [1400, 418], [2100, 430], [3600, 419]], -1], [[[1240, 440], [1240, 930], [1240, 2200]], 1], [[[1240, 930], [700, 930], [575, 972]], 1], [[[700, 440], [700, 930]], 1], [[[1240, 930], [1800, 930], [2000, 1200], [2100, 1330]], -1], [[[1010, 930], [1010, 1250]], 1]];
export function lampadaires(valide) {      // un lampadaire tous les ~230 px, de part et d'autre, hors mer et hors champs
  const L = [];
  const poser = (pts, cote, pas, dec) => { let reste = pas / 2; for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], d = Math.hypot(x1 - x0, y1 - y0); if (!d) continue; const nx = -(y1 - y0) / d, ny = (x1 - x0) / d; for (let p = reste; p < d; p += pas) { const x = x0 + (x1 - x0) * p / d + nx * cote * dec, y = y0 + (y1 - y0) * p / d + ny * cote * dec; if (valide(x, y)) L.push({ x, y }); } reste = (reste + Math.ceil((d - reste) / pas) * pas) - d; } };
  for (const [pts, cote] of MAIN) poser(pts, cote, 230, 38);
  for (const r of ROUTES_NEUVES) if (!r.montee) poser(r.pts, 1, 230, 30);
  return L;
}
export function dessinerLampadaire(c, x, y, on) {
  c.save(); c.translate(x, y); { const l = BAP.lampe(); if (l && BAP.batiment(c, 'lampadaire', 0)) { if (on) { c.fillStyle = '#fff3b8'; c.beginPath(); c.ellipse(l[0], l[1], 2.6, 3.6, 0, 0, 7); c.fill(); } c.restore(); return; } }
  c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(0, 3, 9, 4, 0, 0, 7); c.fill();
  c.fillStyle = '#34404a'; c.fillRect(-4, -8, 8, 8); c.fillRect(-2, -62, 4, 56);
  c.strokeStyle = '#34404a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -58); c.quadraticCurveTo(0, -68, 9, -68); c.stroke();
  c.fillStyle = on ? '#fff2b0' : '#cfd8dc'; c.strokeStyle = '#34404a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(3, -67); c.lineTo(15, -67); c.lineTo(13, -57); c.lineTo(5, -57); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#34404a'; c.beginPath(); c.moveTo(2, -67); c.lineTo(9, -73); c.lineTo(16, -67); c.closePath(); c.fill();
  c.restore();
}
export function lueur(c, x, y, r, a) {      // halo de lumière, posé après la teinte de nuit
  const g = c.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, `rgba(255,236,150,${0.42 * a})`); g.addColorStop(0.4, `rgba(255,210,110,${0.15 * a})`); g.addColorStop(1, 'rgba(255,200,100,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
}

// ------------------------------------------------------------------ les parcs fleuris : pelouse, massifs, allées, fontaine ou bassin, bancs
export const PARCS = [
  { id: 'ouest',   nom: 'Parc fleuri de la fontaine', x: 470,  y: 1142,  rx: 175, ry: 48, type: 'fontaine' },
  { id: 'bourg',   nom: 'Square fleuri',              x: 1560, y: 875,  rx: 80,  ry: 44, type: 'fontaine' },
  { id: 'sudest',  nom: 'Grand jardin du bassin',     x: 2010, y: 2450, rx: 180, ry: 80, type: 'bassin' },
];
export const EMPRISES_PARCS = PARCS.map(p => [p.x - p.rx - 30, p.y - p.ry - 60, p.x + p.rx + 30, p.y + p.ry + 30]);
const COUL = ['#ff5a8a', '#ffd02a', '#ffffff', '#ff8a2a', '#c05ad8', '#ff3a3a', '#5ab8ff'];
const fond = new Map();
function couche(p) {      // pelouse, haie, massifs et allées : dessinés une fois
  const W = Math.ceil(p.rx * 2 + 60), H = Math.ceil(p.ry * 2 + 80), k = document.createElement('canvas'); k.width = W; k.height = H; const c = k.getContext('2d'), cx = W / 2, cy = H / 2 + 8;
  c.fillStyle = 'rgba(0,0,0,.14)'; c.beginPath(); c.ellipse(cx, cy + 6, p.rx + 8, p.ry + 6, 0, 0, 7); c.fill();
  c.fillStyle = '#3f8a3c'; c.beginPath(); c.ellipse(cx, cy, p.rx + 6, p.ry + 4, 0, 0, 7); c.fill();                     // haie
  const g = c.createRadialGradient(cx - p.rx * 0.3, cy - p.ry * 0.4, 8, cx, cy, p.rx); g.addColorStop(0, '#a8e070'); g.addColorStop(1, '#6fbc4e');
  c.fillStyle = g; c.beginPath(); c.ellipse(cx, cy, p.rx - 4, p.ry - 3, 0, 0, 7); c.fill();
  c.strokeStyle = '#e8d4a8'; c.lineWidth = 10; c.beginPath(); c.ellipse(cx, cy, p.rx * 0.62, p.ry * 0.62, 0, 0, 7); c.stroke();      // allée ronde
  c.beginPath(); c.moveTo(cx - p.rx + 6, cy); c.lineTo(cx + p.rx - 6, cy); c.moveTo(cx, cy - p.ry + 4); c.lineTo(cx, cy + p.ry - 4); c.lineWidth = 9; c.stroke();
  const n = Math.round(p.rx * 1.1);                                                                                       // massifs de fleurs
  for (let i = 0; i < n; i++) { const a = bruit(i * 3.1 + p.x) * 6.283, d = Math.sqrt(bruit(i * 1.7 + p.y)) * 0.92, x = cx + Math.cos(a) * (p.rx - 12) * d, y = cy + Math.sin(a) * (p.ry - 9) * d; const e = Math.hypot((x - cx) / (p.rx * 0.62), (y - cy) / (p.ry * 0.62)); if (Math.abs(e - 1) < 0.18 || Math.abs(y - cy) < 7 || Math.abs(x - cx) < 7 || e < 0.28) continue;
    c.strokeStyle = '#3f8a3c'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 5); c.stroke();
    const col = COUL[Math.floor(bruit(i * 5.3 + p.x) * COUL.length)]; c.fillStyle = col; for (let q = 0; q < 5; q++) { const b = q * 1.256; c.beginPath(); c.arc(x + Math.cos(b) * 2.6, y + Math.sin(b) * 2.1, 1.9, 0, 7); c.fill(); } c.fillStyle = '#ffe070'; c.beginPath(); c.arc(x, y, 1.4, 0, 7); c.fill(); }
  fond.set(p.id, { k, W, H, cx, cy }); return fond.get(p.id);
}
// quoi : 'sol' (la pelouse, à plat), 'debout' (fontaine, jets, bancs) ; poser(x, y) replace le dessin sur un autre point du sol
export function dessinerParc(c, p, t, quoi = 'tout', poser = null) {
  if (quoi !== 'debout') { const F = fond.get(p.id) || couche(p); c.drawImage(F.k, p.x - F.cx, p.y - F.cy); if (quoi === 'sol') return; }
  const x = p.x, y = p.y; c.save(); c.translate(x, y); const photo = BAP.jet(c, p.type === 'fontaine' ? 'fontaine' : 'bassinrond', t, p.type === 'fontaine' ? .8 : 1); c.restore();
  if (photo) { /* la photo suffit */ } else if (p.type === 'fontaine') {                                  // fontaine à vasque et jets
    c.fillStyle = '#c8c0b0'; c.strokeStyle = '#6a6458'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y + 4, 34, 15, 0, 0, 7); c.fill(); c.stroke();
    c.fillStyle = '#5ab8e8'; c.beginPath(); c.ellipse(x, y + 2, 29, 11, 0, 0, 7); c.fill();
    c.fillStyle = '#c8c0b0'; c.fillRect(x - 4, y - 22, 8, 24); c.beginPath(); c.ellipse(x, y - 22, 14, 5, 0, 0, 7); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(210,240,255,.9)'; c.lineWidth = 2.2; c.lineCap = 'round';
    for (let j = -2; j <= 2; j++) { const ph = (t * 1.4 + j * 0.23) % 1; c.beginPath(); c.moveTo(x, y - 24); c.quadraticCurveTo(x + j * 11, y - 50 + ph * 6, x + j * 18, y - 14 + Math.sin(t * 6 + j) * 1.5); c.stroke(); }
    for (let j = 0; j < 6; j++) { const a = t * 3 + j; c.fillStyle = 'rgba(220,245,255,.7)'; c.beginPath(); c.arc(x + Math.sin(a) * 22, y + 3 + Math.cos(a) * 7, 1.6, 0, 7); c.fill(); }
  } else {                                                     // bassin avec nénuphars, jet central
    c.fillStyle = '#8a8070'; c.beginPath(); c.ellipse(x, y + 6, 92, 38, 0, 0, 7); c.fill();
    const g = c.createRadialGradient(x - 20, y - 6, 6, x, y, 90); g.addColorStop(0, '#9ae0f0'); g.addColorStop(1, '#3a9ac8'); c.fillStyle = g; c.beginPath(); c.ellipse(x, y + 4, 84, 32, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.4; for (let j = 0; j < 3; j++) { const r = ((t * 0.4 + j / 3) % 1); c.globalAlpha = 1 - r; c.beginPath(); c.ellipse(x, y + 4, 12 + r * 60, 5 + r * 24, 0, 0, 7); c.stroke(); } c.globalAlpha = 1;
    for (const [dx, dy] of [[-48, 8], [40, 14], [-20, 22], [58, -2]]) { c.fillStyle = '#4aa84a'; c.beginPath(); c.ellipse(x + dx, y + dy, 11, 4.5, 0, 0, 7); c.fill(); c.fillStyle = '#ff9ac8'; c.beginPath(); c.arc(x + dx + 2, y + dy - 2, 3, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(210,240,255,.9)'; c.lineWidth = 2.4; c.lineCap = 'round'; for (let j = -1; j <= 1; j++) { c.beginPath(); c.moveTo(x, y + 2); c.quadraticCurveTo(x + j * 9, y - 40, x + j * 22, y + 4); c.stroke(); }
  }
  // bancs et pot de fleurs
  for (const s of [-1, 1]) { const bx = x + s * p.rx * 0.78, by = y + p.ry * 0.3; if (poser) poser(bx, by); c.save(); c.translate(bx, by); const banc = BAP.batiment(c, 'bancpublic', t); c.restore(); if (banc) continue; c.fillStyle = '#8a5a2a'; c.fillRect(bx - 11, by - 6, 22, 4); c.fillRect(bx - 11, by - 12, 22, 3); c.fillStyle = '#4a3a2a'; c.fillRect(bx - 10, by - 2, 3, 6); c.fillRect(bx + 7, by - 2, 3, 6); }
}
// colline et escalier (relief de la carte)
export function colline(c, x, y, rx, ry) {
  const g = c.createRadialGradient(x - rx * 0.3, y - ry * 0.7, 6, x, y, rx); g.addColorStop(0, '#b4e47a'); g.addColorStop(0.6, '#78c254'); g.addColorStop(1, '#4e9a40');
  c.fillStyle = 'rgba(0,0,0,.16)'; c.beginPath(); c.ellipse(x + 8, y + ry * 0.55, rx, ry * 0.45, 0, 0, 7); c.fill();
  c.fillStyle = g; c.beginPath(); c.moveTo(x - rx, y + ry * 0.4); c.bezierCurveTo(x - rx * 0.7, y - ry * 1.5, x + rx * 0.7, y - ry * 1.5, x + rx, y + ry * 0.4); c.quadraticCurveTo(x, y + ry * 0.8, x - rx, y + ry * 0.4); c.fill();
  c.strokeStyle = 'rgba(40,90,40,.35)'; c.lineWidth = 1.5; for (let k = 1; k <= 3; k++) { c.beginPath(); c.ellipse(x, y + ry * 0.1, rx * (1 - k * 0.22), ry * (0.5 - k * 0.1), 0, Math.PI, 0); c.stroke(); }
}
export function escalier(c, pts) {
  const [a, b] = [pts[0], pts[pts.length - 1]], n = 9;
  for (let i = 0; i < n; i++) { const t = i / (n - 1), x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; c.fillStyle = '#d8c09a'; c.fillRect(x - 11, y - 4, 22, 5); c.fillStyle = 'rgba(80,50,20,.4)'; c.fillRect(x - 11, y + 1, 22, 2); }
}
