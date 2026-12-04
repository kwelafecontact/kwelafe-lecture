// Outils communs aux jeux d'action et de gestion « péi » du 3 décembre 2026 :
// sauvegarde sur l'appareil, record, défi du jour, carnet de faits, boutons et décors dessinés.
// Que des cadeaux : jamais de reproche, une série ne se perd pas pour deux jours d'oubli.
import type { Progression } from "./moteur2d";
import { arrondi, texteContour } from "./moteur2d";
import { jourReunion } from "../../jour";

export type Defi = { txt: string; cle: string; cible: number };
export type Fait = { titre: string; texte: string };

type Sauv = { record: number; serie: number; dernier: string; defi: { date: string; fait: boolean } | null; faits: number[]; jetons: number; extra: Record<string, unknown> };
const jourNum = (d: string) => Math.floor(Date.parse(d + "T00:00:00Z") / 86400e3);

/** Progression d'un jeu : record, défi du jour (le même pour tout le monde), carnet de faits vérifiés, série de jours. */
export function creerProgression(id: string, nomCarnet: string, defis: Defi[], faits: Fait[], symbole = "🏆") {
  const CLE = "kwpei_" + id;
  let s: Sauv = { record: 0, serie: 0, dernier: "", defi: null, faits: [], jetons: 0, extra: {} };
  const charger = () => { try { const v = JSON.parse(localStorage.getItem(CLE) || "null"); if (v && typeof v === "object") s = { ...s, ...v, faits: Array.isArray(v.faits) ? v.faits : [], extra: v.extra || {} }; } catch { /* rien */ } };
  const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify(s)); } catch { /* rien */ } };
  if (typeof window !== "undefined") charger();
  const defiDuJour = (): Defi & { fait: boolean } => {
    const j = jourReunion();
    if (!s.defi || s.defi.date !== j) { s.defi = { date: j, fait: false }; sauver(); }
    return { ...defis[jourNum(j) % defis.length], fait: s.defi.fait };
  };
  const serieVivante = () => (s.dernier && jourNum(jourReunion()) - jourNum(s.dernier) <= 3 ? s.serie : 0);
  const progression: Progression = {
    monnaie: () => `${symbole} record ${s.record}`,
    defi: () => { const d = defiDuJour(); return d.fait ? `Défi du jour réussi : ${d.txt}. À demain !` : `Défi du jour : ${d.txt}`; },
    boutique: () => [],
    acheter: () => false,
    nomCarnet,
    texteCarnet: (o, t) => `${o}/${t} pages ouvertes. Chaque partie peut t'en ouvrir une nouvelle.`,
    carnet: () => ({ titre: nomCarnet, total: faits.length, pages: faits.map((f, i) => (s.faits.includes(i) ? `${f.titre} : ${f.texte}` : null)) }),
  };
  /** À appeler à la fin d'une partie : renvoie les lignes à afficher et le fait du carnet. */
  function bilan(score: number, mesures: Record<string, number>, rnd: () => number) {
    charger();
    const lignes: string[] = [];
    if (score > s.record) { if (s.record > 0) lignes.push(`Nouveau record : ${score} !`); s.record = score; }
    const d = defiDuJour();
    if (!d.fait && (mesures[d.cle] ?? 0) >= d.cible) { s.defi!.fait = true; lignes.push("Défi du jour réussi !"); }
    const auj = jourReunion();
    if (s.dernier !== auj) { const ecart = s.dernier ? jourNum(auj) - jourNum(s.dernier) : 99; s.serie = ecart <= 3 ? s.serie + 1 : 1; s.dernier = auj; if (s.serie >= 2) lignes.push(`🔥 ${s.serie} jours de suite`); }
    const restants = faits.map((_, i) => i).filter((i) => !s.faits.includes(i));
    let idx: number, neuf = false;
    if (restants.length) { idx = restants[Math.floor(rnd() * restants.length)]; s.faits.push(idx); neuf = true; } else idx = Math.floor(rnd() * faits.length);
    sauver();
    const f = faits[idx];
    return { lignes, savoir: { titre: neuf ? `Nouveau dans ton carnet (${s.faits.length}/${faits.length})` : f.titre, texte: neuf ? `${f.titre} : ${f.texte}` : f.texte }, serie: serieVivante(), fait: f, neuf, nbFaits: s.faits.length, total: faits.length };
  }
  const extra = {
    lire: <T,>(k: string, defaut: T): T => { charger(); return (s.extra[k] as T) ?? defaut; },
    ecrire: (k: string, v: unknown) => { s.extra[k] = v; sauver(); },
  };
  return { progression, bilan, defiDuJour, record: () => { charger(); return s.record; }, extra };
}

/** Étoiles d'après trois paliers (1, 2 ou 3 étoiles, 0 si le premier n'est pas atteint). */
export const etoiles3 = (v: number, p: [number, number, number]) => (v >= p[2] ? 3 : v >= p[1] ? 2 : v >= p[0] ? 1 : 0);

/** Bouton rond ou arrondi qui reste toujours à l'écran (zone tactile large, loin des bords). */
export type Zone = { x: number; y: number; w: number; h: number };
export const dedans = (z: Zone, x: number, y: number) => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h;
export function bouton(ctx: CanvasRenderingContext2D, z: Zone, texte: string, o: { fond?: string; encre?: string; taille?: number; actif?: boolean; appui?: number } = {}) {
  const actif = o.actif !== false, s = 1 - (o.appui || 0) * 0.06;
  ctx.save();
  ctx.translate(z.x + z.w / 2, z.y + z.h / 2); ctx.scale(s, s);
  ctx.shadowColor = "rgba(0,0,0,0.3)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  ctx.fillStyle = actif ? o.fond || "#ffd65a" : "rgba(255,255,255,0.45)";
  arrondi(ctx, -z.w / 2, -z.h / 2, z.w, z.h, Math.min(18, z.h / 2)); ctx.fill();
  ctx.shadowColor = "transparent";
  let t = o.taille || 16;
  ctx.font = `800 ${t}px Nunito, system-ui, sans-serif`;
  while (ctx.measureText(texte).width > z.w - 10 && t > 9) { t--; ctx.font = `800 ${t}px Nunito, system-ui, sans-serif`; }
  ctx.fillStyle = actif ? o.encre || "#3a2412" : "rgba(60,40,20,0.55)"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(texte, 0, 1);
  ctx.restore();
}

/** Emoji centré (pour les personnages et objets simples). */
export function emoji(ctx: CanvasRenderingContext2D, e: string, x: number, y: number, t: number, rot = 0, alpha = 1) {
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.rotate(rot);
  ctx.font = `${t}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(e, 0, 0); ctx.restore();
}

/** Bandeau du haut : consigne courte, jamais sous les boutons. */
export function consigne(ctx: CanvasRenderingContext2D, t: string, cx: number, y: number, taille = 17, maxW = 300) {
  ctx.font = `800 ${taille}px Nunito, system-ui, sans-serif`;
  const mots = t.split(" "), lignes: string[] = []; let cur = "";
  for (const m of mots) { const essai = cur ? cur + " " + m : m; if (cur && ctx.measureText(essai).width > maxW) { lignes.push(cur); cur = m; } else cur = essai; }
  if (cur) lignes.push(cur);
  lignes.forEach((l, i) => texteContour(ctx, l, cx, y + i * taille * 1.3, taille, "#fff"));
}

/** Silhouette de montagnes en bandes (décor). `dec` fait glisser le paysage. */
export function montagnes(ctx: CanvasRenderingContext2D, L: number, y: number, h: number, couleur: string, graine: number, dec = 0, pic = 6) {
  ctx.fillStyle = couleur; ctx.beginPath(); ctx.moveTo(0, y + h * 2);
  for (let x = -20; x <= L + 20; x += 16) {
    const u = (x + dec) / L;
    ctx.lineTo(x, y - h * (0.5 + 0.5 * Math.sin(u * pic + graine) * Math.cos(u * pic * 0.37 + graine * 2)) );
  }
  ctx.lineTo(L + 20, y + h * 2); ctx.closePath(); ctx.fill();
}

/** Nombre aléatoire déterministe (graine) pour les niveaux et les défis. */
export function graine(g: number) { let s = g >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Marge de sécurité (px) entre les boutons et les bords de l'écran. */
export const MARGE = 20;
/** Hauteur réservée en haut de l'écran pour les boutons, le score et les infos du jeu. */
export const HAUT = 128;
export const borne = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Disposition des jeux de gestion : une scène et n boutons. En portrait la scène est en haut et les boutons en dessous (2 colonnes) ;
 *  en paysage, la scène est à gauche et les boutons à droite, empilés. Rien ne touche les bords de l'écran. */
export function disposition(L: number, H: number, n: number, colonnes = 2, colPaysage = 1): { scene: Zone; boutons: Zone[]; paysage: boolean } {
  const paysage = L > H * 1.25, m = MARGE, g = 8;
  if (paysage) {
    const cp = colPaysage, lignes = Math.ceil(n / cp), cw = Math.min(cp === 1 ? 250 : 130, (L * 0.5 - (cp - 1) * g) / cp), bw = cw * cp + (cp - 1) * g, sx = L - bw - m, hb = Math.min(58, (H - HAUT - m - (lignes - 1) * g) / lignes);
    return { paysage, scene: { x: m, y: HAUT, w: sx - 2 * m, h: H - HAUT - m }, boutons: Array.from({ length: n }, (_, i) => ({ x: sx + (i % cp) * (cw + g), y: HAUT + Math.floor(i / cp) * (hb + g), w: cw, h: hb })) };
  }
  const lignes = Math.ceil(n / colonnes), hb = Math.min(60, Math.max(44, H * 0.075)), zoneB = lignes * (hb + g), bw = (L - 2 * m - (colonnes - 1) * g) / colonnes;
  return { paysage, scene: { x: m, y: HAUT, w: L - 2 * m, h: H - zoneB - HAUT - m - 6 }, boutons: Array.from({ length: n }, (_, i) => ({ x: m + (i % colonnes) * (bw + g), y: H - m - zoneB + g + Math.floor(i / colonnes) * (hb + g), w: bw, h: hb })) };
}

/** Boutique permanente (pièces gagnées de partie en partie, rangées sur l'appareil). */
export type Article = { id: string; ic: string; nom: string; txt: string; prix: number[] };
export function creerBoutique(id: string, articles: Article[], symbole = "🪙") {
  const CLE = "kwpei_boutique_" + id;
  let s: { pieces: number; niv: Record<string, number> } = { pieces: 0, niv: {} };
  const charger = () => { try { const v = JSON.parse(localStorage.getItem(CLE) || "null"); if (v && typeof v === "object") s = { pieces: +v.pieces || 0, niv: v.niv || {} }; } catch { /* rien */ } };
  const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify(s)); } catch { /* rien */ } };
  if (typeof window !== "undefined") charger();
  return {
    niveau: (a: string) => { charger(); return s.niv[a] || 0; },
    pieces: () => { charger(); return s.pieces; },
    gagner: (n: number) => { charger(); s.pieces += Math.max(0, Math.round(n)); sauver(); },
    monnaie: () => `${s.pieces} ${symbole}`,
    boutique: () => { charger(); return articles.map((a) => { const n = s.niv[a.id] || 0, prix = n < a.prix.length ? a.prix[n] : null; return { id: a.id, ic: a.ic, nom: a.nom, txt: a.txt, niveau: n, max: a.prix.length, prix, peut: prix != null && s.pieces >= prix }; }); },
    acheter: (a: string) => { charger(); const art = articles.find((x) => x.id === a); if (!art) return false; const n = s.niv[a] || 0; if (n >= art.prix.length || s.pieces < art.prix[n]) return false; s.pieces -= art.prix[n]; s.niv[a] = n + 1; sauver(); return true; },
  };
}

/** Coupe un texte en lignes qui tiennent dans maxW (la police doit déjà être réglée sur le contexte). */
export function coupe(ctx: CanvasRenderingContext2D, t: string, maxW: number): string[] {
  const lignes: string[] = []; let cur = "";
  for (const m of t.split(" ")) { const essai = cur ? cur + " " + m : m; if (cur && ctx.measureText(essai).width > maxW) { lignes.push(cur); cur = m; } else cur = essai; }
  if (cur) lignes.push(cur); return lignes;
}
/** Écrit un paragraphe centré dans une zone, en réduisant la taille jusqu'à ce que tout tienne. Renvoie la taille retenue. */
export function paragrapheDans(ctx: CanvasRenderingContext2D, t: string, z: Zone, taille = 20, couleur = "#fff", contour = true): number {
  let s = taille, l: string[] = [];
  for (; s >= 11; s--) { ctx.font = `800 ${s}px Nunito, system-ui, sans-serif`; l = coupe(ctx, t, z.w); if (l.length * s * 1.3 <= z.h) break; }
  const y0 = z.y + (z.h - l.length * s * 1.3) / 2 + s * 0.65;
  l.forEach((ln, i) => { if (contour) texteContour(ctx, ln, z.x + z.w / 2, y0 + i * s * 1.3, s, couleur); else { ctx.fillStyle = couleur; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(ln, z.x + z.w / 2, y0 + i * s * 1.3); } });
  return s;
}
