// Mon potager péi : les outils des boutons, l'épouvantail, le filet, la graine, la jeune pousse et le paille-en-queue, modelés et photographiés dans Blender
// (outils/plantes-jeux/outils.py du dépôt kwelafe-game-studio). Chaque fonction rend false tant que son image manque : le jeu garde alors son dessin d'avant.
import { arrondi } from "./moteur2d";
const imgs = new Map<string, HTMLImageElement>(), ORDRE = ["herbes", "gratter", "trouer", "semer", "reboucher", "arroser", "recolter", "engrais", "pailler", "filet", "epouvantail", "loupe"];
function image(nom: string): HTMLImageElement | null {
  if (typeof Image === "undefined") return null;
  let im = imgs.get(nom); if (!im) { im = new Image(); im.decoding = "async"; im.src = `/jeux/potager/outils/${nom}.webp`; imgs.set(nom, im); }
  return im.complete && im.naturalWidth > 0 ? im : null;
}
export function chargerOutils() { for (const n of ["outils", "epouvantail", "cage", "graine", "pousse", "paille-en-queue"]) image(n); }

/** Un outil centré en (x, y), côté c. */
export function photoOutil(ctx: CanvasRenderingContext2D, id: string, x: number, y: number, c: number): boolean {
  const im = image("outils"), k = ORDRE.indexOf(id); if (!im || k < 0) return false; const p = im.naturalHeight; ctx.drawImage(im, k * p, 0, p, p, x - c / 2, y - c / 2, c, c); return true;
}
/** Le bouton d'un outil : image à gauche et nom à droite, ou image au-dessus du nom quand le bouton est étroit et haut (le nom reste lisible sur téléphone). */
export function boutonOutil(ctx: CanvasRenderingContext2D, z: { x: number; y: number; w: number; h: number }, id: string, nom: string, o: { fond: string; appui: number }): boolean {
  if (!image("outils")) return false; const pile = z.w < 112 && z.h >= 46, s = 1 - o.appui * 0.06, ic = pile ? Math.min(z.h * 0.58, 40) : Math.min(z.h * 0.86, z.w * 0.32, 46);
  ctx.save(); ctx.translate(z.x + z.w / 2, z.y + z.h / 2); ctx.scale(s, s); ctx.shadowColor = "rgba(0,0,0,0.3)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4; ctx.fillStyle = o.fond; arrondi(ctx, -z.w / 2, -z.h / 2, z.w, z.h, Math.min(18, z.h / 2)); ctx.fill(); ctx.shadowColor = "transparent";
  const libre = pile ? z.w - 10 : z.w - ic - 20; let t = pile ? 13.5 : 16; const police = () => { ctx.font = `800 ${t}px Nunito, system-ui, sans-serif`; }; police(); while (ctx.measureText(nom).width > libre && t > 9) { t -= 0.5; police(); }
  ctx.fillStyle = "#3a2412"; ctx.textBaseline = "middle";
  if (pile) { photoOutil(ctx, id, 0, -z.h * 0.5 + 4 + ic / 2, ic); ctx.textAlign = "center"; ctx.fillText(nom, 0, z.h / 2 - 5 - t * 0.5); }
  else { const w = ctx.measureText(nom).width, x0 = -(ic + 6 + w) / 2; photoOutil(ctx, id, x0 + ic / 2, 0, ic); ctx.textAlign = "left"; ctx.fillText(nom, x0 + ic + 6, 1); }
  ctx.restore(); return true;
}
/** Une grande image posée au sol en (x, bas), haute de h, penchée de `pli` (part de sa hauteur). pied : hauteur du sol dans l'image. */
function pose(ctx: CanvasRenderingContext2D, nom: string, pied: number, x: number, bas: number, h: number, pli: number): boolean {
  const im = image(nom); if (!im) return false; ctx.save(); ctx.translate(x, bas); ctx.transform(1, 0, -pli, 1, 0, 0); ctx.drawImage(im, -h / 2, -h * pied, h, h); ctx.restore(); return true;
}
export const photoEpouvantail = (ctx: CanvasRenderingContext2D, x: number, bas: number, h: number, t: number, vent: number) => pose(ctx, "epouvantail", 0.975, x, bas, h, Math.sin(t * 2.2) * 0.02 * (0.5 + vent * 2.5));
export const photoFilet = (ctx: CanvasRenderingContext2D, x: number, bas: number, s: number) => pose(ctx, "cage", 0.958, x, bas, s, 0);
export const photoGraine = (ctx: CanvasRenderingContext2D, x: number, y: number, c: number) => pose(ctx, "graine", 0.5, x, y, c, 0);
export const photoPousse = (ctx: CanvasRenderingContext2D, x: number, bas: number, h: number, t: number) => pose(ctx, "pousse", 0.971, x, bas, h, Math.sin(t * 2 + x) * 0.05);
/** Le paille-en-queue : il plane, puis donne quelques coups d'ailes. 8 images de battement, 2 de vol plané. */
export function photoPailleEnQueue(ctx: CanvasRenderingContext2D, x: number, y: number, c: number, t: number, nuit: number): boolean {
  const im = image("paille-en-queue"); if (!im) return false; const p = im.naturalHeight, u = t % 3.4, k = u < 1.75 ? Math.floor(u * 4.6 * 8) % 8 : t % 1.4 < 0.7 ? 8 : 9;
  ctx.save(); ctx.globalAlpha *= 1 - nuit * 0.8; ctx.drawImage(im, k * p, 0, p, p, x - c * 0.62, y - c / 2, c, c); ctx.restore(); return true;
}
