// Dessins du potager péi : chaque légume a sa vraie silhouette à quatre stades, un décor réunionnais vivant
// (kaz créole, flamboyant, cocotiers, champs, rayons de soleil), des papillons, des pucerons et une coccinelle.
// Les animaux, les arbres et la kaz sont des images tirées des modèles du Directeur (potager-photos.ts) ; le dessin d'avant reste en secours.
import { montagnes } from "./action-pei";

import { photoAbeille, photoCoccinelle, photoDecor, photoMerle, photoPucerons, photoVer } from "./potager-photos";
import { horizonFond, photoFond } from "./potager-fond";

function mix(a: string, b: string, t: number) {
  const f = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = f(a), y = f(b), u = Math.max(0, Math.min(1, t));
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * u).toString(16).padStart(2, "0")).join("");
}
const bruit = (i: number, g: number) => { const s = Math.sin(i * 127.1 + g * 311.7) * 43758.5453; return s - Math.floor(s); };

/** Une feuille pointue qui part de (x, y) dans la direction ang ; la nervure centrale est plus claire. */
function feuille(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, wid: number, ang: number, c1: string, c2: string) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.fillStyle = c1; ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.45, -wid, len, 0); ctx.quadraticCurveTo(len * 0.45, wid, 0, 0); ctx.fill();
  ctx.strokeStyle = c2; ctx.lineWidth = Math.max(1, wid * 0.16); ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(len * 0.06, 0); ctx.lineTo(len * 0.9, 0); ctx.stroke();
  ctx.restore();
}
/** Feuille en cœur (patate douce, chouchou, songe) : la pointe est du côté de ang. */
function coeur(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, ang: number, c1: string, c2: string) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.fillStyle = c1; ctx.beginPath(); ctx.moveTo(r * 1.15, 0);
  ctx.bezierCurveTo(r * 0.7, -r * 0.95, -r * 0.55, -r * 0.95, -r * 0.5, -r * 0.1);
  ctx.quadraticCurveTo(-r * 0.4, 0, -r * 0.5, r * 0.1);
  ctx.bezierCurveTo(-r * 0.55, r * 0.95, r * 0.7, r * 0.95, r * 1.15, 0); ctx.fill();
  ctx.strokeStyle = c2; ctx.lineWidth = Math.max(1, r * 0.1); ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-r * 0.3, 0); ctx.lineTo(r * 0.95, 0); ctx.moveTo(r * 0.2, 0); ctx.lineTo(r * 0.5, -r * 0.4); ctx.moveTo(r * 0.2, 0); ctx.lineTo(r * 0.5, r * 0.4); ctx.stroke();
  ctx.restore();
}
function rond(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, c: string, lueur = true) {
  ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  if (lueur) { ctx.fillStyle = "rgba(255,255,255,0.5)"; ctx.beginPath(); ctx.ellipse(x - r * 0.32, y - r * 0.34, r * 0.3, r * 0.2, -0.6, 0, 7); ctx.fill(); }
}

export type OptPlante = { sec: boolean; vent: number; fleur: boolean };

/**
 * Dessine la plante d'une culture. s : taille de la case, a : avancement de 0 à 1 (1 = mûr), pied : ordonnée du sol.
 * Quatre stades : jeune pousse, feuillage, fleur ou formation du fruit, fruit mûr. La plante reste dans sa case.
 */
export function dessinCulture(ctx: CanvasRenderingContext2D, id: string, cx: number, pied: number, s: number, a: number, t: number, o: OptPlante) {
  const v1 = o.sec ? "#8a9a4a" : "#3e9a38", v2 = o.sec ? "#a9b565" : "#6ccf5c", v3 = o.sec ? "#6f7d3a" : "#2f7a2e";
  const sw = (Math.sin(t * 2 + cx * 0.05) * 0.012 + Math.sin(t * 5.3 + cx * 0.11) * 0.01 * o.vent * 3) * s * (1 + o.vent * 2.2);
  const pen = o.sec ? s * 0.05 : 0, mur = a >= 1, g = 0.2 + 0.8 * a;
  ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
  switch (id) {
    case "carotte": {
      const n = 3 + Math.floor(a * 5), H = s * (0.14 + 0.3 * a);
      if (a > 0.5) { const r = s * (0.035 + 0.06 * (a - 0.5) * 2); ctx.fillStyle = "#ff8a1f"; ctx.beginPath(); ctx.ellipse(cx, pied + s * 0.005, r * 1.4, r * 0.8, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,0.3)"; ctx.beginPath(); ctx.ellipse(cx - r * 0.4, pied - r * 0.2, r * 0.4, r * 0.18, 0, 0, 7); ctx.fill(); }
      for (let i = 0; i < n; i++) {
        const u = n > 1 ? i / (n - 1) - 0.5 : 0, ang = -Math.PI / 2 + u * 1.5 + (sw / s) * (1 + Math.abs(u)), tx = cx + Math.cos(ang) * H, ty = pied - s * 0.01 + Math.sin(ang) * H;
        ctx.strokeStyle = i % 2 ? v1 : v3; ctx.lineWidth = Math.max(1.4, s * 0.016); ctx.beginPath(); ctx.moveTo(cx + u * s * 0.03, pied); ctx.lineTo(tx, ty); ctx.stroke();
        for (let k = 1; k <= 4; k++) { const f = k / 4.4, px = cx + Math.cos(ang) * H * f, py = pied + Math.sin(ang) * H * f, L = s * 0.045 * (1.15 - f * 0.4); feuille(ctx, px, py, L, L * 0.34, ang - 0.9, i % 2 ? v2 : v1, v2); feuille(ctx, px, py, L, L * 0.34, ang + 0.9, i % 2 ? v1 : v2, v2); }
      }
      break;
    }
    case "tomate": {
      const H = s * (0.14 + 0.36 * a), top = pied - H, x = cx + sw + pen;
      ctx.strokeStyle = "#a47a44"; ctx.lineWidth = Math.max(1.5, s * 0.016); ctx.beginPath(); ctx.moveTo(cx + s * 0.08, pied + s * 0.01); ctx.lineTo(cx + s * 0.08 + sw * 0.3, top - s * 0.03); ctx.stroke();   // le tuteur
      ctx.strokeStyle = v3; ctx.lineWidth = Math.max(2, s * 0.03); ctx.beginPath(); ctx.moveTo(cx, pied); ctx.quadraticCurveTo(cx + sw * 0.5 + pen * 0.4, pied - H * 0.5, x, top); ctx.stroke();
      const nb = 2 + Math.floor(a * 5);
      for (let i = 0; i < nb; i++) { const f = (i + 0.6) / (nb + 0.4), py = pied - H * f, px = cx + (x - cx) * f, d = i % 2 ? 1 : -1, L = s * (0.07 + 0.03 * a); feuille(ctx, px, py, L, L * 0.4, d > 0 ? -0.5 + Math.sin(t * 2.4 + i) * 0.1 * (1 + o.vent * 3) : Math.PI + 0.5 - Math.sin(t * 2.4 + i) * 0.1 * (1 + o.vent * 3), i % 2 ? v1 : v2, v2); }
      if (a > 0.36 && a < 0.62) { const pr = s * 0.026; ctx.fillStyle = "#ffe14a"; for (let p = 0; p < 5; p++) { const an = (p / 5) * 6.283 + t * 0.4; ctx.beginPath(); ctx.arc(x + Math.cos(an) * pr * 1.3, top + Math.sin(an) * pr * 1.3, pr * 0.8, 0, 7); ctx.fill(); } ctx.fillStyle = "#f2a31b"; ctx.beginPath(); ctx.arc(x, top, pr * 0.6, 0, 7); ctx.fill(); }
      if (a >= 0.6) { const m = Math.min(1, (a - 0.6) / 0.4), r = s * (0.035 + 0.04 * m), col = m < 0.5 ? mix("#6fbf4a", "#f0b030", m * 2) : mix("#f0b030", "#e63a2e", (m - 0.5) * 2); for (const [dx, f] of [[-1, 0.5], [1, 0.72], [-0.6, 0.9]] as const) { const px = cx + (x - cx) * f + dx * s * 0.08, py = pied - H * f + r * 1.1; ctx.strokeStyle = v3; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx + (x - cx) * f, pied - H * f); ctx.lineTo(px, py - r); ctx.stroke(); rond(ctx, px, py, r, col); ctx.fillStyle = v3; ctx.beginPath(); ctx.arc(px, py - r * 0.9, r * 0.32, 0, 7); ctx.fill(); } }
      break;
    }
    case "brede": {
      const n = 5 + Math.floor(a * 4), L = s * (0.1 + 0.2 * g);
      for (let i = 0; i < n; i++) { const u = i / (n - 1) - 0.5, ang = -Math.PI / 2 + u * 2.3 + (sw / s) * 2; feuille(ctx, cx, pied - s * 0.01, L * (1 - Math.abs(u) * 0.35), L * 0.42, ang, i % 2 ? "#4fae4a" : "#3e9a38", "#a8e88a"); }
      if (a > 0.6) { ctx.fillStyle = "#ffd23f"; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(cx + (i - 1) * s * 0.05, pied - L * 0.9 + Math.abs(i - 1) * 3, s * 0.016, 0, 7); ctx.fill(); } }
      break;
    }
    case "chou": {
      const L = s * (0.12 + 0.2 * g);
      for (let i = 0; i < 5; i++) { const u = i / 4 - 0.5; feuille(ctx, cx, pied - s * 0.02, L * 1.05, L * 0.55, -Math.PI / 2 + u * 2.4 + sw / s, mix("#5fa88a", "#3f8a70", i % 2 * 0.5), "#c8f0d0"); }
      const r = s * (0.05 + 0.12 * Math.max(0, a - 0.2));
      if (a > 0.25) { rond(ctx, cx + sw * 0.4, pied - r * 0.85, r, mix("#8fd08a", "#bfe8a0", a)); ctx.strokeStyle = "rgba(255,255,255,0.45)"; ctx.lineWidth = Math.max(1, s * 0.012); ctx.beginPath(); ctx.arc(cx + sw * 0.4, pied - r * 0.85, r * 0.65, 3.6, 5.6); ctx.stroke(); ctx.beginPath(); ctx.arc(cx + sw * 0.4, pied - r * 0.85, r * 0.35, 3.6, 5.6); ctx.stroke(); }
      break;
    }
    case "piment": {
      const H = s * (0.14 + 0.34 * a), top = pied - H, x = cx + sw + pen;
      ctx.strokeStyle = "#5a7a2e"; ctx.lineWidth = Math.max(2, s * 0.026); ctx.beginPath(); ctx.moveTo(cx, pied); ctx.quadraticCurveTo(cx + sw * 0.5, pied - H * 0.5, x, top); ctx.stroke();
      const nb = 3 + Math.floor(a * 6);
      for (let i = 0; i < nb; i++) { const f = (i + 0.5) / nb, py = pied - H * f, px = cx + (x - cx) * f, d = i % 2 ? 1 : -1, L = s * 0.06; feuille(ctx, px, py, L, L * 0.34, d > 0 ? -0.6 + Math.sin(t * 3 + i) * 0.08 * (1 + o.vent * 3) : Math.PI + 0.6, i % 2 ? v1 : v2, v2); }
      if (a > 0.4 && a < 0.62) { ctx.fillStyle = "#fff"; for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.arc(x + (i ? 6 : -6) * s / 100, top + i * s * 0.06, s * 0.016, 0, 7); ctx.fill(); } }
      if (a >= 0.6) { const m = Math.min(1, (a - 0.6) / 0.4), col = m < 0.5 ? mix("#4caf3d", "#f0a020", m * 2) : mix("#f0a020", "#e12a1a", (m - 0.5) * 2); for (const [dx, f] of [[-1, 0.62], [1, 0.8], [-0.4, 0.45]] as const) { const px = cx + (x - cx) * f + dx * s * 0.04, py = pied - H * f; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(px - s * 0.014, py); ctx.quadraticCurveTo(px - s * 0.02, py + s * 0.07, px + dx * s * 0.005, py + s * 0.11 * (0.6 + 0.4 * m)); ctx.quadraticCurveTo(px + s * 0.026, py + s * 0.05, px + s * 0.014, py); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,0.4)"; ctx.fillRect(px - s * 0.008, py + s * 0.01, s * 0.006, s * 0.04); } }
      break;
    }
    case "chouchou": {
      const H = s * (0.2 + 0.3 * a), top = pied - H;
      ctx.strokeStyle = "#a47a44"; ctx.lineWidth = Math.max(1.6, s * 0.018);   // la petite treille
      ctx.beginPath(); ctx.moveTo(cx - s * 0.17, pied + s * 0.01); ctx.lineTo(cx - s * 0.17, top); ctx.moveTo(cx + s * 0.17, pied + s * 0.01); ctx.lineTo(cx + s * 0.17, top); ctx.moveTo(cx - s * 0.2, top); ctx.lineTo(cx + s * 0.2, top); ctx.stroke();
      ctx.strokeStyle = v3; ctx.lineWidth = Math.max(1.4, s * 0.016); ctx.beginPath(); ctx.moveTo(cx, pied);
      const pts = 6 + Math.floor(a * 6); for (let i = 1; i <= pts; i++) { const f = i / pts; ctx.lineTo(cx + Math.sin(f * 9 + t * 0.4) * s * 0.13 * f + sw * f, pied - H * f); } ctx.stroke();
      const nb = 2 + Math.floor(a * 5); for (let i = 0; i < nb; i++) { const f = (i + 0.7) / (nb + 0.5), px = cx + Math.sin(f * 9) * s * 0.13 * f + sw * f, py = pied - H * f; coeur(ctx, px + (i % 2 ? 1 : -1) * s * 0.045, py, s * 0.045, i % 2 ? 0.3 : Math.PI - 0.3, i % 2 ? v1 : v2, v2); }
      if (a > 0.4 && a < 0.62) { ctx.fillStyle = "#fff6c0"; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(cx + (i - 1) * s * 0.09, top + s * 0.04, s * 0.014, 0, 7); ctx.fill(); } }
      if (a >= 0.6) { const m = Math.min(1, (a - 0.6) / 0.4), r = s * (0.03 + 0.05 * m); for (const dx of [-0.1, 0.07]) { const px = cx + dx * s + sw, py = top + s * 0.03 + r * 1.2; ctx.fillStyle = mix("#a8d88a", "#7cc65a", m); ctx.beginPath(); ctx.ellipse(px, py, r * 0.85, r * 1.2, 0, 0, 7); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.beginPath(); ctx.ellipse(px - r * 0.3, py - r * 0.3, r * 0.22, r * 0.4, 0.3, 0, 7); ctx.fill(); } }
      break;
    }
    case "patate": {
      const n = 2 + Math.floor(a * 4), L = s * (0.06 + 0.06 * g);
      for (let i = 0; i < n; i++) { const d = i % 2 ? 1 : -1, k = Math.floor(i / 2) + 1, px = cx + d * s * 0.06 * k + sw * 0.5, py = pied - s * (0.02 + 0.04 * k) - (Math.sin(t * 2 + i) * 0.4) * (1 + o.vent * 2); ctx.strokeStyle = "#8a4aa0"; ctx.lineWidth = Math.max(1.2, s * 0.012); ctx.beginPath(); ctx.moveTo(cx, pied); ctx.quadraticCurveTo(cx + d * s * 0.03 * k, pied - s * 0.05 * k, px, py); ctx.stroke(); coeur(ctx, px, py, L, d > 0 ? -0.5 : Math.PI + 0.5, i % 2 ? v1 : v2, "#c8a0e0"); }
      if (a > 0.55) { const r = s * (0.03 + 0.04 * (a - 0.55) * 2.2); ctx.fillStyle = "#9a4a8a"; ctx.beginPath(); ctx.ellipse(cx + s * 0.07, pied + s * 0.005, r * 1.5, r * 0.8, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,0.28)"; ctx.beginPath(); ctx.ellipse(cx + s * 0.05, pied - r * 0.3, r * 0.5, r * 0.2, 0, 0, 7); ctx.fill(); }
      break;
    }
    case "ananas": {
      const L = s * (0.12 + 0.2 * g), n = 7 + Math.floor(a * 3);
      for (let i = 0; i < n; i++) { const u = i / (n - 1) - 0.5; feuille(ctx, cx, pied - s * 0.01, L * (1.05 - Math.abs(u) * 0.3), L * 0.14, -Math.PI / 2 + u * 2.2 + sw / s, mix("#4f8f5a", "#3a7a52", i % 2 * 0.6), "#9ad0a0"); }
      if (a > 0.5) {
        const m = Math.min(1, (a - 0.5) / 0.5), r = s * (0.04 + 0.07 * m), fy = pied - r * 1.15;
        ctx.fillStyle = mix("#9ab84a", "#f0a82a", m); ctx.beginPath(); ctx.ellipse(cx + sw * 0.3, fy, r * 0.82, r * 1.12, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = "rgba(120,70,10,0.45)"; ctx.lineWidth = Math.max(1, s * 0.008); ctx.beginPath(); for (let k = -2; k <= 2; k++) { ctx.moveTo(cx + sw * 0.3 + k * r * 0.3, fy - r); ctx.lineTo(cx + sw * 0.3 + k * r * 0.3 - r * 0.5, fy + r * 0.8); ctx.moveTo(cx + sw * 0.3 + k * r * 0.3, fy - r); ctx.lineTo(cx + sw * 0.3 + k * r * 0.3 + r * 0.5, fy + r * 0.8); } ctx.stroke();
        for (let i = -2; i <= 2; i++) feuille(ctx, cx + sw * 0.3 + i * r * 0.14, fy - r * 1.05, r * 0.85, r * 0.15, -Math.PI / 2 + i * 0.28, "#3a8a4a", "#8ad090");
      }
      break;
    }
    case "songe": {
      const n = 2 + Math.floor(a * 2.4), H = s * (0.14 + 0.28 * a);
      for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) - 0.5 : 0, tx = cx + u * s * 0.34 + sw * (1 + Math.abs(u)), ty = pied - H * (0.75 + 0.25 * (1 - Math.abs(u) * 2)), r = s * (0.06 + 0.08 * g);
        ctx.strokeStyle = "#5a9a50"; ctx.lineWidth = Math.max(1.6, s * 0.02); ctx.beginPath(); ctx.moveTo(cx + u * s * 0.04, pied); ctx.quadraticCurveTo(cx + u * s * 0.2, pied - H * 0.5, tx, ty); ctx.stroke();
        coeur(ctx, tx, ty, r, Math.PI / 2 + 0.2 * u, i % 2 ? "#2f8a45" : "#3f9a50", "#b8e8b0"); }
      break;
    }
    case "fraise": {
      const n = 3 + Math.floor(a * 3), L = s * (0.045 + 0.03 * g);
      for (let i = 0; i < n; i++) { const u = i / (n - 1) - 0.5, bx = cx + u * s * 0.22, by = pied - s * (0.05 + 0.03 * g) - Math.abs(u) * s * 0.02 + Math.sin(t * 2 + i) * 0.5 * (1 + o.vent * 2);
        ctx.strokeStyle = v3; ctx.lineWidth = Math.max(1.2, s * 0.012); ctx.beginPath(); ctx.moveTo(cx + u * s * 0.05, pied); ctx.lineTo(bx, by); ctx.stroke();
        for (const d of [-1, 0, 1]) { ctx.fillStyle = i % 2 ? v1 : v2; ctx.beginPath(); ctx.ellipse(bx + d * L * 0.85, by - Math.abs(d) * -L * 0.1 - (d === 0 ? L * 0.6 : 0), L * 0.62, L * 0.46, d * 0.5, 0, 7); ctx.fill(); } }
      if (a > 0.38 && a < 0.62) { ctx.fillStyle = "#fff"; for (let i = 0; i < 3; i++) { const px = cx + (i - 1) * s * 0.1, py = pied - s * 0.1 - (i % 2) * s * 0.03; for (let p = 0; p < 5; p++) { const an = (p / 5) * 6.283; ctx.beginPath(); ctx.arc(px + Math.cos(an) * s * 0.014, py + Math.sin(an) * s * 0.014, s * 0.01, 0, 7); ctx.fill(); } ctx.fillStyle = "#f2c31b"; ctx.beginPath(); ctx.arc(px, py, s * 0.007, 0, 7); ctx.fill(); ctx.fillStyle = "#fff"; } }
      if (a >= 0.6) { const m = Math.min(1, (a - 0.6) / 0.4), r = s * (0.03 + 0.035 * m), col = mix("#c9e08a", "#e0183a", m); for (const [dx, dy] of [[-0.12, 0.0], [0.04, 0.03], [0.14, -0.005]] as const) { const px = cx + dx * s, py = pied - s * 0.05 + dy * s; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(px, py + r * 1.1); ctx.bezierCurveTo(px - r * 1.3, py, px - r * 0.8, py - r * 1.1, px, py - r * 0.7); ctx.bezierCurveTo(px + r * 0.8, py - r * 1.1, px + r * 1.3, py, px, py + r * 1.1); ctx.fill(); ctx.fillStyle = "rgba(255,240,170,0.9)"; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(px + (k % 2 ? 0.4 : -0.4) * r, py + (k - 1.5) * r * 0.3, r * 0.08, 0, 7); ctx.fill(); } ctx.fillStyle = v3; ctx.beginPath(); ctx.arc(px, py - r * 0.75, r * 0.32, 0, 7); ctx.fill(); } }
      break;
    }
    default: {
      ctx.strokeStyle = v3; ctx.lineWidth = Math.max(2, s * 0.04); ctx.beginPath(); ctx.moveTo(cx, pied); ctx.lineTo(cx + sw, pied - s * 0.4 * g); ctx.stroke();
    }
  }
  void mur;
  ctx.restore();
}

/** Étoile à cinq branches : la marque du soin parfait sur un légume mûr. */
export function etoile5(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
  ctx.closePath(); ctx.fill();
}

// ---------------------------------------------------------------------------------------------------------------------
// Le décor : ciel, rayons, montagnes, kaz créole, champs, flamboyant, cocotiers, bananiers
// ---------------------------------------------------------------------------------------------------------------------
function kaz(ctx: CanvasRenderingContext2D, x: number, y: number, u: number, nuit: number, t: number) {
  if (photoDecor(ctx, "kaz", x, y, u * 4.4, t, 0, nuit)) return;
  // petite kaz créole : murs clairs, toit de tôle rouge à quatre pans, varangue, cheminée qui fume
  ctx.save(); ctx.translate(x, y);
  const sombre = (c: string) => mix(c, "#2a2a4a", nuit * 0.55);
  ctx.fillStyle = sombre("#f4e6c8"); ctx.fillRect(-u * 1.1, -u * 0.8, u * 2.2, u * 0.8);
  ctx.fillStyle = sombre("#c94a2e"); ctx.beginPath(); ctx.moveTo(-u * 1.4, -u * 0.78); ctx.lineTo(-u * 0.7, -u * 1.55); ctx.lineTo(u * 0.7, -u * 1.55); ctx.lineTo(u * 1.4, -u * 0.78); ctx.closePath(); ctx.fill();
  ctx.fillStyle = sombre("#a63a22"); ctx.fillRect(-u * 1.4, -u * 0.8, u * 2.8, u * 0.1);
  ctx.fillStyle = sombre("#7a4a2a"); ctx.fillRect(-u * 0.22, -u * 0.55, u * 0.44, u * 0.55);
  for (const d of [-0.72, 0.72]) { ctx.fillStyle = nuit > 0.2 ? "#ffd27a" : sombre("#8ac4e0"); ctx.fillRect(u * d - u * 0.18, -u * 0.6, u * 0.36, u * 0.3); ctx.fillStyle = sombre("#2e7a46"); ctx.fillRect(u * d - u * 0.22, -u * 0.62, u * 0.06, u * 0.34); ctx.fillRect(u * d + u * 0.16, -u * 0.62, u * 0.06, u * 0.34); }
  ctx.fillStyle = sombre("#d8c8a4"); ctx.fillRect(-u * 1.25, -u * 0.06, u * 2.5, u * 0.06);
  ctx.fillStyle = sombre("#8a4a3a"); ctx.fillRect(u * 0.8, -u * 1.9, u * 0.18, u * 0.6);
  ctx.fillStyle = `rgba(235,235,240,${0.35 * (1 - nuit * 0.5)})`;
  for (let i = 0; i < 3; i++) { const f = (t * 0.25 + i / 3) % 1; ctx.beginPath(); ctx.arc(u * 0.9 + Math.sin(f * 6 + i) * u * 0.18, -u * 1.95 - f * u * 1.4, u * (0.12 + f * 0.2), 0, 7); ctx.fill(); }
  ctx.restore();
}
function palmier(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, t: number, vent: number, c: string, sens: number, nuit = 0) {
  if (photoDecor(ctx, "cocotier", x + sens * h * 0.1, y, h * 1.75, t, vent, nuit, sens)) return;
  const pench = sens * h * 0.16 + Math.sin(t * 0.7 + x) * h * (0.015 + vent * 0.05), hx = x + pench, hy = y - h;
  ctx.strokeStyle = c; ctx.lineWidth = Math.max(3, h * 0.05); ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + pench * 0.2, y - h * 0.55, hx, hy); ctx.stroke();
  ctx.lineWidth = Math.max(2, h * 0.03);
  for (let i = 0; i < 8; i++) { const an = -Math.PI / 2 + (i - 3.5) * 0.46 + Math.sin(t * 1.2 + i + x) * (0.05 + vent * 0.16), l = h * 0.46; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(hx + Math.cos(an) * l * 0.7, hy + Math.sin(an) * l * 0.7 - l * 0.22, hx + Math.cos(an) * l, hy + Math.sin(an) * l + l * 0.3); ctx.stroke(); }
}
function flamboyant(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, t: number, vent: number, nuit: number) {
  if (photoDecor(ctx, "letchi", x, y, h * 1.45, t, vent, nuit)) return;
  // grand arbre à houppe aplatie, couvert de fleurs rouges
  ctx.strokeStyle = mix("#5a3a22", "#1a1a2a", nuit * 0.5); ctx.lineWidth = h * 0.09; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(t * 0.5) * vent * 3, y - h * 0.55); ctx.moveTo(x, y - h * 0.4); ctx.lineTo(x - h * 0.25, y - h * 0.62); ctx.moveTo(x, y - h * 0.4); ctx.lineTo(x + h * 0.28, y - h * 0.66); ctx.stroke();
  const cy = y - h * 0.72;
  for (let i = 0; i < 16; i++) {
    const an = (i / 16) * 6.283, rx = h * (0.42 + 0.12 * bruit(i, 21)), px = x + Math.cos(an) * rx * (0.6 + 0.4 * bruit(i, 22)) + Math.sin(t * 0.8 + i) * vent * 3, py = cy + Math.sin(an) * h * 0.2 * (0.6 + 0.4 * bruit(i, 23)), r = h * (0.17 + 0.07 * bruit(i, 24));
    ctx.fillStyle = mix(i % 3 ? "#2f8a3a" : "#4aa84a", "#12202a", nuit * 0.6); ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill();
  }
  for (let i = 0; i < 26; i++) { const px = x + (bruit(i, 25) - 0.5) * h * 0.95, py = cy + (bruit(i, 26) - 0.55) * h * 0.38; ctx.fillStyle = mix(i % 2 ? "#e63a2e" : "#ff6a3a", "#3a1a2a", nuit * 0.55); ctx.beginPath(); ctx.arc(px, py, h * 0.032, 0, 7); ctx.fill(); }
}
function bananier(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, t: number, vent: number, nuit: number) {
  if (photoDecor(ctx, "bananier", x, y, h * 1.5, t, vent, nuit)) return;
  ctx.strokeStyle = mix("#6a9a3a", "#1a2a2a", nuit * 0.5); ctx.lineWidth = h * 0.07; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h * 0.7); ctx.stroke();
  for (let i = 0; i < 6; i++) { const d = i % 2 ? 1 : -1, an = -Math.PI / 2 + d * (0.55 + i * 0.12) + Math.sin(t * 1.4 + i) * (0.05 + vent * 0.2), l = h * (0.55 - i * 0.025); feuille(ctx, x, y - h * 0.7, l, l * 0.2, an, mix("#4aa83a", "#1a3a2a", nuit * 0.6), mix("#9ad870", "#2a4a3a", nuit * 0.6)); }
  ctx.fillStyle = mix("#7a3a5a", "#2a1a2a", nuit * 0.5); ctx.beginPath(); ctx.ellipse(x + h * 0.06, y - h * 0.62, h * 0.04, h * 0.07, 0.2, 0, 7); ctx.fill();
}

export type ParamDecor = { L: number; H: number; t: number; nuit: number; vent: number; couvert: number; soleil: number };
/**
 * Plan par plan : ciel, soleil et rayons, nuages, Piton des Neiges au loin, champs en rangs, kaz créole, flamboyant,
 * cocotiers et bananiers sur les bords, et un chemin de terre. `soleil` va de 0 (matin) à 1 (fin d'après-midi).
 */
export function dessinDecor(ctx: CanvasRenderingContext2D, p: ParamDecor) {
  const { L, H, t, nuit, vent, couvert, soleil } = p;
  const nt = Math.max(nuit / 0.4, soleil * 0.55), u = Math.min(L, H), paysage = L > H * 1.15, horizon = H * (paysage ? 0.2 : 0.3);
  const vrai = photoFond(ctx, p);   // le vrai paysage ; sinon le dessin d'avant
  if (!vrai) {
  // ciel : bleu du matin, doré en fin de journée, violet la nuit
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, mix(mix("#a6dcff", "#ffc98a", soleil * 0.7), "#4a3f8a", Math.min(1, nuit / 0.4)));
  bg.addColorStop(0.32, mix(mix("#eaf6d0", "#ffd9a0", soleil * 0.7), "#f6b47a", Math.min(1, nuit / 0.4)));
  bg.addColorStop(1, mix(mix("#6fb458", "#7aa850", soleil * 0.5), "#3d7a42", Math.min(1, nuit / 0.4)));
  ctx.fillStyle = bg; ctx.fillRect(0, -80, L, H + 80);   // le ciel monte jusque sous le bandeau du score
  // soleil : il monte puis descend sur un arc, ses rayons tournent doucement
  {
    const arc = 0.12 + soleil * 0.5, sx = L * (0.86 - soleil * 0.18), sy = H * (0.07 + 0.2 * Math.pow(Math.abs(soleil - 0.25) * 1.3, 1.4) + nt * 0.1), sr = u * 0.045;
    const col = mix("#fff2a8", "#ff9a55", Math.min(1, nt)), cl = 1 - couvert * 0.8;
    const halo = ctx.createRadialGradient(sx, sy, sr * 0.5, sx, sy, sr * 3.4); halo.addColorStop(0, `rgba(255,240,170,${0.6 * cl})`); halo.addColorStop(1, "rgba(255,240,170,0)");
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(sx, sy, sr * 3.4, 0, 7); ctx.fill();
    ctx.globalAlpha = cl;
    ctx.strokeStyle = "rgba(255,244,180,0.45)"; ctx.lineWidth = Math.max(2, sr * 0.18); ctx.lineCap = "round";
    for (let r = 0; r < 12; r++) { const an = r * 0.5236 + t * 0.15, a1 = sr * 1.35, a2 = sr * (1.75 + 0.25 * Math.sin(t * 2 + r)); ctx.beginPath(); ctx.moveTo(sx + Math.cos(an) * a1, sy + Math.sin(an) * a1); ctx.lineTo(sx + Math.cos(an) * a2, sy + Math.sin(an) * a2); ctx.stroke(); }
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, 7); ctx.fill();
    // les grands rayons de lumière qui descendent vers le potager
    if (nuit < 0.3) {
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      for (let r = 0; r < 4; r++) { const an = 1.9 + r * 0.17 + Math.sin(t * 0.25 + r) * 0.04, w = 0.045 + 0.02 * Math.sin(t * 0.4 + r * 2), len = H * 1.1; const g = ctx.createLinearGradient(sx, sy, sx + Math.cos(an) * len, sy + Math.sin(an) * len); g.addColorStop(0, `rgba(255,236,160,${0.17 * cl * (1 - nuit * 2.5)})`); g.addColorStop(1, "rgba(255,236,160,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(an - w) * len, sy + Math.sin(an - w) * len); ctx.lineTo(sx + Math.cos(an + w) * len, sy + Math.sin(an + w) * len); ctx.closePath(); ctx.fill(); }
      ctx.restore();
    }
    ctx.globalAlpha = 1; void arc;
  }
  // nuages : ils foncent quand le ciel se couvre
  for (let c = 0; c < 4; c++) {
    const cxn = ((t * (6 + c * 3) * (1 + vent * 2) + c * L * 0.34) % (L + 240)) - 120, cyn = 24 + c * 20, r = 11 + c * 2;
    ctx.fillStyle = mix(`#ffffff`, "#9aa4b4", couvert * 0.8); ctx.globalAlpha = 0.8 - nt * 0.3;
    for (const [dx, dy, k] of [[-1.5, 0.3, 0.9], [0, 0, 1.25], [1.6, 0.25, 1], [0.4, 0.5, 1.4]]) { ctx.beginPath(); ctx.arc(cxn + dx * r, cyn + dy * r, r * k, 0, 7); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
  // montagnes de l'île et collines
  montagnes(ctx, L, horizon, H * 0.08, mix("#6e968c", "#4a5a7a", nuit / 0.4 * 0.6), 2, 0, 5);
  montagnes(ctx, L, horizon + H * 0.04, H * 0.055, mix("#46825a", "#2a4a52", nuit / 0.4 * 0.6), 5, 40, 7);
  // champs en rangs sur la colline, vus de loin
  {
    const y0 = horizon + H * 0.075, y1 = horizon + H * (paysage ? 0.14 : 0.2), g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, mix("#7ab85a", "#2f5a3a", nuit / 0.4 * 0.6)); g.addColorStop(1, mix("#5a9a44", "#274a34", nuit / 0.4 * 0.6));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, y1);
    for (let x = 0; x <= L + 20; x += 20) ctx.lineTo(x, y0 + Math.sin(x / L * 4 + 1) * H * 0.012); ctx.lineTo(L, y1); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = mix("#4a8a3a", "#1f3a2a", nuit / 0.4 * 0.6); ctx.lineWidth = 1.5;
    for (let r = 0; r < 6; r++) { ctx.beginPath(); ctx.moveTo(L * (0.08 + r * 0.16), y1); ctx.lineTo(L * (0.2 + r * 0.12), y0 + H * 0.01); ctx.stroke(); }
  }
  }
  // la kaz créole : au bord des cannes dans le vrai paysage, loin sur sa colline dans l'ancien
  if (vrai) kaz(ctx, L * (paysage ? 0.57 : 0.2), H * (horizonFond(paysage) + (paysage ? 0.045 : 0.05)), u * (paysage ? 0.045 : 0.05), Math.min(1, nuit / 0.4), t);
  else kaz(ctx, L * (paysage ? 0.5 : 0.2), horizon + H * (paysage ? 0.05 : 0.13), u * (paysage ? 0.03 : 0.032), Math.min(1, nuit / 0.4), t);
  // arbres sur les bords, derrière l'interface
  const sol = horizon + H * (paysage ? 0.12 : 0.2), sombre = mix("#2a6a3a", "#13242a", nuit / 0.4 * 0.7);
  flamboyant(ctx, L * (paysage ? (vrai ? 0.66 : 0.6) : 0.8), sol - H * (paysage ? 0.01 : 0.025), u * (paysage ? 0.17 : 0.2), t, vent, Math.min(1, nuit / 0.4));
  palmier(ctx, L * 0.03, sol + H * 0.04, u * 0.34, t, vent, sombre, 1, Math.min(1, nuit / 0.4)); palmier(ctx, L * 0.97, sol + H * 0.05, u * 0.3, t + 2, vent, sombre, -1, Math.min(1, nuit / 0.4));
  bananier(ctx, L * (paysage ? 0.4 : 0.23), sol + H * (paysage ? 0.04 : 0.055), u * (paysage ? 0.17 : 0.14), t, vent, Math.min(1, nuit / 0.4)); bananier(ctx, L * (paysage ? 0.68 : 0.78), sol + H * (paysage ? 0.045 : 0.06), u * (paysage ? 0.15 : 0.13), t + 1, vent, Math.min(1, nuit / 0.4));
  // chemin de terre rouge qui descend vers le premier plan
  if (!vrai) { ctx.fillStyle = mix("#b8744a", "#4a3040", nuit / 0.4 * 0.6); ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.moveTo(L * 0.42, sol + H * 0.02); ctx.lineTo(L * 0.5, sol + H * 0.02); ctx.lineTo(L * 0.64, H); ctx.lineTo(L * 0.3, H); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; }
}

/** Papillon : deux ailes qui battent. */
export function papillon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number, c1: string, c2: string, ang = 0) {
  const b = Math.abs(Math.sin(t * 11)) * 0.9 + 0.1;
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  for (const d of [-1, 1]) {
    ctx.save(); ctx.scale(d * b, 1);
    ctx.fillStyle = c1; ctx.beginPath(); ctx.ellipse(r * 0.55, -r * 0.35, r * 0.65, r * 0.5, -0.5, 0, 7); ctx.fill();
    ctx.fillStyle = c2; ctx.beginPath(); ctx.ellipse(r * 0.4, r * 0.35, r * 0.42, r * 0.36, 0.5, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.beginPath(); ctx.arc(r * 0.6, -r * 0.4, r * 0.1, 0, 7); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = "#2a1a1a"; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.1, r * 0.5, 0, 0, 7); ctx.fill();
  ctx.restore();
}

/** Coccinelle : dos rouge à sept points, tête noire. */
export function coccinelle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number, ang = 0, ailes = false) {
  if (photoCoccinelle(ctx, x, y, r, t, ang, ailes)) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  if (ailes) { ctx.fillStyle = "rgba(255,255,255,0.65)"; const b = Math.sin(t * 40) * 0.4; for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(d * r * 0.35, -r * 0.4, r * 0.7, r * 0.3, d * (0.9 + b), 0, 7); ctx.fill(); } }
  ctx.fillStyle = "#1a1a1a"; ctx.beginPath(); ctx.arc(0, -r * 0.82, r * 0.38, 0, 7); ctx.fill();
  ctx.fillStyle = "#e0301e"; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.82, r, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.4)"; ctx.beginPath(); ctx.ellipse(-r * 0.3, -r * 0.35, r * 0.18, r * 0.3, 0.3, 0, 7); ctx.fill();
  ctx.strokeStyle = "#1a1a1a"; ctx.lineWidth = Math.max(1, r * 0.1); ctx.beginPath(); ctx.moveTo(0, -r * 0.5); ctx.lineTo(0, r); ctx.stroke();
  ctx.fillStyle = "#1a1a1a"; for (const [dx, dy] of [[-0.42, -0.2], [0.42, -0.2], [-0.45, 0.35], [0.45, 0.35], [-0.2, 0.7], [0.2, 0.7]]) { ctx.beginPath(); ctx.arc(r * dx, r * dy, r * 0.14, 0, 7); ctx.fill(); }
  ctx.restore();
}

/** Pucerons : petits points verts luisants posés sur la plante. */
export function pucerons(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, t: number, n: number) {
  if (photoPucerons(ctx, cx, cy, s, t, n)) return;
  ctx.save();
  for (let i = 0; i < n; i++) {
    const a = bruit(i, 31) * 6.283, d = s * (0.06 + 0.14 * bruit(i, 32)), x = cx + Math.cos(a) * d + Math.sin(t * 3 + i * 2) * s * 0.008, y = cy + Math.sin(a) * d * 0.8 + Math.cos(t * 2.6 + i) * s * 0.006, r = s * 0.016;
    ctx.fillStyle = "#8acd3a"; ctx.beginPath(); ctx.ellipse(x, y, r * 1.2, r, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.3, 0, 7); ctx.fill();
  }
  ctx.restore();
}

/** Abeille : corps rayé jaune et noir, ailes claires qui vibrent. Tournée vers la droite ; dir = -1 pour la retourner. */
export function abeille(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number, dir = 1, inclin = 0) {
  if (photoAbeille(ctx, x, y, r, t, dir, inclin)) return;   // l'abeille du Bestiaire ; sinon le dessin d'avant
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * r, r); ctx.rotate(inclin);
  const b = Math.sin(t * 60) * 0.35;
  ctx.fillStyle = "rgba(235,245,255,0.78)"; ctx.strokeStyle = "rgba(120,150,180,0.7)"; ctx.lineWidth = 0.04;
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(-0.05 + d * 0.12, -0.34, 0.2, 0.42 + b * 0.1, d * (0.5 + b), 0, 7); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = "#f4b81e"; ctx.beginPath(); ctx.ellipse(0, 0, 0.5, 0.3, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, 0.5, 0.3, 0, 0, 7); ctx.clip(); ctx.fillStyle = "#2a1c10";
  for (const px of [-0.28, 0.0, 0.26]) ctx.fillRect(px, -0.4, 0.1, 0.8);
  ctx.restore();
  ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.beginPath(); ctx.ellipse(-0.05, -0.12, 0.28, 0.07, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#2a1c10"; ctx.beginPath(); ctx.arc(0.5, -0.02, 0.2, 0, 7); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(0.58, -0.08, 0.05, 0, 7); ctx.fill();
  ctx.strokeStyle = "#2a1c10"; ctx.lineWidth = 0.04; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(0.62, -0.16); ctx.quadraticCurveTo(0.8, -0.3, 0.86, -0.22); ctx.stroke();
  ctx.fillStyle = "#2a1c10"; ctx.beginPath(); ctx.moveTo(-0.5, 0); ctx.lineTo(-0.66, 0.03); ctx.lineTo(-0.5, 0.07); ctx.fill();
  ctx.restore();
}

/** Ver de terre : il sort de la terre en ondulant. h va de 0 (caché) à 1 (tout sorti). Dessiné depuis le point (x, y) vers le haut. */
export function verDeTerre(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, h: number, sens = 1) {
  if (photoVer(ctx, x, y, s, t, h, sens)) return;
  if (h <= 0.02) return;
  const N = 12, L = s * 0.34 * Math.min(1, h);
  ctx.save(); ctx.lineCap = "round";
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i <= N; i++) { const u = i / N; pts.push({ x: x + sens * (Math.sin(u * 3.4 + t * 5) * s * 0.03 * u + u * u * s * 0.1), y: y - u * L }); }
  for (let i = N; i > 0; i--) {   // du bout vers la base : les anneaux du ver
    const a = pts[i - 1], b = pts[i], w = s * 0.042 * (1 - (i / N) * 0.28);
    ctx.strokeStyle = i % 2 ? "#c9776f" : "#d98f86"; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  const sel = pts[Math.round(N * 0.7)]; ctx.fillStyle = "#e8b2a8"; ctx.beginPath(); ctx.ellipse(sel.x, sel.y, s * 0.032, s * 0.016, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.beginPath(); ctx.arc(pts[N].x - s * 0.008, pts[N].y - s * 0.008, s * 0.01, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(60,35,20,0.55)"; ctx.beginPath(); ctx.ellipse(x, y + s * 0.004, s * 0.05, s * 0.018, 0, 0, 7); ctx.fill();   // le petit trou d'où il sort
  ctx.restore();
}

/**
 * Dessin de secours, si l'image du merle Maurice manque : c'est un martin triste (Acridotheres tristis), l'oiseau brun à tête noire, bec et tour de l'œil jaunes,
 * taches blanches sous les ailes et bout de queue blanc. Tourné vers la droite ; s = longueur du corps.
 * pose : "vol" (ailes qui battent), "sol" (debout, il regarde), "pique" (la tête plonge vers la plante, p de 0 à 1).
 */
export function merleMaurice(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, o: { pose: "vol" | "sol" | "pique"; dir?: number; p?: number; peur?: number }) {
  if (photoMerle(ctx, x, y, s, t, o)) return;
  const dir = o.dir ?? 1, p = o.p ?? 0, vol = o.pose === "vol", pique = o.pose === "pique";
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s); ctx.lineCap = "round"; ctx.lineJoin = "round";
  const sol = 0.52, tilt = vol ? -0.18 : pique ? 0.38 * p : -0.05 + Math.sin(t * 3) * 0.02;
  if (!vol) { ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.beginPath(); ctx.ellipse(0.02, sol + 0.02, 0.5, 0.07, 0, 0, 7); ctx.fill(); }
  // pattes jaunes
  if (!vol) {
    ctx.strokeStyle = "#e8b520"; ctx.lineWidth = 0.05;
    for (const d of [-0.06, 0.1]) { ctx.beginPath(); ctx.moveTo(d, 0.2); ctx.lineTo(d + 0.02, sol - 0.02); ctx.lineTo(d + 0.1, sol); ctx.stroke(); }
  } else {
    ctx.strokeStyle = "#e8b520"; ctx.lineWidth = 0.045;
    for (const d of [0, 0.1]) { ctx.beginPath(); ctx.moveTo(d, 0.2); ctx.lineTo(d - 0.14, 0.38); ctx.stroke(); }
  }
  ctx.save(); ctx.rotate(tilt);
  // queue sombre au bout blanc
  ctx.fillStyle = "#3b2a1e"; ctx.beginPath(); ctx.moveTo(-0.34, -0.06); ctx.lineTo(-0.82, -0.02 + (vol ? 0.06 : 0.1)); ctx.lineTo(-0.8, 0.12 + (vol ? 0.06 : 0.1)); ctx.lineTo(-0.3, 0.14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(-0.66, 0.01 + (vol ? 0.06 : 0.1)); ctx.lineTo(-0.82, -0.02 + (vol ? 0.06 : 0.1)); ctx.lineTo(-0.8, 0.12 + (vol ? 0.06 : 0.1)); ctx.lineTo(-0.64, 0.11 + (vol ? 0.06 : 0.1)); ctx.closePath(); ctx.fill();
  // corps brun, ventre plus clair
  ctx.fillStyle = "#8a5b3a"; ctx.beginPath(); ctx.ellipse(0, 0, 0.5, 0.31, -0.12, 0, 7); ctx.fill();
  ctx.fillStyle = "#b07e57"; ctx.beginPath(); ctx.ellipse(0.06, 0.1, 0.38, 0.17, -0.1, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(255,230,190,0.25)"; ctx.beginPath(); ctx.ellipse(-0.05, -0.15, 0.3, 0.07, -0.12, 0, 7); ctx.fill();
  // cou et tête noirs
  const hx = 0.46 + (pique ? 0.2 * p : 0), hy = -0.22 + (pique ? 0.36 * p : 0) + (vol ? 0.02 : Math.sin(t * 2.4) * 0.012);
  ctx.fillStyle = "#2b211b"; ctx.beginPath(); ctx.ellipse((0.3 + hx) / 2, (-0.1 + hy) / 2, 0.2, 0.17, Math.atan2(hy + 0.1, hx - 0.3), 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(hx, hy, 0.2, 0, 7); ctx.fill();
  // tour de l'œil jaune, œil, bec jaune
  ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.ellipse(hx + 0.03, hy - 0.01, 0.1, 0.07, 0.2, 0, 7); ctx.fill();
  ctx.fillStyle = "#1a1210"; ctx.beginPath(); ctx.arc(hx + 0.06, hy - 0.01, 0.035, 0, 7); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(hx + 0.07, hy - 0.025, 0.012, 0, 7); ctx.fill();
  const ouvert = o.peur ? 0.07 : 0;
  ctx.fillStyle = "#f2c230"; ctx.beginPath(); ctx.moveTo(hx + 0.14, hy - 0.05 - ouvert); ctx.lineTo(hx + 0.4, hy + 0.04 - ouvert * 0.5); ctx.lineTo(hx + 0.15, hy + 0.06); ctx.closePath(); ctx.fill();
  if (ouvert) { ctx.beginPath(); ctx.moveTo(hx + 0.14, hy + 0.04); ctx.lineTo(hx + 0.36, hy + 0.1 + ouvert); ctx.lineTo(hx + 0.15, hy + 0.1); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = "#e08a1c"; ctx.beginPath(); ctx.ellipse(hx + 0.16, hy + 0.01, 0.035, 0.05, 0, 0, 7); ctx.fill();
  // aile : repliée au sol, grande ouverte en vol (la tache blanche se voit bien)
  const ang = vol ? -0.3 - Math.abs(Math.sin(t * 16)) * 1.15 : 0;
  ctx.save(); ctx.translate(0.08, -0.1); ctx.rotate(ang);
  ctx.fillStyle = "#5d3d28"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-0.2, vol ? -0.34 : -0.04, vol ? -0.62 : -0.5, vol ? -0.5 : 0.06); ctx.quadraticCurveTo(-0.2, vol ? -0.05 : 0.2, 0.18, vol ? 0 : 0.14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(vol ? -0.34 : -0.28, vol ? -0.26 : 0.05, vol ? 0.13 : 0.1, vol ? 0.07 : 0.045, vol ? 0.7 : 0.05, 0, 7); ctx.fill();
  ctx.fillStyle = "#2b211b"; ctx.beginPath(); ctx.ellipse(vol ? -0.5 : -0.44, vol ? -0.4 : 0.07, 0.1, 0.045, vol ? 0.7 : 0.05, 0, 7); ctx.fill();
  ctx.restore();
  ctx.restore();
  ctx.restore();
}
