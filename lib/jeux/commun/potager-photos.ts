// Mon potager péi : les vraies plantes du Directeur d'effets (Potager péi, modèles Blender), photographiées à huit âges sur fond transparent.
// Images fabriquées par outils/plantes-jeux/ du dépôt kwelafe-game-studio : ne pas les retoucher à la main. Tant qu'une image n'est pas arrivée, le jeu garde son dessin d'avant.
export const AGES = [0.08, 0.18, 0.3, 0.43, 0.56, 0.7, 0.85, 1];
/** Hauteur du sol dans chaque image (0 en haut, 1 en bas) : donnée par le studio photo. */
const PIED: Record<string, number[]> = {
  carotte: [0.975, 0.975, 0.975, 0.975, 0.975, 0.975, 0.974, 0.973], tomate: [0.975, 0.97, 0.975, 0.975, 0.975, 0.966, 0.974, 0.939],
  brede: [0.901, 0.937, 0.946, 0.965, 0.96, 0.919, 0.93, 0.939], chou: [0.903, 0.938, 0.959, 0.97, 0.962, 0.97, 0.966, 0.949],
  piment: [0.955, 0.973, 0.975, 0.975, 0.96, 0.899, 0.891, 0.902], chouchou: [0.772, 0.772, 0.772, 0.772, 0.772, 0.772, 0.772, 0.772],
  patate: [0.975, 0.975, 0.944, 0.847, 0.781, 0.727, 0.701, 0.731], ananas: [0.941, 0.951, 0.953, 0.954, 0.954, 0.954, 0.952, 0.949],
  songe: [0.972, 0.89, 0.935, 0.95, 0.954, 0.956, 0.949, 0.959], fraise: [0.913, 0.752, 0.783, 0.83, 0.861, 0.757, 0.631, 0.643],
};
const COTE = 256, imgs = new Map<string, HTMLImageElement>(), secs = new Map<string, HTMLCanvasElement>();
function image(nom: string): HTMLImageElement | null {
  if (typeof Image === "undefined") return null;
  let im = imgs.get(nom); if (!im) { im = new Image(); im.decoding = "async"; im.src = `/jeux/potager/${nom}.webp`; imgs.set(nom, im); }
  return im.complete && im.naturalWidth > 0 ? im : null;
}
/** À appeler au début d'un niveau : seulement les cultures du niveau. */
export function chargerPlantes(ids: string[]) { for (const id of ids) if (PIED[id]) { image(id); image(id + "-recolte"); } }

/** La même bande, jaunie : la plante a soif. Fabriquée une fois par culture. */
function assoiffee(id: string, im: HTMLImageElement): CanvasImageSource {
  let c = secs.get(id); if (c) return c;
  c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext("2d"); if (!x) return im;
  x.drawImage(im, 0, 0); x.globalCompositeOperation = "source-atop"; x.fillStyle = "rgba(188,150,62,0.42)"; x.fillRect(0, 0, c.width, c.height); secs.set(id, c); return c;
}
export type OptPhoto = { sec: boolean; vent: number };
/** Dessine la plante à son âge a (0 à 1), pied au sol en (cx, pied), dans une case de côté s. Rend false si l'image n'est pas là. */
export function photoCulture(ctx: CanvasRenderingContext2D, id: string, cx: number, pied: number, s: number, a: number, t: number, o: OptPhoto): boolean {
  const im = PIED[id] && image(id); if (!im) return false;
  let i = AGES.findIndex((g) => g > a) - 1; if (a >= 1) i = AGES.length - 1; else if (i < 0) i = 0;
  const suiv = Math.min(AGES.length - 1, i + 1), u = suiv === i ? 0 : (a - AGES[i]) / (AGES[suiv] - AGES[i]), fondu = Math.max(0, Math.min(1, (u - 0.6) / 0.4));
  const src = o.sec ? assoiffee(id, im) : im, taille = s * (0.34 + 0.54 * Math.min(1, a / 0.7));      // elle grandit, puis se remplit
  const pli = (Math.sin(t * 2 + cx * 0.05) * 0.018 + Math.sin(t * 5.3 + cx * 0.11) * 0.03 * o.vent) * (1 + o.vent) + (o.sec ? 0.07 : 0);
  ctx.save(); ctx.translate(cx, pied); ctx.transform(1, 0, -pli, o.sec ? 0.92 : 1, 0, 0);      // le pied reste en terre, le haut penche avec le vent
  const vue = (k: number, al: number) => { if (al <= 0) return; ctx.globalAlpha = al; ctx.drawImage(src, k * COTE, 0, COTE, COTE, -taille / 2, Math.min(-taille * PIED[id][k], s * 0.13 - taille), taille, taille); };   // rien ne déborde sous la case
  vue(i, 1 - fondu * fondu); vue(suiv === i ? -1 : suiv, suiv === i ? 0 : 1 - (1 - fondu) * (1 - fondu));
  ctx.restore(); return true;
}
/** Le légume ou le fruit cueilli, centré en (0, 0) dans un carré de côté s. Rend false si l'image n'est pas là. */
export function photoRecolte(ctx: CanvasRenderingContext2D, id: string, s: number): boolean {
  const im = PIED[id] && image(id + "-recolte"); if (!im) return false;
  ctx.drawImage(im, -s / 2, -s / 2, s, s); return true;
}
