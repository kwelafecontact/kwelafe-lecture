// Planches de l'Apiculteur péi : des schémas annotés, dessinés au canvas (rien à charger), pour apprendre en regardant.
// Chaque planche a le même ddessin soigné : un parchemin, un titre, un schéma avec des repères numérotés et une légende qui ne chevauche rien.
// Les chiffres viennent de sources publiques (DAAF Réunion, Cirad, ANSES, GDS, ouvrages d'apiculture) ; ceux qui varient d'une source à l'autre sont écrits « environ ».
import { arrondi } from "./moteur2d";
import type { Zone } from "./action-pei";
import { emoji } from "./action-pei";
import type { Colonie, Etat } from "./apiculture-sim";
import { dateDe } from "./apiculture-sim";
import { ENCRE, bloc, hauteurBloc } from "./apiculture-dessins";

export type OptPlanche = { colonie?: Colonie | null; etat?: Etat | null };
export type Planche = { id: string; titre: string; court: string; emoji: string; faits: string[]; toujours?: boolean; dessiner: (ctx: CanvasRenderingContext2D, z: Zone, t: number, o: OptPlanche) => void };

const POLICE = (p: string, t: number) => `${p} ${t}px Nunito, system-ui, sans-serif`;
const hash = (i: number, j: number, s = 0) => { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s + 7, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const borne = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

function hexa(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k * Math.PI) / 3, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a); if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
  ctx.closePath();
}
function num(ctx: CanvasRenderingContext2D, n: number | string, x: number, y: number, r = 9) {
  ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.3)"; ctx.shadowBlur = 4; ctx.fillStyle = "#8a3d10"; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.shadowColor = "transparent";
  ctx.strokeStyle = "#fff4d6"; ctx.lineWidth = 1.5; ctx.stroke(); ctx.fillStyle = "#fff"; ctx.font = POLICE("900", Math.round(r * 1.15)); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(String(n), x, y + 0.5); ctx.restore();
}
function trait(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, n: number | string, r = 9) {
  ctx.save(); ctx.strokeStyle = "#8a3d10"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.fillStyle = "#8a3d10"; ctx.beginPath(); ctx.arc(x1, y1, 2.6, 0, 7); ctx.fill(); ctx.restore(); num(ctx, n, x2, y2, r);
}
function texte(ctx: CanvasRenderingContext2D, t: string, x: number, y: number, taille: number, o: { c?: string; p?: string; a?: CanvasTextAlign; b?: CanvasTextBaseline; w?: number } = {}) {
  ctx.font = POLICE(o.p ?? "800", taille); ctx.fillStyle = o.c ?? ENCRE; ctx.textAlign = o.a ?? "center"; ctx.textBaseline = o.b ?? "middle"; if (o.w) ctx.fillText(t, x, y, o.w); else ctx.fillText(t, x, y);
}

/** La page : parchemin, titre, zone du schéma et légende numérotée (à droite en paysage, dessous en portrait). Renvoie la zone du schéma. */
function mise(ctx: CanvasRenderingContext2D, z: Zone, titre: string, legende: string[]): Zone {
  const g = ctx.createLinearGradient(0, z.y, 0, z.y + z.h); g.addColorStop(0, "#fffaea"); g.addColorStop(1, "#f4e1b0");
  ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.2)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3; ctx.fillStyle = g; arrondi(ctx, z.x, z.y, z.w, z.h, 14); ctx.fill(); ctx.restore();
  ctx.strokeStyle = "rgba(150,100,40,0.55)"; ctx.lineWidth = 2; arrondi(ctx, z.x + 4, z.y + 4, z.w - 8, z.h - 8, 11); ctx.stroke();
  ctx.strokeStyle = "rgba(150,100,40,0.25)"; ctx.lineWidth = 1; arrondi(ctx, z.x + 8, z.y + 8, z.w - 16, z.h - 16, 9); ctx.stroke();
  const ts = z.w < 400 ? 13.5 : 16.5;
  ctx.font = POLICE("900", ts); let tt = ts; while (ctx.measureText(titre).width > z.w - 36 && tt > 10) { tt -= 0.5; ctx.font = POLICE("900", tt); }
  ctx.fillStyle = "#7a3f12"; ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillText(titre, z.x + 16, z.y + 14);
  const gt = ctx.createLinearGradient(z.x + 16, 0, z.x + z.w - 16, 0); gt.addColorStop(0, "#e0a020"); gt.addColorStop(1, "rgba(224,160,32,0)");
  ctx.fillStyle = gt; ctx.fillRect(z.x + 16, z.y + 14 + tt * 1.35, z.w - 32, 2);
  const A: Zone = { x: z.x + 12, y: z.y + 14 + tt * 1.35 + 6, w: z.w - 24, h: z.h - (14 + tt * 1.35 + 6) - 12 };
  const paysage = A.w > A.h * 1.2;
  const D: Zone = paysage ? { x: A.x, y: A.y, w: Math.round(A.w * 0.58), h: A.h } : { x: A.x, y: A.y, w: A.w, h: Math.round(A.h * (legende.length > 5 ? 0.5 : 0.55)) };
  const Lz: Zone = paysage ? { x: D.x + D.w + 10, y: A.y, w: A.w - D.w - 10, h: A.h } : { x: A.x, y: D.y + D.h + 6, w: A.w, h: A.h - D.h - 6 };
  // la légende : on réduit la police jusqu'à ce que tout tienne
  let fs = 13; const lignes = (s: number) => legende.reduce((a, l) => a + hauteurBloc(ctx, l, Lz.w - s * 1.9, s, 1.2, 700) + 4, 0);
  while (fs > 9 && lignes(fs) > Lz.h) fs -= 0.5;
  let y = Lz.y; const rr = fs * 0.62;
  legende.forEach((l, i) => { num(ctx, i + 1, Lz.x + rr, y + fs * 0.62 + 1, rr); const fin = bloc(ctx, l, Lz.x + rr * 2 + 5, y, Lz.w - rr * 2 - 5, fs, ENCRE, 1.2, 700, Math.max(1, Math.floor((Lz.y + Lz.h - y) / (fs * 1.2)))); y = fin + 4; });
  return { x: D.x + 2, y: D.y + 2, w: D.w - 4, h: D.h - 4 };
}
function rogner(ctx: CanvasRenderingContext2D, D: Zone) { ctx.beginPath(); ctx.rect(D.x, D.y, D.w, D.h); ctx.clip(); }

// ---------------------------------------------------------------------------------------------------------------------------------
// L'abeille dessinée (tête à droite). s = longueur du corps en pixels.
// ---------------------------------------------------------------------------------------------------------------------------------
export type TypeAbeille = "ouvriere" | "reine" | "bourdon";
export function abeille(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, o: { t?: number; type?: TypeAbeille; pattes?: boolean; corbeille?: boolean; angle?: number; ailes?: boolean; flip?: boolean } = {}) {
  const u = s / 100, t = o.t ?? 0, type = o.type ?? "ouvriere", battement = Math.sin(t * 40) * 0.14;
  const ab = type === "reine" ? { rx: 40, cx: -36, ry: 15 } : type === "bourdon" ? { rx: 31, cx: -28, ry: 20 } : { rx: 31, cx: -30, ry: 16.5 };
  ctx.save(); ctx.translate(x, y); if (o.angle) ctx.rotate(o.angle); if (o.flip) ctx.scale(-1, 1); ctx.scale(u, u);
  // ombre portée
  ctx.fillStyle = "rgba(60,40,10,0.12)"; ctx.beginPath(); ctx.ellipse(-8, 36, 52, 6, 0, 0, 7); ctx.fill();
  // pattes
  if (o.pattes !== false) {
    ctx.strokeStyle = "#3e2a10"; ctx.lineWidth = 2.4; ctx.lineCap = "round"; ctx.lineJoin = "round";
    const pts: [number, number, number, number, number, number][] = [[16, 9, 24, 22, 28, 33], [8, 11, 8, 24, 6, 35], [0, 11, -8, 24, -18, 33]];
    for (const [a, b, c, d, e, f] of pts) { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.lineTo(e, f); ctx.stroke(); }
    if (o.corbeille && type === "ouvriere") {
      ctx.fillStyle = "#f4b400"; ctx.strokeStyle = "#a86f00"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(-12, 25, 8, 6, -0.5, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.beginPath(); ctx.ellipse(-14, 23, 3, 2, -0.5, 0, 7); ctx.fill();
    }
  }
  // ailes
  if (o.ailes !== false) {
    for (let i = 0; i < 2; i++) {
      ctx.save(); ctx.translate(6 - i * 2, -12); ctx.rotate(-1.15 + i * 0.35 + battement * (i ? -1 : 1));
      const g = ctx.createLinearGradient(0, 0, 54, 0); g.addColorStop(0, "rgba(235,246,255,0.85)"); g.addColorStop(1, "rgba(200,225,250,0.4)");
      ctx.fillStyle = g; ctx.strokeStyle = "rgba(110,140,175,0.8)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(27, 0, 28, 9.5 - i, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(110,140,175,0.5)"; ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(52, -1); ctx.moveTo(14, 0); ctx.lineTo(34, -6); ctx.moveTo(14, 0); ctx.lineTo(36, 5); ctx.stroke();
      ctx.restore();
    }
  }
  // abdomen rayé
  ctx.save(); ctx.beginPath(); ctx.ellipse(ab.cx, 0, ab.rx, ab.ry, 0, 0, 7); ctx.clip();
  const ga = ctx.createLinearGradient(0, -ab.ry, 0, ab.ry); ga.addColorStop(0, type === "reine" ? "#f0b43a" : "#f3b92a"); ga.addColorStop(1, "#b97a0c"); ctx.fillStyle = ga; ctx.fillRect(ab.cx - ab.rx, -ab.ry, ab.rx * 2, ab.ry * 2);
  ctx.fillStyle = "#2d1b0a"; const bandes = type === "reine" ? [-70, -56, -42, -28] : [-58, -45, -32, -19];
  bandes.forEach((b, i) => { const w = type === "reine" ? 8 : 6.5 + i * 0.4; ctx.fillRect(b, -ab.ry, w, ab.ry * 2); });
  ctx.strokeStyle = "rgba(255,230,160,0.55)"; ctx.lineWidth = 0.9; for (let k = 0; k < 26; k++) { const a = hash(k, 1) * 6.28, r = 0.5 + hash(k, 2) * 0.4; ctx.beginPath(); ctx.moveTo(ab.cx + Math.cos(a) * ab.rx * r, Math.sin(a) * ab.ry * r); ctx.lineTo(ab.cx + Math.cos(a) * ab.rx * r - 3, Math.sin(a) * ab.ry * r + 1.5); ctx.stroke(); }
  const gl = ctx.createLinearGradient(0, -ab.ry, 0, 0); gl.addColorStop(0, "rgba(255,255,255,0.35)"); gl.addColorStop(1, "rgba(255,255,255,0)"); ctx.fillStyle = gl; ctx.fillRect(ab.cx - ab.rx, -ab.ry, ab.rx * 2, ab.ry);
  ctx.restore();
  ctx.strokeStyle = "#2d1b0a"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(ab.cx, 0, ab.rx, ab.ry, 0, 0, 7); ctx.stroke();
  if (type !== "bourdon") { ctx.fillStyle = "#2d1b0a"; ctx.beginPath(); ctx.moveTo(ab.cx - ab.rx + 1, -2.4); ctx.lineTo(ab.cx - ab.rx - 11, 0); ctx.lineTo(ab.cx - ab.rx + 1, 2.4); ctx.closePath(); ctx.fill(); }
  // thorax poilu
  const gt = ctx.createRadialGradient(10, -5, 2, 12, 0, 18); gt.addColorStop(0, "#e2ad4b"); gt.addColorStop(1, "#8a5a14"); ctx.fillStyle = gt; ctx.beginPath(); ctx.arc(12, 0, type === "bourdon" ? 17 : 15.5, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(255,225,150,0.75)"; ctx.lineWidth = 1; for (let k = 0; k < 34; k++) { const a = (k / 34) * 6.28, r1 = 13, r2 = 17.5 + hash(k, 3) * 2.5; ctx.beginPath(); ctx.moveTo(12 + Math.cos(a) * r1, Math.sin(a) * r1); ctx.lineTo(12 + Math.cos(a) * r2, Math.sin(a) * r2); ctx.stroke(); }
  // tête, yeux, antennes, langue
  ctx.fillStyle = "#38260f"; ctx.beginPath(); ctx.ellipse(35, -1, type === "bourdon" ? 13 : 10.5, type === "bourdon" ? 13 : 11.5, 0, 0, 7); ctx.fill();
  const ge = ctx.createRadialGradient(37, -6, 1, 38, -3, type === "bourdon" ? 12 : 8); ge.addColorStop(0, "#7d6a52"); ge.addColorStop(1, "#1d140a"); ctx.fillStyle = ge; ctx.beginPath(); ctx.ellipse(38, -3, type === "bourdon" ? 8.5 : 6, type === "bourdon" ? 11 : 8.5, 0.15, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.beginPath(); ctx.ellipse(36.5, -7, 1.6, 2.4, 0.3, 0, 7); ctx.fill();
  ctx.strokeStyle = "#38260f"; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(42, -9); ctx.lineTo(51, -24 + Math.sin(t * 5) * 1.2); ctx.lineTo(61, -28); ctx.moveTo(43, -6); ctx.lineTo(54, -17); ctx.lineTo(63, -17 + Math.sin(t * 5 + 1)); ctx.stroke();
  ctx.fillStyle = "#38260f"; ctx.beginPath(); ctx.arc(61, -28, 2, 0, 7); ctx.arc(63, -17, 2, 0, 7); ctx.fill();
  ctx.strokeStyle = "#5a3a14"; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(44, 4); ctx.lineTo(52, 8); ctx.lineTo(58, 10); ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------------------------------------------
// 1. L'abeille
// ---------------------------------------------------------------------------------------------------------------------------------
function pAbeille(ctx: CanvasRenderingContext2D, z: Zone, t: number) {
  const D = mise(ctx, z, "L'abeille : trois parties, six pattes, quatre ailes", [
    "Antennes : elles sentent les odeurs et « lisent » la ruche au toucher.",
    "Yeux composés : ils voient aussi les rayons ultraviolets des fleurs.",
    "Langue (proboscis) : elle aspire le nectar au fond des fleurs.",
    "Thorax : il porte les 4 ailes (2 paires) et les 6 pattes.",
    "Corbeille à pollen : la pelote jaune se porte sur la patte arrière.",
    "Abdomen : glandes à cire, jabot à nectar (jusqu'à 75 mg) et aiguillon.",
  ]);
  ctx.save(); rogner(ctx, D);
  const s = Math.min(D.w * 0.66, D.h * 1.02), u = s / 100, cx = D.x + D.w * 0.5 - 6 * u, cy = D.y + D.h * 0.4;
  const flot = Math.sin(t * 1.6) * 2;
  abeille(ctx, cx, cy + flot, s, { t, corbeille: true });
  const P = (lx: number, ly: number) => [cx + lx * u, cy + flot + ly * u] as const, r = D.w < 300 ? 8 : 9;
  const cibles: [number, number, number, number][] = [[62, -28, 70, -52], [39, -4, 58, -48], [57, 10, 82, 24], [12, -5, 12, -58], [-12, 25, -34, 40], [-34, 6, -50, -40]];
  cibles.forEach(([a, b, c, d], i) => { const [x1, y1] = P(a, b), [x2, y2] = P(c, d); trait(ctx, x1, y1, borne(x2, D.x + r + 2, D.x + D.w - r - 2), borne(y2, D.y + r + 2, D.y + D.h - r - 2), i + 1, r); });
  // les trois parties
  const bas = D.y + D.h - 16, xs: [string, number, number][] = [["Abdomen", -62, -4], ["Thorax", -4, 26], ["Tête", 26, 50]];
  ctx.strokeStyle = "#8a3d10"; ctx.lineWidth = 1.5; ctx.fillStyle = "#8a3d10";
  xs.forEach(([nom, a, b]) => { const x1 = cx + a * u + 2, x2 = cx + b * u - 2; ctx.beginPath(); ctx.moveTo(x1, bas - 4); ctx.lineTo(x1, bas); ctx.lineTo(x2, bas); ctx.lineTo(x2, bas - 4); ctx.stroke(); texte(ctx, nom, (x1 + x2) / 2, bas + 8, Math.max(9.5, Math.min(12, D.w / 28)), { c: "#7a3f12", p: "900" }); });
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------------------------------------------
// 2. La ruche éclatée
// ---------------------------------------------------------------------------------------------------------------------------------
function pRuche(ctx: CanvasRenderingContext2D, z: Zone, t: number) {
  const D = mise(ctx, z, "La ruche, pièce par pièce", [
    "Toit : il protège la ruche de la pluie et du soleil.",
    "Hausse : la boîte du dessus, où les abeilles stockent le miel que l'on récolte.",
    "Grille à reine : les ouvrières passent, la reine (thorax trop large) reste en bas.",
    "Corps de ruche : le nid, avec le couvain et les réserves de la colonie.",
    "Cadres : sur chacun, les abeilles bâtissent leurs alvéoles de cire.",
    "Plancher et planche d'envol : l'entrée et la piste d'atterrissage.",
    "Pieds et coupelles d'eau : les fourmis ne passent pas.",
  ]);
  ctx.save(); rogner(ctx, D);
  const unites = [0.8, 1, 1, 0.22, 1.5, 0.38, 0.7], gap = 0.2, tot = unites.reduce((a, b) => a + b, 0) + gap * 6, k = (D.h - 16) / tot, bw = Math.min(D.w * 0.58, k * 3.6), cx = D.x + D.w * 0.4;
  let y = D.y + 2; const cad = (x: number, yy: number, w: number, h: number, n: number, miel: number) => {
    for (let i = 0; i < n; i++) { const fx = x + (w * (i + 0.5)) / n; ctx.fillStyle = miel > 0 ? `rgba(${220 - miel * 10},${150 + miel * 8},40,0.9)` : "#caa56a"; ctx.fillRect(fx - w / n * 0.36, yy + h * 0.1, (w / n) * 0.72, h * 0.8); ctx.strokeStyle = "#7a4e22"; ctx.lineWidth = 1; ctx.strokeRect(fx - w / n * 0.36, yy + h * 0.1, (w / n) * 0.72, h * 0.8); }
  };
  const cibles: number[] = [];
  // toit
  { const h = unites[0] * k, g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, "#c9d2da"); g.addColorStop(1, "#8f9aa5"); ctx.fillStyle = g; ctx.strokeStyle = "#5e6a75"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - bw * 0.62, y + h); ctx.lineTo(cx - bw * 0.46, y); ctx.lineTo(cx + bw * 0.46, y); ctx.lineTo(cx + bw * 0.62, y + h); ctx.closePath(); ctx.fill(); ctx.stroke(); cibles.push(y + h / 2); y += h + gap * k; }
  for (let i = 0; i < 2; i++) { const h = unites[1] * k; ctx.fillStyle = "#f4dc9a"; ctx.strokeStyle = "#7a4e22"; ctx.lineWidth = 2; arrondi(ctx, cx - bw * 0.48, y, bw * 0.96, h, 5); ctx.fill(); ctx.stroke(); cad(cx - bw * 0.44, y, bw * 0.88, h, 8, i ? 3 : 7); if (i === 0) cibles.push(y + h / 2); y += h + gap * k; }
  { const h = unites[3] * k; ctx.strokeStyle = "#5b6672"; ctx.lineWidth = 1.2; ctx.fillStyle = "rgba(190,200,210,0.6)"; ctx.fillRect(cx - bw * 0.48, y, bw * 0.96, h); for (let i = 0; i < 18; i++) { const gx = cx - bw * 0.48 + (bw * 0.96 * (i + 0.5)) / 18; ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); ctx.stroke(); } cibles.push(y + h / 2); y += h + gap * k; }
  { const h = unites[4] * k; ctx.fillStyle = "#e9c27a"; ctx.strokeStyle = "#7a4e22"; ctx.lineWidth = 2; arrondi(ctx, cx - bw * 0.5, y, bw, h, 6); ctx.fill(); ctx.stroke(); cad(cx - bw * 0.46, y, bw * 0.92, h, 9, 0); cibles.push(y + h * 0.3, y + h * 0.78); y += h + gap * k; }
  { const h = unites[5] * k; ctx.fillStyle = "#8a5a2a"; ctx.strokeStyle = "#4a2e12"; ctx.beginPath(); ctx.rect(cx - bw * 0.52, y, bw * 1.04, h); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#3a2412"; ctx.fillRect(cx - bw * 0.18, y + h * 0.2, bw * 0.36, h * 0.35); ctx.fillStyle = "#b07a3a"; ctx.beginPath(); ctx.moveTo(cx - bw * 0.2, y + h); ctx.lineTo(cx + bw * 0.2, y + h); ctx.lineTo(cx + bw * 0.32, y + h + k * 0.2); ctx.lineTo(cx - bw * 0.32, y + h + k * 0.2); ctx.closePath(); ctx.fill(); ctx.stroke(); cibles.push(y + h / 2); y += h + gap * k; }
  { const h = unites[6] * k; ctx.fillStyle = "#6b4520"; for (const s of [-1, 1]) ctx.fillRect(cx + s * bw * 0.42 - k * 0.09, y, k * 0.18, h); ctx.fillStyle = "#6ab7e6"; ctx.strokeStyle = "#2f7fb0"; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + s * bw * 0.42, y + h - 3, k * 0.34, k * 0.12, 0, 0, 7); ctx.fill(); ctx.stroke(); } cibles.push(y + h - 6); }
  // les repères à droite
  const xr = Math.min(D.x + D.w - 14, cx + bw * 0.62 + 34), ordre = [0, 1, 2, 3, 4, 5, 6], pos = [cibles[0], cibles[1], cibles[2], cibles[3], cibles[4], cibles[5], cibles[6]];
  ordre.forEach((i) => { const ye = pos[i], x1 = cx + bw * (i === 6 ? 0.42 : i === 0 ? 0.5 : 0.48); trait(ctx, x1, ye, xr, ye, i + 1, 9); });
  // abeilles à l'entrée
  for (let i = 0; i < 4; i++) { const a = t * (0.9 + i * 0.25) + i * 1.7, bx = cx + Math.sin(a) * bw * 0.45, by = y - unites[6] * k - unites[5] * k * 0.4 - Math.abs(Math.sin(a * 0.8)) * k * 0.8; abeille(ctx, bx, by, 15, { t: t + i, pattes: false, flip: Math.cos(a) < 0 }); }
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------------------------------------------
// 3. Reine, ouvrière, faux-bourdon : trois destins
// ---------------------------------------------------------------------------------------------------------------------------------
function pCastes(ctx: CanvasRenderingContext2D, z: Zone, t: number) {
  const D = mise(ctx, z, "Reine, ouvrière, faux-bourdon : de l'œuf à l'abeille", [
    "Œuf (3 jours) : minuscule, blanc, pondu au fond d'une alvéole.",
    "Larve : les nourrices la nourrissent ; la future reine reçoit de la gelée royale.",
    "Nymphe : l'alvéole est fermée par un opercule de cire pendant la métamorphose.",
    "Naissance : après la ponte, 16 jours pour une reine, 21 pour une ouvrière, 24 pour un faux-bourdon.",
    "La reine pond près de 2 000 œufs par jour en pleine saison.",
  ]);
  ctx.save(); rogner(ctx, D);
  // en haut : les trois adultes
  const hh = D.h * 0.36, tailles: [TypeAbeille, string][] = [["reine", "Reine"], ["ouvriere", "Ouvrière"], ["bourdon", "Faux-bourdon"]];
  tailles.forEach(([ty, nom], i) => {
    const cx = D.x + D.w * (0.2 + i * 0.3), s = Math.min(D.w * 0.22, hh * 1.3) * (ty === "reine" ? 1.12 : ty === "bourdon" ? 0.96 : 0.9);
    abeille(ctx, cx - 4, D.y + hh * 0.5 + Math.sin(t * 1.5 + i) * 1.5, s, { t: t + i, type: ty, pattes: false });
    texte(ctx, nom, cx, D.y + hh * 0.5 + s * 0.3 + 6, D.w < 340 ? 10 : 12, { p: "900", c: "#7a3f12", w: D.w * 0.3 });
  });
  // en bas : les frises du développement
  const top = D.y + hh + 14, lw = Math.min(70, D.w * 0.2), bx = D.x + lw + 4, bw = D.w - lw - 12, jours = 24, rh = Math.min(26, (D.h - hh - 44) / 3.4);
  const rows: [string, number, number, number, string][] = [["Reine", 3, 8, 16, "#c8402b"], ["Ouvrière", 3, 9, 21, "#d99a1c"], ["Bourdon", 3, 10, 24, "#7a6a4a"]];
  rows.forEach(([nom, oeuf, larve, fin, col], i) => {
    const y = top + i * (rh + 8), px = (j: number) => bx + (bw * j) / jours;
    texte(ctx, nom, D.x + 4, y + rh / 2, D.w < 340 ? 9.5 : 11, { a: "left", p: "900", w: lw });
    const seg: [number, number, string][] = [[0, oeuf, "#fff3c4"], [oeuf, larve, "#fcd978"], [larve, fin, "#cf9d52"]];
    seg.forEach(([a, b, c], k) => { ctx.fillStyle = c; ctx.strokeStyle = "#7a4e22"; ctx.lineWidth = 1.2; arrondi(ctx, px(a) + (k ? 0 : 0), y, px(b) - px(a), rh, k === 0 ? 7 : k === 2 ? 7 : 2); ctx.fill(); ctx.stroke(); });
    if (i === 1) { [[0, oeuf], [oeuf, larve], [larve, fin]].forEach(([a, b], k) => num(ctx, k + 1, (px(a) + px(b)) / 2, y + rh / 2, Math.min(8.5, rh * 0.36))); }
    const e = 0.5 + 0.5 * Math.sin(t * 3 + i); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px(fin) + 1, y + rh / 2, 4 + e * 1.5, 0, 7); ctx.fill();
    texte(ctx, `${fin} j`, px(fin) - 3, y + rh / 2, D.w < 340 ? 10 : 11.5, { a: "right", p: "900", c: "#3a2412" });
    if (i === 0) num(ctx, 4, px(fin) + 14 > D.x + D.w - 10 ? px(fin) - 14 : px(fin) + 14, y + rh / 2, 8.5);
  });
  const ya = top + 3 * (rh + 8) - 2; ctx.strokeStyle = "rgba(122,78,34,0.6)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx, ya); ctx.lineTo(bx + bw, ya); ctx.stroke();
  for (let j = 0; j <= jours; j += 3) { const x = bx + (bw * j) / jours; ctx.beginPath(); ctx.moveTo(x, ya); ctx.lineTo(x, ya + 4); ctx.stroke(); texte(ctx, String(j), x, ya + 11, 9, { c: "#7a4e22" }); }
  texte(ctx, "jours depuis la ponte", bx + bw / 2, ya + 22, 9.5, { c: "#7a4e22", p: "700" });
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------------------------------------------
// 4. Les métiers d'une ouvrière
// ---------------------------------------------------------------------------------------------------------------------------------
function pMetiers(ctx: CanvasRenderingContext2D, z: Zone, t: number) {
  const D = mise(ctx, z, "Les métiers d'une ouvrière, de la naissance aux fleurs", [
    "Nettoyeuse : elle ronge l'opercule de sa cellule et nettoie les alvéoles.",
    "Nourrice : elle nourrit les larves, jusqu'au 12e jour environ.",
    "Bâtisseuse, magasinière, gardienne : elle fait de la cire, range le nectar, ventile et garde l'entrée.",
    "Butineuse : elle sort chercher nectar, pollen et eau, pendant ses dernières semaines.",
    "Ces âges sont des repères : la colonie change les métiers selon ses besoins.",
  ]);
  ctx.save(); rogner(ctx, D);
  const cartes: [string, string, string, string][] = [["🧹", "Nettoyeuse", "jours 0 à 3", "#e8efc8"], ["🍼", "Nourrice", "jours 4 à 12", "#fde7c4"], ["🧱", "Bâtisseuse", "jours 12 à 21", "#f6d9a0"], ["🌸", "Butineuse", "dès le jour 21", "#f9d2dc"]];
  const deux = D.w < 380, cols = deux ? 2 : 4, rows = deux ? 2 : 1, gh = D.h * (deux ? 0.64 : 0.55), cw = (D.w - 8 * (cols - 1)) / cols, ch = (gh - 8 * (rows - 1)) / rows;
  cartes.forEach(([e, nom, age, col], i) => {
    const x = D.x + (i % cols) * (cw + 8), y = D.y + Math.floor(i / cols) * (ch + 8), bob = Math.sin(t * 2 + i) * 1.5;
    ctx.fillStyle = col; ctx.strokeStyle = "#a8742a"; ctx.lineWidth = 1.5; arrondi(ctx, x, y, cw, ch, 12); ctx.fill(); ctx.stroke();
    emoji(ctx, e, x + cw / 2, y + ch * 0.36 + bob, Math.min(ch * 0.42, 30));
    texte(ctx, nom, x + cw / 2, y + ch * 0.68, Math.min(13, cw / 7.5), { p: "900", w: cw - 8 });
    texte(ctx, age, x + cw / 2, y + ch * 0.86, Math.min(11, cw / 9), { p: "700", c: "#7a4e22", w: cw - 8 });
    num(ctx, i + 1, x + 11, y + 11, 8.5);
  });
  // la vie d'une ouvrière, à l'échelle (environ 6 semaines en été)
  const by = D.y + gh + 18, bw = D.w - 6, total = 42, segs: [number, number, string][] = [[0, 3, "#b8c97a"], [3, 12, "#f0b84a"], [12, 21, "#d98a2a"], [21, 42, "#e47aa0"]];
  texte(ctx, "Une vie d'été : environ 6 semaines", D.x + 3, by - 10, D.w < 340 ? 10 : 11.5, { a: "left", p: "800", c: "#7a3f12" });
  segs.forEach(([a, b, c], i) => { const x1 = D.x + 3 + (bw * a) / total, x2 = D.x + 3 + (bw * b) / total; ctx.fillStyle = c; ctx.strokeStyle = "#7a4e22"; ctx.lineWidth = 1.2; arrondi(ctx, x1, by, x2 - x1, 16, 4); ctx.fill(); ctx.stroke(); if (x2 - x1 > 18) texte(ctx, String(i + 1), (x1 + x2) / 2, by + 8.5, 10, { p: "900", c: "#fff" }); });
  for (const j of [0, 7, 14, 21, 28, 35, 42]) { const x = D.x + 3 + (bw * j) / total; ctx.strokeStyle = "#7a4e22"; ctx.beginPath(); ctx.moveTo(x, by + 16); ctx.lineTo(x, by + 21); ctx.stroke(); texte(ctx, `${j} j`, borne(x, D.x + 10, D.x + D.w - 10), by + 29, 9, { c: "#7a4e22" }); }
  const px = D.x + 3 + (bw * ((t * 2.2) % total)) / total; abeille(ctx, px, by - 2, 13, { t, pattes: false });
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------------------------------------------
// 5. Le cadre en coupe (vivant : il reprend la dernière visite du joueur)
// ---------------------------------------------------------------------------------------------------------------------------------
function pCoupe(ctx: CanvasRenderingContext2D, z: Zone, t: number, o: OptPlanche) {
  const c = o.colonie ?? null, E = o.etat ?? null, kn = c && E && c.connu && c.connu.jour >= E.jour - 14 && c.etat === "vive" ? c.connu : null;
  const compte = (c && E && c.compte && c.compte.jour >= E.jour - 14 ? c.compte.v : 0) as number;
  const couv = kn ? borne(kn.couv / 30, 0.04, 1) : 0.62, corps = kn ? borne(kn.corps / 9, 0, 1) : 0.6, pollen = kn ? borne(0.25 + kn.pop / 90, 0, 1) : 0.5, loque = !!kn && kn.loque > 0, sansReine = !!kn && kn.reine === "absente";
  const leg = ["Couvain : œufs et jeunes larves au centre, couvain fermé (nymphes) tout autour.", "Pollen (« pain d'abeille ») : une couronne de cellules colorées autour du nid.", "Miel : en arc au-dessus et sur les bords ; plus clair quand l'alvéole est fermée par la cire.", sansReine ? "Pas de reine : il n'y a plus de ponte fraîche, le couvain se vide." : "La reine : elle va de cellule en cellule et pond un œuf dans chacune."];
  if (loque) leg.push("Loque américaine : opercules affaissés et couvain en mosaïque. Il faut la déclarer."); else if (compte > 0) leg.push(`Points rouge brun : varroas vus pendant ton comptage (${compte.toFixed(1)} pour 100 abeilles).`); else if (!kn) leg.push("Schéma d'une colonie en bonne santé. Visite ta ruche : tu verras son vrai cadre ici.");
  const D = mise(ctx, z, kn ? "Le cadre de ta ruche, en coupe" : "Un cadre de couvain en bonne santé", leg);
  ctx.save(); rogner(ctx, D);
  const F: Zone = { x: D.x + 6, y: D.y + 8, w: D.w - 12, h: D.h - 14 };
  // bois du cadre
  const gb = ctx.createLinearGradient(0, F.y, 0, F.y + F.h); gb.addColorStop(0, "#c89a58"); gb.addColorStop(1, "#a87a3c"); ctx.fillStyle = gb; arrondi(ctx, F.x, F.y, F.w, F.h, 6); ctx.fill(); ctx.strokeStyle = "#6a4418"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#b98a48"; ctx.fillRect(F.x - 2, F.y, F.w + 4, 9);
  const I: Zone = { x: F.x + 7, y: F.y + 12, w: F.w - 14, h: F.h - 19 }; ctx.fillStyle = "#f2dca0"; ctx.fillRect(I.x, I.y, I.w, I.h);
  // la grille d'alvéoles
  const r = borne(I.w / (15 * 1.732), 5, 12), dx = r * 1.732, dy = r * 1.5, cols = Math.floor(I.w / dx) - 1, rows = Math.floor((I.h - r) / dy), ox = I.x + (I.w - (cols - 0.5) * dx) / 2 + dx / 2, oy = I.y + (I.h - (rows - 1) * dy) / 2;
  const a = 0.74 * Math.sqrt(couv) + 0.08, b = 0.58 * Math.sqrt(couv) + 0.07, cible: [number, number][] = [[0, 0], [0, 0], [0, 0], [0, 0]];
  const couleursPollen = ["#f4b400", "#e07a1f", "#c8402b", "#e8d23a", "#8a5ab0"];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const px = ox + i * dx + (j % 2 ? dx / 2 : 0), py = oy + j * dy, u = (px - (I.x + I.w / 2)) / (I.w / 2), v = (py - (I.y + I.h / 2)) / (I.h / 2) - 0.1, d = Math.sqrt((u / a) ** 2 + (v / b) ** 2), h1 = hash(i, j, 1), h2 = hash(i, j, 2);
    let fond = "#f6e4ae", cap = ""; // alvéole vide
    if (d < 1) {
      if (d < 0.46) { fond = "#fbf3d2"; } else { fond = "#e9c987"; cap = loque && h1 < 0.55 ? "#8a6a3a" : "#c99a56"; if (loque && h1 < 0.3) { cap = ""; fond = "#d8c08a"; } }
    } else if (d < 1.3 && h1 < pollen * 1.05 + 0.12 && v > -0.55) { fond = couleursPollen[Math.floor(h2 * couleursPollen.length)]; }
    else if (h1 < corps * 1.15 + 0.06 && (v < 0.05 || Math.abs(u) > 0.78)) { if (h2 < 0.6) { fond = "#f4c23c"; cap = "#fbe9a8"; } else fond = "#e8960c"; }
    hexa(ctx, px, py, r * 0.95); ctx.fillStyle = fond; ctx.fill(); ctx.strokeStyle = "rgba(160,110,40,0.8)"; ctx.lineWidth = 0.9; ctx.stroke();
    if (cap) { hexa(ctx, px, py, r * 0.72); ctx.fillStyle = cap; ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.stroke(); }
    else if (fond === "#e8960c") { ctx.fillStyle = "rgba(255,230,150,0.7)"; ctx.beginPath(); ctx.ellipse(px - r * 0.2, py - r * 0.25, r * 0.28, r * 0.16, -0.5, 0, 7); ctx.fill(); }
    if (d < 0.46 && !sansReine) { if (h2 < 0.5) { ctx.fillStyle = "#fffdf4"; ctx.fillRect(px - r * 0.07, py - r * 0.45, r * 0.14, r * 0.9); } else { ctx.strokeStyle = "#fffdf4"; ctx.lineWidth = r * 0.22; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(px, py, r * 0.38, 0.6, 5.4); ctx.stroke(); } }
    if (compte > 0 && d < 1 && d >= 0.46 && h2 < Math.min(0.2, compte * 0.018)) { ctx.fillStyle = "#6a2a14"; ctx.beginPath(); ctx.ellipse(px + r * 0.55, py - r * 0.35, r * 0.2, r * 0.14, 0.4, 0, 7); ctx.fill(); }
  }
  void cible;
  const cx = I.x + I.w / 2, cy = I.y + I.h / 2 + 0.1 * (I.h / 2);
  // la reine, qui se promène dans le couvain
  if (!sansReine) abeille(ctx, cx + Math.sin(t * 0.5) * I.w * 0.07, cy + Math.cos(t * 0.37) * I.h * 0.05, borne(r * 6, 36, 70), { t, type: "reine", pattes: false, ailes: false });
  const R = 10; trait(ctx, cx - I.w * 0.2, cy - I.h * 0.03, borne(cx - I.w * a * 0.5 - 6, D.x + R + 3, D.x + D.w - R), borne(cy - I.h * b * 0.55, D.y + R + 3, D.y + D.h - R), 1, R);
  trait(ctx, cx + I.w * a * 0.5 * 1.1, cy, borne(cx + I.w * a * 0.5 * 1.25 + 6, D.x + R, D.x + D.w - R - 2), cy + I.h * 0.18, 2, R);
  trait(ctx, cx, I.y + I.h * 0.16, cx + I.w * 0.2, I.y + I.h * 0.08, 3, R); trait(ctx, cx + 8, cy + 8, cx + I.w * 0.12, cy + I.h * 0.3, 4, R);
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------------------------------------------
// 6. Du nectar au miel
// ---------------------------------------------------------------------------------------------------------------------------------
function pMiel(ctx: CanvasRenderingContext2D, z: Zone, t: number) {
  const D = mise(ctx, z, "Du nectar au miel : l'eau s'en va, le sucre reste", [
    "Butinage : la butineuse aspire le nectar (70 à 80 % d'eau) et le garde dans son jabot.",
    "Passage de relais : à la ruche, elle le transmet bouche à bouche ; la salive apporte des enzymes.",
    "Séchage : le nectar est étalé en gouttelettes et les ventileuses battent des ailes pour chasser l'eau.",
    "Opercule : quand le miel est mûr (moins de 18 % d'eau), les abeilles ferment l'alvéole avec de la cire.",
  ]);
  ctx.save(); rogner(ctx, D);
  const deux = D.w < 380, cols = deux ? 2 : 4, rows = deux ? 2 : 1, gh = D.h * (deux ? 0.8 : 0.66), cw = (D.w - 8 * (cols - 1)) / cols, ch = (gh - 8 * (rows - 1)) / rows;
  const sc = (i: number) => ({ x: D.x + (i % cols) * (cw + 8), y: D.y + Math.floor(i / cols) * (ch + 8) });
  const fond = (i: number) => { const { x, y } = sc(i); const g = ctx.createLinearGradient(0, y, 0, y + ch); g.addColorStop(0, i === 0 ? "#cfeefc" : "#fde9b0"); g.addColorStop(1, i === 0 ? "#bfe39a" : "#f6cf72"); ctx.fillStyle = g; ctx.strokeStyle = "#a8742a"; ctx.lineWidth = 1.5; arrondi(ctx, x, y, cw, ch, 12); ctx.fill(); ctx.stroke(); num(ctx, i + 1, x + 11, y + 11, 8.5); return { x, y }; };
  // 1 butinage : une fleur et une abeille
  { const { x, y } = fond(0), fx = x + cw * 0.34, fy = y + ch * 0.46; ctx.strokeStyle = "#4f8f3a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(fx, y + ch); ctx.lineTo(fx, fy); ctx.stroke();
    for (let k = 0; k < 7; k++) { const an = (k / 7) * 6.28 + 0.3; ctx.fillStyle = "#f08ab0"; ctx.beginPath(); ctx.ellipse(fx + Math.cos(an) * ch * 0.14, fy + Math.sin(an) * ch * 0.14, ch * 0.1, ch * 0.055, an, 0, 7); ctx.fill(); }
    ctx.fillStyle = "#f6c23a"; ctx.beginPath(); ctx.arc(fx, fy, ch * 0.065, 0, 7); ctx.fill(); abeille(ctx, x + cw * 0.64, fy - ch * 0.12 + Math.sin(t * 2) * 3, Math.min(cw * 0.5, ch * 0.7), { t, pattes: false, flip: true });
    texte(ctx, "70 à 80 % d'eau", x + cw / 2, y + ch - 9, Math.min(11, cw / 8), { p: "900", c: "#2f6a8a", w: cw - 10 }); }
  // 2 trophallaxie
  { const { x, y } = fond(1), s = Math.min(cw * 0.5, ch * 0.62); abeille(ctx, x + cw * 0.3, y + ch * 0.55, s, { t, pattes: false, ailes: false }); abeille(ctx, x + cw * 0.74, y + ch * 0.55, s, { t, pattes: false, ailes: false, flip: true });
    const gx = x + cw * 0.52, gy = y + ch * 0.5 + 2; ctx.fillStyle = "rgba(245,200,70,0.95)"; ctx.beginPath(); ctx.arc(gx, gy + Math.sin(t * 4) * 1.5, 4.5, 0, 7); ctx.fill();
    for (let k = 0; k < 4; k++) { ctx.fillStyle = "#c8402b"; ctx.beginPath(); ctx.arc(gx - 8 + k * 5.5, gy - 12 - ((t * 10 + k * 5) % 10), 1.9, 0, 7); ctx.fill(); }
    texte(ctx, "enzymes", gx, y + ch * 0.22, Math.min(10.5, cw / 8.5), { p: "800", c: "#c8402b" }); texte(ctx, "bouche à bouche", x + cw / 2, y + ch - 10, Math.min(10.5, cw / 8.5), { p: "900", c: "#7a3f12", w: cw - 10 }); }
  // 3 séchage : gouttelettes et ventileuse
  { const { x, y } = fond(2), rr = Math.min(cw / 9, ch / 7);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const px = x + cw * 0.18 + i * rr * 1.75 + (j % 2) * rr * 0.87, py = y + ch * 0.4 + j * rr * 1.5; hexa(ctx, px, py, rr); ctx.fillStyle = "#f9d77a"; ctx.fill(); ctx.strokeStyle = "#b07a2a"; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.beginPath(); ctx.arc(px - rr * 0.2, py - rr * 0.2, rr * 0.22, 0, 7); ctx.fill(); }
    abeille(ctx, x + cw * 0.62, y + ch * 0.2, Math.min(cw * 0.32, ch * 0.36), { t, pattes: false });
    ctx.strokeStyle = "rgba(60,130,190,0.65)"; ctx.lineWidth = 1.8; ctx.lineCap = "round"; for (let k = 0; k < 3; k++) { const yy = y + ch * 0.62 + k * 7, ph = (t * 20 + k * 9) % 30; ctx.beginPath(); ctx.moveTo(x + cw * 0.3 + ph, yy); ctx.bezierCurveTo(x + cw * 0.36 + ph, yy - 6, x + cw * 0.42 + ph, yy + 6, x + cw * 0.48 + ph, yy); ctx.stroke(); }
    texte(ctx, "l'eau s'évapore", x + cw / 2, y + ch - 10, Math.min(10.5, cw / 8.5), { p: "900", c: "#2f6a8a", w: cw - 10 }); }
  // 4 opercule
  { const { x, y } = fond(3), rr = Math.min(cw / 6, ch / 4.2); hexa(ctx, x + cw / 2, y + ch * 0.46, rr); ctx.fillStyle = "#e8960c"; ctx.fill(); ctx.strokeStyle = "#8a5a14"; ctx.lineWidth = 2; ctx.stroke(); hexa(ctx, x + cw / 2, y + ch * 0.46, rr * 0.78); const gc = ctx.createRadialGradient(x + cw / 2 - rr * 0.2, y + ch * 0.46 - rr * 0.2, 1, x + cw / 2, y + ch * 0.46, rr); gc.addColorStop(0, "#fffbe6"); gc.addColorStop(1, "#f2dd9a"); ctx.fillStyle = gc; ctx.fill(); ctx.strokeStyle = "rgba(160,110,40,0.7)"; ctx.lineWidth = 1.2; ctx.stroke();
    texte(ctx, "moins de 18 % d'eau", x + cw / 2, y + ch - 10, Math.min(10.5, cw / 8.5), { p: "900", c: "#7a3f12", w: cw - 10 }); }
  // la jauge d'eau : elle descend pendant que le nectar devient du miel
  const gy = D.y + gh + 16, gx = D.x + 6, gw = D.w - 12, p = (Math.sin(t * 0.8) * 0.5 + 0.5), eau = 80 - 62 * p;
  texte(ctx, "Eau dans le nectar puis dans le miel", gx, gy - 8, D.w < 340 ? 10 : 11.5, { a: "left", p: "800", c: "#7a3f12" });
  ctx.fillStyle = "rgba(90,60,20,0.15)"; arrondi(ctx, gx, gy, gw, 14, 7); ctx.fill();
  const gj = ctx.createLinearGradient(gx, 0, gx + gw, 0); gj.addColorStop(0, "#f0b832"); gj.addColorStop(1, "#6ab7e6"); ctx.fillStyle = gj; arrondi(ctx, gx, gy, Math.max(14, (gw * eau) / 80), 14, 7); ctx.fill();
  const lim = gx + (gw * 18) / 80; ctx.strokeStyle = "#c8402b"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(lim, gy - 3); ctx.lineTo(lim, gy + 17); ctx.stroke(); texte(ctx, "18 %", lim, gy + 26, 10, { p: "900", c: "#c8402b" }); texte(ctx, `${Math.round(eau)} %`, gx + gw - 4, gy + 26, 10.5, { a: "right", p: "900", c: "#2f6a8a" });
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------------------------------------------
// 7. La danse frétillante
// ---------------------------------------------------------------------------------------------------------------------------------
function pDanse(ctx: CanvasRenderingContext2D, z: Zone, t: number) {
  const D = mise(ctx, z, "La danse des abeilles : un plan pour trouver les fleurs", [
    "Sur le rayon, à la verticale, la danseuse trace un huit.",
    "Le trait frétillé (au milieu du huit) montre la direction : l'angle avec la verticale est l'angle soleil – ruche – fleurs.",
    "Plus le frétillement dure, plus la source de nectar est éloignée.",
    "Pour une source toute proche, la danse est un simple rond. Les suiveuses sentent et goûtent la danseuse dans le noir.",
  ]);
  ctx.save(); rogner(ctx, D);
  const deux = D.w < 360, pw = deux ? D.w : D.w * 0.5, ph = deux ? D.h * 0.56 : D.h;
  // à gauche (ou en haut) : le rayon vertical
  const R: Zone = { x: D.x, y: D.y, w: pw - (deux ? 0 : 6), h: ph - (deux ? 6 : 0) }; const gr = ctx.createLinearGradient(R.x, R.y, R.x, R.y + R.h); gr.addColorStop(0, "#f3d98a"); gr.addColorStop(1, "#e0b45a"); ctx.fillStyle = gr; ctx.strokeStyle = "#8a5a14"; ctx.lineWidth = 2; arrondi(ctx, R.x, R.y, R.w, R.h, 10); ctx.fill(); ctx.stroke();
  const rr = Math.min(R.w, R.h) / 17; for (let j = 0; j < 14; j++) for (let i = 0; i < 12; i++) { const px = R.x + 8 + i * rr * 1.732 + (j % 2) * rr * 0.866, py = R.y + 8 + j * rr * 1.5; if (px > R.x + R.w - 6 || py > R.y + R.h - 6) continue; hexa(ctx, px, py, rr * 0.92); ctx.strokeStyle = "rgba(150,100,30,0.35)"; ctx.lineWidth = 0.8; ctx.stroke(); }
  const cx = R.x + R.w / 2, cy = R.y + R.h * 0.56, th = (48 * Math.PI) / 180, L = Math.min(R.w, R.h) * 0.4, lobe = L * 0.55;
  // la verticale et la direction de la danse
  ctx.setLineDash([5, 4]); ctx.strokeStyle = "rgba(60,40,10,0.55)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx, cy + L * 0.5); ctx.lineTo(cx, cy - L * 1.15); ctx.stroke(); ctx.setLineDash([]);
  const dx = Math.sin(th), dy = -Math.cos(th); ctx.strokeStyle = "#c8402b"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - dx * L * 0.5, cy - dy * L * 0.5); ctx.lineTo(cx + dx * L * 0.5, cy + dy * L * 0.5); ctx.stroke();
  ctx.strokeStyle = "rgba(200,64,43,0.7)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, L * 0.42, -Math.PI / 2, -Math.PI / 2 + th); ctx.stroke(); texte(ctx, "θ", cx + Math.sin(th / 2) * L * 0.62, cy - Math.cos(th / 2) * L * 0.62, 12, { p: "900", c: "#c8402b" });
  // le huit
  ctx.strokeStyle = "rgba(122,63,18,0.5)"; ctx.lineWidth = 1.6; const nx = Math.cos(th);
  void nx;
  // courbe en huit : axe = direction (dx,dy), largeur = perpendiculaire (-dy,dx)
  const pt = (a: number): [number, number] => { const along = Math.sin(2 * a) * L * 0.5, perp = Math.sin(a) * lobe * 0.8; return [cx + dx * along + -dy * perp, cy + dy * along + dx * perp]; };
  ctx.beginPath(); for (let k = 0; k <= 80; k++) { const [px, py] = pt((k / 80) * 6.283); if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.stroke();
  const a0 = (t * 0.9) % 6.283, [bx, by] = pt(a0), [bx2, by2] = pt(a0 + 0.05); abeille(ctx, bx, by, Math.min(R.w, R.h) * 0.2, { t, pattes: false, angle: Math.atan2(by2 - by, bx2 - bx) });
  for (let k = 0; k < 3; k++) { const aa = 0.8 + k * 2.1 + Math.sin(t * 0.4 + k) * 0.2, rx = Math.cos(aa) * L * 0.95, ry = Math.sin(aa) * L * 0.9; abeille(ctx, cx + rx * 0.9, cy + ry * 0.9, Math.min(R.w, R.h) * 0.11, { t: t + k, pattes: false, angle: aa + 3.14 }); }
  num(ctx, 1, R.x + R.w - 14, R.y + 14, 8.5); num(ctx, 2, cx + dx * L * 0.5 + 16, cy + dy * L * 0.5 - 4, 8.5); num(ctx, 4, R.x + 14, R.y + 14, 8.5);
  // à droite (ou en bas) : la carte vue du ciel
  const M: Zone = deux ? { x: D.x, y: D.y + ph + 4, w: D.w, h: D.h - ph - 4 } : { x: D.x + pw + 6, y: D.y, w: D.w - pw - 6, h: D.h };
  const gm = ctx.createLinearGradient(M.x, M.y, M.x, M.y + M.h); gm.addColorStop(0, "#d6efc2"); gm.addColorStop(1, "#a9d98c"); ctx.fillStyle = gm; ctx.strokeStyle = "#5f9a45"; ctx.lineWidth = 2; arrondi(ctx, M.x, M.y, M.w, M.h, 10); ctx.fill(); ctx.stroke();
  const hx = M.x + M.w * 0.5, hy = M.y + M.h * 0.78, sl = Math.min(M.w, M.h) * 0.58, sx = hx + Math.sin(0.0) * sl, sy = hy - sl;
  ctx.fillStyle = "#f6c23a"; ctx.beginPath(); ctx.arc(sx, sy + 4, 9, 0, 7); ctx.fill(); for (let k = 0; k < 10; k++) { const aa = (k / 10) * 6.28; ctx.strokeStyle = "#f6a81a"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(sx + Math.cos(aa) * 12, sy + 4 + Math.sin(aa) * 12); ctx.lineTo(sx + Math.cos(aa) * 17, sy + 4 + Math.sin(aa) * 17); ctx.stroke(); }
  const fx = hx + Math.sin(th) * sl * 0.95, fy = hy - Math.cos(th) * sl * 0.95;
  ctx.setLineDash([4, 4]); ctx.strokeStyle = "#7a3f12"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(sx, sy + 12); ctx.stroke(); ctx.setLineDash([]); ctx.strokeStyle = "#c8402b"; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(fx, fy); ctx.stroke();
  ctx.strokeStyle = "rgba(200,64,43,0.8)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(hx, hy, sl * 0.3, -Math.PI / 2, -Math.PI / 2 + th); ctx.stroke(); texte(ctx, "θ", hx + Math.sin(th / 2) * sl * 0.4, hy - Math.cos(th / 2) * sl * 0.4, 12, { p: "900", c: "#c8402b" });
  emoji(ctx, "🌸", fx, fy, 22); emoji(ctx, "🏠", hx, hy + 4, 24); texte(ctx, "soleil", sx, sy - 14, 10, { p: "900", c: "#a8700a" }); texte(ctx, "fleurs", fx + 4, fy - 20, 10, { p: "900", c: "#c8402b" });
  num(ctx, 3, M.x + M.w - 14, M.y + M.h - 14, 8.5);
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------------------------------------------
// 8. Le cycle du varroa
// ---------------------------------------------------------------------------------------------------------------------------------
function varroa(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = "#5a2a12"; ctx.lineWidth = Math.max(1, s * 0.07); ctx.lineCap = "round";
  for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(sd * s * 0.35, -s * 0.2 + k * s * 0.17); ctx.lineTo(sd * s * 0.7, -s * 0.28 + k * s * 0.22 + (k < 2 ? -s * 0.1 : s * 0.1)); ctx.stroke(); }
  const g = ctx.createRadialGradient(-s * 0.1, -s * 0.15, 1, 0, 0, s * 0.55); g.addColorStop(0, "#b8582a"); g.addColorStop(1, "#6a2a14"); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.5, s * 0.36, 0, 0, 7); ctx.fill(); ctx.strokeStyle = "#3a1608"; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.3)"; ctx.beginPath(); ctx.ellipse(-s * 0.15, -s * 0.12, s * 0.16, s * 0.08, -0.4, 0, 7); ctx.fill(); ctx.restore();
}
function nymphe(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, age: number) {
  ctx.save(); ctx.translate(x, y); const g = ctx.createLinearGradient(0, -s, 0, s); g.addColorStop(0, age < 0.5 ? "#fffaf0" : "#e8dcc4"); g.addColorStop(1, age < 0.5 ? "#f0e6cc" : "#9a8460"); ctx.fillStyle = g; ctx.strokeStyle = "rgba(120,90,40,0.7)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.42, s * 0.8, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, -s * 0.5, s * 0.3, s * 0.28, 0, 0, 7); ctx.fill(); ctx.stroke();
  if (age >= 0.5) { ctx.fillStyle = "rgba(60,40,20,0.55)"; ctx.beginPath(); ctx.ellipse(-s * 0.14, -s * 0.52, s * 0.07, s * 0.1, 0, 0, 7); ctx.ellipse(s * 0.14, -s * 0.52, s * 0.07, s * 0.1, 0, 0, 7); ctx.fill(); }
  ctx.restore();
}
function pVarroa(ctx: CanvasRenderingContext2D, z: Zone, t: number) {
  const D = mise(ctx, z, "Le varroa : un parasite qui se cache dans le couvain", [
    "Phorésie : la femelle varroa voyage accrochée à une abeille adulte et se nourrit de son hémolymphe.",
    "Elle entre dans une alvéole de larve juste avant la fermeture de l'opercule (les cellules de faux-bourdons l'attirent).",
    "Enfermée, elle pond : le premier œuf, environ 3 jours après l'operculation, donne un mâle. Il reste environ 12 jours dans le couvain d'ouvrière, 15 dans celui de faux-bourdon.",
    "À la naissance de l'abeille, 1 ou 2 filles matures sortent et recommencent (2 à 3 cycles dans sa vie). À La Réunion, il est arrivé en 2017.",
  ]);
  ctx.save(); rogner(ctx, D);
  const deux = D.w < 380, cols = deux ? 2 : 4, rows = deux ? 2 : 1, gh = D.h * (deux ? 0.86 : 0.8), cw = (D.w - 8 * (cols - 1)) / cols, ch = (gh - 8 * (rows - 1)) / rows;
  const titres = ["Sur l'abeille", "Avant l'opercule", "Dans l'alvéole fermée", "À la naissance"];
  for (let i = 0; i < 4; i++) {
    const x = D.x + (i % cols) * (cw + 8), y = D.y + Math.floor(i / cols) * (ch + 8), cx = x + cw / 2, cy = y + ch * 0.5, rr = Math.min(cw * 0.34, ch * 0.3);
    const g = ctx.createLinearGradient(0, y, 0, y + ch); g.addColorStop(0, "#fff3cf"); g.addColorStop(1, "#f1d58c"); ctx.fillStyle = g; ctx.strokeStyle = "#a8742a"; ctx.lineWidth = 1.5; arrondi(ctx, x, y, cw, ch, 12); ctx.fill(); ctx.stroke(); num(ctx, i + 1, x + 11, y + 11, 8.5);
    texte(ctx, titres[i], cx, y + ch - 10, Math.min(10.5, cw / 8.2), { p: "900", c: "#7a3f12", w: cw - 8 });
    if (i === 0) { abeille(ctx, cx + 4, cy - 2, Math.min(cw * 0.7, ch * 0.9), { t, pattes: false }); varroa(ctx, cx - cw * 0.06, cy - ch * 0.12, Math.min(cw * 0.14, ch * 0.18)); }
    if (i === 1) { hexa(ctx, cx, cy, rr); ctx.fillStyle = "#e9c987"; ctx.fill(); ctx.strokeStyle = "#8a5a14"; ctx.lineWidth = 2; ctx.stroke(); nymphe(ctx, cx, cy, rr * 0.7, 0.2); varroa(ctx, cx + Math.sin(t * 2) * rr * 0.25, cy - rr * 0.25 - ((t * 4) % 6), Math.min(cw * 0.12, ch * 0.16)); ctx.strokeStyle = "#c8402b"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - rr * 0.6, cy + rr * 1.15); ctx.lineTo(cx, cy + rr * 0.95); ctx.lineTo(cx + rr * 0.6, cy + rr * 1.15); ctx.stroke(); }
    if (i === 2) { hexa(ctx, cx, cy, rr); ctx.fillStyle = "#c99a56"; ctx.fill(); ctx.strokeStyle = "#8a5a14"; ctx.lineWidth = 2; ctx.stroke(); ctx.save(); hexa(ctx, cx, cy, rr * 0.88); ctx.clip(); ctx.fillStyle = "#f4ead0"; ctx.fillRect(cx - rr, cy - rr, rr * 2, rr * 2); nymphe(ctx, cx, cy, rr * 0.72, 0.7); varroa(ctx, cx - rr * 0.45, cy + rr * 0.35, rr * 0.34); varroa(ctx, cx + rr * 0.48, cy + rr * 0.1, rr * 0.22); ctx.restore(); texte(ctx, "≈ 12 j", cx, cy - rr * 1.25, Math.min(10.5, cw / 8), { p: "900", c: "#c8402b" }); }
    if (i === 3) { abeille(ctx, cx + 4, cy - ch * 0.08, Math.min(cw * 0.6, ch * 0.74), { t, pattes: false, ailes: false }); varroa(ctx, cx - cw * 0.22, cy + ch * 0.2, Math.min(cw * 0.12, ch * 0.14)); varroa(ctx, cx + cw * 0.05, cy + ch * 0.26, Math.min(cw * 0.12, ch * 0.14)); }
  }
  texte(ctx, "Des alvéoles de faux-bourdons : le piège préféré du varroa", D.x + D.w / 2, D.y + gh + 12, D.w < 340 ? 9.5 : 11, { p: "800", c: "#7a3f12", w: D.w - 8 });
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------------------------------------------
// 9. Les ennemis de la ruche
// ---------------------------------------------------------------------------------------------------------------------------------
function pEnnemis(ctx: CanvasRenderingContext2D, z: Zone, t: number) {
  const cartes: [string, string, string, string][] = [
    ["🕷️", "Varroa", "Compter, puis traiter hors miellée", "#f9d7c4"], ["🪲", "Petit coléoptère", "Piège, déclarer, détruire", "#e6e0c4"], ["🐜", "Fourmis", "Coupelles d'eau aux pieds", "#f2c9b0"],
    ["🦠", "Loque américaine", "Déclarer, ne pas déplacer", "#e8d0e8"], ["🌀", "Cyclone", "Sangler avant l'alerte rouge", "#cfe3f2"], ["🍃", "Faim", "Sirop sans hausse en place", "#dcecc4"],
  ];
  const D = mise(ctx, z, "Les ennemis de la ruche et la bonne réponse", [
    "Varroa (arrivé en 2017) : un acarien qui affaiblit les abeilles ; on le compte puis on le traite.",
    "Petit coléoptère des ruches (Aethina tumida, signalé en 2022) : on le déclare ; il est de moins d'un centimètre.",
    "Fourmis : elles pillent le miel ; les coupelles d'eau les arrêtent.",
    "Loque américaine : maladie réglementée du couvain ; la ruche suspecte ne se déplace jamais.",
    "Cyclone : les ruches sanglées résistent beaucoup mieux au vent.",
    "Faim : sans fleurs, la colonie a besoin de sirop, mais jamais avec les hausses en place.",
  ]);
  ctx.save(); rogner(ctx, D);
  const cols = D.w < 300 ? 2 : 3, rows = Math.ceil(cartes.length / cols), cw = (D.w - 8 * (cols - 1)) / cols, ch = (D.h - 8 * (rows - 1)) / rows;
  cartes.forEach(([e, nom, rep, col], i) => {
    const x = D.x + (i % cols) * (cw + 8), y = D.y + Math.floor(i / cols) * (ch + 8);
    ctx.fillStyle = col; ctx.strokeStyle = "#a8742a"; ctx.lineWidth = 1.5; arrondi(ctx, x, y, cw, ch, 12); ctx.fill(); ctx.stroke(); num(ctx, i + 1, x + 11, y + 11, 8.5);
    emoji(ctx, e, x + cw / 2, y + ch * 0.34 + Math.sin(t * 2 + i) * 1.5, Math.min(ch * 0.34, 30));
    texte(ctx, nom, x + cw / 2, y + ch * 0.62, Math.min(12.5, cw / 7.2), { p: "900", w: cw - 8 });
    bloc(ctx, rep, x + 6, y + ch * 0.7, cw - 12, Math.min(10.5, cw / 9.5), "#5a3a14", 1.12, 700, 2);
  });
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------------------------------------------
// 10. Le calendrier des fleurs de l'île (la date du jeu s'y repère)
// ---------------------------------------------------------------------------------------------------------------------------------
function pCalendrier(ctx: CanvasRenderingContext2D, z: Zone, t: number, o: OptPlanche) {
  const D = mise(ctx, z, "Le calendrier des fleurs et des saisons de La Réunion", [
    "Baies roses (faux poivrier) : la grande miellée de la côte, surtout en mars et avril.",
    "Letchis : les vergers fleurissent en août et septembre ; le miel est clair et cristallise vite.",
    "Forêt : des fleurs variées toute l'année, mais peu de nectar à la fois (tan rouge, bois de couleur).",
    "Saison chaude et cyclonique : de novembre à avril environ, on sangle les ruches.",
    "Déclaration annuelle des ruches : du 1er septembre au 31 décembre.",
  ]);
  ctx.save(); rogner(ctx, D);
  const MOIS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"], lw = Math.min(88, D.w * 0.27), gx = D.x + lw, gw = D.w - lw - 4, cw = gw / 12;
  const lignes: [string, string, [number, number, number][]][] = [
    ["🌸 Baies roses", "#e86a94", [[2, 4, 1], [5, 6, 0.35]]], ["🌳 Letchis", "#e9b35a", [[7, 8, 1]]], ["🌲 Forêt", "#5aa860", [[0, 11, 0.45]]],
    ["🌀 Cyclones", "#6a8fc2", [[10, 11, 0.8], [0, 3, 0.8]]], ["📋 Déclaration", "#9a7ac2", [[8, 11, 0.8]]],
  ];
  const top = D.y + 22, rh = Math.min(30, (D.h - 56) / lignes.length);
  MOIS.forEach((m, i) => texte(ctx, m, gx + cw * (i + 0.5), D.y + 10, 11, { p: "900", c: "#7a3f12" }));
  lignes.forEach(([nom, col, plages], i) => {
    const y = top + i * (rh + 5); ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.15)"; ctx.fillRect(D.x, y - 2, D.w, rh + 4);
    texte(ctx, nom, D.x + 3, y + rh / 2, D.w < 340 ? 9.5 : 11.5, { a: "left", p: "900", w: lw - 6 });
    for (const [a, b, f] of plages) { ctx.globalAlpha = 0.35 + 0.65 * f; ctx.fillStyle = col; arrondi(ctx, gx + cw * a + 1, y + 2, cw * (b - a + 1) - 2, rh - 4, 6); ctx.fill(); ctx.globalAlpha = 1; }
    num(ctx, i + 1, D.x + D.w - 11, y + rh / 2, 8);
  });
  // aujourd'hui dans le jeu
  const m = o.etat ? dateDe(o.etat.jour).mois : 2, xn = gx + cw * (m + 0.5 + (o.etat ? (dateDe(o.etat.jour).jour - 15) / 60 : 0));
  ctx.strokeStyle = "#c8402b"; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(xn, D.y + 18); ctx.lineTo(xn, top + lignes.length * (rh + 5)); ctx.stroke();
  const pulse = 3 + Math.sin(t * 5) * 1.2; ctx.fillStyle = "#c8402b"; ctx.beginPath(); ctx.arc(xn, top + lignes.length * (rh + 5) + 4, pulse, 0, 7); ctx.fill();
  texte(ctx, "Tu es ici", borne(xn, D.x + 30, D.x + D.w - 30), top + lignes.length * (rh + 5) + 18, 10.5, { p: "900", c: "#c8402b" });
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------------------------------------------
// 11. De la ruche au pot
// ---------------------------------------------------------------------------------------------------------------------------------
function pFiliere(ctx: CanvasRenderingContext2D, z: Zone, t: number) {
  const D = mise(ctx, z, "De la ruche au pot : le chemin du miel", [
    "Récolte : on enfume doucement, puis on retire les hausses dont le miel est bien fermé.",
    "Désoperculer : on retire la fine cire des alvéoles au couteau ; cette cire se récupère.",
    "Extraire : l'extracteur tourne et la force centrifuge fait sortir le miel sans abîmer les rayons.",
    "Décanter : le miel repose quelques jours en maturateur ; on écume les bulles et la cire.",
    "Mise en pot et étiquette : pots propres et secs, avec le bon nom de fleur. Puis vente à l'étal, aux clients ou en vrac.",
  ]);
  ctx.save(); rogner(ctx, D);
  const etapes: [string, string][] = [["🌸", "Fleurs"], ["🐝", "Ruche"], ["📦", "Récolte"], ["🔪", "Désoperculer"], ["🌀", "Extraire"], ["🛢️", "Décanter"], ["🫙", "Mise en pot"], ["🏷️", "Étiquette"], ["🛒", "Vente"]];
  const cols = D.w < 340 ? 3 : 5, rows = Math.ceil(etapes.length / cols), cw = (D.w - 14 * (cols - 1)) / cols, ch = Math.min((D.h - 14 * (rows - 1)) / rows, cw * 1.05);
  const oy = D.y + (D.h - (rows * ch + (rows - 1) * 14)) / 2, repere = [0, 0, 1, 2, 3, 4, 5, 5, 5];
  const centre = (i: number): [number, number] => { const r = Math.floor(i / cols), c = r % 2 ? cols - 1 - (i % cols) : i % cols; return [D.x + c * (cw + 14) + cw / 2, oy + r * (ch + 14) + ch / 2]; };
  for (let i = 0; i < etapes.length - 1; i++) { const [x1, y1] = centre(i), [x2, y2] = centre(i + 1); ctx.strokeStyle = "rgba(168,116,42,0.8)"; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.lineDashOffset = -t * 14; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]); }
  etapes.forEach(([e, nom], i) => {
    const [cx, cy] = centre(i), g = ctx.createLinearGradient(0, cy - ch / 2, 0, cy + ch / 2); g.addColorStop(0, "#fff3cf"); g.addColorStop(1, "#f1d58c");
    ctx.fillStyle = g; ctx.strokeStyle = "#a8742a"; ctx.lineWidth = 1.8; arrondi(ctx, cx - cw / 2, cy - ch / 2, cw, ch, 12); ctx.fill(); ctx.stroke();
    emoji(ctx, e, cx, cy - ch * 0.1 + Math.sin(t * 2 + i) * 1.4, Math.min(ch * 0.4, 30)); texte(ctx, nom, cx, cy + ch * 0.32, Math.min(11.5, cw / 7), { p: "900", w: cw - 6 });
    if (repere[i] > 0 && (i === 2 || i === 3 || i === 4 || i === 5 || i === 6)) num(ctx, repere[i], cx - cw / 2 + 10, cy - ch / 2 + 10, 8);
  });
  ctx.restore();
}

export const PLANCHES: Planche[] = [
  { id: "abeille", titre: "L'abeille", court: "Anatomie", emoji: "🐝", faits: ["abeille"], toujours: true, dessiner: pAbeille },
  { id: "ruche", titre: "La ruche éclatée", court: "La ruche", emoji: "🏠", faits: ["ruche", "hausse"], toujours: true, dessiner: pRuche },
  { id: "castes", titre: "Reine, ouvrière, faux-bourdon", court: "Les castes", emoji: "👑", faits: ["reine", "couvain", "castes"], dessiner: pCastes },
  { id: "metiers", titre: "Les métiers d'une ouvrière", court: "Les métiers", emoji: "🧹", faits: ["metiers", "visite"], dessiner: pMetiers },
  { id: "coupe", titre: "Le cadre en coupe", court: "Cadre en coupe", emoji: "🔬", faits: ["visite", "coupe"], dessiner: pCoupe },
  { id: "miel", titre: "Du nectar au miel", court: "Nectar et miel", emoji: "🍯", faits: ["mur", "nectar"], dessiner: pMiel },
  { id: "danse", titre: "La danse des abeilles", court: "La danse", emoji: "💃", faits: ["danse", "baies"], dessiner: pDanse },
  { id: "varroa", titre: "Le cycle du varroa", court: "Le varroa", emoji: "🕷️", faits: ["varroa", "compte"], dessiner: pVarroa },
  { id: "ennemis", titre: "Les ennemis de la ruche", court: "Les ennemis", emoji: "🛡️", faits: ["fourmis", "loque", "cyclone", "coleoptere", "traitement"], dessiner: pEnnemis },
  { id: "calendrier", titre: "Le calendrier des fleurs", court: "Calendrier", emoji: "📅", faits: ["letchi", "transhumance", "declaration"], dessiner: pCalendrier },
  { id: "filiere", titre: "De la ruche au pot", court: "Ruche au pot", emoji: "🫙", faits: ["desoperculer", "extracteur", "decanter", "pots"], dessiner: pFiliere },
];
export const planche = (id: string) => PLANCHES.find((p) => p.id === id);
/** Une planche est ouverte quand un des faits du carnet qui s'y rapporte a été découvert (les deux premières le sont d'emblée). */
export const plancheOuverte = (p: Planche, faits: string[]) => !!p.toujours || p.faits.some((f) => faits.includes(f));
