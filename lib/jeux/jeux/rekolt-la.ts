// Rékolt la ! : les fruits sortent des buissons du jardin créole.
// Mécaniques : cueillir (toucher), faire des trios du même fruit, chasser le merle de Maurice d'un geste,
// éviter guêpes et fruits gâtés, pluie de letchis dorés avant la pause, arrosoir pendant la pause.
import { type Contexte, type DefJeu, type Jeu, type Progression, THEMES, sprite, etoilesPour, texteContour, arrondi } from "../commun/moteur2d";
import { PHOTOS } from "../commun/photos";
import { guepe } from "../commun/dessins";
import { nappeBrume } from "../commun/outils-pei";
import { VueInsectes } from "../commun/insectes3d";
import { chargerKwPerf } from "../commun/kwperf";
void chargerKwPerf(); // KwFX Perf : chargé discrètement, le jeu continue sans s'il manque
// fruits péi du jardin, dans l'ordre où ils apparaissent avec les niveaux
const PEI = ["letchi", "mangue", "goyavier", "papaye", "longani", "goyave", "mandarine", "grenadine", "coco"];
const A_CUEILLIR = PEI.map((id) => PHOTOS.find((p) => p.id === id)).filter((p): p is (typeof PHOTOS)[number] => !!p);
const SONS = "/jeux/sons/rekolt-la/";

// ---------------------------------------------------------------- progression entre les parties
const FAITS = [
  "Le « merle de Maurice » est en réalité le bulbul orphée, un oiseau venu d'Asie, importé à Maurice en 1892 puis à La Réunion en 1972.",
  "Oiseau de cage apprécié pour son chant, le bulbul orphée est devenu envahissant à La Réunion après des fuites de cages.",
  "Le bulbul orphée concurrence le merle pays, un oiseau de La Réunion protégé depuis 1989.",
  "Le bulbul orphée mange surtout des fruits, et il disperse ainsi les graines de nombreuses plantes envahissantes.",
  "À La Réunion, le jardin créole est un emblème depuis le début du XVIIIe siècle.",
  "Beaucoup de plantes des jardins créoles sont arrivées par les bateaux venant des Indes qui faisaient escale à l'île.",
  "Le jardin créole mélange plusieurs étages de plantes : grands arbres fruitiers, arbustes, légumes et plantes de soin.",
  "Pierre Poivre, qui vivait à l'île de France, a introduit plus de 150 espèces d'arbres fruitiers dans les Mascareignes.",
  "En 1817, Nicolas Bréon devient directeur du Jardin de l'État à Saint-Denis et y amène près de soixante espèces d'arbres fruitiers.",
  "Le letchi a été introduit à Bourbon en 1764 par Joseph-François Charpentier de Cossigny.",
  "À La Réunion, les vergers de letchis couvrent environ 500 hectares et produisent quelque 8 000 tonnes de fruits.",
  "Le letchi réunionnais se récolte de la mi-novembre à la fin décembre : c'est le fruit vedette des fêtes de fin d'année.",
  "La Réunion a produit environ 38 000 tonnes de fruits en 2022.",
  "Les surfaces de cultures fruitières de La Réunion ont progressé de 17 % en dix ans.",
  "La mangue José est une variété réunionnaise, l'une des deux plus cultivées de l'île avec la Cogshall.",
  "Le goyavier se cueille surtout dans les Hauts humides, comme à la Plaine-des-Palmistes.",
];
const CLE = "rekoltla_v2";
type Sauvegarde = { graines: number; amelio: { gants: number; epouvantail: number; panier: number; arrosoir: number }; faits: number[]; defi: { date: string; k: number; fait: boolean } | null; jours?: { dernier: string; n: number } };
let save: Sauvegarde = { graines: 0, amelio: { gants: 0, epouvantail: 0, panier: 0, arrosoir: 0 }, faits: [], defi: null };
function charger() { try { const v = JSON.parse(localStorage.getItem(CLE) || "null"); if (v) save = { ...save, ...v, amelio: { ...save.amelio, ...(v.amelio || {}) } }; } catch { /* rien */ } }
function sauver() { try { localStorage.setItem(CLE, JSON.stringify(save)); } catch { /* rien */ } }
if (typeof window !== "undefined") charger();
const AMELIOS = [
  { id: "gants", ic: "🧤", nom: "Gants de jardin", txt: "La première piqûre de guêpe de chaque niveau ne compte pas.", prix: [10] },
  { id: "epouvantail", ic: "🎎", nom: "Épouvantail", txt: "Les merles viennent moins souvent.", prix: [6, 15] },
  { id: "panier", ic: "🧺", nom: "Grand panier", txt: "Les trios rapportent plus.", prix: [6, 15] },
  { id: "arrosoir", ic: "🚿", nom: "Bon arrosoir", txt: "L'arrosage de la pause est plus facile.", prix: [5, 12] },
] as const;
const DEFIS = [
  { type: "trios", cible: 5, txt: (n: number) => `Fais ${n} trios du même fruit` },
  { type: "merles", cible: 6, txt: (n: number) => `Chasse ${n} merles de Maurice` },
  { type: "arrosages", cible: 2, txt: (n: number) => `Réussis ${n} arrosages` },
  { type: "dores", cible: 8, txt: (n: number) => `Cueille ${n} letchis dorés` },
  { type: "fruits", cible: 80, txt: (n: number) => `Cueille ${n} fruits` },
];
const cleDate = (d: Date) => d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
// série de jours : uniquement une récompense, jamais de reproche si on saute un jour
function jourDeSuite(): { n: number; bonus: number } | null {
  const auj = cleDate(new Date()), hier = cleDate(new Date(Date.now() - 86400000));
  if (save.jours && save.jours.dernier === auj) return null;
  const n = save.jours && save.jours.dernier === hier ? save.jours.n + 1 : 1;
  save.jours = { dernier: auj, n };
  return n >= 2 ? { n, bonus: Math.min(n, 5) } : null;
}
function defiDuJour() {
  const d = new Date(), cle = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  if (!save.defi || save.defi.date !== cle) { save.defi = { date: cle, k: (d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()) % DEFIS.length, fait: false }; sauver(); }
  return { ...DEFIS[save.defi.k], fait: save.defi.fait };
}
const progression: Progression = {
  monnaie: () => `${save.graines} 🌱`,
  defi: () => { const d = defiDuJour(); return (d.fait ? "Défi du jour réussi : " : "Défi du jour : ") + d.txt(d.cible) + (d.fait ? "" : " · +5 🌱"); },
  boutique: () => AMELIOS.map((a) => { const n = save.amelio[a.id], prix = n < a.prix.length ? a.prix[n] : null; return { id: a.id, ic: a.ic, nom: a.nom, txt: a.txt, niveau: n, max: a.prix.length, prix, peut: prix != null && save.graines >= prix }; }),
  acheter: (id) => { const a = AMELIOS.find((x) => x.id === id); if (!a) return false; const n = save.amelio[a.id]; if (n >= a.prix.length || save.graines < a.prix[n]) return false; save.graines -= a.prix[n]; save.amelio[a.id]++; sauver(); return true; },
  carnet: () => ({ titre: "Carnet du jardin créole", total: FAITS.length, pages: FAITS.map((f, i) => (save.faits.includes(i) ? f : null)) }),
};

// hauteur (fraction de l'image) du sol des trois terrasses du décor
const TERRASSES = [0.385, 0.565, 0.745];
// calage vertical du décor : centré, mais remonté ou descendu pour que les trois terrasses restent visibles
function fondHaut(L: number, H: number, h: number) {
  const centre = (H - h) / 2, min = H - 40 - TERRASSES[2] * h, max = 150 - TERRASSES[0] * h;
  const y = min <= max ? Math.min(max, Math.max(min, centre)) : centre;
  return Math.min(0, Math.max(H - h, y)); // jamais de bord vide
}
type Sortie = { trou: number; type: "fruit" | "gate" | "guepe" | "or" | "merle" | "coco"; id: string; vie: number; max: number; touche: number; vole?: boolean; coups?: number };
const COCO = A_CUEILLIR.some((p) => p.id === "coco");

class Rekolt implements Jeu {
  L: number; H: number;
  temps = 0; score = 0; coeurs = 3; fini = false;
  duree = 45;
  sorties: Sortie[] = [];
  prochain = 0.6;
  serie = 0;
  objectif: number;
  // trio : les derniers fruits cueillis
  derniers: string[] = [];
  // geste pour chasser le merle
  trace: { x: number; y: number }[] = []; appui = false;
  // pause au milieu du niveau : pluie dorée puis arrosoir
  phase: "jeu" | "pluie" | "arrosage" = "jeu"; phaseT = 0; pauseFaite = false;
  arrosoir = { niveau: 0, tient: false, fini: false, ok: false };
  pousse = 0;               // après un bon arrosage, les buissons donnent plus
  gantsUtilises = false;
  stats: Record<string, number> = {}; grainesPartie = 0;
  // refonte KwFX v4.1 : deux modes, brume des Hauts et cueillette aux lucioles
  pb: boolean;
  brume: { rang: number; t: number } | null = null; brumeDans = 9;
  veillee = false;
  frenesie = 0;             // secondes de frénésie restantes : points ×2 et jardin qui s'emballe
  // papillons 3D de KwFX qui butinent par-dessus le jardin (décor vivant, sans effet sur le jeu)
  vue: VueInsectes | null = null; papillons: { liberer: () => void }[] = []; extras: { liberer: () => void }[] = []; detruit = false;

  // 150 niveaux : la difficulté monte vite jusqu'au niveau 20, puis doucement ; chaque 10e niveau est une « grande récolte » (objectif plus haut, plus de fruits différents)
  niveau: number; grande: boolean;
  constructor(private c: Contexte, niv: number) {
    this.niveau = niv <= 20 ? niv : 20 + (niv - 20) * 0.1; this.grande = niv > 10 && niv % 10 === 0;
    const niveau = this.niveau;
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme";
    this.objectif = Math.round((300 + niveau * 60) * (this.grande ? 1.25 : 1));
    if (!this.pb) { this.duree = 99999; this.objectif = Math.round((240 + niveau * 40) * (this.grande ? 1.25 : 1)); }
    charger();
    void this.lancerPapillons();
    this.c.sons.prechargerFichiers(["cueille-1", "cueille-2", "guepe", "gate", "merle", "vol", "arrosoir", "or", "trio"].map((n) => SONS + n + ".mp3"));
    this.hud();
  }
  son(n: string, vol = 1, vit = 1) { return this.c.sons.fichier(SONS + n + ".mp3", vol, vit * (0.95 + this.c.rnd() * 0.1)); }
  redim(L: number, H: number) { this.L = L; this.H = H; this.vue?.redim(L, H); }
  /** Quelques papillons de La Réunion (la pâture, citron, paon...) qui volent au-dessus du jardin. Facultatif : sans WebGL, le jeu n'en a pas besoin. */
  async lancerPapillons() {
    const v = await VueInsectes.creer({ largeur: this.L, hauteur: this.H, camera: "dessus", echelle: 0.085 });
    if (!v) return;
    if (this.detruit) { v.detruire(); return; }
    this.vue = v;
    const vars = ["phorbanta", "citron", "monarque", "paon", "machaon", "belle"];
    const n = this.pb ? 3 : 5;   // mode trankil : plus de papillons, jardin apaisant
    for (let i = 0; i < n; i++) { const a = v.ajouter("papillon", { variante: vars[i % vars.length], sexe: i % 2 ? "f" : "m", graine: 11 + i * 7 }); if (a) this.papillons.push(a); }
  }
  /** En frénésie, le jardin s'emballe : deux papillons de plus, qui repartent ensuite. */
  majPapillons() {
    const v = this.vue; if (!v) return;
    if (this.frenesie > 0 && this.extras.length < 2) { const a = v.ajouter("papillon", { variante: this.extras.length ? "morpho" : "vulcain", graine: 90 + this.extras.length }); if (a) this.extras.push(a); }
    else if (this.frenesie <= 0 && this.extras.length) { const a = this.extras.pop()!; v.retirer(a); }
  }
  detruire() { this.detruit = true; this.vue?.detruire(); this.vue = null; this.papillons = []; this.extras = []; }
  hud() { this.c.hud({ score: this.score, objectif: this.pb && this.score >= this.objectif ? `palier : prochaine étoile ${Math.ceil(this.objectif * (this.score >= this.objectif * 1.3 ? 1.6 : 1.3))}` : `objectif ${this.objectif}`, temps: this.pb ? Math.max(0, this.duree - this.temps) : null, info: (this.frenesie > 0 ? "FRÉNÉSIE PÉI ×2 !" : this.pb ? "🧡".repeat(this.coeurs) + "🤍".repeat(3 - this.coeurs) : this.brume ? "Brume des Hauts : fruits ×2" : `Trios : ${this.stats.trios || 0}/4 pour les 3 étoiles`) + (this.phase === "arrosage" ? " · Arrosage" : "") }); }
  dansBrume(trou: number) { return !!this.brume && Math.floor(trou / 3) === this.brume.rang; }
  compter(type: string, n = 1) {
    this.stats[type] = (this.stats[type] || 0) + n;
    const d = defiDuJour();
    if (!d.fait && d.type === type && this.stats[type] >= d.cible) { save.defi!.fait = true; save.graines += 5; sauver(); this.c.fx.texte("Défi du jour réussi ! +5 🌱", this.L / 2, this.H * 0.2, "#ffe066", 24); this.c.sons.victoire(); }
  }
  trous() {
    const cols = 3, w = Math.min(this.L / cols, 200);
    // les buissons sont posés sur les trois terrasses du décor (même calage que le moteur)
    const s = Math.max(this.L / 1024, this.H / 1542), fh = 1542 * s, haut = fondHaut(this.L, this.H, fh);
    const terre = TERRASSES.map((f) => haut + f * fh);
    const t = Math.min(w, (terre[1] - terre[0]) * 0.92);
    const x0 = (this.L - w * cols) / 2;
    return Array.from({ length: 9 }, (_, i) => ({ x: x0 + (i % cols) * w + w / 2, y: terre[Math.floor(i / cols)] - t * 0.22, t }));
  }
  // buissons réellement visibles : sur un écran bas (téléphone couché), la terrasse du bas sort de l'image
  // et rien ne doit sortir d'un trou qu'on ne voit pas
  visibles(): number[] {
    const tr = this.trous();
    const v = tr.map((p, i) => ({ p, i })).filter(({ p }) => p.y - p.t * 0.6 > 40 && p.y < this.H - 24).map(({ i }) => i);
    return v.length >= 3 ? v : tr.map((_, i) => i);
  }
  posSortie(s: Sortie) { const p = this.trous()[s.trou]; return { x: p.x, y: p.y - p.t * 0.35, t: p.t }; }

  down(x: number, y: number) {
    if (this.fini) return;
    this.appui = true; this.trace = [{ x, y }];
    if (this.phase === "arrosage") { if (!this.arrosoir.fini) { this.arrosoir.tient = true; if (!this.son("arrosoir", 0.6)) this.c.sons.pop(2); } return; }
    const s = this.sorties.find((s) => !s.touche && s.type !== "merle" && (() => { const p = this.posSortie(s); return Math.hypot(p.x - x, p.y - y) < p.t * 0.42; })());
    if (s) this.cueillir(s);
  }
  move(x: number, y: number) {
    if (!this.appui || this.fini) return;
    const a = this.trace[this.trace.length - 1]; this.trace.push({ x, y }); if (this.trace.length > 12) this.trace.shift();
    // un geste rapide qui passe sur un merle le fait fuir
    for (const s of this.sorties) {
      if (s.type !== "merle" || s.touche) continue;
      const p = this.posSortie(s), d = Math.hypot(x - a.x, y - a.y);
      if (d > 8 && Math.hypot(p.x - x, p.y - y) < p.t * 0.5) this.chasser(s);
    }
  }
  up() {
    this.appui = false;
    if (this.phase === "arrosage" && this.arrosoir.tient) this.finArrosage();
  }

  cueillir(s: Sortie) {
    // noix de coco : il faut deux touches (risque contre récompense)
    if (s.type === "coco" && (s.coups ?? 2) > 1) {
      s.coups = 1; s.vie = Math.max(s.vie, 0.6); const q = this.posSortie(s);
      this.c.fx.texte("Toc !", q.x, q.y - 10, "#fff", 20); this.c.kw.eclat(q.x, q.y, "#ffffff", q.t * 0.6, 250);
      if (!this.son("cueille-1", 0.9, 0.7)) this.c.sons.pop(1);
      return;
    }
    s.touche = 0.01;
    const p = this.posSortie(s);
    if (s.type === "guepe") {
      if (save.amelio.gants && !this.gantsUtilises) { this.gantsUtilises = true; this.c.fx.texte("Les gants te protègent !", p.x, p.y, "#9cf0ff", 22); this.son("guepe", 0.5); return; }
      this.coeurs--; this.serie = 0; if (!this.son("guepe", 0.9)) this.c.sons.mauvais(); this.c.fx.secouer(0.35); this.c.fx.eclair("255,80,60", 0.4);
      this.c.kw.joue("impact", p.x, p.y, { intensite: 0.5 }); this.c.kw.ev("erreur", p.x, p.y);
      this.c.fx.texte("Aïe ! Piqûre !", p.x, p.y, "#ff8a7a", 26);
      if (this.coeurs <= 0) this.terminer(false);
    } else if (s.type === "gate") {
      this.score = Math.max(0, this.score - 15); this.serie = 0; this.derniers = []; if (!this.son("gate", 0.8)) this.c.sons.mauvais(); this.c.fx.texte("Gâté ! −15", p.x, p.y, "#c8a07a", 22); this.c.kw.ev("erreur", p.x, p.y);
    } else {
      this.serie++; this.compter("fruits");
      const or = s.type === "or", coco = s.type === "coco";
      const voile = this.dansBrume(s.trou);
      const gain = ((or ? 40 : coco ? 35 : 10) + Math.min(this.serie, 10) * 2) * (voile ? 2 : 1) * (this.frenesie > 0 ? 2 : 1);
      this.score += gain;
      // KwFX compte chaque cueillette comme une bonne réponse (série, multiplicateur) ; letchi doré = pépite, coco = coupe
      this.c.kw.ev(or ? "pepite" : coco ? "coupe" : "bonne", p.x, p.y, { points: gain });
      this.c.kw.joue(or ? "poussiereOr" : "feuilles", p.x, p.y, { intensite: or ? 0.7 : 0.4 }); this.c.kw.eclat(p.x, p.y, or ? "#FFD23F" : "#D8FF6A", p.t * 0.9, 420);
      if (voile) this.c.fx.texte("Dans la brume ×2", p.x, p.y - 46, "#EAF2F5", 16);
      if (this.serie % 10 === 0 && this.frenesie <= 0) {
        this.frenesie = 6; this.c.fx.texte("FRÉNÉSIE PÉI ! Points ×2", this.L / 2, this.H * 0.17, "#ffd23f", 30); this.c.fx.secouer(0.2); this.c.sons.combo(5);
        this.c.kw.joue("poussiereOr", this.L / 2, this.H * 0.4, { intensite: 0.9 }); this.c.kw.ev("niveau", this.L / 2, this.H * 0.3);
      }
      if (this.serie === 8 || this.serie === 16) this.c.kw.comboMax(p.x, p.y, this.serie === 8 ? "POKk !" : "OTÉ !");
      if (or) {
        this.compter("dores"); if (!this.son("or", 0.8)) this.c.sons.piece();
        // mode problèm : un letchi doré rend 2 secondes (pas pendant la pluie dorée)
        if (this.pb && this.phase === "jeu") { this.temps = Math.max(0, this.temps - 2); this.c.fx.texte("+2 s", p.x, p.y - 70, "#9cf0ff", 22); }
      } else if (!this.son(this.c.rnd() < 0.5 ? "cueille-1" : "cueille-2", 0.75, 1 + Math.min(this.serie, 10) * 0.02)) this.c.sons.pop(Math.min(this.serie, 8));
      this.c.fx.gerbe(p.x, p.y, or ? "#ffe066" : "#9cff6a", 14, 220, or ? 1 : 0);
      this.c.fx.texte(`+${gain}`, p.x, p.y - 20, "#ffe066", 24);
      // trio : trois fois le même fruit d'affilée
      if (!coco) { this.derniers.push(s.id); if (this.derniers.length > 3) this.derniers.shift(); }
      if (this.derniers.length === 3 && this.derniers.every((d) => d === s.id)) {
        const bonus = Math.round(60 * (1 + save.amelio.panier * 0.25)); this.score += bonus; this.grainesPartie++; this.compter("trios"); this.derniers = [];
        this.c.fx.texte(`Trio ! +${bonus} · +1 🌱`, this.L / 2, this.H * 0.24, "#9cff9c", 30); this.c.fx.etoiles(p.x, p.y, 20);
        if (!this.son("trio", 0.85)) this.c.sons.combo(3);
        this.c.kw.joue("koudminPei", p.x, p.y, { intensite: 0.7 }); this.c.kw.onoma("VLAP !", p.x, p.y - 30, 0.6); this.c.kw.ev("trouve", p.x, p.y, { points: bonus });
      }
    }
    this.hud();
  }
  chasser(s: Sortie) {
    s.touche = 0.01; const p = this.posSortie(s);
    this.score += 15; this.grainesPartie += 0.5; this.compter("merles");
    if (!this.son("merle", 0.85)) this.c.sons.pop(5);
    this.c.fx.texte("Ouste le merle ! +15", p.x, p.y - 10, "#c8f0ff", 22); this.c.fx.gerbe(p.x, p.y, "#6a4a2a", 8, 260, 0);
    this.c.kw.joue("plumes", p.x, p.y, { intensite: 0.7 }); this.c.kw.joue("lignes", p.x, p.y, { intensite: 0.5 }); this.c.kw.ev("trouve", p.x, p.y, { points: 15 });
    this.hud();
  }

  // pluie de letchis dorés juste avant la pause, puis l'arrosoir
  lancerPluie() {
    this.c.kw.ev("niveau", this.L / 2, this.H * 0.3); // mi-parcours : palier
    this.phase = "pluie"; this.phaseT = 0; this.sorties = [];
    this.c.fx.texte("Pluie de letchis dorés !", this.L / 2, this.H * 0.2, "#ffe066", 30);
    for (const i of this.visibles()) this.sorties.push({ trou: i, type: "or", id: "letchi", vie: 1.8, max: 1.8, touche: 0 });
  }
  lancerArrosage() { this.phase = "arrosage"; this.phaseT = 0; this.sorties = []; this.arrosoir = { niveau: 0, tient: false, fini: false, ok: false }; this.hud(); }
  zoneArrosage() { const l = 0.14 + save.amelio.arrosoir * 0.04; return [0.62 - l / 2, 0.62 + l / 2]; }
  finArrosage() {
    const a = this.arrosoir; if (a.fini) return; a.fini = true; a.tient = false;
    const [z0, z1] = this.zoneArrosage(); a.ok = a.niveau >= z0 && a.niveau <= z1;
    if (a.ok) { this.pousse = 1; this.grainesPartie += 2; this.score += 30; this.compter("arrosages"); this.c.fx.texte("Bien arrosé ! Le jardin donne plus · +2 🌱", this.L / 2, this.H * 0.24, "#9cff9c", 22); this.c.sons.bon(); }
    else this.c.fx.texte(a.niveau > z1 ? "Trop d'eau, ça déborde !" : "Pas assez d'eau…", this.L / 2, this.H * 0.24, "#fff", 22);
    this.hud();
  }

  terminer(gagne: boolean) {
    if (this.fini) return; this.fini = true;
    if (gagne) this.c.kw.ev("victoire", this.L / 2, this.H * 0.4);
    // mode problèm : points ; mode trankil (la partie s'arrête à l'objectif) : 1 étoile à l'objectif, +1 avec 2 trios, +1 avec 4 trios
    const trios = this.stats.trios || 0;
    const etoiles = !gagne ? 0 : this.pb ? etoilesPour(this.score, [this.objectif, this.objectif * 1.3, this.objectif * 1.6]) : etoilesPour(trios, [0, 2, 4]) || 1;
    const jour = jourDeSuite(); const bonusJour = jour ? jour.bonus : 0;
    const g = Math.floor(this.grainesPartie) + etoiles + bonusJour; save.graines += g;
    const restants = FAITS.map((_, i) => i).filter((i) => !save.faits.includes(i)); let idx: number, neuf = false;
    if (restants.length) { idx = restants[Math.floor(this.c.rnd() * restants.length)]; save.faits.push(idx); neuf = true; } else idx = Math.floor(this.c.rnd() * FAITS.length);
    sauver();
    this.c.fin({ gagne, score: this.score, etoiles, lignes: [`+${g} 🌱 (réserve : ${save.graines})`, ...(jour ? [`🔥 ${jour.n} jours de suite : +${jour.bonus} 🌱`] : []), ...(!gagne && this.score >= this.objectif * 0.6 ? [`Presque ! Il te manquait ${Math.max(1, this.objectif - this.score)} points : retente !`] : []), ...(this.pb ? [] : [`${trios} trio${trios > 1 ? "s" : ""} (2 pour la 2e étoile, 4 pour la 3e)`])],
      savoir: { titre: neuf ? `Nouveau dans ton carnet (${save.faits.length}/${FAITS.length})` : "Le saviez-vous ?", texte: FAITS[idx] } });
  }

  maj(dt: number) {
    this.vue?.maj(dt); this.majPapillons();
    if (this.fini) return;
    this.phaseT += dt;
    if (this.phase === "arrosage") {
      const a = this.arrosoir;
      if (a.tient && !a.fini) { a.niveau = Math.min(1.05, a.niveau + dt * (0.42 + this.niveau * 0.01)); if (a.niveau >= 1.05) this.finArrosage(); }
      if (this.phaseT > 4.5) { if (!a.fini) this.finArrosage(); this.phase = "jeu"; this.prochain = 0.2; this.hud(); }
      return;
    }
    const avant = Math.ceil(this.duree - this.temps);
    this.temps += dt;
    // brume des Hauts : elle se pose sur une rangée de buissons, on cueille à l'aveugle pour le double
    if (this.frenesie > 0) { this.frenesie -= dt; if (this.frenesie <= 0) { this.frenesie = 0; this.hud(); } }
    if (this.brume) { this.brume.t -= dt; if (this.brume.t <= 0) { this.brume = null; this.hud(); } }
    else if ((this.brumeDans -= dt) <= 0 && this.phase === "jeu") { this.brumeDans = 12 + this.c.rnd() * 6; this.brume = { rang: Math.floor(this.c.rnd() * 3), t: 6 }; const q = this.trous()[this.brume.rang * 3 + 1]; this.c.kw.joue("brumePei", q.x, q.y, { intensite: 0.8 }); this.c.kw.son("vent"); this.c.fx.texte("La brume des Hauts descend", this.L / 2, this.H * 0.2, "#EAF2F5", 22); this.hud(); }
    // mode problèm : la veillée tombe aux deux tiers, chaque fruit qui sort allume une luciole un court instant
    if (this.pb && !this.veillee && this.temps > this.duree * 0.62) { this.veillee = true; this.c.nuit(0.74, 2500); this.c.kw.lucioles(18); this.c.fx.texte("La nuit tombe : suis les lucioles", this.L / 2, this.H * 0.2, "#D8FF6A", 22); }
    if (!this.pb && this.score >= this.objectif && this.phase === "jeu") { this.terminer(true); return; }
    if (Math.ceil(this.duree - this.temps) !== avant) this.hud();
    if (this.temps >= this.duree) { this.terminer(this.score >= this.objectif); return; }
    if (this.phase === "pluie") { if (this.phaseT > 2.2) this.lancerArrosage(); }
    else if (!this.pauseFaite && (this.pb ? this.temps > this.duree / 2 : this.score > this.objectif / 2)) { this.pauseFaite = true; this.lancerPluie(); }
    else {
      this.prochain -= dt;
      if (this.prochain <= 0) {
        const vis = this.visibles(), libres = Array.from({ length: 9 }, (_, i) => i).filter((i) => vis.includes(i) && !this.sorties.some((s) => s.trou === i));
        if (libres.length) {
          const trou = libres[Math.floor(this.c.rnd() * libres.length)];
          const r = this.c.rnd(), pg = this.pb ? Math.min(0.28, 0.1 + this.niveau * 0.009) : -0.1, pm = this.niveau >= 2 ? Math.max(0.04, 0.12 - save.amelio.epouvantail * 0.035) : 0;
          const type: Sortie["type"] = r < pg ? "guepe" : r < pg + 0.1 ? "gate" : r < pg + 0.1 + pm ? "merle" : r > 0.97 - this.pousse * 0.05 ? "or" : COCO && this.niveau >= 4 && r > 0.9 ? "coco" : "fruit";
          // peu de variétés à la fois pour que les trios restent possibles (3 au début, 5 au maximum)
          const choix = A_CUEILLIR.slice(0, 3 + Math.min(this.grande ? 6 : 4, Math.floor(this.niveau / 4)));
          // coup de pouce du jardin : le dernier fruit cueilli revient plus souvent, surtout après deux pareils
          const dernier = this.derniers[this.derniers.length - 1];
          const deux = this.derniers.length >= 2 && this.derniers[this.derniers.length - 2] === dernier;
          const faveur: string | null = dernier && choix.some((x) => x.id === dernier) && this.c.rnd() < (deux ? 0.6 : 0.3) ? dernier : null;
          const max = type === "merle" ? 2.2 : type === "coco" ? Math.max(1.3, 2.1 - this.niveau * 0.04) : Math.max(0.7, 1.6 - this.niveau * 0.04);
          this.sorties.push({ trou, type, id: type === "or" ? "letchi" : type === "coco" ? "coco" : (faveur ?? choix[Math.floor(this.c.rnd() * choix.length)].id), vie: max, max, touche: 0, coups: type === "coco" ? 2 : undefined });
          if (this.veillee) { const q = this.trous()[trou]; this.c.kw.eclat(q.x, q.y - q.t * 0.3, type === "guepe" ? "#FFB070" : "#D8FF6A", q.t * 0.8, 650); }
        }
        this.prochain = Math.max(0.26, 0.85 - this.niveau * 0.025) * (0.6 + this.c.rnd() * 0.8) * (this.pousse ? 0.8 : 1) * (this.frenesie > 0 ? 0.65 : 1);
      }
    }
    for (const s of this.sorties) {
      if (s.touche) s.touche += dt; else s.vie -= dt;
      // le merle qui n'a pas été chassé vole un fruit
      if (s.type === "merle" && !s.touche && s.vie <= 0 && !s.vole) { s.vole = true; this.score = Math.max(0, this.score - 10); const p = this.posSortie(s); this.c.fx.texte("Le merle a volé un fruit ! −10", p.x, p.y, "#ffb0a0", 20); if (!this.son("vol", 0.8)) this.c.sons.mauvais(); this.hud(); }
    }
    this.sorties = this.sorties.filter((s) => s.vie > -0.2 && s.touche < 0.25);
  }

  dessinerMerle(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, fuite: number) {
    // bulbul orphée : dos brun, ventre clair, huppe noire, tache rouge sur la joue et sous la queue
    ctx.save(); ctx.translate(x + fuite * t * 2, y - fuite * t * 1.5); ctx.scale(t / 100, t / 100);
    const pic = Math.sin(this.temps * 14) > 0.6 ? 6 : 0;
    ctx.fillStyle = "#6a4a2a"; ctx.beginPath(); ctx.ellipse(0, 0, 30, 20, -0.2, 0, 7); ctx.fill();
    ctx.fillStyle = "#f2ead8"; ctx.beginPath(); ctx.ellipse(4, 8, 20, 11, -0.2, 0, 7); ctx.fill();
    ctx.fillStyle = "#d8261e"; ctx.beginPath(); ctx.ellipse(-22, 12, 7, 5, 0.5, 0, 7); ctx.fill();
    ctx.fillStyle = "#5a3a20"; ctx.beginPath(); ctx.moveTo(-26, -2); ctx.lineTo(-48, -10); ctx.lineTo(-44, 6); ctx.fill();
    ctx.fillStyle = "#1a1410"; ctx.beginPath(); ctx.arc(26, -14 + pic, 13, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(20, -24 + pic); ctx.lineTo(28, -46 + pic); ctx.lineTo(34, -22 + pic); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.ellipse(30, -6 + pic, 6, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#d8261e"; ctx.beginPath(); ctx.arc(31, -10 + pic, 3.5, 0, 7); ctx.fill();
    ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(29, -17 + pic, 2.4, 0, 7); ctx.fill();
    ctx.fillStyle = "#2a2a2a"; ctx.beginPath(); ctx.moveTo(38, -14 + pic); ctx.lineTo(50, -11 + pic); ctx.lineTo(38, -9 + pic); ctx.fill();
    ctx.restore();
  }

  dessiner(ctx: CanvasRenderingContext2D) {
    const tr = this.trous();
    tr.forEach((p, i) => {
      const s = this.sorties.find((x) => x.trou === i);
      if (s) {
        const age = s.max - s.vie;
        const sortie = Math.min(1, age * 6, Math.max(0, (s.vie + 0.2) * 5)) * (s.touche && s.type !== "merle" ? 1 - s.touche * 4 : 1);
        const y = p.y - p.t * 0.35 * sortie + p.t * 0.2;
        if (s.type === "guepe") guepe(ctx, p.x, y - p.t * 0.05, p.t * 0.55, this.temps);
        else if (s.type === "merle") {
          sprite(ctx, this.c.img(A_CUEILLIR[i % 3].id), p.x - p.t * 0.12, y + p.t * 0.05, p.t * 0.45, 0, s.vole ? 0.2 : 1);
          this.dessinerMerle(ctx, p.x + p.t * 0.06, y - p.t * 0.14, p.t * 0.95, s.touche ? s.touche * 4 : 0);
          if (!s.touche && !s.vole) { ctx.save(); ctx.strokeStyle = `rgba(255,255,255,${0.5 + 0.4 * Math.sin(this.temps * 10)})`; ctx.lineWidth = 3; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(p.x - p.t * 0.4, y - p.t * 0.35); ctx.lineTo(p.x + p.t * 0.4, y + p.t * 0.05); ctx.stroke(); ctx.restore(); texteContour(ctx, "Glisse !", p.x, y - p.t * 0.45, 14, "#fff"); }
        } else {
          if (s.type === "or") { ctx.save(); const hg = ctx.createRadialGradient(p.x, y, 4, p.x, y, p.t * 0.45); hg.addColorStop(0, "rgba(255,230,120,0.8)"); hg.addColorStop(1, "rgba(255,230,120,0)"); ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(p.x, y, p.t * 0.45, 0, 7); ctx.fill(); ctx.restore(); }
          sprite(ctx, this.c.img(s.id), p.x, y, p.t * (s.type === "coco" ? 0.78 : 0.62), Math.sin(this.temps * 4 + i) * 0.1);
          if (s.type === "coco" && s.coups === 1) { ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.x - p.t * 0.12, y - p.t * 0.15); ctx.lineTo(p.x, y); ctx.lineTo(p.x - p.t * 0.05, y + p.t * 0.14); ctx.stroke(); }
          if (s.type === "or") { for (let k = 0; k < 4; k++) { const a = this.temps * 3 + k * 1.57; ctx.fillStyle = "#fff6b0"; ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * p.t * 0.34, y + Math.sin(a) * p.t * 0.34, 3 + Math.sin(this.temps * 9 + k) * 1.5, 0, 7); ctx.fill(); } }
          if (s.type === "gate") {
            ctx.save(); ctx.globalAlpha = 0.65; ctx.fillStyle = "#4a3418";
            for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc(p.x + Math.cos(k * 2.3) * p.t * 0.15, y + Math.sin(k * 1.7) * p.t * 0.13, p.t * (0.05 + (k % 3) * 0.025), 0, 7); ctx.fill(); }
            ctx.restore();
            ctx.fillStyle = "#1a1a1a"; for (let k = 0; k < 3; k++) { const a = this.temps * 6 + k * 2; ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * p.t * 0.3, y - p.t * 0.2 + Math.sin(a * 1.3) * p.t * 0.1, 2.5, 0, 7); ctx.fill(); }
          }
        }
      }
      // buisson peint (même aquarelle que le décor), qui se balance doucement
      const im = this.c.img("buisson"), bw = p.t * 1.08, bh = im && im.naturalWidth ? bw * im.naturalHeight / im.naturalWidth : bw * 0.55;
      ctx.save(); ctx.fillStyle = "rgba(40,25,10,0.28)"; ctx.beginPath(); ctx.ellipse(p.x, p.y + p.t * 0.33, bw * 0.42, p.t * 0.06, 0, 0, 7); ctx.fill(); ctx.restore();
      if (im && im.naturalWidth) { ctx.save(); ctx.translate(p.x, p.y + p.t * 0.34); ctx.rotate(Math.sin(this.temps * 1.6 + i) * 0.015); ctx.drawImage(im, -bw / 2, -bh, bw, bh); ctx.restore(); }
      if (this.pousse && Math.sin(this.temps * 5 + i) > 0.7) { ctx.fillStyle = "rgba(255,255,200,0.9)"; ctx.beginPath(); ctx.arc(p.x + Math.cos(this.temps + i) * bw * 0.3, p.y - p.t * 0.05, 2.5, 0, 7); ctx.fill(); }
    });
    this.vue?.dessiner(ctx, 0, 0, this.L, this.H);   // papillons : devant le décor et les buissons, jamais derrière
    if (this.brume) { const q = tr[this.brume.rang * 3], k = Math.min(1, this.brume.t, (6 - this.brume.t) * 2); nappeBrume(ctx, -20, q.y - q.t * 0.72, this.L + 40, q.t * 1.08, this.temps, 0.82 * Math.max(0, k)); }
    // panier des trois derniers fruits (pour viser le trio)
    const pw = 150, px = this.L / 2 - pw / 2, py = Math.max(96, tr[0].y - tr[0].t * 0.75 - 50);
    ctx.save(); ctx.fillStyle = "rgba(255,248,230,0.88)"; arrondi(ctx, px, py, pw, 46, 14); ctx.fill(); ctx.strokeStyle = "#a8742a"; ctx.lineWidth = 2; arrondi(ctx, px, py, pw, 46, 14); ctx.stroke(); ctx.restore();
    texteContour(ctx, "Trio", px + 22, py + 24, 13, "#7a4a1a");
    for (let k = 0; k < 3; k++) {
      const id = this.derniers[k], x = px + 58 + k * 34, y = py + 23;
      if (id) sprite(ctx, this.c.img(id), x, y, 30, 0, 1, false); else { ctx.strokeStyle = "rgba(120,80,30,0.35)"; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(x, y, 12, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    }
    // frénésie : liseré doré qui pulse autour de l'écran
    if (this.frenesie > 0) { ctx.save(); ctx.strokeStyle = `rgba(255,210,63,${0.35 + 0.25 * Math.sin(this.temps * 12)})`; ctx.lineWidth = 10; ctx.strokeRect(5, 5, this.L - 10, this.H - 10); ctx.restore(); }
    // trace du geste
    if (this.appui && this.trace.length > 1 && this.phase !== "arrosage") { ctx.save(); ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.beginPath(); this.trace.forEach((q, k) => (k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.stroke(); ctx.restore(); }
    if (this.phase === "arrosage") this.dessinerArrosoir(ctx);
  }
  dessinerArrosoir(ctx: CanvasRenderingContext2D) {
    const a = this.arrosoir, cx = this.L / 2, w = Math.min(300, this.L * 0.8), h = 230, x = cx - w / 2, y = this.H * 0.36;
    ctx.save(); ctx.fillStyle = "rgba(10,30,10,0.75)"; arrondi(ctx, x, y, w, h, 22); ctx.fill(); ctx.restore();
    texteContour(ctx, "L'arrosoir", cx, y + 28, 22, "#bff0ff");
    texteContour(ctx, a.fini ? (a.ok ? "Bien arrosé !" : "Raté") : "Garde le doigt appuyé, lâche dans la zone verte", cx, y + h - 18, 13, "#fff");
    const gx = cx - 30, gy = y + 48, gw = 60, gh = 140;
    ctx.save(); ctx.fillStyle = "rgba(255,255,255,0.12)"; arrondi(ctx, gx, gy, gw, gh, 10); ctx.fill();
    const [z0, z1] = this.zoneArrosage(); ctx.fillStyle = "rgba(90,208,74,0.55)"; ctx.fillRect(gx, gy + gh * (1 - z1), gw, gh * (z1 - z0));
    const n = Math.min(1, a.niveau); const eau = ctx.createLinearGradient(0, gy + gh, 0, gy); eau.addColorStop(0, "#2a8ad8"); eau.addColorStop(1, "#7ad0ff");
    ctx.fillStyle = eau; ctx.fillRect(gx + 4, gy + gh * (1 - n), gw - 8, gh * n - 4);
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; arrondi(ctx, gx, gy, gw, gh, 10); ctx.stroke(); ctx.restore();
    if (a.tient) for (let k = 0; k < 4; k++) { ctx.fillStyle = "#9ad8ff"; ctx.beginPath(); ctx.arc(gx + gw + 30 + Math.sin(this.temps * 20 + k) * 6, gy + 20 + ((this.temps * 200 + k * 30) % 120), 3, 0, 7); ctx.fill(); }
  }
}

const def: DefJeu = {
  id: "rekolt-la",
  bandeau: true,
  titre: "Rékolt la !",
  accroche: "Les fruits sortent des buissons du jardin créole : cueille, fais des trios et chasse les merles !",
  regles: [
    "Touche les fruits avant qu'ils ne se cachent. Trois fois le même fruit d'affilée : Trio !",
    "Le merle de Maurice vient voler tes fruits : glisse le doigt sur lui pour le chasser.",
    "Évite les guêpes (une piqûre = un cœur) et les fruits gâtés.",
    "10 fruits d'affilée sans erreur : Frénésie péi, points doublés ! La noix de coco demande deux touches.",
    "À mi-niveau : pluie de letchis dorés, puis l'arrosoir. Garde le doigt appuyé et lâche dans la zone verte.",
  ],
  modes: {
    trankil: ["Touche les fruits qui sortent des buissons. Trois pareils d'affilée : trio !", "Glisse le doigt sur le merle de Maurice pour le chasser.", "Ni guêpes ni chrono. Dans la brume des Hauts, les fruits comptent double. 2 trios : 2e étoile, 4 trios : 3e étoile."],
    probleme: ["Guêpes et fruits gâtés se mêlent aux fruits : une piqûre coûte un cœur.", "Dans la brume, on cueille à l'aveugle : double gain, double risque.", "La nuit tombe : chaque sortie allume une luciole un court instant."],
  },
  themeFx: "flore",
  niveaux: 150,
  iakwfx: true, echoToucher: true,
  groupes: [{ nom: "Le jardin", emoji: "🌱", debut: 1, fin: 20 }, { nom: "Le verger", emoji: "🍋", debut: 21, fin: 50 }, { nom: "Les Hauts", emoji: "🌫️", debut: 51, fin: 100 }, { nom: "La grande récolte", emoji: "🧺", debut: 101, fin: 150 }],
  theme: THEMES.jardin,
  visuels: "photos",
  images: { buisson: "/jeux/fonds/rekolt-la-buisson.webp" },
  fondHaut,
  creer: (c, n) => new Rekolt(c, n),
  progression,
};
export default def;
