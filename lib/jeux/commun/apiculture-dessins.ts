// Dessins de l'Apiculteur péi : la ruche, le rucher, les barres et les panneaux (tout au canvas, rien à charger).
import { arrondi } from "./moteur2d";
import { CAP_HAUSSE, COULEUR_MIEL, typeDe, type Colonie } from "./apiculture-sim";

export const ENCRE = "#4a2e12";
export const PANNEAU = "rgba(255,248,230,0.94)";

export function panneau(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fond = PANNEAU, bord = "rgba(120,80,30,0.35)") {
  ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.2)"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  ctx.fillStyle = fond; arrondi(ctx, x, y, w, h, 12); ctx.fill(); ctx.shadowColor = "transparent";
  ctx.strokeStyle = bord; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
}

/** Coupe un texte en lignes qui tiennent dans w (avec la police courante). */
export function lignesDe(ctx: CanvasRenderingContext2D, t: string, w: number): string[] {
  const out: string[] = [];
  for (const para of t.split("\n")) {
    let cur = "";
    for (const m of para.split(" ")) { const essai = cur ? cur + " " + m : m; if (cur && ctx.measureText(essai).width > w) { out.push(cur); cur = m; } else cur = essai; }
    out.push(cur);
  }
  return out;
}
/** Écrit un paragraphe et renvoie le y de fin. */
export function bloc(ctx: CanvasRenderingContext2D, t: string, x: number, y: number, w: number, taille: number, couleur = ENCRE, interligne = 1.28, poids = 700, maxLignes = 99): number {
  ctx.font = `${poids} ${taille}px Nunito, system-ui, sans-serif`; ctx.fillStyle = couleur; ctx.textAlign = "left"; ctx.textBaseline = "top";
  let ls = lignesDe(ctx, t, w);
  if (ls.length > maxLignes) { ls = ls.slice(0, maxLignes); ls[maxLignes - 1] = ls[maxLignes - 1].replace(/\s*\S*$/, "") + "…"; }
  ls.forEach((l, i) => ctx.fillText(l, x, y + i * taille * interligne));
  return y + ls.length * taille * interligne;
}
/** Nombre de lignes qu'occupera un paragraphe (pour caler les boutons sans rien chevaucher). */
export function hauteurBloc(ctx: CanvasRenderingContext2D, t: string, w: number, taille: number, interligne = 1.28, poids = 700) {
  ctx.font = `${poids} ${taille}px Nunito, system-ui, sans-serif`; return lignesDe(ctx, t, w).length * taille * interligne;
}

export function barre(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, v: number, couleur: string, vide = "rgba(90,60,20,0.18)") {
  ctx.fillStyle = vide; arrondi(ctx, x, y, w, h, h / 2); ctx.fill();
  const k = Math.max(0, Math.min(1, v)); if (k > 0.01) { ctx.fillStyle = couleur; arrondi(ctx, x, y, Math.max(h, w * k), h, h / 2); ctx.fill(); }
}

/** Le rucher en fond : colline, herbe, arbres du lieu. */
export function fondRucher(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, lieu: string, t: number, fleurs: boolean) {
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, lieu === "hauts" ? "#8fc59a" : "#b7dc8d"); g.addColorStop(1, lieu === "hauts" ? "#4f8f5e" : "#6fae4a");
  ctx.save(); arrondi(ctx, x, y, w, h, 14); ctx.clip(); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  // collines
  ctx.fillStyle = lieu === "hauts" ? "rgba(58,110,80,0.55)" : "rgba(88,150,70,0.45)";
  ctx.beginPath(); ctx.moveTo(x, y + h * 0.3); for (let i = 0; i <= 12; i++) ctx.lineTo(x + (w * i) / 12, y + h * (0.22 + 0.08 * Math.sin(i * 0.9 + (lieu === "letchi" ? 1 : 0)))); ctx.lineTo(x + w, y + h * 0.5); ctx.lineTo(x, y + h * 0.5); ctx.closePath(); ctx.fill();
  // arbres de la miellée
  const arbre = lieu === "hauts" ? "🌲" : lieu === "letchi" ? "🌳" : "🌸";
  ctx.font = `${Math.max(16, Math.min(28, h * 0.12))}px system-ui, "Apple Color Emoji", sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (let i = 0; i < 7; i++) { const ax = x + (w * (i + 0.5)) / 7 + Math.sin(i * 7.3) * 8, ay = y + h * (0.2 + 0.06 * Math.sin(i * 2.1)); ctx.fillText(arbre, ax, ay); }
  if (fleurs) { for (let i = 0; i < 16; i++) { const fx = x + ((i * 53) % 100) / 100 * w, fy = y + h * (0.45 + ((i * 29) % 50) / 100), s = 2 + ((i * 7) % 3); ctx.fillStyle = lieu === "letchi" ? "#ffe6a8" : "#f4a0b8"; ctx.beginPath(); ctx.arc(fx + Math.sin(t + i) * 2, fy, s, 0, 7); ctx.fill(); } }
  ctx.restore();
}

/** Une ruche : un corps, des hausses qui se remplissent de miel, un toit, des pieds. */
export function dessinerRuche(ctx: CanvasRenderingContext2D, cx: number, bas: number, w: number, h: number, c: Colonie | null, t: number, o: { selection?: boolean; coupelles?: boolean; sangle?: boolean } = {}) {
  const vive = !!c && c.etat === "vive", nh = c ? Math.min(3, c.hausses.length) : 0, unites = 3.1 + nh * 0.8 + 0.5;
  const u = Math.min(h / unites, w * 0.4), bw = Math.min(w * 0.82, u * 3.2);
  const pied = u * 0.38, hc = u * 1.4;   // hauteur du corps
  let y = bas - pied;
  ctx.save();
  if (o.selection) { ctx.shadowColor = "#ffd65a"; ctx.shadowBlur = 16; }
  // pieds (et coupelles contre les fourmis)
  ctx.fillStyle = "#6b4520"; ctx.fillRect(cx - bw * 0.42, y, u * 0.16, pied); ctx.fillRect(cx + bw * 0.42 - u * 0.16, y, u * 0.16, pied);
  if (o.coupelles) { ctx.fillStyle = "#6ab7e6"; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + s * (bw * 0.42 - u * 0.08), bas - 2, u * 0.26, u * 0.1, 0, 0, 7); ctx.fill(); } }
  ctx.shadowColor = "transparent";
  // corps
  y -= hc;
  const bois = vive ? ["#f1d18d", "#e6bd6c"] : ["#d9d2c3", "#c7beaa"];
  const g = ctx.createLinearGradient(0, y, 0, y + hc); g.addColorStop(0, bois[0]); g.addColorStop(1, bois[1]);
  ctx.fillStyle = g; ctx.strokeStyle = "#7a4e22"; ctx.lineWidth = Math.max(1.5, u * 0.05); arrondi(ctx, cx - bw / 2, y, bw, hc, u * 0.1); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - bw / 2, y + hc / 2); ctx.lineTo(cx + bw / 2, y + hc / 2); ctx.stroke();
  ctx.fillStyle = "#3a2412"; arrondi(ctx, cx - bw * 0.2, y + hc - u * 0.2, bw * 0.4, u * 0.12, u * 0.05); ctx.fill();   // planche d'envol : l'entrée
  // hausses
  for (let i = 0; i < nh; i++) {
    const h0 = c!.hausses[i], hh = u * 0.8; y -= hh;
    ctx.fillStyle = "#f6dfa2"; ctx.strokeStyle = "#7a4e22"; arrondi(ctx, cx - bw * 0.47, y, bw * 0.94, hh, u * 0.08); ctx.fill(); ctx.stroke();
    const k = Math.min(1, h0.kg / CAP_HAUSSE);
    if (k > 0.02) { ctx.fillStyle = COULEUR_MIEL[typeDe(h0)]; ctx.globalAlpha = 0.95; arrondi(ctx, cx - bw * 0.41, y + hh * (0.9 - 0.7 * k), bw * 0.82, hh * 0.7 * k, 3); ctx.fill(); ctx.globalAlpha = 1; }
  }
  // toit
  y -= u * 0.28; ctx.fillStyle = "#aab4be"; ctx.strokeStyle = "#5e6a75"; arrondi(ctx, cx - bw * 0.56, y, bw * 1.12, u * 0.3, u * 0.1); ctx.fill(); ctx.stroke();
  if (o.sangle && vive) { ctx.strokeStyle = "#d33b2c"; ctx.lineWidth = Math.max(2, u * 0.08); ctx.beginPath(); ctx.moveTo(cx - bw / 2 - 2, bas - pied - hc * 0.55); ctx.lineTo(cx + bw / 2 + 2, bas - pied - hc * 0.55); ctx.stroke(); }
  ctx.restore();
  // les abeilles qui vont et viennent devant l'entrée
  if (vive && c) {
    const n = Math.min(9, Math.round(c.pop / 5));
    for (let i = 0; i < n; i++) {
      const a = t * (1.4 + (i % 3) * 0.5) + i * 1.9, bx = cx + Math.sin(a) * bw * 0.6 + Math.cos(a * 0.6 + i) * 6, by = bas - pied - hc * 0.2 - Math.abs(Math.sin(a * 0.7)) * u * 1.4 - 3;
      ctx.fillStyle = "#f2b705"; ctx.beginPath(); ctx.ellipse(bx, by, Math.max(2, u * 0.07), Math.max(1.5, u * 0.05), 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#3a2412"; ctx.fillRect(bx - 0.5, by - 1.5, 1.2, 3);
      ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.beginPath(); ctx.ellipse(bx, by - 2.5, Math.max(1.5, u * 0.05), Math.max(1, u * 0.03), 0, 0, 7); ctx.fill();
    }
  }
}

/** Petite pastille ronde d'information (icône). */
export function pastille(ctx: CanvasRenderingContext2D, e: string, x: number, y: number, r: number, fond = "rgba(255,255,255,0.92)") {
  ctx.fillStyle = fond; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.strokeStyle = "rgba(90,60,20,0.35)"; ctx.lineWidth = 1; ctx.stroke();
  ctx.font = `${r * 1.25}px system-ui, "Apple Color Emoji", sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#000"; ctx.fillText(e, x, y + 1);
}
