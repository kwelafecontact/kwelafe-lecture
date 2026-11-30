// Le cari parfait (refonte KwFX v4.1) : un vrai cari au feu de bois, un geste par étape.
// On choisit les ingrédients du panier, puis on remet les étapes dans l'ordre et on les fait avec le doigt :
// verser, couper, piler au kalou, remuer, laisser mijoter. Le feu chauffe : trop fort, « i atash » !
// Mode trankil : le feu pardonne, aucune faute n'arrête la partie. Mode probleme : le feu chauffe pour de vrai.
import { type Contexte, type DefJeu, type Jeu, type Progression, THEMES, melanger, sprite, texteContour, arrondi } from "../commun/moteur2d";
import { dessinerTuile, dansTuile, paragraphe, type Tuile } from "../commun/texte";
import { Combo, Guide, marge, plateau } from "../commun/outils-pei";
import D from "../serie2/donnees";

// ---------------------------------------------------------------- recettes
type Recette = (typeof D.recettes)[number];
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Ordre des niveaux : du plus simple au plat de fête
const ORDRE = ["Dori blan", "Rougay tomat", "Rougay sosis", "Grain lantiy", "Kari poulé", "Achar légim", "Rougay morï", "Boukané brinzèl", "Samousa", "Kari zourit", "Bonbon piman", "Gato patat", "Kari bishik"];
const RECETTES: Recette[] = ORDRE.map((n) => D.recettes.find((r) => r.nom === n)).filter((r): r is Recette => !!r);
for (const r of D.recettes) if (!RECETTES.includes(r)) RECETTES.push(r);

// Étapes qui peuvent se faire dans n'importe quel ordre (la recette ne les impose pas)
const LIBRES: Record<string, number[][]> = { "Rougay tomat": [[2, 3]], "Achar légim": [[1, 2]], "Samousa": [[1, 2]] };

type Geste = "verser" | "taper" | "couper" | "remuer" | "patience";
function gesteDe(texte: string): Geste {
  const s = norm(texte);
  if (/au four/.test(s) || /^(laisser|quand|porter a ebullition|bien secher|faire (dessaler|tremper)|couvrir (et|le))/.test(s)) return /^porter/.test(s) ? "remuer" : "patience";
  if (/^(piler|laver et attendrir|former|plier|(les )?ecraser)/.test(s)) return "taper";
  if (/^(couper|hacher|effeuiller)/.test(s)) return "couper";
  if (/^(faire (revenir|dorer|frire|bouillir|cuire)|chauffer|preparer|melanger)/.test(s)) return "remuer";
  return "verser";
}
const FEU = /faire (revenir|dorer|frire|bouillir|cuire)|chauffer|porter a ebullition|laisser (cuire|mijoter|fondre)|couvrir et laisser|cuisant|au four/;

// Petits pictogrammes pour reconnaître les ingrédients d'un coup d'œil
const EMOJIS: [RegExp, string][] = [
  [/pommes? de terre/, "🥔"], [/patates? douces?/, "🍠"], [/huile/, "💧"], [/lait|creme/, "🥛"], [/sucre/, "🍬"], [/saucisse/, "🌭"], [/boucane/, "🥓"],
  [/poulet/, "🍗"], [/poulpe/, "🐙"], [/bichique|morue|poisson/, "🐟"], [/viande/, "🥩"], [/oignon|cive/, "🧅"], [/tomate|ketchup/, "🍅"], [/\bail\b/, "🧄"],
  [/thym/, "🌿"], [/piment|epice/, "🌶️"], [/safran|gingembre/, "🟡"], [/carotte/, "🥕"], [/chou\b/, "🥬"], [/haricot/, "🌱"], [/aubergine/, "🍆"], [/lentille|pois/, "🟤"],
  [/\briz\b/, "🍚"], [/farine/, "🌾"], [/œuf|oeuf/, "🥚"], [/beurre/, "🟨"], [/vanille/, "🌼"], [/chocolat/, "🍫"], [/fromage/, "🧀"], [/pomme/, "🍎"],
  [/fraise|confiture/, "🍓"], [/banane/, "🍌"], [/miel/, "🍯"], [/feuilles? de pate/, "🥟"], [/pates/, "🍝"], [/cereale/, "🥣"], [/vinaigre/, "🍶"], [/\bsel\b/, "🧂"], [/\beau\b/, "💧"],
  [/chantilly/, "🍦"], [/legume/, "🥬"],
];
/** Pictogramme du premier ingrédient cité dans le texte. */
function emojiDe(texte: string): string {
  const n = norm(texte);
  let meilleur = "🥣", pos = Infinity;
  for (const [re, e] of EMOJIS) { const m = re.exec(n); if (m && m.index < pos) { pos = m.index; meilleur = e; } }
  return meilleur;
}

// Intrus : faciles au début, puis ce sont des ingrédients d'autres plats péi
const cle = (s: string) => norm(s).split(/\s+/).map((w) => w.replace(/s$/, "")).join(" ");
const COURANT = /huile|\bsel\b|\beau\b|\bail\b|oignon|thym|piment|gingembre|tomate|safran|epice|cive/;
const TOUS = Array.from(new Set(RECETTES.flatMap((r) => r.bons)));
function intrusDe(r: Recette, niveau: number, pb: boolean, rnd: () => number): string[] {
  const n = pb ? 4 : 3;
  let nPei = niveau <= 4 ? 0 : niveau <= 9 ? 2 : 3;
  if (pb) nPei = Math.min(n, nPei + 1);
  const bons = r.bons.map(cle);
  const pool = melanger(TOUS.filter((t) => { const k = cle(t); return !COURANT.test(norm(t)) && !bons.some((b) => b === k || b.includes(k) || k.includes(b)); }), rnd);
  const pei: string[] = [];
  for (const t of pool) { if (pei.length >= nPei) break; if (!pei.some((p) => cle(p) === cle(t))) pei.push(t); }
  const origine = melanger([...r.intrus], rnd).slice(0, n - pei.length);
  return [...origine, ...pei];
}

// ---------------------------------------------------------------- progression entre les parties
const CLE = "cariparfait_v1";
type Sauvegarde = { epices: number; amelio: { cuillere: number; eventail: number; kalou: number }; pages: number[]; defi: { date: string; k: number; fait: boolean } | null; jours?: { dernier: string; n: number } };
let save: Sauvegarde = { epices: 0, amelio: { cuillere: 0, eventail: 0, kalou: 0 }, pages: [], defi: null };
function charger() { try { const v = JSON.parse(localStorage.getItem(CLE) || "null"); if (v) save = { ...save, ...v, amelio: { ...save.amelio, ...(v.amelio || {}) }, pages: Array.isArray(v.pages) ? v.pages : [] }; } catch { /* rien */ } }
function sauver() { try { localStorage.setItem(CLE, JSON.stringify(save)); } catch { /* rien */ } }
if (typeof window !== "undefined") charger();
const AMELIOS = [
  { id: "cuillere", ic: "🥄", nom: "Cuillère en bois", txt: "Remuer calme le feu plus vite.", prix: [6, 14] },
  { id: "eventail", ic: "🍃", nom: "Éventail en vacoa", txt: "Le feu monte plus lentement.", prix: [8, 18] },
  { id: "kalou", ic: "🥣", nom: "Kalou en pierre", txt: "Un coup de pilon en moins.", prix: [5] },
] as const;
const dateLocale = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
// Série de jours : uniquement une récompense. Un jour manqué met la série « sur feu doux » : elle ne retombe pas à zéro.
function jourDeSuite(): { n: number; bonus: number } | null {
  const auj = dateLocale(new Date());
  if (save.jours && save.jours.dernier === auj) return null;
  let n = 1;
  if (save.jours) {
    const ecart = Math.round((Date.parse(auj) - Date.parse(save.jours.dernier)) / 86400000);
    n = ecart === 1 ? save.jours.n + 1 : ecart === 2 ? save.jours.n : 1;
  }
  save.jours = { dernier: auj, n };
  sauver();
  return n >= 2 ? { n, bonus: Math.min(n, 5) } : null;
}
function defiDuJour() {
  const d = new Date(), date = dateLocale(d);
  if (!save.defi || save.defi.date !== date || save.defi.k >= RECETTES.length) { save.defi = { date, k: (d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()) % RECETTES.length, fait: false }; sauver(); }
  return save.defi;
}
const progression: Progression = {
  monnaie: () => `${save.epices} 🌶️`,
  defi: () => { const d = defiDuJour(); return `${d.fait ? "Défi du jour réussi" : "Défi du jour"} : cuisine « ${RECETTES[d.k].nom} » avec 3 étoiles (niveau ${d.k + 1})${d.fait ? "" : " · +5 🌶️"}`; },
  boutique: () => AMELIOS.map((a) => { const n = save.amelio[a.id], prix = n < a.prix.length ? a.prix[n] : null; return { id: a.id, ic: a.ic, nom: a.nom, txt: a.txt, niveau: n, max: a.prix.length, prix, peut: prix != null && save.epices >= prix }; }),
  acheter: (id) => { const a = AMELIOS.find((x) => x.id === id); if (!a) return false; const n = save.amelio[a.id]; if (n >= a.prix.length || save.epices < a.prix[n]) return false; save.epices -= a.prix[n]; save.amelio[a.id]++; sauver(); return true; },
  carnet: () => ({ titre: "Carnet de recettes de Gramoun", total: RECETTES.length, pages: RECETTES.map((r, i) => (save.pages.includes(i) ? `${r.nom} (${r.fr}) : ${r.conseil}` : null)) }),
};

// ---------------------------------------------------------------- dessin
function flammes(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, t: number, force: number) {
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  const n = 5;
  for (let i = 0; i < n; i++) {
    const fx = x + (i - (n - 1) / 2) * (w / (n - 1)), hh = h * (0.3 + 0.7 * force) * (0.72 + 0.28 * Math.sin(t * 9 + i * 1.7)) * (i === 0 || i === n - 1 ? 0.7 : 1);
    const g = ctx.createLinearGradient(fx, y, fx, y - hh);
    g.addColorStop(0, "rgba(255,90,20,0.85)"); g.addColorStop(0.5, "rgba(255,170,40,0.7)"); g.addColorStop(1, "rgba(255,230,120,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(fx - w * 0.1, y);
    ctx.quadraticCurveTo(fx - w * 0.12, y - hh * 0.5, fx + Math.sin(t * 7 + i) * w * 0.05, y - hh);
    ctx.quadraticCurveTo(fx + w * 0.12, y - hh * 0.5, fx + w * 0.1, y); ctx.fill();
  }
  ctx.restore();
}
function emoji(ctx: CanvasRenderingContext2D, e: string, x: number, y: number, taille: number, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.font = `${taille}px Nunito, system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(e, 0, 0); ctx.restore();
}

type Rect = { x: number; y: number; w: number; h: number };
type Zones = { banniere: Rect; scene: Rect; consigne: Rect; tuiles: Rect };
const dans = (x: number, y: number, r: Rect) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

class Cari implements Jeu {
  L: number; H: number; pb: boolean; niveau: number;
  r: Recette; idx: number;
  phase: "panier" | "etapes" | "fin" = "panier";
  sous: "choisir" | "geste" = "choisir";
  tuiles: Tuile[] = []; z: Zones;
  etapes: { texte: string; geste: Geste; groupe: number }[];
  faits: boolean[]; courant = -1; feuDepuis: number;
  restants = 0; fautes = 0; attachee = false; fini = false; surprises = 0; dore = -1;
  score = 0; temps = 0; gel = 0; vapeur = 0; coup = 0; sonT = 0; avertT = 0;
  // le feu
  feu = false; heat = 0.3; attache = 0; chaudAverti = false; lampe: any = null;
  // le geste en cours
  geste: Geste = "verser"; prog = 0; cible = 1; taps = 0; coupes = 0; remue = 0; tGeste = 0; origine = { x: 0, y: 0 };
  appui = false; dansScene = false; px = 0; py = 0; swipeX0 = 0; sensCouteau = 1;
  retours: { t: Tuile; reste: number }[] = [];
  vols: { x0: number; y0: number; t: number; ic: string; fait: boolean }[] = [];
  apres: { t: number; f: () => void } | null = null;
  combo: Combo; guide: Guide;

  constructor(private c: Contexte, niveau: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme"; this.niveau = niveau;
    this.idx = Math.max(0, Math.min(niveau - 1, RECETTES.length - 1)); this.r = RECETTES[this.idx];
    const libres = LIBRES[this.r.nom] || [];
    this.etapes = this.r.etapes.map((texte, i) => ({ texte, geste: gesteDe(texte), groupe: libres.findIndex((g) => g.includes(i)) }));
    this.faits = this.etapes.map(() => false);
    const premiereChauffe = this.etapes.findIndex((e) => FEU.test(norm(e.texte)));
    this.feuDepuis = premiereChauffe < 0 ? Infinity : premiereChauffe;
    this.combo = new Combo(c, 5); this.guide = new Guide(niveau === 1);
    this.z = this.zones(0);
    this.panier();
  }

  // ------------------------------------------------------------ mise en page
  /** Zones de l'écran. Rien d'important près des bords ; la barre du haut (score) reste libre. */
  zones(n: number): Zones {
    const { L, H } = this, m = Math.max(24, marge(L, H)), haut = 96, bas = Math.max(44, marge(L, H) + 26), gap = 8;
    const paysage = L > H * 1.2, panier = this.phase === "panier";
    const nT = n || (panier ? 10 : this.etapes.length);
    if (paysage) {
      const lw = Math.round((L - 2 * m) * 0.44), sh = Math.max(110, H - bas - (haut + 52) - 46);
      return { banniere: { x: m, y: haut, w: lw, h: 44 }, scene: { x: m, y: haut + 52, w: lw, h: sh }, consigne: { x: m, y: haut + 52 + sh + 4, w: lw, h: 42 }, tuiles: { x: m + lw + 16, y: haut, w: L - m - (m + lw + 16), h: H - bas - haut } };
    }
    const cols = L - 2 * m > 560 ? 3 : 2, lignes = Math.ceil(nT / cols), voulu = lignes * 60 + (lignes - 1) * gap;
    const y0 = haut + 52, libre = H - bas - y0 - 46;
    const sh = panier ? Math.min(110, Math.max(70, libre - voulu)) : Math.min(270, Math.max(140, libre - voulu));
    const ty = y0 + sh + 46;
    return { banniere: { x: m, y: haut, w: L - 2 * m, h: 44 }, scene: { x: m, y: y0, w: L - 2 * m, h: sh }, consigne: { x: m, y: y0 + sh + 4, w: L - 2 * m, h: 42 }, tuiles: { x: m, y: ty, w: L - 2 * m, h: H - bas - ty } };
  }
  placer() {
    this.z = this.zones(this.tuiles.length);
    const Z = this.z.tuiles, n = this.tuiles.length, gap = 8, hMin = 46;
    if (!n) return;
    const pad = 10, zw = Z.w - 2 * pad, zh = Z.h - 2 * pad;
    const lignesMax = Math.max(1, Math.floor((zh + gap) / (hMin + gap)));
    const cols = Math.max(2, Math.ceil(n / lignesMax)), lignes = Math.ceil(n / cols);
    const w = (zw - (cols - 1) * gap) / cols, h = Math.min(64, (zh - (lignes - 1) * gap) / lignes);
    const haut = Z.y + pad + Math.max(0, (zh - (lignes * h + (lignes - 1) * gap)) / 2);
    this.tuiles.forEach((t, i) => Object.assign(t, { x: Z.x + pad + (i % cols) * (w + gap), y: haut + Math.floor(i / cols) * (h + gap), w, h }));
  }
  redim(L: number, H: number) { this.L = L; this.H = H; this.placer(); }
  get centre() { const s = this.z.scene; return { x: s.x + s.w / 2, y: s.y + s.h * 0.52, t: Math.min(s.h * 0.8, s.w * 0.6) }; }

  // ------------------------------------------------------------ phases
  panier() {
    this.phase = "panier"; this.sous = "choisir";
    const items = melanger([...this.r.bons.map((t) => ({ t, ok: 1 })), ...intrusDe(this.r, this.niveau, this.pb, this.c.rnd).map((t) => ({ t, ok: 0 }))], this.c.rnd);
    this.tuiles = items.map((i) => ({ x: 0, y: 0, w: 0, h: 0, texte: `${emojiDe(i.t)} ${i.t}`, etat: "" as Tuile["etat"], appui: 0, data: i.ok }));
    this.restants = this.r.bons.length;
    // une fois sur six, un ingrédient doré : la surprise de Gramoun
    const bons = this.tuiles.map((t, i) => (t.data === 1 ? i : -1)).filter((i) => i >= 0);
    this.dore = this.c.rnd() < 1 / 6 ? bons[Math.floor(this.c.rnd() * bons.length)] : -1;
    if (this.dore >= 0) this.tuiles[this.dore].texte = "✨ " + this.tuiles[this.dore].texte.replace(/^✨ /, "");
    this.placer(); this.hud();
    this.guide.dire("panier", `Choisis les ingrédients : « ${this.r.fr} ». Touche seulement les bons.`, { x: this.z.tuiles.x + this.z.tuiles.w / 2, y: this.z.tuiles.y + this.z.tuiles.h * 0.3 });
  }
  etapesPhase() {
    this.phase = "etapes"; this.sous = "choisir";
    this.tuiles = melanger(this.etapes.map((e, i) => ({ x: 0, y: 0, w: 0, h: 0, texte: e.texte, etat: "" as Tuile["etat"], appui: 0, data: i })), this.c.rnd);
    this.placer(); this.hud();
    this.guide.fait();
    this.guide.dire("etape", "Touche l'étape qui vient en premier, puis fais-la avec ton doigt.", { x: this.z.tuiles.x + this.z.tuiles.w / 2, y: this.z.tuiles.y + this.z.tuiles.h * 0.3 });
  }
  get prochaine() { return this.faits.findIndex((f) => !f); }
  /** Une étape est bonne si c'est la suivante, ou si elle est de la même famille libre que la suivante. */
  bonneEtape(i: number) {
    const p = this.prochaine;
    if (i === p) return true;
    const g = this.etapes[p].groupe;
    return g >= 0 && this.etapes[i].groupe === g && !this.faits[i];
  }
  hud() {
    this.c.hud({ score: this.score, objectif: this.phase === "panier" ? `Panier ${this.r.bons.length - this.restants}/${this.r.bons.length}` : `Étape ${this.faits.filter(Boolean).length}/${this.etapes.length}` });
  }
  get potentiel() { return Math.max(1, 3 - this.fautes - (this.attachee ? 1 : 0)); }

  // ------------------------------------------------------------ entrées
  down(x: number, y: number) {
    if (this.fini || this.apres || this.phase === "fin") return;
    this.appui = true; this.px = x; this.py = y; this.swipeX0 = x; this.dansScene = dans(x, y, this.z.scene);
    if (this.phase === "panier" || (this.phase === "etapes" && this.sous === "choisir")) {
      const t = this.tuiles.find((u) => dansTuile(x, y, u) && u.etat === "");
      if (!t || this.gel > 0) return;
      t.appui = 1;
      if (this.phase === "panier") this.toucherIngredient(t); else this.toucherEtape(t);
      return;
    }
    if (this.phase === "etapes" && this.sous === "geste" && this.dansScene) this.toucherScene(x, y);
  }
  move(x: number, y: number) {
    if (!this.appui || this.fini || this.phase !== "etapes") return;
    const d = Math.min(40, Math.hypot(x - this.px, y - this.py)), dedans = dans(x, y, this.z.scene) && this.dansScene;
    if (dedans && d > 0.5) {
      // remuer : n'importe quand, ça calme le feu ; pendant l'étape « remuer », ça la fait avancer
      const cuillere = 1 + 0.4 * save.amelio.cuillere;
      if (this.feu) this.heat = Math.max(0, this.heat - d * 0.0011 * cuillere);
      if (this.sous === "geste" && this.geste === "remuer") {
        this.remue += d; this.prog = Math.min(1, this.remue / this.seuilRemue());
        if (this.sonT <= 0) { this.sonT = 0.32; this.c.kw.son("bulles"); const C = this.centre; this.c.fx.gerbe(C.x + (x - C.x) * 0.4, C.y - C.t * 0.1, "#ffb45a", 3, 90, 0, 200); }
        if (this.prog >= 1) this.finirGeste();
      }
      if (this.sous === "geste" && this.geste === "couper" && Math.abs(x - this.swipeX0) >= this.z.scene.w * 0.32) {
        this.sensCouteau = x > this.swipeX0 ? 1 : -1; this.swipeX0 = x; this.coupes++; this.coup = 1;
        this.prog = Math.min(1, this.coupes / this.cible); this.c.kw.son("coupe");
        const C = this.centre; this.c.fx.gerbe(x, C.y + C.t * 0.3, "#fff2c0", 6, 140, 0, 300);
        if (this.coupes >= this.cible) this.finirGeste();
      }
    }
    this.px = x; this.py = y;
  }
  up() { this.appui = false; this.dansScene = false; for (const t of this.tuiles) t.appui = 0; }
  seuilRemue() { return this.z.scene.w * (this.pb ? 3 : 2.2); }

  toucherIngredient(t: Tuile) {
    const cx = t.x + t.w / 2, cy = t.y + t.h / 2;
    this.guide.fait("panier");
    if (t.data === 1) {
      const doree = this.tuiles.indexOf(t) === this.dore;
      t.etat = "bon"; this.restants--;
      let gain = this.combo.bon(cx, cy, 30, doree ? "#FFD23F" : "#ffd65a");
      if (doree) { gain += 60; this.surprises++; this.c.kw.ev("pepite", cx, cy); this.c.fx.texte("Surprise de Gramoun !", cx, cy - 46, "#FFD23F", 22); }
      this.score += gain;
      if (!this.c.kw.d) this.c.sons.pop(this.r.bons.length - this.restants);
      this.vols.push({ x0: cx, y0: cy, t: 0, ic: t.texte.replace(/^✨ /, "").split(" ")[0], fait: false });
      this.hud();
      if (this.restants === 0) {
        this.c.fx.texte("Le panier est prêt !", this.L / 2, this.z.scene.y + 10, "#ffe066", 24);
        this.apres = { t: 1, f: () => this.etapesPhase() };
      }
    } else this.faute(t, "Pas dans ce cari !");
  }
  toucherEtape(t: Tuile) {
    const i = t.data as number;
    if (!this.bonneEtape(i)) { this.faute(t, "Pas encore : relis la recette"); return; }
    this.guide.fait("etape");
    const e = this.etapes[i];
    t.etat = "fait"; this.courant = i; this.geste = e.geste; this.sous = "geste";
    this.prog = 0; this.taps = 0; this.coupes = 0; this.remue = 0; this.tGeste = 0;
    this.origine = { x: t.x + t.w / 2, y: t.y + t.h / 2 };
    this.cible = e.geste === "taper" ? Math.max(2, (this.pb ? 5 : 4) - save.amelio.kalou) : e.geste === "couper" ? (this.pb ? 3 : 2) : 1;
    if (!this.feu && i >= this.feuDepuis) this.allumer();
    const C = this.centre, astuce: Record<Geste, string> = {
      verser: "Touche la marmite pour verser.", taper: "Tape sur la marmite avec le pilon.", couper: "Glisse le doigt de gauche à droite, puis retour.",
      remuer: "Remue en cercles avec le doigt.", patience: "Laisse mijoter : ne touche pas !",
    };
    this.guide.dire("geste-" + e.geste, astuce[e.geste], { x: C.x, y: C.y });
    this.hud();
  }
  toucherScene(x: number, y: number) {
    if (this.geste === "verser") { this.finirGeste(); return; }
    if (this.geste === "taper") {
      this.taps++; this.coup = 1; this.prog = Math.min(1, this.taps / this.cible); this.c.kw.son("impact");
      const C = this.centre; this.c.fx.gerbe(x, y, "#ffd9a0", 6, 150, 0, 300);
      if (this.taps === 1) this.c.kw.onoma("TOK !", C.x - C.t * 0.3, C.y - C.t * 0.5, 0.5);
      if (this.taps >= this.cible) this.finirGeste();
    }
  }
  finirGeste() {
    const i = this.courant; if (i < 0 || this.sous !== "geste") return;
    const e = this.etapes[i], C = this.centre;
    this.faits[i] = true; this.courant = -1; this.sous = "choisir"; this.vapeur = 1; this.prog = 0;
    this.guide.fait();
    const vite = this.tGeste < (e.geste === "patience" ? 99 : 4.5);
    this.score += this.combo.bon(C.x, C.y - C.t * 0.4, 40 + (vite ? 20 : 0), "#ffe9b5");
    if (e.geste === "verser") { this.vols.push({ x0: this.origine.x, y0: this.origine.y, t: 0, ic: emojiDe(e.texte), fait: false }); }
    if (e.geste === "remuer") this.c.kw.onoma("TCHIIIK !", C.x, C.y - C.t * 0.6, 0.6);
    if (!this.c.kw.d) this.c.sons.pop(this.faits.filter(Boolean).length);
    this.hud();
    if (this.faits.every(Boolean)) this.deguster();
  }
  faute(t: Tuile, texte: string) {
    const cx = t.x + t.w / 2, cy = t.y + t.h / 2;
    t.etat = "faux"; this.retours.push({ t, reste: 0.6 }); this.gel = 0.35; this.fautes++;
    this.combo.rate(cx, cy); this.c.fx.texte(texte, cx, cy - 30, "#fff", 18);
    if (!this.c.kw.d) this.c.sons.mauvais();
    this.hud();
    if (this.pb && this.fautes >= 3) this.perdre("Trois fautes : le cari a attaché…");
  }
  allumer() {
    this.feu = true; this.heat = 0.3; this.attache = 0;
    const C = this.centre;
    this.c.kw.son("eclat"); this.c.kw.onoma("FFFOUM !", C.x, C.y + C.t * 0.2, 0.55);
    this.lampe = this.c.kw.lampe(C.x, C.y + C.t * 0.3, { couleur: "#FF8A3A", rayon: Math.max(190, C.t * 1.5) });
    this.c.fx.texte("Le feu est allumé", C.x, this.z.scene.y + 14, "#ffcf8a", 20);
  }
  eteindreLampe() { try { this.lampe?.eteindre?.(500); } catch { /* rien */ } this.lampe = null; }
  perdre(raison: string) {
    if (this.fini) return;
    this.fini = true; this.sous = "choisir"; this.guide.fait();
    const C = this.centre;
    this.c.fx.texte("I atash !", C.x, C.y - C.t * 0.2, "#ffb0a0", 34);
    this.c.fx.texte(raison, C.x, C.y + C.t * 0.15, "#ffd0c0", 17);
    this.eteindreLampe();
    const faits = this.faits.filter(Boolean).length;
    this.apres = { t: 1.4, f: () => this.c.fin({ gagne: false, score: this.score, etoiles: 0, lignes: [faits > 0 ? `${faits} étape${faits > 1 ? "s" : ""} réussie${faits > 1 ? "s" : ""} sur ${this.etapes.length} : tu y étais presque !` : "Tu y étais presque !", "Remue plus souvent pour calmer le feu."] }) };
  }
  deguster() {
    this.phase = "fin"; this.fini = true; this.guide.fait();
    const C = this.centre, e = this.potentiel;
    this.eteindreLampe();
    this.c.kw.banniere(e === 3 ? "Cari parfait !" : "Gramoun goûte : délicieux !", 0.6);
    this.c.fx.etoiles(C.x, C.y - C.t * 0.3, 18); this.vapeur = 1;
    this.apres = { t: 1.9, f: () => {
      const sans = !this.attachee && this.attache < 0.3, bonus = e * 100 + (sans ? 50 : 0);
      this.score += bonus; this.hud();
      const lignes = this.recompenses(e);
      if (e === 2) lignes.push("Une faute de moins et c'était 3 étoiles !");
      else if (e === 1) lignes.push("Moins de fautes, plus d'étoiles : encore une !");
      if (this.attachee) lignes.push("Le fond a un peu attaché : remue plus souvent.");
      this.c.fin({ gagne: true, score: this.score, etoiles: e, lignes, savoir: { titre: "Le conseil de Gramoun", texte: this.r.conseil } });
    } };
  }
  /** Épices, page du carnet, défi du jour, série de jours : que des récompenses, jamais de reproche. */
  recompenses(etoiles: number): string[] {
    const lignes: string[] = [];
    let gain = etoiles + this.surprises;
    if (!save.pages.includes(this.idx)) { save.pages.push(this.idx); lignes.push(`Page « ${this.r.nom} » ajoutée au carnet (${save.pages.length}/${RECETTES.length})`); }
    const j = jourDeSuite();
    if (j) { gain += j.bonus; lignes.push(`Série de ${j.n} jours : +${j.bonus} 🌶️`); }
    const d = defiDuJour();
    if (!d.fait && d.k === this.idx && etoiles === 3) { d.fait = true; gain += 5; lignes.push("Défi du jour réussi ! +5 🌶️"); }
    if (this.surprises > 0) lignes.push("Surprise de Gramoun trouvée : une épice en plus !");
    save.epices += gain; sauver();
    lignes.unshift(`+${gain} 🌶️ épices (réserve : ${save.epices})`);
    return lignes;
  }

  // ------------------------------------------------------------ temps
  maj(dt: number) {
    this.temps += dt; this.gel = Math.max(0, this.gel - dt); this.coup = Math.max(0, this.coup - dt * 4); this.vapeur = Math.max(0, this.vapeur - dt * 0.6);
    this.sonT -= dt; this.avertT -= dt; this.combo.maj(dt);
    for (const r of this.retours) { r.reste -= dt; if (r.reste <= 0 && r.t.etat === "faux") r.t.etat = ""; }
    this.retours = this.retours.filter((r) => r.reste > 0);
    const C = this.centre;
    for (const v of this.vols) { v.t += dt * 2.2; if (!v.fait && v.t >= 1) { v.fait = true; this.vapeur = Math.max(this.vapeur, 0.8); this.c.sons.plouf(); this.c.fx.gerbe(C.x, C.y - C.t * 0.1, "#ffd65a", 8, 160, 1); } }
    this.vols = this.vols.filter((v) => v.t < 1.05);
    if (this.apres) { this.apres.t -= dt; if (this.apres.t <= 0) { const f = this.apres.f; this.apres = null; f(); } }
    if (this.phase !== "etapes" || this.fini) return;
    // la patience : on laisse mijoter, le doigt levé
    if (this.sous === "geste") {
      this.tGeste += dt;
      if (this.geste === "patience") {
        if (!(this.appui && this.dansScene)) this.prog += dt / (this.pb ? 3.4 : 2.4);
        else if (this.pb) {
          this.prog = Math.max(0, this.prog - dt * 1.5);
          if (this.avertT <= 0) { this.avertT = 1.5; this.c.fx.texte("Ne remue pas, laisse mijoter !", C.x, this.z.scene.y + 18, "#fff", 18); }
        }
        if (this.prog >= 1) this.finirGeste();
      }
    }
    if (!this.feu) return;
    // le feu : feu doux pendant la patience, sinon il monte
    const patience = this.sous === "geste" && this.geste === "patience", remue = this.sous === "geste" && this.geste === "remuer";
    const taux = (this.pb ? 0.05 + 0.003 * this.niveau : 0.014) * (1 - 0.2 * save.amelio.eventail);
    if (patience) this.heat += (0.28 - this.heat) * Math.min(1, dt * 0.8); else this.heat += taux * (remue ? 2.2 : 1) * dt;
    this.heat = Math.min(1, Math.max(0, this.heat));
    if (this.heat > 0.78 && !this.chaudAverti) { this.chaudAverti = true; this.guide.dire("chaud", "Ça chauffe ! Remue avec le doigt pour calmer le feu.", { x: C.x, y: C.y }); this.c.fx.texte("Ça chauffe !", C.x, this.z.scene.y + 14, "#ffb070", 22); this.c.kw.son("presque"); }
    if (this.heat < 0.55) { this.chaudAverti = false; this.guide.fait("chaud"); }
    if (this.heat >= 0.97 && !patience) this.attache += dt * (this.pb ? 0.33 : 0.22); else if (this.heat < 0.85) this.attache = Math.max(0, this.attache - dt * 0.05);
    if (this.attache >= 1) {
      if (this.pb) this.perdre("Le fond a attaché !");
      else { this.attachee = true; this.heat = 0.35; this.attache = 0.3; this.c.fx.texte("Un peu attaché, mais c'est bon !", C.x, this.z.scene.y + 14, "#ffd0a0", 20); this.hud(); }
    }
  }

  // ------------------------------------------------------------ dessin
  dessiner(ctx: CanvasRenderingContext2D) {
    const { banniere: B, consigne: K, tuiles: T } = this.z;
    // bandeau : nom de la recette et vies
    plateau(ctx, B.x, B.y, B.w, B.h);
    paragraphe(ctx, this.r.nom, B.x + 16, B.y + 5, B.w - 120, 20, "#8a2a12", "left", 800, 22);
    paragraphe(ctx, this.r.fr, B.x + 16, B.y + 26, B.w - 120, 13, "#7a5a3a", "left", 700, 16);
    const vies = this.pb ? "🔥".repeat(Math.max(0, 3 - this.fautes)) + "💨".repeat(Math.min(3, this.fautes)) : "★".repeat(this.potentiel) + "☆".repeat(3 - this.potentiel);
    ctx.font = "800 20px Nunito, system-ui, sans-serif"; ctx.textAlign = "right"; ctx.textBaseline = "middle"; ctx.fillStyle = this.pb ? "#d6332a" : "#e0a020";
    ctx.fillText(vies, B.x + B.w - 14, B.y + B.h / 2 + 1);
    this.dessinerScene(ctx);
    // consigne et barre d'avancement
    if (this.phase !== "fin") {
      const info = this.consigne(), fraction = this.phase === "panier" ? (this.r.bons.length - this.restants) / this.r.bons.length : this.sous === "geste" ? this.prog : this.faits.filter(Boolean).length / this.etapes.length;
      plateau(ctx, K.x, K.y, K.w, K.h, true);
      paragraphe(ctx, info, K.x + K.w / 2, K.y + 6, K.w - 24, 16, "#fff4dc", "center", 800, 22);
      ctx.fillStyle = "rgba(255,255,255,0.22)"; arrondi(ctx, K.x + 16, K.y + K.h - 12, K.w - 32, 6, 3); ctx.fill();
      ctx.fillStyle = "#ffcf5a"; arrondi(ctx, K.x + 16, K.y + K.h - 12, Math.max(6, (K.w - 32) * Math.min(1, fraction)), 6, 3); ctx.fill();
      // tuiles
      plateau(ctx, T.x, T.y, T.w, T.h, true);
      for (const t of this.tuiles) {
        const attente = this.sous === "geste" && t.etat === "";
        const secoue = t.etat === "faux" ? Math.sin(this.temps * 55) * 4 : 0;
        ctx.save(); ctx.globalAlpha = attente ? 0.5 : 1; ctx.translate(secoue, 0);
        dessinerTuile(ctx, t, 16);
        ctx.restore();
      }
    }
    this.guide.dessiner(ctx, this.L, this.H, this.temps, this.z.scene.y + 4);
    this.combo.dessiner(ctx, this.L / 2, Math.min(this.z.scene.y - 8, 150));
  }
  consigne(): string {
    if (this.phase === "panier") return `Touche les bons ingrédients (${this.r.bons.length - this.restants}/${this.r.bons.length})`;
    if (this.sous === "choisir") return "Touche l'étape qui vient ensuite";
    switch (this.geste) {
      case "verser": return "Touche la marmite pour verser";
      case "taper": return `Tape sur la marmite : ${this.taps}/${this.cible}`;
      case "couper": return `Glisse le doigt, va et vient : ${this.coupes}/${this.cible}`;
      case "remuer": return "Remue en cercles avec le doigt";
      default: return this.pb ? "Laisse mijoter : ne touche pas !" : "Laisse mijoter, patiente un instant";
    }
  }
  dessinerScene(ctx: CanvasRenderingContext2D) {
    const s = this.z.scene, C = this.centre, t = C.t;
    const fraction = this.feu ? this.heat : 0;
    // lueur du feu sur le décor
    if (this.feu) { const g = ctx.createRadialGradient(C.x, C.y + t * 0.3, 0, C.x, C.y + t * 0.3, t * 1.3); g.addColorStop(0, `rgba(255,150,50,${0.18 + fraction * 0.25})`); g.addColorStop(1, "rgba(255,150,50,0)"); ctx.fillStyle = g; ctx.fillRect(s.x - 20, s.y - 20, s.w + 40, s.h + 40); }
    // les trois pierres du foyer
    ctx.fillStyle = "#4a3a34";
    for (const dx of [-0.34, 0, 0.34]) { ctx.beginPath(); ctx.ellipse(C.x + dx * t, C.y + t * 0.45, t * 0.16, t * 0.1, 0, 0, 7); ctx.fill(); }
    // flammes : braises seulement tant que le feu n'est pas allumé
    if (this.feu || this.feuDepuis !== Infinity) flammes(ctx, C.x, C.y + t * 0.45, t * 0.78, t * 0.55, this.temps, this.feu ? 0.25 + fraction * 0.75 : 0.06);
    // la marmite lontan
    sprite(ctx, this.c.img("obj-marmit"), C.x, C.y, t, Math.sin(this.temps * 2) * 0.01 + (this.coup > 0 ? Math.sin(this.temps * 60) * 0.02 : 0));
    // accessoires de l'étape en cours
    if (this.sous === "geste" && this.phase === "etapes") this.accessoire(ctx, C);
    // vapeur (grise quand ça attache)
    for (let i = 0; i < 3; i++) {
      const a = 0.18 + this.vapeur * 0.5, gris = Math.round(255 - this.attache * 150);
      ctx.strokeStyle = `rgba(${gris},${gris},${gris},${a})`; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath();
      const bx = C.x - t * 0.18 + i * t * 0.18;
      for (let k = 0; k < 10; k++) ctx.lineTo(bx + Math.sin(this.temps * 3 + k * 0.8 + i) * 5, C.y - t * 0.38 - k * (t * 0.045));
      ctx.stroke();
    }
    // ingrédients qui tombent dans la marmite
    for (const v of this.vols) {
      const p = Math.min(1, v.t), x = v.x0 + (C.x - v.x0) * p, y = v.y0 + (C.y - t * 0.12 - v.y0) * p - Math.sin(p * Math.PI) * 70;
      ctx.globalAlpha = 1 - Math.max(0, p - 0.8) * 4; emoji(ctx, v.ic, x, y, 30 - p * 8, p * 5); ctx.globalAlpha = 1;
    }
    // jauge du feu
    if (this.feu && this.phase === "etapes") this.jauge(ctx, s);
    if (this.phase === "fin") texteContour(ctx, "Gramoun goûte…", C.x, s.y + 16, 22, "#ffe9b5");
  }
  jauge(ctx: CanvasRenderingContext2D, s: Rect) {
    const w = 16, x = s.x + s.w - w - 6, y = s.y + 26, h = Math.max(60, s.h - 40);
    ctx.save();
    ctx.fillStyle = "rgba(20,10,4,0.55)"; arrondi(ctx, x - 4, y - 4, w + 8, h + 8, 10); ctx.fill();
    const g = ctx.createLinearGradient(0, y + h, 0, y); g.addColorStop(0, "#3aa85a"); g.addColorStop(0.6, "#f0b020"); g.addColorStop(0.85, "#e8572a"); g.addColorStop(1, "#c8202f");
    ctx.fillStyle = g; arrondi(ctx, x, y, w, h, 8); ctx.fill();
    const my = y + h * (1 - this.heat);
    ctx.fillStyle = "#fff"; ctx.strokeStyle = "#3a2410"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 7, my - 6); ctx.lineTo(x + 2, my); ctx.lineTo(x - 7, my + 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    texteContour(ctx, "Feu", x + w / 2, y - 14, 14, "#fff4dc");
  }
  accessoire(ctx: CanvasRenderingContext2D, C: { x: number; y: number; t: number }) {
    const t = C.t;
    if (this.geste === "taper") {
      sprite(ctx, this.c.img("obj-kalou"), C.x - t * 0.78, C.y + t * 0.18 - this.coup * 16, t * 0.5);
    } else if (this.geste === "couper") {
      const bx = C.x - t * 0.7, by = C.y + t * 0.5;
      ctx.fillStyle = "#b98550"; arrondi(ctx, bx, by, t * 1.4, t * 0.2, 10); ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,0.18)"; arrondi(ctx, bx, by + t * 0.15, t * 1.4, t * 0.05, 4); ctx.fill();
      const ic = emojiDe(this.etapes[this.courant]?.texte || "");
      for (const dx of [-0.35, 0, 0.35]) emoji(ctx, ic, C.x + dx * t, by + t * 0.08, t * 0.14);
      const k = this.appui ? Math.sin(this.temps * 14) * t * 0.3 : 0;
      emoji(ctx, "🔪", C.x + k, by - t * 0.04 - this.coup * 8, t * 0.26, 0.5 * this.sensCouteau);
    } else if (this.geste === "remuer") {
      ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 3; ctx.setLineDash([10, 10]); ctx.lineDashOffset = -this.temps * 30;
      ctx.beginPath(); ctx.ellipse(C.x, C.y - t * 0.2, t * 0.3, t * 0.12, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      const sx = this.appui && this.dansScene ? Math.max(this.z.scene.x + 20, Math.min(this.z.scene.x + this.z.scene.w - 20, this.px)) : C.x + t * 0.3, sy = this.appui && this.dansScene ? Math.max(this.z.scene.y + 10, Math.min(this.z.scene.y + this.z.scene.h - 10, this.py)) : C.y - t * 0.2;
      emoji(ctx, "🥄", sx, sy, t * 0.28, -0.6);
    } else if (this.geste === "patience") {
      ctx.fillStyle = "#6a4a3a"; ctx.beginPath(); ctx.ellipse(C.x, C.y - t * 0.3, t * 0.4, t * 0.1, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#3a2a24"; ctx.beginPath(); ctx.arc(C.x, C.y - t * 0.42, t * 0.05, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.3)"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(C.x, C.y + t * 0.05, t * 0.22, 0, 7); ctx.stroke();
      ctx.strokeStyle = "#ffcf5a"; ctx.beginPath(); ctx.arc(C.x, C.y + t * 0.05, t * 0.22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, this.prog)); ctx.stroke();
      emoji(ctx, "⏳", C.x, C.y + t * 0.05, t * 0.18);
    } else if (this.geste === "verser") {
      const e = emojiDe(this.etapes[this.courant]?.texte || ""), py = C.y - t * 0.7 + Math.sin(this.temps * 4) * 6;
      emoji(ctx, e, C.x, py, t * 0.26); texteContour(ctx, "▼", C.x, py + t * 0.2, 16, "#ffe066");
    }
  }
}

const def: DefJeu = {
  id: "cari-parfait",
  titre: "Le cari parfait",
  accroche: "Choisis, coupe, remue : un vrai cari péi au feu de bois, sans que ça attache.",
  regles: [],
  niveaux: RECETTES.length,
  modes: {
    trankil: ["Choisis les bons ingrédients, puis fais chaque étape avec ton doigt : verser, couper, piler, remuer, patienter.", "Pas de chrono : le feu pardonne et aucune faute n'arrête la partie.", "Chaque faute fait perdre une étoile. 3 étoiles, c'est le cari parfait."],
    probleme: ["Le feu chauffe pour de vrai : remue avec le doigt pour le calmer, sinon le cari attache.", "Trois fautes ou un cari attaché : « I atash ! », on retente.", "Dans les derniers plats, les intrus ressemblent à de vrais ingrédients péi."],
  },
  decor: { lieu: "kaz", heure: "soir" },
  themeFx: "lontan",
  sigFx: { succes: ["etoiles", "eclat"], grand: ["etoiles", "anneau", "confettis"] },
  nuit: (mode) => (mode === "probleme" ? 0.5 : 0.3),
  theme: THEMES.marche,
  images: { "obj-marmit": "/jeux/lontan/obj-marmit.webp", "obj-kalou": "/jeux/lontan/obj-kalou.webp" },
  creer: (c, n) => new Cari(c, n),
  progression,
};
export default def;
