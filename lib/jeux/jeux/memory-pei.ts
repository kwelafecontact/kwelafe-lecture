// Memory péi (refonte KwFX v4.1) : retrouver les paires.
// Inventions péi : à la veillée, les lucioles laissent voir un instant les cartes qu'elles survolent ; l'alizé échange deux cartes sous tes yeux.
import { type Contexte, type DefJeu, type Jeu, THEMES, sprite, arrondi, texteContour, melanger, etoile } from "../commun/moteur2d";
import { PHOTOS, photo, couleurDe } from "../commun/photos";
import { Combo, Choix, Guide, plateau, traitsAlize, marge } from "../commun/outils-pei";

type Carte = { id: string; ouverte: number; cible: number; trouvee: boolean; x: number; y: number; vol: number; lampe: any; ph: number };
type Luciole = { a: number; b: number; ph: number; x: number; y: number; lampe: any };

/** Pause (en secondes) après deux cartes différentes : un toucher sur une autre carte la coupe tout de suite. */
const ATTENTE_RATE = 0.6;

/** Réglages facultatifs, pour les jeux qui s'appuient sur ce Memory (Memory lontan). Sans eux, rien ne change. */
export type OptsMemory = {
  paires?: number;                       // nombre de paires imposé (remplace le calcul par niveau)
  imposes?: string[];                    // objets qui doivent être dans la partie (ex. deux objets qui se ressemblent)
  info?: (id: string) => string | undefined;   // fiche courte affichée en bas quand une paire est trouvée
  dos?: "volcan";                        // dos des cartes : volcan en éruption animé, style manga
  habillage?: "lontan";                  // plateau en bois, rainure de progression, cadre doré sur les cartes
  apercu?: number;                       // durée (s) du coup d'œil de départ, en mode tranquille (2,4 par défaut)
  gagnante?: string;                     // paire qui gagne le niveau dès qu'on la trouve
  etiquette?: string;                    // nom de la pièce, affiché dans l'objectif
  intro?: string;                        // petite bulle au début du niveau (nouveauté)
  dorees?: number;                       // paires dorées : points ×3
  eclair?: boolean;                      // toutes les 3 paires d'affilée, les cartes se montrent un instant
  fin?: (trouves: string[]) => { lignes?: string[]; savoir?: { titre: string; texte: string } };
};

export class Memory implements Jeu {
  L: number; H: number; pb: boolean;
  cartes: Carte[] = []; cols = 4; lignes = 3; paires: number;
  choix: number[] = []; attente = 0; coups = 0; trouvees = 0; rates = 0; suite = 0; defiFait = false;
  temps = 0; score = 0; fini = false; coupDoeil = 0; souffle = 0;
  w = 80; h = 100; ox = 0; oy = 0;
  lucioles: Luciole[] = [];
  combo: Combo; bonus: Choix; guide: Guide; bonusFait = false;
  idsPartie: string[] = []; dorees = new Set<string>();
  fiche: { nom: string; txt: string; t: number } | null = null;
  prog = 0;   // avancée affichée de la rainure de progression (0 à 1), qui glisse doucement
  constructor(private c: Contexte, private niveau: number, private pool: string[] = PHOTOS.map((p) => p.id), private nomDe: (id: string) => string | undefined = (id) => photo(id)?.nom, paireMax = 12, private opts: OptsMemory = {}) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme";
    this.paires = opts.paires != null ? Math.min(opts.paires, pool.length) : Math.min(paireMax, pool.length, (this.pb ? 4 : 3) + Math.ceil(niveau / 2));
    const n = this.paires * 2;
    this.cols = n <= 16 ? 4 : n <= 20 ? 5 : 6; this.lignes = Math.ceil(n / this.cols);
    const imposes = (opts.imposes || []).filter((id) => pool.includes(id));
    const ids = [...imposes, ...melanger(pool.filter((id) => !imposes.includes(id)), c.rnd)].slice(0, this.paires);
    this.idsPartie = ids;
    if (opts.dorees) this.dorees = new Set(melanger(ids.filter((id) => id !== opts.gagnante), c.rnd).slice(0, opts.dorees));
    this.cartes = melanger([...ids, ...ids], c.rnd).map((id, i) => ({ id, ouverte: 0, cible: 0, trouvee: false, x: 0, y: 0, vol: -i * 0.04, lampe: null, ph: (i * 0.618) % 1 }));
    this.combo = new Combo(c, 4); this.bonus = new Choix(c); this.guide = new Guide(niveau === 1 || !!opts.intro);
    this.disposer(); this.cartes.forEach((ca, i) => { const p = this.pos(i); ca.x = p.x; ca.y = p.y; });
    if (this.pb) { for (let i = 0; i < 2; i++) this.lucioles.push({ a: 0.31 + i * 0.17, b: 0.23 + i * 0.11, ph: i * 2.4, x: 0, y: 0, lampe: null }); }
    else this.montrer(opts.apercu != null ? opts.apercu + this.cartes.length * 0.04 + 0.4 : 2.4);   // le temps d'arriver des cartes, puis le coup d'œil
    this.guide.dire("paires", this.pb ? "C'est la veillée : suis les lucioles, elles laissent voir les cartes." : "Regarde bien les cartes, puis retrouve les paires.");
    if (opts.intro) this.guide.dire("intro", opts.intro);
    this.hud();
  }
  montrer(duree: number) { this.coupDoeil = duree; for (const ca of this.cartes) if (!ca.trouvee) ca.cible = 1; }
  /** Referme les deux cartes qui ne vont pas ensemble (fin de la pause, ou toucher sur une autre carte). */
  refermer() {
    if (this.choix.length < 2) return;
    for (const k of this.choix) { const ca = this.cartes[k]; if (!ca.trouvee) ca.cible = 0; ca.lampe?.eteindre(400); ca.lampe = null; }
    const p = this.centre(this.choix[1]); this.choix = []; this.attente = 0;
    this.c.kw.ev("erreur", p.x, p.y);
    if (this.pb && this.rates % 3 === 0) this.alize();
  }
  disposer() {
    const m = marge(this.L, this.H), haut = Math.max(140, this.H * 0.17), W = this.L - m * 2, Hh = this.H - haut - Math.max(70, this.H * 0.09);
    this.w = Math.min(W / this.cols - 10, (Hh / this.lignes - 10) * 0.8, 124); this.h = this.w * 1.25;
    this.ox = (this.L - (this.w + 10) * this.cols) / 2 + 5; this.oy = haut + Math.max(0, (Hh - (this.h + 10) * this.lignes) / 2);
  }
  redim(L: number, H: number) { this.L = L; this.H = H; this.disposer(); }
  hud() { this.c.hud({ score: this.score, objectif: `${this.opts.etiquette ? this.opts.etiquette + " · " : ""}${this.trouvees}/${this.paires} paires`, info: this.opts.gagnante ? "Trouve les letchis pour gagner" : this.defiFait ? "Défi réussi : 3 paires d'affilée" : `Défi : 3 paires d'affilée (${Math.min(3, this.suite)}/3)` }); }
  pos(i: number) { return { x: this.ox + (i % this.cols) * (this.w + 10), y: this.oy + Math.floor(i / this.cols) * (this.h + 10) }; }
  centre(i: number) { const ca = this.cartes[i]; return { x: ca.x + this.w / 2, y: ca.y + this.h / 2 }; }
  voisines(i: number, j: number) { return Math.abs((i % this.cols) - (j % this.cols)) + Math.abs(Math.floor(i / this.cols) - Math.floor(j / this.cols)) === 1; }

  down(x: number, y: number) {
    if (this.fini || this.bonus.down(x, y, this.L, this.H)) return;
    if (this.coupDoeil > 0) return;
    const sous = () => this.cartes.findIndex((ca) => x >= ca.x && x <= ca.x + this.w && y >= ca.y && y <= ca.y + this.h);
    if (this.attente > 0) {
      // Pendant la pause : un toucher sur une autre carte referme tout de suite les deux cartes, sans attendre
      const k = sous();
      if (k < 0 || this.cartes[k].trouvee || this.choix.includes(k)) return;
      this.refermer();
      if (this.souffle > 0) return;   // l'alizé vient de faire glisser des cartes : on ne devine pas sous le doigt
    }
    const i = sous();
    if (i < 0) return;
    const ca = this.cartes[i];
    if (ca.trouvee || ca.cible === 1 || this.choix.includes(i)) return;
    ca.cible = 1; this.choix.push(i); this.c.kw.ev("clic", x, y); this.guide.fait();
    const p = this.centre(i);
    if (this.pb && !ca.lampe) ca.lampe = this.c.kw.lampe(p.x, p.y, { rayon: this.w * 1.5, couleur: "#FFD9A0" });
    if (this.choix.length < 2) return;
    this.coups++;
    const [ia, ib] = this.choix, a = this.cartes[ia], b = this.cartes[ib];
    if (a.id === b.id) {
      a.trouvee = b.trouvee = true; this.trouvees++; this.suite++; this.choix = [];
      const q = this.centre(ia);
      setTimeout(() => {
        let gain = this.combo.bon(p.x, p.y, 60, couleurDe(a.id), "trouve");
        if (this.dorees.has(a.id)) {   // paire dorée : trois fois plus de points
          gain *= 3; this.c.fx.texte("Paire dorée ! ×3", p.x, p.y - 46, "#FFD23F", 24);
          this.c.kw.son("pepite"); this.c.kw.joue("etoiles", q.x, q.y, { intensite: 1, couleur: "#FFD23F" });
        }
        this.score += gain;
        this.c.kw.joue("etoiles", q.x, q.y, { intensite: 0.65, couleur: "#FFE066" });
        this.poussiereEtoiles(q.x, q.y);
        const nom = this.nomDe(a.id), inf = this.opts.info?.(a.id);
        if (nom && inf) this.fiche = { nom, txt: inf, t: 2.6 };
        else if (nom) this.c.fx.texte(nom, p.x, p.y + this.h * 0.62, "#fff", 18);
        if (this.opts.eclair && this.suite >= 3 && this.suite % 3 === 0 && this.trouvees < this.paires) this.montrer(0.9);
        if (this.suite === 3 && !this.defiFait) { this.defiFait = true; this.score += 150; this.c.kw.banniere("Défi réussi ! +150", 0.6); }
        this.hud();
        if (this.opts.gagnante && a.id === this.opts.gagnante) {   // la paire de letchis gagne le niveau tout de suite
          this.poussiereEtoiles(q.x, q.y, true); this.c.fx.secouer(0.3);
          this.c.kw.banniere("Letchis trouvés ! Niveau gagné", 1.2); this.c.kw.son("pepite");
          this.fini = true; setTimeout(() => this.finir(), 1300); return;
        }
        if (this.trouvees === this.paires) { this.fini = true; setTimeout(() => this.finir(), 900); }
        else if (!this.bonusFait && this.trouvees >= Math.ceil(this.paires / 2)) this.proposer();
      }, 320);
    } else {
      const vraie = this.cartes.findIndex((o, k) => o.id === a.id && k !== ia);
      if (this.voisines(vraie, ib)) setTimeout(() => this.combo.presque(p.x, p.y, "Juste à côté !"), 300);
      this.suite = 0; this.combo.n = 0; this.rates++; this.attente = ATTENTE_RATE;
    }
    this.hud();
  }
  proposer() {
    this.bonusFait = true;
    this.bonus.proposer([{ id: "oeil", ic: "👀", nom: "Coup d'œil", txt: "Toutes les cartes se montrent un court instant." }, this.pb ? { id: "lucioles", ic: "✨", nom: "Deux lucioles de plus", txt: "Plus de lumière pour voir sous les cartes." } : { id: "paire", ic: "🎁", nom: "Une paire offerte", txt: "Une paire se retourne toute seule." }],
      (id) => {
        if (id === "oeil") this.montrer(1.5);
        else if (id === "lucioles") for (let i = 0; i < 2; i++) this.lucioles.push({ a: 0.4 + i * 0.13, b: 0.36 - i * 0.1, ph: 1 + i * 3, x: 0, y: 0, lampe: null });
        else {
          // Une paire dont aucune carte n'est déjà retournée par le joueur
          const libre = (k: number) => !this.cartes[k].trouvee && !this.choix.includes(k) && this.cartes[k].id !== this.opts.gagnante;
          const i = this.cartes.findIndex((ca, k) => libre(k) && this.cartes.some((o, m) => m !== k && o.id === ca.id && libre(m)));
          if (i < 0) return;
          const j = this.cartes.findIndex((ca, k) => k !== i && ca.id === this.cartes[i].id); for (const k of [i, j]) { this.cartes[k].trouvee = true; this.cartes[k].cible = 1; } this.trouvees++; const p = this.centre(i); this.c.kw.ev("trouve", p.x, p.y); this.hud(); if (this.trouvees === this.paires) { this.fini = true; setTimeout(() => this.finir(), 900); }
        }
      });
  }
  /** L'alizé échange deux cartes encore cachées : on les voit glisser. */
  alize() {
    const libres = this.cartes.map((ca, i) => i).filter((i) => !this.cartes[i].trouvee && this.cartes[i].cible === 0);
    if (libres.length < 2) return;
    const [i, j] = melanger(libres, this.c.rnd);
    const t = this.cartes[i]; this.cartes[i] = this.cartes[j]; this.cartes[j] = t;
    this.souffle = 1.2; const p = this.centre(i);
    this.c.kw.joue("alizePei", 0, p.y, { intensite: 0.7 }); this.c.kw.son("vent"); this.c.fx.texte("L'alizé échange deux cartes", this.L / 2, this.oy - 22, "#fff", 18);
  }
  finir() {
    const ratio = this.coups / Math.max(1, this.trouvees);   // sur les paires trouvées : gagner tôt grâce aux letchis n'est pas injuste
    for (const ca of this.cartes) ca.lampe?.eteindre(600);
    for (const l of this.lucioles) l.lampe?.eteindre(600);
    const plus = this.opts.fin?.([...new Set(this.cartes.filter((ca) => ca.trouvee).map((ca) => ca.id))]);
    this.c.fin({ gagne: true, score: this.score, etoiles: ratio <= 1.7 ? 3 : ratio <= 2.4 ? 2 : 1, lignes: [`${this.coups} coup${this.coups > 1 ? "s" : ""} pour ${this.trouvees} paire${this.trouvees > 1 ? "s" : ""}`, ...(plus?.lignes || [])], ...(plus?.savoir ? { savoir: plus.savoir } : {}) });
  }
  maj(dt: number) {
    this.bonus.maj(dt); if (this.bonus.ouvert) return;
    this.temps += dt; this.combo.maj(dt); this.souffle = Math.max(0, this.souffle - dt);
    this.prog += (this.trouvees / Math.max(1, this.paires) - this.prog) * Math.min(1, dt * 6);
    if (this.fiche) { this.fiche.t -= dt; if (this.fiche.t <= 0) this.fiche = null; }
    // Fin du coup d'œil : les cartes se recachent, sauf celle que le joueur vient de retourner
    if (this.coupDoeil > 0) { this.coupDoeil -= dt; if (this.coupDoeil <= 0) this.cartes.forEach((ca, k) => { if (!ca.trouvee && !this.choix.includes(k)) ca.cible = 0; }); }
    if (this.attente > 0) {
      this.attente -= dt;
      if (this.attente <= 0) this.refermer();
    }
    this.cartes.forEach((ca, i) => {
      const p = this.pos(i), v = Math.min(1, dt * 7);
      ca.x += (p.x - ca.x) * v; ca.y += (p.y - ca.y) * v;
      ca.ouverte += (ca.cible - ca.ouverte) * Math.min(1, dt * 12); ca.vol = Math.min(1, ca.vol + dt * 2.5);
      if (ca.lampe) ca.lampe.deplacer(ca.x + this.w / 2, ca.y + this.h / 2);
    });
    const W = (this.w + 10) * this.cols, Hh = (this.h + 10) * this.lignes;
    for (const l of this.lucioles) {
      l.x = this.ox + W / 2 + Math.sin(this.temps * l.a + l.ph) * W * 0.48; l.y = this.oy + Hh / 2 + Math.sin(this.temps * l.b + l.ph * 1.7) * Hh * 0.48;
      if (!l.lampe) l.lampe = this.c.kw.lampe(l.x, l.y, { couleur: "#D8FF6A", rayon: this.w * 1.1, scintille: 0.4 });
      else l.lampe.deplacer(l.x, l.y);
    }
  }
  /** Poussière d'étoiles : une explosion de petites étoiles dorées, roses et blanches quand une paire est trouvée. */
  poussiereEtoiles(x: number, y: number, grande = false) {
    const fx = this.c.fx, k = grande ? 1.7 : 1;
    fx.gerbe(x, y, "#FFF4B0", Math.round(26 * k), 430 * k, 1, 220);
    fx.gerbe(x, y, "#FFD23F", Math.round(22 * k), 320 * k, 1, 360);
    fx.gerbe(x, y, "#FF9CC8", Math.round(14 * k), 260 * k, 1, 300);
    fx.gerbe(x, y, "#FFFFFF", Math.round(30 * k), 520 * k, 0, 120);
    fx.gerbe(x, y, "#BFE9FF", Math.round(10 * k), 200 * k, 2, 160);
    fx.secouer(grande ? 0.3 : 0.12);
    this.c.kw.joue("etoiles", x, y, { intensite: 1, couleur: "#FFE066" });
  }
  /** Couche fixe du dos volcan (ciel rouge, trame manga, cône, cadre), dessinée une seule fois par taille. */
  volcanFixe: HTMLCanvasElement | null = null; volcanW = 0;
  fabriquerVolcan() {
    const w = Math.round(this.w), h = Math.round(this.h);
    if (this.volcanFixe && this.volcanW === w) return this.volcanFixe;
    const cv = document.createElement("canvas"); cv.width = w * 2; cv.height = h * 2;
    const g = cv.getContext("2d")!; g.scale(2, 2); g.translate(w / 2, h / 2);
    g.save(); arrondi(g, -w / 2, -h / 2, w, h, 12); g.clip();
    const ciel = g.createLinearGradient(0, -h / 2, 0, h / 2);
    ciel.addColorStop(0, "#1B0A2E"); ciel.addColorStop(0.45, "#7A1530"); ciel.addColorStop(0.75, "#E8501C"); ciel.addColorStop(1, "#FFB02E");
    g.fillStyle = ciel; g.fillRect(-w / 2, -h / 2, w, h);
    g.fillStyle = "rgba(20,0,30,0.28)";   // trame de points, comme sur une planche de manga
    for (let y = -h / 2; y < h * 0.1; y += 6) for (let x = -w / 2 + ((Math.round(y / 6) % 2) * 3); x < w / 2; x += 6) { g.beginPath(); g.arc(x, y, 1.1 + Math.max(0, (-h / 2 - y) / -h) * 0.9, 0, 7); g.fill(); }
    const by = h * 0.5;   // cône du volcan
    g.fillStyle = "#1A0F14"; g.beginPath(); g.moveTo(-w * 0.62, by); g.lineTo(-w * 0.12, h * 0.02); g.lineTo(-w * 0.07, h * 0.0); g.lineTo(w * 0.07, h * 0.0); g.lineTo(w * 0.12, h * 0.02); g.lineTo(w * 0.62, by); g.closePath(); g.fill();
    g.strokeStyle = "rgba(255,120,60,0.55)"; g.lineWidth = 1.2;   // hachures d'ombre
    for (let i = 0; i < 7; i++) { const t = i / 6; g.beginPath(); g.moveTo(-w * 0.06 + t * w * 0.14, h * 0.05); g.lineTo(-w * 0.2 + t * w * 0.5, by - 2); g.stroke(); }
    g.strokeStyle = "#0A0508"; g.lineWidth = 2.4; g.lineJoin = "round";   // contour d'encre
    g.beginPath(); g.moveTo(-w * 0.62, by); g.lineTo(-w * 0.12, h * 0.02); g.lineTo(-w * 0.07, h * 0.0); g.lineTo(w * 0.07, h * 0.0); g.lineTo(w * 0.12, h * 0.02); g.lineTo(w * 0.62, by); g.stroke();
    g.fillStyle = "#2A0E10"; g.fillRect(-w / 2, by - 1, w, h);   // sol sombre
    g.restore();
    g.strokeStyle = "#FFE9B8"; g.lineWidth = 3; arrondi(g, -w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 9); g.stroke();   // cadre de case de manga
    g.strokeStyle = "#0A0508"; g.lineWidth = 1.6; arrondi(g, -w / 2 + 1.5, -h / 2 + 1.5, w - 3, h - 3, 11); g.stroke();
    this.volcanFixe = cv; this.volcanW = w; return cv;
  }
  /** Dos de carte : un volcan en éruption, style manga. Fixe en cache, lave, panache, braises et traits de vitesse animés. */
  dosVolcan(ctx: CanvasRenderingContext2D, ph: number) {
    const w = this.w, h = this.h, t = this.temps + ph * 6.28;
    ctx.drawImage(this.fabriquerVolcan(), -w / 2, -h / 2, w, h);
    ctx.save(); arrondi(ctx, -w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 9); ctx.clip();
    const bx = 0, by = h * 0.02, pulse = 0.5 + 0.5 * Math.sin(t * 5);
    // panache de cendres qui monte et grossit
    for (let i = 0; i < 4; i++) {
      const u = ((t * 0.55 + i * 0.25) % 1), r = w * (0.1 + u * 0.2), yy = by - u * h * 0.34;
      ctx.fillStyle = `rgba(${60 + i * 12},${30 + i * 6},${40 + i * 6},${0.75 * (1 - u)})`; ctx.beginPath(); ctx.arc(bx + Math.sin(t * 1.3 + i) * w * 0.05 * u, yy, r, 0, 7); ctx.fill();
      ctx.strokeStyle = `rgba(10,5,8,${0.8 * (1 - u)})`; ctx.lineWidth = 1.5; ctx.stroke();
    }
    // lueur du cratère
    ctx.globalCompositeOperation = "lighter";
    const lueur = ctx.createRadialGradient(bx, by, 0, bx, by, w * (0.34 + pulse * 0.08)); lueur.addColorStop(0, "rgba(255,220,90,0.95)"); lueur.addColorStop(0.5, "rgba(255,110,30,0.5)"); lueur.addColorStop(1, "rgba(255,60,10,0)");
    ctx.fillStyle = lueur; ctx.fillRect(-w / 2, by - w * 0.45, w, w * 0.9);
    // coulées de lave qui avancent
    ctx.lineCap = "round"; ctx.setLineDash([9, 7]); ctx.lineDashOffset = -t * 22;
    for (const [dx, bend] of [[-0.18, -0.12], [0.02, 0.05], [0.2, 0.14]] as const) {
      ctx.strokeStyle = "rgba(255,150,30,0.95)"; ctx.lineWidth = Math.max(2, w * 0.05);
      ctx.beginPath(); ctx.moveTo(dx * w * 0.35, by + h * 0.03); ctx.quadraticCurveTo((dx + bend) * w, h * 0.25, (dx * 2.2 + bend) * w, h * 0.5); ctx.stroke();
      ctx.strokeStyle = "rgba(255,240,150,0.9)"; ctx.lineWidth = Math.max(1, w * 0.018); ctx.stroke();
    }
    ctx.setLineDash([]);
    // projections de lave (braises)
    for (let i = 0; i < 8; i++) {
      const u = (t * 0.9 + i * 0.125 + ph) % 1, a = -1.35 + (i / 7) * 2.7 * 0.5 + Math.sin(i * 7.1) * 0.35, v = 0.45 + (i % 3) * 0.2;
      const x = bx + Math.cos(a) * u * w * v * 0.9, y = by - Math.sin(Math.abs(a) + 0.6) * u * h * 0.5 * v + u * u * h * 0.32;
      ctx.fillStyle = `rgba(255,${150 + (i % 3) * 40},40,${1 - u})`; ctx.beginPath(); ctx.arc(x, y, Math.max(1.2, w * 0.028 * (1 - u * 0.5)), 0, 7); ctx.fill();
    }
    // traits de vitesse manga autour du cratère, qui clignotent
    ctx.globalCompositeOperation = "source-over";
    const on = Math.floor(t * 8) % 2;
    ctx.strokeStyle = "rgba(255,244,200,0.75)"; ctx.lineWidth = 1.6;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + on * 0.13, r1 = w * (0.3 + (i % 3) * 0.03), r2 = r1 + w * (0.12 + ((i + on) % 2) * 0.08); ctx.beginPath(); ctx.moveTo(bx + Math.cos(a) * r1, by + Math.sin(a) * r1 * 0.9); ctx.lineTo(bx + Math.cos(a) * r2, by + Math.sin(a) * r2 * 0.9); ctx.stroke(); }
    ctx.restore();
  }
  /** Plateau en bois sombre, planches, clous, et rainure de progression dorée au-dessus. */
  dessinerBois(ctx: CanvasRenderingContext2D) {
    const x = this.ox - 14, y = this.oy - 14, w = (this.w + 10) * this.cols + 18, h = (this.h + 10) * this.lignes + 18;
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
    const bois = ctx.createLinearGradient(0, y, 0, y + h); bois.addColorStop(0, "#6B4423"); bois.addColorStop(1, "#4A2D17");
    ctx.fillStyle = bois; arrondi(ctx, x, y, w, h, 22); ctx.fill(); ctx.restore();
    ctx.save(); arrondi(ctx, x, y, w, h, 22); ctx.clip(); ctx.strokeStyle = "rgba(20,8,0,0.35)"; ctx.lineWidth = 2;
    for (let yy = y + 34; yy < y + h; yy += 34) { ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke(); }
    ctx.strokeStyle = "rgba(255,200,130,0.08)"; for (let yy = y + 8; yy < y + h; yy += 17) { ctx.beginPath(); ctx.moveTo(x, yy); ctx.bezierCurveTo(x + w * 0.3, yy - 3, x + w * 0.6, yy + 3, x + w, yy); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = "#C99A4E"; ctx.lineWidth = 3; arrondi(ctx, x, y, w, h, 22); ctx.stroke();
    ctx.fillStyle = "#D9B26A"; for (const [cx, cy] of [[x + 12, y + 12], [x + w - 12, y + 12], [x + 12, y + h - 12], [x + w - 12, y + h - 12]]) { ctx.beginPath(); ctx.arc(cx, cy, 3.2, 0, 7); ctx.fill(); }
    // rainure de progression
    const bw = Math.min(w, 320), bx = this.L / 2 - bw / 2, by = y - 22;
    ctx.fillStyle = "rgba(20,8,0,0.6)"; arrondi(ctx, bx, by, bw, 10, 5); ctx.fill();
    if (this.prog > 0.01) { const g = ctx.createLinearGradient(bx, 0, bx + bw, 0); g.addColorStop(0, "#FFB02E"); g.addColorStop(1, "#FFE066"); ctx.fillStyle = g; arrondi(ctx, bx, by, Math.max(10, bw * this.prog), 10, 5); ctx.fill(); }
    ctx.strokeStyle = "rgba(255,230,180,0.5)"; ctx.lineWidth = 1.5; arrondi(ctx, bx, by, bw, 10, 5); ctx.stroke();
  }
  /** Fiche de l'objet trouvé, en bas de l'écran, dans la zone libre sous la grille. */
  dessinerFiche(ctx: CanvasRenderingContext2D) {
    const f = this.fiche; if (!f) return;
    const a = Math.min(1, f.t * 2.5, (2.6 - f.t) * 6), w = Math.min(this.L * 0.9, 430), h = 46, x = this.L / 2 - w / 2, y = this.H - 68;
    ctx.save(); ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = "rgba(255,244,220,0.96)"; arrondi(ctx, x, y, w, h, 16); ctx.fill();
    ctx.strokeStyle = "#C99A4E"; ctx.lineWidth = 3; arrondi(ctx, x, y, w, h, 16); ctx.stroke();
    ctx.fillStyle = "#3A2410"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = "800 16px Nunito, system-ui, sans-serif"; ctx.fillText(f.nom, this.L / 2, y + 16, w - 20);
    ctx.font = "700 14px Nunito, system-ui, sans-serif"; ctx.fillText(f.txt, this.L / 2, y + 34, w - 20);
    ctx.restore();
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    if (this.opts.habillage) this.dessinerBois(ctx); else plateau(ctx, this.ox - 14, this.oy - 14, (this.w + 10) * this.cols + 18, (this.h + 10) * this.lignes + 18, this.pb);
    this.cartes.forEach((ca) => {
      const v = Math.max(0, ca.vol), e = v * v * (3 - 2 * v);
      const cx = ca.x + this.w / 2, cy = ca.y + this.h / 2 + (1 - e) * this.H * 0.4;
      const k = Math.cos(ca.ouverte * Math.PI), face = ca.ouverte > 0.5, sx = Math.max(0.04, Math.abs(k));
      let vue = 0;   // carte cachée qu'une luciole laisse deviner
      if (!face) for (const l of this.lucioles) vue = Math.max(vue, 1 - Math.hypot(l.x - cx, l.y - cy) / (this.w * 0.85));
      ctx.save(); ctx.translate(cx, cy); ctx.scale(sx * (ca.trouvee ? 0.96 : 1), ca.trouvee ? 0.96 : 1); ctx.globalAlpha = e;
      ctx.shadowColor = "rgba(0,0,0,0.3)"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
      ctx.fillStyle = face ? "#FFF8EA" : this.opts.dos === "volcan" ? "#7A1530" : "#1FA3C4"; arrondi(ctx, -this.w / 2, -this.h / 2, this.w, this.h, 12); ctx.fill(); ctx.shadowColor = "transparent";
      if (face) {
        sprite(ctx, this.c.img(ca.id), 0, -this.h * 0.04, this.w * 0.82, 0, 1, false);
        if (this.opts.gagnante && ca.id === this.opts.gagnante) {   // les letchis : halo doré qui respire
          ctx.save(); ctx.globalCompositeOperation = "lighter"; const hl = ctx.createRadialGradient(0, 0, 0, 0, 0, this.w * 0.75); hl.addColorStop(0, `rgba(255,214,80,${0.45 + Math.sin(this.temps * 4) * 0.15})`); hl.addColorStop(1, "rgba(255,214,80,0)");
          ctx.fillStyle = hl; ctx.fillRect(-this.w, -this.h, this.w * 2, this.h * 2); ctx.restore();
        }
        if (this.opts.habillage) { ctx.strokeStyle = "#C99A4E"; ctx.lineWidth = 2; arrondi(ctx, -this.w / 2 + 4, -this.h / 2 + 4, this.w - 8, this.h - 8, 9); ctx.stroke(); }
        if (ca.trouvee) { ctx.strokeStyle = "#3aa85a"; ctx.lineWidth = 4; arrondi(ctx, -this.w / 2, -this.h / 2, this.w, this.h, 12); ctx.stroke(); }
      } else {
        if (this.opts.dos === "volcan") this.dosVolcan(ctx, ca.ph);
        else {
          ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 2; arrondi(ctx, -this.w / 2 + 6, -this.h / 2 + 6, this.w - 12, this.h - 12, 8); ctx.stroke();
          ctx.fillStyle = "#FFD23F"; for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + this.temps * 0.3; ctx.beginPath(); ctx.ellipse(Math.cos(a) * this.w * 0.14, Math.sin(a) * this.w * 0.14, this.w * 0.12, this.w * 0.07, a, 0, 7); ctx.fill(); }
          ctx.fillStyle = "#E63946"; ctx.beginPath(); ctx.arc(0, 0, this.w * 0.07, 0, 7); ctx.fill();
        }
        if (this.dorees.has(ca.id) && !ca.trouvee) {   // paire dorée : un liseré qui respire et une étoile
          ctx.strokeStyle = "#FFD23F"; ctx.lineWidth = 3 + Math.sin(this.temps * 4) * 1.2; arrondi(ctx, -this.w / 2 + 2, -this.h / 2 + 2, this.w - 4, this.h - 4, 10); ctx.stroke();
          ctx.fillStyle = "#FFD23F"; etoile(ctx, this.w * 0.24, -this.h * 0.3, this.w * 0.13, this.temps);
        }
        if (vue > 0.05) { ctx.globalAlpha = e * Math.min(0.8, vue * 1.4); ctx.fillStyle = "#FFF8EA"; arrondi(ctx, -this.w / 2, -this.h / 2, this.w, this.h, 12); ctx.fill(); sprite(ctx, this.c.img(ca.id), 0, -this.h * 0.04, this.w * 0.82, 0, 1, false); }
      }
      ctx.restore();
    });
    for (const l of this.lucioles) {
      const g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, 22); g.addColorStop(0, "rgba(240,255,150,0.95)"); g.addColorStop(1, "rgba(216,255,106,0)");
      ctx.fillStyle = g; ctx.fillRect(l.x - 22, l.y - 22, 44, 44);
    }
    if (this.souffle > 0) traitsAlize(ctx, this.L, this.H, this.temps * 3, this.souffle, this.oy / this.H, 0.9);
    if (this.coupDoeil > 0) texteContour(ctx, "Regarde bien…", this.L / 2, this.oy - 24, 20, "#FFE066");
    this.combo.dessiner(ctx, this.L / 2, Math.max(96, this.H * 0.118));
    this.dessinerFiche(ctx);
    this.guide.dessiner(ctx, this.L, this.H, this.temps, this.H - Math.max(84, this.H * 0.11));
    this.bonus.dessiner(ctx, this.L, this.H);
  }
}

export const MODES_MEMORY = {
  trankil: ["Regarde les cartes au début, puis retourne-les deux par deux.", "Deux cartes pareilles restent visibles.", "Pas de chrono : prends ton temps."],
  probleme: ["C'est la veillée : chaque carte ouverte allume sa lampe.", "Les lucioles laissent voir un instant les cartes qu'elles survolent.", "Tous les trois ratés, l'alizé échange deux cartes sous tes yeux."],
};
const def: DefJeu = {
  id: "memory-pei", titre: "Memory péi", accroche: "Retrouve les paires de fruits et légumes, de jour ou à la veillée.",
  regles: [], niveaux: 20, theme: THEMES.case, visuels: "photos",
  modes: MODES_MEMORY, decor: { lieu: "kaz", heure: "jour" }, themeFx: "fruits", iakwfx: true,
  // Une paire trouvée fait jaillir des étoiles (plus de jus qui éclabousse : on ne coupe pas de fruit ici)
  sigFx: { succes: ["etoiles", "eclat"], grand: ["etoiles", "anneau", "confettis"] },
  nuit: (mode) => (mode === "probleme" ? 0.72 : 0),
  creer: (c, n) => new Memory(c, n),
};
export default def;
