// Memory péi (refonte KwFX v4.1) : retrouver les paires.
// 50 améliorations (1er déc. 2026, guidées par iakwfx) :
//  AIDE : 1 zone de toucher qui couvre l'écart entre les cartes · 2 un toucher passe le coup d'œil de départ · 3 clavier (flèches, Entrée, Espace)
//   · 4 curseur clavier visible · 5 indice doux après des erreurs de suite (une paire déjà vue) · 6 même indice si le joueur hésite 9 s
//   · 7 pastille « déjà vue » au dos des cartes retournées (mode tranquille) · 8 coup d'œil plus long avec beaucoup de cartes
//   · 9 première erreur pardonnée pour la série (mode tranquille) · 10 encouragements qui changent · 11 carte en attente entourée d'un halo qui pulse
//   · 12 reprise de la partie après une interruption · 13 compte à rebours du coup d'œil · 14 bulle d'aide sur la paire dorée
//  RETOURS : 15 la carte se soulève en se retournant · 16 ombre qui s'approfondit · 17 lueur dorée sous la carte ouverte
//   · 18 lien lumineux entre les deux cartes d'une paire · 19 coche ✓ sur les paires trouvées · 20 paires trouvées qui respirent
//   · 21 paires trouvées un peu atténuées · 22 secousse des cartes ratées · 23 teinte chaude sur les cartes ratées
//   · 24 nom de l'objet sur la carte retournée · 25 dégradé intérieur des faces · 26 reflet qui glisse sur les dos
//   · 27 pétales de deux couleurs sur les dos · 28 arrivée des cartes avec un petit rebond · 29 coins arrondis proportionnels à la carte
//   · 30 dernière paire : cartes restantes qui pulsent · 31 flamme près de la série · 32 étincelles qui montent pendant une série
//  SONS : 33 son de départ · 34 son « combo » dès 3 paires d'affilée · 35 éclat doux au lien d'une paire · 36 son de niveau pour une partie sans faute
//  SCORE : 37 bonus éclair · 38 bonus sans faute · 39 bonus dernière paire · 40 meilleure série en fin de partie · 41 temps en fin de partie
//   · 42 erreurs en fin de partie · 43 étoiles en vue dans l'objectif · 44 nombre de coups dans l'objectif
//  ÉCRAN : 45 écart entre cartes qui s'adapte · 46 nombre de colonnes choisi selon la forme de l'écran · 47 cartes plus grandes sur grand écran
//   · 48 cartes qui se replacent proprement quand l'écran change
//  SOLIDITÉ : 49 temps plafonné après un retour sur l'onglet · 50 minuteurs, écouteurs et lampes nettoyés + une seule fin possible
// Inventions péi : à la veillée, les lucioles laissent voir un instant les cartes qu'elles survolent ; l'alizé échange deux cartes sous tes yeux.
import { type Contexte, type DefJeu, type Jeu, THEMES, sprite, arrondi, texteContour, melanger, etoile } from "../commun/moteur2d";
import { PHOTOS, photo, couleurDe } from "../commun/photos";
import { Combo, Choix, Guide, plateau, traitsAlize, marge } from "../commun/outils-pei";
import { PRODUITS, produit } from "../commun/produits";
import { chargerKwPerf, kwPerfPret, type KwPerf } from "../commun/kwperf";
import { cadencePrecieux } from "../commun/cadence-precieux";
import { chargerKwGardiens, geste, lignesBilan, type FicheGardiens } from "../commun/kwgardiens";

void chargerKwGardiens();   // KwFX Gardiens : seuls les gestes réellement faits sont comptés
void chargerKwPerf();   // KwFX Perf : pas de temps fixe (même jeu sur iPad 120 Hz et iPhone 30 Hz) ; le jeu se passe de lui s'il ne vient pas

type Carte = { id: string; ouverte: number; cible: number; trouvee: boolean; x: number; y: number; vol: number; lampe: any; ph: number; sec: number; vue: boolean; img: string; seconde: boolean };
type Lien = { a: number; b: number; t: number };
type Etincelle = { x: number; y: number; v: number; ph: number; t: number };
const ENCOURAGEMENTS = ["Courage, tu y es presque !", "Respire, regarde bien les cartes.", "Chaque essai t'aide à retenir."];
const bornes = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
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
  hudCourt?: boolean;                    // texte du haut court (« 3/6 paires »), coups dans la pastille d'info : tient sur un téléphone en hauteur
  intro?: string;                        // petite bulle au début du niveau (nouveauté)
  dorees?: number;                       // paires dorées : points ×3
  /** Paires « mixtes » : les deux cartes d'une paire n'ont pas la même image (fruit entier et fruit coupé, fruit et jus…). Nombre de paires mixtes. */
  mixtes?: number;
  /** Image d'une carte (clé du cache d'images) : `seconde` pour la deuxième carte de la paire, `mixte` si la paire est mixte. Sans elle, l'image est l'id. */
  visuel?: (id: string, seconde: boolean, mixte: boolean) => string;
  /** Nom écrit sur la carte retournée, quand il dépend de l'image (ex. « Jus de goyave »). */
  etiq?: (id: string, img: string) => string | undefined;
  alizeTous?: number;                    // en mode tranquille aussi : toutes les N erreurs, l'alizé échange deux cartes cachées
  eclair?: boolean;                      // toutes les 3 paires d'affilée, les cartes se montrent un instant
  gardiens?: { fiche: FicheGardiens; pilier: keyof FicheGardiens["piliers"]; libelle: string };   // KwFX Gardiens : chaque paire trouvée est un geste réel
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
  idsPartie: string[] = []; dorees = new Set<string>(); mixtes = new Set<string>();
  fiche: { nom: string; txt: string; t: number } | null = null;
  g = 10; cur = -1; clavier = false;                       // écart entre cartes, curseur clavier
  tIdle = 0; indice: number[] = []; tIndice = 0;           // indices doux
  ratesSuite = 0; pardon = false; msgI = 0; t0 = -1;       // erreurs de suite, première erreur pardonnée, message suivant, début du coup
  liens: Lien[] = []; etincelles: Etincelle[] = []; tEt = 0;
  minuteurs: number[] = []; fini2 = false; apercuDepart = false; onKey: ((e: KeyboardEvent) => void) | null = null;
  noms = new Map<string, string>();
  P: KwPerf | null = kwPerfPret(); pas: { avancer: (dt: number) => number } | null = null;   // KwFX Perf
  lt: { x: number; t: number; vie: number } | null = null; ltDans = 75; ltPris = 0; ltPartie = Date.now() + "-" + Math.floor(Math.random() * 1e6);   // letchi précieux (3 à 5 min de jeu)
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
    if (opts.mixtes) {   // les paires imposées sont mixtes d'abord, puis d'autres au hasard jusqu'au nombre voulu
      const forces = imposes.filter((id) => id !== opts.gagnante && ids.includes(id));
      this.mixtes = new Set([...forces, ...melanger(ids.filter((id) => id !== opts.gagnante && !forces.includes(id)), c.rnd)].slice(0, Math.max(opts.mixtes, forces.length)));
    }
    this.cartes = melanger([...ids.map((id) => ({ id, seconde: false })), ...ids.map((id) => ({ id, seconde: true }))], c.rnd).map((k, i) => ({ id: k.id, seconde: k.seconde, img: this.imageDe(k.id, k.seconde), ouverte: 0, cible: 0, trouvee: false, x: 0, y: 0, vol: -i * 0.04, lampe: null, ph: (i * 0.618) % 1, sec: 0, vue: false }));
    this.combo = new Combo(c, 4); this.bonus = new Choix(c); this.guide = new Guide(niveau === 1 || !!opts.intro);
    this.disposer(); this.cartes.forEach((ca, i) => { const p = this.pos(i); ca.x = p.x; ca.y = p.y; });
    if (this.pb) { for (let i = 0; i < 2; i++) this.lucioles.push({ a: 0.31 + i * 0.17, b: 0.23 + i * 0.11, ph: i * 2.4, x: 0, y: 0, lampe: null }); }
    else { this.apercuDepart = true; this.montrer(opts.apercu != null ? opts.apercu + this.cartes.length * 0.04 + 0.4 : 2.4 + Math.max(0, n - 12) * 0.12); }   // le temps d'arriver des cartes, puis le coup d'œil
    this.guide.dire("paires", this.pb ? "C'est la veillée : suis les lucioles, elles laissent voir les cartes." : "Regarde bien les cartes, puis retrouve les paires.");
    if (opts.intro) this.guide.dire("intro", opts.intro);
    else if (this.dorees.size) this.guide.dire("doree", "Une paire dorée vaut trois fois plus de points.");
    this.hud(); this.initClavier(); this.c.kw.son("debut");
    if (this.P) this.pas = this.P.pasFixe({ pas: 1 / 60, maj: (d) => this.etape(d) });
  }
  /** Minuteur suivi : annulé si la partie est abandonnée. */
  apres(fn: () => void, ms: number) {
    const id = window.setTimeout(() => { this.minuteurs = this.minuteurs.filter((m) => m !== id); fn(); }, ms);
    this.minuteurs.push(id);
  }
  imageDe(id: string, seconde: boolean) { return this.opts.visuel ? this.opts.visuel(id, seconde, this.mixtes.has(id)) : id; }
  /** Nom écrit sur une carte retournée. */
  nomCarte(ca: Carte) { return this.opts.etiq?.(ca.id, ca.img) ?? this.nom(ca.id); }
  nom(id: string) { let n = this.noms.get(id); if (n === undefined) { n = this.nomDe(id) || ""; this.noms.set(id, n); } return n; }
  initClavier() {
    if (typeof window === "undefined") return;
    this.onKey = (e: KeyboardEvent) => {
      if (this.fini || this.fini2 || this.bonus.ouvert) return;
      const t = e.target as HTMLElement | null; if (t && /^(BUTTON|INPUT|TEXTAREA|SELECT|A)$/.test(t.tagName)) return;
      const k = e.key, n = this.cartes.length;
      const bouge = (d: number) => { this.clavier = true; this.cur = this.cur < 0 ? 0 : bornes(this.cur + d, 0, n - 1); e.preventDefault(); };
      if (k === "ArrowRight") bouge(1); else if (k === "ArrowLeft") bouge(-1); else if (k === "ArrowDown") bouge(this.cols); else if (k === "ArrowUp") bouge(-this.cols);
      else if ((k === "Enter" || k === " ") && this.cur >= 0) { e.preventDefault(); const p = this.centre(this.cur), i = this.cur; this.down(p.x, p.y); this.cur = i; this.clavier = true; }
    };
    window.addEventListener("keydown", this.onKey);
  }
  quitterClavier() { if (this.onKey && typeof window !== "undefined") window.removeEventListener("keydown", this.onKey); this.onKey = null; }
  /** Indice doux : montre une paire dont le joueur a déjà vu les deux cartes. */
  donnerIndice(texte: string) {
    const vues = this.cartes.map((ca, i) => i).filter((i) => this.cartes[i].vue && !this.cartes[i].trouvee && !this.choix.includes(i));
    for (const i of vues) { const j = vues.find((k) => k !== i && this.cartes[k].id === this.cartes[i].id); if (j != null) { this.indice = [i, j]; this.tIndice = 3.2; this.c.fx.texte(texte, this.L / 2, this.yMsg(), "#BFF3FF", 18); return true; } }
    return false;
  }
  finApercu() {
    this.coupDoeil = 0; this.apercuDepart = false;
    this.cartes.forEach((ca, k) => { if (!ca.trouvee && !this.choix.includes(k)) ca.cible = 0; });
    this.c.kw.ev("clic", this.L / 2, this.oy);
  }
  detruire() {
    this.minuteurs.forEach((m) => clearTimeout(m)); this.minuteurs = []; this.quitterClavier();
    for (const ca of this.cartes) { ca.lampe?.eteindre(200); ca.lampe = null; }
    for (const l of this.lucioles) { l.lampe?.eteindre(200); l.lampe = null; }
  }
  /** Photo de la partie pour la reprendre après une interruption. */
  instantane() {
    if (this.fini || this.fini2) return null;
    return { v: 1, ids: this.cartes.map((c) => c.id), tr: this.cartes.map((c) => (c.trouvee ? 1 : 0)), fb: this.cartes.map((c) => (c.seconde ? 1 : 0)), vu: this.cartes.map((c) => (c.vue ? 1 : 0)), coups: this.coups, rates: this.rates, trouvees: this.trouvees, score: this.score, suite: this.suite, temps: this.temps, defiFait: this.defiFait ? 1 : 0, bonusFait: this.bonusFait ? 1 : 0, dorees: [...this.dorees], mx: [...this.mixtes] };
  }
  restaurer(e: unknown) {
    const o = e as any;
    if (!o || o.v !== 1 || !Array.isArray(o.ids) || !Array.isArray(o.tr) || o.ids.length !== this.cartes.length) return;
    this.cartes.forEach((ca, i) => { ca.id = String(o.ids[i]); ca.seconde = !!(o.fb && o.fb[i]); ca.trouvee = !!o.tr[i]; ca.cible = ca.trouvee ? 1 : 0; ca.ouverte = ca.cible; ca.vue = !!(o.vu && o.vu[i]); ca.vol = 1; ca.x = this.pos(i).x; ca.y = this.pos(i).y; });
    this.choix = []; this.attente = 0; this.coupDoeil = 0; this.apercuDepart = false;
    this.coups = Number(o.coups) || 0; this.rates = Number(o.rates) || 0; this.trouvees = this.cartes.filter((c) => c.trouvee).length / 2;
    this.score = Number(o.score) || 0; this.suite = Number(o.suite) || 0; this.temps = Number(o.temps) || 0; this.defiFait = !!o.defiFait; this.bonusFait = !!o.bonusFait;
    this.idsPartie = [...new Set(this.cartes.map((c) => c.id))]; this.dorees = new Set((o.dorees || []).map(String));
    this.mixtes = new Set((Array.isArray(o.mx) ? o.mx : []).map(String));
    for (const ca of this.cartes) ca.img = this.imageDe(ca.id, ca.seconde);
    this.hud();
  }
  montrer(duree: number) { this.coupDoeil = duree; for (const ca of this.cartes) if (!ca.trouvee) ca.cible = 1; }
  /** Referme les deux cartes qui ne vont pas ensemble (fin de la pause, ou toucher sur une autre carte). */
  refermer() {
    if (this.choix.length < 2) return;
    for (const k of this.choix) { const ca = this.cartes[k]; if (!ca.trouvee) ca.cible = 0; ca.lampe?.eteindre(400); ca.lampe = null; }
    const p = this.centre(this.choix[1]); this.choix = []; this.attente = 0;
    this.c.kw.ev("erreur", p.x, p.y);
    if ((this.pb && this.rates % 3 === 0) || (!this.pb && this.opts.alizeTous && this.rates % this.opts.alizeTous === 0)) this.alize();
  }
  disposer() {
    const m = marge(this.L, this.H), haut = Math.max(160, this.H * 0.17), W = this.L - m * 2, Hh = this.H - haut - Math.max(78, this.H * 0.09), n = this.cartes.length;
    // colonnes : on garde celles qui donnent les plus grandes cartes pour la forme de l'écran
    let meilleur = { cols: this.cols, w: 0, vide: 99 };
    for (let cols = Math.min(n, 12); cols >= 2; cols--) {
      const lignes = Math.ceil(n / cols), w0 = Math.min(W / cols - 10, (Hh / lignes - 10) * 0.8, 150), vide = cols * lignes - n;
      if (w0 > meilleur.w + 0.5 || (Math.abs(w0 - meilleur.w) <= 0.5 && vide < meilleur.vide)) meilleur = { cols, w: w0, vide };
    }
    this.cols = meilleur.cols; this.lignes = Math.ceil(n / this.cols);
    const g = bornes(meilleur.w * 0.09, 6, 12); this.g = g;
    this.w = Math.max(30, Math.min(W / this.cols - g, (Hh / this.lignes - g) * 0.8, 150)); this.h = this.w * 1.25;
    this.ox = (this.L - (this.w + g) * this.cols) / 2 + g / 2; this.oy = haut + Math.max(0, (Hh - (this.h + g) * this.lignes) / 2);
  }
  redim(L: number, H: number) { this.L = L; this.H = H; this.disposer(); }
  etoilesVisees() { const r = this.coups / Math.max(1, this.trouvees); return r <= 1.7 ? 3 : r <= 2.4 ? 2 : 1; }
  /** Hauteur des messages passagers : sous la pastille d'info de la page (qui descend jusqu'à environ 122 px) et juste au-dessus de la grille. */
  yMsg() { return Math.max(this.oy - 24, 138); }
  hud() {
    const etoiles = this.trouvees >= 2 ? ` · ${"★".repeat(this.etoilesVisees())}${"☆".repeat(3 - this.etoilesVisees())}` : "";
    if (this.opts.hudCourt) {   // téléphone en hauteur : le texte du haut tient sur une ligne, les coups passent dans la pastille
      const defi = this.opts.gagnante ? "Trouve les letchis !" : this.defiFait ? "Défi réussi" : `Défi : 3 d'affilée (${Math.min(3, this.suite)}/3)`;
      this.c.hud({ score: this.score, objectif: `${this.trouvees}/${this.paires} paires`, info: `${this.coups ? `${this.coups} coup${this.coups > 1 ? "s" : ""} · ` : ""}${defi}${etoiles}` });
      return;
    }
    const defi = this.opts.gagnante ? "Trouve les letchis pour gagner" : this.defiFait ? "Défi réussi : 3 paires d'affilée" : `Défi : 3 paires d'affilée (${Math.min(3, this.suite)}/3)`;
    this.c.hud({ score: this.score, objectif: `${this.opts.etiquette ? this.opts.etiquette + " · " : ""}${this.trouvees}/${this.paires} paires${this.coups ? ` · ${this.coups} coup${this.coups > 1 ? "s" : ""}` : ""}`, info: defi + etoiles });
  }
  pos(i: number) { return { x: this.ox + (i % this.cols) * (this.w + this.g), y: this.oy + Math.floor(i / this.cols) * (this.h + this.g) }; }
  centre(i: number) { const ca = this.cartes[i]; return { x: ca.x + this.w / 2, y: ca.y + this.h / 2 }; }
  voisines(i: number, j: number) { return Math.abs((i % this.cols) - (j % this.cols)) + Math.abs(Math.floor(i / this.cols) - Math.floor(j / this.cols)) === 1; }

  down(x: number, y: number) {
    if (this.fini || this.bonus.down(x, y, this.L, this.H)) return;
    if (this.lt && Math.hypot(x - this.lt.x, y - this.ltY()) < 46) { this.casserLetchi(); return; }
    this.tIdle = 0; this.indice = []; this.clavier = false;
    if (this.coupDoeil > 0) { if (this.apercuDepart && this.temps > 0.9) this.finApercu(); return; }
    const pad = this.g / 2;
    const sous = () => this.cartes.findIndex((ca) => x >= ca.x - pad && x <= ca.x + this.w + pad && y >= ca.y - pad && y <= ca.y + this.h + pad);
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
    ca.cible = 1; ca.vue = true; this.choix.push(i); this.c.kw.ev("clic", x, y); this.c.kw.son("pop"); this.guide.fait(); if (this.choix.length === 1) this.t0 = this.temps;
    const p = this.centre(i);
    if (this.pb && !ca.lampe) ca.lampe = this.c.kw.lampe(p.x, p.y, { rayon: this.w * 1.5, couleur: "#FFD9A0" });
    if (this.choix.length < 2) return;
    this.coups++;
    const [ia, ib] = this.choix, a = this.cartes[ia], b = this.cartes[ib];
    if (a.id === b.id) {
      a.trouvee = b.trouvee = true; this.trouvees++; this.suite++; this.choix = []; this.ratesSuite = 0; this.liens.push({ a: ia, b: ib, t: 0.8 }); this.c.kw.son("eclat"); this.c.kw.son("tink");
      if (this.opts.gardiens && a.id !== this.opts.gagnante) geste(this.opts.gardiens.fiche, this.opts.gardiens.pilier, this.opts.gardiens.libelle);
      const vite = this.temps - this.t0 <= 3;
      const q = this.centre(ia);
      this.apres(() => {
        let gain = this.combo.bon(p.x, p.y, 60, couleurDe(a.id), "trouve");
        if (this.dorees.has(a.id)) {   // paire dorée : trois fois plus de points
          gain *= 3; this.c.fx.texte("Paire dorée ! ×3", bornes(p.x, 120, this.L - 120), Math.max(p.y - 46, 146), "#FFD23F", 24);
          this.c.kw.son("pepite"); this.c.kw.joue("etoiles", q.x, q.y, { intensite: 1, couleur: "#FFD23F" });
        }
        if (this.suite >= 3) this.c.kw.son("combo");
        if (vite && !this.opts.gagnante) { gain += 25; this.c.fx.texte("Éclair ! +25", bornes(p.x, 80, this.L - 80), p.y + this.h * 0.4, "#9FE8FF", 18); }
        this.score += gain;
        this.c.kw.joue("etoiles", q.x, q.y, { intensite: 0.65, couleur: "#FFE066" });
        this.poussiereEtoiles(q.x, q.y);
        const nom = this.nomDe(a.id), inf = this.opts.info?.(a.id);
        if (nom && inf) this.fiche = { nom, txt: inf, t: 2.6 };
        else if (nom) this.c.fx.texte(nom, bornes(p.x, 90, this.L - 90), p.y + this.h * 0.62, "#fff", 18);
        if (this.opts.eclair && this.suite >= 3 && this.suite % 3 === 0 && this.trouvees < this.paires) this.montrer(0.9);
        if (this.suite === 3 && !this.defiFait) { this.defiFait = true; this.score += 150; this.c.kw.banniere("Défi réussi ! +150", 0.6); }
        this.hud();
        if (this.opts.gagnante && a.id === this.opts.gagnante) {   // la paire de letchis gagne le niveau tout de suite
          this.poussiereEtoiles(q.x, q.y, true); this.c.fx.secouer(0.3);
          this.c.kw.banniere("Letchis trouvés ! Niveau gagné", 1.2); this.c.kw.son("pepite");
          this.fini = true; this.apres(() => this.finir(), 1300); return;
        }
        if (this.trouvees === this.paires) { this.fini = true; if (this.paires >= 3 && !this.opts.gagnante) { this.score += 50; this.c.fx.texte("Dernière paire ! +50", this.L / 2, this.yMsg(), "#FFE066", 20); } this.apres(() => this.finir(), 900); }
        else if (!this.bonusFait && this.trouvees >= Math.ceil(this.paires / 2)) this.proposer();
      }, 320);
    } else {
      const vraie = this.cartes.findIndex((o, k) => o.id === a.id && k !== ia);
      if (this.voisines(vraie, ib)) this.apres(() => this.combo.presque(bornes(p.x, 80, this.L - 80), p.y, "Juste à côté !"), 300);
      this.rates++; this.ratesSuite++; this.attente = ATTENTE_RATE; a.sec = b.sec = 0.45;
      if (this.rates === 1 && !this.pb) this.c.fx.texte("Pas grave, ta série continue !", this.L / 2, this.yMsg(), "#fff", 18);   // première erreur pardonnée
      else { this.suite = 0; this.combo.n = 0; }
      if (this.ratesSuite >= (this.pb ? 4 : 3) && this.ratesSuite % 3 === (this.pb ? 1 : 0)) { if (!this.donnerIndice("Tu as déjà vu ces deux-là !")) this.c.fx.texte(ENCOURAGEMENTS[this.msgI++ % ENCOURAGEMENTS.length], this.L / 2, this.yMsg(), "#fff", 18); }
      else if (this.ratesSuite === 2) this.c.fx.texte(ENCOURAGEMENTS[this.msgI++ % ENCOURAGEMENTS.length], this.L / 2, this.yMsg(), "#fff", 18);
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
          const j = this.cartes.findIndex((ca, k) => k !== i && ca.id === this.cartes[i].id); for (const k of [i, j]) { this.cartes[k].trouvee = true; this.cartes[k].cible = 1; } this.trouvees++; const p = this.centre(i); this.c.kw.ev("trouve", p.x, p.y); this.hud(); if (this.trouvees === this.paires) { this.fini = true; this.apres(() => this.finir(), 900); }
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
    this.c.kw.joue("alizePei", 0, p.y, { intensite: 0.7 }); this.c.kw.son("vent"); this.c.fx.texte("L'alizé échange deux cartes", this.L / 2, this.yMsg(), "#fff", 18);
  }
  /** Y du letchi précieux : juste au-dessus de la grille, il flotte doucement. */
  ltY() { return Math.max(46, this.oy - 24) + Math.sin((this.lt?.t ?? 0) * 2.4) * 6; }
  casserLetchi() {
    const l = this.lt; if (!l) return;
    const x = l.x, y = this.ltY(); this.lt = null; this.ltPris++; this.ltDans = 70 + this.c.rnd() * 40;
    this.c.kw.ev("letchi", x, y, { n: 1 });
    this.c.kw.joue("poussiereOr", x, y, { intensite: 1 }); this.c.kw.eclat(x, y, "#FF7AA8", 140, 520);
    this.c.kw.banniere("Letchi précieux !", 1);
    this.c.fx.gerbe(x, y, "#ff8ab4", 26, 300, 1); this.c.fx.etoiles(x, y, 18);
    this.c.fx.texte("+40", x, y + 40, "#ffe0ec", 24); this.c.sons.piece(); this.score += 40;
  }
  finir() {
    if (this.fini2) return; this.fini2 = true; this.quitterClavier();
    const ratio = this.coups / Math.max(1, this.trouvees);   // sur les paires trouvées : gagner tôt grâce aux letchis n'est pas injuste
    for (const ca of this.cartes) ca.lampe?.eteindre(600);
    for (const l of this.lucioles) l.lampe?.eteindre(600);
    const sans = this.rates === 0 && !this.opts.gagnante && this.paires >= 3;
    if (sans) { this.score += 200; this.c.kw.son("niveau"); }
    const plus = this.opts.fin?.([...new Set(this.cartes.filter((ca) => ca.trouvee).map((ca) => ca.id))]);
    const min = Math.floor(this.temps / 60), sec = String(Math.floor(this.temps % 60)).padStart(2, "0");
    const bilan = this.opts.gardiens ? lignesBilan() : [];
    this.c.fin({ gagne: true, score: this.score, etoiles: ratio <= 1.7 ? 3 : ratio <= 2.4 ? 2 : 1, extra: { ltPartie: this.ltPartie, ltPrecieux: Math.min(3, this.ltPris) }, lignes: [`${this.coups} coup${this.coups > 1 ? "s" : ""} pour ${this.trouvees} paire${this.trouvees > 1 ? "s" : ""}`, ...(plus?.lignes || []),
      sans ? "Sans faute : +200 !" : `${this.rates} erreur${this.rates > 1 ? "s" : ""}`, ...(this.combo.meilleur >= 2 ? [`Meilleure série : ${this.combo.meilleur}`] : []), ...(this.ltPris ? [`💎 ${this.ltPris} letchi${this.ltPris > 1 ? "s" : ""} précieux`] : []), ...bilan, `Temps : ${min}:${sec}`], ...(plus?.savoir ? { savoir: plus.savoir } : {}) });
  }
  maj(dt: number) { const d = Math.min(dt, 0.1); if (this.pas) this.pas.avancer(d); else this.etape(Math.min(d, 0.05)); }
  etape(dt: number) {
    dt = Math.min(dt, 0.05);   // retour sur l'onglet : pas de saut
    this.bonus.maj(dt); if (this.bonus.ouvert) return;
    if (!this.fini && this.coupDoeil <= 0 && this.attente <= 0) { this.tIdle += dt; if (this.tIdle > 9) { this.tIdle = 0; this.donnerIndice("Tu connais déjà ces deux-là…"); } }
    if (this.tIndice > 0) { this.tIndice -= dt; if (this.tIndice <= 0) this.indice = []; }
    for (const l of this.liens) l.t -= dt; this.liens = this.liens.filter((l) => l.t > 0);
    if (this.combo.n >= 3 && !this.fini) { this.tEt -= dt; if (this.tEt <= 0) { this.tEt = 0.12; this.etincelles.push({ x: this.ox + this.c.rnd() * (this.w + this.g) * this.cols, y: this.oy + (this.h + this.g) * this.lignes, v: 50 + this.c.rnd() * 60, ph: this.c.rnd() * 6.28, t: 1.4 }); } }
    for (const e of this.etincelles) { e.t -= dt; e.y -= e.v * dt; e.x += Math.sin(e.ph + e.t * 4) * 12 * dt; }
    this.etincelles = this.etincelles.filter((e) => e.t > 0);
    if (this.lt) {
      this.lt.t += dt; this.lt.vie -= dt;
      if (Math.random() < dt * 14) this.c.kw.eclat(this.lt.x, this.ltY(), "#FF9CC0", 30, 120);
      if (this.lt.vie <= 0) { this.c.kw.joue("poussiereOr", this.lt.x, this.ltY(), { intensite: 0.4 }); this.lt = null; this.ltDans = 70 + this.c.rnd() * 40; }
    } else if (this.niveau >= 2 && this.ltPris < 3 && !this.fini && this.coupDoeil <= 0 && this.attente <= 0 && this.choix.length === 0) {
      if ((this.ltDans -= dt) <= 0 && cadencePrecieux.demander()) {
        this.lt = { x: this.ox + (this.w + this.g) * this.cols * (0.2 + this.c.rnd() * 0.6), t: 0, vie: 9 };
        this.c.kw.joue("poussiereOr", this.lt.x, this.ltY(), { intensite: 0.7 }); this.c.kw.banniere("Un letchi précieux !", 0.9);
      }
    }
    this.temps += dt; this.combo.maj(dt); this.souffle = Math.max(0, this.souffle - dt);
    this.prog += (this.trouvees / Math.max(1, this.paires) - this.prog) * Math.min(1, dt * 6);
    if (this.fiche) { this.fiche.t -= dt; if (this.fiche.t <= 0) this.fiche = null; }
    // Fin du coup d'œil : les cartes se recachent, sauf celle que le joueur vient de retourner
    if (this.coupDoeil > 0) { this.coupDoeil -= dt; if (this.coupDoeil <= 0) this.apercuDepart = false; if (this.coupDoeil <= 0) this.cartes.forEach((ca, k) => { if (!ca.trouvee && !this.choix.includes(k)) ca.cible = 0; }); }
    if (this.attente > 0) {
      this.attente -= dt;
      if (this.attente <= 0) this.refermer();
    }
    this.cartes.forEach((ca, i) => {
      const p = this.pos(i), v = Math.min(1, dt * 7);
      ca.x += (p.x - ca.x) * v; ca.y += (p.y - ca.y) * v;
      ca.ouverte += (ca.cible - ca.ouverte) * Math.min(1, dt * 12); ca.vol = Math.min(1, ca.vol + dt * 2.5); if (ca.sec > 0) ca.sec = Math.max(0, ca.sec - dt);
      if (ca.lampe) ca.lampe.deplacer(ca.x + this.w / 2, ca.y + this.h / 2);
    });
    const W = (this.w + this.g) * this.cols, Hh = (this.h + this.g) * this.lignes;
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
    const x = this.ox - 14, y = this.oy - 14, w = (this.w + this.g) * this.cols + 18, h = (this.h + this.g) * this.lignes + 18;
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
    if (this.opts.habillage) this.dessinerBois(ctx); else plateau(ctx, this.ox - 14, this.oy - 14, (this.w + this.g) * this.cols + 18, (this.h + this.g) * this.lignes + 18, this.pb);
    this.cartes.forEach((ca, i) => {
      const v = Math.min(1, Math.max(0, ca.vol)), e = v * v * (3 - 2 * v);
      const bk = 1 + 2.70158 * Math.pow(v - 1, 3) + 1.70158 * Math.pow(v - 1, 2);   // arrivée avec un petit rebond
      const tremble = ca.sec > 0 ? Math.sin(ca.sec * 42) * 6 * (ca.sec / 0.45) : 0;
      const cx = ca.x + this.w / 2 + tremble, cy = ca.y + this.h / 2 + (1 - bk) * this.H * 0.3 + (ca.trouvee ? Math.sin(this.temps * 2 + ca.ph * 6.28) * 2 : 0);
      const k = Math.cos(ca.ouverte * Math.PI), face = ca.ouverte > 0.5, sx = Math.max(0.04, Math.abs(k));
      const flip = Math.sin(ca.ouverte * Math.PI);   // 0 carte posée, 1 en plein retournement
      const derniere = this.trouvees === this.paires - 1 && !ca.trouvee ? 1 + Math.sin(this.temps * 4 + ca.ph * 6.28) * 0.018 : 1;
      const lift = (1 + flip * 0.08) * derniere, rr = Math.max(8, this.w * 0.1);
      let vue = 0;   // carte cachée qu'une luciole laisse deviner
      if (!face) for (const l of this.lucioles) vue = Math.max(vue, 1 - Math.hypot(l.x - cx, l.y - cy) / (this.w * 0.85));
      if (face && !ca.trouvee && e > 0.5) {   // lueur dorée sous la carte ouverte
        ctx.save(); ctx.globalCompositeOperation = "lighter"; const lu = ctx.createRadialGradient(cx, cy, 0, cx, cy, this.w * 0.85); lu.addColorStop(0, "rgba(255,224,130,0.32)"); lu.addColorStop(1, "rgba(255,224,130,0)");
        ctx.fillStyle = lu; ctx.fillRect(cx - this.w, cy - this.w, this.w * 2, this.w * 2); ctx.restore();
      }
      ctx.save(); ctx.translate(cx, cy); ctx.scale(sx * lift * (ca.trouvee ? 0.96 : 1), lift * (ca.trouvee ? 0.96 : 1)); ctx.globalAlpha = e * (ca.trouvee ? 0.88 : 1);
      ctx.shadowColor = "rgba(0,0,0,0.3)"; ctx.shadowBlur = 8 + flip * 10; ctx.shadowOffsetY = 4 + flip * 6;
      ctx.fillStyle = face ? "#FFF8EA" : this.opts.dos === "volcan" ? "#7A1530" : "#1FA3C4"; arrondi(ctx, -this.w / 2, -this.h / 2, this.w, this.h, rr); ctx.fill(); ctx.shadowColor = "transparent";
      if (face) {
        const gr = ctx.createLinearGradient(0, -this.h / 2, 0, this.h / 2); gr.addColorStop(0, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(230,200,150,0.35)");
        ctx.fillStyle = gr; arrondi(ctx, -this.w / 2, -this.h / 2, this.w, this.h, rr); ctx.fill();
        sprite(ctx, this.c.img(ca.img), 0, -this.h * 0.04, this.w * 0.82, 0, 1, false);
        if (this.opts.gagnante && ca.id === this.opts.gagnante) {   // les letchis : halo doré qui respire
          ctx.save(); ctx.globalCompositeOperation = "lighter"; const hl = ctx.createRadialGradient(0, 0, 0, 0, 0, this.w * 0.75); hl.addColorStop(0, `rgba(255,214,80,${0.45 + Math.sin(this.temps * 4) * 0.15})`); hl.addColorStop(1, "rgba(255,214,80,0)");
          ctx.fillStyle = hl; ctx.fillRect(-this.w, -this.h, this.w * 2, this.h * 2); ctx.restore();
        }
        if (this.opts.habillage) { ctx.strokeStyle = "#C99A4E"; ctx.lineWidth = 2; arrondi(ctx, -this.w / 2 + 4, -this.h / 2 + 4, this.w - 8, this.h - 8, 9); ctx.stroke(); }
        const nom = this.w >= 64 ? this.nomCarte(ca) : "";   // nom de l'objet sur la carte retournée
        if (nom) {
          const fs = Math.max(10, Math.min(14, this.w * 0.13)); ctx.font = `800 ${fs}px Nunito, system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillStyle = "rgba(58,36,16,0.82)"; arrondi(ctx, -this.w / 2 + 6, this.h / 2 - fs - 13, this.w - 12, fs + 7, 8); ctx.fill();
          ctx.fillStyle = "#FFF8EA"; ctx.fillText(nom, 0, this.h / 2 - fs / 2 - 9.5, this.w - 20);
        }
        if (ca.sec > 0) { ctx.fillStyle = `rgba(255,120,80,${0.28 * (ca.sec / 0.45)})`; arrondi(ctx, -this.w / 2, -this.h / 2, this.w, this.h, rr); ctx.fill(); }   // teinte chaude sur une erreur
        if (ca.trouvee) {
          ctx.strokeStyle = "#3aa85a"; ctx.lineWidth = 4; arrondi(ctx, -this.w / 2, -this.h / 2, this.w, this.h, rr); ctx.stroke();
          const br = Math.max(7, this.w * 0.1), bx = this.w * 0.36, by = -this.h * 0.4;   // coche ✓
          ctx.fillStyle = "#3aa85a"; ctx.beginPath(); ctx.arc(bx, by, br, 0, 7); ctx.fill();
          ctx.strokeStyle = "#fff"; ctx.lineWidth = Math.max(2, br * 0.28); ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.beginPath(); ctx.moveTo(bx - br * 0.45, by); ctx.lineTo(bx - br * 0.1, by + br * 0.38); ctx.lineTo(bx + br * 0.5, by - br * 0.35); ctx.stroke();
        }
      } else {
        if (this.opts.dos === "volcan") this.dosVolcan(ctx, ca.ph);
        else {
          ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 2; arrondi(ctx, -this.w / 2 + 6, -this.h / 2 + 6, this.w - 12, this.h - 12, 8); ctx.stroke();
          ctx.fillStyle = ca.ph > 0.5 ? "#FFB02E" : "#FFD23F"; for (let q = 0; q < 5; q++) { const an = (q / 5) * Math.PI * 2 + this.temps * 0.3; ctx.beginPath(); ctx.ellipse(Math.cos(an) * this.w * 0.14, Math.sin(an) * this.w * 0.14, this.w * 0.12, this.w * 0.07, an, 0, 7); ctx.fill(); }
          ctx.fillStyle = "#E63946"; ctx.beginPath(); ctx.arc(0, 0, this.w * 0.07, 0, 7); ctx.fill();
          const bal = ((this.temps * 0.35 + ca.ph) % 1.8) - 0.4;   // reflet qui glisse sur le dos
          if (bal > -0.3 && bal < 1.3) { ctx.save(); arrondi(ctx, -this.w / 2, -this.h / 2, this.w, this.h, rr); ctx.clip(); const gx = (bal - 0.5) * this.w * 2, rf = ctx.createLinearGradient(gx - this.w * 0.2, -this.h / 2, gx + this.w * 0.2, this.h / 2); rf.addColorStop(0, "rgba(255,255,255,0)"); rf.addColorStop(0.5, "rgba(255,255,255,0.24)"); rf.addColorStop(1, "rgba(255,255,255,0)"); ctx.fillStyle = rf; ctx.fillRect(-this.w / 2, -this.h / 2, this.w, this.h); ctx.restore(); }
        }
        if (ca.vue && !this.pb && !ca.trouvee) { ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.beginPath(); ctx.arc(0, this.h * 0.39, Math.max(2.5, this.w * 0.035), 0, 7); ctx.fill(); }   // pastille « déjà vue »
        if (this.dorees.has(ca.id) && !ca.trouvee) {   // paire dorée : un liseré qui respire et une étoile
          ctx.strokeStyle = "#FFD23F"; ctx.lineWidth = 3 + Math.sin(this.temps * 4) * 1.2; arrondi(ctx, -this.w / 2 + 2, -this.h / 2 + 2, this.w - 4, this.h - 4, 10); ctx.stroke();
          ctx.fillStyle = "#FFD23F"; etoile(ctx, this.w * 0.24, -this.h * 0.3, this.w * 0.13, this.temps);
        }
        if (vue > 0.05) { ctx.globalAlpha = e * Math.min(0.8, vue * 1.4); ctx.fillStyle = "#FFF8EA"; arrondi(ctx, -this.w / 2, -this.h / 2, this.w, this.h, rr); ctx.fill(); sprite(ctx, this.c.img(ca.img), 0, -this.h * 0.04, this.w * 0.82, 0, 1, false); ctx.globalAlpha = e; }
      }
      if (!ca.trouvee && this.choix.includes(i)) { ctx.strokeStyle = "#FFE066"; ctx.lineWidth = 3 + Math.sin(this.temps * 8) * 1.2; arrondi(ctx, -this.w / 2 - 3, -this.h / 2 - 3, this.w + 6, this.h + 6, rr + 2); ctx.stroke(); }   // carte en attente de sa jumelle
      if (this.indice.includes(i)) { const pl = 0.55 + 0.45 * Math.sin(this.temps * 7); ctx.strokeStyle = `rgba(150,230,255,${0.5 + pl * 0.5})`; ctx.lineWidth = 3 + pl * 2.5; arrondi(ctx, -this.w / 2 - 4, -this.h / 2 - 4, this.w + 8, this.h + 8, rr + 3); ctx.stroke(); }   // indice doux
      if (this.clavier && this.cur === i) { ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.lineDashOffset = -this.temps * 20; arrondi(ctx, -this.w / 2 - 6, -this.h / 2 - 6, this.w + 12, this.h + 12, rr + 4); ctx.stroke(); ctx.setLineDash([]); }   // curseur clavier
      ctx.restore();
    });
    for (const l of this.liens) {   // lien lumineux entre les deux cartes d'une paire
      const pa = this.centre(l.a), pb = this.centre(l.b), al = Math.min(1, l.t / 0.5);
      ctx.save(); ctx.globalAlpha = al; ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round"; ctx.strokeStyle = "#FFE066"; ctx.lineWidth = Math.max(3, this.w * 0.05);
      ctx.setLineDash([6, 10]); ctx.lineDashOffset = -this.temps * 60; ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke(); ctx.restore();
    }
    for (const l of this.lucioles) {
      const g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, 22); g.addColorStop(0, "rgba(240,255,150,0.95)"); g.addColorStop(1, "rgba(216,255,106,0)");
      ctx.fillStyle = g; ctx.fillRect(l.x - 22, l.y - 22, 44, 44);
    }
    ctx.save(); ctx.fillStyle = "#FFE9A0"; for (const e of this.etincelles) { ctx.globalAlpha = Math.min(1, e.t) * 0.8; etoile(ctx, e.x, e.y, 3 + (e.ph % 2), e.ph + e.t * 2); } ctx.restore();   // étincelles d'une série
    if (this.souffle > 0) traitsAlize(ctx, this.L, this.H, this.temps * 3, this.souffle, this.oy / this.H, 0.9);
    if (this.coupDoeil > 0) texteContour(ctx, this.apercuDepart ? `Regarde bien… ${Math.ceil(this.coupDoeil)}${this.temps > 0.9 ? " · touche pour passer" : ""}` : "Regarde bien…", this.L / 2, this.yMsg(), this.apercuDepart ? 18 : 20, "#FFE066");   // compte à rebours du coup d'œil
    this.combo.dessiner(ctx, this.L / 2, Math.max(96, this.H * 0.118));
    if (this.combo.n >= 4) { const fy = Math.max(96, this.H * 0.118); ctx.save(); ctx.translate(this.L / 2 + 82, fy + 2); ctx.scale(1 + Math.sin(this.temps * 9) * 0.1, 1 + Math.sin(this.temps * 9) * 0.1); ctx.font = "24px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("🔥", 0, 0); ctx.restore(); }   // flamme près de la série
    if (this.lt && !this.fini) {
      const x = this.lt.x, y = this.ltY(), clig = this.lt.vie < 2.5 ? 0.55 + 0.45 * Math.sin(this.lt.t * 16) : 1;
      ctx.save(); const hg = ctx.createRadialGradient(x, y, 4, x, y, 52 + Math.sin(this.lt.t * 7) * 6); hg.addColorStop(0, "rgba(255,130,175,0.65)"); hg.addColorStop(1, "rgba(255,60,120,0)");
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(x, y, 60, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = clig; sprite(ctx, this.c.img("precieux"), x, y, 56, Math.sin(this.lt.t * 3) * 0.2); ctx.restore();
    }
    this.dessinerFiche(ctx);
    this.guide.dessiner(ctx, this.L, this.H, this.temps, this.H - 8, true);   // bulle collée en bas : elle ne recouvre jamais la grille
    this.bonus.dessiner(ctx, this.L, this.H);
  }
}

export const MODES_MEMORY = {
  trankil: ["Regarde les cartes au début, puis retourne-les deux par deux.", "Deux cartes pareilles restent visibles.", "Pas de chrono : prends ton temps."],
  probleme: ["C'est la veillée : chaque carte ouverte allume sa lampe.", "Les lucioles laissent voir un instant les cartes qu'elles survolent.", "Tous les trois ratés, l'alizé échange deux cartes sous tes yeux."],
};
// ---------------------------------------------------------------------------
// Memory péi : « Le marché péi ». 150 niveaux rangés en 10 étals de 15. Chaque étal apporte de nouveaux produits péi (avec leur nom créole)
// ou une nouvelle règle : un fruit entier et le même fruit coupé, un fruit et son jus (goyave, ananas), la paire dorée, le coup d'œil éclair,
// l'alizé qui échange des cartes, un coup d'œil de départ de plus en plus court.
// ---------------------------------------------------------------------------
const LETCHI = "letchi-or";
/** Tous les 5 niveaux, une paire de letchis dorés est cachée : la trouver gagne le niveau (comme dans Memory lontan). */
const avecLetchi = (n: number) => n % 5 === 0;
/** Visuels refaits en haute définition (nov.-déc. 2026) : ils remplacent les anciens dans ce jeu seulement. */
const NEUFS: Record<string, string> = {
  "mp:grenadine": "/jeux/memory-pei/passion.webp", "mp:papaye": "/jeux/memory-pei/papaye.webp", "mp:goyave": "/jeux/memory-pei/goyave.webp",
  "mp:goyave-coupe": "/jeux/memory-pei/goyave-coupe.webp", "mp:banane": "/jeux/memory-pei/banane.webp", "mp:banane-coupe": "/jeux/memory-pei/banane-pelee.webp",
  "mp:ananas-coupe": "/jeux/memory-pei/ananas-tranche.webp", "mp:mangue": "/jeux/memory-pei/mangue.webp",
  "mp:goutte-rose": "/jeux/memory-pei/goutte-rose.webp", "mp:goutte-doree": "/jeux/memory-pei/goutte-doree.webp",
};
/** Fruits dont le jus forme une paire avec le fruit : la goutte a la couleur de la chair. */
const JUS: Record<string, { image: string; nom: string }> = {
  goyave: { image: "mp:goutte-rose", nom: "Jus de goyave" },
  ananas: { image: "mp:goutte-doree", nom: "Jus d'ananas" },
};
const entier = (id: string) => (NEUFS["mp:" + id] ? "mp:" + id : id);
const coupe = (id: string) => (NEUFS["mp:" + id + "-coupe"] ? "mp:" + id + "-coupe" : id + "-coupe");
const nomDe = (id: string) => (id === LETCHI ? "Le letchi doré" : produit(id)?.nom);
const CAT: Record<string, string> = { fruit: "Fruit péi", legume: "Légume péi", epice: "Épice péi" };
/** Petite phrase sous le nom quand une paire est trouvée : le nom créole, quand il change du français. */
const fiche = (id: string) => {
  if (id === LETCHI) return "Paire trouvée : niveau gagné !";
  const p = produit(id); if (!p) return undefined;
  return p.kreol && p.kreol.toLowerCase() !== p.nom.toLowerCase() ? `En créole : ${p.kreol}` : CAT[p.categorie];
};

const NB_NIVEAUX = 150, PAR_ETAL = 15;
type Etal = { nom: string; court: string; emoji: string; debut: number; fin: number; ids: string[]; intro: string };
const ETALS_DEF: { nom: string; court: string; emoji: string; ids: string[]; intro: string }[] = [
  { nom: "L'étal du jardin", court: "Jardin", emoji: "🍌", ids: ["banane", "mangue", "ananas", "papaye", "goyave", "grenadine"], intro: "Retrouve les paires de fruits." },
  { nom: "L'étal des petits fruits", court: "Petits fruits", emoji: "🍊", ids: ["goyavier", "mandarine", "citron", "longani", "bibasse", "carambole", "letchi"], intro: "Petits fruits : de nouvelles paires !" },
  { nom: "Le coin des légumes", court: "Légumes", emoji: "🥬", ids: ["chouchou", "bringelle", "piment", "tijacque", "friyapin", "vanille", "combava"], intro: "Les légumes arrivent sur l'étal." },
  { nom: "Les fruits rares", court: "Fruits rares", emoji: "🐉", ids: ["pitaya", "jamalac", "sapotille", "atte", "canistel", "figue-barbarie", "tamarin", "avocat", "coco", "pasteque"], intro: "Fruits rares : pitaya, jamalac, atte…" },
  { nom: "Tout le marché", court: "Marché", emoji: "🧺", ids: [], intro: "Tout le marché est sur l'étal." },
  { nom: "Le marché du matin", court: "Matin", emoji: "🌅", ids: [], intro: "Nouveau : le coup d'œil raccourcit." },
  { nom: "Le souffle de l'alizé", court: "Alizé", emoji: "🌬️", ids: [], intro: "Nouveau : l'alizé échange des cartes." },
  { nom: "La fête des jus", court: "Jus", emoji: "🥤", ids: [], intro: "Chaque fruit a son jumeau coupé." },
  { nom: "Le grand marché du samedi", court: "Samedi", emoji: "🛍️", ids: [], intro: "Le samedi, tout va plus vite !" },
  { nom: "Le marché des maîtres", court: "Maîtres", emoji: "👑", ids: [], intro: "Dernier étal : montre ta mémoire !" },
];
const ETALS: Etal[] = ETALS_DEF.map((e, i) => ({ ...e, debut: i * PAR_ETAL + 1, fin: (i + 1) * PAR_ETAL }));
const etalDe = (n: number) => ETALS[Math.min(ETALS.length - 1, Math.floor((n - 1) / PAR_ETAL))];
const TOUS = PRODUITS.map((p) => p.id);
/** Produits connus au niveau n : ceux de l'étal et ceux des étals d'avant. */
const poolDe = (n: number) => {
  const e = etalDe(n);
  if (!e.ids.length) return TOUS;
  const ids = ETALS.filter((q) => q.debut <= e.debut).flatMap((q) => q.ids);
  return TOUS.filter((id) => ids.includes(id));
};

/** Position dans l'étal : 0 à 14. */
const rangDe = (n: number) => (n - 1) % PAR_ETAL;
/** Nombre de paires : une montée douce dans chaque étal, et chaque étal repart un peu plus haut (12 au maximum). */
const pairesDe = (n: number, probleme: boolean) => {
  const e = Math.floor((n - 1) / PAR_ETAL), k = rangDe(n);
  return Math.min(12, 3 + Math.floor(e * 0.8) + Math.floor(k / 2.5) + (probleme ? 1 : 0));
};
/** Paires mixtes (fruit entier et fruit coupé) : aucune au tout début, puis de plus en plus ; aux étals de la fête des jus, toutes. */
const mixtesDe = (n: number, paires: number) => {
  const e = Math.floor((n - 1) / PAR_ETAL), k = rangDe(n);
  if (e === 0 && k < 2) return 0;
  if (e >= 7 && k >= 6) return paires;
  return Math.min(paires, Math.floor(e * 0.7) + (k >= 2 ? 1 : 0) + (k >= 7 ? 1 : 0) + (k >= 11 ? 1 : 0));
};
/** Coup d'œil de départ (secondes) : par défaut au début, de plus en plus court à partir du marché du matin. */
const apercuDe = (n: number) => { const e = Math.floor((n - 1) / PAR_ETAL), k = rangDe(n); return e < 5 ? undefined : Math.max(0.7, 2.1 - (e - 5) * 0.22 - k * 0.02); };
/** Alizé en mode tranquille : à partir du souffle de l'alizé, toutes les 4 erreurs, puis toutes les 3 aux derniers étals. */
const alizeDe = (n: number) => { const e = Math.floor((n - 1) / PAR_ETAL); return e < 6 ? undefined : e < 8 ? 4 : 3; };

/** Phrases de la bulle d'aide : courtes, pour tenir sur une ligne et ne rien recouvrir. */
const introDe = (n: number): string | undefined => {
  const e = Math.floor((n - 1) / PAR_ETAL), k = rangDe(n);
  if (n === 1) return "Retrouve les paires de fruits.";
  if (k === 0) return ETALS[e].intro;
  if (e === 0 && k === 2) return "Nouveau : un fruit et sa coupe font une paire.";
  if (e === 0 && k === 3) return "Nouveau : la paire dorée vaut 3 fois plus !";
  if (e === 0 && k === 8) return "Nouveau : un jus peut former une paire !";
  if (e === 0 && k === 11) return "Nouveau : 3 paires d'affilée, coup d'œil !";
  if (e >= 1 && k === 7) return "Mesure ta mémoire : moins de coups, plus d'étoiles.";
  return undefined;
};

const def: DefJeu = {
  id: "memory-pei", titre: "Memory péi", accroche: "Fais ton marché péi : fruits entiers, coupés ou en jus, à retrouver par paires.",
  regles: ["Retourne deux cartes à la fois.", "Si elles vont ensemble, la paire reste visible : deux fruits pareils, ou un fruit et sa coupe.", "Moins tu fais de coups, plus tu gagnes d'étoiles."],
  niveaux: NB_NIVEAUX, theme: THEMES.case,
  modes: {
    trankil: [...MODES_MEMORY.trankil.slice(0, 2), "Chaque étal du marché apporte de nouveaux fruits et une nouveauté."],
    probleme: [...MODES_MEMORY.probleme],
  },
  groupes: ETALS.map((e) => ({ nom: e.nom, emoji: e.emoji, debut: e.debut, fin: e.fin })),
  images: { ...NEUFS, [LETCHI]: "/jeux/fruits/letchi-or.webp", precieux: "/visuels/letchi-precieux.webp" },
  decor: { lieu: "kaz", heure: "jour" }, themeFx: "fruits", iakwfx: true,
  // Une paire trouvée fait jaillir des étoiles (plus de jus qui éclabousse : on ne coupe pas de fruit ici)
  sigFx: { succes: ["etoiles", "eclat"], grand: ["etoiles", "anneau", "confettis"] },
  nuit: (mode) => (mode === "probleme" ? 0.72 : 0),
  creer: (c, n) => {
    const etal = etalDe(n), e = Math.floor((n - 1) / PAR_ETAL), k = rangDe(n), lt = avecLetchi(n), pool = lt ? [...poolDe(n), LETCHI] : poolDe(n), paires = pairesDe(n, c.mode === "probleme");
    // À partir du 9e niveau d'un étal, un fruit à jus (goyave ou ananas) est toujours dans la partie, avec sa paire fruit et jus
    const jusId = (e > 0 || k >= 8) && !lt ? ["goyave", "ananas"][n % 2] : "";
    // Un produit propre à l'étal est toujours dans la partie : on voit tout de suite ce que l'étal apporte
    const nouveau = !lt && etal.ids.length ? etal.ids[(n - etal.debut) % etal.ids.length] : "";
    const opts: OptsMemory = {
      paires,
      imposes: lt ? [LETCHI] : [...(nouveau ? [nouveau] : []), ...(jusId ? [jusId] : [])],
      gagnante: lt ? LETCHI : undefined,
      etiquette: etal.court, hudCourt: true,
      intro: lt ? "Niveau spécial : trouve les letchis dorés !" : introDe(n),
      mixtes: lt ? mixtesDe(n, paires - 1) : mixtesDe(n, paires),
      apercu: apercuDe(n),
      alizeTous: alizeDe(n),
      visuel: (id, seconde, mixte) => {
        if (id === LETCHI || !seconde || !mixte) return id === LETCHI ? LETCHI : entier(id);
        return id === jusId && JUS[id] ? JUS[id].image : coupe(id);
      },
      etiq: (id, img) => (img === "mp:goutte-rose" || img === "mp:goutte-doree" ? JUS[id]?.nom : undefined),
      dorees: (k >= 3 ? 1 : 0) + (k >= 10 ? 1 : 0) + (e >= 5 && k >= 5 ? 1 : 0),
      eclair: e >= 1 || k >= 11,
      info: fiche,
      fin: (ids) => {
        const vus = ids.filter((id) => id !== LETCHI);
        const creoles = vus.map((id) => produit(id)).filter((p) => p && p.kreol && p.kreol.toLowerCase() !== p.nom.toLowerCase()).slice(0, 3);
        return {
          lignes: lt ? ["Paire de letchis trouvée : niveau gagné !"] : n === NB_NIVEAUX ? ["👑 Tu es maître du marché péi !"] : n === etal.fin ? [`${etal.emoji} ${etal.nom} : étal complet !`] : undefined,
          savoir: creoles.length ? { titre: "Au marché péi", texte: creoles.map((p) => `${p!.nom} : ${p!.kreol}.`).join(" ") } : undefined,
        };
      },
    };
    return new Memory(c, n, pool, nomDe, 12, opts);
  },
};
export default def;
