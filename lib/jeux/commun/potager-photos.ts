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

// ------------------------------------------------------------ les animaux et le décor : bandes d'images tirées des modèles du Directeur (outils/plantes-jeux/animer.cjs)
const VIVANTS = ["merle", "abeille", "coccinelle", "coccinelle-vol", "papillon-1", "papillon-2", "papillon-3", "ver", "puceron", "cocotier", "bananier", "letchi", "kaz"];
const vivant = (nom: string) => image("vivant/" + nom);
export function chargerVivants() { for (const n of VIVANTS) vivant(n); }
/** Image k d'une bande de carrés, centrée en (0, 0), côté c. */
function vue(ctx: CanvasRenderingContext2D, im: HTMLImageElement, k: number, c: number, dy = 0) { const p = im.naturalHeight; ctx.drawImage(im, k * p, 0, p, p, -c / 2, -c / 2 + dy, c, c); }
/** Le merle Maurice (huppe noire, joue rouge) : 8 images de vol, 2 debout, 4 qui picorent, 1 qui crie. s : la taille du jeu (les pattes touchent le sol à 0,52 s). */
export function photoMerle(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, o: { pose: "vol" | "sol" | "pique"; dir?: number; p?: number; peur?: number }): boolean {
  const im = vivant("merle"); if (!im) return false;
  const vol = o.pose === "vol", k = vol ? Math.floor(t * 40) % 8 : o.pose === "pique" ? 10 + Math.min(3, Math.floor((o.p ?? 0) * 3.99)) : t % 3.2 < 2.5 ? 8 : 9, c = s * 2.05;
  ctx.save(); ctx.translate(x, y); if (!vol) { ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.beginPath(); ctx.ellipse(0, s * 0.54, s * 0.42, s * 0.07, 0, 0, 7); ctx.fill(); }
  ctx.scale(o.dir ?? 1, 1); vue(ctx, im, o.peur && !vol ? 14 : k, c, vol ? 0 : s * 0.05); ctx.restore(); return true;
}
export function photoAbeille(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number, dir = 1, inclin = 0): boolean {
  const im = vivant("abeille"); if (!im) return false; ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1); ctx.rotate(inclin); vue(ctx, im, Math.floor(t * 34) % 6, r * 2.3); ctx.restore(); return true;
}
/** Vue de dessus ; ang : 0 = elle regarde vers le haut (l'image la montre tournée vers la droite). */
export function photoCoccinelle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number, ang = 0, ailes = false): boolean {
  const im = vivant(ailes ? "coccinelle-vol" : "coccinelle"); if (!im) return false; ctx.save(); ctx.translate(x, y); ctx.rotate(ang - Math.PI / 2); vue(ctx, im, Math.floor(t * (ailes ? 26 : 9)) % (ailes ? 6 : 4), r * (ailes ? 5.6 : 2.3)); ctx.restore(); return true;
}
export function photoPapillon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number, sorte: number, ang = 0): boolean {
  const im = vivant("papillon-" + (1 + (sorte % 3))); if (!im) return false; ctx.save(); ctx.translate(x, y); ctx.rotate(ang); vue(ctx, im, Math.floor(t * 20) % 8, r * 3.4); ctx.restore(); return true;
}
export function photoPucerons(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, t: number, n: number): boolean {
  const im = vivant("puceron"); if (!im) return false; const h = (i: number, g: number) => { const v = Math.sin(i * 127.1 + g * 311.7) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < n; i++) { const a = h(i, 31) * 6.283, d = s * (0.06 + 0.14 * h(i, 32)); ctx.save(); ctx.translate(cx + Math.cos(a) * d + Math.sin(t * 1.6 + i * 2) * s * 0.008, cy + Math.sin(a) * d * 0.8 + Math.cos(t * 1.3 + i) * s * 0.006); ctx.rotate(h(i, 33) * 6.283 + Math.sin(t + i) * 0.2); vue(ctx, im, 0, s * 0.085); ctx.restore(); }
  return true;
}
/** Le ver sort de terre jusqu'à h (0 à 1) et se balance. y : le niveau du sol. */
export function photoVer(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, h: number, sens = 1): boolean {
  const im = vivant("ver"); if (!im) return false; if (h <= 0.02) return true; const c = s * 0.40, p = im.naturalHeight, u = Math.sin(t * 2.2), k = Math.round((u * 0.5 + 0.5) * 3);
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = "rgba(50,28,14,0.6)"; ctx.beginPath(); ctx.ellipse(0, s * 0.004, s * 0.055, s * 0.02, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.rect(-c, -c * 1.2, c * 2, c * 1.2); ctx.clip(); ctx.transform(sens, 0, -Math.sin(t * 2.2 + 0.6) * 0.12, 1, 0, 0); ctx.drawImage(im, k * p, 0, p, p, -c / 2, -c + c * (1 - Math.min(1, h)), c, c); ctx.restore(); return true;
}
const decors = new Map<string, { h: number; n: number; c: HTMLCanvasElement }>();
/** Le décor réduit une fois à sa taille d'écran et teinté pour la nuit (paliers d'un seizième) : redessiner une grande image à chaque pas coûterait trop. */
function decorPret(nom: string, im: HTMLImageElement, px: number, nuit: number): CanvasImageSource {
  if (typeof document === "undefined") return im;
  const n = Math.round(Math.min(1, Math.max(0, nuit)) * 16), h = Math.min(im.naturalHeight, Math.ceil(px / 16) * 16), cle = nom + "-" + h; let d = decors.get(cle);
  if (d && d.n === n) return d.c;
  if (!d) { if (decors.size > 12) decors.clear(); d = { h, n: -1, c: document.createElement("canvas") }; d.c.width = d.c.height = h; decors.set(cle, d); }
  const g = d.c.getContext("2d"); if (!g) return im;
  d.n = n; g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.clearRect(0, 0, h, h); g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, h, h);
  if (n) { g.globalCompositeOperation = "source-atop"; g.globalAlpha = (n / 16) * 0.6; g.fillStyle = "#141c3a"; g.fillRect(0, 0, h, h); }
  return d.c;
}
/** Un arbre ou la kaz : pied au sol en (x, y), haut de l'image h ; le vent le penche, la nuit l'assombrit. pied : hauteur du sol dans l'image. */
export function photoDecor(ctx: CanvasRenderingContext2D, nom: "cocotier" | "bananier" | "letchi" | "kaz", x: number, y: number, h: number, t: number, vent: number, nuit: number, sens = 1): boolean {
  const im = vivant(nom); if (!im) return false; const pied = { cocotier: 0.945, bananier: 0.923, letchi: 0.902, kaz: 0.905 }[nom];
  const pli = nom === "kaz" ? 0 : Math.sin(t * 0.9 + x * 0.02) * 0.012 + Math.sin(t * 2.7 + x * 0.05) * 0.03 * vent;
  ctx.save(); ctx.translate(x, y); ctx.transform(sens, 0, -pli, 1, 0, 0); ctx.drawImage(decorPret(nom, im, h * Math.max(1, Math.abs(ctx.getTransform().d)), nuit), -h / 2, -h * pied, h, h);
  ctx.restore(); return true;
}
