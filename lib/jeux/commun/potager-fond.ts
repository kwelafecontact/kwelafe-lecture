// Mon potager péi : le fond. Vraies montagnes de La Réunion vues depuis l'Entre-Deux (relief de la carte 3D des labos), kour en herbe avec son chemin et ses cannes, nuages.
// Tout est modelé et photographié dans Blender (outils/plantes-jeux/paysage.py du dépôt kwelafe-game-studio). Tant que les images manquent, le jeu garde son dessin d'avant.
const imgs = new Map<string, HTMLImageElement>();
function image(nom: string): HTMLImageElement | null {
  if (typeof Image === "undefined") return null;
  let im = imgs.get(nom); if (!im) { im = new Image(); im.decoding = "async"; im.src = `/jeux/potager/fond/${nom}.webp`; imgs.set(nom, im); }
  return im.complete && im.naturalWidth > 0 ? im : null;
}
export function chargerFond() { for (const n of ["montagnes", "kour", "nuage-1", "nuage-2", "nuage-3"]) image(n); }

type Rvb = [number, number, number];
const hex = (h: string): Rvb => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rvb, mel = (a: Rvb, b: Rvb, t: number): Rvb => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * Math.max(0, Math.min(1, t))) as Rvb, css = (c: Rvb, a = 1) => `rgba(${c.map(Math.round).join(",")},${a})`;
const J = ["#3f8fd6", "#9ccdf0", "#dcecf2"].map(hex), S = ["#5a7fc0", "#f0b48a", "#ffd9a0"].map(hex), N = ["#1c2250", "#5a4a86", "#d98a78"].map(hex), G = ["#7f8c9b", "#a9b4bd", "#c4ccd0"].map(hex);
/** Hauteur de l'horizon dans l'image de la kour, et de l'œil dans celle des montagnes. */
const HOR_K = 0.176, HOR_M = 0.783;
let fond: HTMLCanvasElement | null = null, cleFond = "";
/** L'horizon de la kour à l'écran (0 à 1) : le sol commence là. */
export const horizonFond = (paysage: boolean) => (paysage ? 0.29 : 0.40);

/** Ciel, soleil, nuages, montagnes et kour. Rend false si les images ne sont pas arrivées. soleil : 0 (matin) à 1 (fin d'après-midi) ; nuit : 0 à 0,4. */
export function photoFond(ctx: CanvasRenderingContext2D, p: { L: number; H: number; t: number; nuit: number; vent: number; couvert: number; soleil: number }): boolean {
  const mo = image("montagnes"), ko = image("kour"); if (!mo || !ko || typeof document === "undefined") return false;
  const { L, H, t, vent, couvert } = p, n = Math.min(1, p.nuit / 0.4), soir = Math.max(0, p.soleil - 0.55) / 0.45, paysage = L > H * 1.15, yh = H * horizonFond(paysage), gris = couvert * (1 - n * 0.7);
  // le ciel, plus profond en haut, clair à l'horizon ; il monte jusque sous le bandeau du score
  const c = [0, 1, 2].map((i) => mel(mel(mel(J[i], S[i], soir), N[i], n), G[i], gris * 0.8)), g = ctx.createLinearGradient(0, -80, 0, yh); g.addColorStop(0, css(c[0])); g.addColorStop(0.62, css(c[1])); g.addColorStop(1, css(c[2])); ctx.fillStyle = g; ctx.fillRect(0, -80, L, yh + 90);
  // le soleil : un disque et son halo, sans rayons dessinés ; le soir il passe derrière la crête
  const u = Math.min(L, H), sx = L * (0.86 - p.soleil * 0.18), sy = yh * (0.30 + 0.35 * p.soleil + 0.42 * n), sr = u * 0.026, col = mel(mel([255, 252, 232], [255, 214, 140], soir), [255, 150, 90], n), cl = 1 - gris * 0.85;
  ctx.save(); for (const [k, a] of [[10, 0.30], [4, 0.45], [1.7, 0.9]]) { const h = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr * k); h.addColorStop(0, css(col, a * cl)); h.addColorStop(1, css(col, 0)); ctx.fillStyle = h; ctx.fillRect(sx - sr * k, sy - sr * k, sr * k * 2, sr * k * 2); } ctx.restore();
  ctx.fillStyle = css(col, cl); ctx.beginPath(); ctx.arc(sx, sy, sr, 0, 7); ctx.fill();
  // les nuages dérivent avec l'alizé, devant le ciel et derrière les montagnes
  for (let k = 0; k < 4; k++) { const im = image("nuage-" + (1 + (k % 3))); if (!im) continue; const w = u * (0.34 + 0.10 * ((k * 7) % 3)), h = w * im.naturalHeight / im.naturalWidth, x = ((t * (3 + k * 1.3) * (1 + vent * 2) + k * L * 0.31) % (L + w)) - w; ctx.globalAlpha = (0.92 - 0.45 * n) * (1 - gris * 0.25); ctx.drawImage(im, x, yh * (0.04 + 0.17 * ((k * 2) % 4)) - h * 0.2, w, h); }
  if (gris > 0.02) { ctx.globalAlpha = gris * 0.55; ctx.fillStyle = css(G[1]); ctx.fillRect(0, -80, L, yh + 80); }
  ctx.globalAlpha = 1;
  // (le calque monte 80 points au-dessus du jeu, comme le ciel)
  // montagnes et kour, assemblées et teintées une fois, puis réutilisées tant que la lumière ne change pas d'un cran
  const m = ctx.getTransform(), e = Math.max(1, Math.min(2, Math.hypot(m.a, m.b))), qn = Math.round(n * 12), qs = Math.round(soir * 8), qg = Math.round(gris * 6), cle = [Math.round(L * e), Math.round(H * e), qn, qs, qg].join();
  if (cle !== cleFond || !fond) {
    fond = fond || document.createElement("canvas"); const W = Math.round(L * e), Hh = Math.round((H + 80) * e); if (fond.width !== W || fond.height !== Hh) { fond.width = W; fond.height = Hh; } const f = fond.getContext("2d"); if (!f) return false;
    f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = "source-over"; f.globalAlpha = 1; f.clearRect(0, 0, W, Hh); f.imageSmoothingQuality = "high";
    const y0 = (yh + 80) * e, wm = Math.max(W, Hh * 0.80), hm = wm * mo.naturalHeight / mo.naturalWidth; f.drawImage(mo, (W - wm) * 0.42, y0 - hm * HOR_M, wm, hm);
    const kk = Math.max(W / ko.naturalWidth, (Hh - y0) / (ko.naturalHeight * (1 - HOR_K))), wk = ko.naturalWidth * kk, hk = ko.naturalHeight * kk; f.drawImage(ko, (W - wk) / 2, y0 - hk * HOR_K, wk, hk);
    f.globalCompositeOperation = "source-atop"; const voile = (coul: Rvb, a: number, mode: GlobalCompositeOperation) => { if (a <= 0) return; f.globalCompositeOperation = mode; f.globalAlpha = a; f.fillStyle = css(coul); f.fillRect(0, 0, W, Hh); };
    // « multiply » remplirait aussi le ciel vide : on teinte sur la seule matière déjà posée
    voile([255, 150, 70], qs / 8 * 0.20 * (1 - n), "source-atop"); voile([120, 130, 140], qg / 6 * 0.28, "source-atop"); voile([20, 26, 62], qn / 12 * 0.60, "source-atop"); f.globalAlpha = 1; cleFond = cle;
  }
  ctx.drawImage(fond, 0, -80, L, H + 80); return true;
}
