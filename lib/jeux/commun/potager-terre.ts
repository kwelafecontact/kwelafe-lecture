// Mon potager péi : la terre, la paille, le bois du cadre et quatre vraies mauvaises herbes, modelés et photographiés dans Blender
// (outils/plantes-jeux/terre.py du dépôt kwelafe-game-studio). Chaque fonction rend false tant que son image n'est pas arrivée : le jeu garde alors son dessin d'avant.
const imgs = new Map<string, HTMLImageElement>();
function image(nom: string): HTMLImageElement | null {
  if (typeof Image === "undefined") return null;
  let im = imgs.get(nom); if (!im) { im = new Image(); im.decoding = "async"; im.src = `/jeux/potager/terre/${nom}.webp`; imgs.set(nom, im); }
  return im.complete && im.naturalWidth > 0 ? im : null;
}
export function chargerTerre() { for (const n of ["dure", "meuble", "trou", "paille", "tas", "butte", "bois", "herbes"]) image(n); }
/** Les herbes sont-elles arrivées ? */
export const terrePrete = () => !!image("herbes");

const prets = new Map<string, HTMLCanvasElement>();
/** Une image préparée une seule fois à sa taille d'écran : redessiner la grande photo à chaque pas coûterait trop. */
function pret(cle: string, w: number, h: number, faire: (g: CanvasRenderingContext2D, w: number, h: number) => void): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const k = `${cle}-${w}-${h}`; let c = prets.get(k); if (c) return c;
  if (prets.size > 40) prets.clear();
  c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); if (!g) return null;
  g.imageSmoothingQuality = "high"; faire(g, w, h); prets.set(k, c); return c;
}
const ech = (ctx: CanvasRenderingContext2D) => { const m = ctx.getTransform(); return Math.max(1, Math.min(3, Math.round(Math.hypot(m.a, m.b) * 4) / 4)); };
const eclaircir = (g: CanvasRenderingContext2D, w: number, h: number, a: number) => { g.fillStyle = `rgba(226,170,112,${a})`; g.fillRect(0, 0, w, h); };
const ombre = (g: CanvasRenderingContext2D, w: number, h: number) => { const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, "rgba(0,0,0,0.42)"); d.addColorStop(0.09, "rgba(0,0,0,0.05)"); d.addColorStop(0.8, "rgba(0,0,0,0)"); d.addColorStop(1, "rgba(0,0,0,0.16)"); g.fillStyle = d; g.fillRect(0, 0, w, h); };   // la terre est un peu plus bas que le bois

/** Le fond d'une parcelle. v : numéro de la case (deux terres différentes) ; fatigue : terre plus claire. Le contour arrondi est déjà découpé par le jeu. */
export function photoSol(ctx: CanvasRenderingContext2D, nom: "dure" | "meuble", x: number, y: number, s: number, v: number, fatigue = false): boolean {
  const im = image(nom); if (!im) return false; const p = Math.ceil(s * ech(ctx)), q = im.naturalHeight;
  const c = pret(`${nom}${v % 2}${fatigue ? "f" : ""}`, p, p, (g) => { g.drawImage(im, (v % 2) * q, 0, q, q, 0, 0, p, p); if (nom === "meuble") eclaircir(g, p, p, 0.13); if (fatigue) { g.fillStyle = "rgba(214,190,150,0.42)"; g.fillRect(0, 0, p, p); } ombre(g, p, p); });
  if (!c) return false; ctx.drawImage(c, x, y, s, s); return true;
}
/** La terre fine apparaît sous le doigt : masque = petit calque des carreaux déjà grattés, agrandi et lissé. Refait seulement quand un carreau change. */
export function photoGratte(ctx: CanvasRenderingContext2D, masque: HTMLCanvasElement, neuf: boolean, garde: { c?: HTMLCanvasElement }, x: number, y: number, s: number, v: number): boolean {
  const im = image("meuble"); if (!im) return false;
  if (neuf || !garde.c) {
    const p = Math.min(320, Math.ceil(s * ech(ctx))), c = garde.c || document.createElement("canvas"); c.width = c.height = p; const g = c.getContext("2d"); if (!g) return false;
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(masque, 0, 0, p, p); g.globalCompositeOperation = "source-in"; const q = im.naturalHeight; g.drawImage(im, (v % 2) * q, 0, q, q, 0, 0, p, p); g.globalCompositeOperation = "source-atop"; eclaircir(g, p, p, 0.13); garde.c = c;
  }
  ctx.drawImage(garde.c, x, y, s, s); return true;
}
/** Le trou : la vraie cavité, découpée en douceur dans la photo de la terre creusée. f : 0 (rien) à 1 (creusé). */
export function photoTrou(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, f: number): boolean {
  const im = image("trou"); if (!im) return false; const p = Math.ceil(s * 0.6 * ech(ctx)), N = im.naturalHeight, w = 0.6, x0 = 0.5 - w / 2, y0 = 0.62 - w / 2;
  const c = pret("trou", p, p, (g) => { g.drawImage(im, x0 * N, y0 * N, w * N, w * N, 0, 0, p, p); eclaircir(g, p, p, 0.13);
    g.save(); g.translate(p / 2, p / 2); g.scale(1, 0.70); const b = g.createRadialGradient(0, 0, 0, 0, 0, p * 0.46); b.addColorStop(0, "rgba(12,5,2,0.72)"); b.addColorStop(0.5, "rgba(12,5,2,0.62)"); b.addColorStop(0.66, "rgba(12,5,2,0)"); b.addColorStop(0.74, "rgba(236,184,128,0.34)"); b.addColorStop(1, "rgba(236,184,128,0)"); g.fillStyle = b; g.fillRect(-p, -p, 2 * p, 2 * p); g.restore();   // le fond dans l'ombre, la terre sortie en couronne : lisible dans une petite case
    g.globalCompositeOperation = "destination-in"; g.translate(p / 2, p / 2); g.scale(1, 0.72); const d = g.createRadialGradient(0, 0, p * 0.36, 0, 0, p * 0.49); d.addColorStop(0, "#000"); d.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = d; g.fillRect(-p, -p, 2 * p, 2 * p); });
  if (!c) return false; const k = s * w * f; ctx.drawImage(c, x - k / 2, y - k / 2, k, k); return true;
}
/** Un tas de terre (« tas », haut) ou la terre tassée sur la graine (« butte », basse), posé au sol en (x, y), demi-largeur r. */
export function photoTas(ctx: CanvasRenderingContext2D, nom: "tas" | "butte", x: number, y: number, r: number, al = 1): boolean {
  const im = image(nom); if (!im) return false; const p = Math.max(24, Math.ceil(r * 2.35 * ech(ctx) / 16) * 16), c = pret(nom, p, p, (g) => { g.drawImage(im, 0, 0, p, p); g.globalCompositeOperation = "source-atop"; eclaircir(g, p, p, 0.30); }); if (!c) return false;   // la terre fraîche, plus claire que le sol
  const k = r * 2.35; ctx.save(); ctx.globalAlpha *= al; ctx.fillStyle = "rgba(0,0,0,0.42)"; ctx.beginPath(); ctx.ellipse(x + r * 0.1, y + r * 0.16, r * 1.05, r * 0.42, 0, 0, 7); ctx.fill(); ctx.drawImage(c, x - k / 2, y - k * 0.56, k, k); ctx.restore(); return true;
}
/** Le paillage : une couche de vraies pailles, la terre se voit au travers. */
export function photoPaille(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, v: number): boolean {
  const im = image("paille"); if (!im) return false; const p = Math.ceil(s * ech(ctx));
  const c = pret("paille" + (v % 2), p, p, (g) => { if (v % 2) { g.translate(p, p); g.rotate(Math.PI); } g.globalAlpha = 0.35; g.filter = "brightness(0)"; g.drawImage(im, p * 0.012 * (v % 2 ? -1 : 1), p * 0.016 * (v % 2 ? -1 : 1), p, p); g.globalAlpha = 1; g.filter = "none"; g.drawImage(im, 0, 0, p, p); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(104,76,42,0.30)"; g.fillRect(0, 0, p, p); g.globalCompositeOperation = "destination-out"; g.translate(p * 0.5, p * 0.80); g.scale(1, 0.42); const d = g.createRadialGradient(0, 0, 0, 0, 0, p * 0.34); d.addColorStop(0, "rgba(0,0,0,0.85)"); d.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = d; g.fillRect(-p, -p, 2 * p, 2 * p); });   // on ne paille pas contre la tige : la terre reste visible au pied
  if (!c) return false; ctx.drawImage(c, x, y, s, s); return true;
}
/** Les planches du carré potager. Le chemin arrondi est découpé par l'appelant. */
export function photoBois(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): boolean {
  const im = image("bois"); if (!im) return false; const e = ech(ctx), W = Math.ceil(w * e), Hh = Math.ceil(h * e);
  const c = pret("bois", W, Hh, (g) => {
    const N = im.naturalHeight, pl = N / 7, b = Math.min(11 * e, Hh / 4);   // une planche par côté, le reste dans l'ombre entre les parcelles
    g.fillStyle = "#4a2f1a"; g.fillRect(0, 0, W, Hh); for (let k = 0, yy = 0; yy < Hh; k++, yy += b * 2) { g.globalAlpha = 0.75; g.drawImage(im, 0, pl * (k % 6) + pl * 0.5, N, pl * 0.98, 0, yy, W, b * 2); }
    g.globalAlpha = 1; const cote = (k: number, l: number) => { g.drawImage(im, 0, pl * (k + 0.56), N, pl * 0.88, 0, 0, l, b); const d = g.createLinearGradient(0, 0, 0, b); d.addColorStop(0, "rgba(255,232,190,0.35)"); d.addColorStop(0.18, "rgba(255,232,190,0)"); d.addColorStop(0.75, "rgba(0,0,0,0)"); d.addColorStop(1, "rgba(0,0,0,0.45)"); g.fillStyle = d; g.fillRect(0, 0, l, b); };
    g.save(); g.translate(0, Hh); g.rotate(-Math.PI / 2); cote(3, Hh); g.restore(); g.save(); g.translate(W, 0); g.rotate(Math.PI / 2); cote(4, Hh); g.restore();
    cote(1, W); g.save(); g.translate(W, Hh); g.rotate(Math.PI); cote(2, W); g.restore();
  });
  if (!c) return false; ctx.drawImage(c, x, y, w, h); return true;
}

/** Huit images dans la bande : gros chiendent, oumine, piquant, herbe à bouc (deux pieds de chaque). Le sol est à 75 % de l'image, les racines sont dessous. */
const SOL = 0.752;
/** Quelle herbe pour cette touffe : deux espèces dominent dans chaque parcelle, comme dans un vrai carreau. */
export const quelleHerbe = (parcelle: number, a: number) => { const u = Math.abs(Math.sin((a + 1) * 12.9898 + parcelle * 78.233) * 43758.5453) % 1, e = u < 0.55 ? parcelle % 4 : u < 0.85 ? (parcelle + 1) % 4 : Math.floor(u * 97) % 4; return e * 2 + (Math.floor(u * 1000) % 2); };
function bande(im: HTMLImageElement, c: number, ctx: CanvasRenderingContext2D) { const p = Math.max(48, Math.min(192, Math.ceil(c * ech(ctx) / 16) * 16)); return pret("herbes", p * 8, p, (g) => g.drawImage(im, 0, 0, p * 8, p)); }
/** Une herbe plantée : pied en (x, y), hauteur h, penchée de `pli` pixels au sommet. */
export function photoHerbe(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, n: number, pli: number): boolean {
  const im = image("herbes"); if (!im) return false; const c = h / 0.62, b = bande(im, c, ctx); if (!b) return false; const p = b.height, q = p * (SOL + 0.012);
  ctx.save(); ctx.translate(x, y); ctx.transform(1, 0, -pli / h, 1, 0, 0); ctx.drawImage(b, n * p, 0, p, q, -c / 2, -c * SOL, c, c * (SOL + 0.012)); ctx.restore(); return true;
}
/** L'herbe arrachée, entière, avec ses racines : dessinée autour de l'origine. */
export function photoArrachee(ctx: CanvasRenderingContext2D, h: number, n: number): boolean {
  const im = image("herbes"); if (!im) return false; const c = h / 0.62, b = bande(im, c, ctx); if (!b) return false; const p = b.height; ctx.drawImage(b, n * p, 0, p, p, -c / 2, -c * 0.6, c, c); return true;
}
