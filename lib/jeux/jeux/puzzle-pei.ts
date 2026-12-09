// Puzzle péi : de vraies pièces de puzzle (avec tenons et mortaises) taillées dans les tableaux aquarelle
// des jeux Kwélafé. On fait glisser chaque pièce à sa place ; elle s'aimante quand elle est bien posée.
import { type Contexte, type DefJeu, type Jeu, type Progression, THEMES, melanger, arrondi, cheminFond } from "../commun/moteur2d";
import { paragraphe, panneau, POLICE } from "../commun/texte";
import { dessinerBouton, dans, type Bouton } from "../commun/dessins";
import { jourReunion } from "../../jour";
import { chargerKwPerf, kwPerfPret, type KwPerf } from "../commun/kwperf";

void chargerKwPerf();   // KwFX Perf : pas de temps fixe et vent par curl noise (le jeu se passe de lui s'il ne vient pas)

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
  { id: "fournaise-escape", titre: "Le volcan au crépuscule", savoir: "Le Piton de la Fournaise culmine à 2 632 mètres. Quand il est calme, on peut marcher jusqu'à son cratère sommital." },
  { id: "rekolt-la", titre: "Le jardin en terrasses", savoir: "Dans les champs de l'île, les pierres volcaniques étaient empilées en murets : elles dégageaient la terre et la retenaient sur les pentes." },
  { id: "puzzle-kaz-jacaranda", titre: "La kaz sous les jacarandas", savoir: "À La Réunion, les flamboyants rouges fleurissent en fin d'année, au début de l'été austral, et colorent les jardins autour des kaz." },
  { id: "puzzle-cascade-arc-en-ciel", titre: "La cascade et l'arc-en-ciel", savoir: "Le cirque de Salazie est célèbre pour ses nombreuses cascades, dont le Voile de la Mariée." },
  { id: "puzzle-sentier-volcan", titre: "Le sentier du volcan", savoir: "Sur les pentes du volcan, la lave refroidie forme des roches noires. Les premières plantes à y pousser sont des mousses et des lichens." },
  { id: "puzzle-sentier-cirque", titre: "Le sentier du cirque", savoir: "Les trois cirques de l'île, Mafate, Salazie et Cilaos, sont de vastes bassins creusés dans le massif du Piton des Neiges." },
  { id: "puzzle-kaz-riviere", titre: "La kaz au bord de la rivière", savoir: "Les frises de bois découpées au bord des toits des cases créoles s'appellent des lambrequins." },
  { id: "puzzle-lagon-turquoise", titre: "Le lagon turquoise", savoir: "Sur la côte ouest, une barrière de corail protège les lagons et les poissons qui y vivent." },
  { id: "case-bleue", titre: "Le chemin de la kaz", savoir: "Lontan, la cour (lakour) était la vraie pièce à vivre de la kaz : on y cuisinait, on y lavait, on y jouait." },
];

/** Un mot créole par tableau (graphie de l'Académie de La Réunion), montré à la fin de la partie. */
const MOTS: Record<string, [string, string]> = {
  "marche-des-jus": ["bazar", "le marché"], "marchand-du-bazar": ["bazar", "le marché"], "trie-le-bazar": ["boutik", "la boutique"],
  "kel-fri-sa": ["kann", "la canne"], "kosa-in-shoz": ["varang", "la véranda"], "ramasse-les-letchis": ["letchi", "le letchi"],
  "cari-parfait": ["kari", "le cari"], "gardiens-de-l-ile": ["montagn", "la montagne"], "memory-pei": ["kafé", "le café"],
  "coulee-de-lave": ["volkan", "le volcan"], "fournaise-escape": ["volkan", "le volcan"], "bazar-krush": ["zardin", "le jardin"], "rekolt-la": ["zardin", "le jardin"],
  "2048-pei": ["la mèr", "la mer"], "zarlor": ["la mèr", "la mer"], "fusion-pei": ["dolo", "l'eau"], "puzzle-cascade-arc-en-ciel": ["dolo", "l'eau"], "puzzle-kaz-jacaranda": ["kaz", "la maison"], "puzzle-kaz-riviere": ["kaz", "la maison"], "puzzle-sentier-volcan": ["volkan", "le volcan"], "puzzle-sentier-cirque": ["montagn", "la montagne"], "puzzle-lagon-turquoise": ["la mèr", "la mer"],
  "expressions-a-recoller": ["kaz", "la maison"], "memory-lontan": ["kaz", "la maison"], "case-bleue": ["lakour", "la cour"], "let-melanze": ["rougay", "le rougail"],
};

// ---------------------------------------------------------------- 150 niveaux : 10 chapitres de 15
const NB_NIVEAUX = 150;
const SONS = "/jeux-3d/commun/kwfx-sons/pei/";
const PAR_CHAPITRE = 15;
const CHAPITRES = [
  { nom: "Découverte", emoji: "🌱" }, { nom: "Balade", emoji: "🌿" }, { nom: "Promenade", emoji: "🌺" }, { nom: "Flânerie", emoji: "🌴" }, { nom: "Grand large", emoji: "🌊" },
  { nom: "Randonnée", emoji: "🥾" }, { nom: "Ascension", emoji: "⛰️" }, { nom: "Sommet", emoji: "🌋" }, { nom: "Maître puzzle", emoji: "🌟" }, { nom: "Légende de l'île", emoji: "👑" },
];
/** Tailles de puzzle (colonnes × lignes), du plus doux au plus riche : 12, 15, 20, 24, 30, 35, 42, 48 pièces. */
const TAILLES: [number, number][] = [[3, 4], [3, 5], [4, 5], [4, 6], [5, 6], [5, 7], [6, 7], [6, 8]];
/** Un même tableau revient plusieurs fois : entier, puis en détails zoomés (échelle, position dans le tableau). */
const VUES: { s: number; ax: number; ay: number; nom: string }[] = [
  { s: 1, ax: 0.5, ay: 0.5, nom: "" }, { s: 0.7, ax: 0, ay: 0, nom: "détail" }, { s: 0.7, ax: 1, ay: 1, nom: "détail" }, { s: 0.62, ax: 0.5, ay: 0.5, nom: "gros plan" },
  { s: 0.7, ax: 1, ay: 0, nom: "détail" }, { s: 0.7, ax: 0, ay: 1, nom: "détail" }, { s: 0.55, ax: 0.5, ay: 0.15, nom: "gros plan" }, { s: 0.55, ax: 0.5, ay: 0.85, nom: "gros plan" },
];
type InfoNiveau = { tab: Tableau; vue: (typeof VUES)[number]; taille: [number, number]; chapitre: number; titre: string };
function infoNiveau(n: number): InfoNiveau {
  const i = Math.max(0, Math.min(NB_NIVEAUX - 1, Math.floor(n) - 1)), c = Math.floor(i / PAR_CHAPITRE), w = (i % PAR_CHAPITRE) / (PAR_CHAPITRE - 1);
  const tab = TABLEAUX[(i * 7) % TABLEAUX.length], vue = VUES[Math.floor(i / TABLEAUX.length) % VUES.length];
  const taille = TAILLES[Math.min(TAILLES.length - 1, Math.floor(c * 0.65 + w * 1.3))];
  return { tab, vue, taille, chapitre: c, titre: vue.nom ? `${tab.titre} (${vue.nom})` : tab.titre };
}

// ---------------------------------------------------------------- progression : tableau du jour, album, jours de suite
// Que des cadeaux : jamais de reproche. Une série ne se perd pas pour 2 jours d'oubli (2 jours cyclone).
const CLE = "puzzlepei_v1";
type Sauvegarde = { sansAide?: boolean; album: string[]; serie: number; dernier: string; jour: { date: string; fait: boolean } | null };
let save: Sauvegarde = { album: [], serie: 0, dernier: "", jour: null };
function charger() { try { const v = JSON.parse(localStorage.getItem(CLE) || "null"); if (v && typeof v === "object") save = { ...save, ...v, album: Array.isArray(v.album) ? v.album : [] }; } catch { /* rien */ } }
function sauver() { try { localStorage.setItem(CLE, JSON.stringify(save)); } catch { /* rien */ } }
if (typeof window !== "undefined") charger();
const jourNum = (d: string) => Math.floor(Date.parse(d + "T00:00:00Z") / 86400e3);
/** Le tableau du jour : le même pour tout le monde ce jour-là (niveau de 1 à 45, des tableaux doux). */
function niveauDuJour(): number { return (jourNum(jourReunion()) % 45) + 1; }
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
  defi: () => { const n = niveauDuJour(), t = infoNiveau(n); return jourFait() ? `Tableau du jour réussi : « ${t.titre} ». À demain pour le suivant !` : `Tableau du jour : « ${t.titre} » (niveau ${n}) · une page d'album offerte`; },
  boutique: () => [],
  acheter: () => false,
  nomCarnet: "Album des tableaux",
  texteCarnet: (o, t) => `${o}/${t} tableaux dans ton album. Chaque tableau fini t'apprend une chose sur l'île.`,
  carnet: () => ({ titre: "Album des tableaux", total: TABLEAUX.length, pages: TABLEAUX.map((t) => (save.album.includes(t.id) ? `${t.titre} : ${t.savoir}` : null)) }),
  niveauDuJour: () => ({ niveau: niveauDuJour(), fait: jourFait(), titre: infoNiveau(niveauDuJour()).titre }),
};
const fmt = (s: number) => { const m = Math.floor(s / 60), r = Math.round(s % 60); return m ? `${m} min${r ? ` ${r} s` : ""}` : `${r} s`; };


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
  t: Tableau; cols: number; ligs: number; info: InfoNiveau;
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
  aide: Bouton = { x: 0, y: 0, w: 104, h: 40, texte: "Modèle", actif: true, appui: 0, couleur: "#2e7d4f" };
  rangeur: Bouton = { x: 0, y: 0, w: 96, h: 40, texte: "Ranger", actif: true, appui: 0, couleur: "#b8742a" };
  eBac = 0.6; eBacCible = 0.6;
  sans: Bouton = { x: 0, y: 0, w: 100, h: 40, texte: "Sans aide", actif: true, appui: 0, couleur: "#4a5560" };
  indiceUtilise = false; yBoutons = 0;
  piste: Bouton = { x: 0, y: 0, w: 96, h: 40, texte: "Indice", actif: true, appui: 0, couleur: "#7b4fa0" };
  coup: { p: Piece; t: number } | null = null;         // « Indice » : une pièce et sa place brillent, sans aucune pénalité
  attenteIndice = 0;                                   // petit temps de repos entre deux indices
  cadreDit = false;                                    // le cadre (tous les bords) est posé
  petales: { x: number; y: number; r: number; v: number; t: number; c: string }[] = [];
  imageTab: HTMLImageElement | null = null;            // le tableau de la partie, chargé à la demande (pas les 26 d'un coup)
  P: KwPerf | null = kwPerfPret(); pas: { avancer: (dt: number) => number } | null = null;                         // échelle des pièces du bac (elles grossissent quand il en reste peu)
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme";
    this.info = infoNiveau(niveau); this.t = this.info.tab;
    if (typeof Image !== "undefined" && !c.img(this.t.id)) { const im = new Image(); im.decoding = "async"; im.src = cheminFond(this.t.id); this.imageTab = im; }
    // sons ElevenLabs de Puzzle péi : préchargés dès le début
    c.sons.prechargerFichiers?.(["clac", "indice", "cadre", "chapitre"].map((x) => SONS + "puzzle-" + x + ".mp3"));
    // sur un téléphone, le bac ne peut pas accueillir plus de 35 pièces lisibles : les grands puzzles (42 et 48 pièces) sont pour les tablettes
    const capacite = Math.min(c.L, c.H) >= 600 ? 48 : 35;
    let taille = this.info.taille;
    if (taille[0] * taille[1] > capacite) taille = [...TAILLES].reverse().find(([a, b]) => a * b <= capacite) || taille;
    [this.cols, this.ligs] = taille;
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
    // pétales d'hibiscus, de frangipanier et de bougainvillier qui flottent doucement derrière le jeu
    const cols = ["#e8344a", "#fff3d6", "#f06aa8", "#ffd34e"];
    for (let k = 0; k < 14; k++) this.petales.push({ x: c.rnd() * this.L, y: c.rnd() * this.H, r: 4 + c.rnd() * 4, v: 8 + c.rnd() * 10, t: c.rnd() * 10, c: cols[k % cols.length] });
    if (this.P) this.pas = this.P.pasFixe({ pas: 1 / 60, maj: (d) => this.etape(d) });
    this.hud();
  }
  get total() { return this.pieces.length; }
  /** Tableau dessiné en transparence : tout le long en « trankil », jamais en « problèm ». */
  get facile() { return !this.pb && !this.sansAide; }
  /** « Sans aide » : ni modèle, ni indice, ni brillance, ni image en transparence ; le plateau est blanc. Choix gardé d'une partie à l'autre. */
  get sansAide() { return !!save.sansAide; }
  get serre() { return this.pb || this.sansAide; }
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
    const paysage = this.L > this.H * 1.05;
    // en paysage : le plateau commence sous les boutons ronds du haut, le bac sous la bulle d'objectif ; en portrait, le plateau sous la bulle
    const haut = paysage ? 72 : Math.max(this.H * 0.155, 140);
    const ratio = 2 / 3;                                    // les tableaux sont en portrait 2:3
    // Marges : pièces et bouton restent loin des bords (gestes du système sur iPhone et iPad)
    if (paysage) {
      this.bh = this.H - haut - 22; this.bw = this.bh * ratio;
      if (this.bw > this.L * 0.5) { this.bw = this.L * 0.5; this.bh = this.bw / ratio; }
      this.bx = 28; this.by = haut + (this.H - haut - 22 - this.bh) / 2;
      const hz = 142;                                       // le bac commence sous la bulle d'objectif ; ses boutons et le titre sont sur cette ligne
      this.zone = { x: this.bx + this.bw + 30, y: hz + 46, w: this.L - (this.bx + this.bw + 30) - 28, h: this.H - 56 - (hz + 46) };
    } else {
      // plus il y a de pièces, plus le bac a besoin de place : le plateau rétrécit un peu
      const part = this.total >= 30 ? 0.42 : this.total >= 20 ? 0.46 : 0.5;
      this.bh = Math.min(this.H * part, (this.L - 40) / ratio); this.bw = this.bh * ratio;
      this.bx = (this.L - this.bw) / 2; this.by = haut + 8;
      const y0 = this.by + this.bh + 16;
      this.zone = { x: MARGE, y: y0, w: this.L - MARGE * 2, h: this.H - y0 - 66 };   // le bandeau du site occupe le bas de l'écran
    }
    this.pw = this.bw / this.cols; this.ph = this.bh / this.ligs;
    // boutons « Modèle » et « Ranger » en haut du bac ; les pièces sont rangées sous eux
    this.yBoutons = paysage ? 142 : this.zone.y;
    this.placerBoutons();
    if (!paysage) { this.zone.y += this.aide.h + 6; this.zone.h -= this.aide.h + 6; }
    for (const p of this.pieces) if (p.posee) { p.x = this.bx + p.col * this.pw; p.y = this.by + p.lig * this.ph; }
    this.ranger(true, false);                               // après un changement d'écran, tout retourne dans le bac
    this.eBac = this.eBacCible;
  }
  /** Rangée de boutons du bac : Sans aide, Indice, Ranger, Modèle (de gauche à droite) ; en mode « sans aide », seuls Sans aide et Ranger restent. */
  placerBoutons() {
    const y = this.yBoutons, gap = 6;
    const liste = this.sansAide ? [this.rangeur, this.sans] : [this.aide, this.piste, this.rangeur, this.sans];
    const ideal: Record<string, number> = { Modèle: 84, Indice: 76, Ranger: 80, "Sans aide": 104, "Avec aide": 104 };
    this.sans.texte = this.sansAide ? "Avec aide" : "Sans aide";
    let tot = liste.reduce((a, b) => a + (ideal[b.texte] || 90), 0) + gap * (liste.length - 1);
    const k = Math.min(1, this.zone.w / tot);
    let x = this.zone.x + this.zone.w;
    for (const b of liste) { b.w = (ideal[b.texte] || 90) * k; x -= b.w; b.x = x; b.y = y; x -= gap; }
    this.piste.y = this.aide.y = y;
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
    if (dans(x, y, this.sans)) {
      this.sans.appui = 1; save.sansAide = !save.sansAide; sauver(); this.modele = false; this.coup = null; this.indice = null; this.c.sons.clic();
      if (this.sansAide) this.c.kw.ev?.("presque", this.sans.x + this.sans.w / 2, this.sans.y); this.placerBoutons(); return;
    }
    if (!this.sansAide && dans(x, y, this.aide)) { this.aide.appui = 1; this.modele = true; this.modeleUtilise = true; this.c.sons.clic(); return; }
    if (!this.sansAide && dans(x, y, this.piste)) { this.piste.appui = 1; this.indiceUtilise = true; this.donnerIndice(); return; }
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
    const haut = Math.min(this.H * 0.12, this.by);      // jamais plus bas que le haut du plateau : la rangée du haut doit rester atteignable
    p.y = Math.max(haut, Math.min(Math.max(haut, this.H - this.ph - 28), p.y));
  }
  move(x: number, y: number) {
    if (!this.prise) return;
    const p = this.prise;
    p.x = x - this.dx; p.y = y - this.dy;
    // aimant doux : près de sa place, la pièce est attirée vers elle (on la sent « tomber » au bon endroit)
    const c = this.cible(p), d = Math.hypot(p.x - c.x, p.y - c.y), rayon = Math.min(this.pw, this.ph) * (this.serre ? 0.55 : 0.9);
    if (d < rayon) { const k = (1 - d / rayon) * (this.serre ? 0.18 : 0.38); p.x += (c.x - p.x) * k; p.y += (c.y - p.y) * k; }
    this.limiter(p);
  }
  /** « Indice » : la place d'une pièce brille et la pièce aussi. Jamais de pénalité : les étoiles ne changent pas. */
  donnerIndice() {
    if (this.fini || this.attenteIndice > 0) return;
    const restantes = this.pieces.filter((q) => !q.posee && q !== this.prise);
    if (!restantes.length) return;
    const voisine = (q: Piece) => this.pieces.some((o) => o.posee && Math.abs(o.col - q.col) + Math.abs(o.lig - q.lig) === 1);
    const bord = (q: Piece) => q.col === 0 || q.lig === 0 || q.col === this.cols - 1 || q.lig === this.ligs - 1;
    // d'abord une pièce qui touche déjà le puzzle, sinon un bord, sinon n'importe laquelle
    const v = restantes.filter(voisine), b = restantes.filter(bord);
    const choix = v.length ? v : b.length ? b : restantes;
    const p = choix[Math.floor(this.c.rnd() * choix.length)];
    this.coup = { p, t: 3.2 }; this.attenteIndice = 5; this.piste.actif = false;
    const c = this.cible(p); if (!this.c.sons.fichier(SONS + "puzzle-indice.mp3", 0.85)) this.c.sons.pop(2); this.c.kw.joue("anneau", c.x + this.pw / 2, c.y + this.ph / 2, { intensite: 0.35 });
  }
  up() {
    this.aide.appui = 0; this.rangeur.appui = 0; this.piste.appui = 0; this.sans.appui = 0; this.modele = false;
    const p = this.prise; if (!p) return;
    this.prise = null;
    const c = this.cible(p), tol = Math.min(this.pw, this.ph) * (this.serre ? 0.26 : 0.4);
    if (Math.abs(p.x - c.x) < tol && Math.abs(p.y - c.y) < tol) {
      p.x = c.x; p.y = c.y; p.posee = true; p.eclat = 1; this.posees++;
      this.serie++; this.meilleureSerie = Math.max(this.meilleureSerie, this.serie);
      const mult = Math.min(4, 1 + Math.floor(this.serie / 4));
      this.score += 50 + Math.max(0, 30 - Math.floor(this.temps / 10)) + (mult - 1) * 10;
      this.ordre.splice(this.ordre.indexOf(p), 1); this.ordre.unshift(p);  // les pièces posées passent dessous
      // le « clac » ElevenLabs de la pièce posée, un peu plus aigu à mesure que le tableau se remplit (le son synthétisé reste en secours)
      if (!this.c.sons.fichier(SONS + "puzzle-clac.mp3", 0.9, 0.92 + Math.min(8, Math.floor(this.posees / 3)) * 0.03)) this.c.sons.fusion(Math.min(8, Math.floor(this.posees / 3)));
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
      // le cadre (tous les bords) est posé : un petit éclat doux et un bonus
      if (!this.cadreDit && this.pieces.every((q) => q.posee || !(q.col === 0 || q.lig === 0 || q.col === this.cols - 1 || q.lig === this.ligs - 1))) {
        this.cadreDit = true; this.c.sons.fichier(SONS + "puzzle-cadre.mp3", 0.85);
        if (this.posees < this.total) { this.c.kw.banniere("Le cadre est fini ! +40", 0.5); this.c.kw.joue("etoiles", this.L / 2, this.by + this.bh / 2, { intensite: 0.45, couleur: "#FFE066" }); this.score += 40; }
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
    const lignes = [`« ${this.info.titre} » est complet : ${this.total} pièces en ${fmt(this.temps)}.`];
    const mot = MOTS[this.t.id]; if (mot) lignes.push(`Mot créole du tableau : « ${mot[0]} », ${mot[1]}.`);
    const finChapitre = this.niveau % PAR_CHAPITRE === 0;
    if (finChapitre) { const ch = CHAPITRES[this.info.chapitre]; lignes.push(`${ch.emoji} Chapitre « ${ch.nom} » terminé : bravo ! +150`); this.score += 150; }
    // défi de la partie : finir sans regarder le modèle (le tableau est d'abord dessiné en transparence aux niveaux 1 à 9)
    if (!this.modeleUtilise) { this.score += 60; lignes.push("Défi réussi : sans regarder le modèle ! +60"); }
    if (this.sansAide && !this.indiceUtilise) { this.score += 40; lignes.push("Sans aucune aide : bravo ! +40"); }
    // prochaine étoile : toujours une invitation, jamais un reproche
    if (e < 3) { const cible = this.total * (e === 2 ? 8 : 15) * this.rythme; lignes.push(`Pour ${e === 2 ? "★★★" : "★★"} : finis en moins de ${fmt(cible)}.`); }
    // tableau du jour, album et jours de suite
    if (ajouterAlbum(this.t.id)) lignes.push("Une nouvelle page s'ouvre dans ton album des tableaux !");
    if (this.niveau === niveauDuJour() && !jourFait()) {
      const n = validerJour(); this.score += 100;
      lignes.push(`Tableau du jour réussi ! +100 · ${n} jour${n > 1 ? "s" : ""} de suite`);
    }
    this.c.fx.texte(this.info.titre, this.L / 2, this.by + this.bh / 2, "#ffe066", 28);
    this.c.kw.joue("etoiles", this.L / 2, this.by + this.bh / 2, { intensite: 0.5 + e * 0.15, couleur: "#FFE066" });
    this.c.kw.joue("confettis", this.L / 2, this.by + this.bh * 0.3, { intensite: 0.5 + e * 0.15 });
    if (e === 3) this.c.kw.onoma("FIOUu !!!", this.L / 2, this.by + this.bh * 0.15, 0.8);
    if (finChapitre) { this.c.sons.fichier(SONS + "puzzle-chapitre.mp3", 0.9); this.c.kw.joue("anneau", this.L / 2, this.by + this.bh / 2, { intensite: 1 }); this.c.kw.joue("confettis", this.L / 2, this.by + this.bh * 0.5, { intensite: 1 }); this.c.kw.banniere(`Chapitre « ${CHAPITRES[this.info.chapitre].nom} » terminé !`, 1.2); }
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
    const W = im.naturalWidth, Ht = im.naturalHeight, r = this.bw / this.bh, v = this.info.vue;
    let bw = W, bh = W / r;
    if (bh > Ht) { bh = Ht; bw = Ht * r; }
    const rw = bw * v.s, rh = bh * v.s;                    // un détail ne prend qu'une partie de la zone qui couvre le plateau
    return { rx: (W - bw) / 2 + (bw - rw) * v.ax, ry: (Ht - bh) / 2 + (bh - rh) * v.ay, rw, rh };
  }
  /** Avance la partie : par pas fixes de 1/60 s quand KwFX Perf est chargé. */
  maj(dt: number) { const d = Math.min(dt, 0.1); if (this.pas) this.pas.avancer(d); else this.etape(d); }
  etape(dt: number) {
    if (this.attenteIndice > 0) { this.attenteIndice = Math.max(0, this.attenteIndice - dt); this.piste.actif = this.attenteIndice <= 0; }
    if (this.coup) { this.coup.t -= dt; if (this.coup.t <= 0 || this.coup.p.posee) this.coup = null; }
    for (const q of this.petales) {
      q.t += dt;
      const w = this.P ? this.P.curl2(q.x * 0.006, q.y * 0.006, q.t * 0.2, 11) : { x: Math.sin(q.t * 0.7 + q.r), y: Math.cos(q.t * 0.5) * 0.4 };
      q.x += (w.x * 14 + 6) * dt; q.y += (q.v * 0.55 + w.y * 8) * dt;
      if (q.y > this.H + 12) { q.y = -12; q.x = this.c.rnd() * this.L; }
      if (q.x > this.L + 12) q.x = -12; else if (q.x < -12) q.x = this.L + 12;
    }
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
    } else if (this.coup) { p = this.coup.p; force = Math.min(1, this.coup.t / 0.8); }
    else if (this.indice) { p = this.indice.p; force = Math.min(1, this.indice.t / 0.6); }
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
    const im = this.c.img(this.t.id) || this.imageTab || undefined;
    // pétales qui flottent derrière le plateau
    ctx.save(); ctx.globalAlpha = 0.5;
    for (const q of this.petales) { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.t * 0.8 + q.r); ctx.fillStyle = q.c; ctx.beginPath(); ctx.ellipse(0, 0, q.r, q.r * 0.55, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    ctx.restore();
    // plateau
    panneau(ctx, this.bx - 8, this.by - 8, this.bw + 16, this.bh + 16, "rgba(255,248,232,0.95)", 14);
    ctx.fillStyle = this.sansAide ? "#ffffff" : "rgba(90,60,30,0.12)"; ctx.fillRect(this.bx, this.by, this.bw, this.bh);
    if (im && im.complete && (this.facile || this.modele || this.fini)) {
      ctx.save(); ctx.globalAlpha = this.fini ? Math.min(1, this.finAnim * 1.5) : this.modele ? 0.9 : 0.22;
      const z = this.zoneImage(im);
      ctx.drawImage(im, z.rx, z.ry, z.rw, z.rh, this.bx, this.by, this.bw, this.bh); ctx.restore();
    }
    ctx.strokeStyle = this.sansAide ? "rgba(120,120,120,0.28)" : "rgba(90,60,30,0.18)"; ctx.lineWidth = 1;
    for (let k = 1; k < this.cols; k++) { ctx.beginPath(); ctx.moveTo(this.bx + k * this.pw, this.by); ctx.lineTo(this.bx + k * this.pw, this.by + this.bh); ctx.stroke(); }
    for (let l = 1; l < this.ligs; l++) { ctx.beginPath(); ctx.moveTo(this.bx, this.by + l * this.ph); ctx.lineTo(this.bx + this.bw, this.by + l * this.ph); ctx.stroke(); }
    // titre du tableau dans le bac
    ctx.font = `900 14px ${POLICE}`; ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.textAlign = "left"; ctx.textBaseline = "top";
    if (this.L > this.H * 1.05) {
      const libre = Math.min(this.sans.x, this.rangeur.x, this.aide.x, this.piste.x) - 12 - this.zone.x; let taille = 14;
      ctx.font = `900 ${taille}px ${POLICE}`;
      while (taille > 10 && ctx.measureText(this.info.titre).width > libre) { taille--; ctx.font = `900 ${taille}px ${POLICE}`; }
      ctx.textBaseline = "middle"; ctx.fillText(this.info.titre, this.zone.x, this.aide.y + this.aide.h / 2);
    }
    if (!im || !im.complete) { paragraphe(ctx, "Chargement du tableau…", this.L / 2, this.by + this.bh / 2, this.bw, 16, "#7a5a3a"); return; }
    if (!this.sansAide) this.dessinerPlaceQuiBrille(ctx);
    if (!(this.modele && !this.fini)) for (const p of this.ordre) this.dessinerPiece(ctx, p, im, p === this.prise);
    this.dessinerReflet(ctx);
    if (!this.sansAide && this.coup && !this.coup.p.posee && !this.prise) {   // la pièce de l'indice, dans le bac, respire en doré
      const p = this.coup.p, e = this.echelle(p), pulse = 0.6 + 0.4 * Math.sin(this.temps * 8);
      ctx.save(); ctx.translate(p.x + this.pw / 2, p.y + this.ph / 2); ctx.scale(e, e); ctx.translate(-this.pw / 2, -this.ph / 2);
      this.chemin(ctx, p, this.pw, this.ph); ctx.shadowColor = "rgba(255,214,90,1)"; ctx.shadowBlur = 18; ctx.lineWidth = 3.5; ctx.strokeStyle = `rgba(255,236,150,${pulse})`; ctx.stroke(); ctx.restore();
    }
    if (!this.fini) {
      if (!this.sansAide) { dessinerBouton(ctx, this.piste, this.temps); dessinerBouton(ctx, this.aide, this.temps); }
      dessinerBouton(ctx, this.rangeur, this.temps);
      dessinerBouton(ctx, this.sans, this.temps);
      if (this.modele) { ctx.fillStyle = "rgba(0,0,0,0.55)"; arrondi(ctx, this.bx + 10, this.by + 10, 190, 30, 15); ctx.fill(); ctx.font = `800 13px ${POLICE}`; ctx.fillStyle = "#fff"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText("Lâche le bouton pour jouer", this.bx + 22, this.by + 25); }
    }
  }
}

const def: DefJeu = {
  id: "puzzle-pei",
  bandeau: true,
  titre: "Puzzle péi",
  accroche: "Reconstitue les tableaux de La Réunion : marchés, volcan, champs de cannes, varangue, kaz lontan… 150 niveaux tout en douceur.",
  regles: [
    "Fais glisser chaque pièce à sa place sur le plateau : elle s'aimante quand elle est bien posée.",
    "Garde le doigt sur « Modèle » pour revoir le tableau entier. Touche « Ranger » pour remettre les pièces en ordre dans le bac.",
    "150 niveaux en 10 chapitres : de 12 à 48 pièces, avec des détails et des gros plans de chaque tableau. Quand une pièce approche de sa place, la place brille et la pièce est attirée.",
    "Un coup de main ? Touche «\u00a0Indice\u00a0» : une pièce et sa place brillent, sans aucune pénalité. Finis le cadre pour un petit bonus !",
    "Envie de te débrouiller seul ? Touche «\u00a0Sans aide\u00a0» : plus de modèle, plus d'indice, plus de brillance, et le plateau devient tout blanc. « Avec aide » les ramène.",
    "Plus tu vas vite, plus tu gagnes d'étoiles, et chaque nouvelle étoile rapporte des letchis. Un tableau du jour t'attend chaque matin.",
  ],
  niveaux: NB_NIVEAUX,
  groupes: CHAPITRES.map((c, k) => ({ nom: c.nom, emoji: c.emoji, debut: k * PAR_CHAPITRE + 1, fin: (k + 1) * PAR_CHAPITRE })),
  modes: {
    trankil: ["Le tableau est dessiné en transparence : tu peux t'en servir comme guide.", "Les pièces s'aimantent largement, et la place brille quand tu approches. «\u00a0Indice\u00a0» est toujours là.", "Pas de course : le temps pour les étoiles est plus généreux."],
    probleme: ["Plus de tableau en transparence : garde le doigt sur « Modèle » pour regarder.", "Les pièces ne s'aimantent que très près de leur place.", "Pose-les d'affilée sans en lâcher une à côté : les séries rapportent des points."],
  },
  themeFx: "lagon", iakwfx: true,
  sigFx: { succes: ["etoiles", "eclat"], grand: ["etoiles", "anneau", "confettis"] },
  theme: THEMES.lagon,
  images: {},   // chaque partie charge seulement son tableau (voir imageTab)
  creer: (c, n) => new Puzzle(c, n),
  progression,
};
export default def;
