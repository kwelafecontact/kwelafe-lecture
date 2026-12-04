// Illustrations des fiches de la bibliothèque péi, dessinées en code (aucune image à charger).
// Chaque fiche sans illustration du site reçoit un dessin à sa famille (fleur, arbre, plante, oiseau, animal, insecte, mer, objet, lieu).
import { batimentSprite, type GenreBat } from "./batiments-pei";

type C = CanvasRenderingContext2D;
const S = 160;
const ov = (c: C, x: number, y: number, rx: number, ry: number, f: string, rot = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, 7); c.fill(); };
const pl = (c: C, pts: [number, number][], f: string) => { c.fillStyle = f; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
const ln = (c: C, x1: number, y1: number, x2: number, y2: number, col: string, w = 2) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
const cv = (c: C, x1: number, y1: number, cx: number, cy: number, x2: number, y2: number, col: string, w = 2) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(cx, cy, x2, y2); c.stroke(); };
const rc = (c: C, x: number, y: number, w: number, h: number, f: string) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
const rr = (c: C, x: number, y: number, w: number, h: number, r: number, f: string) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const bruit = (i: number, s = 1) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const VERT = "#3f9a48", VERT2 = "#2f7a3a";

// ------------------------------------------------------------------ fleurs
const tige = (c: C, x = 80, y0 = 156, y1 = 100) => { cv(c, x, y0, x - 4, (y0 + y1) / 2, x, y1, VERT2, 4); ov(c, x - 18, y0 - 22, 18, 8, VERT, -0.5); ov(c, x + 18, y0 - 34, 18, 8, "#4aa850", 0.5); };
function rond(c: C, n: number, L: number, W: number, col: string, col2: string, cen: string, et = false, cr = 8, y = 70) {
  tige(c, 80, 156, y + 20);
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 - Math.PI / 2; c.save(); c.translate(80, y); c.rotate(a); ov(c, L / 2, 0, L / 2, W / 2, col); ov(c, L / 2.4, 0, L / 3, W / 3.4, col2); c.restore(); }
  ov(c, 80, y, cr, cr, cen);
  if (et) { ln(c, 80, y, 100, y - 22, "#7a4a1a", 2.5); for (let k = 0; k < 4; k++) ov(c, 100 + k * 2 - 3, y - 22 - k * 1.5 + 3, 2.6, 2.6, "#ffd21f"); }
}
function pompon(c: C, col: string, col2: string) {
  tige(c, 80, 156, 100);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 9 - r; i++) { const a = (i / (9 - r)) * Math.PI * 2 + r * 0.4, d = 30 - r * 7; ov(c, 80 + Math.cos(a) * d * 0.7, 66 + Math.sin(a) * d * 0.7, 17 - r * 2.4, 12 - r * 1.6, r % 2 ? col2 : col, a); }
  ov(c, 80, 66, 5, 5, "#ffd96a");
}
function grappe(c: C, col: string, col2: string, rad = 36, n = 46) {
  tige(c, 80, 156, 108);
  for (let i = 0; i < n; i++) { const a = bruit(i, 1) * 6.28, d = Math.sqrt(bruit(i, 2)) * rad; ov(c, 80 + Math.cos(a) * d * 1.1, 66 + Math.sin(a) * d * 0.8, 8, 6.4, i % 3 ? col : col2, a); ov(c, 80 + Math.cos(a) * d * 1.1, 66 + Math.sin(a) * d * 0.8, 1.6, 1.6, "#ffe9a0"); }
}
function epi(c: C, col: string, col2: string, penche = true) {
  cv(c, 80, 156, 70, 100, penche ? 96 : 80, 28, "#4a8a3a", 4); ov(c, 56, 128, 18, 7, VERT, -0.6); ov(c, 108, 110, 16, 7, VERT, 0.5);
  for (let i = 0; i < 42; i++) { const t = i / 41, x = 80 + (penche ? 16 : 0) * t - 8 + bruit(i, 3) * 16 - Math.sin(t * 3) * 6, y = 128 - t * 100 + bruit(i, 4) * 6; ov(c, x, y, 7 - t * 2, 4.4 - t, i % 2 ? col : col2, bruit(i, 5) * 3); }
}
function spathe(c: C) { tige(c, 80, 156, 108); const p: [number, number][] = [[80, 120], [38, 88], [44, 44], [80, 34], [116, 44], [122, 88]]; c.fillStyle = "#e5322d"; c.beginPath(); c.moveTo(80, 120); c.bezierCurveTo(28, 100, 34, 30, 80, 30); c.bezierCurveTo(126, 30, 132, 100, 80, 120); c.fill(); ov(c, 70, 56, 14, 22, "rgba(255,255,255,0.22)", 0.4); cv(c, 80, 110, 84, 80, 96, 50, "#fff2b0", 7); void p; }
function orchidee(c: C, col: string, lip: string) { tige(c, 80, 156, 100); for (const [x, y, r] of [[56, 60, -0.6], [104, 60, 0.6], [80, 36, 0]] as const) { c.save(); c.translate(80, 70); c.rotate(r); ov(c, 0, -30, 14, 26, col); c.restore(); void x; void y; } ov(c, 80, 84, 20, 14, lip); ov(c, 80, 74, 6, 6, "#7a2a6a"); ov(c, 58, 82, 16, 10, col, 0.5); ov(c, 102, 82, 16, 10, col, -0.5); }
function lys(c: C, col: string, tip: string) { tige(c, 80, 156, 100); for (let i = 0; i < 6; i++) { c.save(); c.translate(80, 70); c.rotate((i / 6) * 6.28 + 0.5); pl(c, [[0, 0], [-10, -26], [0, -50], [10, -26]], i % 2 ? col : tip); c.restore(); } for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28; ln(c, 80, 70, 80 + Math.cos(a) * 18, 70 + Math.sin(a) * 18, "#7a4a1a", 1.5); ov(c, 80 + Math.cos(a) * 18, 70 + Math.sin(a) * 18, 2.4, 2.4, "#e08a1a"); } }
function ajonc(c: C) { for (let i = 0; i < 22; i++) { const a = -2.6 + (i / 21) * 2.1; ln(c, 80, 150, 80 + Math.cos(a) * 62, 150 + Math.sin(a) * 100, "#3a6a30", 2.4); } for (let i = 0; i < 26; i++) ov(c, 30 + bruit(i, 6) * 100, 60 + bruit(i, 7) * 70, 6, 5, "#ffd21f"); }
const FLEURS: Record<string, (c: C) => void> = {
  "L'hibiscus": (c) => rond(c, 5, 48, 38, "#e5322d", "#ff7a6a", "#7a1a1a", true, 5),
  "Le frangipanier": (c) => rond(c, 5, 50, 26, "#fff4d6", "#ffd96a", "#ffd21f", false, 6),
  "Le bougainvillier": (c) => grappe(c, "#c2308a", "#e86ab4"),
  "L'anthurium": spathe,
  "L'ylang-ylang": (c) => rond(c, 6, 54, 12, "#f4e24a", "#d6c52a", "#c8b020", false, 5),
  "Le jasmin": (c) => rond(c, 5, 38, 18, "#ffffff", "#f4f0e0", "#f4e04a", false, 6),
  "Le géranium rosat": (c) => rond(c, 5, 36, 26, "#f08ab4", "#ffc0d6", "#c23a7a", false, 5),
  "Le flamboyant": (c) => grappe(c, "#e5322d", "#ff7a30", 38),
  "L'hortensia": (c) => grappe(c, "#7a9ae8", "#c08ae0", 40, 60),
  "La bruyère": (c) => epi(c, "#e090c0", "#f4c0dc", false),
  "Le faham": (c) => orchidee(c, "#ffffff", "#e8f0d8"),
  "La fleur de canne": (c) => epi(c, "#d9cfe8", "#f0e8f8"),
  "L'allamanda": (c) => rond(c, 5, 50, 40, "#ffd21f", "#f4a800", "#f4a800", false, 6),
  "Le camélia": (c) => pompon(c, "#ff6a8a", "#ffb0c4"),
  "L'ixora": (c) => grappe(c, "#f26a21", "#ff9a50", 30, 38),
  "La rose de porcelaine": (c) => pompon(c, "#e8326a", "#ff8aa8"),
  "Le tournesol": (c) => rond(c, 18, 44, 12, "#ffd21f", "#f4a800", "#6a4426", false, 18),
  "Le zinnia": (c) => pompon(c, "#f26a21", "#ffb04a"),
  "L'agapanthe": (c) => { tige(c, 80, 156, 90); for (let i = 0; i < 14; i++) { const a = -2.9 + (i / 13) * 2.6; ln(c, 80, 62, 80 + Math.cos(a) * 36, 62 + Math.sin(a) * 30, "#4a8a3a", 2); ov(c, 80 + Math.cos(a) * 40, 62 + Math.sin(a) * 33, 7, 5, "#6a8ae0", a); } },
  "L'ajonc": ajonc,
  "Le lys": (c) => lys(c, "#ffffff", "#f4a8c8"),
  "L'orchidée": (c) => orchidee(c, "#c23aa0", "#ffd21f"),
  "La fleur de letchi": (c) => epi(c, "#f4e8b0", "#e8d890"),
  "La bégonia": (c) => rond(c, 4, 40, 32, "#f06a8a", "#ffb0c4", "#ffd21f", false, 6),
};

// ------------------------------------------------------------------ arbres
function palme(c: C, tronc: string, fronds: string, noix = false, collet = "") {
  cv(c, 76, 152, 90, 110, 82, 54, tronc, 9); for (let k = 0; k < 6; k++) { const y = 140 - k * 14; ln(c, 74 + k * 1.3, y, 86 + k * 0.4, y, "rgba(0,0,0,0.18)", 1.4); }
  if (collet) rc(c, 78, 50, 8, 14, collet);
  for (let i = 0; i < 9; i++) { const a = -Math.PI + (i / 8) * Math.PI, ex = 82 + Math.cos(a) * 62, ey = 56 + Math.sin(a) * 30 + 24; cv(c, 82, 52, 82 + Math.cos(a) * 32, 52 + Math.sin(a) * 34 - 12, ex, ey, i % 2 ? fronds : VERT2, 4); for (let k = 1; k < 8; k++) { const t = k / 8, px = 82 + (ex - 82) * t, py = 52 + (ey - 52) * t - Math.sin(t * 3.1) * 14; ln(c, px, py, px + 3, py + 10, fronds, 1.4); } }
  if (noix) for (const [x, y] of [[78, 60], [88, 62], [83, 68]]) ov(c, x, y, 5, 5, "#7a5a2a");
}
function eventail(c: C, tronc: string, fronds: string, rouge: string) { rc(c, 76, 66, 8, 88, tronc); for (let i = 0; i < 13; i++) { const a = -Math.PI + (i / 12) * Math.PI; pl(c, [[80, 66], [80 + Math.cos(a - 0.12) * 58, 56 + Math.sin(a - 0.12) * 46], [80 + Math.cos(a + 0.12) * 58, 56 + Math.sin(a + 0.12) * 46]], i % 2 ? fronds : VERT2); ln(c, 80, 66, 80 + Math.cos(a) * 54, 58 + Math.sin(a) * 42, rouge, 1.6); } }
function ronde(c: C, canop: string, tronc: string, fruit = "", fr = 5, parasol = false) {
  rr(c, 74, 84, 12, 70, 5, tronc); cv(c, 80, 110, 60, 96, 46, 84, tronc, 5); cv(c, 80, 106, 100, 92, 116, 80, tronc, 5);
  if (parasol) { ov(c, 80, 62, 66, 22, canop); ov(c, 60, 56, 40, 14, "rgba(255,255,255,0.12)"); }
  else { ov(c, 52, 70, 34, 28, canop); ov(c, 108, 70, 34, 28, canop); ov(c, 80, 48, 44, 34, canop); ov(c, 66, 40, 22, 14, "rgba(255,255,255,0.14)"); }
  if (fruit) for (let i = 0; i < 9; i++) ov(c, 36 + bruit(i, 8) * 88, 40 + bruit(i, 9) * 40, fr, fr * 1.1, fruit);
}
function conifere(c: C, vert: string, tronc: string) { rc(c, 76, 120, 8, 36, tronc); for (let i = 0; i < 5; i++) pl(c, [[80, 12 + i * 20], [80 - 22 - i * 8, 48 + i * 22], [80 + 22 + i * 8, 48 + i * 22]], i % 2 ? vert : VERT2); }
function filao(c: C) { rc(c, 77, 80, 6, 76, "#6a4a38"); for (let i = 0; i < 16; i++) { const a = -2.7 + (i / 15) * 2.3; cv(c, 80, 74, 80 + Math.cos(a) * 36, 40 + Math.sin(a) * 30, 80 + Math.cos(a) * 62, 74 + Math.sin(a) * 18 + 22, i % 2 ? "#4f9a58" : "#3f8a4a", 2.4); } }
function eucalyptus(c: C) { rr(c, 75, 18, 10, 138, 4, "#d8d0c0"); for (let i = 0; i < 6; i++) ln(c, 78, 40 + i * 20, 84, 52 + i * 20, "#9a8a78", 2); for (let i = 0; i < 13; i++) { const x = 80 + (i % 2 ? 1 : -1) * (10 + bruit(i, 2) * 38), y = 20 + bruit(i, 3) * 54; ov(c, x, y + 10, 5, 18, i % 2 ? "#5a9a6a" : "#4a8a5a", (x - 80) * 0.01); } }
const ARBRES: Record<string, (c: C) => void> = {
  "Le tamarin des Hauts": (c) => ronde(c, "#4f9a4a", "#6a4a36", "", 0, true), "Le bois de couleurs": (c) => ronde(c, "#5a9a40", "#7a5a40", "#e5522d", 4), "Le palmiste rouge": (c) => palme(c, "#8a6a58", VERT, false, "#c23a2a"),
  "Le palmiste blanc": (c) => palme(c, "#cfc8b8", VERT, false, "#8ac04a"), "Le latanier rouge": (c) => eventail(c, "#8a5a44", "#3f8a40", "#c24a3a"), "Le cocotier": (c) => palme(c, "#8a7050", VERT, true),
  "Le filao": filao, "Le benjoin": (c) => ronde(c, "#4a8a50", "#6a4a38"), "Le bois de nèfles": (c) => ronde(c, "#3f7a40", "#6a4a38", "#f09a2a", 4), "Le petit natte": (c) => ronde(c, "#4a8a48", "#7a5240", "", 0, true),
  "Le mapou": (c) => ronde(c, "#2f6a40", "#5a4034"), "Le manguier": (c) => ronde(c, "#2f7a3a", "#5a4034", "#f4a82a", 5.5), "Le jacquier": (c) => ronde(c, "#2f6a38", "#5a4034", "#9ab04a", 7),
  "L'avocatier": (c) => ronde(c, "#3a7a40", "#5a4034", "#2a4a2a", 5), "L'arbre à pain": (c) => ronde(c, "#3a8a3a", "#6a4a38", "#a8c85a", 6), "Le bois d'olive": (c) => ronde(c, "#4a7a48", "#6a5240"),
  "Le cryptomeria": (c) => conifere(c, "#3a7a4a", "#6a4a38"), "Le camphrier": (c) => ronde(c, "#3f8a50", "#7a5a44"), "Le bois noir": (c) => ronde(c, "#4a8a50", "#3a2e28", "", 0, true),
  "L'eucalyptus": eucalyptus, "Le tulipier du Gabon": (c) => ronde(c, "#3a8a42", "#6a4a38", "#f26a21", 5.5),
};

// ------------------------------------------------------------------ plantes
const herbe = (c: C, col: string, n = 16) => { for (let i = 0; i < n; i++) { const a = -2.5 + (i / (n - 1)) * 1.9, h = 70 + bruit(i, 2) * 40; cv(c, 80 + (i - n / 2) * 2, 152, 80 + Math.cos(a) * 40, 152 - h * 0.6, 80 + Math.cos(a) * 66, 152 - h, i % 2 ? col : VERT2, 3); } };
function sprite(c: C, col: string, lf: "rond" | "long" | "dent" | "frise", fleur = "") { cv(c, 80, 156, 74, 100, 80, 24, "#5a7a3a", 3); for (let i = 0; i < 6; i++) { const y = 140 - i * 18, d = i % 2 ? 1 : -1, x = 80 - d * 2; if (lf === "long") ov(c, x + d * 20, y, 20, 4.6, col, d * -0.3); else if (lf === "frise") { for (let k = 0; k < 4; k++) ov(c, x + d * (8 + k * 6), y - 4 + k * 2, 6, 5, k % 2 ? col : VERT2); } else ov(c, x + d * 17, y, lf === "dent" ? 17 : 14, lf === "dent" ? 10 : 11, col, d * -0.4); } ov(c, 80, 20, 9, 9, col); if (fleur) for (let i = 0; i < 5; i++) ov(c, 74 + i * 3, 14 + (i % 2) * 6, 3, 3, fleur); }
function fougere(c: C) { for (let k = 0; k < 5; k++) { const a = -2.7 + k * 0.55, ex = 80 + Math.cos(a) * 66, ey = 152 + Math.sin(a) * 120; cv(c, 80, 152, 80 + Math.cos(a) * 30, 120 + Math.sin(a) * 40, ex, ey, "#3a7a3a", 2.4); for (let j = 1; j < 14; j++) { const t = j / 14, px = 80 + (ex - 80) * t + Math.cos(a) * 0, py = 152 + (ey - 152) * t - Math.sin(t * 3) * 14, w = 12 * (1 - t * 0.6); ln(c, px, py, px - w, py + 5, k % 2 ? VERT : "#4aa050", 2.4); ln(c, px, py, px + w, py + 5, k % 2 ? VERT : "#4aa050", 2.4); } } }
function vacoa(c: C) { for (const dx of [-16, -6, 6, 16]) ln(c, 80 + dx * 0.3, 90, 80 + dx * 1.6, 152, "#6a4a38", 3); rc(c, 76, 56, 8, 40, "#7a5a44"); for (let i = 0; i < 12; i++) { const a = -Math.PI + (i / 11) * Math.PI; cv(c, 80, 56, 80 + Math.cos(a) * 30, 40 + Math.sin(a) * 30, 80 + Math.cos(a) * 66, 56 + Math.sin(a) * 40 + 24, i % 2 ? "#4f9b4a" : "#3f8641", 4); } }
function rosette(c: C, col: string, col2: string, pic = false) { for (let i = 0; i < 11; i++) { const a = -Math.PI + (i / 10) * Math.PI; pl(c, [[80 - 7, 140], [80 + Math.cos(a) * 66, 104 + Math.sin(a) * 74], [80 + 7, 140]], i % 2 ? col : col2); } if (pic) { ln(c, 80, 130, 80, 24, "#8a6a3a", 4); for (let i = 0; i < 8; i++) ov(c, 80 + (i % 2 ? 5 : -5), 28 + i * 6, 5, 3.4, "#f06a21"); } }
function bambou(c: C) { for (const [x, h] of [[56, 120], [80, 144], [104, 112]] as const) { rc(c, x - 5, 156 - h, 10, h, "#9ab84a"); for (let y = 156; y > 156 - h; y -= 26) rc(c, x - 6, y - 3, 12, 4, "#5a7a2a"); for (let k = 0; k < 3; k++) ov(c, x + (k % 2 ? 16 : -16), 156 - h + 12 + k * 14, 16, 3.4, VERT, k % 2 ? -0.4 : 0.4); } }
function racine(c: C, col: string, tip: string, kind: "carotte" | "long" | "rond" | "nodule") { if (kind === "carotte") { pl(c, [[56, 60], [104, 60], [80, 150]], col); for (let i = 0; i < 5; i++) ln(c, 62 + i * 3, 70 + i * 14, 98 - i * 3, 70 + i * 14, "rgba(0,0,0,0.15)", 1.4); for (let i = 0; i < 5; i++) cv(c, 80, 60, 70 + i * 5, 36, 56 + i * 12, 14 + (i % 2) * 8, tip, 4); } else if (kind === "long") { c.save(); c.rotate(0); ov(c, 80, 100, 60, 22, col, -0.5); ov(c, 70, 90, 28, 6, "rgba(255,255,255,0.18)", -0.5); c.restore(); } else if (kind === "rond") { ov(c, 80, 96, 46, 36, col, 0.2); for (let i = 0; i < 7; i++) ov(c, 52 + bruit(i, 3) * 56, 78 + bruit(i, 4) * 40, 2.4, 2, tip); } else { for (const [x, y, rx] of [[80, 100, 40], [52, 84, 22], [108, 84, 24], [70, 74, 18]] as const) ov(c, x, y, rx, 18, col, 0.3); ln(c, 86, 70, 92, 30, tip, 5); ov(c, 92, 26, 8, 5, tip); } }
function liane(c: C) { cv(c, 30, 150, 60, 20, 80, 90, "#4a7a30", 3); cv(c, 80, 90, 110, 160, 130, 40, "#4a7a30", 3); for (const [x, y] of [[44, 100], [70, 56], [92, 100], [118, 130], [124, 60]]) { c.save(); c.translate(x, y); pl(c, [[0, 8], [-10, -6], [0, -2], [10, -6]], VERT); c.restore(); } }
function champignon(c: C) { rr(c, 70, 90, 20, 60, 8, "#f4ead8"); c.fillStyle = "#c23a2a"; c.beginPath(); c.ellipse(80, 90, 52, 40, 0, Math.PI, 0); c.fill(); rc(c, 28, 88, 104, 5, "#f4ead8"); for (const [x, y] of [[56, 70], [80, 56], [104, 72], [68, 82], [94, 84]]) ov(c, x, y, 5, 4, "#fff"); }
function mousse(c: C, lichen = false) { ov(c, 80, 130, 62, 28, lichen ? "#8a8478" : "#6a625a"); ov(c, 56, 118, 24, 12, "rgba(255,255,255,0.12)"); for (let i = 0; i < 34; i++) ov(c, 30 + bruit(i, 5) * 100, 96 + bruit(i, 6) * 40, lichen ? 8 : 6, lichen ? 6 : 5, lichen ? (i % 2 ? "#c8d878" : "#a8c070") : i % 2 ? "#4aa040" : "#2f7a30"); }
function brede(c: C, col: string, baie = false) { for (let i = 0; i < 7; i++) { const a = -2.5 + i * 0.35; ov(c, 80 + Math.cos(a) * 34, 110 + Math.sin(a) * 40, 24, 12, i % 2 ? col : VERT2, a + 1.57); } if (baie) for (let i = 0; i < 6; i++) ov(c, 60 + i * 8, 50 + (i % 2) * 6, 4, 4, "#2a1a3a"); }
function songe(c: C) { cv(c, 80, 156, 78, 120, 80, 60, "#5a7a3a", 5); pl(c, [[80, 160 - 98], [28, 56], [52, 100], [80, 108], [108, 100], [132, 56]], VERT); c.fillStyle = VERT; c.beginPath(); c.moveTo(80, 120); c.bezierCurveTo(10, 92, 18, 20, 80, 24); c.bezierCurveTo(142, 20, 150, 92, 80, 120); c.fill(); ln(c, 80, 118, 80, 30, "#2f7a3a", 2); for (let i = 0; i < 4; i++) { ln(c, 80, 100 - i * 18, 50, 90 - i * 22, "#2f7a3a", 1.4); ln(c, 80, 100 - i * 18, 110, 90 - i * 22, "#2f7a3a", 1.4); } }
const PLANTES: Record<string, (c: C) => void> = {
  "Le vétiver": (c) => herbe(c, "#7ab04a", 20), "Le géranium": (c) => sprite(c, "#4a9a48", "rond", "#e86a9a"), "La brède mafane": (c) => brede(c, "#4a9a48"), "La brède morelle": (c) => brede(c, "#2f7a3a", true), "Le songe": songe,
  "La fougère": fougere, "Le fanjan": (c) => { rc(c, 74, 70, 12, 86, "#5a4a3a"); for (let i = 0; i < 40; i++) ln(c, 76 + (i % 4) * 3, 150 - i * 2, 74 + (i % 4) * 3 - 2, 152 - i * 2, "rgba(255,255,255,0.12)", 1); for (let i = 0; i < 9; i++) { const a = -Math.PI + (i / 8) * Math.PI; cv(c, 80, 70, 80 + Math.cos(a) * 30, 54 + Math.sin(a) * 30, 80 + Math.cos(a) * 62, 70 + Math.sin(a) * 30 + 22, i % 2 ? VERT : "#4aa050", 4); } },
  "Le vacoa": vacoa, "Le choka": (c) => rosette(c, "#7ab04a", "#5a9a3a", true), "Le bambou": bambou, "La citronnelle": (c) => herbe(c, "#8ac04a", 18), "Le thym": (c) => sprite(c, "#5a8a4a", "rond", "#e8c0e8"), "Le romarin": (c) => sprite(c, "#4a7a58", "long", "#6a8ae0"),
  "Le basilic": (c) => sprite(c, "#3f9a40", "dent"), "Le persil": (c) => sprite(c, "#3a8a3a", "frise"), "La menthe": (c) => sprite(c, "#4aa050", "dent"), "Le gingembre": (c) => racine(c, "#d8b070", "#4a9a3a", "nodule"), "Le safran péi": (c) => racine(c, "#f4a82a", "#4a9a3a", "nodule"),
  "La liane": liane, "La mousse": (c) => mousse(c), "Le lichen": (c) => mousse(c, true), "Le champignon": champignon, "L'aloès": (c) => rosette(c, "#8ab070", "#6a9a5a", true), "Le manioc": (c) => racine(c, "#9a6a40", "#d8c0a0", "long"),
  "La patate douce": (c) => racine(c, "#a04a7a", "#e8c0d8", "long"), "La pomme de terre": (c) => racine(c, "#d8b878", "#a08850", "rond"), "La carotte": (c) => racine(c, "#f08a2a", "#3f9a3a", "carotte"),
};

// ------------------------------------------------------------------ fruits et épices
const fruitRond = (c: C, col: string, hl = "rgba(255,255,255,0.3)", feuille = true) => { ov(c, 80, 94, 50, 46, col); ov(c, 64, 76, 18, 12, hl, -0.5); if (feuille) { ov(c, 80, 48, 22, 7, VERT, 0.1); ln(c, 80, 52, 80, 40, "#5a7a3a", 3); } };
const FRUITS: Record<string, (c: C) => void> = {
  "Le fruit de la passion": (c) => { fruitRond(c, "#7a3a8a", undefined, false); ln(c, 80, 52, 90, 36, "#5a7a3a", 3); ov(c, 118, 116, 30, 26, "#f4c030"); ov(c, 118, 116, 20, 16, "#f08a1a"); for (let i = 0; i < 8; i++) ov(c, 108 + (i % 4) * 7, 110 + Math.floor(i / 4) * 10, 2.6, 2.6, "#2a1a1a"); },
  "Le corossol": (c) => { ov(c, 80, 98, 52, 46, "#5a9a40", 0.3); for (let i = 0; i < 18; i++) { const x = 44 + bruit(i, 1) * 74, y = 70 + bruit(i, 2) * 58; ln(c, x, y, x + 3, y - 6, "#2f6a28", 2); } ov(c, 66, 80, 18, 10, "rgba(255,255,255,0.22)", -0.5); },
  "Le citron galet": (c) => { fruitRond(c, "#c8d83a"); for (let i = 0; i < 10; i++) ov(c, 50 + bruit(i, 3) * 60, 72 + bruit(i, 4) * 44, 1.4, 1.4, "rgba(60,80,0,0.3)"); },
  "La tomate": (c) => { ov(c, 80, 96, 54, 44, "#e5322d"); ov(c, 62, 80, 18, 10, "rgba(255,255,255,0.3)", -0.5); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.7; ov(c, 80 + Math.cos(a) * 16, 56 + Math.sin(a) * 6 + 4, 14, 5, VERT2, a); } },
  "La fraise": (c) => { pl(c, [[34, 70], [126, 70], [80, 148]], "#e5322d"); ov(c, 56, 72, 30, 18, "#e5322d"); ov(c, 104, 72, 30, 18, "#e5322d"); for (let i = 0; i < 16; i++) ov(c, 48 + (i % 4) * 22 - (Math.floor(i / 4) % 2) * 6, 78 + Math.floor(i / 4) * 16, 1.8, 2.6, "#ffe9a0"); for (let i = 0; i < 5; i++) ov(c, 80 + (i - 2) * 14, 58, 12, 5, VERT, (i - 2) * 0.35); },
  "La framboise": (c) => { for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - (r > 2 ? 1 : 0) + (r === 1 ? 1 : 0); i++) ov(c, 60 + i * 14 + (r % 2) * 6, 70 + r * 18, 10, 10, i % 2 ? "#c2185a" : "#d8286a"); ov(c, 80, 50, 20, 6, VERT); },
  "Le café Bourbon pointu": (c) => { cv(c, 20, 110, 80, 60, 140, 100, "#5a4030", 4); for (const [x, y] of [[50, 90], [76, 74], [104, 82], [124, 98]]) { ov(c, x, y, 9, 12, "#c23a2a", 0.3); ov(c, x - 3, y - 4, 2, 4, "rgba(255,255,255,0.3)"); } ov(c, 40, 110, 22, 8, VERT, -0.4); ov(c, 112, 70, 22, 8, VERT, 0.5); },
  "La cannelle": (c) => { for (const [x, y, r] of [[56, 100, -0.3], [88, 90, 0.2], [74, 118, 0.05]] as const) { c.save(); c.translate(x, y); c.rotate(r); rr(c, -42, -9, 84, 18, 9, "#a8683a"); ov(c, 42, 0, 6, 9, "#6a3a1a"); ln(c, -36, -3, 36, -3, "#d09060", 2); c.restore(); } },
  "Le poivre des îles": (c) => { cv(c, 80, 40, 60, 90, 80, 150, "#5a7a3a", 3); for (let i = 0; i < 18; i++) ov(c, 56 + bruit(i, 3) * 48, 60 + bruit(i, 4) * 70, 6.4, 6.4, i % 3 ? "#e8527a" : "#c23a5a"); },
  "Le miel de letchi": (c) => { rr(c, 42, 66, 76, 80, 14, "rgba(240,180,50,0.95)"); rr(c, 38, 56, 84, 16, 6, "#8a5a2a"); ov(c, 62, 90, 8, 22, "rgba(255,255,255,0.3)"); ov(c, 80, 40, 12, 12, "#f0b030"); ln(c, 80, 40, 80, 10, "#8a5a2a", 5); },
  "Le sucre de canne": (c) => { for (let i = 0; i < 3; i++) rr(c, 28 + i * 40, 56, 14, 100, 5, i % 2 ? "#9a6a4a" : "#7a5a3a"); ov(c, 80, 138, 50, 20, "#f4ece0"); for (let i = 0; i < 40; i++) ov(c, 44 + bruit(i, 1) * 72, 128 + bruit(i, 2) * 20, 1.6, 1.6, "#fff"); },
};

// ------------------------------------------------------------------ oiseaux
type Oi = { body: string; belly?: string; wing?: string; beak?: string; mer?: boolean; long?: number; crete?: string; masque?: string; fourche?: boolean; peigne?: boolean; canard?: boolean; casque?: string; gorge?: string };
function oiseau(c: C, p: Oi) {
  const belly = p.belly || p.body, wing = p.wing || p.body, L = p.long || 1;
  if (p.mer) { // oiseau de mer en vol : grandes ailes
    c.fillStyle = wing; c.beginPath(); c.moveTo(80, 82); c.bezierCurveTo(50, 40, 20, 40, 4, 70 + 10 * L); c.bezierCurveTo(30, 60, 56, 70, 80, 92); c.bezierCurveTo(104, 70, 130, 60, 156, 70 + 10 * L); c.bezierCurveTo(140, 40, 110, 40, 80, 82); c.fill();
    ov(c, 80, 94, 12, 30, p.body, 0); ov(c, 80, 62, 8, 8, p.casque || p.body); pl(c, [[84, 60], [100, 66], [84, 68]], p.beak || "#3a3a3a");
    if (p.fourche) { pl(c, [[74, 118], [66, 150], [80, 126]], p.body); pl(c, [[86, 118], [94, 150], [80, 126]], p.body); if (p.gorge) ov(c, 80, 78, 6, 5, p.gorge); } else pl(c, [[72, 118], [88, 118], [80, 140]], p.body);
    return;
  }
  // oiseau posé, de profil
  ln(c, 76, 124, 74, 150, "#5a4a3a", 2.6); ln(c, 88, 124, 90, 150, "#5a4a3a", 2.6);
  if (p.canard) { ov(c, 74, 104, 50, 28, p.body, -0.08); ov(c, 112, 66, 14, 14, p.body); }
  pl(c, [[40, 100], [10, 70 - 14 * L], [20, 66 - 14 * L], [50, 96]], p.body);
  ov(c, 74, 100, 40, 28, belly, -0.15); ov(c, 70, 94, 30, 16, wing, -0.2);
  if (p.peigne) { pl(c, [[30, 96], [6, 40], [24, 56], [20, 24], [40, 50], [44, 34], [52, 90]], "#2a6a3a"); ov(c, 60, 98, 36, 22, "#c0612a"); }
  const hx = 112, hy = p.canard ? 60 : 74; ov(c, 108, 92, 14, 18, belly, 0.3); ov(c, hx, hy, 16, 15, p.casque || p.body);
  if (p.masque) ov(c, hx + 4, hy + 4, 9, 8, p.masque);
  if (p.crete) pl(c, [[hx - 6, hy - 12], [hx - 14, hy - 28], [hx + 2, hy - 14]], p.crete);
  if (p.peigne) { pl(c, [[hx - 8, hy - 12], [hx - 6, hy - 26], [hx, hy - 16], [hx + 4, hy - 28], [hx + 8, hy - 12]], "#e5322d"); ov(c, hx + 12, hy + 14, 4, 8, "#e5322d"); }
  pl(c, [[hx + 12, hy - 2], [hx + (p.canard ? 32 : 28), hy + 4], [hx + 12, hy + 8]], p.beak || "#e0a020"); ov(c, hx + 4, hy - 3, 2.6, 2.6, "#111"); ov(c, hx + 4.6, hy - 3.6, 0.9, 0.9, "#fff");
}
const OISEAUX: Record<string, Oi> = {
  "Le pétrel noir de Bourbon": { body: "#2a2a30", wing: "#22222a", mer: true, long: 1.2 }, "Le bec rose": { body: "#9a8a7a", belly: "#c8bca8", wing: "#7a6a5a", beak: "#f06a8a" }, "Le condé": { body: "#7a6a58", belly: "#c8b8a0", wing: "#5a4a3a", casque: "#2a2a2e", crete: "#2a2a2e", beak: "#2a2a2a" },
  "La tourterelle malgache": { body: "#c8a8a0", belly: "#e0c8c0", wing: "#a8887a", beak: "#5a5a5a", masque: "#5a5a60" }, "L'hirondelle des Mascareignes": { body: "#2a3a6a", belly: "#e8e0d0", wing: "#22305a", mer: true, fourche: true, long: 1, beak: "#222", casque: "#2a3a6a" },
  "Le serin du Mozambique": { body: "#c8d83a", belly: "#f4e04a", wing: "#7a9a2a", beak: "#8a7a6a" }, "Le coq péi": { body: "#c0612a", belly: "#8a3a1a", wing: "#a8481a", peigne: true, beak: "#e0a020", long: 1.6 }, "Le canard de Barbarie": { body: "#2a2a30", belly: "#3a3a44", wing: "#f4f4f4", canard: true, masque: "#e5322d", beak: "#d8a8a0" },
  "Le noddi brun": { body: "#5a4a3a", wing: "#4a3a2c", mer: true, casque: "#d8d0c0", beak: "#222", long: 0.8 }, "La frégate": { body: "#22222a", wing: "#1a1a22", mer: true, fourche: true, gorge: "#e5322d", beak: "#8a8a98", long: 1.4 },
};

// ------------------------------------------------------------------ animaux
type An = { body: string; belly?: string; tache?: string; oreilles?: "long" | "court" | "corne" | "pend" | "rond"; queue?: "fine" | "touffe" | "boucle"; bosse?: boolean; groin?: boolean; crin?: string; barbe?: boolean; taille?: number; cou?: boolean };
function quadrupede(c: C, p: An) {
  const s = p.taille || 1; c.save(); c.translate(80, 100); c.scale(s, s); c.translate(-80, -100);
  for (const x of [48, 62, 100, 114]) { rr(c, x - 5, 112, 10, 42, 4, p.body); ov(c, x, 154, 7, 3.4, "#3a2a22"); }
  const q = p.queue || "fine"; if (q === "touffe") { cv(c, 30, 90, 14, 100, 18, 124, p.body, 5); ov(c, 18, 126, 6, 9, p.crin || "#3a2a22"); } else if (q === "boucle") { c.strokeStyle = "#f0a0a8"; c.lineWidth = 3; c.beginPath(); c.arc(26, 88, 6, 0, 5); c.stroke(); } else cv(c, 30, 90, 10, 80, 14, 108, p.body, 4);
  ov(c, 76, 96, 46, 28, p.body); ov(c, 76, 112, 38, 14, p.belly || p.body); if (p.bosse) ov(c, 96, 70, 20, 16, p.body);
  if (p.tache) { ov(c, 60, 92, 14, 10, p.tache, 0.3); ov(c, 92, 100, 12, 9, p.tache); }
  ov(c, 118, 78, 16, 22, p.body, 0.5); ov(c, 132, 66, 20, 17, p.body); // cou et tête
  if (p.crin) { for (let i = 0; i < 6; i++) pl(c, [[110 + i * 3, 56 + i * 4], [100 + i * 3, 52 + i * 5], [108 + i * 3, 64 + i * 4]], p.crin); }
  if (p.groin) { ov(c, 148, 72, 10, 9, "#f0a0a8"); ov(c, 146, 71, 1.6, 2.4, "#a05060"); ov(c, 150, 71, 1.6, 2.4, "#a05060"); } else ov(c, 148, 72, 8, 7, p.belly || p.body);
  ov(c, 134, 62, 2.8, 2.8, "#111"); const o = p.oreilles || "court";
  if (o === "long") { ov(c, 128, 34, 5, 22, p.body, 0.1); ov(c, 140, 36, 5, 22, p.body, -0.15); } else if (o === "corne") { cv(c, 126, 52, 118, 30, 132, 26, "#e8e0c8", 4); cv(c, 140, 52, 148, 30, 138, 24, "#e8e0c8", 4); } else if (o === "pend") ov(c, 124, 64, 6, 14, p.tache || "#5a4030", 0.2); else if (o === "rond") { ov(c, 124, 50, 7, 7, p.body); ov(c, 140, 50, 7, 7, p.body); } else { pl(c, [[124, 54], [122, 40], [132, 50]], p.body); pl(c, [[138, 52], [142, 38], [146, 54]], p.body); }
  if (p.barbe) pl(c, [[148, 80], [146, 96], [152, 82]], "#e8e0c8");
  c.restore();
}
const ANIMAUX: Record<string, An> = {
  "Le cabri": { body: "#e8e0d0", tache: "#8a6a4a", oreilles: "corne", barbe: true, queue: "fine" }, "La vache créole": { body: "#a8683a", belly: "#e0c8a0", tache: "#f4ead8", oreilles: "court", queue: "touffe" }, "Le cochon créole": { body: "#f0a0a8", belly: "#f4b4b8", oreilles: "pend", groin: true, queue: "boucle", taille: 0.9 },
  "Le lapin péi": { body: "#b8aca0", belly: "#e8e0d4", oreilles: "long", queue: "touffe", taille: 0.7 }, "Le chien créole": { body: "#c89860", belly: "#e8c898", tache: "#6a4a30", oreilles: "pend", queue: "fine", taille: 0.85 }, "Le chat de kaz": { body: "#9a8a78", belly: "#e8e0d0", tache: "#5a4a3a", oreilles: "court", queue: "fine", taille: 0.7 },
  "Le rat de ravine": { body: "#8a7a6a", belly: "#c8b8a8", oreilles: "rond", queue: "fine", taille: 0.5 }, "La zébu": { body: "#c8c0b4", belly: "#e8e0d4", tache: "#a89c8c", oreilles: "corne", bosse: true, queue: "touffe" }, "Le cheval des Hauts": { body: "#8a5a38", belly: "#a8704a", crin: "#2a1a12", oreilles: "court", queue: "touffe" },
};
function reptile(c: C, kind: "gecko" | "cameleon" | "lezard" | "margouillat", col: string, tache: string) {
  if (kind === "cameleon") { c.strokeStyle = "#5a4030"; c.lineWidth = 6; c.beginPath(); c.moveTo(20, 140); c.quadraticCurveTo(80, 150, 140, 134); c.stroke(); ov(c, 78, 96, 44, 34, col); for (let i = 0; i < 9; i++) ov(c, 44 + i * 9, 90 + (i % 3) * 8, 5, 5, tache); c.strokeStyle = col; c.lineWidth = 8; c.beginPath(); c.arc(38, 100, 18, 3, 6.6); c.stroke(); ov(c, 120, 76, 20, 17, col); ov(c, 124, 70, 8, 8, "#f0d060"); ov(c, 125, 70, 3, 3, "#111"); ln(c, 98, 124, 92, 146, col, 6); ln(c, 62, 124, 58, 146, col, 6); pl(c, [[104, 66], [116, 54], [124, 66]], col); return; }
  const g = kind === "gecko" || kind === "margouillat"; cv(c, 10, 130, 40, 150, 62, 118, col, g ? 7 : 5); ov(c, 84, 98, 46, g ? 22 : 17, col, 0.1); ov(c, 132, 82, g ? 18 : 16, g ? 15 : 11, col, -0.2);
  for (const [x, y] of [[96, 118], [110, 80], [66, 116], [54, 86]]) { ln(c, x, y, x + (y > 100 ? 6 : -4), y + (y > 100 ? 26 : -22), col, 5); for (let k = -1; k <= 1; k++) ln(c, x + (y > 100 ? 6 : -4), y + (y > 100 ? 26 : -22), x + (y > 100 ? 6 : -4) + k * 5, y + (y > 100 ? 32 : -28), col, 2.6); }
  for (let i = 0; i < 8; i++) ov(c, 58 + i * 9, 92 + (i % 2) * 8, kind === "lezard" ? 3 : 4, kind === "lezard" ? 3 : 4, tache); ov(c, 136, 78, 3.6, 3.6, "#f4d84a"); ov(c, 137, 78, 1.6, 3, "#111");
}
function escargot(c: C) { ov(c, 70, 140, 64, 12, "#c8a878"); pl(c, [[120, 140], [134, 100], [140, 142]], "#c8a878"); ln(c, 130, 108, 126, 86, "#c8a878", 3); ln(c, 138, 110, 144, 88, "#c8a878", 3); ov(c, 126, 85, 3, 3, "#222"); ov(c, 144, 87, 3, 3, "#222"); ov(c, 62, 92, 48, 48, "#b08040"); c.strokeStyle = "#6a4420"; c.lineWidth = 4; c.beginPath(); for (let t = 0; t < 14; t += 0.2) { const r = 40 - t * 2.6; c.lineTo(62 + Math.cos(t) * r, 92 + Math.sin(t) * r); } c.stroke(); }
function grenouille(c: C) { ov(c, 80, 112, 46, 30, "#4aa040"); ov(c, 80, 124, 32, 16, "#d8e8a0"); ov(c, 80, 78, 36, 24, "#4aa040"); for (const x of [58, 102]) { ov(c, x, 58, 12, 12, "#4aa040"); ov(c, x, 58, 7, 7, "#f4e84a"); ov(c, x, 58, 3, 5, "#111"); } c.strokeStyle = "#2f6a28"; c.lineWidth = 3; c.beginPath(); c.arc(80, 84, 18, 0.2, 2.9); c.stroke(); for (const [x, y] of [[34, 138], [126, 138]]) { ov(c, x, y, 20, 8, "#3f8a38"); } for (let i = 0; i < 6; i++) ov(c, 56 + i * 9, 104 + (i % 2) * 8, 4, 3, "#2f6a28"); }
function versSoie(c: C) { ov(c, 80, 130, 70, 18, "#3f9a40", 0.05); ln(c, 80, 130, 80, 150, "#2f7a30", 2); for (let i = 0; i < 7; i++) ov(c, 44 + i * 14, 106, 11, 14, i % 2 ? "#f4efe0" : "#e8e0d0"); ov(c, 136, 98, 13, 14, "#f4efe0"); ov(c, 140, 96, 2.4, 2.4, "#111"); ln(c, 142, 86, 148, 76, "#f4efe0", 2); }
// insectes
function insecte(c: C, k: string) {
  const pattes = (n: number, x0: number, y: number, col: string, ext = 28) => { for (let i = 0; i < n; i++) { const x = x0 + i * 14; ln(c, x, y, x - 14, y + ext * 0.5, col, 2.2); ln(c, x - 14, y + ext * 0.5, x - 20, y + ext, col, 2.2); ln(c, x, y, x + 14, y + ext * 0.5, col, 2.2); ln(c, x + 14, y + ext * 0.5, x + 20, y + ext, col, 2.2); } };
  if (k === "coccinelle") { pattes(3, 66, 96, "#222", 24); ov(c, 80, 92, 46, 40, "#e5322d"); ln(c, 80, 52, 80, 132, "#222", 2.4); for (const [x, y] of [[60, 80], [100, 80], [56, 106], [104, 106], [72, 120], [88, 120]]) ov(c, x, y, 6, 6, "#222"); ov(c, 80, 52, 20, 14, "#222"); ov(c, 74, 50, 4, 5, "#fff"); ov(c, 86, 50, 4, 5, "#fff"); }
  else if (k === "scarabee") { pattes(3, 66, 96, "#3a2a20", 26); ov(c, 80, 100, 38, 46, "#3a2a20"); ln(c, 80, 56, 80, 148, "#1a1210", 2); ov(c, 64, 84, 10, 20, "rgba(255,255,255,0.14)", 0.2); ov(c, 80, 52, 18, 14, "#2a1c14"); cv(c, 80, 46, 80, 26, 80, 18, "#2a1c14", 6); ln(c, 70, 44, 56, 30, "#2a1c14", 2.4); ln(c, 90, 44, 104, 30, "#2a1c14", 2.4); }
  else if (k === "fourmi") { pattes(3, 64, 96, "#3a2218", 30); ov(c, 120, 92, 20, 17, "#5a2a1a"); ov(c, 84, 92, 12, 10, "#5a2a1a"); ov(c, 42, 96, 28, 22, "#4a2216"); ln(c, 130, 84, 144, 64, "#3a2218", 2); ln(c, 126, 82, 132, 58, "#3a2218", 2); ov(c, 124, 88, 2.4, 2.4, "#fff"); }
  else if (k === "criquet") { ov(c, 74, 96, 46, 16, "#6aa83a", -0.1); ov(c, 120, 82, 16, 13, "#6aa83a"); ln(c, 70, 100, 40, 62, "#4a8a2a", 5); ln(c, 40, 62, 22, 128, "#4a8a2a", 3); ln(c, 90, 106, 100, 140, "#4a8a2a", 3); ln(c, 120, 90, 138, 40, "#3a6a20", 2); ov(c, 56, 84, 40, 8, "rgba(255,255,255,0.3)", -0.2); ov(c, 124, 80, 3, 3, "#111"); }
  else if (k === "mouche") { pattes(3, 66, 96, "#222", 22); ov(c, 80, 96, 20, 32, "#2a2a30"); ov(c, 80, 62, 16, 14, "#2a2a30"); ov(c, 72, 60, 6, 7, "#c23a2a"); ov(c, 88, 60, 6, 7, "#c23a2a"); ov(c, 46, 74, 34, 14, "rgba(190,210,230,0.65)", 0.5); ov(c, 114, 74, 34, 14, "rgba(190,210,230,0.65)", -0.5); }
  else if (k === "moustique") { ln(c, 80, 96, 20, 138, "#444", 1.6); ln(c, 80, 96, 140, 138, "#444", 1.6); ln(c, 76, 100, 30, 150, "#444", 1.6); ln(c, 84, 100, 130, 150, "#444", 1.6); ov(c, 80, 90, 8, 28, "#6a5a50", 0.1); ov(c, 80, 62, 8, 8, "#4a3a30"); ln(c, 80, 62, 80, 34, "#222", 1.8); ov(c, 56, 76, 30, 7, "rgba(200,215,230,0.7)", 0.6); ov(c, 104, 76, 30, 7, "rgba(200,215,230,0.7)", -0.6); }
  else if (k === "cetoine") { pattes(3, 66, 98, "#2a5a30", 24); ov(c, 80, 98, 40, 46, "#3aa060"); ov(c, 66, 82, 10, 22, "rgba(255,255,255,0.35)", 0.2); ln(c, 80, 56, 80, 148, "#1a4a28", 2); ov(c, 80, 54, 20, 12, "#2a8a50"); }
  else if (k === "araignee") { for (let i = 0; i < 4; i++) { ln(c, 74, 90, 74 - 22 - i * 8, 70 + i * 22, "#2a2a30", 2.6); ln(c, 74 - 22 - i * 8, 70 + i * 22, 74 - 40 - i * 8, 110 + i * 14, "#2a2a30", 2.6); ln(c, 86, 90, 86 + 22 + i * 8, 70 + i * 22, "#2a2a30", 2.6); ln(c, 86 + 22 + i * 8, 70 + i * 22, 86 + 40 + i * 8, 110 + i * 14, "#2a2a30", 2.6); } ov(c, 80, 100, 22, 28, "#d0902a"); ov(c, 80, 68, 14, 12, "#3a2a20"); for (const x of [75, 85]) ov(c, x, 66, 2, 2, "#e8e0a0"); }
  else if (k === "cafard") { pattes(3, 66, 98, "#4a2a18", 26); ov(c, 80, 100, 32, 48, "#7a4a2a"); ln(c, 80, 58, 80, 150, "#4a2a18", 2); ov(c, 80, 56, 20, 14, "#5a3a22"); ln(c, 72, 48, 46, 20, "#4a2a18", 2); ln(c, 88, 48, 114, 20, "#4a2a18", 2); ov(c, 70, 90, 8, 24, "rgba(255,255,255,0.18)", 0.1); }
  else if (k === "guepe") { pattes(3, 66, 100, "#222", 24); ov(c, 56, 100, 34, 22, "#f4c030", 0.05); for (const x of [40, 56, 72]) rc(c, x - 3, 82, 6, 36, "#222"); ov(c, 96, 96, 16, 16, "#f4c030"); ov(c, 118, 90, 14, 13, "#222"); ln(c, 22, 100, 8, 108, "#222", 3); ov(c, 92, 56, 30, 12, "rgba(210,225,240,0.7)", -0.6); ov(c, 112, 52, 26, 10, "rgba(210,225,240,0.7)", -0.3); ov(c, 120, 88, 2.4, 2.4, "#fff"); }
  else if (k === "luciole") { const g = c.createRadialGradient(80, 112, 2, 80, 112, 60); g.addColorStop(0, "rgba(220,255,120,0.9)"); g.addColorStop(1, "rgba(220,255,120,0)"); c.fillStyle = g; c.fillRect(0, 50, 160, 110); pattes(3, 66, 92, "#2a2a30", 22); ov(c, 80, 92, 22, 40, "#3a3a40"); ov(c, 80, 124, 20, 20, "#e8ff70"); ov(c, 80, 60, 12, 10, "#c23a2a"); ov(c, 50, 74, 30, 10, "rgba(220,230,240,0.5)", 0.6); ov(c, 110, 74, 30, 10, "rgba(220,230,240,0.5)", -0.6); }
  else if (k === "chenille") { cv(c, 10, 130, 80, 150, 150, 120, "#3f8a3a", 0); for (let i = 0; i < 8; i++) { const x = 30 + i * 15, y = 112 - Math.sin(i * 0.8) * 14; ov(c, x, y, 13, 14, i % 2 ? "#6ac04a" : "#4aa040"); ln(c, x, y + 10, x, y + 22, "#2f6a28", 2.4); } ov(c, 142, 96, 15, 15, "#f0a82a"); ov(c, 146, 94, 2.6, 2.6, "#111"); ln(c, 140, 84, 134, 70, "#2f6a28", 2); }
  else { /* libellule */ ov(c, 80, 94, 6, 54, "#2a8ac8", 0); ov(c, 80, 54, 10, 10, "#1a6a98"); ov(c, 80, 54, 5, 5, "#7ad0f0"); for (const [dx, dy, r] of [[-1, 0, 0.35], [1, 0, -0.35], [-1, 16, 0.15], [1, 16, -0.15]] as const) ov(c, 80 + dx * 36, 80 + dy, 36, 9, "rgba(200,230,245,0.65)", dx * -r); for (let i = 0; i < 5; i++) rc(c, 77, 80 + i * 12, 6, 3, "#1a5a88"); }
}

// ------------------------------------------------------------------ vie marine
function poisson(c: C, k: string) {
  const corps = (col: string, rx = 52, ry = 30, queue = "#f08a2a") => { pl(c, [[120, 82], [152, 56], [144, 82], [152, 108]], queue); ov(c, 74, 82, rx, ry, col); pl(c, [[50, 60], [76, 36], [100, 62]], queue); pl(c, [[70, 104], [90, 104], [86, 124]], queue); ov(c, 38, 76, 3.6, 3.6, "#fff"); ov(c, 38, 76, 1.8, 1.8, "#111"); };
  if (k === "clown") { corps("#f26a21", 52, 32, "#f26a21"); for (const x of [56, 88, 114]) { c.save(); c.beginPath(); c.ellipse(74, 82, 52, 32, 0, 0, 7); c.clip(); rc(c, x - 6, 40, 12, 80, "#fff"); rc(c, x - 8, 40, 2, 80, "#222"); rc(c, x + 6, 40, 2, 80, "#222"); c.restore(); } }
  else if (k === "ballon") { ov(c, 74, 84, 46, 44, "#d8c070"); ov(c, 74, 112, 34, 14, "#f4ead0"); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.28; ln(c, 74 + Math.cos(a) * 44, 84 + Math.sin(a) * 42, 74 + Math.cos(a) * 54, 84 + Math.sin(a) * 52, "#8a6a2a", 2); } for (let i = 0; i < 12; i++) ov(c, 50 + bruit(i, 1) * 50, 66 + bruit(i, 2) * 30, 3, 3, "#6a4a1a"); pl(c, [[116, 86], [144, 74], [144, 98]], "#d8c070"); ov(c, 42, 74, 7, 7, "#fff"); ov(c, 42, 74, 3.4, 3.4, "#111"); }
  else if (k === "thon") { pl(c, [[120, 82], [152, 50], [146, 82], [152, 114]], "#2a4a7a"); ov(c, 70, 82, 62, 28, "#3a5a8a"); ov(c, 70, 96, 56, 14, "#d4dee8"); rc(c, 62, 86, 60, 4, "#ffd21f"); pl(c, [[50, 60], [76, 40], [96, 62]], "#ffd21f"); pl(c, [[90, 98], [112, 112], [98, 100]], "#ffd21f"); ov(c, 24, 78, 3.4, 3.4, "#fff"); ov(c, 24, 78, 1.8, 1.8, "#111"); }
  else if (k === "capitaine") { corps("#e08a8a", 58, 28, "#d06a6a"); ov(c, 80, 70, 40, 8, "rgba(255,255,255,0.22)"); }
  else if (k === "dorade") { pl(c, [[116, 82], [150, 54], [144, 82], [150, 110]], "#ffd21f"); ov(c, 74, 84, 54, 30, "#3aa0b0"); ov(c, 74, 96, 50, 14, "#d8e8a0"); ov(c, 36, 74, 18, 24, "#3aa0b0"); pl(c, [[44, 56], [80, 46], [112, 62]], "#2a8ab0"); for (let i = 0; i < 8; i++) ov(c, 56 + bruit(i, 2) * 50, 72 + bruit(i, 3) * 30, 2.6, 2.6, "#ffd21f"); ov(c, 32, 78, 3.4, 3.4, "#fff"); ov(c, 32, 78, 1.8, 1.8, "#111"); }
  else if (k === "volant") { corps("#4a7aa8", 52, 20, "#3a6a98"); ov(c, 74, 92, 48, 8, "#d4dee8"); ov(c, 74, 30, 66, 14, "rgba(190,220,240,0.75)", -0.2); ov(c, 80, 130, 54, 10, "rgba(190,220,240,0.6)", 0.15); ov(c, 38, 76, 3.4, 3.4, "#fff"); ov(c, 38, 76, 1.6, 1.6, "#111"); }
  else { /* papillon */ pl(c, [[110, 82], [138, 66], [138, 98]], "#ffd21f"); ov(c, 74, 82, 44, 44, "#ffd21f"); pl(c, [[44, 60], [74, 22], [104, 58]], "#ffe46a"); pl(c, [[56, 100], [74, 138], [96, 104]], "#ffe46a"); rc(c, 38, 70, 12, 24, "#222"); rc(c, 88, 38, 8, 90, "#222"); ov(c, 42, 74, 5, 5, "#fff"); ov(c, 42, 74, 2.4, 2.4, "#111"); }
}
function crabe(c: C) { for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { ln(c, 80 + s * 30, 110 + i * 6, 80 + s * (54 + i * 6), 124 + i * 8, "#c23a2a", 4); ln(c, 80 + s * (54 + i * 6), 124 + i * 8, 80 + s * (60 + i * 6), 146, "#c23a2a", 3); } ln(c, 80 + s * 30, 96, 80 + s * 52, 56, "#c23a2a", 6); ov(c, 80 + s * 56, 44, 18, 14, "#d8442a", s * 0.5); pl(c, [[80 + s * 56, 44], [80 + s * 70, 28], [80 + s * 62, 50]], "#c23a2a"); } ov(c, 80, 104, 38, 26, "#e5522a"); ln(c, 70, 84, 70, 70, "#c23a2a", 3); ln(c, 90, 84, 90, 70, "#c23a2a", 3); ov(c, 70, 68, 4.4, 4.4, "#fff"); ov(c, 90, 68, 4.4, 4.4, "#fff"); ov(c, 70, 68, 2, 2, "#111"); ov(c, 90, 68, 2, 2, "#111"); }
function langouste(c: C) { for (let i = 0; i < 6; i++) { ln(c, 112 + i * 2, 74, 156, 20 + i * 8, "#e8d0b0", 1.6); } for (let i = 0; i < 5; i++) ov(c, 100 - i * 16, 92 + i * 3, 18 - i * 1.4, 14 - i * 1.2, i % 2 ? "#c2402a" : "#d8502e"); ov(c, 118, 82, 16, 14, "#d8502e"); for (let i = 0; i < 4; i++) { ln(c, 104 - i * 12, 106 + i * 2, 100 - i * 12, 138, "#c2402a", 3); } pl(c, [[20, 108], [4, 132], [30, 126], [38, 112]], "#c2402a"); ov(c, 124, 76, 2.6, 2.6, "#111"); }
function coquillage(c: C) { c.fillStyle = "#f4d8c0"; c.beginPath(); c.moveTo(80, 144); c.bezierCurveTo(10, 120, 14, 40, 80, 24); c.bezierCurveTo(146, 40, 150, 120, 80, 144); c.fill(); for (let i = -4; i <= 4; i++) { c.strokeStyle = i % 2 ? "#e8a888" : "#d88a68"; c.lineWidth = 3; c.beginPath(); c.moveTo(80, 142); c.quadraticCurveTo(80 + i * 18, 80, 80 + i * 14, 34); c.stroke(); } rr(c, 62, 138, 36, 12, 5, "#e8b898"); }
function corail(c: C) { const br = (x: number, y: number, a: number, l: number, d: number) => { if (d > 4) return; const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; ln(c, x, y, x2, y2, d % 2 ? "#e8527a" : "#f0709a", 7 - d); br(x2, y2, a - 0.5, l * 0.74, d + 1); br(x2, y2, a + 0.5, l * 0.74, d + 1); }; br(80, 150, -Math.PI / 2, 38, 0); ov(c, 80, 152, 40, 8, "#7a6a60"); for (let i = 0; i < 12; i++) ov(c, 30 + bruit(i, 2) * 100, 50 + bruit(i, 3) * 80, 2.2, 2.2, "#ffd0e0"); }
function etoile(c: C) { c.fillStyle = "#f08a2a"; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 22 : 66; c.lineTo(80 + Math.cos(a) * r, 84 + Math.sin(a) * r); } c.closePath(); c.fill(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5; ln(c, 80, 84, 80 + Math.cos(a) * 52, 84 + Math.sin(a) * 52, "#e8c070", 2.4); for (let k = 1; k < 5; k++) ov(c, 80 + Math.cos(a) * k * 11, 84 + Math.sin(a) * k * 11, 2.2, 2.2, "#c2602a"); } }
const MER: Record<string, (c: C) => void> = {
  "Le poisson-clown": (c) => poisson(c, "clown"), "Le poisson-ballon": (c) => poisson(c, "ballon"), "La langouste": langouste, "Le crabe": crabe, "Le coquillage": coquillage, "Le corail": corail, "Le thon jaune": (c) => poisson(c, "thon"),
  "Le capitaine": (c) => poisson(c, "capitaine"), "La dorade coryphène": (c) => poisson(c, "dorade"), "Le poisson volant": (c) => poisson(c, "volant"), "Le poisson-papillon": (c) => poisson(c, "papillon"), "L'étoile de mer": etoile,
};

// ------------------------------------------------------------------ objets
const OBJETS: Record<string, (c: C) => void> = {
  "Le kayamb": (c) => { rr(c, 24, 54, 112, 72, 4, "#8a5a34"); rr(c, 30, 60, 100, 60, 3, "#d8b878"); for (let i = 0; i < 40; i++) ov(c, 36 + (i % 10) * 9.4, 70 + Math.floor(i / 10) * 13, 3, 4, i % 3 ? "#c23a2a" : "#2a2a30"); rc(c, 24, 54, 112, 6, "#6a4224"); rc(c, 24, 120, 112, 6, "#6a4224"); },
  "Le roulèr": (c) => { ov(c, 80, 56, 52, 14, "#e8d4a8"); rc(c, 28, 56, 104, 72, "#a8683a"); ov(c, 80, 128, 52, 14, "#8a5224"); ov(c, 80, 56, 52, 14, "#f0e0b8"); for (let i = 0; i < 7; i++) { ln(c, 30 + i * 16, 62, 46 + i * 16, 130, "#e8d4a8", 2.4); ln(c, 46 + i * 16, 62, 30 + i * 16, 130, "#e8d4a8", 2.4); } },
  "Le bobre": (c) => { cv(c, 20, 140, 80, 20, 140, 140, "#8a5a34", 5); ln(c, 20, 140, 140, 140, "#e8e0c8", 1.6); ov(c, 80, 102, 28, 26, "#d8a050"); ov(c, 80, 102, 8, 8, "#5a3a1a"); ov(c, 70, 94, 8, 6, "rgba(255,255,255,0.3)"); },
  "Le panier vacoa": (c) => { cv(c, 36, 74, 80, -10, 124, 74, "#a8802e", 6); c.fillStyle = "#c8a050"; c.beginPath(); c.moveTo(28, 74); c.lineTo(132, 74); c.lineTo(116, 142); c.lineTo(44, 142); c.closePath(); c.fill(); for (let i = 0; i < 7; i++) { ln(c, 40 + i * 14, 76, 48 + i * 11, 142, "#8a6420", 2); ln(c, 30 + i * 2, 80 + i * 9, 130 - i * 2, 80 + i * 9, "#8a6420", 2); } rc(c, 28, 70, 104, 8, "#8a6420"); },
  "Le chapeau de paille": (c) => { ov(c, 80, 110, 70, 20, "#e0c070"); ov(c, 80, 90, 36, 32, "#e8cc80"); rc(c, 44, 94, 72, 8, "#c23a2a"); for (let i = 0; i < 10; i++) ln(c, 30 + i * 10, 108, 34 + i * 10, 124, "rgba(120,80,20,0.4)", 1.4); ov(c, 66, 76, 14, 8, "rgba(255,255,255,0.3)", -0.5); },
  "Le pilon": (c) => { c.fillStyle = "#8a6a44"; c.beginPath(); c.moveTo(36, 78); c.lineTo(124, 78); c.lineTo(110, 142); c.lineTo(50, 142); c.closePath(); c.fill(); ov(c, 80, 78, 44, 10, "#5a4024"); ov(c, 80, 80, 36, 6, "#2a1c10"); rr(c, 72, 8, 16, 86, 6, "#c8a060"); ov(c, 80, 10, 10, 8, "#d8b070"); },
  "Le fourneau à bois": (c) => { rr(c, 34, 80, 92, 60, 8, "#4a4a50"); rc(c, 50, 100, 60, 26, "#1a1a1e"); pl(c, [[56, 126], [66, 90], [76, 120], [88, 84], [100, 126]], "#f08a2a"); pl(c, [[68, 126], [76, 104], [86, 126]], "#ffd21f"); rr(c, 40, 56, 80, 28, 6, "#8a8a92"); ov(c, 80, 56, 40, 8, "#6a6a72"); ln(c, 120, 60, 140, 50, "#4a4a50", 4); rc(c, 38, 140, 8, 12, "#3a3a40"); rc(c, 114, 140, 8, 12, "#3a3a40"); },
  "La savate": (c) => { c.fillStyle = "#3aa0d8"; c.beginPath(); c.ellipse(80, 96, 34, 62, 0.1, 0, 7); c.fill(); ov(c, 80, 96, 28, 54, "#f4f4f4", 0.1); ov(c, 80, 96, 22, 48, "#6ac0e8", 0.1); pl(c, [[70, 60], [90, 60], [82, 92]], "#f26a21"); ln(c, 80, 92, 52, 106, "#f26a21", 6); ln(c, 80, 92, 108, 106, "#f26a21", 6); },
  "Le lit de camp": (c) => { rc(c, 20, 82, 120, 16, "#c8a060"); rc(c, 20, 78, 120, 6, "#8a6a34"); for (const [x1, x2] of [[26, 8], [134, 152]] as const) { ln(c, x1, 96, x2, 148, "#6a4a24", 6); } ln(c, 20, 148, 150, 148, "#6a4a24", 0); ln(c, 26, 96, 134, 146, "#6a4a24", 5); ln(c, 134, 96, 26, 146, "#6a4a24", 5); rr(c, 22, 66, 34, 14, 7, "#f4efe0"); },
  "Le balai coco": (c) => { ln(c, 130, 12, 74, 96, "#8a5a34", 7); for (let i = 0; i < 18; i++) { const a = 0.5 + (i / 17) * 1.2; ln(c, 74, 96, 74 - Math.cos(a) * 36 + (i % 3) * 2, 96 + Math.sin(a) * 56, i % 2 ? "#6a8a2a" : "#4a6a1a", 2.4); } rc(c, 60, 86, 28, 8, "#8a6a34"); },
  "Le petit train": (c) => { rc(c, 24, 70, 78, 50, "#2a2a30"); rc(c, 100, 52, 30, 68, "#c23a2a"); rc(c, 96, 44, 38, 10, "#2a2a30"); rr(c, 38, 36, 18, 36, 4, "#2a2a30"); ov(c, 47, 30, 16, 8, "rgba(230,230,230,0.8)"); ov(c, 58, 18, 12, 6, "rgba(230,230,230,0.6)"); rc(c, 108, 62, 14, 16, "#ffd96a"); for (const x of [40, 66, 114]) { ov(c, x, 128, 16, 16, "#c8a020"); ov(c, x, 128, 8, 8, "#2a2a30"); } rc(c, 20, 118, 116, 6, "#5a5a62"); ov(c, 28, 94, 5, 5, "#ffd21f"); },
  "Le canon du Barachois": (c) => { rc(c, 20, 136, 124, 10, "#8c857c"); c.save(); c.translate(70, 108); c.rotate(-0.28); rr(c, -50, -16, 110, 32, 12, "#2a2a30"); rr(c, 40, -20, 24, 40, 6, "#3a3a44"); ov(c, 62, 0, 7, 12, "#0a0a0e"); rc(c, -44, -12, 70, 4, "rgba(255,255,255,0.2)"); c.restore(); ov(c, 66, 128, 24, 24, "#6a4a2a"); ov(c, 66, 128, 12, 12, "#8a6a3a"); ov(c, 66, 128, 4, 4, "#2a1c10"); ov(c, 112, 134, 14, 14, "#6a4a2a"); },
  "La pierre du chemin": (c) => { pl(c, [[20, 142], [34, 90], [70, 66], [110, 74], [138, 114], [140, 142]], "#6a645e"); pl(c, [[34, 90], [70, 66], [80, 100], [44, 116]], "#8a847c"); pl(c, [[110, 74], [138, 114], [100, 112]], "#524c46"); for (let i = 0; i < 10; i++) ov(c, 40 + bruit(i, 1) * 80, 100 + bruit(i, 2) * 36, 5, 3, "rgba(255,255,255,0.1)"); ov(c, 60, 140, 40, 6, "rgba(0,0,0,0.2)"); },
  "La pirogue": (c) => { c.fillStyle = "#8a5a34"; c.beginPath(); c.moveTo(6, 96); c.quadraticCurveTo(80, 160, 154, 96); c.quadraticCurveTo(80, 108, 6, 96); c.fill(); ov(c, 80, 100, 66, 8, "#5a3a1a"); rc(c, 70, 20, 4, 78, "#6a4a24"); pl(c, [[74, 22], [74, 90], [128, 90]], "#f4efe0"); pl(c, [[70, 28], [70, 90], [30, 90]], "#e8d4a8"); ln(c, 10, 96, 150, 96, "#c23a2a", 3); cv(c, 0, 138, 30, 128, 60, 138, "#3aa0d8", 3); cv(c, 100, 138, 130, 128, 160, 138, "#3aa0d8", 3); },
  "La canne à pêche": (c) => { cv(c, 14, 140, 80, 30, 126, 22, "#8a5a34", 4); cv(c, 126, 22, 140, 60, 126, 100, "#f4f4f4", 1.2); ov(c, 126, 112, 8, 8, "#e5322d"); ov(c, 126, 108, 8, 4, "#fff"); pl(c, [[100, 138], [124, 128], [124, 148]], "#3aa0d8"); ov(c, 80, 140, 28, 12, "#3aa0d8"); pl(c, [[52, 140], [36, 128], [36, 150]], "#3aa0d8"); ov(c, 90, 136, 3, 3, "#fff"); },
  "Le rougail": (c) => { ov(c, 80, 112, 62, 34, "#f4efe0"); ov(c, 80, 106, 56, 28, "#e5322d"); for (let i = 0; i < 14; i++) ov(c, 46 + bruit(i, 1) * 68, 94 + bruit(i, 2) * 24, 6, 4, i % 3 ? "#c23a2a" : "#f08a2a"); for (let i = 0; i < 6; i++) ov(c, 52 + i * 11, 100 + (i % 2) * 8, 3, 2, "#4aa040"); rr(c, 60, 138, 40, 8, 4, "#d8d0c0"); },
  "Le cari": (c) => { rr(c, 26, 76, 108, 62, 18, "#3a3a40"); rc(c, 22, 72, 116, 10, "#2a2a30"); ov(c, 80, 76, 52, 12, "#e08a1a"); ov(c, 80, 74, 44, 8, "#f0a830"); for (let i = 0; i < 8; i++) ov(c, 50 + i * 8, 74 + (i % 2) * 3, 4, 3, i % 2 ? "#a04a1a" : "#e5322d"); ov(c, 30, 98, 8, 8, "#5a5a62"); ov(c, 130, 98, 8, 8, "#5a5a62"); ln(c, 110, 40, 90, 70, "#c8a060", 5); ov(c, 62, 56, 10, 14, "rgba(240,240,240,0.5)"); ov(c, 74, 44, 8, 12, "rgba(240,240,240,0.4)"); },
  "Le riz": (c) => { ov(c, 80, 112, 60, 36, "#8a6a44"); ov(c, 80, 104, 54, 28, "#f4efe0"); ov(c, 80, 84, 48, 22, "#fffdf6"); for (let i = 0; i < 34; i++) ov(c, 40 + bruit(i, 1) * 80, 74 + bruit(i, 2) * 26, 4, 1.8, "#fff", bruit(i, 3) * 3); ln(c, 100, 60, 136, 22, "#c8a060", 3); ln(c, 108, 62, 144, 30, "#c8a060", 3); },
  "Le maïs": (c) => { ov(c, 80, 84, 26, 66, "#ffd21f", 0.1); for (let r = 0; r < 12; r++) for (let q = 0; q < 4; q++) ov(c, 68 + q * 8, 34 + r * 9, 3.6, 4, "#f4b810"); for (const s of [-1, 1]) pl(c, [[80, 150], [80 + s * 44, 70], [80 + s * 8, 24], [80 + s * 22, 100]], s < 0 ? "#6ac04a" : "#4aa040"); },
  "Le bouchon": (c) => { ov(c, 80, 106, 54, 38, "#f8f2e4"); ov(c, 80, 84, 36, 22, "#f8f2e4"); for (let i = 0; i < 6; i++) { const a = Math.PI + i * 0.6 - 1.2; ln(c, 80, 68, 80 + Math.cos(a) * 20, 68 - Math.sin(a) * 20 + 10, "#e0d4b8", 2.4); } ov(c, 62, 96, 14, 8, "rgba(255,255,255,0.7)", -0.4); rr(c, 40, 142, 80, 8, 4, "#4aa040"); ov(c, 80, 146, 40, 6, "#6ac04a"); },
  "Le gâteau patate": (c) => { c.fillStyle = "#d8a050"; c.beginPath(); c.moveTo(80, 112); c.arc(80, 112, 62, -2.4, -0.7); c.closePath(); c.fill(); ov(c, 80, 124, 62, 22, "#a8682a"); ov(c, 80, 112, 62, 24, "#d8a050"); ov(c, 80, 110, 52, 18, "#e8b868"); for (let i = 0; i < 12; i++) ov(c, 38 + i * 7, 104 + (i % 3) * 5, 2, 2, "#8a5a24"); ov(c, 80, 112, 8, 4, "#a8682a"); },
  "Le jus de canne": (c) => { c.fillStyle = "rgba(190,230,150,0.95)"; c.beginPath(); c.moveTo(44, 56); c.lineTo(116, 56); c.lineTo(106, 148); c.lineTo(54, 148); c.closePath(); c.fill(); rc(c, 44, 52, 72, 6, "rgba(255,255,255,0.7)"); ov(c, 62, 96, 6, 34, "rgba(255,255,255,0.4)", 0.1); ln(c, 96, 10, 82, 120, "#e8527a", 6); ln(c, 112, 140, 140, 60, "#9ab84a", 8); for (let i = 0; i < 3; i++) rc(c, 126 + i * 5, 80 - i * 10, 10, 3, "#5a7a2a"); },
};

// ------------------------------------------------------------------ lieux
const ciel = (c: C, h: number, a: string, b: string) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, S, h); };
const mer = (c: C, y: number) => { const g = c.createLinearGradient(0, y, 0, S); g.addColorStop(0, "#3aa0d8"); g.addColorStop(1, "#1a6aa8"); c.fillStyle = g; c.fillRect(0, y, S, S - y); for (let i = 0; i < 6; i++) ln(c, 10 + i * 24, y + 14 + (i % 3) * 14, 28 + i * 24, y + 14 + (i % 3) * 14, "rgba(255,255,255,0.4)", 2); };
function volcan(c: C, enneige = false) { ciel(c, 110, enneige ? "#7aa8d8" : "#f4b878", enneige ? "#e8f0f8" : "#ffe0b0"); pl(c, [[0, 130], [50, 76], [70, 70], [90, 70], [110, 76], [160, 130]], enneige ? "#6a7a8a" : "#4a3a40"); if (!enneige) { pl(c, [[70, 70], [90, 70], [96, 82], [80, 76], [64, 82]], "#f06a21"); cv(c, 80, 76, 76, 100, 70, 130, "#f06a21", 4); cv(c, 84, 78, 92, 104, 100, 130, "#e5322d", 3); for (let i = 0; i < 4; i++) ov(c, 80 + i * 6, 56 - i * 12, 12 + i * 4, 10 + i * 3, `rgba(80,70,70,${0.5 - i * 0.1})`); } else { pl(c, [[56, 90], [70, 70], [90, 70], [104, 90], [90, 84], [80, 92], [70, 84]], "#fff"); ov(c, 120, 50, 20, 8, "rgba(255,255,255,0.8)"); } rc(c, 0, 128, S, 32, enneige ? "#4a8a50" : "#2a2a30"); }
function cirque(c: C, cascade = false, village = true) { ciel(c, 60, "#7ab4e0", "#d8ecf4"); pl(c, [[0, 40], [30, 20], [60, 44], [90, 14], [130, 40], [160, 24], [160, 100], [0, 100]], "#3a7a4a"); pl(c, [[0, 70], [40, 50], [80, 78], [120, 48], [160, 72], [160, 160], [0, 160]], "#2f8a40"); ov(c, 80, 130, 70, 24, "#4aa850"); if (cascade) { rc(c, 74, 40, 8, 66, "rgba(235,248,255,0.9)"); ov(c, 78, 108, 16, 7, "rgba(235,248,255,0.8)"); } if (village) for (const [x, y] of [[52, 130], [72, 138], [96, 128], [112, 138]]) { rc(c, x, y, 12, 8, "#f4ead8"); pl(c, [[x - 2, y], [x + 6, y - 6], [x + 14, y]], "#c23a2a"); } }
function plage(c: C, noir = false) { ciel(c, 70, "#6ac0f0", "#e8f6fa"); mer(c, 60); ov(c, 80, 150, 110, 52, noir ? "#3a3a40" : "#f0e0b0"); for (let i = 0; i < 20; i++) ov(c, 20 + bruit(i, 1) * 120, 108 + bruit(i, 2) * 44, 2, 1.4, noir ? "#6a6a72" : "#d8c890"); cv(c, 40, 140, 36, 96, 56, 76, "#7a5a3a", 5); for (let i = 0; i < 6; i++) { const a = -Math.PI + (i / 5) * Math.PI; cv(c, 56, 76, 56 + Math.cos(a) * 14, 70 + Math.sin(a) * 14, 56 + Math.cos(a) * 30, 80 + Math.sin(a) * 12 + 8, VERT, 3); } ov(c, 130, 24, 14, 14, "#ffe46a"); }
function souffleur(c: C) { ciel(c, 70, "#7ab4e0", "#d8ecf4"); mer(c, 56); pl(c, [[0, 160], [0, 110], [40, 100], [70, 118], [110, 104], [160, 112], [160, 160]], "#2a2a30"); for (let i = 0; i < 12; i++) ov(c, 80 + (bruit(i, 1) - 0.5) * 20, 100 - i * 6, 4 + i * 0.6, 8, "rgba(240,250,255,0.8)"); cv(c, 74, 100, 50, 60, 20, 80, "rgba(240,250,255,0.7)", 3); cv(c, 86, 100, 110, 60, 140, 80, "rgba(240,250,255,0.7)", 3); }
function brule(c: C) { ciel(c, 60, "#f4a878", "#ffd8a0"); pl(c, [[0, 60], [50, 30], [90, 52], [160, 28], [160, 160], [0, 160]], "#6a4a40"); rc(c, 0, 80, S, 80, "#2a2a30"); for (let i = 0; i < 7; i++) cv(c, 10 + i * 24, 160, 20 + i * 24, 120, 40 + i * 20, 84, "#f06a21", 2.4); for (let i = 0; i < 12; i++) ov(c, 10 + bruit(i, 2) * 140, 90 + bruit(i, 3) * 60, 7, 3, "#3a3a42"); }
function niagara(c: C) { ciel(c, 40, "#7ab4e0", "#d8ecf4"); rc(c, 0, 30, S, 130, "#3a7a4a"); pl(c, [[0, 30], [28, 56], [28, 160], [0, 160]], "#2f6a3a"); pl(c, [[160, 30], [132, 56], [132, 160], [160, 160]], "#2f6a3a"); for (let i = 0; i < 4; i++) rc(c, 44 + i * 18, 38, 12, 100, "rgba(235,248,255,0.92)"); ov(c, 80, 140, 54, 14, "rgba(235,248,255,0.85)"); for (let i = 0; i < 5; i++) ov(c, 50 + i * 15, 130 - (i % 2) * 6, 8, 8, "rgba(255,255,255,0.7)"); ov(c, 80, 156, 70, 10, "#3aa0d8"); }
function foret(c: C) { ciel(c, 80, "#a8c8b8", "#d8e8dc"); for (let i = 0; i < 7; i++) { const x = 16 + i * 22, h = 70 + (i % 3) * 22; rc(c, x - 3, 160 - h, 6, h, "#5a4a3a"); ov(c, x, 160 - h, 20, 24, i % 2 ? "#2f7a3a" : "#3f8a48"); } for (let i = 0; i < 5; i++) { const x = 20 + i * 32; for (let k = 0; k < 5; k++) { const a = -Math.PI + (k / 4) * Math.PI; cv(c, x, 156, x + Math.cos(a) * 12, 146 + Math.sin(a) * 12, x + Math.cos(a) * 24, 152 + Math.sin(a) * 8 + 6, "#4aa050", 2.4); } } ov(c, 80, 40, 60, 12, "rgba(255,255,255,0.45)"); }
function maido(c: C) { ciel(c, 90, "#f4b878", "#ffe8c0"); pl(c, [[0, 90], [40, 70], [80, 94], [120, 68], [160, 90], [160, 160], [0, 160]], "#6a8a7a"); pl(c, [[0, 120], [60, 100], [100, 124], [160, 106], [160, 160], [0, 160]], "#4a7a5a"); rc(c, 0, 128, S, 32, "#7a6a58"); for (let i = 0; i < 8; i++) { rc(c, 8 + i * 20, 112, 4, 20, "#8a5a34"); } rc(c, 6, 112, 148, 4, "#8a5a34"); rc(c, 6, 122, 148, 3, "#8a5a34"); ov(c, 80, 60, 70, 12, "rgba(255,255,255,0.6)"); }
function plage_hermitage(c: C) { plage(c, false); }
function batiment(c: C, genre: GenreBat, v: number) { const b = batimentSprite(genre, v); const k = Math.min(150 / b.w, 140 / (b.h - 20)); c.drawImage(b.cv, 80 - (b.w * k) / 2, 82 - ((b.h - 28) * k) / 2 - 8, b.w * k, b.h * k); }
const LIEUX: Record<string, (c: C) => void> = {
  "Le Piton de la Fournaise": (c) => volcan(c), "Le Piton des Neiges": (c) => volcan(c, true), "Le cirque de Mafate": (c) => cirque(c, false, true), "Le cirque de Salazie": (c) => cirque(c, true, true), "Le cirque de Cilaos": (c) => cirque(c, false, true), "Le Maïdo": maido,
  "Le Souffleur": souffleur, "La plage de l'Hermitage": plage_hermitage, "Le Grand Brûlé": brule, "La cascade Niagara": niagara, "Le sable noir d'Étang-Salé": (c) => plage(c, true), "La forêt de Bélouve": foret,
  "Le Barachois": (c) => { ciel(c, 70, "#6ac0f0", "#e8f6fa"); mer(c, 64); rc(c, 0, 108, S, 52, "#8c857c"); for (let i = 0; i < 9; i++) ln(c, i * 20, 108, i * 20, 160, "rgba(0,0,0,0.18)", 1); OBJETS["Le canon du Barachois"](c); },
};
const BATS: Record<string, [GenreBat, number]> = { "La kaz lontan": ["kaz", 3], "La varangue": ["kaz", 0], "Le lambrequin": ["kaz", 1], "La case pavillon": ["pavillon", 0], "Le guétali": ["pavillon", 1], "La mosquée Noor-e-Islam": ["mosquee", 0], "Notre-Dame-de-la-Délivrance": ["eglise", 0], "Notre-Dame-des-Laves": ["eglise", 1], "Le temple tamoul": ["tamoul", 0], "La pagode chinoise": ["pagode", 0] };

// ------------------------------------------------------------------ insectes, reptiles : tables
const INSECTES: Record<string, string> = { "La coccinelle": "coccinelle", "Le scarabée": "scarabee", "La fourmi": "fourmi", "Le criquet": "criquet", "La mouche": "mouche", "Le moustique": "moustique", "La cétoine": "cetoine", "L'araignée": "araignee", "Le cafard": "cafard", "La guêpe jaune": "guepe", "La luciole": "luciole", "La chenille": "chenille", "La libellule": "libellule", "L'abeille péi": "guepe" };
const SPECIAL: Record<string, (c: C) => void> = {
  "Le gecko vert de Bourbon": (c) => reptile(c, "gecko", "#5ab04a", "#e5322d"), "Le caméléon panthère": (c) => reptile(c, "cameleon", "#4aa8a0", "#f26a21"), "Le lézard vert": (c) => reptile(c, "lezard", "#6ac040", "#2f7a30"), "Le margouillat": (c) => reptile(c, "margouillat", "#a8987a", "#6a5a44"),
  "L'escargot géant": escargot, "La grenouille": grenouille, "Le ver à soie": versSoie,
};

const CACHE = new Map<string, HTMLCanvasElement | null>();
/** Dessin (160 x 160, fond transparent) de la fiche demandée, ou null si aucune famille ne convient. Mis en cache. */
export function dessinFiche(nom: string, cat: string): HTMLCanvasElement | null {
  if (CACHE.has(nom)) return CACHE.get(nom) as HTMLCanvasElement | null;
  if (typeof document === "undefined") return null;
  const cv0 = document.createElement("canvas"); cv0.width = S; cv0.height = S; const c = cv0.getContext("2d") as C;
  let ok = true;
  try {
    if (nom in FLEURS) FLEURS[nom](c); else if (nom in ARBRES) ARBRES[nom](c); else if (nom in PLANTES) PLANTES[nom](c); else if (nom in FRUITS) FRUITS[nom](c);
    else if (nom in OISEAUX) oiseau(c, OISEAUX[nom]); else if (nom in ANIMAUX) quadrupede(c, ANIMAUX[nom]); else if (nom in SPECIAL) SPECIAL[nom](c); else if (nom in INSECTES) insecte(c, INSECTES[nom]);
    else if (nom in MER) MER[nom](c); else if (nom in OBJETS) OBJETS[nom](c); else if (nom in BATS) batiment(c, BATS[nom][0], BATS[nom][1]);
    else if (nom in LIEUX) { c.save(); c.beginPath(); c.roundRect(4, 4, S - 8, S - 8, 18); c.clip(); LIEUX[nom](c); c.restore(); } else ok = false;
  } catch { ok = false; }
  void cat;
  CACHE.set(nom, ok ? cv0 : null); return ok ? cv0 : null;
}
/** Tous les noms que ce module sait dessiner (pour les contrôles). */
export const NOMS_DESSINES = [...Object.keys(FLEURS), ...Object.keys(ARBRES), ...Object.keys(PLANTES), ...Object.keys(FRUITS), ...Object.keys(OISEAUX), ...Object.keys(ANIMAUX), ...Object.keys(SPECIAL), ...Object.keys(INSECTES), ...Object.keys(MER), ...Object.keys(OBJETS), ...Object.keys(BATS), ...Object.keys(LIEUX)];
