// Bazar Krush v2 (déc. 2026, KwFX) : on échange deux fruits voisins pour en aligner trois ou plus.
// Inventions péi : le bertel à remplir avec le fruit demandé, l'alizé qui décale une ligne annoncée à l'avance,
// la pluie qui arrose les fruits (+25 % de points), le koudmin, et un letchi précieux rare relié au portefeuille de letchis.
// Bonus : 4 alignés = fruit rayé, 5 alignés = étoile péi, forme en L ou en T = pétard ; deux bonus échangés = super combo.
// Apprentissage : chaque fruit du bertel s'accompagne d'un fait vérifié, et chaque partie ouvre une page du carnet des fruits péi.
import { Choix, Pouvoir, CielPei, bertel, traitsAlize, lignes, marge } from "../commun/outils-pei";
import { creerProgression, type Fait } from "../commun/action-pei";
import { couleurDe } from "../commun/photos";
import { type Contexte, type DefJeu, type Jeu, THEMES, sprite, arrondi, texteContour, etoilesPour, melanger } from "../commun/moteur2d";
import { cadencePrecieux } from "../commun/cadence-precieux";

const TYPES_TOUS = ["letchi", "mangue", "carambole", "combava", "grenadine", "orange", "goyave", "pasteque", "coco", "jamalac-blanc"];
const NOMS: Record<string, string> = { letchi: "letchi", mangue: "mangue", carambole: "carambole", combava: "combava", grenadine: "grenadine", orange: "orange", goyave: "goyave", pasteque: "pastèque", coco: "coco", "jamalac-blanc": "jamalac" };

/** Un fait par fruit (sources : Réunion Tourisme, CIRAD, DAAF, ARS La Réunion). Affiché quand le bertel demande ce fruit. */
const FAIT_DE: Record<string, Fait> = {
  letchi: { titre: "Le letchi", texte: "introduit à La Réunion en 1764, il mûrit en décembre : c'est le fruit des fêtes." },
  mangue: { titre: "La mangue", texte: "elle fait partie des grandes cultures fruitières de l'île, avec le letchi, la banane, l'ananas et les agrumes." },
  carambole: { titre: "La carambole", texte: "coupée en tranches, elle dessine une étoile." },
  combava: { titre: "Le combava", texte: "son zeste et ses feuilles sont très parfumés. À La Réunion, on en met dans le rougail." },
  grenadine: { titre: "La grenadine", texte: "c'est un fruit de la passion. Il pousse sur une liane qui peut atteindre 10 mètres de long." },
  orange: { titre: "L'orange", texte: "c'est un agrume. Les agrumes forment l'une des cinq grandes filières fruitières de La Réunion." },
  goyave: { titre: "Les goyaviers", texte: "le goyavier-fraise, aux petits fruits rouges, s'est installé tout seul dans les forêts de l'île." },
  pasteque: { titre: "La pastèque", texte: "elle contient environ 90 % d'eau : c'est un fruit très rafraîchissant." },
  coco: { titre: "La noix de coco", texte: "elle cache une eau qui se boit et une chair blanche qu'on peut râper." },
  "jamalac-blanc": { titre: "Le jamalac", texte: "il se mange cru, bien frais." },
};
const FAITS: Fait[] = TYPES_TOUS.map((t) => FAIT_DE[t]);
const DEFIS = [
  { txt: "Fais une cascade de 4", cle: "cascade", cible: 4 },
  { txt: "Crée 2 étoiles péi", cle: "etoiles", cible: 2 },
  { txt: "Crée un pétard (forme en L ou en T)", cle: "petards", cible: 1 },
  { txt: "Remplis 2 bertels", cle: "bertels", cible: 2 },
  { txt: "Brise un letchi précieux", cle: "precieux", cible: 1 },
  { txt: "Échange deux bonus pour un super combo", cle: "super", cible: 1 },
];
const P = creerProgression("bazar-krush", "Carnet des fruits péi", DEFIS, FAITS, "🧺");

type Spe = 0 | 1 | 2 | 3 | 4; // 1 ligne, 2 colonne, 3 étoile, 4 pétard
type Case = { t: number; special: Spe; y: number; x: number; s: number; vie: number } | null;
type Pt = { c: number; r: number };
type Cree = { c: number; r: number; special: 1 | 2 | 3 | 4; t: number };
type Run = { t: number; h: boolean; c: number; r: number; n: number };
type Msg = { texte: string; t: number; dur: number; prio: number };

class Krush implements Jeu {
  L: number; H: number;
  C = 7; R = 8;
  g: Case[][] = [];
  types: string[];
  score = 0; coups: number; objectif: number;
  temps = 0;
  sel: Pt | null = null;
  depart: { x: number; y: number } | null = null;
  occupe = 0;        // animations en cours
  combo = 0;
  fini = false;
  echange: { a: [number, number]; b: [number, number]; retour: boolean; t: number } | null = null;
  cell = 50; ox = 0; oy = 0;
  pb: boolean;
  sac = { t: 0, n: 0, max: 20, pop: 0 };          // bertel à remplir avec un fruit précis
  alize: { r: number; dir: number; dans: number } | null = null;   // ligne que le vent va décaler
  ventPret = false; souffle = 0;
  choix: Choix; koudmin: Pouvoir; ciel: CielPei; choixFait = false; repos = 0; indice: Pt[] | null = null;
  cascadeMax = 0;
  stats = { etoiles: 0, petards: 0, bertels: 0, super: 0 };
  tips = new Set<string>(); msg: Msg | null = null; iMeteo = 0; jouees = 0; flash = 0; bilanFait = false;
  // letchi précieux (KwFX) : rare, il flotte à côté du bertel quelques secondes ; on le touche pour le briser, 3 au plus par partie
  lt: { x: number; t: number; vie: number } | null = null; ltDans = 40; ltPris = 0;
  ltPartie = Date.now() + "-" + Math.floor(Math.random() * 1e6);
  // mise en page (recalculée à chaque redimensionnement)
  paysage = false; bw = 70;
  rBertel = { x: 0, y: 0 };
  zLt = { x0: 0, x1: 0, y: 0, taille: 56 };
  kx = 0; ky = 0;
  rBulle = { x: 0, y: 0, w: 200, h: 70 };
  yInfo = 0; infoTxt = "";

  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme";
    this.choix = new Choix(c); this.koudmin = new Pouvoir(c, "🤝", "Koudmin"); this.ciel = new CielPei(c);
    this.koudmin.place = () => ({ x: this.kx, y: this.ky });
    const nb = niveau <= 6 ? 5 : niveau <= 18 ? 6 : 7;
    this.types = melanger(TYPES_TOUS, c.rnd).slice(0, nb);
    this.coups = Math.max(14, 26 - Math.floor(niveau / 3));
    this.objectif = 1200 + niveau * 350;
    if (!this.pb) this.coups = 9999;
    this.sac = { t: Math.floor(c.rnd() * nb), n: 0, max: this.pb ? 12 + niveau : 16 + niveau * 2, pop: 0 };
    this.ltDans = 35 + c.rnd() * 25;
    if (this.pb) this.nouvelAlize();
    this.disposer();
    this.remplir();
    this.hud();
    if (niveau === 1) this.dire("Fais glisser un fruit vers son voisin pour en aligner trois.", 12, 3);
    else this.annonceFruit();
  }

  // ---------------------------------------------------------------- mise en page
  // Le cadre du jeu superpose en HTML le score, le niveau et (en portrait) une pastille d'info en haut, et le lien du site en bas au centre :
  // rien d'important ne doit passer dessous.
  disposer() {
    const L = this.L, H = this.H, m = marge(L, H), R = this.R, C = this.C;
    const rk = Math.min(38, Math.min(L, H) * 0.09), pied = 48, fy = H - pied;
    let paysage = L >= H * 1.2;
    let cell = 0, pw = 0, oy = 0, ox = 0, hud = 92;
    if (paysage) {
      cell = Math.min((H - hud - pied + 10) / R, (L * 0.5) / C, 74);
      pw = Math.min(300, L - cell * C - m * 3 - 24);
      if (pw < 250 || cell < 30) paysage = false;
    }
    this.paysage = paysage;
    if (paysage) {
      const T = cell * C, groupe = T + 24 + pw;
      oy = hud + Math.max(0, (H - hud - m - cell * R) / 2);
      ox = (L - groupe) / 2;
      // le lien du site occupe le bas du centre : si la grille passe dessus, on la pousse à gauche, puis on réduit au besoin
      const fx0 = L / 2 - 98;
      if (oy + cell * R > fy && ox + T > fx0) ox = Math.max(m, fx0 - 12 - T);
      if (oy + cell * R > fy && ox + T > fx0) { cell = (fy - oy) / R; ox = Math.max(m, (L - (cell * C + 24 + pw)) / 2); }
      const T2 = cell * C, x0 = ox + T2 + 24, x1 = x0 + pw;
      this.cell = cell; this.ox = ox; this.oy = oy;
      this.bw = Math.min(72, cell * 1.7);
      this.rBertel = { x: x0, y: oy };
      this.kx = x1 - rk; this.ky = oy + 22 + rk;
      const ligne1 = Math.max(this.bw, 22 + rk * 2), taille = Math.min(52, this.bw * 0.85);
      this.zLt = { x0: x0 + 8, x1: x1 - 8, y: oy + ligne1 + 6 + taille / 2, taille };
      this.yInfo = oy + ligne1 + 6 + taille + 14;
      const yb = this.yInfo + 14;
      this.rBulle = { x: x0, y: yb, w: pw, h: Math.max(48, fy - yb) };
    } else {
      const bw = Math.min(72, L * 0.19), byy = 140, haut = byy + bw + 12, bas = 92 + pied;
      this.cell = Math.min((L * 0.92) / C, (H - haut - bas) / R, 74);
      const T = this.cell * C;
      this.ox = (L - T) / 2; this.oy = haut;
      this.bw = bw;
      this.rBertel = { x: this.ox, y: byy };
      const x1 = this.ox + T - 6, x0 = Math.max(this.ox + bw * 2.35 + 44, x1 - 140), taille = Math.min(58, bw * 0.85);
      this.zLt = { x0, x1, y: byy + bw / 2, taille };
      const bas0 = this.oy + this.cell * R;
      this.kx = this.ox + T - rk; this.ky = bas0 + 22 + rk;
      this.rBulle = { x: this.ox, y: bas0 + 14, w: T - rk * 2 - 14, h: Math.max(52, Math.min(84, fy - bas0 - 14)) };
    }
  }
  redim(L: number, H: number) { this.L = L; this.H = H; this.disposer(); this.hud(); }
  dire(texte: string, dur = 6, prio = 1) {
    const a = this.msg;
    if (a && a.t < a.dur && a.prio > prio) return;
    this.msg = { texte, t: 0, dur, prio };
  }
  annonceFruit() {
    const id = this.types[this.sac.t], f = FAIT_DE[id];
    this.dire(f ? `${f.titre} : ${f.texte}` : `Remplis le bertel de ${NOMS[id]}s.`, 9, 1);
  }
  hud() {
    const pluie = this.arrose();
    this.infoTxt = this.pb ? `Objectif ${this.objectif}${this.alize ? ` · alizé dans ${this.alize.dans}` : ""}${pluie ? " · 💧 +25 %" : ""}` : pluie ? "💧 Pluie : +25 % de points" : "";
    // en paysage, la pastille d'info du cadre passerait sur la grille : le texte est dessiné dans le panneau
    const info = this.paysage || !this.infoTxt ? undefined : this.infoTxt;
    this.c.hud({ score: this.score, objectif: this.pb ? `${this.coups} coups` : `bertel ${this.sac.n}/${this.sac.max}`, info });
  }
  /** La pluie arrose les fruits : tout vaut un quart de plus. */
  arrose() { const m = this.ciel.temps.meteo; return m === "pluie" || m === "orage"; }

  nouvelAlize() { this.alize = { r: Math.floor(this.c.rnd() * this.R), dir: this.c.rnd() < 0.5 ? -1 : 1, dans: 4 }; }
  /** L'alizé décale toute une ligne d'une case ; le fruit du bout revient de l'autre côté. */
  souffler() {
    const a = this.alize; if (!a) return;
    const ligne = Array.from({ length: this.C }, (_, c) => this.g[c][a.r]);
    for (let c = 0; c < this.C; c++) { const src = (c - a.dir + this.C) % this.C, ca = ligne[src]; this.g[c][a.r] = ca; if (ca && Math.abs(src - c) > 1) ca.x = a.dir > 0 ? -1 : this.C; }
    const y = this.oy + (a.r + 0.5) * this.cell;
    this.c.kw.joue("alizePei", a.dir > 0 ? this.ox : this.ox + this.cell * this.C, y, { intensite: 0.8 }); this.c.kw.son("vent"); this.c.kw.banniere("L'alizé souffle !", 0.45);
    this.souffle = 1; this.combo = 0; this.occupe = 0.4; this.nouvelAlize(); this.hud();
  }
  /** Koudmin : tous les fruits de la sorte demandée partent dans le bertel. */
  lancerKoudmin() {
    const m = new Set<string>();
    for (let c = 0; c < this.C; c++) for (let r = 0; r < this.R; r++) if (this.g[c][r]?.t === this.sac.t) m.add(c + "," + r);
    this.c.kw.banniere("Koudmin !", 0.6);
    if (m.size) { this.combo = 0; this.detruireCases(m, []); }
  }
  chercherCoup(): Pt[] | null {
    for (let c = 0; c < this.C; c++) for (let r = 0; r < this.R; r++) for (const [dc, dr] of [[1, 0], [0, 1]]) {
      const b = { c: c + dc, r: r + dr }; if (b.c >= this.C || b.r >= this.R) continue;
      const A = this.g[c][r], B = this.g[b.c][b.r];
      if (A?.special && B?.special) return [{ c, r }, b];
      if (A?.special === 3 || B?.special === 3) return [{ c, r }, b];
      this.permuter({ c, r }, b); const ok = this.trouver().size > 0; this.permuter({ c, r }, b); if (ok) return [{ c, r }, b];
    }
    return null;
  }

  nouvelle(r: number): Case { return { t: Math.floor(this.c.rnd() * this.types.length), special: 0, y: r - this.R - 1, x: 0, s: 1, vie: 1 }; }
  remplir() {
    for (let c = 0; c < this.C; c++) { this.g[c] = []; for (let r = 0; r < this.R; r++) {
      let k: number;
      do { k = Math.floor(this.c.rnd() * this.types.length); }
      while ((c >= 2 && this.g[c - 1][r]?.t === k && this.g[c - 2][r]?.t === k) || (r >= 2 && this.g[c][r - 1]?.t === k && this.g[c][r - 2]?.t === k));
      this.g[c][r] = { t: k, special: 0, y: r - this.R - 2 - c * 0.3, x: c, s: 1, vie: 1 };
    } }
  }
  vers(x: number, y: number) { const c = Math.floor((x - this.ox) / this.cell), r = Math.floor((y - this.oy) / this.cell); return c >= 0 && c < this.C && r >= 0 && r < this.R ? { c, r } : null; }

  // ---------------------------------------------------------------- toucher
  ltPos() {
    const z = this.zLt, l = this.lt; const t = l ? l.t : 0;
    const amp = Math.max(0, (z.x1 - z.x0 - z.taille) / 2);
    return { x: (z.x0 + z.x1) / 2 + Math.sin(t * 1.1) * amp, y: z.y + Math.sin(t * 2.4) * 6 };
  }
  down(x: number, y: number) {
    if (this.fini || this.choix.down(x, y, this.L, this.H)) return;
    this.repos = 0; this.indice = null;
    if (this.lt) { const p = this.ltPos(); if (Math.hypot(x - p.x, y - p.y) < this.zLt.taille * 0.8) { this.casserLetchi(); return; } }
    if (!this.occupe && this.koudmin.down(x, y, this.L, this.H)) { this.lancerKoudmin(); return; }
    this.down2(x, y);
  }
  down2(x: number, y: number) { if (this.occupe || this.fini) return; const p = this.vers(x, y); if (p) { this.sel = p; this.depart = { x, y }; this.c.kw.ev("clic", x, y); } }
  move(x: number, y: number) {
    if (!this.sel || !this.depart || this.occupe) return;
    const dx = x - this.depart.x, dy = y - this.depart.y;
    if (Math.hypot(dx, dy) < this.cell * 0.4) return;
    const d = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
    const b = { c: this.sel.c + d[0], r: this.sel.r + d[1] };
    if (b.c >= 0 && b.c < this.C && b.r >= 0 && b.r < this.R) this.essayer(this.sel, b);
    this.sel = null; this.depart = null;
  }
  up(x: number, y: number) {
    if (!this.sel || this.occupe) { this.sel = null; return; }
    const p = this.vers(x, y);
    if (p && (p.c !== this.sel.c || p.r !== this.sel.r) && Math.abs(p.c - this.sel.c) + Math.abs(p.r - this.sel.r) === 1) this.essayer(this.sel, p);
  }

  /** Le letchi précieux est touché : il se brise et ses éclats s'envolent vers le total de letchis. */
  casserLetchi() {
    const l = this.lt; if (!l) return;
    const p = this.ltPos(); this.lt = null; this.ltPris++; this.ltDans = 70 + this.c.rnd() * 40;
    this.c.kw.ev("letchi", p.x, p.y, { n: 1 });
    this.c.kw.joue("poussiereOr", p.x, p.y, { intensite: 1 }); this.c.kw.eclat(p.x, p.y, "#FF7AA8", 140, 520);
    this.c.kw.banniere("Letchi précieux !", 1);
    this.c.fx.gerbe(p.x, p.y, "#ff8ab4", 26, 300, 1); this.c.fx.etoiles(p.x, p.y, 18); this.c.fx.secouer(0.2);
    this.c.fx.texte("+60", p.x, p.y + 40, "#ffe0ec", 26);
    this.c.sons.piece(); this.score += 60; this.hud();
  }

  // ---------------------------------------------------------------- échanges et bonus
  essayer(a: Pt, b: Pt) {
    this.permuter(a, b);
    const A = this.g[a.c][a.r]!, B = this.g[b.c][b.r]!;
    if (A.special && B.special) {   // deux bonus échangés : super combo
      this.coups--; this.jouees++; this.stats.super++; this.guideFait(); this.avancerVent(); this.superCombo(a, b); this.hud(); return;
    }
    if (A.special === 3 || B.special === 3) {   // étoile contre un fruit : tous les fruits de cette sorte partent
      this.coups--; this.jouees++; this.guideFait(); this.c.kw.son("eclat"); this.avancerVent();
      const etoile = A.special === 3 ? A : B, cible = A.special === 3 ? B.t : A.t;
      etoile.special = 0;
      const marques = new Set<string>();
      for (let c = 0; c < this.C; c++) for (let r = 0; r < this.R; r++) if (this.g[c][r]?.t === cible) marques.add(c + "," + r);
      marques.add(a.c + "," + a.r); marques.add(b.c + "," + b.r);
      const p = { x: this.ox + (b.c + 0.5) * this.cell, y: this.oy + (b.r + 0.5) * this.cell };
      this.c.kw.joue("aura", p.x, p.y, { intensite: 0.9 }); this.c.kw.banniere("Étoile péi !", 0.6);
      this.combo = 0; this.detruireCases(marques, []); this.hud(); return;
    }
    if (this.trouver().size) { this.coups--; this.jouees++; this.combo = 0; this.guideFait(); this.avancerVent(); this.resoudre([b, a]); this.hud(); }
    else { this.permuter(a, b); this.echange = { a: [a.c, a.r], b: [b.c, b.r], retour: true, t: 0.25 }; this.c.kw.ev("erreur", this.ox + (a.c + 0.5) * this.cell, this.oy + (a.r + 0.5) * this.cell); }
  }
  guideFait() { if (this.msg && this.msg.prio === 3) { this.msg = null; this.annonceFruit(); } }
  avancerVent() { if (this.alize && --this.alize.dans <= 0) this.ventPret = true; }
  permuter(a: Pt, b: Pt) { const t = this.g[a.c][a.r]; this.g[a.c][a.r] = this.g[b.c][b.r]; this.g[b.c][b.r] = t; }

  /** Deux bonus échangés : l'effet dépend du couple. */
  superCombo(a: Pt, b: Pt) {
    const A = this.g[a.c][a.r]!, B = this.g[b.c][b.r]!;
    const sa = A.special, sb = B.special, m = new Set<string>();
    const ajoute = (c: number, r: number) => { if (c >= 0 && c < this.C && r >= 0 && r < this.R && this.g[c][r]) m.add(c + "," + r); };
    A.special = 0; B.special = 0; ajoute(a.c, a.r); ajoute(b.c, b.r);
    const lig = (s: number) => s === 1 || s === 2;
    let nom = "Super combo !";
    if (sa === 3 && sb === 3) { for (let c = 0; c < this.C; c++) for (let r = 0; r < this.R; r++) ajoute(c, r); nom = "Tout le bazar !"; }
    else if (sa === 3 || sb === 3) {
      const autre = sa === 3 ? B : A, s2 = sa === 3 ? sb : sa;
      let k = 0;
      for (let c = 0; c < this.C; c++) for (let r = 0; r < this.R; r++) { const ca = this.g[c][r]; if (ca && ca.t === autre.t) { ca.special = s2 === 4 ? 4 : ((k++ % 2) + 1) as Spe; ajoute(c, r); } }
      nom = "Pluie de bonus !";
    } else if (lig(sa) && lig(sb)) {
      for (let i = 0; i < this.C; i++) ajoute(i, b.r);
      for (let j = 0; j < this.R; j++) ajoute(b.c, j);
      nom = "Croix de feu !";
    } else if (sa === 4 && sb === 4) {
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) ajoute(b.c + i, b.r + j);
      nom = "Gros boum !";
    } else {   // rayé + pétard : trois lignes et trois colonnes
      for (let k = -1; k <= 1; k++) { for (let i = 0; i < this.C; i++) ajoute(i, b.r + k); for (let j = 0; j < this.R; j++) ajoute(b.c + k, j); }
      nom = "Grand coup de balai !";
    }
    const x = this.ox + (b.c + 0.5) * this.cell, y = this.oy + (b.r + 0.5) * this.cell;
    this.c.kw.plan([{ outil: "joue", nom: "hitstop", duree: 110 }, { outil: "joue", nom: "lignes", x, y, intensite: 0.9 }, { outil: "joue", nom: "aura", x, y, intensite: 1 },
      { outil: "joue", nom: "onomatopee", x, y, texte: "OTÉ !", intensite: 1 }, { outil: "son", nom: "combo" }]);
    this.c.kw.banniere(nom, 0.8); this.c.fx.secouer(0.5);
    this.dire("Deux bonus échangés : super combo !", 5, 2);
    this.score += 200; this.combo = 0; this.detruireCases(m, []);
  }

  trouver(): Set<string> {
    const m = new Set<string>();
    for (let r = 0; r < this.R; r++) for (let c = 0; c < this.C - 2; c++) { const t = this.g[c][r]?.t; if (t != null && this.g[c + 1][r]?.t === t && this.g[c + 2][r]?.t === t) for (let k = 0; k < 3; k++) m.add(c + k + "," + r); }
    for (let c = 0; c < this.C; c++) for (let r = 0; r < this.R - 2; r++) { const t = this.g[c][r]?.t; if (t != null && this.g[c][r + 1]?.t === t && this.g[c][r + 2]?.t === t) for (let k = 0; k < 3; k++) m.add(c + "," + (r + k)); }
    return m;
  }
  /** Alignements en cours et bonus à créer : 4 = rayé, 5 = étoile, L ou T = pétard. */
  analyser(pivots: Pt[]): { marques: Set<string>; crees: Cree[] } {
    const runs: Run[] = [];
    for (let r = 0; r < this.R; r++) { let c = 0; while (c < this.C) { const t = this.g[c][r]?.t; if (t == null) { c++; continue; } let n = 1; while (c + n < this.C && this.g[c + n][r]?.t === t) n++; if (n >= 3) runs.push({ t, h: true, c, r, n }); c += n; } }
    for (let c = 0; c < this.C; c++) { let r = 0; while (r < this.R) { const t = this.g[c][r]?.t; if (t == null) { r++; continue; } let n = 1; while (r + n < this.R && this.g[c][r + n]?.t === t) n++; if (n >= 3) runs.push({ t, h: false, c, r, n }); r += n; } }
    const cases = (u: Run): Pt[] => Array.from({ length: u.n }, (_, i) => (u.h ? { c: u.c + i, r: u.r } : { c: u.c, r: u.r + i }));
    const marques = new Set<string>();
    for (const u of runs) for (const p of cases(u)) marques.add(p.c + "," + p.r);
    const crees: Cree[] = [], pris = new Set<string>(), utilises = new Set<Run>();
    const choisir = (u: Run): Pt => { const cs = cases(u); return pivots.find((p) => cs.some((q) => q.c === p.c && q.r === p.r)) ?? cs[Math.floor(cs.length / 2)]; };
    const poser = (p: Pt, special: 1 | 2 | 3 | 4, t: number) => { const k = p.c + "," + p.r; if (pris.has(k)) return; pris.add(k); crees.push({ c: p.c, r: p.r, special, t }); };
    for (const u of runs) if (u.n >= 5) { poser(choisir(u), 3, u.t); utilises.add(u); }
    for (const H of runs) {
      if (!H.h || utilises.has(H)) continue;
      for (const V of runs) {
        if (V.h || V.t !== H.t || utilises.has(V) || utilises.has(H)) continue;
        if (V.c >= H.c && V.c < H.c + H.n && H.r >= V.r && H.r < V.r + V.n) { poser({ c: V.c, r: H.r }, 4, H.t); utilises.add(H); utilises.add(V); }
      }
    }
    for (const u of runs) if (u.n === 4 && !utilises.has(u)) { poser(choisir(u), u.h ? 2 : 1, u.t); utilises.add(u); }
    return { marques, crees };
  }
  resoudre(pivots: Pt[]) { const a = this.analyser(pivots); if (a.marques.size) this.detruireCases(a.marques, a.crees); }

  // Renommé le 30/11 : « detruire » est le nom que le moteur réserve au rangement de fin de
  // partie, et il l'appelle sans argument. La collision cassait la compilation du site entier,
  // et faisait planter l'arrêt du jeu.
  detruireCases(m: Set<string>, crees: Cree[]) {
    // les bonus pris dans l'explosion déclenchent leur effet, en chaîne
    const pile = [...m];
    while (pile.length) {
      const k = pile.pop()!; const [c, r] = k.split(",").map(Number); const ca = this.g[c][r];
      if (!ca || !ca.special) continue;
      const sp = ca.special; ca.special = 0;
      const ajout: string[] = [];
      if (sp === 1) for (let i = 0; i < this.C; i++) ajout.push(i + "," + r);
      if (sp === 2) for (let i = 0; i < this.R; i++) ajout.push(c + "," + i);
      if (sp === 3) for (let i = 0; i < this.C; i++) for (let j = 0; j < this.R; j++) if (this.g[i][j]?.t === ca.t) ajout.push(i + "," + j);
      if (sp === 4) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (this.g[c + i]?.[r + j]) ajout.push(c + i + "," + (r + j));
      for (const a of ajout) if (!m.has(a) && this.g[Number(a.split(",")[0])]?.[Number(a.split(",")[1])]) { m.add(a); pile.push(a); }
      const x = this.ox + (c + 0.5) * this.cell, y = this.oy + (r + 0.5) * this.cell;
      this.c.fx.secouer(sp === 4 ? 0.35 : 0.2);
      if (sp === 1 || sp === 2) this.c.kw.joue("lignes", x, y, { intensite: 0.7 });
      else if (sp === 3) this.c.kw.joue("aura", x, y, { intensite: 0.8 });
      else { this.c.kw.joue("impact", x, y, { intensite: 0.9 }); this.c.kw.onoma("POKk !", x, y, 0.8); }
    }
    this.combo++; this.cascadeMax = Math.max(this.cascadeMax, this.combo);
    let pourSac = 0, coul = "#ffe066";
    const arrose = this.arrose();
    let gain = m.size * 20 * this.combo; if (arrose) gain = Math.round(gain * 1.25);
    this.score += gain;
    let sx = 0, sy = 0;
    for (const k of m) {
      const [c, r] = k.split(",").map(Number); const ca = this.g[c][r]; if (!ca) continue;
      const x = this.ox + (c + 0.5) * this.cell, y = this.oy + (r + 0.5) * this.cell; sx += x; sy += y;
      this.c.fx.gerbe(x, y, couleurDe(this.types[ca.t]), 8, 180, 2);
      if (ca.t === this.sac.t) pourSac++;
      coul = couleurDe(this.types[ca.t]);
      this.g[c][r] = null;
    }
    for (const cr of crees) {
      this.g[cr.c][cr.r] = { t: cr.t, special: cr.special, y: cr.r, x: cr.c, s: 1.4, vie: 1 };
      const x = this.ox + (cr.c + 0.5) * this.cell, y = this.oy + (cr.r + 0.5) * this.cell;
      this.c.kw.joue("etoiles", x, y, { intensite: 0.7 });
      if (cr.special === 3) { this.stats.etoiles++; this.score += 80; this.c.kw.banniere("Étoile péi !", 0.6); this.astuce("etoile", "Une étoile péi ! Échange-la avec un fruit voisin : tous les fruits de cette sorte disparaissent."); }
      else if (cr.special === 4) { this.stats.petards++; this.score += 60; this.c.kw.banniere("Pétard !", 0.6); this.astuce("petard", "Un pétard ! Quand il part, il fait exploser les fruits tout autour."); }
      else this.astuce("raye", "Un fruit rayé ! Il vide toute une ligne ou toute une colonne quand il part.");
    }
    const cx = sx / Math.max(1, m.size), cy = sy / Math.max(1, m.size);
    const ret = this.c.kw.ev("bonne", cx, cy, { couleur: coul, points: gain });
    if (ret.pepite) { this.score += 150; this.c.fx.texte("Pépite +150", cx, cy - 40, "#FFD23F", 24); }
    if (this.combo === 3) this.c.kw.comboMax(cx, cy, "POKk !"); else if (this.combo >= 5) this.c.kw.comboMax(cx, cy, "OTÉ !");
    if (pourSac) {
      const avant = this.sac.n; this.sac.n = Math.min(this.sac.max, this.sac.n + pourSac); this.sac.pop = 1;
      this.koudmin.ajouter(pourSac / 14); this.c.kw.son("bertel");
      if (avant < this.sac.max && this.sac.n >= this.sac.max) {
        this.score += 300; this.stats.bertels++; this.c.kw.banniere("Bertel plein ! +300", 0.7); this.c.kw.joue("koudminPei", this.ox + this.cell, this.oy - 60, { intensite: 0.8 });
        if (this.pb) { this.sac.n = 0; this.sac.t = Math.floor(this.c.rnd() * this.types.length); this.sac.max = Math.max(10, this.sac.max - 1); this.annonceFruit(); }
      }
      if (!this.choixFait && this.sac.n >= this.sac.max / 2) {
        this.choixFait = true;
        this.choix.proposer([{ id: "etoile", ic: "✦", nom: "Une étoile", txt: "Un fruit étoile qui vide toute une sorte." }, this.pb ? { id: "coups", ic: "➕", nom: "4 coups de plus", txt: "Plus de temps pour viser l'objectif." } : { id: "raye", ic: "〰️", nom: "Deux fruits rayés", txt: "Chacun vide une ligne entière." }],
          (id) => { if (id === "coups") this.coups += 4; else this.poser(id === "etoile" ? [3] : [1, 2]); this.hud(); });
      }
    }
    this.c.fx.texte(`+${gain}`, cx, cy, arrose ? "#bff3ff" : "#ffe066", 26 + this.combo * 2);
    if (this.combo >= 3) this.c.fx.texte(this.combo >= 5 ? "Gayar gayar !" : "Gayar !", this.L / 2, this.oy - 30, "#9cff9c", 34);
    // gravité
    for (let c = 0; c < this.C; c++) {
      const col = this.g[c].filter((x) => x);
      const manque = this.R - col.length;
      const nouv: Case[] = [];
      for (let i = 0; i < manque; i++) { const n = this.nouvelle(i); n!.y = -manque + i - 0.5; n!.x = c; nouv.push(n); }
      this.g[c] = [...nouv, ...col];
    }
    this.occupe = 0.35;
    this.hud();
  }
  /** Conseil montré une seule fois par partie, quand le joueur découvre un bonus. */
  astuce(cle: string, texte: string) { if (this.tips.has(cle)) return; this.tips.add(cle); this.dire(texte, 7, 2); }

  poser(speciaux: (1 | 2 | 3 | 4)[]) {
    for (const sp of speciaux) { const c = Math.floor(this.c.rnd() * this.C), r = Math.floor(this.c.rnd() * this.R), ca = this.g[c][r]; if (ca) { ca.special = sp; ca.s = 1.6; this.c.kw.joue("etoiles", this.ox + (c + 0.5) * this.cell, this.oy + (r + 0.5) * this.cell, { intensite: 0.6 }); } }
  }
  aDesCoups() {
    for (let c = 0; c < this.C; c++) for (let r = 0; r < this.R; r++) for (const [dc, dr] of [[1, 0], [0, 1]]) {
      const b = { c: c + dc, r: r + dr }; if (b.c >= this.C || b.r >= this.R) continue;
      if ((this.g[c][r]?.special && this.g[b.c][b.r]?.special) || this.g[c][r]?.special === 3 || this.g[b.c][b.r]?.special === 3) return true;
      this.permuter({ c, r }, b); const ok = this.trouver().size > 0; this.permuter({ c, r }, b); if (ok) return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- fin de partie
  terminer(gagne: boolean, etoiles: number, lignes0?: string[]) {
    if (this.bilanFait) return; this.bilanFait = true; this.fini = true; this.lt = null;
    const b = P.bilan(this.score, { cascade: this.cascadeMax, etoiles: this.stats.etoiles, petards: this.stats.petards, bertels: this.stats.bertels, precieux: this.ltPris, super: this.stats.super }, this.c.rnd);
    const l = [...(lignes0 || []), ...(this.ltPris ? [`💎 ${this.ltPris} letchi${this.ltPris > 1 ? "s" : ""} précieux brisé${this.ltPris > 1 ? "s" : ""}`] : []), ...b.lignes];
    this.c.fin({ gagne, score: this.score, etoiles, lignes: l.length ? l : undefined, savoir: b.savoir, extra: { ltPartie: this.ltPartie, ltPrecieux: Math.min(3, this.ltPris) } });
  }

  maj(dt: number) {
    this.choix.maj(dt); if (this.choix.ouvert) return;
    this.temps += dt; this.koudmin.maj(dt); this.sac.pop = Math.max(0, this.sac.pop - dt * 3); this.souffle = Math.max(0, this.souffle - dt); this.flash += dt;
    if (this.msg) { this.msg.t += dt; if (this.msg.t > this.msg.dur) this.msg = null; }
    if (!this.fini) {
      this.ciel.maj(dt);
      if (this.ciel.i !== this.iMeteo) { this.iMeteo = this.ciel.i; const tp = this.ciel.temps; this.dire(`${tp.icone} ${tp.texte}${this.arrose() ? ". Les fruits sont arrosés : +25 % de points." : ""}`, 4.5, 0); this.hud(); }
    }
    // letchi précieux
    if (this.lt) {
      this.lt.t += dt; this.lt.vie -= dt;
      const p = this.ltPos();
      if (Math.random() < dt * 14) this.c.kw.eclat(p.x, p.y, "#FF9CC0", 30, 120);
      if (this.lt.vie <= 0) { this.c.kw.joue("poussiereOr", p.x, p.y, { intensite: 0.4 }); this.lt = null; this.ltDans = 70 + this.c.rnd() * 40; }
    } else if (!this.fini && this.jouees >= 6 && this.ltPris < 3 && (this.ltDans -= dt) <= 0 && cadencePrecieux.demander()) {
      this.lt = { x: 0, t: 0, vie: 9 };
      const p = this.ltPos(); this.c.kw.joue("poussiereOr", p.x, p.y, { intensite: 0.7 }); this.c.kw.banniere("Un letchi précieux !", 0.9);
    }
    // les bonus scintillent
    if (Math.random() < dt * 2.2) { const c = Math.floor(Math.random() * this.C), r = Math.floor(Math.random() * this.R), ca = this.g[c][r]; if (ca?.special) this.c.fx.gerbe(this.ox + (c + 0.5) * this.cell, this.oy + (r + 0.5) * this.cell, "#fff6a0", 3, 70, 1); }
    let bouge = false;
    for (let c = 0; c < this.C; c++) for (let r = 0; r < this.R; r++) {
      const ca = this.g[c][r]; if (!ca) continue;
      if (ca.y < r) { ca.y = Math.min(r, ca.y + dt * 14); bouge = true; } else ca.y = r;
      ca.x += (c - ca.x) * Math.min(1, dt * 18); if (Math.abs(ca.x - c) > 0.01) bouge = true;
      ca.s += (1 - ca.s) * Math.min(1, dt * 8);
    }
    if (this.echange) { this.echange.t -= dt; if (this.echange.t <= 0) this.echange = null; }
    if (this.occupe > 0) { this.occupe -= dt; if (this.occupe <= 0 && !bouge) { this.occupe = 0; this.resoudre([]); } else if (this.occupe <= 0) this.occupe = 0.05; return; }
    if (this.fini) return;
    if (bouge) return;
    if (!this.pb && this.sac.n >= this.sac.max) {
      this.stats.bertels = Math.max(this.stats.bertels, 1);
      this.terminer(true, this.cascadeMax >= 4 ? 3 : this.cascadeMax >= 3 ? 2 : 1, [`Bertel rempli · plus belle cascade ×${this.cascadeMax}`]);
      return;
    }
    if (this.coups <= 0) {
      const gagne = this.score >= this.objectif;
      this.terminer(gagne, etoilesPour(this.score, [this.objectif, this.objectif * 1.35, this.objectif * 1.8]), gagne ? undefined : [`Il manquait ${this.objectif - this.score} points. Tu y es presque !`]);
      return;
    }
    if (this.ventPret) { this.ventPret = false; this.souffler(); return; }
    if (!this.pb) { this.repos += dt; if (this.repos > 6 && !this.indice) this.indice = this.chercherCoup(); }
    if (!bouge && !this.aDesCoups()) { this.c.fx.texte("On mélange !", this.L / 2, this.H / 2, "#fff", 32); this.remplir(); }
  }

  // ---------------------------------------------------------------- dessin
  dessinerBulle(ctx: CanvasRenderingContext2D) {
    const m = this.msg; if (!m) return;
    const b = this.rBulle, a = Math.min(1, m.t / 0.25, (m.dur - m.t) / 0.4);
    let taille = 14, ls: string[] = [];
    for (; taille >= 11; taille--) {
      ctx.font = `800 ${taille}px Nunito, system-ui, sans-serif`; ls = lignes(ctx, m.texte, b.w - 24);
      if (16 + ls.length * (taille + 5) <= b.h) break;
    }
    const h = Math.min(b.h, 16 + ls.length * (taille + 5));
    ctx.save(); ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = "rgba(255,244,220,0.96)"; arrondi(ctx, b.x, b.y, b.w, h, 16); ctx.fill();
    ctx.strokeStyle = m.prio >= 2 ? "#FFD23F" : "#C9A45A"; ctx.lineWidth = 3; arrondi(ctx, b.x, b.y, b.w, h, 16); ctx.stroke();
    ctx.fillStyle = "#3A2410"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ls.forEach((l, i) => ctx.fillText(l, b.x + b.w / 2, b.y + 8 + (taille + 5) / 2 + i * (taille + 5)));
    ctx.restore();
  }

  dessiner(ctx: CanvasRenderingContext2D) {
    const { cell, ox, oy } = this, T = cell * this.C, bw = this.bw, bx = this.rBertel.x, byy = this.rBertel.y, e = 1 + this.sac.pop * 0.15;
    // bertel à remplir : le fruit demandé et le compte à côté
    ctx.save(); ctx.translate(bx + bw / 2, byy + bw / 2); ctx.scale(e, e); ctx.translate(-bx - bw / 2, -byy - bw / 2);
    bertel(ctx, bx, byy, bw, bw, this.sac.n / this.sac.max, "#C9A45A", this.sac.n >= this.sac.max ? 1 : 0); ctx.restore();
    sprite(ctx, this.c.img(this.types[this.sac.t]), bx + bw * 1.45, byy + bw * 0.55, bw * 0.7);
    texteContour(ctx, `${this.sac.n}/${this.sac.max}`, bx + bw * 2.35, byy + bw * 0.55, Math.min(22, bw * 0.3), "#FFE066");
    ctx.fillStyle = "rgba(30,60,20,0.45)"; arrondi(ctx, ox - 8, oy - 8, T + 16, cell * this.R + 16, 18); ctx.fill();
    for (let c = 0; c < this.C; c++) for (let r = 0; r < this.R; r++) { ctx.fillStyle = (c + r) % 2 ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.14)"; ctx.fillRect(ox + c * cell, oy + r * cell, cell, cell); }
    ctx.save(); ctx.beginPath(); ctx.rect(ox - 8, oy - 8, T + 16, cell * this.R + 16); ctx.clip();
    for (let c = 0; c < this.C; c++) for (let r = 0; r < this.R; r++) {
      const ca = this.g[c][r]; if (!ca) continue;
      const x = ox + (ca.x + 0.5) * cell, y = oy + (ca.y + 0.5) * cell;
      const sel = this.sel && this.sel.c === c && this.sel.r === r;
      const t = cell * 0.92 * ca.s * (sel ? 1.12 : 1) * (1 + Math.sin(this.temps * 3 + c + r) * 0.015);
      if (ca.special) {
        ctx.save(); ctx.globalCompositeOperation = "lighter";
        const pulse = 0.75 + 0.25 * Math.sin(this.temps * 5 + c * 1.3 + r);
        const g = ctx.createRadialGradient(x, y, 0, x, y, cell * 0.62); g.addColorStop(0, ca.special === 3 ? `rgba(255,240,140,${0.9 * pulse})` : ca.special === 4 ? `rgba(255,140,60,${0.85 * pulse})` : `rgba(160,220,255,${0.7 * pulse})`); g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g; ctx.fillRect(x - cell, y - cell, cell * 2, cell * 2); ctx.restore();
      }
      sprite(ctx, this.c.img(this.types[ca.t]), x, y, t, 0, 1, false);
      if (ca.special === 1 || ca.special === 2) {
        const k = 0.5 + 0.5 * Math.sin(this.temps * 6 + c + r);
        ctx.strokeStyle = `rgba(255,255,255,${0.7 + 0.3 * k})`; ctx.lineWidth = 3; ctx.beginPath();
        for (const d of [-0.12, 0.12]) { if (ca.special === 1) { ctx.moveTo(x - cell * 0.4, y + cell * d); ctx.lineTo(x + cell * 0.4, y + cell * d); } else { ctx.moveTo(x + cell * d, y - cell * 0.4); ctx.lineTo(x + cell * d, y + cell * 0.4); } }
        ctx.stroke();
      }
      if (ca.special === 3) { ctx.save(); ctx.translate(x, y); ctx.rotate(this.temps * 1.5); texteContour(ctx, "✦", 0, 0, cell * 0.55, "#fff6a0"); ctx.restore(); }
      if (ca.special === 4) { ctx.font = `${cell * 0.42}px system-ui`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("🧨", x + cell * 0.22, y - cell * 0.22); }
    }
    ctx.restore();
    // pluie : fines gouttes bleues sur le plateau quand les fruits sont arrosés
    if (this.arrose()) { ctx.save(); ctx.strokeStyle = "rgba(191,243,255,0.28)"; ctx.lineWidth = 2; for (let i = 0; i < 14; i++) { const x = ox + ((i * 0.37 + this.temps * 0.4) % 1) * T, y = oy + ((i * 0.61 + this.temps * 1.3) % 1) * cell * this.R; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 12); ctx.stroke(); } ctx.restore(); }
    // alizé annoncé : flèches sur la ligne qui va bouger
    if (this.alize) {
      const a = this.alize, y = oy + (a.r + 0.5) * cell, proche = a.dans <= 1;
      ctx.save(); ctx.globalAlpha = proche ? 0.6 + Math.sin(this.temps * 8) * 0.3 : 0.5;
      ctx.fillStyle = proche ? "rgba(255,255,255,0.28)" : "rgba(255,255,255,0.12)"; ctx.fillRect(ox, oy + a.r * cell, T, cell);
      const fx = a.dir > 0 ? ox + T + 4 : ox - 4;
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(fx + a.dir * 14, y); ctx.lineTo(fx - a.dir * 2, y - 11); ctx.lineTo(fx - a.dir * 2, y + 11); ctx.closePath(); ctx.fill();
      ctx.restore();
      texteContour(ctx, String(a.dans), a.dir > 0 ? ox - 12 : ox + T + 12, y, 18, "#fff");
    }
    if (this.souffle > 0) traitsAlize(ctx, this.L, this.H, this.temps * 3, this.souffle, oy / this.H, (oy + cell * this.R) / this.H);
    if (this.indice) for (const q of this.indice) { ctx.strokeStyle = `rgba(255,224,102,${0.6 + Math.sin(this.temps * 6) * 0.4})`; ctx.lineWidth = 4; arrondi(ctx, ox + q.c * cell + 3, oy + q.r * cell + 3, cell - 6, cell - 6, 10); ctx.stroke(); }
    // letchi précieux
    if (this.lt && !this.fini) {
      const p = this.ltPos(), s = this.zLt.taille, clig = this.lt.vie < 2.5 ? 0.55 + 0.45 * Math.sin(this.lt.t * 16) : 1;
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = clig;
      const hg = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, s * 0.95 + Math.sin(this.lt.t * 7) * 6); hg.addColorStop(0, "rgba(255,130,175,0.65)"); hg.addColorStop(1, "rgba(255,60,120,0)");
      ctx.fillStyle = hg; ctx.fillRect(p.x - s * 1.2, p.y - s * 1.2, s * 2.4, s * 2.4);
      for (let i = 0; i < 4; i++) { const a = this.lt.t * 2.2 + i * 1.57; ctx.fillStyle = "#fff0f6"; ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * s * 0.6, p.y + Math.sin(a) * s * 0.5, 2.6, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
      ctx.save(); ctx.globalAlpha = clig; sprite(ctx, this.c.img("precieux"), p.x, p.y, s, Math.sin(this.lt.t * 3) * 0.2); ctx.restore();
    }
    if (this.paysage && this.infoTxt) texteContour(ctx, this.infoTxt, this.rBulle.x + this.rBulle.w / 2, this.yInfo, 14, "#FFF4DC");
    this.koudmin.dessiner(ctx, this.L, this.H, this.temps);
    this.dessinerBulle(ctx);
    this.choix.dessiner(ctx, this.L, this.H);
  }
}

const def: DefJeu = {
  id: "bazar-krush",
  titre: "Bazar Krush",
  accroche: "Aligne les fruits péi, crée des bonus et remplis le bertel !",
  modes: {
    trankil: ["Fais glisser un fruit vers son voisin pour en aligner trois.", "Remplis le bertel avec le fruit demandé, sans limite de coups.", "Quatre alignés, cinq ou une forme en L : des bonus apparaissent."],
    probleme: ["Coups comptés : atteins l'objectif de points.", "L'alizé décale la ligne fléchée quand son compteur arrive à 0 : prépare ton coup.", "Quand il pleut, les fruits sont arrosés : +25 % de points.", "Remplis le bertel pour charger le koudmin, qui ramasse toute une sorte."],
  },
  decor: { lieu: "jardin", heure: "jour" }, themeFx: "fruits",
  iakwfx: true, echoToucher: true,
  regles: ["Fais glisser un fruit vers son voisin pour les échanger.", "Trois fruits identiques alignés disparaissent.", "Quatre alignés : un fruit rayé qui vide une ligne ou une colonne. Cinq : une étoile qui vide tous les fruits d'une sorte. Une forme en L ou en T : un pétard qui explose autour de lui.", "Échange deux bonus ensemble pour un super combo.", "Chaque partie t'apprend un fait sur un fruit péi et ouvre une page de ton carnet."],
  niveaux: 30,
  theme: THEMES.jardin,
  visuels: "photos",
  images: { precieux: "/visuels/letchi-precieux.webp" },
  progression: P.progression,
  creer: (c, n) => new Krush(c, n),
};
export default def;
