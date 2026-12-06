// Ateliers « péi » : des jeux en étapes où l'on fabrique un produit de La Réunion avec ses vrais gestes
// (miel, poisson, jus de canne, bonbons coco). Chaque étape est une petite mécanique tactile réutilisable :
// racler (passer le doigt, les éléments tombent un à un), manivelle (tourner), verser (tenir et lâcher au bon niveau),
// taper, glisser (ranger) et trancher (couper en travers ou suivre un trait). Tout est doux : jamais de punition, jamais de mots qui jaillissent.
import { type Contexte, type DefJeu, type Jeu, THEMES, arrondi } from "./moteur2d";
import { creerProgression, etoiles3, emoji, dedans, MARGE, type Zone, type Defi, type Fait } from "./action-pei";

export type Pt = { x: number; y: number };
const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
function dSeg(px: number, py: number, x0: number, y0: number, x1: number, y1: number) {
  const dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy, u = l > 0 ? cl(((px - x0) * dx + (py - y0) * dy) / l, 0, 1) : 0;
  return Math.hypot(px - (x0 + u * dx), py - (y0 + u * dy));
}
function croisent(a: Pt, b: Pt, c: Pt, d: Pt, marge: number) {
  const o = (p: Pt, q: Pt, r: Pt) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  if (o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0) return true;
  return dSeg(a.x, a.y, c.x, c.y, d.x, d.y) < marge || dSeg(b.x, b.y, c.x, c.y, d.x, d.y) < marge;
}

/** Une mécanique d'étape. prog va de 0 à 1, qual de 0 à 1 (qualité du geste). */
export interface Geste {
  prog: number; qual: number; fini: boolean;
  maj(dt: number): void; dessiner(ctx: CanvasRenderingContext2D): void;
  down(x: number, y: number): void; move(x: number, y: number): void; up(): void;
  /** Où la main d'aide montre le geste. */
  aide(): Pt | null;
}

// ---------------------------------------------------------------------------------------------------------------------
// RACLER : on passe le doigt, chaque élément se détache et tombe un à un (écailles, opercules, feuilles, copeaux…).
// ---------------------------------------------------------------------------------------------------------------------
export type ItemR = { x: number; y: number; k: number; mort: number; vx: number; vy: number; rot: number; w: number };
export class Racler implements Geste {
  prog = 0; qual = 1; fini = false; items: ItemR[] = []; t = 0; tenu = false; doigt: Pt | null = null; retire = 0; ratees = 0; dernierRate = -9;
  constructor(public z: Zone, private o: {
    c: Contexte; pts: { x: number; y: number; k?: number }[]; rayon: number; cible: number; par: number; sens?: Pt;
    fond: (ctx: CanvasRenderingContext2D) => void; item: (ctx: CanvasRenderingContext2D, it: ItemR, t: number) => void;
    outil?: (ctx: CanvasRenderingContext2D, x: number, y: number, dir: Pt) => void;
    son: (it: ItemR, n: number) => void; rate?: () => void;
  }) { this.items = o.pts.map((p) => ({ x: p.x, y: p.y, k: p.k ?? 0, mort: -1, vx: 0, vy: 0, rot: 0, w: Math.random() })); }
  dir: Pt = { x: 1, y: 0 };
  down(x: number, y: number) { this.tenu = true; this.doigt = { x, y }; }
  up() { this.tenu = false; this.doigt = null; }
  move(x: number, y: number) {
    if (!this.tenu || this.fini) return;
    const p0 = this.doigt ?? { x, y }; this.doigt = { x, y };
    const dx = x - p0.x, dy = y - p0.y, l = Math.hypot(dx, dy); if (l < 0.5) return;
    const d = { x: dx / l, y: dy / l }; this.dir = d;
    const mauvais = !!this.o.sens && d.x * this.o.sens.x + d.y * this.o.sens.y < 0.25;
    let touche = false;
    for (const it of this.items) {
      if (it.mort >= 0 || dSeg(it.x, it.y, p0.x, p0.y, x, y) > this.o.rayon) continue;
      if (mauvais) { touche = true; continue; }
      it.mort = 0; it.vx = d.x * 90 + (Math.random() - 0.5) * 60; it.vy = -140 - Math.random() * 90; it.rot = (Math.random() - 0.5) * 6; this.retire++;
      this.o.son(it, this.retire);
    }
    if (touche && this.t - this.dernierRate > 0.6) { this.dernierRate = this.t; this.o.rate?.(); }
  }
  maj(dt: number) {
    this.t += dt;
    for (const it of this.items) if (it.mort >= 0) { it.mort += dt; it.vy += 620 * dt; it.x += it.vx * dt; it.y += it.vy * dt; }
    this.prog = this.items.length ? this.retire / this.items.length : 1;
    if (!this.fini && this.prog >= this.o.cible) { this.fini = true; this.qual = cl(1.2 - 0.45 * (this.t / this.o.par), 0.55, 1); for (const it of this.items) if (it.mort < 0) { it.mort = 0; it.vx = (Math.random() - 0.5) * 120; it.vy = -80; } }
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    this.o.fond(ctx);
    for (const it of this.items) if (it.mort < 0.9) this.o.item(ctx, it, this.t);
    if (this.tenu && this.doigt && this.o.outil) this.o.outil(ctx, this.doigt.x, this.doigt.y, this.dir);
  }
  aide(): Pt | null { const v = this.items.filter((i) => i.mort < 0); if (!v.length) return null; const s = this.o.sens; return s && s.x < 0 ? v.reduce((a, b) => (b.x > a.x ? b : a)) : v[0]; }
}

// ---------------------------------------------------------------------------------------------------------------------
// MANIVELLE : on tourne en rond autour d'un centre (extracteur, presse, cuillère dans la casserole).
// ---------------------------------------------------------------------------------------------------------------------
export class Manivelle implements Geste {
  prog = 0; qual = 0.6; fini = false; angle = 0; vit = 0; tenu = false; tours = 0; bon = 0; actif = 0; t = 0; doigt: Pt | null = null;
  private dernierA = NaN; private acc = 0; private dAng = 0; private pasN = 0;
  constructor(public z: Zone, private o: {
    c: Contexte; centre: Pt; tours: number; ideal: number;
    fond: (ctx: CanvasRenderingContext2D, g: Manivelle) => void; pas?: (n: number, vit: number) => void;
  }) {}
  down(x: number, y: number) { this.tenu = true; this.dernierA = Math.atan2(y - this.o.centre.y, x - this.o.centre.x); this.doigt = { x, y }; }
  up() { this.tenu = false; this.doigt = null; }
  move(x: number, y: number) {
    if (!this.tenu || this.fini) return;
    this.doigt = { x, y };
    const c = this.o.centre; if (Math.hypot(x - c.x, y - c.y) < 14) return;
    const a = Math.atan2(y - c.y, x - c.x); let d = a - this.dernierA; this.dernierA = a;
    if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
    this.tours += Math.abs(d) / (2 * Math.PI); this.angle += d; this.dAng += Math.abs(d); this.acc += Math.abs(d);
    while (this.acc > Math.PI / 6) { this.acc -= Math.PI / 6; this.o.pas?.(++this.pasN, this.vit); }
  }
  private vit_ = 0;
  maj(dt: number) {
    this.t += dt; const v = this.dAng / Math.max(dt, 0.001) / (2 * Math.PI); this.dAng = 0; this.vit_ = this.vit_ * 0.8 + v * 0.2; this.vit = this.vit_;
    if (this.tenu && !this.fini) { this.actif += dt; if (this.vit_ > this.o.ideal * 0.45 && this.vit_ < this.o.ideal * 2.2) this.bon += dt; this.qual = cl(0.45 + 0.55 * (this.bon / Math.max(0.5, this.actif)), 0.45, 1); }
    this.prog = cl(this.tours / this.o.tours, 0, 1);
    if (!this.fini && this.prog >= 1) this.fini = true;
  }
  dessiner(ctx: CanvasRenderingContext2D) { this.o.fond(ctx, this); }
  aide(): Pt | null { const c = this.o.centre, r = Math.min(this.z.w, this.z.h) * 0.28, a = this.t * 4; return { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r }; }
}

// ---------------------------------------------------------------------------------------------------------------------
// VERSER : on tient le doigt appuyé pour remplir, on lâche au bon niveau.
// ---------------------------------------------------------------------------------------------------------------------
export class Verser implements Geste {
  prog = 0; qual = 1; fini = false; niveau = 0; tenu = false; t = 0; surplus = false; private acc = 0;
  constructor(public z: Zone, private o: {
    c: Contexte; cible: number; tol: number; debit: number; fond: (ctx: CanvasRenderingContext2D, g: Verser) => void; verse?: () => void; aide: Pt;
  }) {}
  get cible() { return this.o.cible; }
  get tol() { return this.o.tol; }
  down() { if (!this.fini) this.tenu = true; }
  move() {}
  up() { if (!this.tenu || this.fini) return; this.tenu = false; if (this.niveau >= this.o.cible - this.o.tol) { this.fini = true; this.qual = cl(1 - Math.abs(this.niveau - this.o.cible) / 0.2, 0.45, 1); } }
  maj(dt: number) {
    this.t += dt;
    if (this.tenu && !this.fini) {
      this.niveau += this.o.debit * dt; this.acc += dt; if (this.acc > 0.16) { this.acc = 0; this.o.verse?.(); }
      if (this.niveau >= 1) { this.niveau = 1; this.fini = true; this.tenu = false; this.surplus = true; this.qual = 0.45; }
    }
    this.prog = this.niveau;
  }
  dessiner(ctx: CanvasRenderingContext2D) { this.o.fond(ctx, this); }
  aide(): Pt | null { return this.o.aide; }
}

// ---------------------------------------------------------------------------------------------------------------------
// TAPER : des cibles apparaissent, on les touche.
// ---------------------------------------------------------------------------------------------------------------------
export type Cible = { x: number; y: number; k: number; vy: number; vie: number; t: number; pris: number };
export class Taper implements Geste {
  prog = 0; qual = 1; fini = false; cibles: Cible[] = []; t = 0; pris = 0; ratees = 0; private sp = 0.3; private n = 0;
  constructor(public z: Zone, private o: {
    c: Contexte; total: number; cadence: number; vie: number; r: number; creer: (i: number) => { x: number; y: number; k?: number; vy?: number };
    fond: (ctx: CanvasRenderingContext2D) => void; cible: (ctx: CanvasRenderingContext2D, c: Cible, t: number) => void; ok?: (c: Cible, n: number) => void; rate?: (c: Cible) => void;
  }) {}
  down(x: number, y: number) {
    if (this.fini) return; let best: Cible | null = null, bd = this.o.r * 1.5;
    for (const c of this.cibles) if (c.pris < 0) { const d = Math.hypot(c.x - x, c.y - y); if (d < bd) { bd = d; best = c; } }
    if (best) { best.pris = 0; this.pris++; this.o.ok?.(best, this.pris); }
  }
  move() {} up() {}
  maj(dt: number) {
    this.t += dt; const vivantes = this.cibles.filter((c) => c.pris < 0).length;
    this.sp -= dt;
    if (!this.fini && this.sp <= 0 && this.pris + vivantes < this.o.total) { const p = this.o.creer(this.n++); this.cibles.push({ x: p.x, y: p.y, k: p.k ?? 0, vy: p.vy ?? 0, vie: this.o.vie, t: 0, pris: -1 }); this.sp = this.o.cadence; }
    for (const c of this.cibles) {
      if (c.pris >= 0) { c.pris += dt; continue; }
      c.t += dt; c.y += c.vy * dt;
      if (c.t > c.vie) { c.pris = 99; this.ratees++; this.o.rate?.(c); }
    }
    this.cibles = this.cibles.filter((c) => c.pris < 0 || (c.pris < 0.4));
    this.prog = cl(this.pris / this.o.total, 0, 1);
    this.qual = cl(this.pris / Math.max(1, this.pris + this.ratees), 0.5, 1);
    if (!this.fini && this.prog >= 1) this.fini = true;
  }
  dessiner(ctx: CanvasRenderingContext2D) { this.o.fond(ctx); for (const c of this.cibles) this.o.cible(ctx, c, this.t); }
  aide(): Pt | null { const c = this.cibles.find((u) => u.pris < 0); return c ? { x: c.x, y: c.y } : null; }
}

// ---------------------------------------------------------------------------------------------------------------------
// GLISSER : on prend un objet et on le range dans une case.
// ---------------------------------------------------------------------------------------------------------------------
export type ObjG = { x: number; y: number; x0: number; y0: number; k: number; cible: number; pose: number; r: number };
export class Glisser implements Geste {
  prog = 0; qual = 1; fini = false; objets: ObjG[]; drag: ObjG | null = null; t = 0; erreurs = 0; private occ: number[];
  constructor(public z: Zone, private o: {
    c: Contexte; objets: { x: number; y: number; k?: number; cible: number; r?: number }[]; slots: { z: Zone; cap: number }[];
    fond: (ctx: CanvasRenderingContext2D) => void; objet: (ctx: CanvasRenderingContext2D, ob: ObjG, drag: boolean, t: number) => void; slot?: (ctx: CanvasRenderingContext2D, z: Zone, i: number, n: number, t: number) => void;
    pose?: (ob: ObjG, slot: number, ok: boolean) => void;
  }) { this.objets = o.objets.map((a) => ({ x: a.x, y: a.y, x0: a.x, y0: a.y, k: a.k ?? 0, cible: a.cible, pose: -1, r: a.r ?? 36 })); this.occ = o.slots.map(() => 0); }
  down(x: number, y: number) {
    if (this.fini) return; let best: ObjG | null = null, bd = 1e9;
    for (const ob of this.objets) if (ob.pose < 0) { const d = Math.hypot(ob.x - x, ob.y - y); if (d < ob.r * 1.1 && d < bd) { bd = d; best = ob; } }
    this.drag = best;
  }
  move(x: number, y: number) { if (this.drag) { this.drag.x = x; this.drag.y = y - 12; } }
  up() {
    const d = this.drag; this.drag = null; if (!d) return;
    const s = this.o.slots.findIndex((sl, i) => this.occ[i] < sl.cap && dedans({ x: sl.z.x - 14, y: sl.z.y - 14, w: sl.z.w + 28, h: sl.z.h + 28 }, d.x, d.y));
    if (s >= 0 && (d.cible === s || d.cible < 0)) {
      d.pose = s; this.occ[s]++; const z = this.o.slots[s].z, n = this.occ[s];
      d.x = z.x + z.w * (0.5 + ((n - 1) % 3 - 1) * 0.18); d.y = z.y + z.h * (0.55 + (Math.floor((n - 1) / 3)) * 0.12); this.o.pose?.(d, s, true);
    } else { if (s >= 0 || Math.hypot(d.x - d.x0, d.y - d.y0) > 20) this.erreurs++; this.o.pose?.(d, s, false); }
  }
  maj(dt: number) {
    this.t += dt;
    for (const ob of this.objets) if (ob !== this.drag && ob.pose < 0) { ob.x += (ob.x0 - ob.x) * Math.min(1, dt * 14); ob.y += (ob.y0 - ob.y) * Math.min(1, dt * 14); }
    const n = this.objets.filter((a) => a.pose >= 0).length; this.prog = this.objets.length ? n / this.objets.length : 1;
    this.qual = cl(1 - this.erreurs * 0.12, 0.5, 1);
    if (!this.fini && n === this.objets.length) this.fini = true;
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    this.o.fond(ctx);
    this.o.slots.forEach((s, i) => this.o.slot?.(ctx, s.z, i, this.occ[i], this.t));
    for (const ob of this.objets) if (ob !== this.drag) this.o.objet(ctx, ob, false, this.t);
    if (this.drag) this.o.objet(ctx, this.drag, true, this.t);
  }
  aide(): Pt | null {
    const ob = this.objets.find((a) => a.pose < 0); if (!ob) return null;
    const s = this.o.slots[ob.cible >= 0 ? ob.cible : this.o.slots.findIndex((sl, i) => this.occ[i] < sl.cap)]; if (!s) return null;
    const u = (this.t * 0.8) % 1, k = u * u * (3 - 2 * u); return { x: ob.x0 + (s.z.x + s.z.w / 2 - ob.x0) * k, y: ob.y0 + (s.z.y + s.z.h / 2 - ob.y0) * k };
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// TRANCHER : couper en travers d'un trait, ou suivre un trait du début à la fin.
// ---------------------------------------------------------------------------------------------------------------------
export type Ligne = { x0: number; y0: number; x1: number; y1: number; larg: number; mode: "croise" | "suivre"; u: number; fait: number; dev: number; n: number };
export class Trancher implements Geste {
  prog = 0; qual = 1; fini = false; lignes: Ligne[]; tenu = false; doigt: Pt | null = null; t = 0; trace: { x: number; y: number; t: number }[] = [];
  constructor(public z: Zone, private o: {
    c: Contexte; lignes: { x0: number; y0: number; x1: number; y1: number; larg: number; mode: "croise" | "suivre" }[];
    fond: (ctx: CanvasRenderingContext2D, g: Trancher) => void; coupe?: (l: Ligne, i: number) => void; suit?: (l: Ligne, i: number) => void;
    outil?: (ctx: CanvasRenderingContext2D, x: number, y: number) => void;
  }) { this.lignes = o.lignes.map((l) => ({ ...l, u: 0, fait: -1, dev: 0, n: 0 })); }
  down(x: number, y: number) { this.tenu = true; this.doigt = { x, y }; }
  up() { this.tenu = false; this.doigt = null; }
  move(x: number, y: number) {
    if (!this.tenu || this.fini) return;
    const p0 = this.doigt ?? { x, y }, p1 = { x, y }; this.doigt = p1; this.trace.push({ x, y, t: this.t });
    this.lignes.forEach((l, i) => {
      if (l.fait >= 0) return;
      if (l.mode === "croise") { if (croisent(p0, p1, { x: l.x0, y: l.y0 }, { x: l.x1, y: l.y1 }, l.larg * 0.5)) { l.fait = 0; l.u = 1; this.o.coupe?.(l, i); } return; }
      const dx = l.x1 - l.x0, dy = l.y1 - l.y0, L2 = dx * dx + dy * dy, u1 = cl(((x - l.x0) * dx + (y - l.y0) * dy) / L2, 0, 1), dist = dSeg(x, y, l.x0, l.y0, l.x1, l.y1);
      if (dist < l.larg * 1.6 && u1 > l.u && u1 - l.u < 0.35) { const avant = Math.floor(l.u * 8); l.u = u1; l.dev += dist; l.n++; if (Math.floor(u1 * 8) > avant) this.o.suit?.(l, i); if (l.u >= 0.97) { l.u = 1; l.fait = 0; this.o.coupe?.(l, i); } }
    });
  }
  maj(dt: number) {
    this.t += dt; for (const l of this.lignes) if (l.fait >= 0) l.fait += dt;
    this.trace = this.trace.filter((q) => this.t - q.t < 0.25);
    this.prog = this.lignes.reduce((a, l) => a + l.u, 0) / this.lignes.length;
    const suivre = this.lignes.filter((l) => l.mode === "suivre" && l.n > 0);
    this.qual = suivre.length ? cl(1 - (suivre.reduce((a, l) => a + l.dev / l.n / (l.larg * 1.6), 0) / suivre.length) * 0.7, 0.5, 1) : 1;
    if (!this.fini && this.lignes.every((l) => l.fait >= 0)) this.fini = true;
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    this.o.fond(ctx, this);
    if (this.trace.length > 1) { ctx.save(); ctx.strokeStyle = "#fff"; ctx.lineCap = "round"; for (let i = 1; i < this.trace.length; i++) { ctx.globalAlpha = Math.max(0, 1 - (this.t - this.trace[i].t) / 0.25) * 0.8; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(this.trace[i - 1].x, this.trace[i - 1].y); ctx.lineTo(this.trace[i].x, this.trace[i].y); ctx.stroke(); } ctx.restore(); }
    if (this.tenu && this.doigt) this.o.outil?.(ctx, this.doigt.x, this.doigt.y);
  }
  aide(): Pt | null {
    const l = this.lignes.find((u) => u.fait < 0); if (!l) return null; const u = (this.t * 0.7) % 1;
    return l.mode === "suivre" ? { x: l.x0 + (l.x1 - l.x0) * u, y: l.y0 + (l.y1 - l.y0) * u } : { x: l.x0 + (l.x1 - l.x0) * (0.5 + 0.5 * Math.sin(this.t * 5)), y: l.y0 + (l.y1 - l.y0) * (0.5 + 0.5 * Math.sin(this.t * 5)) };
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// L'ATELIER : enchaîne les étapes, fait fabriquer le produit plusieurs fois, compte les points et les étoiles.
// ---------------------------------------------------------------------------------------------------------------------
export type Etape = { nom: string; icone: string; consigne: string; savoir: string; creer: (z: Zone, a: Atelier, tour: number) => Geste };
export type OptsAtelier = {
  id: string; titre: string; accroche: string; regles: string[]; etapes: Etape[]; tours: number; produit: (tour: number) => { emoji: string; nom: string };
  ciel: [string, string]; sol: [string, string]; faits: Fait[]; defis: Defi[]; carnet: string; symbole: string; decor?: (ctx: CanvasRenderingContext2D, L: number, H: number, t: number) => void;
  modes?: DefJeu["modes"]; themeFx?: string;
  /** Série parfaite : deux étapes de suite très réussies donnent des points en plus (mécanique de rythme, sans jamais punir). */
  serie?: boolean;
};

export class Atelier implements Jeu {
  L: number; H: number; idx = 0; tour = 0; g: Geste; gz: Zone = { x: 0, y: 0, w: 0, h: 0 }; t = 0; score = 0; quals: number[] = [];
  trans = 0; vitrine = 0; msg = ""; msgT = 0; inactif = 0; fini = false; produits: string[] = []; entree = 0; serie = 0; meilleureSerie = 0;
  constructor(public c: Contexte, private o: OptsAtelier, private P: ReturnType<typeof creerProgression>) {
    this.L = c.L; this.H = c.H; this.mise(); this.g = this.nouveau(); this.dire(this.o.etapes[0].consigne, 4); this.hud();
  }
  /** Mise en page : frise des étapes, ligne de message réservée, puis la scène de l'étape (rien ne se chevauche). */
  mise() {
    const petit = this.H < 520, n = this.o.etapes.length;
    if (petit) {
      // paysage : la frise des étapes passe en colonne à gauche, pour garder de la place à la scène
      this.msgY = 88; this.msgH = 40;
      const y = this.msgY + this.msgH + 4, h = Math.max(120, this.H - y - 36);
      this.cw = Math.max(26, Math.min(40, (h - 4 - 4 * (n - 1)) / (0.8 * n)));   // beaucoup d'étapes : les pastilles rapetissent plutôt que de se chevaucher
      const x = MARGE + this.cw + 10;
      this.gz = { x, y, w: this.L - MARGE - x, h };
    } else {
      const top = 100; this.cw = Math.min(54, (this.L - 2 * MARGE - 8 * (n - 1)) / n);
      this.msgY = top + 0.8 * this.cw + 4; this.msgH = 62;
      const y = this.msgY + this.msgH + 4;
      this.gz = { x: MARGE, y, w: this.L - 2 * MARGE, h: Math.max(120, this.H - y - 54) };
    }
  }
  cw = 54; msgY = 0; msgH = 0;
  redim(L: number, H: number) { this.L = L; this.H = H; this.mise(); this.g = this.nouveau(); }
  nouveau() { return this.o.etapes[this.idx].creer(this.gz, this, this.tour); }
  dire(m: string, d = 3) { this.msg = m; this.msgT = d; }
  hud() { this.c.hud({ score: this.score, objectif: `${Math.min(this.tour + 1, this.o.tours)}/${this.o.tours}` }); }
  down(x: number, y: number) { if (this.fini || this.trans > 0 || this.vitrine > 0) return; this.inactif = 0; this.c.sons.reveiller(); this.g.down(x, y); }
  move(x: number, y: number) { if (this.fini || this.trans > 0 || this.vitrine > 0) return; this.inactif = 0; this.g.move(x, y); }
  up() { this.g.up(); }
  maj(dt: number) {
    this.entree = Math.min(1, this.entree + dt * 2.5); this.t += dt; if (this.msgT > 0) this.msgT -= dt;
    if (this.fini) return;
    if (this.vitrine > 0) { this.vitrine -= dt; if (this.vitrine <= 0) { if (this.tour >= this.o.tours) this.finir(); else { this.idx = 0; this.g = this.nouveau(); this.dire(this.o.etapes[0].consigne, 3.5); this.hud(); } } return; }
    if (this.trans > 0) {
      this.trans -= dt;
      if (this.trans <= 0) {
        if (this.idx < this.o.etapes.length - 1) { this.idx++; this.g = this.nouveau(); this.dire(this.o.etapes[this.idx].consigne, 3.5); }
        else { this.tour++; const p = this.o.produit(this.tour - 1); this.produits.push(p.nom); this.vitrine = 1.6; this.score += 50; this.c.sons.piece(); setTimeout(() => this.c.sons.cling(2), 120); this.c.kw.joue("confettis", this.L / 2, this.gz.y + 40, { intensite: 0.3 }); this.hud(); }
      }
      return;
    }
    this.inactif += dt; this.g.maj(dt);
    if (this.g.fini) {
      this.trans = 0.9; this.quals.push(this.g.qual); this.score += Math.round(100 * this.g.qual);
      if (this.o.serie) {
        if (this.g.qual >= 0.9) { this.serie++; this.meilleureSerie = Math.max(this.meilleureSerie, this.serie); if (this.serie >= 2) { this.score += 20 * (this.serie - 1); setTimeout(() => this.c.sons.cling(this.serie + 2), 160); } } else this.serie = 0;
      }
      this.c.sons.doux(this.idx + 2); this.c.kw.joue("etoiles", this.gz.x + this.gz.w / 2, this.gz.y + this.gz.h / 2, { intensite: 0.3 });
      this.dire(this.o.etapes[this.idx].savoir, 4.5); this.hud();
    }
  }
  finir() {
    this.fini = true;
    const n = this.o.etapes.length * this.o.tours, moy = this.quals.reduce((a, b) => a + b, 0) / Math.max(1, this.quals.length), sc = this.score;
    const e = etoiles3(moy * 100, [60, 78, 90]);
    const b = this.P.bilan(sc, { total: sc, pots: this.o.tours, soin: Math.round(moy * 100) }, this.c.rnd);
    this.c.fin({ gagne: true, score: sc, etoiles: Math.max(1, e), lignes: [`${this.produits.join(" et ")} : bien préparé !`, `Soin moyen : ${Math.round(moy * 100)} sur 100 (${n} étapes)`, ...(this.o.serie && this.meilleureSerie >= 2 ? [`Meilleure série parfaite : ${this.meilleureSerie} étapes de suite`] : []), ...b.lignes], savoir: b.savoir });
  }
  instantane() { return { idx: this.idx, tour: this.tour, score: this.score, quals: this.quals }; }
  restaurer(e: unknown) { const o = e as { idx?: number; tour?: number; score?: number; quals?: number[] }; this.idx = cl(Math.floor(o?.idx ?? 0), 0, this.o.etapes.length - 1); this.tour = cl(Math.floor(o?.tour ?? 0), 0, this.o.tours - 1); this.score = Math.max(0, o?.score ?? 0); this.quals = Array.isArray(o?.quals) ? o!.quals!.slice(0, 40) : []; this.g = this.nouveau(); this.hud(); }

  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this, o = this.o, t = this.t, petit = H < 520, top = petit ? 94 : 100;
    const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, o.ciel[0]); bg.addColorStop(0.45, o.ciel[1]); bg.addColorStop(0.46, o.sol[0]); bg.addColorStop(1, o.sol[1]); ctx.fillStyle = bg; ctx.fillRect(0, 0, L, H);
    o.decor?.(ctx, L, H, t);
    // frise des étapes (en ligne, ou en colonne à gauche en paysage)
    const n = o.etapes.length, cw = this.cw, x0 = L / 2 - (n * cw + (n - 1) * 8) / 2;
    o.etapes.forEach((e, i) => {
      const fait = i < this.idx || this.vitrine > 0, act = i === this.idx && this.vitrine <= 0;
      // en paysage, la colonne se resserre si les étapes sont nombreuses : jamais de pastille hors de la scène
      const pas = n > 1 ? Math.min(cw * 0.8 + 8, (this.gz.h - cw * 0.8 - 6) / (n - 1)) : 0;
      const px = petit ? MARGE : x0 + i * (cw + 8), py = petit ? this.gz.y + i * pas : top - 2;
      ctx.save(); ctx.fillStyle = act ? "#ffd65a" : fait ? "#bfe8a0" : "rgba(255,248,230,0.8)"; ctx.shadowColor = "rgba(0,0,0,0.2)"; ctx.shadowBlur = 6; arrondi(ctx, px, py, cw, cw * 0.8, 14); ctx.fill(); ctx.restore();
      ctx.fillStyle = "#fff"; emoji(ctx, fait ? "✅" : e.icone, px + cw / 2, py + cw * 0.4, cw * 0.5);
    });
    // la scène de l'étape
    const z = this.gz, ouv = 1 - Math.pow(1 - this.entree, 3);
    ctx.save(); ctx.globalAlpha = ouv; ctx.fillStyle = "rgba(255,246,225,0.22)"; arrondi(ctx, z.x, z.y, z.w, z.h, 20); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.save(); arrondi(ctx, z.x, z.y, z.w, z.h, 20); ctx.clip(); if (this.vitrine <= 0) this.g.dessiner(ctx); ctx.restore();
    // barre d'avancement de l'étape
    if (this.vitrine <= 0) { ctx.fillStyle = "rgba(60,40,20,0.35)"; arrondi(ctx, z.x + 14, z.y + z.h - 14, z.w - 28, 8, 4); ctx.fill(); ctx.fillStyle = "#7ad06a"; arrondi(ctx, z.x + 14, z.y + z.h - 14, Math.max(8, (z.w - 28) * this.g.prog), 8, 4); ctx.fill(); }
    // la vitrine : le produit terminé
    if (this.vitrine > 0) { const p = o.produit(this.tour - 1), k = Math.min(1, (1.6 - this.vitrine) / 0.4), s = Math.min(z.w, z.h) * 0.42 * (0.6 + 0.4 * k); ctx.save(); ctx.shadowColor = "rgba(255,230,120,0.95)"; ctx.shadowBlur = 30; ctx.fillStyle = "#fff"; emoji(ctx, p.emoji, z.x + z.w / 2, z.y + z.h / 2 + Math.sin(t * 6) * 4, s); ctx.restore(); }
    // la main d'aide : après une seconde sans geste
    if (this.inactif > 1.1 && this.trans <= 0 && this.vitrine <= 0) { const a = this.g.aide(); if (a) { ctx.save(); ctx.fillStyle = "#fff"; ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 6; emoji(ctx, "👆", a.x + 6, a.y + 18 + Math.abs(Math.sin(t * 5)) * 6, Math.min(36, z.w * 0.1)); ctx.restore(); } }
    ctx.restore();
    // message dans sa propre ligne réservée, sous la frise des étapes
    if (this.msgT > 0 && this.msg) {
      const w = Math.min(L - 2 * MARGE, 460), x = L / 2 - w / 2, yy = this.msgY;
      ctx.save(); ctx.globalAlpha = Math.min(1, this.msgT); ctx.font = `800 ${petit ? 13 : 14}px Nunito, system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const lignes = decouper(ctx, this.msg, w - 24).slice(0, petit ? 2 : 3), lh = petit ? 16 : 18, h = Math.min(this.msgH, lignes.length * lh + 12);
      ctx.fillStyle = "rgba(40,24,10,0.88)"; arrondi(ctx, x, yy, w, h, 14); ctx.fill(); ctx.fillStyle = "#fff"; lignes.forEach((l, i) => ctx.fillText(l, L / 2, yy + 6 + lh / 2 + i * lh)); ctx.restore();
    }
  }
}
function decouper(ctx: CanvasRenderingContext2D, t: string, maxW: number): string[] {
  const l: string[] = []; let cur = "";
  for (const m of t.split(" ")) { const e = cur ? cur + " " + m : m; if (cur && ctx.measureText(e).width > maxW) { l.push(cur); cur = m; } else cur = e; }
  if (cur) l.push(cur); return l;
}

/** Fabrique la définition d'un jeu d'atelier. */
export function defAtelier(o: OptsAtelier): DefJeu {
  const P = creerProgression(o.id, o.carnet, o.defis, o.faits, o.symbole);
  return {
    id: o.id, titre: o.titre, accroche: o.accroche, regles: o.regles, modes: o.modes, themeFx: o.themeFx ?? "jardin", niveaux: 0, etoilesFin: true, iakwfx: true,
    theme: THEMES.jardin, creer: (c) => new Atelier(c, o, P), progression: P.progression,
  };
}
