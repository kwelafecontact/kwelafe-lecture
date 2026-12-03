// Puzzle péi : de vraies pièces de puzzle (avec tenons et mortaises) taillées dans les tableaux aquarelle
// des jeux Kwélafé. On fait glisser chaque pièce à sa place ; elle s'aimante quand elle est bien posée.
import { type Contexte, type DefJeu, type Jeu, type Progression, THEMES, melanger, arrondi, cheminFond } from "../commun/moteur2d";
import { paragraphe, panneau, POLICE } from "../commun/texte";
import { dessinerBouton, dans, type Bouton } from "../commun/dessins";
import { jourReunion } from "../../jour";

type Tableau = { id: string; titre: string; savoir: string };
const TABLEAUX: Tableau[] = [
  { id: "marche-des-jus", titre: "L'étal du bord de mer", savoir: "Sur les marchés de l'île, les letchis et les mangues arrivent en été austral, autour de Noël." },
  { id: "kel-fri-sa", titre: "Les champs de cannes", savoir: "La canne à sucre est coupée pendant la campagne sucrière, à peu près de juillet à décembre." },
  { id: "kosa-in-shoz", titre: "La varangue au coucher du soleil", savoir: "La varangue est la véranda de la case créole : on s'y repose à l'ombre et on y reçoit les visiteurs." },
  { id: "ramasse-les-letchis", titre: "Le pied de letchis", savoir: "Le letchi mûrit en fin d'année : c'est le fruit des fêtes de Noël et du Nouvel An à La Réunion." },
  { id: "cari-parfait", titre: "Le cari au feu de bois", savoir: "Lontan, le cari mijotait dans une marmite en fonte, posée sur un feu de bois entre trois pierres." },
  { id: "gardiens-de-l-ile", titre: "La forêt dans les nuages", savoir: "Les Pitons, cirques et remparts de La Réunion sont inscrits au patrimoine mondial de l'UNESCO depuis 2010." },
  { id: "memory-pei", titre: "La table de la cuisine", savoir: "Le café Bourbon pointu, cultivé à La Réunion depuis le XVIIIe siècle, est l'un des cafés les plus rares du monde." },
  { id: "coulee-de-lave", titre: "La coulée de lave", savoir: "Le Piton de la Fournaise est l'un des volcans les plus actifs du monde. En mars 2026, sa lave a atteint l'océan pour la première fois depuis dix-neuf ans." },
  { id: "trie-le-bazar", titre: "La boutik du quartier", savoir: "Dans la boutik de quartier, on achetait souvent à crédit : le marchand notait tout dans un carnet." },
  { id: "bazar-krush", titre: "Le jardin créole", savoir: "Autour de la kaz, le jardin créole mêle fleurs, arbres fruitiers, légumes et plantes à tisane." },
  { id: "2048-pei", titre: "Coucher de soleil sur l'océan", savoir: "De juin à octobre, les baleines à bosse viennent près des côtes de l'île pour mettre bas et allaiter leurs petits." },
  { id: "marchand-du-bazar", titre: "La rue du marché", savoir: "Sur les marchés, on trouve aussi l'artisanat péi : vannerie en vacoa, broderie de Cilaos, sculptures en bois." },
  { id: "expressions-a-recoller", titre: "Le village créole", savoir: "Hell-Bourg, dans le cirque de Salazie, est classé parmi les Plus Beaux Villages de France pour ses cases créoles." },
  { id: "let-melanze", titre: "L'étal aux épices", savoir: "Piment, ail, gingembre, curcuma : ces épices donnent leur goût aux caris et aux rougails péi." },
  { id: "memory-lontan", titre: "L'intérieur de la kaz", savoir: "Dans la kaz lontan, le buffet et l'armoire gardaient la vaisselle et les beaux habits des grandes occasions." },
  { id: "zarlor", titre: "Le bord de mer", savoir: "Le sable des plages change selon les lieux : blanc et corallien dans l'ouest, noir et volcanique à l'Étang-Salé." },
  { id: "fusion-pei", titre: "L'étal face au lagon", savoir: "Le plus grand lagon de l'île est celui de l'Hermitage, protégé par une barrière de corail." },
  { id: "case-bleue", titre: "Le chemin de la kaz", savoir: "Lontan, la cour (lakour) était la vraie pièce à vivre de la kaz : on y cuisinait, on y lavait, on y jouait." },
];

// ---------------------------------------------------------------- progression : tableau du jour, album, jours de suite
// Que des cadeaux : jamais de reproche. Une série ne se perd pas pour 2 jours d'oubli (2 jours cyclone).
const CLE = "puzzlepei_v1";
type Sauvegarde = { album: string[]; serie: number; dernier: string; jour: { date: string; fait: boolean } | null };
let save: Sauvegarde = { album: [], serie: 0, dernier: "", jour: null };
function charger() { try { const v = JSON.parse(localStorage.getItem(CLE) || "null"); if (v && typeof v === "object") save = { ...save, ...v, album: Array.isArray(v.album) ? v.album : [] }; } catch { /* rien */ } }
function sauver() { try { localStorage.setItem(CLE, JSON.stringify(save)); } catch { /* rien */ } }
if (typeof window !== "undefined") charger();
const jourNum = (d: string) => Math.floor(Date.parse(d + "T00:00:00Z") / 86400e3);
/** Le tableau du jour : le même pour tout le monde ce jour-là (niveau de 1 à 18), du plus doux au plus riche. */
function niveauDuJour(): number { return (jourNum(jourReunion()) % TABLEAUX.length) + 1; }
function jourFait(): boolean { const j = jourReunion(); return !!save.jour && save.jour.date === j && save.jour.fait; }
/** Série affichée : elle tient encore si le dernier tableau du jour date de moins de 4 jours. */
function serieVivante(): number { return save.dernier && jourNum(jourReunion()) - jourNum(save.dernier) <= 3 ? save.serie : 0; }
/** Valide le tableau du jour ; renvoie la série du moment. */
function validerJour(): number {
  const auj = jourReunion();
  const ecart = save.dernier ? jourNum(auj) - jourNum(save.dernier) : 99;
  save.serie = ecart <= 3 ? save.serie + 1 : 1;
  save.dernier = auj; save.jour = { date: auj, fait: true };
  sauver();
  return save.serie;
}
function ajouterAlbum(id: string): boolean { if (save.album.includes(id)) return false; save.album.push(id); sauver(); return true; }
const progression: Progression = {
  monnaie: () => { const n = serieVivante(); return n > 0 ? `🌋 ${n} jour${n > 1 ? "s" : ""} de suite` : "🌋 un nouveau départ"; },
  defi: () => { const n = niveauDuJour(), t = TABLEAUX[n - 1]; return jourFait() ? `Tableau du jour réussi : « ${t.titre} ». À demain pour le suivant !` : `Tableau du jour : « ${t.titre} » (niveau ${n}) · une page d'album offerte`; },
  boutique: () => [],
  acheter: () => false,
  nomCarnet: "Album des tableaux",
  texteCarnet: (o, t) => `${o}/${t} tableaux dans ton album. Chaque tableau fini t'apprend une chose sur l'île.`,
  carnet: () => ({ titre: "Album des tableaux", total: TABLEAUX.length, pages: TABLEAUX.map((t) => (save.album.includes(t.id) ? `${t.titre} : ${t.savoir}` : null)) }),
  niveauDuJour: () => ({ niveau: niveauDuJour(), fait: jourFait(), titre: TABLEAUX[niveauDuJour() - 1].titre }),
};
const fmt = (s: number) => { const m = Math.floor(s / 60), r = Math.round(s % 60); return m ? `${m} min${r ? ` ${r} s` : ""}` : `${r} s`; };

/** Grille selon le niveau : de 12 pièces au début à 35 pour les experts. */
const grille = (n: number): [number, number] => (n <= 4 ? [3, 4] : n <= 9 ? [4, 5] : n <= 14 ? [4, 6] : [5, 7]);

type Piece = {
  col: number; lig: number; x: number; y: number;      // position actuelle (coin haut gauche du cœur de la pièce)
  bords: [number, number, number, number];            // haut, droite, bas, gauche : 0 plat, 1 tenon, -1 mortaise
  posee: boolean; eclat: number;
  rang: number;                                       // place stable dans le bac (le bac reste dans le même ordre)
  ax?: number; ay?: number;                           // destination en cours de glissement vers le bac
};

/** Distance minimale entre une pièce ou un bouton et le bord de l'écran (px). */
const MARGE = 24;

/** Photo d'une partie en cours (données simples, enregistrées sur l'appareil). */
type EtatPuzzle = {
  v: 1; tab: string;
  bords: [number, number, number, number][];
  pos: ([number, number] | null)[];     // position à l'écran (0 à 1) ; null = pièce déjà posée
  ordre: number[];                       // ordre d'affichage, par numéro de pièce
  rang?: number[];                       // place de chaque pièce dans le bac
  score: number; temps: number;
};

class Puzzle implements Jeu {
  L: number; H: number;
  t: Tableau; cols: number; ligs: number;
  pieces: Piece[] = []; ordre: Piece[] = [];          // ordre d'affichage (la dernière est au-dessus)
  bx = 0; by = 0; bw = 0; bh = 0; pw = 0; ph = 0;     // plateau et taille d'une pièce
  zone = { x: 0, y: 0, w: 0, h: 0 };                  // bac des pièces en vrac
  prise: Piece | null = null; dx = 0; dy = 0;
  posees = 0; score = 0; temps = 0; fini = false; modele = false; finAnim = 0;
  modeleUtilise = false; dernierInfo = ""; presqueDit = false;
  pb: boolean;                                         // « Mi rode problèm » : pas de tableau en transparence, pièces plus exigeantes
  serie = 0; meilleureSerie = 0;                       // pièces posées d'affilée, sans lâcher une pièce à côté
  indice: { p: Piece; t: number } | null = null;       // la place d'une pièce lâchée tout près : elle brille un instant
  brillance = 0;                                       // reflet qui traverse le tableau terminé
  minuteurFin: ReturnType<typeof setTimeout> | null = null;   // écran de fin différé : annulé si le joueur quitte avant
  aide: Bouton = { x: 0, y: 0, w: 132, h: 40, texte: "Modèle", actif: true, appui: 0, couleur: "#2e7d4f" };
  rangeur: Bouton = { x: 0, y: 0, w: 112, h: 40, texte: "Ranger", actif: true, appui: 0, couleur: "#b8742a" };
  eBac = 0.6; eBacCible = 0.6;                         // échelle des pièces du bac (elles grossissent quand il en reste peu)
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme";
    this.t = TABLEAUX[(niveau - 1) % TABLEAUX.length];
    [this.cols, this.ligs] = grille(niveau);
    // bords : chaque bord intérieur reçoit un tenon d'un côté et la mortaise correspondante de l'autre
    const hor: number[][] = [], ver: number[][] = [];
    for (let l = 0; l < this.ligs; l++) { hor[l] = []; for (let k = 0; k < this.cols - 1; k++) hor[l][k] = c.rnd() < 0.5 ? 1 : -1; }
    for (let l = 0; l < this.ligs - 1; l++) { ver[l] = []; for (let k = 0; k < this.cols; k++) ver[l][k] = c.rnd() < 0.5 ? 1 : -1; }
    for (let l = 0; l < this.ligs; l++) for (let k = 0; k < this.cols; k++) {
      this.pieces.push({
        col: k, lig: l, x: 0, y: 0, posee: false, eclat: 0, rang: 0,
        bords: [l === 0 ? 0 : -ver[l - 1][k], k === this.cols - 1 ? 0 : hor[l][k], l === this.ligs - 1 ? 0 : ver[l][k], k === 0 ? 0 : -hor[l][k - 1]],
      });
    }
    this.ordre = melanger([...this.pieces], c.rnd);
    this.ordre.forEach((p, i) => { p.rang = i; });       // l'ordre mélangé donne la place de chaque pièce dans le bac
    this.disposer();
    this.hud();
  }
  get total() { return this.pieces.length; }
  /** Tableau dessiné en transparence : tout le long en « trankil », jamais en « problèm ». */
  get facile() { return !this.pb; }
  /** Temps accordé par pièce pour ★★★ et ★★ (plus de temps en « trankil », où personne ne se presse). */
  get rythme() { return this.pb ? 1 : 1.6; }
  /** Objectif de la partie : la meilleure étoile encore à portée (on ne montre pas de compte à rebours). */
  texteObjectif(): string {
    const t3 = this.total * 8 * this.rythme, t2 = this.total * 15 * this.rythme;
    if (this.temps <= t3) return `Objectif ★★★ : fini en moins de ${fmt(t3)}`;
    if (this.temps <= t2) return `Objectif ★★ : fini en moins de ${fmt(t2)}`;
    return "Objectif ★ : finis le tableau, sans te presser";
  }
  hud() { this.dernierInfo = this.texteObjectif(); this.c.hud({ score: this.score, objectif: `${this.posees}/${this.total} pièces`, info: this.dernierInfo }); }
  /** Calcule le plateau et le bac, et range les pièces en vrac dans le bac. */
  disposer() {
    const haut = this.H * 0.155, paysage = this.L > this.H * 1.05;
    const ratio = 2 / 3;                                    // les tableaux sont en portrait 2:3
    // Marges : pièces et bouton restent loin des bords (gestes du système sur iPhone et iPad)
    if (paysage) {
      this.bh = this.H - haut - 28; this.bw = this.bh * ratio;
      if (this.bw > this.L * 0.5) { this.bw = this.L * 0.5; this.bh = this.bw / ratio; }
      this.bx = 28; this.by = haut + (this.H - haut - 28 - this.bh) / 2;
      this.zone = { x: this.bx + this.bw + 30, y: haut + 50, w: this.L - (this.bx + this.bw + 30) - 28, h: this.H - haut - 78 };
    } else {
      // plus il y a de pièces, plus le bac a besoin de place : le plateau rétrécit un peu
      const part = this.total >= 30 ? 0.42 : this.total >= 20 ? 0.46 : 0.5;
      this.bh = Math.min(this.H * part, (this.L - 40) / ratio); this.bw = this.bh * ratio;
      this.bx = (this.L - this.bw) / 2; this.by = haut + 8;
      const y0 = this.by + this.bh + 16;
      this.zone = { x: MARGE, y: y0, w: this.L - MARGE * 2, h: this.H - y0 - 28 };
    }
    this.pw = this.bw / this.cols; this.ph = this.bh / this.ligs;
    // boutons « Modèle » et « Ranger » en haut du bac ; les pièces sont rangées sous eux
    this.aide.x = this.zone.x + this.zone.w - this.aide.w; this.aide.y = paysage ? haut + 4 : this.zone.y;
    this.rangeur.x = this.aide.x - 12 - this.rangeur.w; this.rangeur.y = this.aide.y;
    if (!paysage) { this.zone.y += this.aide.h + 6; this.zone.h -= this.aide.h + 6; }
    for (const p of this.pieces) if (p.posee) { p.x = this.bx + p.col * this.pw; p.y = this.by + p.lig * this.ph; }
    this.ranger(true, false);                               // après un changement d'écran, tout retourne dans le bac
    this.eBac = this.eBacCible;
  }
  redim(L: number, H: number) { this.L = L; this.H = H; this.disposer(); }
  /** Grille du bac : le nombre de colonnes qui donne les plus grosses pièces sans qu'elles se chevauchent. */
  grilleBac = { c: 1, cw: 1, ch: 1 };
  mesurer(n: number) {
    const z = this.zone, lw = this.pw * 1.05, lh = this.ph * 1.05;   // une pièce avec ses tenons
    let c = 1, s = 0;
    for (let k = 1; k <= Math.max(1, n); k++) {
      const r = Math.ceil(Math.max(1, n) / k);
      const t = Math.min(z.w / k / lw, z.h / r / lh, 1);
      if (t > s + 1e-6) { s = t; c = k; }
    }
    const r = Math.ceil(Math.max(1, n) / c);
    this.grilleBac = { c, cw: z.w / c, ch: z.h / r };
    this.eBacCible = Math.max(0.3, s);
  }
  /** Range les pièces en vrac dans le bac, en grille et toujours dans le même ordre.
   *  tous = toutes les pièces non posées ; sinon seulement celles qui sont déjà dans le bac. */
  ranger(tous: boolean, animer: boolean) {
    const liste = this.pieces.filter((p) => !p.posee && p !== this.prise && (tous || this.dansBac(p))).sort((a, b) => a.rang - b.rang);
    this.mesurer(liste.length);
    const { c, cw, ch } = this.grilleBac;
    liste.forEach((p, k) => {
      const cx = this.zone.x + ((k % c) + 0.5) * cw, cy = this.zone.y + (Math.floor(k / c) + 0.5) * ch;
      const x = cx - this.pw / 2, y = cy - this.ph / 2;
      if (animer) { p.ax = x; p.ay = y; } else { p.x = x; p.y = y; p.ax = p.ay = undefined; }
    });
  }
  get echelleBac() { return this.eBac; }
  dansBac(p: Piece) {
    const cx = p.x + this.pw / 2, cy = p.y + this.ph / 2;
    return this.L > this.H * 1.05 ? cx > this.bx + this.bw + 10 : cy > this.by + this.bh + 6;
  }
  echelle(p: Piece) { return !p.posee && p !== this.prise && this.dansBac(p) ? this.echelleBac : 1; }
  cible(p: Piece) { return { x: this.bx + p.col * this.pw, y: this.by + p.lig * this.ph }; }
  down(x: number, y: number) {
    if (this.fini) return;
    if (dans(x, y, this.aide)) { this.aide.appui = 1; this.modele = true; this.modeleUtilise = true; this.c.sons.clic(); return; }
    if (dans(x, y, this.rangeur)) { this.rangeur.appui = 1; this.ranger(true, true); this.c.sons.clic(); return; }
    // on prend la pièce dont le centre est le plus proche du doigt (les zones de toucher voisines peuvent se recouvrir)
    let choix = -1, proche = Infinity;
    for (let i = this.ordre.length - 1; i >= 0; i--) {
      const p = this.ordre[i];
      if (p.posee) continue;
      const e = this.echelle(p), cx = p.x + this.pw / 2, cy = p.y + this.ph / 2;
      // zone de toucher : jamais moins de 44 px de large et de haut, même pour une pièce en miniature
      const hw = Math.max((this.pw / 2) * e * 1.15, 22), hh = Math.max((this.ph / 2) * e * 1.15, 22);
      if (Math.abs(x - cx) > hw || Math.abs(y - cy) > hh) continue;
      const d = Math.hypot((x - cx) / hw, (y - cy) / hh);
      if (d < proche - 1e-6) { proche = d; choix = i; }
    }
    if (choix < 0) return;
    const p = this.ordre[choix], e = this.echelle(p), cx = p.x + this.pw / 2, cy = p.y + this.ph / 2;
    this.prise = p; p.ax = p.ay = undefined;
    this.dx = this.pw / 2 + (x - cx) / e * 0.6; this.dy = this.ph / 2 + (y - cy) / e * 0.6;   // la pièce grandit sous le doigt
    this.move(x, y);
    this.ordre.splice(choix, 1); this.ordre.push(p);
    this.c.sons.pop(1);
  }
  /** Garde une pièce entièrement dans l'écran, à distance des bords. */
  limiter(p: Piece) {
    p.x = Math.max(MARGE, Math.min(Math.max(MARGE, this.L - this.pw - MARGE), p.x));
    p.y = Math.max(this.H * 0.12, Math.min(Math.max(this.H * 0.12, this.H - this.ph - 28), p.y));
  }
  move(x: number, y: number) {
    if (!this.prise) return;
    this.prise.x = x - this.dx; this.prise.y = y - this.dy;
    this.limiter(this.prise);
  }
  up() {
    this.aide.appui = 0; this.rangeur.appui = 0; this.modele = false;
    const p = this.prise; if (!p) return;
    this.prise = null;
    const c = this.cible(p), tol = Math.min(this.pw, this.ph) * (this.pb ? 0.26 : 0.4);
    if (Math.abs(p.x - c.x) < tol && Math.abs(p.y - c.y) < tol) {
      p.x = c.x; p.y = c.y; p.posee = true; p.eclat = 1; this.posees++;
      this.serie++; this.meilleureSerie = Math.max(this.meilleureSerie, this.serie);
      const mult = Math.min(4, 1 + Math.floor(this.serie / 4));
      this.score += 50 + Math.max(0, 30 - Math.floor(this.temps / 10)) + (mult - 1) * 10;
      this.ordre.splice(this.ordre.indexOf(p), 1); this.ordre.unshift(p);  // les pièces posées passent dessous
      this.c.sons.fusion(Math.min(8, Math.floor(this.posees / 3)));
      this.c.fx.etoiles(c.x + this.pw / 2, c.y + this.ph / 2, 10);
      const cx = c.x + this.pw / 2, cy = c.y + this.ph / 2;
      const r = this.c.kw.ev("trouve", cx, cy);
      // série : toutes les 4 pièces posées d'affilée, un combo ; une pépite rare offre un petit bonus
      if (this.serie >= 4 && this.serie % 4 === 0) { this.c.kw.ev("combo", cx, cy, { n: Math.min(6, this.serie / 4 + 1 | 0) }); this.c.kw.onoma("POKk !", cx, cy - this.ph * 0.4, 0.6); }
      if (r.pepite) { this.score += 25; this.c.kw.ev("pepite", cx, cy); this.c.kw.banniere("Pépite ! +25", 0.5); }
      // les quatre coins et le dernier bord posés : un petit éclat doux
      else if (this.serie === 1 && this.posees > 1) this.c.kw.joue("anneau", cx, cy, { intensite: 0.3 });
      // presque fini : un mot doux, une seule fois (jamais de pression)
      if (!this.presqueDit && this.total - this.posees === 3) {
        this.presqueDit = true;
        this.c.kw.banniere(this.temps <= this.total * 8 * this.rythme ? "★★★ à portée !" : "Plus que 3 pièces !", 0.5);
      }
      this.hud();
      if (this.posees === this.total) this.terminer();
      else this.ranger(false, true);                    // le bac se resserre : les pièces restantes glissent et grossissent
    } else {
      this.c.sons.swoosh();
      // lâchée sur le plateau mais pas à sa place : la série repart de zéro, sans reproche ;
      // tout près de sa place, un « presque » doux et sa place brille un instant
      const mx = p.x + this.pw / 2, my = p.y + this.ph / 2;
      if (mx > this.bx && mx < this.bx + this.bw && my > this.by && my < this.by + this.bh) {
        this.serie = 0;
        if (Math.hypot(p.x - c.x, p.y - c.y) < Math.min(this.pw, this.ph) * 0.85) {
          this.indice = { p, t: 1.4 };
          this.c.kw.ev("presque", c.x + this.pw / 2, c.y + this.ph / 2);
        }
      }
    }
  }
  terminer() {
    this.fini = true; this.finAnim = 0.001;
    const parPiece = this.temps / this.total;
    const e = parPiece <= 8 * this.rythme ? 3 : parPiece <= 15 * this.rythme ? 2 : 1;
    this.score += e * 100;
    const lignes = [`« ${this.t.titre} » est complet : ${this.total} pièces en ${fmt(this.temps)}.`];
    // défi de la partie : finir sans regarder le modèle (le tableau est d'abord dessiné en transparence aux niveaux 1 à 9)
    if (!this.modeleUtilise) { this.score += 60; lignes.push("Défi réussi : sans regarder le modèle ! +60"); }
    // prochaine étoile : toujours une invitation, jamais un reproche
    if (e < 3) { const cible = this.total * (e === 2 ? 8 : 15) * this.rythme; lignes.push(`Pour ${e === 2 ? "★★★" : "★★"} : finis en moins de ${fmt(cible)}.`); }
    // tableau du jour, album et jours de suite
    if (ajouterAlbum(this.t.id)) lignes.push("Une nouvelle page s'ouvre dans ton album des tableaux !");
    if (this.niveau === niveauDuJour() && !jourFait()) {
      const n = validerJour(); this.score += 100;
      lignes.push(`Tableau du jour réussi ! +100 · ${n} jour${n > 1 ? "s" : ""} de suite`);
    }
    this.c.fx.texte(this.t.titre, this.L / 2, this.by + this.bh / 2, "#ffe066", 28);
    this.c.kw.joue("etoiles", this.L / 2, this.by + this.bh / 2, { intensite: 0.5 + e * 0.15, couleur: "#FFE066" });
    this.c.kw.joue("confettis", this.L / 2, this.by + this.bh * 0.3, { intensite: 0.5 + e * 0.15 });
    if (e === 3) this.c.kw.onoma("FIOUu !!!", this.L / 2, this.by + this.bh * 0.15, 0.8);
    if (this.meilleureSerie >= 8) lignes.push(`Meilleure série : ${this.meilleureSerie} pièces d'affilée !`);
    this.minuteurFin = setTimeout(() => {
      this.minuteurFin = null;
      this.c.fin({ gagne: true, score: this.score, etoiles: e, lignes, savoir: { titre: "Le saviez-vous ?", texte: this.t.savoir } });
    }, 2200);
  }
  /** Appelé par le moteur quand la partie est abandonnée ou remplacée : on annule l'écran de fin différé. */
  detruire() { if (this.minuteurFin) { clearTimeout(this.minuteurFin); this.minuteurFin = null; } }
  /** Photo de la partie (formes des pièces, positions, pièces posées) pour la reprendre après une interruption. */
  instantane(): EtatPuzzle | null {
    if (this.fini) return null;
    return {
      v: 1, tab: this.t.id,
      bords: this.pieces.map((p) => [...p.bords] as [number, number, number, number]),
      pos: this.pieces.map((p) => (p.posee ? null : [p.x / this.L, p.y / this.H] as [number, number])),
      ordre: this.ordre.map((p) => this.pieces.indexOf(p)),
      rang: this.pieces.map((p) => p.rang),
      score: this.score, temps: this.temps,
    };
  }
  restaurer(etat: unknown) {
    const e = etat as Partial<EtatPuzzle> | null;
    const n = this.pieces.length;
    const ok = !!e && e.v === 1 && e.tab === this.t.id && Array.isArray(e.bords) && Array.isArray(e.pos) && Array.isArray(e.ordre)
      && e.bords.length === n && e.pos.length === n && e.ordre.length === n
      && new Set(e.ordre).size === n && e.ordre.every((i) => Number.isInteger(i) && i >= 0 && i < n)
      && e.bords.every((b) => Array.isArray(b) && b.length === 4 && b.every((v) => v === 0 || v === 1 || v === -1))
      && e.pos.every((q) => q === null || (Array.isArray(q) && q.length === 2 && q.every((v) => Number.isFinite(v))));
    if (!ok || !e) return;       // photo illisible : on garde la partie neuve
    this.posees = 0;
    this.pieces.forEach((p, i) => {
      p.bords = e.bords![i];
      const q = e.pos![i];
      p.eclat = 0;
      if (q === null) { p.posee = true; this.posees++; const c = this.cible(p); p.x = c.x; p.y = c.y; }
      else { p.posee = false; p.x = q[0] * this.L; p.y = q[1] * this.H; this.limiter(p); }
    });
    this.ordre = e.ordre!.map((i) => this.pieces[i]);
    const r = e.rang;
    if (Array.isArray(r) && r.length === n && new Set(r).size === n && r.every((v) => Number.isInteger(v) && v >= 0 && v < n)) this.pieces.forEach((p, i) => { p.rang = r[i]; });
    this.score = Number.isFinite(e.score) ? Math.max(0, e.score as number) : 0;
    this.temps = Number.isFinite(e.temps) ? Math.max(0, e.temps as number) : 0;
    this.ranger(false, false);                              // les pièces du bac sont rangées en grille, comme en cours de partie
    this.eBac = this.eBacCible;
    this.hud();
  }
  /** Partie de l'image qui couvre le plateau sans la déformer (rognée au centre si le format n'est pas 2:3). */
  zoneImage(im: HTMLImageElement) {
    const W = im.naturalWidth, Ht = im.naturalHeight, r = this.bw / this.bh;
    let rw = W, rh = W / r;
    if (rh > Ht) { rh = Ht; rw = Ht * r; }
    return { rx: (W - rw) / 2, ry: (Ht - rh) / 2, rw, rh };
  }
  maj(dt: number) {
    if (!this.fini) { this.temps += dt; if (this.texteObjectif() !== this.dernierInfo) this.hud(); } else this.finAnim += dt;
    for (const p of this.pieces) if (p.eclat > 0) p.eclat = Math.max(0, p.eclat - dt * 1.6);
    if (this.indice) { this.indice.t -= dt; if (this.indice.t <= 0 || this.indice.p.posee) this.indice = null; }
    if (this.fini) this.brillance = Math.min(1, this.finAnim / 1.6);
    // les pièces glissent vers leur place dans le bac et grossissent doucement quand il en reste moins
    const k = 1 - Math.exp(-dt * 12);
    for (const p of this.pieces) {
      if (p.ax === undefined || p.ay === undefined) continue;
      if (p === this.prise) { p.ax = p.ay = undefined; continue; }
      p.x += (p.ax - p.x) * k; p.y += (p.ay - p.y) * k;
      if (Math.abs(p.ax - p.x) < 0.3 && Math.abs(p.ay - p.y) < 0.3) { p.x = p.ax; p.y = p.ay; p.ax = p.ay = undefined; }
    }
    this.eBac += (this.eBacCible - this.eBac) * (1 - Math.exp(-dt * 8));
  }
  /** Contour d'une pièce (cœur w×h à l'origine), avec tenons et mortaises. */
  chemin(ctx: CanvasRenderingContext2D, p: Piece, w: number, h: number) {
    const cote = (x0: number, y0: number, x1: number, y1: number, b: number) => {
      const dx = x1 - x0, dy = y1 - y0, nx = dy, ny = -dx;   // normale vers l'extérieur (sens horaire)
      const P = (u: number, v: number): [number, number] => [x0 + dx * u + nx * v * b, y0 + dy * u + ny * v * b];
      if (!b) { ctx.lineTo(x1, y1); return; }
      const s = 0.2;                                          // hauteur du tenon par rapport au côté
      ctx.lineTo(...P(0.36, 0));
      ctx.bezierCurveTo(...P(0.40, 0), ...P(0.42, s * 0.25), ...P(0.38, s * 0.55));
      ctx.bezierCurveTo(...P(0.34, s * 0.95), ...P(0.42, s * 1.1), ...P(0.5, s * 1.1));
      ctx.bezierCurveTo(...P(0.58, s * 1.1), ...P(0.66, s * 0.95), ...P(0.62, s * 0.55));
      ctx.bezierCurveTo(...P(0.58, s * 0.25), ...P(0.60, 0), ...P(0.64, 0));
      ctx.lineTo(x1, y1);
    };
    const [hb, db, bb, gb] = p.bords;
    ctx.beginPath(); ctx.moveTo(0, 0);
    cote(0, 0, w, 0, hb ? hb * (Math.min(w, h) / w) : 0);
    cote(w, 0, w, h, db ? db * (Math.min(w, h) / h) : 0);
    cote(w, h, 0, h, bb ? bb * (Math.min(w, h) / w) : 0);
    cote(0, h, 0, 0, gb ? gb * (Math.min(w, h) / h) : 0);
    ctx.closePath();
  }
  dessinerPiece(ctx: CanvasRenderingContext2D, p: Piece, im: HTMLImageElement, levee: boolean) {
    const w = this.pw, h = this.ph, z = this.zoneImage(im), sx = z.rw / this.bw, sy = z.rh / this.bh;
    const m = Math.min(w, h) * 0.3;
    ctx.save();
    const e = this.echelle(p);
    ctx.translate(p.x + w / 2, p.y + h / 2); ctx.scale(e, e); ctx.translate(-w / 2, -h / 2);
    if (levee) { ctx.translate(-2, -4); ctx.scale(1.04, 1.04); }
    this.chemin(ctx, p, w, h);
    if (!p.posee) {
      ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.45)"; ctx.shadowBlur = levee ? 18 : 8; ctx.shadowOffsetY = levee ? 10 : 4;
      ctx.fillStyle = "#3a2412"; ctx.fill(); ctx.restore();
    }
    ctx.save(); ctx.clip();
    const x0 = p.col * w - m, y0 = p.lig * h - m;
    ctx.drawImage(im, z.rx + Math.max(0, x0 * sx), z.ry + Math.max(0, y0 * sy), (w + m * 2) * sx, (h + m * 2) * sy, Math.max(-m, -p.col * w), Math.max(-m, -p.lig * h), w + m * 2, h + m * 2);
    ctx.restore();
    ctx.lineWidth = p.posee ? 0.8 : 1.6;
    ctx.strokeStyle = p.posee ? "rgba(60,36,18,0.18)" : "rgba(255,250,235,0.85)"; ctx.stroke();
    if (p.eclat > 0) { ctx.lineWidth = 4; ctx.strokeStyle = `rgba(255,224,102,${p.eclat})`; ctx.stroke(); }
    ctx.restore();
  }
  /** La place d'une pièce brille doucement quand on l'approche (ou juste après un « presque ») : une aide, jamais une obligation. */
  dessinerPlaceQuiBrille(ctx: CanvasRenderingContext2D) {
    if (this.fini) return;
    let p: Piece | null = null, force = 0;
    if (this.prise) {
      const c = this.cible(this.prise), d = Math.hypot(this.prise.x - c.x, this.prise.y - c.y), rayon = Math.min(this.pw, this.ph) * (this.pb ? 0.7 : 1.15);
      if (d < rayon) { p = this.prise; force = 1 - d / rayon; }
    } else if (this.indice) { p = this.indice.p; force = Math.min(1, this.indice.t / 0.6); }
    if (!p) return;
    const c = this.cible(p), pulse = 0.75 + 0.25 * Math.sin(this.temps * 9);
    ctx.save(); ctx.translate(c.x, c.y);
    this.chemin(ctx, p, this.pw, this.ph);
    ctx.fillStyle = `rgba(255,224,102,${0.16 * force * pulse})`; ctx.fill();
    ctx.shadowColor = "rgba(255,214,90,0.95)"; ctx.shadowBlur = 16 * force;
    ctx.lineWidth = 2.5 + 1.5 * pulse; ctx.strokeStyle = `rgba(255,236,150,${0.85 * force})`; ctx.stroke();
    ctx.restore();
  }
  /** Quand le tableau est complet, un reflet de soleil le traverse en diagonale. */
  dessinerReflet(ctx: CanvasRenderingContext2D) {
    if (!this.fini || this.brillance >= 1) return;
    const k = this.brillance, larg = this.bw * 0.35, x = this.bx - larg + (this.bw + larg * 2) * k;
    ctx.save(); ctx.beginPath(); ctx.rect(this.bx, this.by, this.bw, this.bh); ctx.clip();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createLinearGradient(x - larg, this.by, x + larg, this.by + this.bh * 0.5);
    g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, "rgba(255,244,200,0.55)"); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.fillRect(this.bx, this.by, this.bw, this.bh);
    ctx.restore();
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    const im = this.c.img(this.t.id);
    // plateau
    panneau(ctx, this.bx - 8, this.by - 8, this.bw + 16, this.bh + 16, "rgba(255,248,232,0.95)", 14);
    ctx.fillStyle = "rgba(90,60,30,0.12)"; ctx.fillRect(this.bx, this.by, this.bw, this.bh);
    if (im && im.complete && (this.facile || this.modele || this.fini)) {
      ctx.save(); ctx.globalAlpha = this.fini ? Math.min(1, this.finAnim * 1.5) : this.modele ? 0.9 : 0.22;
      const z = this.zoneImage(im);
      ctx.drawImage(im, z.rx, z.ry, z.rw, z.rh, this.bx, this.by, this.bw, this.bh); ctx.restore();
    }
    ctx.strokeStyle = "rgba(90,60,30,0.18)"; ctx.lineWidth = 1;
    for (let k = 1; k < this.cols; k++) { ctx.beginPath(); ctx.moveTo(this.bx + k * this.pw, this.by); ctx.lineTo(this.bx + k * this.pw, this.by + this.bh); ctx.stroke(); }
    for (let l = 1; l < this.ligs; l++) { ctx.beginPath(); ctx.moveTo(this.bx, this.by + l * this.ph); ctx.lineTo(this.bx + this.bw, this.by + l * this.ph); ctx.stroke(); }
    // titre du tableau dans le bac
    ctx.font = `900 14px ${POLICE}`; ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.textAlign = "left"; ctx.textBaseline = "top";
    if (this.L > this.H * 1.05) ctx.fillText(this.t.titre, this.zone.x, this.H * 0.155 + 14);
    if (!im || !im.complete) { paragraphe(ctx, "Chargement du tableau…", this.L / 2, this.by + this.bh / 2, this.bw, 16, "#7a5a3a"); return; }
    this.dessinerPlaceQuiBrille(ctx);
    if (!(this.modele && !this.fini)) for (const p of this.ordre) this.dessinerPiece(ctx, p, im, p === this.prise);
    this.dessinerReflet(ctx);
    if (!this.fini) {
      dessinerBouton(ctx, this.rangeur, this.temps);
      dessinerBouton(ctx, this.aide, this.temps);
      if (this.modele) { ctx.fillStyle = "rgba(0,0,0,0.55)"; arrondi(ctx, this.bx + 10, this.by + 10, 190, 30, 15); ctx.fill(); ctx.font = `800 13px ${POLICE}`; ctx.fillStyle = "#fff"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText("Lâche le bouton pour jouer", this.bx + 22, this.by + 25); }
    }
  }
}

const def: DefJeu = {
  id: "puzzle-pei",
  titre: "Puzzle péi",
  accroche: "Reconstitue les tableaux de La Réunion : marchés, volcan, champs de cannes, varangue, kaz lontan…",
  regles: [
    "Fais glisser chaque pièce à sa place sur le plateau : elle s'aimante quand elle est bien posée.",
    "Garde le doigt sur « Modèle » pour revoir le tableau entier. Touche « Ranger » pour remettre les pièces en ordre dans le bac.",
    "Le puzzle grandit avec les niveaux : de 12 à 35 pièces. Quand une pièce approche de sa place, la place se met à briller.",
    "Plus tu vas vite, plus tu gagnes d'étoiles, et chaque nouvelle étoile rapporte des letchis. Un tableau du jour t'attend chaque matin.",
  ],
  niveaux: TABLEAUX.length,
  modes: {
    trankil: ["Le tableau est dessiné en transparence : tu peux t'en servir comme guide.", "Les pièces s'aimantent largement, et la place brille quand tu approches.", "Pas de course : le temps pour les étoiles est plus généreux."],
    probleme: ["Plus de tableau en transparence : garde le doigt sur « Modèle » pour regarder.", "Les pièces ne s'aimantent que très près de leur place.", "Pose-les d'affilée sans en lâcher une à côté : les séries rapportent des points."],
  },
  themeFx: "lagon", iakwfx: true,
  sigFx: { succes: ["etoiles", "eclat"], grand: ["etoiles", "anneau", "confettis"] },
  theme: THEMES.lagon,
  images: Object.fromEntries(TABLEAUX.map((t) => [t.id, cheminFond(t.id)])),
  creer: (c, n) => new Puzzle(c, n),
  progression,
};
export default def;
