// 2048 péi (refonte « objectifs » + KwFX, 29 nov. 2026)
// On fait glisser les fruits ; deux fruits identiques fusionnent en un plus gros.
// Nouvelles règles : 30 défis du marché, chacun avec un objectif annoncé et 1 à 3 étoiles selon les coups,
// commandes des clients, galets de basalte à casser, fruits dorés, letchis précieux à toucher,
// chaîne des fruits péi à découvrir, et une grille du jour identique pour tout le monde (niveau 0).
// Mode « Mi rode problèm » : la marée pousse tout vers le haut tous les 8 coups, pas de retour, et la partie
// s'arrête si l'on dépasse le nombre de coups de la 1re étoile.
import { couleurDe } from "../commun/photos";
import { type Contexte, type DefJeu, type Jeu, THEMES, sprite, arrondi, texteContour } from "../commun/moteur2d";
import { CHAINE } from "./fusion-pei";
import { Combo, Choix, Pouvoir, Guide, CielPei, plateau, bouton, dansBtn, marge, type Btn } from "../commun/outils-pei";

// ---------------------------------------------------------------------------
// Les fruits de la chaîne : nom et petit savoir péi (vérifié, ton doux)
// ---------------------------------------------------------------------------
const FRUITS: { nom: string; un: string; plur: string; savoir: string }[] = [
  { nom: "goyavier", un: "un goyavier", plur: "goyaviers", savoir: "Le goyavier, petit fruit rouge et acidulé, se cueille pendant la saison fraîche. La Plaine-des-Palmistes lui consacre chaque année sa fête." },
  { nom: "letchi", un: "un letchi", plur: "letchis", savoir: "Les letchis arrivent sur les étals en décembre et janvier : c'est le fruit des fêtes de fin d'année à La Réunion." },
  { nom: "longani", un: "un longani", plur: "longanis", savoir: "Le longani est un cousin du letchi. On le trouve en été, juste après lui, et sa saison se termine vers l'automne." },
  { nom: "mandarine", un: "une mandarine", plur: "mandarines", savoir: "Les mandarines péi mûrissent pendant l'hiver austral, quand il fait plus frais dans les Hauts." },
  { nom: "goyave", un: "une goyave", plur: "goyaves", savoir: "La goyave, blanche ou rose, se mange crue, en jus ou en confiture. Son parfum se sent de loin sur le marché." },
  { nom: "grenadine", un: "une grenadine", plur: "grenadines", savoir: "À La Réunion, on appelle « grenadine » le fruit de la passion. Sa liane grimpe sur les clôtures et les tonnelles." },
  { nom: "mangue", un: "une mangue", plur: "mangues", savoir: "La mangue José, petite et très parfumée, est la plus aimée de l'île. Elle annonce l'été, autour de Noël." },
  { nom: "papaye", un: "une papaye", plur: "papayes", savoir: "Le papayer donne des fruits toute l'année. Mûre, la papaye se mange en dessert ; verte, elle se cuisine en rougail ou en achards." },
  { nom: "coco", un: "un coco", plur: "cocos", savoir: "Le cocotier aime le bord de mer. Sur la route du littoral, on vend l'eau de coco bien fraîche, ouverte au coupe-coupe." },
  { nom: "pastèque", un: "une pastèque", plur: "pastèques", savoir: "La pastèque est un fruit de l'été austral. Bien fraîche, elle se partage en famille sous le pied de tamarin." },
  { nom: "durian", un: "un durian", plur: "durians", savoir: "Rare sur les marchés de l'île, le durian vient d'Asie du Sud-Est. Son odeur très forte est célèbre, sa chair est fondante." },
];

// ---------------------------------------------------------------------------
// Les 30 défis du marché
// ---------------------------------------------------------------------------
type Objectif =
  | { type: "fruit"; k: number }
  | { type: "commande"; client: string; items: [number, number][] }
  | { type: "galets"; n: number }
  | { type: "dores"; n: number }
  | { type: "serie"; n: number }
  | { type: "score"; n: number }
  | { type: "jour" };
type Defi = { obj: Objectif; N?: number; galets?: number; dur?: number; coups: [number, number, number] };

/** Coups pour 3, 2 et 1 étoile, à partir de la valeur totale à fabriquer (un fruit k vaut 2^(k+1)). */
function seuils(valeur: number, gene = 0): [number, number, number] {
  const min = valeur / 2.3;
  return [Math.ceil(min * 1.3) + 4 + gene, Math.ceil(min * 1.7) + 8 + gene, Math.ceil(min * 2.5) + 16 + gene];
}
const V = (k: number) => Math.pow(2, k + 1);
const cmd = (client: string, items: [number, number][], N = 4, galets = 0): Defi => ({ obj: { type: "commande", client, items }, N, galets, coups: seuils(items.reduce((s, [k, n]) => s + V(k) * n, 0), galets * 4) });
const fruit = (k: number, N = 4, galets = 0, dur = 1): Defi => ({ obj: { type: "fruit", k }, N, galets, dur, coups: seuils(V(k), galets * 5) });

const DEFIS: Defi[] = [
  fruit(2),                                                                  // 1 longani
  fruit(3),                                                                  // 2 mandarine
  cmd("Madame Hoarau", [[1, 3]]),                                            // 3
  fruit(4),                                                                  // 4 goyave
  { obj: { type: "galets", n: 2 }, galets: 2, dur: 1, coups: [20, 30, 48] },  // 5
  cmd("Tonton Grondin", [[2, 2], [3, 1]]),                                   // 6
  { obj: { type: "serie", n: 4 }, coups: [14, 22, 40] },                     // 7
  fruit(5),                                                                  // 8 grenadine
  { obj: { type: "dores", n: 2 }, coups: [18, 26, 44] },                     // 9
  cmd("La boutique chinois", [[4, 2]], 5),                                   // 10
  { obj: { type: "galets", n: 3 }, galets: 3, dur: 2, coups: [30, 42, 66] },  // 11
  fruit(5, 4, 2),                                                            // 12 grenadine entre les galets
  { obj: { type: "serie", n: 6 }, coups: [26, 38, 64] },                     // 13
  cmd("Mémé Payet", [[3, 2], [4, 1], [5, 1]]),                               // 14
  fruit(6),                                                                  // 15 mangue
  { obj: { type: "dores", n: 3 }, coups: [30, 44, 70] },                     // 16
  { obj: { type: "galets", n: 4 }, N: 5, galets: 4, dur: 2, coups: [40, 56, 86] }, // 17
  cmd("Le snack du front de mer", [[5, 2]], 5),                              // 18
  { obj: { type: "score", n: 1500 }, coups: [70, 92, 130] },                 // 19
  fruit(6, 4, 3),                                                            // 20 mangue entre les galets
  { obj: { type: "serie", n: 8 }, coups: [40, 56, 90] },                     // 21
  cmd("Le marchand de jus", [[4, 3], [5, 1]], 5),                            // 22
  { obj: { type: "dores", n: 4 }, coups: [42, 60, 92] },                    // 23
  { obj: { type: "galets", n: 5 }, N: 5, galets: 5, dur: 2, coups: [56, 76, 112] }, // 24
  fruit(7),                                                                  // 25 papaye
  cmd("La cantine de l'école", [[6, 1], [5, 1]]),                            // 26
  { obj: { type: "score", n: 4000 }, coups: [140, 175, 240] },               // 27
  { obj: { type: "galets", n: 4 }, galets: 4, dur: 3, coups: [70, 94, 140] }, // 28
  cmd("Le grand restaurant", [[6, 2]], 5),                                   // 29
  fruit(8, 5),                                                               // 30 coco
];
const JOUR: Defi = { obj: { type: "jour" }, coups: [9999, 9999, 9999] };
export const NB_DEFIS = DEFIS.length;

/** Le défi tel qu'il s'affiche avant de jouer. */
export function texteObjectif(niveau: number): string {
  if (niveau === 0) return "Grille du jour : la même pour tout le monde. Va le plus loin possible !";
  const d = DEFIS[niveau - 1]; if (!d) return "";
  const o = d.obj;
  switch (o.type) {
    case "fruit": return `Fais pousser ${FRUITS[o.k].un}` + (d.galets ? " entre les galets" : "");
    case "commande": return `${o.client} veut ` + o.items.map(([k, n]) => `${n} ${n > 1 ? FRUITS[k].plur : FRUITS[k].nom}`).join(" et ");
    case "galets": return `Casse ${o.n} galets de basalte`;
    case "dores": return `Fusionne ${o.n} fruits dorés`;
    case "serie": return `Enchaîne ${o.n} fusions sans coup à vide`;
    case "score": return `Fais ${o.n} points`;
    default: return "";
  }
}

// ---------------------------------------------------------------------------
// Le jeu
// ---------------------------------------------------------------------------
type Sorte = "fruit" | "galet" | "precieux";
type Tuile = { sorte: Sorte; k: number; c: number; r: number; x: number; y: number; s: number; id: number; or: number; pv: number; vie: number; mort: boolean };
type Etat = { score: number; coups: number; tuiles: { sorte: Sorte; k: number; c: number; r: number; or: number; pv: number; vie: number }[]; prog: Record<string, number>; maree: number; precieux: number; multi: number; fusions: number };
type Eclat = { x: number; y: number; vx: number; vy: number; t: number; d: number; c: string };

const FONDS = ["#fff4dc", "#ffe0e0", "#fff2b0", "#ffd9a8", "#e6f5c8", "#ffc8c8", "#ffe39a", "#ffd0a0", "#fff0a0", "#d8f0c0", "#e8d8ff"];
const MAREE = 8;
const SON_DIAMANT = "/jeux-3d/koup-koup/sons/diamant.mp3", SON_ASPIRE = "/jeux-3d/koup-koup/sons/aspire.mp3", SON_ABSORBE = "/jeux-3d/koup-koup/sons/absorbe.mp3";
const CLE_DECOUVERTES = "kw-2048-decouverts";
const lireDecouvert = () => { try { return Number(localStorage.getItem(CLE_DECOUVERTES) || "1"); } catch { return 1; } };
const ecrireDecouvert = (k: number) => { try { localStorage.setItem(CLE_DECOUVERTES, String(k)); } catch { /* rien */ } };

class DeuxMille implements Jeu {
  L: number; H: number; N: number; pb: boolean; niv: number; defi: Defi;
  tuiles: Tuile[] = []; score = 0; temps = 0; fini = false; ids = 0; coups = 0;
  depart: { x: number; y: number } | null = null;
  cell = 80; ox = 0; oy = 0;
  maree = MAREE; vague = 0; meilleur = 0; doublePoints = 0;
  avant: Etat | null = null;
  /** Avancement de l'objectif : commandes (« k »), galets, dorés, série. */
  prog: Record<string, number> = {};
  precieux = 0; precieuxApparus = 0; multi = 0; fusions = 0;
  decouvert = 1; nouveaute = -1;
  combo: Combo; choix: Choix; van: Pouvoir; guide: Guide; ciel: CielPei; choixFait = false; vanSaut = 0;
  btnRetour: Btn = { x: 0, y: 0, w: 0, h: 0 };
  eclats: Eclat[] = []; pulseObj = 0;
  constructor(private c: Contexte, niveau: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme"; this.niv = niveau;
    this.defi = niveau === 0 ? JOUR : DEFIS[Math.min(DEFIS.length, Math.max(1, niveau)) - 1];
    this.N = this.defi.N || 4;
    this.combo = new Combo(c, 8); this.choix = new Choix(c); this.van = new Pouvoir(c, "🌾", "Van"); this.guide = new Guide(niveau <= 1); this.ciel = new CielPei(c);
    this.decouvert = lireDecouvert();
    c.sons.prechargerFichiers([SON_DIAMANT, SON_ASPIRE, SON_ABSORBE]);
    this.disposer();
    for (let i = 0; i < (this.defi.galets || 0); i++) this.poserGalet();
    this.ajouter(); this.ajouter(); this.hud();
    this.guide.dire("glisse", "Glisse le doigt : tous les fruits partent dans ce sens. Deux pareils fusionnent.");
    if (this.defi.galets) this.guide.dire("galet", "Les galets ne bougent pas. Fais une fusion juste à côté pour les fendre.");
    // l'objectif est annoncé en grand au début de la partie, une fois KwFX prêt
    setTimeout(() => { if (!this.fini) { this.c.kw.banniere(niveau === 0 ? "Grille du jour" : `Défi ${niveau} · ${texteObjectif(niveau)}`, 0.55); this.pulseObj = 1; } }, 900);
  }

  // ----- affichage de l'objectif -----
  /** Avancement de l'objectif entre 0 et 1, et texte court. */
  avancement(): { k: number; txt: string } {
    const o = this.defi.obj;
    switch (o.type) {
      case "fruit": return { k: Math.min(1, (this.meilleur + 1) / (o.k + 1)), txt: `${FRUITS[o.k].un} · plus gros : ${FRUITS[this.meilleur].nom}` };
      case "commande": {
        let fait = 0, tot = 0; for (const [k, n] of o.items) { fait += Math.min(n, this.prog["k" + k] || 0); tot += n; }
        return { k: fait / tot, txt: o.items.map(([k, n]) => `${FRUITS[k].plur} ${Math.min(n, this.prog["k" + k] || 0)}/${n}`).join(" · ") };
      }
      case "galets": return { k: Math.min(1, (this.prog.galets || 0) / o.n), txt: `Galets cassés ${this.prog.galets || 0}/${o.n}` };
      case "dores": return { k: Math.min(1, (this.prog.dores || 0) / o.n), txt: `Fruits dorés ${this.prog.dores || 0}/${o.n}` };
      case "serie": return { k: Math.min(1, (this.prog.serie || 0) / o.n), txt: `Série ${this.combo.n}/${o.n} · meilleure ${this.prog.serie || 0}` };
      case "score": return { k: Math.min(1, this.score / o.n), txt: `${this.score}/${o.n} points` };
      default: return { k: 0, txt: `Plus gros fruit : ${FRUITS[this.meilleur].nom}` };
    }
  }
  objectifAtteint(): boolean {
    const o = this.defi.obj;
    switch (o.type) {
      case "fruit": return this.meilleur >= o.k;
      case "commande": return o.items.every(([k, n]) => (this.prog["k" + k] || 0) >= n);
      case "galets": return (this.prog.galets || 0) >= o.n;
      case "dores": return (this.prog.dores || 0) >= o.n;
      case "serie": return (this.prog.serie || 0) >= o.n;
      case "score": return this.score >= o.n;
      default: return false;
    }
  }
  etoilesSelonCoups() { const [a, b] = this.defi.coups; return this.coups <= a ? 3 : this.coups <= b ? 2 : 1; }
  hud() {
    const a = this.avancement();
    const [c3, c2] = this.defi.coups, reste = this.coups < c3 ? c3 - this.coups : this.coups < c2 ? c2 - this.coups : 0;
    const coups = this.niv === 0 || !reste ? `${this.coups} coups` : `${this.coups} coups · ★ −${reste}`;
    this.c.hud({ score: this.score, objectif: coups, info: `🎯 ${a.txt}` + (this.pb ? ` · marée ${this.maree}` : "") });
  }

  // ----- grille -----
  disposer() {
    const m = marge(this.L, this.H), g = grille(this.L, this.H, this.N);
    this.cell = g.cell; this.ox = g.ox; this.oy = g.oy;
    this.btnRetour = { x: Math.max(m + 4, this.ox), y: this.oy + this.cell * this.N + 22, w: 132, h: 56 };
    this.van.place = (L, H) => { const r = Math.min(38, Math.min(L, H) * 0.09); return { x: Math.min(L - marge(L, H) - r - 6, this.ox + this.cell * this.N - r), y: this.oy + this.cell * this.N + 22 + 28 }; };
  }
  redim(L: number, H: number) { this.L = L; this.H = H; this.disposer(); }
  a(c: number, r: number) { return this.tuiles.find((t) => !t.mort && t.c === c && t.r === r); }
  centre(t: { c: number; r: number }) { return { x: this.ox + (t.c + 0.5) * this.cell, y: this.oy + (t.r + 0.5) * this.cell }; }
  libres(): [number, number][] {
    const l: [number, number][] = [];
    for (let c = 0; c < this.N; c++) for (let r = 0; r < this.N; r++) if (!this.a(c, r)) l.push([c, r]);
    return l;
  }
  nouvelle(sorte: Sorte, k: number, c: number, r: number, extra: Partial<Tuile> = {}): Tuile {
    const t: Tuile = { sorte, k, c, r, x: c, y: r, s: 0, id: this.ids++, or: 0, pv: 0, vie: 0, mort: false, ...extra };
    this.tuiles.push(t); return t;
  }
  poserGalet() {
    // pas dans les coins pour ne pas bloquer d'emblée, et jamais deux galets côte à côte
    const l = this.libres().filter(([c, r]) => !((c === 0 || c === this.N - 1) && (r === 0 || r === this.N - 1)) &&
      !this.tuiles.some((t) => t.sorte === "galet" && Math.abs(t.c - c) + Math.abs(t.r - r) === 1));
    if (!l.length) return;
    const [c, r] = l[Math.floor(this.c.rnd() * l.length)];
    this.nouvelle("galet", -1, c, r, { pv: this.defi.dur || 1, s: 1 });
  }
  /** Chance d'un fruit doré : plus fréquent quand le défi le demande. */
  chanceDore() {
    if (this.defi.obj.type === "dores") return this.coups > 3 ? 0.1 : 0;
    return this.pb && this.coups > 4 ? 0.1 : this.coups > 12 ? 0.03 : 0;
  }
  ajouter() {
    const l = this.libres(); if (!l.length) return;
    const [c, r] = l[Math.floor(this.c.rnd() * l.length)];
    const or = this.c.rnd() < this.chanceDore() ? (this.pb ? 6 : 9) : 0;
    this.nouvelle("fruit", this.c.rnd() < 0.86 ? 0 : 1, c, r, { or });
    if (or) { const p = this.centre({ c, r }); this.c.kw.joue("poussiereOr", p.x, p.y, { intensite: 0.5 }); this.c.kw.eclat(p.x, p.y, "#FFD23F", 120, 700); }
  }
  /** Letchi précieux : rare, il se pose sur une case libre ; on le touche pour le briser. Il s'envole après 10 coups. */
  peutEtrePrecieux() {
    if (this.precieuxApparus >= 3 || this.tuiles.some((t) => t.sorte === "precieux" && !t.mort) || this.coups < 6) return;
    const l = this.libres(); if (l.length < 4 || this.c.rnd() > 0.06) return;
    const [c, r] = l[Math.floor(this.c.rnd() * l.length)];
    this.nouvelle("precieux", -1, c, r, { vie: 10 }); this.precieuxApparus++;
    const p = this.centre({ c, r });
    this.c.kw.joue("etincelles", p.x, p.y, { couleur: "#FF5A8E", intensite: 0.6 }); this.c.kw.eclat(p.x, p.y, "#FF7AAE", 160, 900);
    this.c.fx.texte("Un letchi précieux ! Touche-le", p.x, p.y - this.cell * 0.55, "#FFD0E0", 17);
    this.guide.dire("precieux", "Un letchi précieux est apparu : touche-le pour le briser et gagner un letchi.", p);
  }
  briserPrecieux(t: Tuile) {
    const p = this.centre(t); t.mort = true; t.s = 1; this.precieux++;
    this.c.kw.plan([{ outil: "joue", nom: "hitstop", duree: 70 }, { outil: "joue", nom: "eclat", x: p.x, y: p.y, couleur: "#FF5A8E", intensite: 0.9 },
      { outil: "joue", nom: "etincelles", x: p.x, y: p.y, couleur: "#FFD0E0", intensite: 0.8 }, { outil: "joue", nom: "anneau", x: p.x, y: p.y, couleur: "#FF7AAE", intensite: 0.6 }]);
    this.c.kw.eclat(p.x, p.y, "#FF5A8E", 220, 800);
    if (!this.c.sons.fichier(SON_DIAMANT, 0.9)) this.c.kw.son("pepite");
    this.c.kw.onoma("KRAK !", p.x, p.y - 20, 0.7);
    // les éclats tourbillonnent puis filent vers la pastille du score, en haut
    for (let i = 0; i < 34; i++) {
      const a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 260;
      this.eclats.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, d: 0.55 + Math.random() * 0.5, c: i % 3 ? "#FF5A8E" : "#FFE6F0" });
    }
    setTimeout(() => { this.c.sons.fichier(SON_ASPIRE, 0.7); }, 380);
    this.c.fx.texte("+1 letchi précieux", p.x, p.y - 36, "#FFD0E0", 22);
    this.hud();
  }

  // ----- sauvegarde -----
  photo(): Etat {
    return { score: this.score, coups: this.coups, prog: { ...this.prog }, maree: this.maree, precieux: this.precieux, multi: this.multi, fusions: this.fusions,
      tuiles: this.tuiles.filter((t) => !t.mort).map((t) => ({ sorte: t.sorte, k: t.k, c: t.c, r: t.r, or: t.or, pv: t.pv, vie: t.vie })) };
  }
  instantane() { return this.fini ? null : { v: 3, niv: this.niv, ...this.photo() }; }
  restaurer(e: unknown) {
    const d = e as Etat & { v?: number; niv?: number };
    if (!d || !Array.isArray(d.tuiles) || d.v !== 3 || d.niv !== this.niv) return;
    this.score = d.score || 0; this.coups = d.coups || 0; this.prog = { ...(d.prog || {}) }; this.maree = d.maree || MAREE;
    this.precieux = d.precieux || 0; this.multi = d.multi || 0; this.fusions = d.fusions || 0;
    this.tuiles = []; for (const t of d.tuiles) this.nouvelle(t.sorte || "fruit", t.k, t.c, t.r, { or: t.or || 0, pv: t.pv || 0, vie: t.vie || 0, s: 1 });
    this.meilleur = Math.max(0, ...this.tuiles.filter((t) => t.sorte === "fruit").map((t) => t.k)); this.hud();
  }

  // ----- gestes -----
  down(x: number, y: number) {
    if (this.fini || this.choix.down(x, y, this.L, this.H)) return;
    if (this.van.down(x, y, this.L, this.H)) { this.vanner(); return; }
    if (this.peutRevenir() && dansBtn(x, y, this.btnRetour)) { this.restaurer({ v: 3, niv: this.niv, ...this.avant! }); this.avant = null; this.c.kw.ev("clic", x, y); return; }
    this.depart = { x, y };
  }
  peutRevenir() { return !this.pb && this.niv !== 0 && !!this.avant; }
  up(x: number, y: number) {
    if (!this.depart || this.fini) return;
    const dx = x - this.depart.x, dy = y - this.depart.y; this.depart = null;
    if (Math.hypot(dx, dy) < 22) {
      // simple toucher : briser un letchi précieux
      const c = Math.floor((x - this.ox) / this.cell), r = Math.floor((y - this.oy) / this.cell), t = this.a(c, r);
      if (t && t.sorte === "precieux") this.briserPrecieux(t);
      return;
    }
    const p = this.photo();
    const bouge = Math.abs(dx) > Math.abs(dy) ? this.glisser(Math.sign(dx), 0) : this.glisser(0, Math.sign(dy));
    if (!bouge) { this.c.sons.tic(); return; }
    this.avant = p; this.coups++; this.guide.fait(); this.c.sons.swoosh();
    this.ajouter();
    for (const t of this.tuiles) {
      if (t.mort) continue;
      if (t.or > 0 && --t.or === 0) { const q = this.centre(t); this.c.fx.texte("Le doré s'éteint", q.x, q.y, "#fff", 14); }
      if (t.sorte === "precieux" && --t.vie <= 0) { const q = this.centre(t); t.mort = true; this.c.kw.joue("etoiles", q.x, q.y, { intensite: 0.4 }); this.c.fx.texte("Il s'est envolé", q.x, q.y, "#FFD0E0", 14); }
    }
    this.peutEtrePrecieux();
    if (this.doublePoints > 0) this.doublePoints--;
    if (this.pb && --this.maree <= 0) this.monterMaree();
    this.hud(); this.verifier();
  }
  /** La marée est pleine : tout est poussé vers le haut, sans nouveau fruit. */
  monterMaree() {
    this.maree = MAREE; this.vague = 1;
    const y = this.oy + this.cell * this.N;
    this.c.kw.joue("mareePei", this.L / 2, y, { intensite: 0.9 }); this.c.kw.son("bulles"); this.c.kw.banniere("La marée monte !", 0.5);
    this.glisser(0, -1);
  }
  /** Le van à vanner : le vent emporte les deux plus petits fruits. */
  vanner() {
    const vivants = this.tuiles.filter((t) => !t.mort && t.sorte === "fruit").sort((a, b) => a.k - b.k);
    if (vivants.length <= 2) return;
    this.vanSaut = 1;
    for (const t of vivants.slice(0, 2)) { const p = this.centre(t); this.c.kw.joue("vannagePei", p.x, p.y, { intensite: 0.8 }); t.mort = true; t.s = 1; }
    this.c.kw.son("van"); this.c.kw.onoma("FIOUu !!!", this.L / 2, this.oy + this.cell * 2, 0.7);
  }
  glisser(dc: number, dr: number): boolean {
    let bouge = false, n = 0; const fusionnees = new Set<number>(); const lieux: { c: number; r: number }[] = [];
    const ordre = this.tuiles.filter((t) => !t.mort && t.sorte === "fruit").sort((a, b) => (dc ? (b.c - a.c) * dc : (b.r - a.r) * dr));
    for (const t of ordre) {
      let c = t.c, r = t.r;
      for (;;) {
        const nc = c + dc, nr = r + dr;
        if (nc < 0 || nr < 0 || nc >= this.N || nr >= this.N) break;
        const o = this.a(nc, nr);
        if (!o) { c = nc; r = nr; continue; }
        if (o.sorte === "fruit" && o.k === t.k && !fusionnees.has(o.id) && o.k < CHAINE.length - 1) {
          const dore = o.or > 0 || t.or > 0;
          o.k++; o.s = 1.4; o.or = 0; fusionnees.add(o.id); t.mort = true; t.c = nc; t.r = nr; n++; this.fusions++;
          this.fusion(o, dore, n); lieux.push({ c: o.c, r: o.r });
          bouge = true;
        }
        break;
      }
      if (!t.mort && (c !== t.c || r !== t.r)) { t.c = c; t.r = r; bouge = true; }
    }
    if (bouge) {
      if (!n) this.combo.n = 0;
      if (this.defi.obj.type === "serie") { this.prog.serie = Math.max(this.prog.serie || 0, this.combo.n); if (n && this.combo.n >= 3) this.pulseObj = 1; }
      this.multi = Math.max(this.multi, this.combo.m);
    }
    if (n >= 2) this.c.kw.ev("combo", this.L / 2, this.oy + this.cell * 2, { n });
    if (n >= 3) this.c.kw.comboMax(this.L / 2, this.oy + this.cell * this.N / 2, n >= 4 ? "OTÉ !" : "VLAP !");
    for (const l of lieux) this.frapperGalets(l.c, l.r);
    return bouge;
  }
  /** Une fusion : points, jus aux vraies couleurs du fruit, commande, découverte. */
  fusion(o: Tuile, dore: boolean, rang: number) {
    const p = this.centre(o), coul = couleurDe(CHAINE[o.k]);
    const base = Math.pow(2, o.k + 1) * (dore ? 3 : 1) * (this.doublePoints > 0 ? 2 : 1);
    this.score += this.combo.bon(p.x, p.y, base, coul);
    this.c.fx.gerbe(p.x, p.y, coul, 8 + o.k * 2, 160 + o.k * 18, 2, 420);
    this.c.sons.fusion(o.k + rang * 0.5);
    if (o.k >= 5) this.c.kw.joue("jus", p.x, p.y, { couleur: coul, intensite: Math.min(1, 0.4 + o.k * 0.06) });
    if (dore) {
      this.c.kw.ev("pepite", p.x, p.y); this.c.fx.texte("Fruit doré ×3", p.x, p.y - 44, "#FFD23F", 20);
      if (this.defi.obj.type === "dores") { this.prog.dores = (this.prog.dores || 0) + 1; this.pulseObj = 1; }
    }
    if (this.defi.obj.type === "commande") {
      const it = this.defi.obj.items.find(([k]) => k === o.k);
      if (it) {
        const avant = this.prog["k" + o.k] || 0; this.prog["k" + o.k] = avant + 1;
        if (avant < it[1]) {
          this.pulseObj = 1; this.c.kw.joue("etoiles", p.x, p.y, { intensite: 0.6 });
          this.c.fx.texte(avant + 1 >= it[1] ? `Commande : ${FRUITS[o.k].plur} ✔` : `Commande : ${avant + 1}/${it[1]}`, p.x, p.y - 62, "#BFF3A8", 18);
          if (avant + 1 >= it[1]) this.c.kw.son("pieces");
        }
      }
    }
    this.van.ajouter(0.1);
    if (o.k > this.meilleur) this.grandir(o);
  }
  /** Une fusion fend les galets qui la touchent. */
  frapperGalets(c: number, r: number) {
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const g = this.a(c + dc, r + dr);
      if (!g || g.sorte !== "galet") continue;
      const p = this.centre(g); g.pv--; g.s = 0.82;
      this.c.kw.joue("poussiere", p.x, p.y, { couleur: "#6B6B70", intensite: 0.55 }); this.c.fx.secouer(0.12); this.c.kw.son("impact");
      if (g.pv <= 0) {
        g.mort = true; this.prog.galets = (this.prog.galets || 0) + 1; this.pulseObj = 1;
        this.c.fx.gerbe(p.x, p.y, "#55555C", 22, 300, 0, 700); this.c.fx.gerbe(p.x, p.y, "#9A9AA2", 10, 220, 1, 500);
        this.c.kw.onoma("KRAK !", p.x, p.y, 0.65); this.c.kw.eclat(p.x, p.y, "#FFE9B5", 140, 500);
        this.score += 20; this.c.fx.texte("+20", p.x, p.y - 22, "#ffe066", 20);
      }
    }
  }
  grandir(o: Tuile) {
    this.meilleur = o.k; const p = this.centre(o);
    if (o.k > this.decouvert && o.k >= 2) {
      // moment waouh : un fruit jamais vu entre dans la chaîne péi
      this.decouvert = o.k; ecrireDecouvert(o.k); this.nouveaute = o.k;
      this.c.kw.plan([{ outil: "joue", nom: "hitstop", duree: 110 }, { outil: "joue", nom: "ralenti", duree: 600 }, { outil: "joue", nom: "halo", x: p.x, y: p.y, intensite: 0.9 },
        { outil: "joue", nom: "lignes", x: p.x, y: p.y, intensite: 0.7 }, { outil: "joue", nom: "etoiles", x: p.x, y: p.y, intensite: 0.9 }, { outil: "evenement", type: "record" }]);
      this.c.kw.banniere(`Nouveau fruit au marché : ${FRUITS[o.k].nom} !`, 0.6);
    } else if (o.k >= 4) { this.c.kw.ev("niveau", p.x, p.y); this.c.kw.onoma(o.k >= 7 ? "OTÉ !" : "POKk !", p.x, p.y, 0.8); }
    if (o.k === 6 && !this.choixFait && this.defi.obj.type !== "fruit") {
      this.choixFait = true;
      this.choix.proposer([{ id: "van", ic: "🌾", nom: "Van chargé", txt: "Emporte tout de suite les deux plus petits fruits." }, { id: "double", ic: "✖️", nom: "Points doublés", txt: "Tes 10 prochains coups comptent double." }],
        (id) => { if (id === "van") this.van.ajouter(1); else this.doublePoints = 10; });
    }
  }
  bloque() {
    for (let c = 0; c < this.N; c++) for (let r = 0; r < this.N; r++) {
      const t = this.a(c, r); if (!t) return false;
      if (t.sorte === "precieux") return false;     // on peut encore le briser pour libérer la case
      if (t.sorte !== "fruit") continue;
      const d = this.a(c + 1, r), b = this.a(c, r + 1);
      if ((d && d.sorte === "fruit" && d.k === t.k) || (b && b.sorte === "fruit" && b.k === t.k)) return false;
    }
    return true;
  }
  verifier() {
    if (this.niv !== 0 && this.objectifAtteint()) return this.finir(true);
    if (this.pb && this.niv !== 0 && this.coups >= this.defi.coups[2]) return this.finir(false, "Plus de coups pour ce défi");
    if (!this.bloque()) return;
    // coincé : le van aide (toujours en mode trankil, s'il est chargé en mode problèm et dans la grille du jour)
    const aide = this.niv !== 0 && !this.pb ? true : this.van.pret;
    if (aide) { this.van.charge = 0; this.vanner(); this.c.fx.texte(this.pb || this.niv === 0 ? "Le van te sauve !" : "Un coup de van pour t'aider", this.L / 2, this.oy - 20, "#fff", 20); return; }
    this.finir(this.niv === 0 && this.meilleur >= 5, "Plus aucun mouvement possible");
  }
  finir(gagne: boolean, raison?: string) {
    this.fini = true;
    const etoiles = this.niv === 0 ? (this.meilleur >= 7 ? 3 : this.meilleur >= 6 ? 2 : this.meilleur >= 5 ? 1 : 0) : gagne ? this.etoilesSelonCoups() : 0;
    if (gagne) { const p = { x: this.L / 2, y: this.oy + this.cell * this.N / 2 }; this.c.kw.plan([{ outil: "joue", nom: "hitstop", duree: 90 }, { outil: "joue", nom: "halo", x: p.x, y: p.y, intensite: 1 }]); this.c.kw.banniere(this.niv === 0 ? "Belle grille !" : "Défi réussi !", 0.7); }
    if (this.precieux) setTimeout(() => this.c.sons.fichier(SON_ABSORBE, 0.7), 300);
    const lignes = [`Plus gros fruit : ${FRUITS[this.meilleur].nom} · ${this.coups} coups`];
    if (!gagne && raison) lignes.unshift(raison);
    if (this.niv !== 0 && gagne && etoiles < 3) lignes.push(`3 étoiles en ${this.defi.coups[0]} coups ou moins : tu y es presque !`);
    if (this.precieux) lignes.push(`Letchis précieux brisés : ${this.precieux}`);
    lignes.push(`Chaîne péi : ${this.decouvert + 1}/${FRUITS.length} fruits découverts`);
    const nouveau = this.nouveaute >= 0 ? FRUITS[this.nouveaute] : null;
    const suivant = this.niv === 0 ? undefined : this.niv < DEFIS.length ? `Défi ${this.niv + 1} : ${texteObjectif(this.niv + 1)}` : "Tu as fini les 30 défis ! Reviens pour la grille du jour.";
    setTimeout(() => this.c.fin({
      gagne, score: this.score, etoiles, lignes, suivant,
      letchis: { coupes: this.fusions, precieux: this.precieux, multi: this.multi },
      savoir: nouveau ? { titre: `Nouveau fruit : ${nouveau.nom}`, texte: nouveau.savoir } : undefined,
    }), 700);
  }

  // ----- boucle -----
  maj(dt: number) {
    this.choix.maj(dt); if (this.choix.ouvert) return;
    this.temps += dt; if (!this.fini) this.ciel.maj(dt); this.combo.maj(dt); this.van.maj(dt);
    this.vague = Math.max(0, this.vague - dt * 1.2); this.vanSaut = Math.max(0, this.vanSaut - dt * 2); this.pulseObj = Math.max(0, this.pulseObj - dt * 1.6);
    for (const t of this.tuiles) { const v = Math.min(1, dt * 16); t.x += (t.c - t.x) * v; t.y += (t.r - t.y) * v; t.s += ((t.mort ? 0 : 1) - t.s) * Math.min(1, dt * 10); }
    this.tuiles = this.tuiles.filter((t) => !t.mort || (Math.abs(t.x - t.c) + Math.abs(t.y - t.r) > 0.05 && t.s > 0.05) || t.s > 0.05);
    // éclats du letchi précieux : tourbillon puis aspiration vers le haut de l'écran
    const cible = { x: this.L / 2, y: 26 };
    for (const e of this.eclats) {
      e.t += dt;
      if (e.t < e.d) { e.vx *= 1 - dt * 3; e.vy *= 1 - dt * 3; const a = Math.atan2(e.vy, e.vx) + dt * 4; const v = Math.hypot(e.vx, e.vy); e.vx = Math.cos(a) * v; e.vy = Math.sin(a) * v; }
      else { const dx = cible.x - e.x, dy = cible.y - e.y, dd = Math.max(1, Math.hypot(dx, dy)), f = 1600 + (e.t - e.d) * 3000; e.vx += (dx / dd) * f * dt; e.vy += (dy / dd) * f * dt; e.vx *= 0.92; e.vy *= 0.92; }
      e.x += e.vx * dt; e.y += e.vy * dt;
    }
    const avant = this.eclats.length;
    this.eclats = this.eclats.filter((e) => e.t < e.d || Math.hypot(e.x - cible.x, e.y - cible.y) > 18);
    if (avant && !this.eclats.length) { this.c.sons.fichier(SON_ABSORBE, 0.6); this.c.kw.joue("etincelles", cible.x, cible.y + 10, { couleur: "#FF7AAE", intensite: 0.5 }); }
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { cell, ox, oy, N } = this, T = cell * N;
    plateau(ctx, ox - 10, oy - 10, T + 20, T + 20);
    for (let c = 0; c < N; c++) for (let r = 0; r < N; r++) { ctx.fillStyle = "rgba(122,74,42,0.14)"; arrondi(ctx, ox + c * cell + 4, oy + r * cell + 4, cell - 8, cell - 8, 12); ctx.fill(); }
    // la marée monte dans le plateau
    if (this.pb) {
      const k = 1 - this.maree / MAREE, hh = T * (0.06 + k * 0.3) + this.vague * T * 0.5;
      ctx.save(); arrondi(ctx, ox - 10, oy - 10, T + 20, T + 20, 22); ctx.clip();
      ctx.fillStyle = `rgba(31,163,196,${0.28 + this.vague * 0.3})`; ctx.beginPath(); ctx.moveTo(ox - 10, oy + T + 10);
      for (let x = ox - 10; x <= ox + T + 10; x += 10) ctx.lineTo(x, oy + T + 10 - hh + Math.sin(x * 0.05 + this.temps * 3) * 5);
      ctx.lineTo(ox + T + 10, oy + T + 10); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    const ordre = this.tuiles.slice().sort((a, b) => (a.sorte === "fruit" ? a.k : -1) - (b.sorte === "fruit" ? b.k : -1));
    for (const t of ordre) {
      const x = ox + (t.x + 0.5) * cell, y = oy + (t.y + 0.5) * cell, s = (cell - 8) * Math.max(0, t.s);
      if (s < 2) continue;
      if (t.sorte === "galet") { galet(ctx, x, y, s, t.pv, this.defi.dur || 1); continue; }
      if (t.sorte === "precieux") {
        const b = 1 + Math.sin(this.temps * 5) * 0.06;
        const g = ctx.createRadialGradient(x, y, 0, x, y, s * 0.7); g.addColorStop(0, "rgba(255,120,170,0.55)"); g.addColorStop(1, "rgba(255,120,170,0)");
        ctx.fillStyle = g; ctx.fillRect(x - s, y - s, s * 2, s * 2);
        const im = this.c.img("letchi-precieux");
        if (im && im.complete && im.naturalWidth) sprite(ctx, im, x, y, s * 0.82 * b, Math.sin(this.temps * 2) * 0.12, 1, false);
        else texteContour(ctx, "💎", x, y, s * 0.5, "#FF5A8E");
        if (t.vie <= 3) texteContour(ctx, String(t.vie), x + s * 0.34, y - s * 0.34, 15, "#FFD0E0");
        continue;
      }
      const k = Math.max(0, t.k);
      ctx.fillStyle = FONDS[k % FONDS.length]; arrondi(ctx, x - s / 2, y - s / 2, s, s, 12); ctx.fill();
      if (t.or > 0) { ctx.strokeStyle = `rgba(255,196,0,${0.6 + Math.sin(this.temps * 6) * 0.4})`; ctx.lineWidth = 5; arrondi(ctx, x - s / 2, y - s / 2, s, s, 12); ctx.stroke(); texteContour(ctx, String(t.or), x + s * 0.34, y - s * 0.34, 15, "#FFD23F"); }
      sprite(ctx, this.c.img(CHAINE[k]), x, y - s * 0.04, s * 0.78, 0, 1, false);
    }
    this.dessinerObjectif(ctx);
    this.combo.dessiner(ctx, ox + T - 59, oy - 34);
    if (this.doublePoints > 0) texteContour(ctx, `Points ×2 : ${this.doublePoints} coups`, this.L / 2, oy + T + 26, 15, "#FFE066");
    if (this.peutRevenir() || (!this.pb && this.niv !== 0)) bouton(ctx, this.btnRetour, "↩ Retour", "#7A4A2A", 0, this.peutRevenir());
    this.van.dessiner(ctx, this.L, this.H, this.temps);
    { const b = this.btnRetour, x0 = b.x + b.w + 10, x1 = this.ox + this.cell * this.N - 80; if (x1 - x0 > 80) this.ciel.dessiner(ctx, (x0 + x1) / 2, b.y + b.h / 2, x1 - x0); }
    // éclats du letchi précieux
    if (this.eclats.length) {
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      for (const e of this.eclats) { ctx.fillStyle = e.c; ctx.beginPath(); const r = 2.5 + (e.t < e.d ? 2 : 1.2); ctx.moveTo(e.x, e.y - r * 1.6); ctx.lineTo(e.x + r, e.y); ctx.lineTo(e.x, e.y + r * 1.6); ctx.lineTo(e.x - r, e.y); ctx.closePath(); ctx.fill(); }
      ctx.restore();
    }
    this.guide.dessiner(ctx, this.L, this.H, this.temps, Math.max(128, this.H * 0.15));
    this.choix.dessiner(ctx, this.L, this.H);
  }
  /** Bandeau de l'objectif au-dessus du plateau : icônes de la commande ou jauge d'avancement. */
  dessinerObjectif(ctx: CanvasRenderingContext2D) {
    const { ox, oy } = this, h = 40, w = Math.min(this.cell * this.N - 126, 380), x = ox - 6, y = oy - 34 - h / 2;
    if (w < 120) return;
    const e = 1 + this.pulseObj * 0.08;
    ctx.save(); ctx.translate(x, y + h / 2); ctx.scale(e, e); ctx.translate(-x, -(y + h / 2));
    ctx.fillStyle = "rgba(40,20,10,0.72)"; arrondi(ctx, x, y, w, h, h / 2); ctx.fill();
    if (this.pulseObj > 0) { ctx.strokeStyle = `rgba(255,224,102,${this.pulseObj})`; ctx.lineWidth = 3; arrondi(ctx, x, y, w, h, h / 2); ctx.stroke(); }
    // les étoiles encore possibles, à droite du bandeau (elles tombent quand on dépasse les coups)
    if (this.niv !== 0) {
      const e = this.etoilesSelonCoups();
      for (let i = 0; i < 3; i++) texteContour(ctx, "★", x + w - 50 + i * 16, y + h / 2 + 1, 17, i < e ? "#FFD23F" : "rgba(255,255,255,0.25)");
    }
    const o = this.defi.obj, wObj = this.niv !== 0 ? w - 56 : w;
    if (o.type === "commande") {
      let cx = x + 18; texteContour(ctx, "🧺", cx, y + h / 2 + 1, 18, "#fff"); cx += 22;
      for (const [k, n] of o.items) {
        const f = Math.min(n, this.prog["k" + k] || 0);
        sprite(ctx, this.c.img(CHAINE[k]), cx + 13, y + h / 2, 30, 0, f >= n ? 0.55 : 1, false);
        texteContour(ctx, f >= n ? "✔" : `${f}/${n}`, cx + 40, y + h / 2 + 1, 15, f >= n ? "#9CF0A8" : "#FFE066", "left");
        cx += 78; if (cx > x + wObj - 40) break;
      }
    } else if (o.type === "fruit") {
      sprite(ctx, this.c.img(CHAINE[o.k]), x + 24, y + h / 2, 30, 0, 1, false);
      const a = this.avancement().k; const bx = x + 46, bw = wObj - 56;
      ctx.fillStyle = "rgba(255,255,255,0.18)"; arrondi(ctx, bx, y + h / 2 - 6, bw, 12, 6); ctx.fill();
      ctx.fillStyle = "#FFD23F"; arrondi(ctx, bx, y + h / 2 - 6, Math.max(12, bw * a), 12, 6); ctx.fill();
    } else {
      const a = this.avancement(); const ic = o.type === "galets" ? "🪨" : o.type === "dores" ? "✨" : o.type === "serie" ? "🔥" : o.type === "score" ? "⭐" : "🗓️";
      texteContour(ctx, ic, x + 20, y + h / 2 + 1, 18, "#fff");
      const t = o.type === "jour" ? `Plus gros : ${FRUITS[this.meilleur].nom}` : a.txt.split(" · ")[0];
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, wObj, h); ctx.clip();
      texteContour(ctx, t, x + 38, y + h / 2 + 1, 15, "#FFE066", "left"); ctx.restore();
    }
    ctx.restore();
  }
}

/** Galet de basalte gris, avec des fissures selon les coups déjà reçus. */
function galet(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, pv: number, dur: number) {
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.ellipse(x, y + s * 0.3, s * 0.42, s * 0.12, 0, 0, 7); ctx.fill();
  const g = ctx.createRadialGradient(x - s * 0.15, y - s * 0.18, s * 0.05, x, y, s * 0.5);
  g.addColorStop(0, "#8E8E96"); g.addColorStop(0.6, "#56565E"); g.addColorStop(1, "#34343A");
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, s * 0.44, s * 0.36, -0.15, 0, 7); ctx.fill();
  // petites bulles du basalte
  ctx.fillStyle = "rgba(20,20,24,0.45)";
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(x + Math.cos(i * 2.1) * s * 0.22, y + Math.sin(i * 1.7) * s * 0.17, s * 0.025 + (i % 2) * s * 0.012, 0, 7); ctx.fill(); }
  const fissures = dur - pv;
  ctx.strokeStyle = "rgba(255,230,180,0.75)"; ctx.lineWidth = 2;
  for (let i = 0; i < fissures; i++) {
    const a = -0.6 + i * 1.9; ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * s * 0.18, y + Math.sin(a) * s * 0.14); ctx.lineTo(x + Math.cos(a + 0.4) * s * 0.34, y + Math.sin(a + 0.4) * s * 0.26); ctx.stroke();
  }
  if (dur > 1) texteContour(ctx, String(pv), x + s * 0.32, y - s * 0.3, 14, "#FFE9B5");
  ctx.restore();
}

/** Place de la grille à l'écran (sert au jeu et au décor, qui garde ses étals visibles autour du plateau). */
function grille(L: number, H: number, N = 4) {
  const m = marge(L, H), haut = Math.max(170, H * 0.22), bas = Math.max(118, H * 0.15);
  const cell = Math.min((L - m * 2) / N, (H - haut - bas) / N, N >= 5 ? 104 : 124);
  return { cell, ox: (L - cell * N) / 2, oy: haut + (H - haut - bas - cell * N) / 2 };
}

const def: DefJeu = {
  id: "2048-pei", titre: "2048 péi", accroche: "30 défis au marché : fais glisser les fruits, remplis les commandes, casse les galets, du goyavier jusqu'au coco.",
  regles: [], niveaux: DEFIS.length, theme: THEMES.coucher, visuels: "photos",
  images: { "letchi-precieux": "/visuels/letchi-precieux.webp" },
  modes: {
    trankil: ["Glisse le doigt : tous les fruits partent dans ce sens. Deux pareils fusionnent.", "Chaque défi a son objectif ; moins de coups = plus d'étoiles.", "Bouton Retour pour annuler un coup. Touche les letchis précieux pour les gagner."],
    probleme: ["Tous les 8 coups, la marée pousse tout vers le haut : prépare-toi.", "Pas de retour, et le défi s'arrête si tu dépasses les coups de la 1re étoile.", "Fruit doré : fusionne-le avant la fin de son compteur, points ×3."],
  },
  objectif: (n) => texteObjectif(n),
  grilleDuJour: true,
  letchis: true,
  decor: { lieu: "bazar", heure: "jour", zone: (L, H) => { const g = grille(L, H); return { x: g.ox - 10, y: g.oy - 10, w: g.cell * 4 + 20, h: g.cell * 4 + 20 }; } }, themeFx: "fruits",
  creer: (c, niveau) => new DeuxMille(c, niveau),
};
export default def;
