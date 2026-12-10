// 2048 péi (refonte KwFX v4.1) : on fait glisser les fruits ; deux fruits identiques fusionnent en un plus gros.
// Inventions péi : la marée du lagon pousse tout vers le haut quand elle est pleine, et le van à vanner emporte les deux plus petits fruits.
import { couleurDe, photo } from "../commun/photos";
import { type Contexte, type DefJeu, type Jeu, type Progression, THEMES, sprite, arrondi, texteContour } from "../commun/moteur2d";
import { CHAINE } from "./fusion-pei";
import { Combo, Choix, Pouvoir, Guide, CielPei, plateau, bouton, dansBtn, marge, type Btn } from "../commun/outils-pei";

import { jourReunion } from "../../jour";
import { chargerKwPerf, kwPerfPret, type KwPerf } from "../commun/kwperf";
import { cadencePrecieux } from "../commun/cadence-precieux";

type Plaisir = { papillons: (g: CanvasRenderingContext2D, t: number, z: { x: number; y: number; l: number; h: number }, n?: number) => void; ombresNuages: (g: CanvasRenderingContext2D, t: number, L: number, H: number, n?: number) => void };
const plaisirPret = () => (typeof window === "undefined" ? null : ((window as unknown as { KwFX_PLAISIR?: Plaisir }).KwFX_PLAISIR ?? null));
if (typeof window !== "undefined" && !plaisirPret()) { const s = document.createElement("script"); s.src = "/jeux-3d/commun/kwelafe-fx-plaisir.js?v=1"; s.async = true; document.head.appendChild(s); }   // KwFX Plaisir : décor vivant (papillons, ombres de nuages)
void chargerKwPerf();   // KwFX Perf : pas de temps fixe (le jeu se passe de lui s'il ne vient pas)

// ---------------------------------------------------------------- niveaux : 30 chapitres de 5 niveaux (150 niveaux, 9 déc. 2026)
// cible = rang du fruit à faire pousser (CHAINE) ; en mode problèm : nombre de coups limité et marée.
type Chapitre = { nom: string; emoji: string; N: number; rocs: number[]; cible: number[]; nuit: number; meteos: (string | null)[] };
const CHAPITRES: Chapitre[] = [
  { nom: "Premiers fruits", emoji: "🍈", N: 4, rocs: [0, 0, 0, 0, 0], cible: [3, 3, 3, 4, 4], nuit: 0, meteos: [null, "alize"] },
  { nom: "Grand plateau", emoji: "🧺", N: 5, rocs: [0, 0, 0, 0, 0], cible: [4, 4, 5, 5, 6], nuit: 0.05, meteos: [null, "alize", "pluie"] },
  { nom: "Pierres du volcan", emoji: "🌋", N: 4, rocs: [1, 1, 1, 2, 2], cible: [4, 4, 5, 5, 5], nuit: 0.3, meteos: [null, "ventFort", "alize"] },
  { nom: "Jour de marché", emoji: "🛒", N: 5, rocs: [1, 1, 2, 2, 3], cible: [5, 6, 6, 6, 7], nuit: 0.1, meteos: [null, "pluie", "alize"] },
  { nom: "Après la pluie", emoji: "🌧️", N: 4, rocs: [1, 1, 2, 2, 2], cible: [6, 6, 6, 7, 7], nuit: 0.55, meteos: ["pluie", "orage", null] },
  { nom: "Maîtres du bazar", emoji: "🏆", N: 5, rocs: [2, 2, 3, 3, 4], cible: [7, 7, 8, 8, 8], nuit: 0.85, meteos: ["orage", "ventFort", "pluie"] },
];
// Chapitres 7 à 30 : des lieux de La Réunion ; le plateau alterne 4×4 et 5×5, les pierres et le but montent doucement (le but reste atteignable).
const LIEUX: [string, string][] = [["Marché de Saint-Pierre", "🛍️"], ["Cap Méchant", "🌊"], ["Piton des Neiges", "⛰️"], ["Cirque de Salazie", "💧"], ["Forêt de Bélouve", "🌳"], ["Pointe du Diable", "🪨"], ["Lagon de l'Hermitage", "🐠"], ["Route des Laves", "🛣️"], ["Plaine des Cafres", "🐄"], ["Trou de Fer", "🏞️"], ["Mafate", "🥾"], ["Takamaka", "🌧️"], ["Saint-Leu au soleil", "☀️"], ["Ravine Saint-Gilles", "🏄"], ["Anse des Cascades", "🌴"], ["Grand Brûlé", "🔥"], ["Bras-Panon", "🌶️"], ["Salazie en fleurs", "🌸"], ["Maïdo au matin", "🌅"], ["Sentier du volcan", "🥾"], ["Vanille de Bourbon", "🌿"], ["Fête du letchi", "🎉"], ["Cirque de Cilaos", "🍷"], ["Maîtres du bazar II", "👑"]];
const METEOS_CH: (string | null)[][] = [[null, "alize"], ["alize", "pluie", null], ["ventFort", "alize", null], ["pluie", "orage", null], ["orage", "ventFort", "pluie"]];
for (let k = 0; k < LIEUX.length; k++) {
  const f = k / (LIEUX.length - 1), grand = k % 2 === 0, dur = Math.round(f);
  const b5 = 6 + Math.round(f * 2), b4 = 5 + Math.round(f);
  CHAPITRES.push(grand
    ? { nom: LIEUX[k][0], emoji: LIEUX[k][1], N: 5, rocs: [1, 2, 2, 3, 3].map((v) => Math.min(3, v + dur)), cible: [b5, b5, b5 + 1, b5 + 1, b5 + 1].map((v) => Math.min(8, v)), nuit: ((k * 7) % 10) / 12, meteos: METEOS_CH[k % 5] }
    : { nom: LIEUX[k][0], emoji: LIEUX[k][1], N: 4, rocs: [0, 1, 1, 2, 2], cible: [b4, b4, b4, b4 + 1, b4 + 1].map((v) => Math.min(7, v)), nuit: ((k * 7) % 10) / 12, meteos: METEOS_CH[k % 5] });
}
const NIVEAUX = CHAPITRES.length * 5;
function config(n: number) {
  const niv = Math.max(1, Math.min(NIVEAUX, n)), ch = Math.floor((niv - 1) / 5), i = (niv - 1) % 5, C = CHAPITRES[ch];
  return { niv, ch, C, N: C.N, rocs: C.rocs[i], cible: C.cible[i], limite: Math.ceil(Math.pow(2, C.cible[i]) * 1.6 + 12) };
}
const VENT: Record<string, number> = { alize: 0.3, pluie: 0.5, ventFort: 0.8, orage: 0.9, cyclone: 1 };
const COUVERT: Record<string, number> = { pluie: 0.6, orage: 0.9, cyclone: 1 };
const ANNONCE: Record<string, string> = { alize: "L'alizé se lève", pluie: "La pluie arrive", orage: "L'orage gronde", ventFort: "Coup de vent !", cyclone: "Le cyclone approche !" };

// ---------------------------------------------------------------- progression : défi du jour, album des fruits, jours de suite
// Que des cadeaux : jamais de reproche. Une série ne se perd pas pour 2 jours d'oubli.
const CLE = "deuxmille_v2";
type Sauvegarde = { fruits: number[]; serie: number; dernier: string; jour: { date: string; fait: boolean } | null };
let save: Sauvegarde = { fruits: [], serie: 0, dernier: "", jour: null };
function charger() { try { const v = JSON.parse(localStorage.getItem(CLE) || "null"); if (v && typeof v === "object") save = { ...save, ...v, fruits: Array.isArray(v.fruits) ? v.fruits : [] }; } catch { /* rien */ } }
function sauver() { try { localStorage.setItem(CLE, JSON.stringify(save)); } catch { /* rien */ } }
if (typeof window !== "undefined") charger();
const jourNum = (d: string) => Math.floor(Date.parse(d + "T00:00:00Z") / 86400e3);
/** Le défi du jour : le même niveau pour tout le monde ce jour-là. */
const niveauDuJour = () => (jourNum(jourReunion()) % NIVEAUX) + 1;
const jourFait = () => { const j = jourReunion(); return !!save.jour && save.jour.date === j && save.jour.fait; };
const serieVivante = () => (save.dernier && jourNum(jourReunion()) - jourNum(save.dernier) <= 3 ? save.serie : 0);
function validerJour(): number {
  const auj = jourReunion(), ecart = save.dernier ? jourNum(auj) - jourNum(save.dernier) : 99;
  save.serie = ecart <= 3 ? save.serie + 1 : 1; save.dernier = auj; save.jour = { date: auj, fait: true }; sauver();
  return save.serie;
}
function ajouterFruit(k: number): boolean { if (save.fruits.includes(k)) return false; save.fruits.push(k); sauver(); return true; }
const nomFruit = (k: number) => photo(CHAINE[k])?.nom || CHAINE[k];
const FAIT_FRUIT: Record<number, string> = {
  0: "Appelé « goyavier de Chine », il vient en réalité du Brésil.",
  1: "Le letchi a été introduit à Bourbon en 1764 par Charpentier de Cossigny.",
  2: "La saison du longani se termine vers juin, quand le tangor arrive sur les étals.",
  3: "Le tangor est un proche cousin de la mandarine : il prend la relève du longani sur les étals.",
  6: "On compte une cinquantaine de variétés de mangues à La Réunion : José, Cogshall, Carotte, Auguste…",
};
const progression: Progression = {
  monnaie: () => { const n = serieVivante(); return n > 0 ? `🌋 ${n} jour${n > 1 ? "s" : ""} de suite` : "🌋 un nouveau départ"; },
  defi: () => { const n = niveauDuJour(); return jourFait() ? "Défi du jour réussi. À demain pour le suivant !" : `Défi du jour : niveau ${n}, « ${config(n).C.nom} » · +100 points`; },
  boutique: () => [],
  acheter: () => false,
  nomCarnet: "Album des fruits",
  texteCarnet: (o, t) => `${o}/${t} fruits dans ton album. Chaque nouveau fruit que tu fais pousser s'y range.`,
  carnet: () => ({ titre: "Album des fruits", total: CHAINE.length, pages: CHAINE.map((_, k) => (save.fruits.includes(k) ? `${nomFruit(k)} : ${FAIT_FRUIT[k] || "tu as fait pousser ce fruit."}` : null)) }),
  niveauDuJour: () => ({ niveau: niveauDuJour(), fait: jourFait(), titre: config(niveauDuJour()).C.nom }),
};

type Tuile = { k: number; c: number; r: number; x: number; y: number; s: number; id: number; or: number };
type Photo = { score: number; tuiles: { k: number; c: number; r: number }[] };
const FONDS = ["#fff4dc", "#ffe0e0", "#fff2b0", "#ffd9a8", "#e6f5c8", "#ffc8c8", "#ffe39a", "#ffd0a0", "#fff0a0", "#d8f0c0", "#e8d8ff"];
const MAREE = 8;

class DeuxMille implements Jeu {
  L: number; H: number; N = 4; pb: boolean; niveau: number; cfg: ReturnType<typeof config>;
  rocs: [number, number][] = []; limite = 0;
  meteo: string | null = null; meteoDans = 6;
  tuiles: Tuile[] = []; score = 0; temps = 0; fini = false; ids = 0; coups = 0;
  depart: { x: number; y: number } | null = null;
  cell = 80; ox = 0; oy = 0;
  maree = MAREE; vague = 0; meilleur = 0; doublePoints = 0;
  avant: Photo | null = null;
  combo: Combo; choix: Choix; van: Pouvoir; guide: Guide; ciel: CielPei; choixFait = false; vanSaut = 0;
  btnRetour: Btn = { x: 0, y: 0, w: 0, h: 0 };
  // letchi précieux (KwFX) : rare, il flotte au-dessus du plateau quelques secondes ; on le touche pour le briser, 3 au plus par partie
  lt: { x: number; t: number; vie: number } | null = null; ltDans = 45; ltPris = 0;
  ltPartie = Date.now() + "-" + Math.floor(Math.random() * 1e6);
  P: KwPerf | null = kwPerfPret(); pas: { avancer: (dt: number) => number } | null = null;   // KwFX Perf : pas de temps fixe
  touche = (e: KeyboardEvent) => this.clavier(e);
  constructor(private c: Contexte, niveau = 1) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme";
    this.niveau = niveau; this.cfg = config(niveau); this.N = this.cfg.N; this.limite = this.pb ? this.cfg.limite : 0;
    this.combo = new Combo(c, 8); this.choix = new Choix(c); this.van = new Pouvoir(c, "🌾", "Van"); this.guide = new Guide(true); this.ciel = new CielPei(c);
    this.disposer(); this.poserRocs(); this.ajouter(); this.ajouter(); this.hud();
    if (typeof window !== "undefined") window.addEventListener("keydown", this.touche);
    this.guide.dire("glisse", "Glisse le doigt : tous les fruits partent dans ce sens. Deux pareils fusionnent.");
    if (this.rocs.length) this.guide.dire("roc", "Les pierres du volcan ne bougent pas : contourne-les.");
  }
  /** Pierres du volcan : cases bloquées, tirées au hasard au départ du niveau. */
  poserRocs() {
    while (this.rocs.length < this.cfg.rocs) {
      const c = Math.floor(this.c.rnd() * this.N), r = Math.floor(this.c.rnd() * this.N);
      if (!this.roc(c, r)) this.rocs.push([c, r]);
    }
  }
  roc(c: number, r: number) { return this.rocs.some((p) => p[0] === c && p[1] === r); }
  hud() {
    const id = CHAINE[this.cfg.cible], fruit = id.charAt(0).toUpperCase() + id.slice(1).replace(/-/g, " "), reste = this.limite ? this.limite - this.coups : 0;
    const infos = [`But : ${fruit}`, this.pb ? `Marée dans ${this.maree}` : "", this.limite ? `${Math.max(0, reste)} coups` : ""].filter(Boolean);
    this.c.hud({ score: this.score, info: infos.join(" · ") });
  }
  detruire() { if (typeof window !== "undefined") window.removeEventListener("keydown", this.touche); this.c.ciel({ meteo: null, vent: 0, couvert: 0 }); }
  /** Flèches du clavier (ordinateur) : même effet que glisser le doigt. */
  clavier(e: KeyboardEvent) {
    const sens: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const d = sens[e.key];
    if (!d || this.fini || this.choix.ouvert) return;
    e.preventDefault(); this.jouer(d[0], d[1]);
  }
  disposer() {
    const m = marge(this.L, this.H), g = grille(this.L, this.H, this.N);
    this.cell = g.cell; this.ox = g.ox; this.oy = g.oy;
    this.btnRetour = { x: Math.max(m + 4, this.ox), y: this.oy + this.cell * this.N + 22, w: 132, h: 56 };
  }
  redim(L: number, H: number) { this.L = L; this.H = H; this.disposer(); }
  a(c: number, r: number) { return this.tuiles.find((t) => t.k >= 0 && t.c === c && t.r === r); }
  centre(t: { c: number; r: number }) { return { x: this.ox + (t.c + 0.5) * this.cell, y: this.oy + (t.r + 0.5) * this.cell }; }
  ajouter() {
    const libres: [number, number][] = [];
    for (let c = 0; c < this.N; c++) for (let r = 0; r < this.N; r++) if (!this.a(c, r) && !this.roc(c, r)) libres.push([c, r]);
    if (!libres.length) return;
    const [c, r] = libres[Math.floor(this.c.rnd() * libres.length)];
    const or = this.pb && this.coups > 4 && this.c.rnd() < 0.12 ? 6 : 0;
    this.tuiles.push({ k: this.c.rnd() < 0.85 ? 0 : 1, c, r, x: c, y: r, s: 0, id: this.ids++, or });
    if (or) { const p = this.centre({ c, r }); this.c.kw.joue("poussiereOr", p.x, p.y, { intensite: 0.5 }); }
  }
  photo(): Photo { return { score: this.score, tuiles: this.tuiles.filter((t) => t.k >= 0).map((t) => ({ k: t.k, c: t.c, r: t.r })) }; }
  instantane() { return this.fini ? null : { v: 3, rocs: this.rocs, ...this.photo(), maree: this.maree, coups: this.coups, ltPris: this.ltPris, ltPartie: this.ltPartie }; }
  restaurer(e: unknown) {
    const d = e as Photo & { rocs?: [number, number][]; v?: number; maree?: number; coups?: number; ltPris?: number; ltPartie?: string };
    if (!d || !Array.isArray(d.tuiles)) return;
    this.score = d.score || 0; this.maree = d.maree || MAREE; this.coups = d.coups || 0;
    if (Array.isArray(d.rocs)) this.rocs = d.rocs.map((p) => [p[0], p[1]] as [number, number]);
    if (typeof d.ltPris === "number") this.ltPris = Math.min(3, d.ltPris);
    if (typeof d.ltPartie === "string") this.ltPartie = d.ltPartie;
    this.tuiles = d.tuiles.map((t) => ({ k: t.k, c: t.c, r: t.r, x: t.c, y: t.r, s: 1, id: this.ids++, or: 0 }));
    this.meilleur = Math.max(0, ...this.tuiles.map((t) => t.k)); this.hud();
  }
  down(x: number, y: number) {
    if (!this.fini) this.c.kw.ev("clic", x, y);   // chaque toucher est signalé à KwFX (réponse visible et sonore)
    if (this.fini || this.choix.down(x, y, this.L, this.H)) return;
    if (this.van.down(x, y, this.L, this.H)) { this.vanner(); return; }
    if (this.lt && Math.hypot(x - this.lt.x, y - this.ltY()) < 48) { this.casserLetchi(); return; }
    if (!this.pb && this.avant && dansBtn(x, y, this.btnRetour)) { this.restaurer(this.avant); this.avant = null; this.c.kw.ev("clic", x, y); return; }
    this.depart = { x, y };
  }
  up(x: number, y: number) {
    if (!this.depart || this.fini) return;
    const dx = x - this.depart.x, dy = y - this.depart.y; this.depart = null;
    if (Math.hypot(dx, dy) < 22) return;
    if (Math.abs(dx) > Math.abs(dy)) this.jouer(Math.sign(dx), 0); else this.jouer(0, Math.sign(dy));
  }
  /** Un coup : tout glisse dans le sens choisi (doigt ou clavier). */
  jouer(dc: number, dr: number) {
    const p = this.photo();
    const bouge = this.glisser(dc, dr);
    if (!bouge) { this.c.fx.secouer(0.1); this.c.kw.son("clic"); return; }   // rien ne bouge dans ce sens : petite secousse douce, le geste reçoit quand même une réponse
    this.avant = p; this.coups++; this.guide.fait(); this.ajouter();
    for (const t of this.tuiles) if (t.or > 0 && --t.or === 0) { const q = this.centre(t); this.c.fx.texte("Le doré s'éteint", q.x, q.y, "#fff", 14); }
    if (this.doublePoints > 0) this.doublePoints--;
    if (this.pb && --this.maree <= 0) this.monterMaree();
    this.hud(); this.verifier();
  }
  ltY() { return Math.max(64, this.oy - 74) + Math.sin((this.lt?.t ?? 0) * 2.4) * 7; }
  /** Le letchi précieux est touché : il se brise et ses éclats s'envolent vers le total de letchis. */
  casserLetchi() {
    const l = this.lt; if (!l) return;
    const x = l.x, y = this.ltY(); this.lt = null; this.ltPris++;
    this.c.kw.ev("letchi", x, y, { n: 1 });
    this.c.kw.joue("poussiereOr", x, y, { intensite: 1 }); this.c.kw.eclat(x, y, "#FF7AA8", 140, 520);
    this.c.kw.banniere("Letchi précieux !", 1);
    this.c.fx.gerbe(x, y, "#ff8ab4", 26, 300, 1); this.c.fx.etoiles(x, y, 18); this.c.fx.secouer(0.2);
    this.c.fx.texte("+40", x, y - 44, "#ffe0ec", 26);
    this.c.sons.piece(); this.score += 40; this.hud();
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
    const vivants = this.tuiles.filter((t) => t.k >= 0).sort((a, b) => a.k - b.k);
    if (vivants.length <= 2) return;
    this.vanSaut = 1;
    for (const t of vivants.slice(0, 2)) { const p = this.centre(t); this.c.kw.joue("vannagePei", p.x, p.y, { intensite: 0.8 }); t.k = -1; t.s = 0; }
    this.c.kw.son("van"); this.c.kw.onoma("FIOUu !!!", this.L / 2, this.oy + this.cell * 2, 0.7);
  }
  glisser(dc: number, dr: number): boolean {
    let bouge = false, fusions = 0; const fusionnees = new Set<number>();
    const ordre = this.tuiles.filter((t) => t.k >= 0).sort((a, b) => (dc ? (b.c - a.c) * dc : (b.r - a.r) * dr));
    for (const t of ordre) {
      let c = t.c, r = t.r;
      for (;;) {
        const nc = c + dc, nr = r + dr;
        if (nc < 0 || nr < 0 || nc >= this.N || nr >= this.N) break;
        if (this.roc(nc, nr)) break;
        const o = this.a(nc, nr);
        if (!o) { c = nc; r = nr; continue; }
        if (o.k === t.k && !fusionnees.has(o.id) && o.k < CHAINE.length - 1) {
          const dore = o.or > 0 || t.or > 0;
          o.k++; o.s = 1.35; o.or = 0; fusionnees.add(o.id); t.k = -1; t.c = nc; t.r = nr; fusions++;
          const p = this.centre(o), base = Math.pow(2, o.k + 1) * (dore ? 3 : 1) * (this.doublePoints > 0 ? 2 : 1);
          this.score += this.combo.bon(p.x, p.y, base, couleurDe(CHAINE[o.k]));
          if (dore) { this.c.kw.ev("pepite", p.x, p.y); this.c.fx.texte("Fruit doré ×3", p.x, p.y - 44, "#FFD23F", 20); }
          this.van.ajouter(0.1); this.c.kw.son("plop"); this.c.kw.ev("bonne", p.x, p.y);
          if (o.k > this.meilleur) this.grandir(o);
          bouge = true;
        }
        break;
      }
      if (t.k >= 0 && (c !== t.c || r !== t.r)) { t.c = c; t.r = r; bouge = true; }
    }
    if (!fusions && bouge) this.combo.n = 0;
    if (fusions >= 2) { this.c.kw.ev("combo", this.L / 2, this.oy + this.cell * 2, { n: fusions }); this.c.kw.ev("coupe", this.L / 2, this.oy + this.cell * 2); }
    return bouge;
  }
  grandir(o: Tuile) {
    this.meilleur = o.k; const p = this.centre(o);
    if (ajouterFruit(o.k)) { this.c.kw.ev("trouve", p.x, p.y); this.c.fx.texte("Nouveau dans l'album", p.x, p.y - 44, "#fff", 16); }
    if (o.k >= 4) { this.c.kw.ev("niveau", p.x, p.y); this.c.kw.onoma(o.k >= 7 ? "OTÉ !" : "POKk !", p.x, p.y, 0.8); }
    if (o.k === 6 && !this.choixFait) {
      this.choixFait = true;
      this.choix.proposer([{ id: "van", ic: "🌾", nom: "Van chargé", txt: "Emporte tout de suite les deux plus petits fruits." }, { id: "double", ic: "✖️", nom: "Points doublés", txt: "Tes 10 prochains coups comptent double." }],
        (id) => { if (id === "van") this.van.ajouter(1); else this.doublePoints = 10; });
    }
  }
  bloque() {
    for (let c = 0; c < this.N; c++) for (let r = 0; r < this.N; r++) {
      if (this.roc(c, r)) continue;
      const t = this.a(c, r); if (!t) return false;
      const d = this.a(c + 1, r), b = this.a(c, r + 1);
      if ((d && d.k === t.k) || (b && b.k === t.k)) return false;
    }
    return true;
  }
  verifier() {
    if (this.meilleur >= this.cfg.cible) return this.finir(true);
    if (this.limite && this.coups >= this.limite) { this.c.fx.texte("Plus de coups…", this.L / 2, this.oy - 20, "#fff", 20); return this.finir(false); }
    if (!this.bloque()) return;
    if (!this.pb || this.van.pret) { this.van.charge = 0; this.vanner(); this.c.fx.texte(this.pb ? "Le van te sauve !" : "Un coup de van pour t'aider", this.L / 2, this.oy - 20, "#fff", 20); return; }
    this.finir(false);
  }
  finir(gagne: boolean) {
    this.fini = true; this.lt = null; this.c.ciel({ meteo: null, vent: 0, couvert: 0 });
    // étoiles : moins on joue de coups pour le fruit demandé, plus il y en a
    const ratio = this.coups / Math.pow(2, this.cfg.cible), e = ratio <= 1.15 ? 3 : ratio <= 1.4 ? 2 : 1;
    const lignes = [`Plus gros fruit : ${nomFruit(this.meilleur)} · ${this.coups} coups`];
    // album des fruits
    const neufs: string[] = [];
    for (let k = 0; k <= this.meilleur; k++) if (ajouterFruit(k)) neufs.push(nomFruit(k));
    if (neufs.length) lignes.push(`📖 Nouveau dans l'album des fruits : ${neufs.slice(-2).join(", ")}${neufs.length > 2 ? "…" : ""}`);
    // défi du jour et jours de suite
    if (gagne && this.niveau === niveauDuJour() && !jourFait()) {
      const n = validerJour(); this.score += 100;
      lignes.push(`Défi du jour réussi ! +100 · ${n} jour${n > 1 ? "s" : ""} de suite`);
    }
    if (this.ltPris) lignes.push(`💎 ${this.ltPris} letchi${this.ltPris > 1 ? "s" : ""} précieux brisé${this.ltPris > 1 ? "s" : ""}`);
    if (!gagne) lignes.push(this.limite && this.coups >= this.limite ? "Tu n'as plus de coups : retente, tu y es presque." : "Le plateau est plein : retente, le van t'aidera.");
    setTimeout(() => this.c.fin({ gagne, score: this.score, etoiles: gagne ? e : 0, lignes, extra: { ltPartie: this.ltPartie, ltPrecieux: Math.min(3, this.ltPris) } }), 600);
  }
  /** Temps qu'il fait : il change tout seul selon le chapitre (alizé, pluie, coup de vent, orage, cyclone au dernier niveau). */
  meteoMaj(dt: number) {
    if (this.fini || (this.meteoDans -= dt) > 0) return;
    const liste = this.niveau === NIVEAUX ? ["cyclone", "orage", null] : this.cfg.C.meteos;
    const m = liste[Math.floor(this.c.rnd() * liste.length)];
    this.meteo = m; this.meteoDans = m ? 14 + this.c.rnd() * 12 : 9 + this.c.rnd() * 9;
    this.c.ciel({ meteo: m, force: m === "cyclone" ? 1 : 0.65, vent: m ? VENT[m] : 0, couvert: m ? COUVERT[m] || 0 : 0 });
    if (m) this.c.kw.banniere(ANNONCE[m], 0.6);
  }
  maj(dt: number) {
    if (!this.P) this.P = kwPerfPret();
    if (this.P && !this.pas) this.pas = this.P.pasFixe({ pas: 1 / 60, maxPas: 6, maj: (d) => this.avance(d) });
    if (this.pas) this.pas.avancer(dt); else this.avance(dt);
  }
  avance(dt: number) {
    this.choix.maj(dt); if (this.choix.ouvert) return;
    this.meteoMaj(dt);
    if (this.lt) {
      this.lt.t += dt; this.lt.vie -= dt;
      if (Math.random() < dt * 14) this.c.kw.eclat(this.lt.x, this.ltY(), "#FF9CC0", 30, 120);
      if (this.lt.vie <= 0) { this.c.kw.joue("poussiereOr", this.lt.x, this.ltY(), { intensite: 0.4 }); this.lt = null; this.ltDans = 70 + this.c.rnd() * 40; }
    } else if (!this.fini && this.coups >= 12 && this.ltPris < 3 && (this.ltDans -= dt) <= 0 && cadencePrecieux.demander()) {
      this.lt = { x: this.ox + this.cell * this.N * (0.2 + this.c.rnd() * 0.6), t: 0, vie: 9 };
      this.c.kw.joue("poussiereOr", this.lt.x, this.ltY(), { intensite: 0.7 }); this.c.kw.banniere("Un letchi précieux !", 0.9);
    }
    this.temps += dt; if (!this.fini) this.ciel.maj(dt); this.combo.maj(dt); this.van.maj(dt); this.vague = Math.max(0, this.vague - dt * 1.2); this.vanSaut = Math.max(0, this.vanSaut - dt * 2);
    for (const t of this.tuiles) { const v = Math.min(1, dt * 16); t.x += (t.c - t.x) * v; t.y += (t.r - t.y) * v; t.s += ((t.k < 0 ? 0 : 1) - t.s) * Math.min(1, dt * 10); }
    this.tuiles = this.tuiles.filter((t) => t.k >= 0 || (Math.abs(t.x - t.c) + Math.abs(t.y - t.r) > 0.05 && t.s > 0.05));
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { cell, ox, oy, N } = this, T = cell * N;
    const PL = plaisirPret();
    if (PL) { try { PL.papillons(ctx, this.temps, { x: 0, y: this.H * 0.12, l: this.L, h: this.H * 0.55 }, 4); } catch { /* rien */ } }
    plateau(ctx, ox - 10, oy - 10, T + 20, T + 20);
    for (let c = 0; c < N; c++) for (let r = 0; r < N; r++) { ctx.fillStyle = "rgba(122,74,42,0.14)"; arrondi(ctx, ox + c * cell + 4, oy + r * cell + 4, cell - 8, cell - 8, 12); ctx.fill(); }
    // pierres du volcan : cases bloquées
    for (const [c, r] of this.rocs) {
      const x = ox + (c + 0.5) * cell, y = oy + (r + 0.5) * cell, w = cell - 8;
      ctx.fillStyle = "#5b4a44"; arrondi(ctx, x - w / 2, y - w / 2, w, w, 14); ctx.fill();
      ctx.fillStyle = "#3b2f2b"; ctx.beginPath(); ctx.ellipse(x - w * 0.12, y + w * 0.12, w * 0.3, w * 0.2, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.14)"; ctx.beginPath(); ctx.ellipse(x - w * 0.18, y - w * 0.2, w * 0.2, w * 0.1, -0.3, 0, Math.PI * 2); ctx.fill();
    }
    // la marée monte dans le plateau
    if (this.pb) {
      const k = 1 - this.maree / MAREE, hh = T * (0.06 + k * 0.3) + this.vague * T * 0.5;
      ctx.save(); arrondi(ctx, ox - 10, oy - 10, T + 20, T + 20, 22); ctx.clip();
      ctx.fillStyle = `rgba(31,163,196,${0.28 + this.vague * 0.3})`; ctx.beginPath(); ctx.moveTo(ox - 10, oy + T + 10);
      for (let x = ox - 10; x <= ox + T + 10; x += 10) ctx.lineTo(x, oy + T + 10 - hh + Math.sin(x * 0.05 + this.temps * 3) * 5);
      ctx.lineTo(ox + T + 10, oy + T + 10); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    for (const t of this.tuiles.slice().sort((a, b) => a.k - b.k)) {
      const k = Math.max(0, t.k), x = ox + (t.x + 0.5) * cell, y = oy + (t.y + 0.5) * cell, s = (cell - 8) * Math.max(0, t.s);
      if (s < 2) continue;
      ctx.fillStyle = FONDS[k % FONDS.length]; arrondi(ctx, x - s / 2, y - s / 2, s, s, 12); ctx.fill();
      if (t.or > 0) { ctx.strokeStyle = `rgba(255,196,0,${0.6 + Math.sin(this.temps * 6) * 0.4})`; ctx.lineWidth = 5; arrondi(ctx, x - s / 2, y - s / 2, s, s, 12); ctx.stroke(); texteContour(ctx, String(t.or), x + s * 0.34, y - s * 0.34, 15, "#FFD23F"); }
      sprite(ctx, this.c.img(CHAINE[k]), x, y - s * 0.04, s * 0.78, 0, 1, false);
    }
    if (this.lt && !this.fini) {
      const x = this.lt.x, y = this.ltY(), clig = this.lt.vie < 2.5 ? 0.55 + 0.45 * Math.sin(this.lt.t * 16) : 1;
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = clig;
      const hg = ctx.createRadialGradient(x, y, 4, x, y, 58 + Math.sin(this.lt.t * 7) * 7); hg.addColorStop(0, "rgba(255,130,175,0.65)"); hg.addColorStop(1, "rgba(255,60,120,0)");
      ctx.fillStyle = hg; ctx.fillRect(x - 70, y - 70, 140, 140);
      for (let i = 0; i < 4; i++) { const a = this.lt.t * 2.2 + i * 1.57; ctx.fillStyle = "#fff0f6"; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 36, y + Math.sin(a) * 30, 2.6, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
      ctx.save(); ctx.globalAlpha = clig; sprite(ctx, this.c.img("precieux"), x, y, 62, Math.sin(this.lt.t * 3) * 0.2); ctx.restore();
    }
    this.combo.dessiner(ctx, this.L / 2, oy - 34);
    if (this.doublePoints > 0) texteContour(ctx, `Points ×2 : ${this.doublePoints} coups`, this.L / 2, oy + T + 26, 15, "#FFE066");
    if (!this.pb) bouton(ctx, this.btnRetour, "↩ Retour", "#7A4A2A", 0, !!this.avant);
    this.van.dessiner(ctx, this.L, this.H, this.temps);
    { const b = this.btnRetour, x0 = b.x + b.w + 10, x1 = this.ox + this.cell * this.N; this.ciel.dessiner(ctx, (x0 + x1) / 2, b.y + b.h / 2, x1 - x0); }
    // bulle d'aide : seulement s'il y a de la place entre la pastille d'infos (en haut) et le plateau
    const espace = oy - 12 - 126;
    if (espace >= 90) this.guide.dessiner(ctx, this.L, this.H, this.temps, 126 + (espace - 90) / 2);
    this.choix.dessiner(ctx, this.L, this.H);
  }
}

/** Place de la grille à l'écran (sert au jeu et au décor, qui garde ses étals visibles autour du plateau). */
function grille(L: number, H: number, N = 4) {
  const m = marge(L, H), paysage = L > H * 1.2, haut = paysage ? 134 : Math.max(150, H * 0.2), bas = paysage ? 84 : Math.max(110, H * 0.15);
  const T = Math.min(L - m * 2, H - haut - bas, 124 * 4);   // le plateau garde la même taille en 4×4 et en 5×5
  return { cell: T / N, ox: (L - T) / 2, oy: haut + (H - haut - bas - T) / 2 };
}

const def: DefJeu = {
  id: "2048-pei", titre: "2048 péi", accroche: "Fais glisser les fruits : deux pareils fusionnent. 150 niveaux, un défi par jour.",
  regles: [], niveaux: NIVEAUX, theme: THEMES.coucher, visuels: "photos",
  modes: {
    trankil: ["Glisse le doigt : tous les fruits partent dans ce sens. Deux pareils fusionnent.", "Chaque niveau te demande de faire pousser un fruit précis. Des pierres du volcan bloquent parfois des cases.", "Bouton Retour pour annuler un coup. Si tu es coincé, le van t'aide. Un letchi précieux flotte parfois : touche-le."],
    probleme: ["Tu as un nombre de coups limité, et tous les 8 coups la marée pousse tout vers le haut : prépare-toi.", "Fusionne un fruit doré avant la fin de son compteur : points ×3.", "Charge le van avec tes fusions : il emporte les deux plus petits fruits.", "Un letchi précieux flotte parfois au-dessus du plateau : touche-le avant qu'il disparaisse."],
  },
  groupes: CHAPITRES.map((c, i) => ({ nom: c.nom, emoji: c.emoji, debut: i * 5 + 1, fin: i * 5 + 5 })),
  /** Plus on avance, plus le ciel tombe vers le soir ; le temps change ensuite tout seul (alizé, pluie, orage…). */
  nuit: (mode, niveau) => Math.min(mode === "probleme" ? 1 : 0.5, config(niveau).C.nuit),
  decor: { lieu: "bazar", heure: "jour", zone: (L, H) => { const g = grille(L, H); return { x: g.ox - 10, y: g.oy - 10, w: g.cell * 4 + 20, h: g.cell * 4 + 20 }; } }, themeFx: "fruits",
  images: { precieux: "/visuels/letchi-precieux.webp" },
  creer: (c, n) => new DeuxMille(c, n),
  iakwfx: true, echoToucher: true,
  progression,
};
export default def;
