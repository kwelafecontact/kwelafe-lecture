// Mon potager péi : on prépare vraiment la terre. Il faut enlever les mauvaises herbes, gratter la terre dure, faire un trou,
// mettre la graine, arroser, puis récolter la commande du marché. Les gestes viennent des jeux de ferme étudiés par iakwfx
// (cycle de gestes, croissance visible, arrosage sans punition, commandes) et des guides de jardinage de La Réunion
// (désherber sur sol humide, paillage). Aucun achat, aucune plante qui meurt : le manque d'eau ou d'entretien ralentit seulement.
import { type Contexte, type DefJeu, type Jeu, THEMES, texteContour, arrondi } from "../commun/moteur2d";
import { creerProgression, etoiles3, emoji, bouton, dedans, disposition, graine, borne, montagnes, MARGE, type Zone } from "../commun/action-pei";

// ---------------------------------------------------------------------------------------------------------------------
// Les cultures (durées raccourcies pour jouer ; la fiche du carnet donne le vrai savoir)
// ---------------------------------------------------------------------------------------------------------------------
type Culture = { id: string; nom: string; e: string; duree: number; soif: number; niveau: number };
const CULTURES: Culture[] = [
  { id: "carotte", nom: "carotte", e: "🥕", duree: 16, soif: 1.0, niveau: 1 },
  { id: "tomate", nom: "tomate", e: "🍅", duree: 20, soif: 1.1, niveau: 1 },
  { id: "brede", nom: "brède mafane", e: "🌿", duree: 12, soif: 0.9, niveau: 1 },
  { id: "chou", nom: "chou", e: "🥬", duree: 18, soif: 1.0, niveau: 4 },
  { id: "piment", nom: "piment", e: "🌶️", duree: 22, soif: 0.8, niveau: 8 },
  { id: "chouchou", nom: "chouchou", e: "🍐", duree: 26, soif: 1.1, niveau: 12 },
  { id: "patate", nom: "patate douce", e: "🍠", duree: 24, soif: 0.8, niveau: 18 },
  { id: "ananas", nom: "ananas", e: "🍍", duree: 32, soif: 0.7, niveau: 25 },
  { id: "songe", nom: "songe", e: "🌱", duree: 28, soif: 1.4, niveau: 32 },
  { id: "fraise", nom: "fraise", e: "🍓", duree: 18, soif: 1.2, niveau: 40 },
];
for (const c of CULTURES) c.duree = Math.round(c.duree * 0.75);   // un agriculteur pressé : le jeu doit rester vif
const NIVEAU_PAILLAGE = 6;
/** Couleur du jus et des éclats à la coupe, par culture. */
const JUS = ["#ff8a2a", "#e63a2e", "#4cae3d", "#9bd36b", "#d62a1e", "#8bd35a", "#b57ad8", "#ffcf3d", "#8c6a3d", "#ff4f6b"];
const DELAI_AIDE = 0.9;   // iakwfx : le joueur ne reste jamais plus de 1,5 s sans savoir quoi faire
const GR = 6;             // la terre dure se gratte par petits carreaux (6 x 6) : toute la surface doit être nettoyée
const TAPS_TROU = 4;      // un trou se creuse en tapotant plusieurs fois
const TERRE = ["#4b2f19", "#6a4326", "#7d5330", "#94683e", "#b38655"];
type Touffe = { x: number; y: number; h: number; hp: number; sh: number; cd: number; ph: number };
/** Terre, feuille ou brin qui tombe vers le bas après un geste. */
type Miette = { x: number; y: number; vx: number; vy: number; t: number; vie: number; r: number; rot: number; vr: number; k: "terre" | "feuille" | "brin"; col: string };
/** Distance d'un point à un segment : le doigt qui glisse n'oublie aucune touffe, même s'il va vite. */
function dSeg(px: number, py: number, x0: number, y0: number, x1: number, y1: number) {
  const dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy;
  const u = l > 0 ? Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / l)) : 0;
  return Math.hypot(px - (x0 + u * dx), py - (y0 + u * dy));
}
function mixHex(a: string, b: string, t: number) {
  const f = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = f(a), y = f(b), u = Math.max(0, Math.min(1, t));
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * u).toString(16).padStart(2, "0")).join("");
}

const FAITS = [
  { titre: "La carotte", texte: "La carotte aime une terre meuble et sans cailloux : c'est pour cela qu'on gratte bien le sol avant de semer." },
  { titre: "La tomate", texte: "La tomate a besoin de beaucoup de soleil pour devenir rouge et sucrée. On la récolte quand elle est bien colorée." },
  { titre: "La brède mafane", texte: "La brède mafane fait picoter la langue. Elle est connue à La Réunion pour le bouillon de brèdes et le rougail." },
  { titre: "Le chou", texte: "Le chou aime la fraîcheur, une terre riche et un arrosage régulier. Ses feuilles serrées forment une pomme bien ronde." },
  { titre: "Le piment", texte: "Un tout petit piment suffit à relever un rougail ou un carri : on le met toujours en petite quantité sur la table." },
  { titre: "Le chouchou", texte: "Le chouchou pousse en liane, sur une treille. On mange le fruit, mais aussi les jeunes pousses, appelées brèdes chouchou." },
  { titre: "La patate douce", texte: "On plante la patate douce avec une bouture de liane. Ses jeunes feuilles se mangent aussi en brèdes." },
  { titre: "L'ananas", texte: "L'ananas Victoria est une variété réputée de La Réunion. On peut le replanter à partir de la couronne de feuilles du fruit." },
  { titre: "Le songe", texte: "Le songe est le taro de La Réunion. Il aime la terre bien humide. On mange le tubercule et aussi les feuilles, les brèdes songe." },
  { titre: "La fraise", texte: "La fraise aime la fraîcheur. On la plante en rangs, souvent sur un paillage qui garde l'humidité et protège les fruits." },
  { titre: "Désherber après la pluie", texte: "Il est plus facile de désherber sur un sol humide : les racines sortent entières. On arrache les herbes avant qu'elles montent en graines." },
  { titre: "Le paillage", texte: "Le paillage est une couche de paille ou de feuilles posée sur la terre. Il garde l'humidité et limite les mauvaises herbes." },
  { titre: "Pourquoi gratter la terre ?", texte: "Une terre meuble laisse passer l'eau et l'air, et les racines s'enfoncent mieux. On dit qu'on ameublit le sol." },
  { titre: "Les plantes amies", texte: "Deux légumes différents côte à côte se protègent et se partagent la terre : on appelle cela le compagnonnage. Un jardin varié pousse souvent mieux qu'un rang de la même plante." },
  { titre: "Les abeilles", texte: "Les abeilles butinent les fleurs et transportent le pollen d'une fleur à l'autre : c'est la pollinisation. Sans elles, beaucoup de légumes donneraient moins de fruits." },
  { titre: "Une commande, des légumes variés", texte: "Cultiver plusieurs légumes différents sur un jardin aide à garder une terre en bonne santé. Chaque plante a ses besoins." },
];
const DEFIS = [
  { txt: "Récolte 8 légumes en une partie", cle: "recoltes", cible: 8 },
  { txt: "Récolte 3 légumes superbes (soin parfait)", cle: "superbes", cible: 3 },
  { txt: "Arrache 15 mauvaises herbes", cle: "herbes", cible: 15 },
  { txt: "Arrose 14 fois", cle: "arrosages", cible: 14 },
  { txt: "Enchaîne 10 gestes de suite", cle: "chaine", cible: 10 },
];
const P = creerProgression("potager-pei", "Carnet du potager", DEFIS, FAITS, "🥕");

// ---------------------------------------------------------------------------------------------------------------------
// Les outils
// ---------------------------------------------------------------------------------------------------------------------
const OUTILS = [
  { id: "herbes", nom: "🌿 Herbes", court: "désherber" },
  { id: "gratter", nom: "⛏️ Gratter", court: "gratter" },
  { id: "trouer", nom: "🕳️ Trouer", court: "trouer" },
  { id: "semer", nom: "🌱 Semer", court: "semer" },
  { id: "arroser", nom: "💧 Arroser", court: "arroser" },
  { id: "recolter", nom: "🧺 Récolter", court: "récolter" },
  { id: "pailler", nom: "🌾 Pailler", court: "pailler" },
] as const;
type IdOutil = (typeof OUTILS)[number]["id"];

type Etat = "herbes" | "dure" | "meuble" | "trou" | "graine" | "pousse" | "mur";
type Case = {
  e: Etat; herbe: number; gratte: number; crop: number; age: number; eau: number; germe: number;
  herbette: number; paille: boolean; sec: number; envahie: number; pulse: number; sec_t: number; arro: number;
  tf: Touffe[]; tfN: number; tfPret: boolean; gen: number; gr: number[]; grN: number; fo: number; t0: number;
};
const neuve = (herbe: number): Case => ({ e: "herbes", herbe, gratte: 0, crop: -1, age: 0, eau: 0, germe: 0, herbette: 0, paille: false, sec: 0, envahie: 0, pulse: 0, sec_t: 0, arro: 0, tf: [], tfN: 0, tfPret: false, gen: 0, gr: [], grN: 0, fo: 0, t0: -1 });

const MESSAGES: Record<Etat, string> = {
  herbes: "Il faut d'abord enlever les mauvaises herbes.",
  dure: "La terre est dure : gratte-la d'abord.",
  meuble: "Fais un trou avec le plantoir.",
  trou: "Mets une graine dans le trou.",
  graine: "Arrose la graine pour qu'elle germe.",
  pousse: "Elle pousse. Pense à l'arroser.",
  mur: "C'est mûr : récolte !",
};

// ---------------------------------------------------------------------------------------------------------------------
// Dessin d'un légume (emoji ou forme dessinée quand l'emoji ne ressemble pas)
// ---------------------------------------------------------------------------------------------------------------------
function dessinLegume(ctx: CanvasRenderingContext2D, cu: Culture, x: number, y: number, s: number, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  if (cu.id === "chouchou") {
    ctx.fillStyle = "#8fcf6a"; ctx.strokeStyle = "#4f8a3a"; ctx.lineWidth = Math.max(2, s * 0.05);
    ctx.beginPath(); ctx.moveTo(0, -s * 0.42);
    ctx.bezierCurveTo(s * 0.22, -s * 0.3, s * 0.38, s * 0.1, s * 0.2, s * 0.38);
    ctx.quadraticCurveTo(0, s * 0.48, -s * 0.2, s * 0.38);
    ctx.bezierCurveTo(-s * 0.38, s * 0.1, -s * 0.22, -s * 0.3, 0, -s * 0.42); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#5a9a45"; ctx.beginPath(); ctx.moveTo(0, -s * 0.3); ctx.lineTo(0, s * 0.3); ctx.stroke();
  } else if (cu.id === "songe") {
    ctx.fillStyle = "#3f9a4a"; ctx.strokeStyle = "#245a2c"; ctx.lineWidth = Math.max(2, s * 0.05);
    ctx.beginPath(); ctx.moveTo(0, s * 0.42);
    ctx.bezierCurveTo(-s * 0.5, s * 0.1, -s * 0.38, -s * 0.38, 0, -s * 0.3);
    ctx.bezierCurveTo(s * 0.38, -s * 0.38, s * 0.5, s * 0.1, 0, s * 0.42); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#9bd68c"; ctx.beginPath(); ctx.moveTo(0, s * 0.38); ctx.lineTo(0, -s * 0.2); ctx.moveTo(0, s * 0.15); ctx.lineTo(-s * 0.22, -s * 0.05); ctx.moveTo(0, s * 0.15); ctx.lineTo(s * 0.22, -s * 0.05); ctx.stroke();
  } else if (cu.id === "brede") {
    ctx.fillStyle = "#4fae4a"; ctx.strokeStyle = "#2a6a2c"; ctx.lineWidth = Math.max(2, s * 0.04);
    for (let i = -2; i <= 2; i++) { ctx.save(); ctx.rotate(i * 0.42); ctx.beginPath(); ctx.ellipse(0, -s * 0.2, s * 0.11, s * 0.24, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); }
    ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.arc(0, -s * 0.02, s * 0.07, 0, 7); ctx.fill();
  } else {
    ctx.fillStyle = "#ffffff";   // l'opacité du remplissage s'applique aussi aux emojis couleur
    emoji(ctx, cu.e, 0, 0, s * 0.8);
  }
  ctx.restore();
}

/** Mélange deux couleurs hexadécimales (t de 0 à 1) : sert à faire descendre le soleil sans changer le dessin. */
function melange(a: string, b: string, t: number) {
  const f = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = f(a), y = f(b), u = Math.max(0, Math.min(1, t));
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * u)).join(",")})`;
}
function etincelle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath(); ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
}

// ---------------------------------------------------------------------------------------------------------------------
class Potager implements Jeu {
  L: number; H: number; pb: boolean;
  niveau: number;
  cases: Case[] = [];
  cols = 3; lig = 3;
  scene: Zone = { x: 0, y: 0, w: 0, h: 0 };
  boutons: Zone[] = [];
  outils: IdOutil[] = [];
  puces: { z: Zone; i: number }[] = [];
  ticket: Zone = { x: 0, y: 0, w: 0, h: 0 };
  zoneMsg: Zone = { x: 0, y: 0, w: 0, h: 0 };
  memeLigne = false;
  champ: Zone & { s: number; gap: number } = { x: 0, y: 0, w: 0, h: 0, s: 0, gap: 6 };
  outil: IdOutil = "herbes";
  graineSel = 0;
  dispo: number[] = [];
  commande: { crop: number; n: number; fait: number }[] = [];
  t = 0; duree = 0; fini = false;
  score = 0; recoltes = 0; superbes = 0; herbesArr = 0; arrosages = 0; pailles = 0; qTotal = 0;
  msg = ""; msgT = 0;
  pluie = 0; prochainePluie = 18; humide = 0; ciel = false;
  appui = 0; glisse = false; derniere = -1; doigt: { x: number; y: number } | null = null;
  precieux: { x: number; y: number; t: number } | null = null; precieuxPris = 0; precieuxVu = false;
  hudT = 0; rnd: () => number;
  ripples: { x: number; y: number; t: number; c: string }[] = [];
  // iakwfx : rythme des gestes, abeille qui aide, plantes amies ; KwFX : lumière du soir, envol des récoltes
  chaine = 0; chaineT = 0; chaineMax = 0;
  envols: { x: number; y: number; crop: number; t: number }[] = [];
  slots: Record<number, { x: number; y: number }> = {};
  ticketPulse = 0;
  abeille: { x: number; y: number; dir: number; t: number; y0: number } | null = null; prochaineAbeille = 14; abeillePrise = 0;
  nuit = 0; nuitCible = 0; nuitEnvoyee = 0; amis: number[] = []; amiDit = false;
  lampes: Record<number, { eteindre: (ms?: number) => void } | null> = {};
  stock: { crop: number; t: number }[] = []; ventes: { crop: number; age: number }[] = []; venteT = 0; venteBonus = { n: 0, somme: 0 };
  inactif = 0; ticketBox: Zone = { x: 0, y: 0, w: 0, h: 0 };
  coupes: { x: number; y: number; t: number; ang: number; col: string; q: number; crop: number }[] = [];
  ventT = 4; oiseau: { x: number; y: number; t: number } | null = null; prochainOiseau = 12;
  miettes: Miette[] = []; sonGratte = 0; racineDit = false;

  constructor(private c: Contexte, niveau: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme"; this.niveau = niveau;
    this.rnd = graine(niveau * 7919 + (this.pb ? 13 : 0));
    this.dispo = CULTURES.map((cu, i) => (cu.niveau <= niveau ? i : -1)).filter((i) => i >= 0);
    this.graineSel = this.dispo[0];
    this.outils = OUTILS.filter((o) => o.id !== "pailler" || niveau >= NIVEAU_PAILLAGE).map((o) => o.id);
    this.nouvelleParcelle();
    this.mise(true);
    this.dire(niveau <= 2 ? "Choisis un outil, puis touche ou glisse sur les cases." : "Prépare tes parcelles et sers la commande du marché.", 6);
    this.hud();
    this.meteo(null);
    this.nuitCible = !this.pb && niveau % 10 === 0 ? 0.35 : 0;
    if (this.nuitCible > 0) { this.nuit = this.nuitCible; this.nuitEnvoyee = this.nuitCible; try { this.c.kw.lucioles(5); } catch { /* jamais bloquant */ } }
  }

  // ------------------------------------------------------------ préparation du niveau
  nouvelleParcelle() {
    const n = this.niveau;
    const nb = borne(6 + Math.floor(n / 4), 6, 24);
    const dur = n < 5 ? 1 : 2;
    this.cases = Array.from({ length: nb }, () => neuve(this.rnd() < 0.5 ? dur : 1));
    // commande du marché : plus longue et plus variée avec les niveaux
    const K = borne(3 + Math.floor(n / 3), 3, 14);
    const types = Math.min(this.dispo.length, 1 + Math.floor(n / 10), 3);
    const choix: number[] = [];
    const pool = this.dispo.slice();
    while (choix.length < types && pool.length) choix.push(pool.splice(Math.floor(this.rnd() * pool.length), 1)[0]);
    this.commande = choix.map((crop, i) => ({ crop, n: Math.floor(K / choix.length) + (i < K % choix.length ? 1 : 0), fait: 0 }));
    this.commande = this.commande.filter((o) => o.n > 0);
    this.duree = this.pb ? borne(Math.round(70 + K * 14 - n * 0.3), 80, 240) : 0;
  }

  mise(ajuster = false) {
    // 40 px sont gardés en bas pour le lien kwelafeproduction.com, qui flotte au centre de l'écran
    const d = disposition(this.L, this.H - 40, this.outils.length, this.outils.length > 6 ? 4 : 3, 2);
    this.boutons = d.boutons; this.scene = { ...d.scene };
    if (d.paysage) { const haut = 96; this.scene.h += this.scene.y - haut; this.scene.y = haut; }
    const compact = this.H < 520;
    // puces de graines en haut de la scène
    const pw = compact ? 40 : 46, g = 6, par = Math.max(1, Math.floor((this.scene.w + g) / (pw + g)));
    this.puces = this.dispo.map((i, k) => ({ i, z: { x: this.scene.x + (k % par) * (pw + g), y: this.scene.y + Math.floor(k / par) * (pw - 2 + g), w: pw, h: pw - 4 } }));
    const rows = Math.ceil(this.dispo.length / par), chipsH = rows * (pw - 2 + g) + 2;
    const derniere = (this.dispo.length - (rows - 1) * par) * (pw + g), tw = 96 + 64 * this.commande.length;
    this.memeLigne = rows === 1 && derniere + tw <= this.scene.w;
    // petit écran en paysage : le bon de commande passe au-dessus des boutons, à droite, pour laisser la place au potager
    const droite = d.paysage && compact && this.boutons.length > 0;
    const bandeau = chipsH + (this.memeLigne || droite ? 0 : 34), msgH = compact ? 36 : 52;
    const bx = droite ? Math.min(...this.boutons.map((b) => b.x)) : 0;
    this.ticket = droite ? { x: bx, y: 92, w: this.L - MARGE - bx, h: 30 } : this.memeLigne ? { x: this.scene.x + derniere + 4, y: this.scene.y + 4, w: this.scene.w - derniere - 4, h: 30 } : { x: this.scene.x, y: this.scene.y + chipsH, w: this.scene.w, h: 30 };
    this.zoneMsg = { x: this.scene.x, y: this.scene.y + this.scene.h - msgH + 4, w: this.scene.w, h: msgH - 6 };
    const zh = this.scene.h - bandeau - msgH - 20, zy = this.scene.y + bandeau + 10, gap = 6, nb = this.cases.length;
    // la grille qui donne les plus grandes cases dans la place disponible
    let meilleur = { s: 0, cols: 3 };
    for (let cols = 2; cols <= Math.min(10, nb); cols++) {
      const lig = Math.ceil(nb / cols), s = Math.min((this.scene.w - gap * (cols - 1)) / cols, (zh - gap * (lig - 1)) / lig);
      if (s > meilleur.s) meilleur = { s, cols };
    }
    this.cols = meilleur.cols;
    // au départ, on arrondit le nombre de cases pour que la dernière rangée soit pleine
    if (ajuster) {
      const cible = this.cols * Math.max(1, Math.round(nb / this.cols));
      while (this.cases.length < cible) this.cases.push(neuve(1));
      while (this.cases.length > cible) this.cases.pop();
    }
    this.lig = Math.ceil(this.cases.length / this.cols);
    {
      const sRec = Math.min((this.scene.w - gap * (this.cols - 1)) / this.cols, (zh - gap * (this.lig - 1)) / this.lig);
      if (sRec > 0) meilleur.s = sRec;
    }
    const s = Math.max(12, meilleur.s), w = s * this.cols + gap * (this.cols - 1), h = s * this.lig + gap * (this.lig - 1);
    this.champ = { x: this.scene.x + (this.scene.w - w) / 2, y: zy + Math.max(0, (zh - h) / 2), w, h, s, gap };
  }
  redim(L: number, H: number) { this.L = L; this.H = H; this.mise(); }

  caseZone(i: number): Zone {
    const { s, gap } = this.champ, cx = i % this.cols, cy = Math.floor(i / this.cols);
    return { x: this.champ.x + cx * (s + gap), y: this.champ.y + cy * (s + gap), w: s, h: s };
  }
  caseSous(x: number, y: number) {
    for (let i = 0; i < this.cases.length; i++) if (dedans(this.caseZone(i), x, y)) return i;
    return -1;
  }

  // ------------------------------------------------------------ messages, HUD, météo
  dire(t: string, d = 2.6) { this.msg = t; this.msgT = d; }
  hud() {
    const reste = this.duree ? Math.max(0, this.duree - this.t) : null;
    const total = this.commande.reduce((a, o) => a + o.n, 0), faits = this.commande.reduce((a, o) => a + Math.min(o.fait, o.n), 0);
    this.c.hud({ score: this.score, temps: reste, objectif: `${faits}/${total}` });
  }
  meteo(nom: string | null) {
    try { this.c.ciel({ meteo: nom, force: nom ? 0.55 : 0, vent: 0.15 }); } catch { /* jamais bloquant */ }
  }

  // ------------------------------------------------------------ gestes
  down(x: number, y: number) {
    if (this.fini) return;
    this.c.sons.reveiller(); this.inactif = 0;
    if (this.stock.length && dedans({ x: this.ticketBox.x - 8, y: this.ticketBox.y - 8, w: this.ticketBox.w + 16, h: this.ticketBox.h + 16 }, x, y)) { this.vendre(); return; }
    for (let k = 0; k < this.boutons.length; k++) {
      if (dedans(this.boutons[k], x, y)) {
        this.outil = this.outils[k]; this.appui = 0.2; this.c.sons.clic(); this.c.kw.ev("clic", x, y);
        this.dire(this.consigneOutil(), 2.4); this.hud(); return;
      }
    }
    for (const p of this.puces) if (dedans(p.z, x, y)) {
      this.graineSel = p.i; this.outil = "semer"; this.c.sons.clic(); this.c.kw.ev("clic", x, y);
      this.dire(`Graine choisie : ${CULTURES[p.i].nom}`, 1.8); this.hud(); return;
    }
    if (this.abeille && Math.hypot(this.abeille.x - x, this.abeille.y - y) < 38) { this.prendreAbeille(); return; }
    if (this.precieux && Math.hypot(this.precieux.x - x, this.precieux.y - y) < 40) { this.prendrePrecieux(); return; }
    const i = this.caseSous(x, y);
    this.glisse = true; this.derniere = -1; this.doigt = { x, y };
    if (i >= 0) { this.derniere = i; this.agir(i, true, { x, y }, { x, y }); }
  }
  move(x: number, y: number) {
    if (this.fini) return;
    const p0 = this.doigt ?? { x, y };
    this.doigt = { x, y };
    if (!this.glisse) return;
    this.inactif = 0;
    const i = this.caseSous(x, y);
    if (i < 0) return;
    // les herbes et la terre se travaillent en continu, sur toute la surface ; le trou, case par case
    const brosse = this.outil === "herbes" || this.outil === "gratter";
    if (i !== this.derniere) { this.derniere = i; this.agir(i, false, p0, { x, y }); }
    else if (brosse) this.agir(i, false, p0, { x, y });
  }
  up() { this.glisse = false; this.derniere = -1; this.doigt = null; }

  /** iakwfx : le rythme des gestes. Aucune punition quand la chaîne se rompt, elle repart simplement. */
  geste(cx: number, cy: number) {
    this.chaine = this.chaineT > 0 ? this.chaine + 1 : 1; this.chaineT = 2.4;
    if (this.chaine > this.chaineMax) this.chaineMax = this.chaine;
    if (this.chaine >= 3 && this.chaine % 3 === 0) this.c.kw.ev("combo", cx, cy, { n: this.chaine });
    if (this.chaine % 5 === 0) {
      const bonus = Math.min(30, 10 * (this.chaine / 5)); this.score += bonus;
      if (this.chaine <= 15 || this.chaine % 10 === 0) this.c.fx.texte(`Bon rythme ×${this.chaine}`, cx, cy - this.champ.s * 0.45, "#ffe066", 18);
      this.c.kw.joue("etoiles", cx, cy, { intensite: 0.5 }); this.c.sons.pop(Math.min(this.chaine / 5, 6));
      if (this.chaine === 10) this.c.kw.banniere("Main verte !", 0.5);
    }
  }
  prendreAbeille() {
    const b = this.abeille; if (!b) return; this.abeille = null; this.abeillePrise++; this.score += 30;
    let aide = 0; for (const k of this.cases) if (k.e === "pousse") { k.age = Math.min(0.999, k.age + 0.09); aide++; }
    this.c.kw.ev("pepite", b.x, b.y); this.c.sons.piece(); this.c.kw.joue("poussiereOr", b.x, b.y, { intensite: 0.6 });
    this.c.fx.texte(aide ? "Pollinisation !" : "Bzzz, merci !", b.x, b.y - 30, "#ffe066", 20);
    this.dire(aide ? "L'abeille a butiné : tes plantes poussent plus vite." : "L'abeille te dit merci.", 2.6);
    if (this.abeillePrise === 1) this.hud();
  }

  prendrePrecieux() {
    if (!this.precieux) return;
    const p = this.precieux; this.precieux = null; this.precieuxPris++; this.score += 150;
    this.c.kw.ev("letchi", p.x, p.y, { n: 1 }); this.c.kw.ev("pepite", p.x, p.y); this.c.sons.piece();
    this.c.kw.joue("poussiereOr", p.x, p.y, { intensite: 0.9 }); this.c.fx.texte("Letchi précieux !", p.x, p.y - 40, "#ffb0cc", 22);
    this.hud();
  }

  /** Largeur du pinceau : proportionnelle à la case, mais jamais trop fine pour un doigt (surtout sur petit écran en paysage). */
  rayon(o: IdOutil) { return o === "herbes" ? Math.max(this.champ.s * 0.2, 15) : Math.max(this.champ.s * 0.15, 11); }
  consigneOutil() {
    switch (this.outil) {
      case "herbes": return "Glisse le doigt sur les herbes : arrache-les toutes.";
      case "gratter": return "Gratte toute la surface en glissant le doigt.";
      case "trouer": return "Tapote plusieurs fois pour creuser le trou.";
      default: return `Outil : ${OUTILS.find((o) => o.id === this.outil)!.court}. Touche ou glisse sur les cases.`;
    }
  }

  /** Terre, feuilles et brins qui tombent vers le bas : chaque geste laisse une trace qui bouge (décor seulement, sans effet sur le jeu). */
  jeter(x: number, y: number, k: Miette["k"], n: number, o: { vx?: number; haut?: number } = {}) {
    const s = this.champ.s;
    for (let a = 0; a < n && this.miettes.length < 260; a++) {
      const col = k === "terre" ? TERRE[Math.floor(Math.random() * TERRE.length)] : k === "feuille" ? (Math.random() < 0.5 ? "#7bc043" : "#5aa02c") : "#8fd45a";
      this.miettes.push({
        x: x + (Math.random() - 0.5) * s * 0.12, y: y + (Math.random() - 0.5) * s * 0.08,
        vx: (Math.random() - 0.5) * s * (o.vx ?? 1.2), vy: -s * (o.haut ?? 0.5) * (0.3 + Math.random()),
        t: 0, vie: 0.9 + Math.random() * 0.6, r: s * (k === "terre" ? 0.022 + Math.random() * 0.03 : 0.04 + Math.random() * 0.03),
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12, k, col,
      });
    }
  }
  /** Un petit geste (une touffe, un carreau) fait avancer le rythme ; la fête n'éclate que de temps en temps. */
  micro(x: number, y: number) {
    this.chaine = this.chaineT > 0 ? this.chaine + 1 : 1; this.chaineT = 2.4;
    if (this.chaine > this.chaineMax) this.chaineMax = this.chaine;
    if (this.chaine % 8 === 0) {
      this.score += 5; this.c.fx.texte(`Bon rythme ×${this.chaine}`, x, y - this.champ.s * 0.35, "#ffe066", 16);
      this.c.kw.joue("etoiles", x, y, { intensite: 0.35 }); this.c.sons.pop(Math.min(9, 3 + this.chaine / 4));
    }
  }
  voisins(i: number) {
    const L = i % this.cols, r: number[] = [];
    if (L > 0) r.push(i - 1); if (L < this.cols - 1 && i + 1 < this.cases.length) r.push(i + 1);
    if (i - this.cols >= 0) r.push(i - this.cols); if (i + this.cols < this.cases.length) r.push(i + this.cols);
    return r;
  }
  assurerTouffes(k: Case, i: number) {
    if (k.tfPret || (k.e !== "herbes" && k.herbette <= 0)) return;
    k.tfPret = true; k.gen++;
    const r = graine(i * 977 + k.gen * 131 + 5);
    if (k.e === "herbes") {
      const n = k.herbe > 1 ? 12 : 8, cols = 4, rows = Math.ceil(n / cols);
      k.tf = Array.from({ length: n }, (_, a) => ({ x: 0.12 + (((a % cols) + 0.5) / cols) * 0.76 + (r() - 0.5) * 0.08, y: 0.45 + ((Math.floor(a / cols) + 0.5) / rows) * 0.5 + (r() - 0.5) * 0.05, h: 0.2 + r() * 0.12, hp: 1, sh: 0, cd: 0, ph: r() * 6 }));
    } else k.tf = [[0.18, 0.84], [0.5, 0.92], [0.82, 0.86]].map(([x, y]) => ({ x, y, h: 0.17, hp: 1, sh: 0, cd: 0, ph: r() * 6 }));
    k.tfN = k.tf.length;
  }
  viderHerbes(k: Case) { k.tf = []; k.tfN = 0; k.tfPret = false; k.t0 = -1; }

  /** Le doigt glisse sur les herbes : chaque touffe touchée s'arrache (deux passages si la terre est sèche). */
  desherber(i: number, p0: { x: number; y: number }, p1: { x: number; y: number }, tape: boolean) {
    const k = this.cases[i], z = this.caseZone(i), s = z.w, cx = z.x + s / 2, cy = z.y + s / 2;
    this.assurerTouffes(k, i);
    if (!k.tf.length) return;
    const R = this.rayon("herbes"), dure = k.e === "herbes" && k.herbe > 1 && this.humide <= 0;
    let touche = 0, retire = 0;
    for (const f of k.tf) {
      if (f.hp <= 0 || f.cd > 0) continue;
      if (dSeg(z.x + f.x * s, z.y + (f.y - f.h * 0.4) * s, p0.x, p0.y, p1.x, p1.y) > R) continue;
      touche++; f.cd = 0.16; f.sh = 0.3; if (k.t0 < 0) k.t0 = this.t;
      const bx = z.x + f.x * s, by = z.y + f.y * s;
      if (dure && f.hp > 0.75) {
        f.hp = 0.5; this.jeter(bx, by, "terre", 3, { haut: 0.35 }); this.c.sons.swoosh();
        if (!this.racineDit) { this.racineDit = true; this.dire("Il reste des racines : la terre est sèche. Passe encore, ou attends la pluie.", 2.8); }
        continue;
      }
      f.hp = 0; retire++;
      this.jeter(bx, by - f.h * s * 0.4, "feuille", 4, { haut: 0.55 }); this.jeter(bx, by - f.h * s * 0.3, "brin", 3, { haut: 0.45 }); this.jeter(bx, by, "terre", 4, { haut: 0.3 });
      this.score += 1; this.micro(bx, by - f.h * s);
    }
    if (retire) {
      this.c.sons.swoosh(); const pit = Math.min(10, 2 + Math.floor(this.chaine / 3)); setTimeout(() => this.c.sons.pop(pit), 25);
      this.c.kw.joue("feuilles", cx, z.y + z.h * 0.6, { intensite: 0.25 + 0.1 * retire }); k.pulse = Math.max(k.pulse, 0.18);
    }
    k.tf = k.tf.filter((f) => f.hp > 0);
    if (retire && !k.tf.length) {
      const vite = k.t0 >= 0 && this.t - k.t0 < 3.2;
      if (k.e === "herbes") { k.e = "dure"; k.herbe = 0; this.herbesArr++; this.score += 5; this.c.fx.texte("Herbes arrachées", cx, cy - z.h * 0.3, "#d9ffb0", 15); }
      else { k.herbette = 0; this.herbesArr++; this.score += 3; }
      this.viderHerbes(k);
      this.jeter(cx, cy, "feuille", 10, { haut: 0.9, vx: 2.2 }); this.c.sons.bon();
      if (vite) { this.score += 8; this.c.fx.texte("Éclair ! +8", cx, cy - z.h * 0.12, "#ffe066", 17); }
      k.pulse = 0.35; this.ripples.push({ x: cx, y: cy, t: 0, c: "190,255,140" }); this.c.kw.ev("trouve", cx, cy, { points: 5 }); this.geste(cx, cy);
      for (const v of this.voisins(i)) this.cases[v].pulse = Math.max(this.cases[v].pulse, 0.15);
    } else if (!touche && tape) this.dire("Glisse le doigt sur les herbes pour les arracher.", 2);
  }

  /** Gratter : la terre dure est un damier de petits carreaux ; chaque carreau frotté devient de la terre fine. Il faut tous les faire. */
  gratterSurface(i: number, p0: { x: number; y: number }, p1: { x: number; y: number }, tape: boolean) {
    const k = this.cases[i], z = this.caseZone(i), s = z.w, n = GR * GR, cx = z.x + s / 2, cy = z.y + s / 2;
    if (k.gr.length !== n) { k.gr = new Array(n).fill(0); k.grN = 0; }
    const R = this.rayon("gratter"); let nouveaux = 0, mx = cx, my = cy;
    for (let a = 0; a < n; a++) {
      if (k.gr[a]) continue;
      const px = z.x + (((a % GR) + 0.5) / GR) * s, py = z.y + ((Math.floor(a / GR) + 0.5) / GR) * s;
      if (dSeg(px, py, p0.x, p0.y, p1.x, p1.y) > R) continue;
      k.gr[a] = 1; k.grN++; nouveaux++; mx = px; my = py; if (k.t0 < 0) k.t0 = this.t;
      this.jeter(px, py, "terre", 3, { vx: 0.7, haut: 0.25 });
    }
    if (nouveaux) {
      this.score += nouveaux; this.micro(mx, my); k.pulse = Math.max(k.pulse, 0.1);
      if (this.t - this.sonGratte > 0.07) { this.sonGratte = this.t; this.c.sons.swoosh(); if (k.grN % 6 < nouveaux) this.c.sons.pop(1 + Math.floor(k.grN / 6)); }
    } else if (tape && k.grN < n) this.dire("Glisse le doigt partout : toute la terre doit être grattée.", 2);
    if (k.grN >= n) {
      const vite = k.t0 >= 0 && this.t - k.t0 < 3.5;
      k.e = "meuble"; k.gr = []; k.grN = 0; k.t0 = -1; k.gratte = 0; this.score += 8;
      this.jeter(cx, cy, "terre", 16, { vx: 2.6, haut: 1 }); this.c.sons.bon(); this.c.fx.secouer(0.08);
      this.c.fx.texte("Terre meuble", cx, cy - z.h * 0.3, "#ffe0b0", 15);
      if (vite) { this.score += 10; this.c.fx.texte("Éclair ! +10", cx, cy - z.h * 0.1, "#ffe066", 17); }
      this.c.kw.joue("poussiere", cx, cy, { intensite: 0.8 }); k.pulse = 0.35;
      this.ripples.push({ x: cx, y: cy, t: 0, c: "230,190,130" }); this.c.kw.ev("trouve", cx, cy, { points: 8 }); this.geste(cx, cy);
      for (const v of this.voisins(i)) this.cases[v].pulse = Math.max(this.cases[v].pulse, 0.15);
    }
  }

  /** Creuser : plusieurs coups de plantoir, la terre jaillit à chaque coup et le trou s'agrandit. */
  creuser(i: number) {
    const k = this.cases[i], z = this.caseZone(i), cx = z.x + z.w / 2, cy = z.y + z.h * 0.62, sn = this.c.sons;
    k.fo++; k.pulse = 0.3; sn.clic(); const h = 1 + k.fo * 2; setTimeout(() => sn.pop(h), 30);
    this.jeter(cx, cy, "terre", 9 + k.fo * 2, { vx: 2.4, haut: 1.1 }); this.c.fx.secouer(0.04 + k.fo * 0.02);
    this.ripples.push({ x: cx, y: cy, t: 0, c: "200,150,90" });
    if (k.fo >= TAPS_TROU) {
      k.e = "trou"; k.fo = 0; this.score += 5; sn.bon(); this.c.fx.texte("Trou prêt", cx, cy - z.h * 0.3, "#ffe0b0", 16);
      this.c.kw.joue("poussiere", cx, cy, { intensite: 0.7 }); this.c.kw.ev("trouve", cx, cy, { points: 5 }); this.geste(cx, cy);
    } else { this.c.fx.texte(`${k.fo}/${TAPS_TROU}`, cx, cy - z.h * 0.28, "#ffe0b0", 15); this.micro(cx, cy); }
  }

  /** Où la main d'aide doit aller : sur une touffe qui reste, un carreau pas gratté, ou le centre du trou à creuser. */
  pointAide(i: number, outil: IdOutil | undefined, z: Zone) {
    const k = this.cases[i], s = z.w, bal = z.x + z.w * (0.12 + 0.76 * (0.5 + 0.5 * Math.sin(this.t * 3.2)));
    if (outil === "herbes") { this.assurerTouffes(k, i); const f = k.tf.find((u) => u.hp > 0); if (f) return { x: bal, y: z.y + (f.y - f.h * 0.2) * s + 12, balaye: true }; }
    if (outil === "gratter") { const a = k.gr.findIndex((v) => !v); return { x: bal, y: z.y + (((a >= 0 ? Math.floor(a / GR) : 1) + 0.5) / GR) * s + 12, balaye: true }; }
    if (outil === "trouer") return { x: z.x + z.w * 0.5, y: z.y + z.h * 0.78, balaye: false };
    return { x: z.x + z.w * 0.55, y: z.y + z.h * 0.72, balaye: false };
  }

  /** iakwfx : l'outil dont cette case a besoin maintenant (le joueur n'a pas à deviner, il apprend le geste juste en le voyant). */
  outilPour(k: Case): IdOutil | null {
    if (k.e === "herbes" || k.herbette > 0) return "herbes";
    if (k.e === "dure") return "gratter";
    if (k.e === "meuble") return "trouer";
    if (k.e === "trou") return "semer";
    if ((k.e === "graine" || k.e === "pousse") && k.eau < 0.75) return "arroser";
    if (k.e === "mur") return "recolter";
    return null;
  }
  agir(i: number, tape: boolean, p0?: { x: number; y: number }, p1?: { x: number; y: number }) {
    if (tape && this.outil !== "pailler") {
      const besoin = this.outilPour(this.cases[i]);
      if (besoin && besoin !== this.outil && this.outils.includes(besoin)) {
        this.outil = besoin; this.appui = 0.2; this.c.sons.clic();
        this.dire(`Outil : ${OUTILS.find((o) => o.id === besoin)!.court} (choisi pour cette case)`, 1.4);
      }
    }
    const k = this.cases[i], z = this.caseZone(i), cx = z.x + z.w / 2, cy = z.y + z.h / 2, o = this.outil;
    const fait = () => { k.pulse = 0.35; this.ripples.push({ x: cx, y: cy, t: 0, c: "255,255,255" }); this.c.kw.ev("trouve", cx, cy, { points: 5 }); this.geste(cx, cy); };
    const refus = (m: string) => { if (tape) { this.dire(m); this.c.sons.mauvais(); } };
    const a0 = p0 ?? { x: cx, y: cy }, a1 = p1 ?? a0;
    switch (o) {
      case "herbes": {
        if (k.e === "herbes" || k.herbette > 0) this.desherber(i, a0, a1, tape);
        else refus("Pas d'herbes ici.");
        break;
      }
      case "gratter": {
        if (k.e === "herbes") return refus(MESSAGES.herbes);
        if (k.herbette > 0 && (k.e === "dure" || k.e === "meuble" || k.e === "trou")) return refus("Des herbes ont repoussé : enlève-les d'abord.");
        if (k.e === "dure") this.gratterSurface(i, a0, a1, tape);
        else refus(k.e === "meuble" ? "La terre est déjà meuble." : MESSAGES[k.e]);
        break;
      }
      case "trouer": {
        if (k.e === "herbes" || k.e === "dure") return refus(MESSAGES[k.e]);
        if (k.herbette > 0 && k.e === "meuble") return refus("Des herbes ont repoussé : enlève-les d'abord.");
        if (k.e === "meuble") this.creuser(i);
        else refus(k.e === "trou" ? "Le trou est prêt : sème une graine." : MESSAGES[k.e]);
        break;
      }
      case "semer": {
        if (k.e === "herbes" || k.e === "dure" || k.e === "meuble") return refus(MESSAGES[k.e]);
        if (k.herbette > 0 && k.e === "trou") return refus("Des herbes ont repoussé : enlève-les d'abord.");
        if (k.e === "trou") {
          k.e = "graine"; k.crop = this.graineSel; k.age = 0; k.germe = 0; k.sec_t = 0; k.envahie = 0; k.sec = 0; this.score += 6;
          this.c.sons.pop(2); this.c.kw.joue("etoiles", cx, cy, { intensite: 0.3 }); fait(); this.dire("Graine posée : arrose-la.", 2);
        } else refus(MESSAGES[k.e]);
        break;
      }
      case "arroser": {
        if (k.e === "graine" || k.e === "pousse") {
          k.eau = Math.min(1, k.eau + 0.75); k.arro = 0.7; this.arrosages++; this.c.sons.plouf(); this.c.fx.gerbe(cx, cy - z.h * 0.2, "#7ad0ff", 9, 160, 2, 500); fait();
        } else if (k.e === "mur") { /* rien à faire */ } else refus("Rien à arroser ici pour l'instant.");
        break;
      }
      case "recolter": {
        if (k.e !== "mur") return refus(k.e === "pousse" ? "Pas encore mûr : continue d'arroser." : MESSAGES[k.e]);
        this.recolter(i); break;
      }
      case "pailler": {
        if (k.e === "herbes" || k.e === "dure") return refus(MESSAGES[k.e]);
        if (k.paille) return refus("Cette case est déjà paillée.");
        k.paille = true; this.pailles++; this.score += 4; this.c.sons.swoosh(); this.c.kw.joue("poussiere", cx, cy, { intensite: 0.3 }); fait();
        this.dire("Paillage posé : la terre garde l'eau et les herbes repoussent moins.", 2.4);
        break;
      }
    }
  }

  recolter(i: number) {
    const k = this.cases[i], z = this.caseZone(i), cx = z.x + z.w / 2, cy = z.y + z.h / 2;
    const q = 1 + (k.sec > 2.5 ? 0 : 1) + (k.envahie > 3.5 ? 0 : 1);   // 1 correcte, 2 belle, 3 superbe
    const mult = 1 + Math.min(3, Math.floor(this.chaine / 5)) * 0.25, pts = Math.round(q * 40 * mult); this.score += pts; this.qTotal += q; this.recoltes++; if (q === 3) this.superbes++;
    this.stock.push({ crop: k.crop, t: this.t }); this.envols.push({ x: cx, y: cy, crop: k.crop, t: 0 });
    this.trancher(cx, cy, k.crop, q);
    this.c.kw.ev("bonne", cx, cy, { points: pts });
    this.c.fx.texte(q === 3 ? "Superbe !" : q === 2 ? "Belle récolte" : "Récolté", cx, cy - z.h * 0.35, q === 3 ? "#ffe066" : "#d9ffb0", q === 3 ? 20 : 16);
    if (q === 3) this.c.kw.joue("etoiles", cx, cy, { intensite: 0.7 });
    if (this.stock.length === 1) this.dire("Touche le Marché pour vendre vite : plus c'est frais, plus ça rapporte !", 3);
    if (this.lampes[i]) { this.lampes[i]!.eteindre(300); this.lampes[i] = null; }
    // la terre reste meuble : on peut refaire un trou
    k.e = "meuble"; k.crop = -1; k.age = 0; k.eau = 0; k.sec = 0; k.envahie = 0; k.herbette = 0; k.pulse = 0.4; k.fo = 0; this.viderHerbes(k);
    this.hud();
  }

  /** La coupe : un son qui monte avec le rythme, un coup de lame, du jus, des éclats, une petite secousse. */
  trancher(cx: number, cy: number, crop: number, q: number) {
    const col = JUS[crop] || "#ffe066", h = Math.min(12, this.chaine + q), sn = this.c.sons;
    sn.swoosh(); setTimeout(() => sn.pop(h), 35); if (q >= 2) setTimeout(() => sn.combo(Math.min(10, this.chaine)), 90); if (q === 3) setTimeout(() => sn.bon(), 170);
    this.coupes.push({ x: cx, y: cy, t: 0, ang: -0.6 + this.rnd() * 1.2, col, q, crop });
    this.c.fx.gerbe(cx, cy, col, 10 + q * 5, 280, 0, 520); this.c.fx.gerbe(cx, cy, "#9be86a", 6, 200, 2, 420);
    this.c.kw.joue("jus", cx, cy, { couleur: col, intensite: 0.45 + q * 0.15 }); this.c.kw.eclat(cx, cy, col, this.champ.s * 1.6, 420);
    this.c.kw.joue("poussiereOr", cx, cy, { intensite: 0.3 + q * 0.2 });
    this.c.fx.secouer(0.1 + q * 0.05); if (q === 3) this.c.fx.eclair("255,246,176", 0.25);
  }

  /** Vendre vite : les légumes du panier partent au marché un par un ; les plus frais rapportent jusqu'à +50 %. */
  vendre() {
    if (!this.stock.length) return;
    const lot = this.stock.slice().sort((a, b) => a.t - b.t); this.stock = [];
    for (const it of lot) this.ventes.push({ crop: it.crop, age: this.t - it.t });
    this.venteT = 0; this.venteBonus = { n: 0, somme: 0 }; this.c.sons.clic(); this.hud();
  }
  traiterVentes(dt: number) {
    if (!this.ventes.length) return;
    this.venteT -= dt; if (this.venteT > 0) return;
    this.venteT = 0.13;
    const v = this.ventes.shift()!, fraicheur = 1.5 - 0.5 * Math.min(1, v.age / 8);
    const o = this.commande.find((m) => m.crop === v.crop && m.fait < m.n);
    const gain = Math.round((o ? 30 : 8) * fraicheur); this.score += gain; this.venteBonus.n++; this.venteBonus.somme += v.age;
    const s = this.slots[v.crop] || { x: this.ticket.x + 40, y: this.ticket.y + 15 }; this.ticketPulse = 0.45;
    if (o) o.fait++;
    this.c.sons.piece(); this.c.kw.joue("etoiles", s.x, s.y, { intensite: 0.35 }); this.c.fx.gerbe(s.x, s.y, "#ffd23f", 8, 240, 1, 380);
    this.c.fx.texte(`+${gain}${fraicheur > 1.35 ? " frais" : ""}`, Math.max(40, Math.min(this.L - 40, s.x + (this.venteBonus.n % 2 ? -34 : 34))), this.ticket.y + this.ticket.h + 46 + (this.venteBonus.n % 3) * 4, fraicheur > 1.35 ? "#ffe066" : "#ffffff", 15);
    this.hud();
    if (!this.ventes.length) {
      if (this.venteBonus.n >= 2 && this.venteBonus.somme / this.venteBonus.n < 3.5) { this.score += 20; this.c.fx.texte("Vendu tout frais ! +20", this.L / 2, this.ticket.y + 64, "#ffe066", 22); this.c.kw.joue("confettis", this.L / 2, this.ticket.y + 60, { intensite: 0.5 }); }
      if (this.commande.every((m) => m.fait >= m.n)) this.terminer(true);
    }
  }

  /** Ce que le joueur devrait faire maintenant : toujours une cible, pour qu'il ne reste jamais sans rien à faire. */
  cibleAide(): { i?: number; outil?: IdOutil; vendre?: boolean } | null {
    if (this.stock.length) return { vendre: true };
    const choisir = (f: (k: Case) => boolean, outil: IdOutil, tri?: (k: Case) => number) => {
      let m = -1, best = 1e9;
      this.cases.forEach((k, i) => { if (f(k)) { const sc = tri ? tri(k) : i; if (sc < best) { best = sc; m = i; } } });
      return m >= 0 ? { i: m, outil } : null;
    };
    return choisir((k) => k.e === "mur", "recolter")
      || choisir((k) => (k.e === "graine" || k.e === "pousse") && k.eau < 0.35, "arroser", (k) => k.eau)
      || choisir((k) => k.e === "herbes" || k.herbette > 0, "herbes")
      || choisir((k) => k.e === "dure", "gratter")
      || choisir((k) => k.e === "meuble", "trouer")
      || choisir((k) => k.e === "trou", "semer")
      || choisir((k) => k.e === "graine" || k.e === "pousse", "arroser", (k) => k.eau);
  }

  // ------------------------------------------------------------ boucle
  maj(dt: number) {
    if (this.fini) return;
    this.t += dt; this.appui = Math.max(0, this.appui - dt); this.humide = Math.max(0, this.humide - dt);
    if (this.msgT > 0) this.msgT -= dt;
    this.inactif += dt;
    this.chaineT = Math.max(0, this.chaineT - dt); if (this.chaineT <= 0) this.chaine = 0;
    this.ticketPulse = Math.max(0, this.ticketPulse - dt);
    this.vie(dt);
    this.ripples.forEach((r) => (r.t += dt)); this.ripples = this.ripples.filter((r) => r.t < 0.5);
    // pluie
    this.prochainePluie -= dt;
    if (this.pluie <= 0 && this.prochainePluie <= 0) { this.pluie = this.pb ? 6 : 9; this.meteo("pluie"); this.dire("La pluie arrose tes cultures. Les herbes s'arrachent mieux !", 3); }
    if (this.pluie > 0) {
      this.pluie -= dt; this.humide = 12;
      for (const k of this.cases) if (k.e === "graine" || k.e === "pousse") k.eau = Math.min(1, k.eau + dt * 0.16);
      if (this.pluie <= 0) { this.meteo(null); this.prochainePluie = (this.pb ? 30 : 26) + this.rnd() * 14; }
    }
    const evap = this.pb ? 0.075 : 0.05, apparition = this.pb ? 0.025 : 0.008;
    this.calculerAmis();
    for (let ci = 0; ci < this.cases.length; ci++) {
      const k = this.cases[ci];
      k.pulse = Math.max(0, k.pulse - dt); k.arro = Math.max(0, k.arro - dt);
      const bon = k.paille ? 0.5 : 1;
      if (k.e === "graine" || k.e === "pousse") {
        const cu = CULTURES[k.crop];
        k.eau = Math.max(0, k.eau - dt * evap * cu.soif * bon);
        if (k.eau < 0.02) k.sec += dt;
        if (k.herbette > 0) k.envahie += dt;
        if (k.e === "graine") { if (k.eau > 0.02) k.germe += dt; if (k.germe > 1.6) { k.e = "pousse"; k.age = 0; { const zz = this.caseZone(this.cases.indexOf(k)); this.c.kw.ev("trouve", zz.x + zz.w / 2, zz.y + zz.h / 2, { points: 8 }); this.c.kw.onoma("Ça pousse !", zz.x + zz.w / 2, zz.y - 6, 0.35); } } }
        else {
          let v = k.eau > 0.02 ? 1 + 0.3 * k.eau : 0;   // une plante bien arrosée pousse plus vite
          if (k.herbette > 0) v *= 0.45;
          k.age += (dt / cu.duree) * v * (k.paille ? 1.15 : 1) * (1 + 0.12 * (this.amis[ci] || 0));
          if (k.age >= 1) { k.age = 1; k.e = "mur"; k.pulse = 0.5; { const zz = this.caseZone(this.cases.indexOf(k)); this.c.kw.ev("bonne", zz.x + zz.w / 2, zz.y + zz.h / 2, { points: 12 }); } this.c.kw.joue("anneau", this.caseZone(this.cases.indexOf(k)).x + this.champ.s / 2, this.caseZone(this.cases.indexOf(k)).y + this.champ.s / 2, { intensite: 0.3 }); }
        }
      }
      // les mauvaises herbes reviennent (moins sous paillage)
      if (k.e !== "herbes" && k.e !== "dure" && k.herbette <= 0 && this.rnd() < dt * apparition * (k.paille ? 0.3 : 1)) { k.herbette = 1; this.viderHerbes(k); }
      if (k.e === "dure" && this.rnd() < dt * 0.002) { /* la terre reste dure : rien à faire */ }
    }
    // letchi précieux : un seul par partie, rare, jamais sans que le joueur ait déjà joué un peu
    if (!this.precieux && !this.precieuxVu && this.t > 25 && this.rnd() < dt * 0.025) {
      const z = this.caseZone(Math.floor(this.rnd() * this.cases.length));
      this.precieux = { x: z.x + z.w / 2, y: z.y + z.h * 0.2, t: 0 }; this.precieuxVu = true;
      this.c.kw.joue("anneau", this.precieux.x, this.precieux.y, { intensite: 0.5 });
    }
    if (this.precieux) { this.precieux.t += dt; if (this.precieux.t > 9) this.precieux = null; }
    this.hudT -= dt; if (this.hudT <= 0) { this.hud(); this.hudT = 0.5; }
    if (this.duree && this.t >= this.duree) this.terminer(false);
  }

  /** Plantes amies : un voisin d'une autre espèce (haut, bas, gauche, droite) fait pousser plus vite, jusqu'à +24 %. */
  calculerAmis() {
    const vivant = (k: Case | undefined) => !!k && (k.e === "graine" || k.e === "pousse" || k.e === "mur");
    this.amis = this.cases.map((k, i) => {
      if (!vivant(k)) return 0;
      const v = [i % this.cols > 0 ? this.cases[i - 1] : undefined, i % this.cols < this.cols - 1 ? this.cases[i + 1] : undefined, this.cases[i - this.cols], this.cases[i + this.cols]];
      return Math.min(2, v.filter((n) => vivant(n) && n!.crop !== k.crop).length);
    });
    if (!this.amiDit && this.amis.some((a) => a > 0)) { this.amiDit = true; this.dire("Plantes amies : deux légumes différents côte à côte poussent mieux.", 3.4); }
  }

  /** Vie du potager : abeille qui aide, oiseau, vent, lumière du soir, envol des récoltes (KwFX). */
  vie(dt: number) {
    // l'abeille : un petit bonus, jamais une obligation
    this.prochaineAbeille -= dt;
    if (!this.abeille && this.prochaineAbeille <= 0 && this.cases.some((k) => k.e === "pousse")) {
      const dir = this.rnd() < 0.5 ? 1 : -1;
      this.abeille = { x: dir > 0 ? -20 : this.L + 20, y: this.champ.y + this.champ.h * (0.25 + this.rnd() * 0.5), dir, t: 0, y0: 0 };
      this.abeille.y0 = this.abeille.y; this.prochaineAbeille = 24 + this.rnd() * 12;
      this.dire("Une abeille ! Touche-la pour aider tes plantes.", 3);
    } else if (this.prochaineAbeille <= 0 && !this.abeille) this.prochaineAbeille = 6;
    if (this.abeille) {
      const b = this.abeille; b.t += dt; b.x += b.dir * this.L * 0.13 * dt; b.y = b.y0 + Math.sin(b.t * 2.6) * 22;
      if (b.t > 9 || b.x < -40 || b.x > this.L + 40) this.abeille = null;
    }
    // oiseau paille-en-queue qui traverse le ciel
    this.prochainOiseau -= dt;
    if (!this.oiseau && this.prochainOiseau <= 0) { this.oiseau = { x: -30, y: this.H * (0.1 + this.rnd() * 0.06), t: 0 }; this.prochainOiseau = 22 + this.rnd() * 14; }
    if (this.oiseau) { this.oiseau.t += dt; this.oiseau.x += this.L * 0.09 * dt; if (this.oiseau.x > this.L + 40) this.oiseau = null; }
    // petit vent : quelques feuilles
    this.ventT -= dt;
    if (this.ventT <= 0) { this.ventT = 5 + this.rnd() * 4; this.c.kw.joue("feuilles", this.champ.x - 6, this.champ.y + this.rnd() * this.champ.h, { intensite: 0.25 }); }
    // lumière : en mode problème, le soleil descend doucement (aucune punition, juste de la beauté)
    this.nuitCible = this.pb && this.duree ? Math.round((0.3 * Math.min(1, this.t / this.duree)) * 20) / 20 : !this.pb && this.niveau % 10 === 0 ? 0.35 : 0;
    this.nuit += (this.nuitCible - this.nuit) * Math.min(1, dt * 0.8);
    if (Math.abs(this.nuitCible - this.nuitEnvoyee) >= 0.05) { this.nuitEnvoyee = this.nuitCible; try { this.c.ciel({ nuit: this.nuitCible, duree: 4000 }); } catch { /* jamais bloquant */ } }
    // le soir, les légumes mûrs s'allument comme de petites lampes
    for (let i = 0; i < this.cases.length; i++) {
      const k = this.cases[i], mur = k.e === "mur" && this.nuitCible >= 0.3;
      if (mur && !this.lampes[i]) { const z = this.caseZone(i); this.lampes[i] = this.c.kw.lampe(z.x + z.w / 2, z.y + z.h * 0.45, { rayon: z.w * 1.1, couleur: "#FFD27A" }); }
      else if (!mur && this.lampes[i]) { this.lampes[i]!.eteindre(300); this.lampes[i] = null; }
    }
    this.traiterVentes(dt);
    for (const m of this.miettes) { m.t += dt; m.vy += this.champ.s * 9 * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.rot += m.vr * dt; }
    this.miettes = this.miettes.filter((m) => m.t < m.vie && m.y < this.H + 30);
    for (const k of this.cases) for (const f of k.tf) { f.cd = Math.max(0, f.cd - dt); f.sh = Math.max(0, f.sh - dt); }
    for (const c of this.coupes) c.t += dt; this.coupes = this.coupes.filter((c) => c.t < 0.4);
    // les récoltes s'envolent vers le bon de commande
    for (const e of this.envols) {
      e.t += dt;
      if (e.t >= 0.6) { const s = this.slots[e.crop] || { x: this.ticket.x + 40, y: this.ticket.y + 15 }; this.ticketPulse = 0.45; this.c.kw.joue("etoiles", s.x, s.y, { intensite: 0.3 }); this.c.sons.pop(4); }
    }
    this.envols = this.envols.filter((e) => e.t < 0.6);
  }

  conseil(): IdOutil | null {
    const n = (e: Etat) => this.cases.filter((k) => k.e === e).length;
    if (n("mur")) return "recolter";
    if (this.cases.some((k) => (k.e === "graine" || k.e === "pousse") && k.eau < 0.3)) return "arroser";
    if (this.cases.some((k) => k.herbette > 0 || k.e === "herbes")) return "herbes";
    if (n("dure")) return "gratter";
    if (n("meuble")) return "trouer";
    if (n("trou")) return "semer";
    return null;
  }

  terminer(gagne: boolean) {
    if (this.fini) return; this.fini = true; this.meteo(null);
    for (const k of Object.keys(this.lampes)) { this.lampes[+k]?.eteindre(300); this.lampes[+k] = null; }
    const total = this.commande.reduce((s, o) => s + o.n, 0), faits = this.commande.reduce((s, o) => s + Math.min(o.fait, o.n), 0);
    let score = this.score; if (gagne && this.duree) score += Math.round((this.duree - this.t) * 2);
    const moy = this.recoltes ? this.qTotal / this.recoltes : 0;
    const e = !gagne ? 0 : etoiles3(moy * 40 * total + (this.duree ? (this.duree - this.t) * 0.5 : 0), [total * 60, total * 90, total * 108]);
    const b = P.bilan(score, { recoltes: this.recoltes, superbes: this.superbes, herbes: this.herbesArr, arrosages: this.arrosages, chaine: this.chaineMax }, this.c.rnd);
    const lignes = [`${this.recoltes} légume${this.recoltes > 1 ? "s" : ""} récolté${this.recoltes > 1 ? "s" : ""}, dont ${this.superbes} superbe${this.superbes > 1 ? "s" : ""}`];
    lignes.push(gagne ? "Commande du marché livrée !" : `Commande incomplète : ${faits}/${total}. Retente, la terre t'attend.`);
    if (gagne && e < 3) lignes.push("Pour plus d'étoiles : enlève vite les herbes et ne laisse pas la terre sécher.");
    if (this.precieuxPris > 0) lignes.push("Un letchi précieux ramassé");
    if (this.chaineMax >= 5) lignes.push(`Meilleur rythme : ${this.chaineMax} gestes de suite`);
    if (this.abeillePrise > 0) lignes.push("Une abeille t'a aidé à polliniser");
    lignes.push(...b.lignes);
    if (b.neuf) lignes.push(`Nouvelle page dans ton carnet (${b.nbFaits}/${b.total})`);
    this.c.fin({
      gagne, score, etoiles: e, lignes,
      savoir: { titre: `Lé vré ! ${b.fait.titre}`, texte: b.fait.texte },
      extra: { ltPartie: Date.now() + "-" + Math.floor(this.c.rnd() * 1e6), ltPrecieux: Math.min(3, this.precieuxPris) },
    });
  }

  // ------------------------------------------------------------ dessin
  dessinCase(ctx: CanvasRenderingContext2D, k: Case, z: Zone, i: number) {
    const { x, y, w } = z, cx = x + w / 2, cy = y + w / 2, s = w;
    const hum = k.e === "graine" || k.e === "pousse" ? 0.25 + k.eau * 0.35 : 0;
    // fond de case
    let c1 = "#6b4a2c";
    if (k.e === "herbes") c1 = mixHex("#4f7a2e", "#b9915a", k.tfPret && k.tfN ? (1 - k.tf.length / k.tfN) * 0.85 : 0); else if (k.e === "dure") c1 = "#b9915a"; else if (k.e === "meuble" || k.e === "trou") c1 = "#6a4326";
    ctx.save(); ctx.translate(cx, cy); const gonfle = 1 + k.pulse * 0.12; ctx.scale(gonfle, gonfle); ctx.translate(-cx, -cy);
    const gr = ctx.createLinearGradient(0, y, 0, y + s); gr.addColorStop(0, melange(c1, "#ffffff", 0.14)); gr.addColorStop(1, melange(c1, "#000000", 0.24));
    ctx.fillStyle = gr; arrondi(ctx, x, y, s, s, s * 0.14); ctx.fill();
    if (hum) { ctx.fillStyle = `rgba(30,18,10,${hum})`; arrondi(ctx, x, y, s, s, s * 0.14); ctx.fill(); }
    ctx.save(); arrondi(ctx, x, y, s, s, s * 0.14); ctx.clip();
    const r = graine(i * 131 + 7);
    if (k.e === "herbes") {
      this.dessinTouffes(ctx, k, z, i);
    } else if (k.e === "dure") {
      ctx.strokeStyle = "rgba(90,60,30,0.55)"; ctx.lineWidth = 2;
      for (let a = 0; a < 5; a++) { const px = x + r() * s, py = y + r() * s; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + (r() - 0.5) * s * 0.4, py + (r() - 0.2) * s * 0.3); ctx.lineTo(px + (r() - 0.5) * s * 0.5, py + r() * s * 0.4); ctx.stroke(); }
      if (k.grN > 0 && k.gr.length) {
        const cs = s / GR, reste = GR * GR - k.grN;
        for (let a = 0; a < k.gr.length; a++) {
          const gx = x + (a % GR) * cs, gy = y + Math.floor(a / GR) * cs;
          if (k.gr[a]) {
            ctx.fillStyle = "#7a4f2c"; ctx.fillRect(gx - 0.5, gy - 0.5, cs + 1, cs + 1);
            ctx.fillStyle = "rgba(255,225,175,0.16)"; ctx.fillRect(gx, gy, cs, Math.max(1, cs * 0.12));
            ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.fillRect(gx, gy + cs * 0.8, cs, Math.max(1, cs * 0.12));
          } else if (reste <= 5) { ctx.fillStyle = `rgba(255,255,255,${0.18 + 0.16 * Math.sin(this.t * 8 + a)})`; ctx.fillRect(gx, gy, cs, cs); }   // les derniers carreaux brillent : on voit où finir
        }
      }
    } else {
      ctx.fillStyle = "rgba(255,230,190,0.12)";
      for (let a = 0; a < 7; a++) { ctx.beginPath(); ctx.arc(x + r() * s, y + r() * s, s * (0.02 + r() * 0.03), 0, 7); ctx.fill(); }
    }
    if (k.e !== "herbes" && k.e !== "dure") {
      ctx.lineCap = "round";
      for (let a = 0; a < 3; a++) {
        const yy = y + s * (0.32 + a * 0.24), sw = Math.sin(this.t * 0.7 + i + a) * 0;
        ctx.strokeStyle = "rgba(0,0,0,0.16)"; ctx.lineWidth = s * 0.05; ctx.beginPath(); ctx.moveTo(x + s * 0.06, yy + sw); ctx.quadraticCurveTo(x + s * 0.5, yy + s * 0.04, x + s * 0.94, yy); ctx.stroke();
        ctx.strokeStyle = "rgba(255,225,175,0.10)"; ctx.lineWidth = s * 0.025; ctx.beginPath(); ctx.moveTo(x + s * 0.06, yy - s * 0.04); ctx.quadraticCurveTo(x + s * 0.5, yy, x + s * 0.94, yy - s * 0.04); ctx.stroke();
      }
    }
    if (k.arro > 0) { ctx.fillStyle = `rgba(30,80,140,${0.28 * (k.arro / 0.7)})`; ctx.fillRect(x, y, s, s); }
    if (k.paille) {
      ctx.strokeStyle = "rgba(235,200,90,0.9)"; ctx.lineWidth = Math.max(2, s * 0.03); ctx.lineCap = "round";
      const rp = graine(i * 17 + 3); for (let a = 0; a < 16; a++) { const px = x + rp() * s, py = y + rp() * s, an = rp() * 3; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(an) * s * 0.18, py + Math.sin(an) * s * 0.18); ctx.stroke(); }
    }
    ctx.restore();
    ctx.strokeStyle = "rgba(0,0,0,0.30)"; ctx.lineWidth = 2; arrondi(ctx, x, y, s, s, s * 0.14); ctx.stroke();
    ctx.strokeStyle = "rgba(255,240,210,0.22)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + s * 0.16, y + 1.5); ctx.lineTo(x + s * 0.84, y + 1.5); ctx.stroke();
    // trou, graine, plante
    {
      const prog = k.e === "trou" || k.e === "graine" ? 1 : k.e === "meuble" ? k.fo / TAPS_TROU : 0;
      if (prog > 0) {
        const hx = cx, hy = cy + s * 0.12, rx = s * (0.06 + 0.14 * prog), ry = s * (0.03 + 0.06 * prog);
        ctx.fillStyle = "#8a5e36"; ctx.beginPath(); ctx.ellipse(hx - rx * 0.95, hy + ry * 0.35, rx * 0.5, ry * 0.85, 0.25, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(hx + rx * 0.95, hy + ry * 0.35, rx * 0.5, ry * 0.85, -0.25, 0, 7); ctx.fill();
        ctx.fillStyle = "rgba(255,225,175,0.25)"; ctx.beginPath(); ctx.ellipse(hx - rx * 1.0, hy, rx * 0.3, ry * 0.4, 0.25, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(hx + rx * 1.0, hy, rx * 0.3, ry * 0.4, -0.25, 0, 7); ctx.fill();
        ctx.fillStyle = "#2e1b0e"; ctx.beginPath(); ctx.ellipse(hx, hy, rx, ry, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = "rgba(0,0,0,0.4)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(hx, hy, rx, ry, 0, 0, 7); ctx.stroke();
      }
    }
    if (k.e === "graine") { ctx.fillStyle = "#e8cf8a"; ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.1, s * 0.07, s * 0.045, 0.4, 0, 7); ctx.fill(); }
    if (k.e === "graine" && k.germe > 0.6) {
      const g = Math.min(1, (k.germe - 0.6) / 1), hh = s * 0.12 * g; ctx.strokeStyle = "#69c04f"; ctx.lineWidth = Math.max(2, s * 0.03); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(cx, cy + s * 0.1); ctx.lineTo(cx, cy + s * 0.1 - hh); ctx.stroke(); ctx.fillStyle = "#7fd45a";
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + d * s * 0.04 * g, cy + s * 0.1 - hh, s * 0.05 * g, s * 0.025 * g, d * -0.5, 0, 7); ctx.fill(); }
    }
    if (k.e === "pousse" || k.e === "mur") this.dessinPlante(ctx, k, cx, y + s, s);
    if (k.arro > 0) {
      const ph = 1 - k.arro / 0.7; ctx.fillStyle = `rgba(140,220,255,${0.9 * (1 - ph)})`;
      for (let d = 0; d < 6; d++) { const dx = x + s * (0.2 + d * 0.12), dy = y + s * (-0.05 + ph * (0.55 + (d % 3) * 0.1)); ctx.beginPath(); ctx.ellipse(dx, dy, s * 0.016, s * 0.034, 0, 0, 7); ctx.fill(); }
    }
    // herbes revenues : de petites touffes à arracher du doigt
    if (k.herbette > 0 && k.e !== "herbes") this.dessinTouffes(ctx, k, z, i);
    // jauge d'eau
    if (k.e === "graine" || k.e === "pousse") {
      const bw = s * 0.7, bx = x + (s - bw) / 2, by = y + s - Math.max(5, s * 0.07) - 2;
      ctx.fillStyle = "rgba(0,0,0,0.35)"; arrondi(ctx, bx, by, bw, Math.max(4, s * 0.06), 3); ctx.fill();
      ctx.fillStyle = k.eau < 0.2 ? "#ffb347" : "#58c4ff"; if (k.eau > 0.01) { arrondi(ctx, bx, by, Math.max(4, bw * k.eau), Math.max(4, s * 0.06), 3); ctx.fill(); }
    }
    ctx.restore();
  }

  /** Les touffes d'herbe : elles se balancent, tremblent quand on les touche, et disparaissent une à une. */
  dessinTouffes(ctx: CanvasRenderingContext2D, k: Case, z: Zone, i: number) {
    this.assurerTouffes(k, i);
    const s = z.w, t = this.t;
    ctx.save(); ctx.lineCap = "round";
    for (const f of k.tf) {
      const bx = z.x + f.x * s, by = z.y + f.y * s, H = f.h * s * (f.hp < 1 ? 0.85 : 1);
      const sh = f.sh > 0 ? Math.sin(f.sh * 70) * s * 0.035 * (f.sh / 0.3) : 0, sw = Math.sin(t * 2.2 + f.ph) * s * 0.012 + sh;
      ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.beginPath(); ctx.ellipse(bx, by + s * 0.01, s * 0.07, s * 0.022, 0, 0, 7); ctx.fill();
      if (k.e === "herbes" && k.herbe > 1) { ctx.fillStyle = f.hp < 1 ? "#a07a48" : "#7a5a34"; ctx.beginPath(); ctx.ellipse(bx, by, s * 0.05, s * 0.025, 0, 0, 7); ctx.fill(); }   // les racines accrochées se voient
      for (let b = -2; b <= 2; b++) {
        const hh = H * (1 - Math.abs(b) * 0.14), tx = bx + b * s * 0.045 + sw * (1 + Math.abs(b) * 0.4);
        ctx.strokeStyle = b % 2 ? "#5aa02c" : "#7bc043"; ctx.lineWidth = Math.max(2, s * 0.04);
        ctx.beginPath(); ctx.moveTo(bx + b * s * 0.012, by); ctx.quadraticCurveTo(bx + b * s * 0.03 + sw * 0.3, by - hh * 0.6, tx, by - hh); ctx.stroke();
      }
      ctx.strokeStyle = "rgba(210,255,160,0.45)"; ctx.lineWidth = Math.max(1, s * 0.014);
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + sw * 0.3, by - H * 0.6, bx + sw, by - H); ctx.stroke();
    }
    ctx.restore();
  }

  /** La plante reste toujours dans sa case : base à 84 % de la hauteur, sommet jamais au-dessus de 34 %. */
  dessinPlante(ctx: CanvasRenderingContext2D, k: Case, cx: number, bas: number, s: number) {
    const cu = CULTURES[k.crop], a = k.age, t = this.t, y0 = bas - s;
    const pied = y0 + s * 0.84, hMax = s * 0.5, h = hMax * (0.2 + 0.8 * a), top = pied - h;
    const sway = Math.sin(t * 2 + cx * 0.05) * s * 0.015 * (k.e === "mur" ? 1.5 : 1), penche = k.eau < 0.02 ? s * 0.05 : 0, sec = k.eau < 0.02;
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.24)"; ctx.beginPath(); ctx.ellipse(cx, pied + s * 0.02, s * (0.1 + 0.1 * a), s * 0.04, 0, 0, 7); ctx.fill();
    ctx.lineCap = "round";
    ctx.strokeStyle = "#2f6f2e"; ctx.lineWidth = Math.max(2.5, s * 0.05);
    ctx.beginPath(); ctx.moveTo(cx, pied); ctx.quadraticCurveTo(cx + sway + penche * 0.5, pied - h * 0.5, cx + sway + penche, top); ctx.stroke();
    ctx.strokeStyle = "#6ccf5c"; ctx.lineWidth = Math.max(1, s * 0.016);
    ctx.beginPath(); ctx.moveTo(cx - s * 0.008, pied); ctx.quadraticCurveTo(cx + sway + penche * 0.5 - s * 0.008, pied - h * 0.5, cx + sway + penche - s * 0.008, top); ctx.stroke();
    const nb = a < 0.3 ? 2 : a < 0.65 ? 4 : 6;
    for (let i = 0; i < nb; i++) {
      const lvl = i / Math.max(1, nb - 1), px = cx + (sway + penche) * lvl, py = pied - h * (0.2 + 0.75 * lvl), dir = i % 2 ? 1 : -1, L = s * (0.08 + 0.04 * a);
      const vent = Math.sin(t * 2.4 + i + cx * 0.03) * 0.12, rot = dir * -0.5 + (penche ? dir * 0.3 : 0) + vent;
      ctx.fillStyle = sec ? "#7d9a48" : "#3e9a38"; ctx.beginPath(); ctx.ellipse(px + dir * L * 0.8, py, L, L * 0.45, rot, 0, 7); ctx.fill();
      ctx.fillStyle = sec ? "rgba(255,255,200,0.14)" : "rgba(190,255,150,0.30)"; ctx.beginPath(); ctx.ellipse(px + dir * L * 0.8, py - L * 0.1, L * 0.78, L * 0.26, rot, 0, 7); ctx.fill();
    }
    // la fleur avant le fruit : on voit que la plante avance
    if (k.e === "pousse" && a > 0.38 && a < 0.62) {
      const fx = cx + sway + penche, fy = top - s * 0.02, pr = s * 0.032, gonfle = 0.7 + 0.3 * Math.sin(t * 3 + cx);
      const col = cu.id === "tomate" || cu.id === "ananas" ? "#ffe14a" : cu.id === "patate" || cu.id === "songe" ? "#e0a8ff" : "#ffffff";
      ctx.fillStyle = col; for (let p = 0; p < 5; p++) { const an = (p / 5) * 6.283 + t * 0.4; ctx.beginPath(); ctx.arc(fx + Math.cos(an) * pr * gonfle, fy + Math.sin(an) * pr * gonfle, pr * 0.7, 0, 7); ctx.fill(); }
      ctx.fillStyle = "#f2a31b"; ctx.beginPath(); ctx.arc(fx, fy, pr * 0.55, 0, 7); ctx.fill();
    }
    if (k.e === "mur") {
      const rebond = Math.sin(t * 5 + cx) * s * 0.015, r = s * 0.3;
      ctx.shadowColor = "rgba(255,230,100,0.9)"; ctx.shadowBlur = s * 0.18;
      dessinLegume(ctx, cu, cx + sway, top + rebond, s * 0.5, Math.sin(t * 3 + cx) * 0.08);
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#fff6b0";
      for (let j = 0; j < 3; j++) { const an = t * 1.6 + j * 2.094, sz = s * 0.045 * (0.7 + 0.3 * Math.sin(t * 6 + j * 2)); etincelle(ctx, cx + sway + Math.cos(an) * r, top + Math.sin(an) * r * 0.8, sz); }
    } else if (a > 0.55) {
      const g = (a - 0.55) / 0.45; ctx.globalAlpha = 0.85 + g * 0.15;
      dessinLegume(ctx, cu, cx + sway + penche, top, s * (0.16 + 0.16 * g));
    }
    ctx.restore();
  }

  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this;
    // ciel, montagnes, colline
    const nt = this.nuit / 0.4, t = this.t;
    const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, melange("#bfe6ff", "#6a5aa8", nt)); bg.addColorStop(0.35, melange("#eaf6d0", "#f6b47a", nt)); bg.addColorStop(1, melange("#6fb458", "#3d7a42", nt));
    ctx.fillStyle = bg; ctx.fillRect(0, 0, L, H);
    // soleil : il descend doucement le soir
    {
      const sx = L * 0.84, sy = H * 0.1 + nt * H * 0.2, sr = Math.min(L, H) * 0.045, col = melange("#fff2a8", "#ff9a55", nt);
      const halo = ctx.createRadialGradient(sx, sy, sr * 0.5, sx, sy, sr * 3.2); halo.addColorStop(0, "rgba(255,240,170,0.55)"); halo.addColorStop(1, "rgba(255,240,170,0)");
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(sx, sy, sr * 3.2, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(255,244,180,0.45)"; ctx.lineWidth = Math.max(2, sr * 0.18); ctx.lineCap = "round";
      for (let r = 0; r < 12; r++) { const an = r * 0.5236 + t * 0.15, a1 = sr * 1.35, a2 = sr * (1.75 + 0.25 * Math.sin(t * 2 + r)); ctx.beginPath(); ctx.moveTo(sx + Math.cos(an) * a1, sy + Math.sin(an) * a1); ctx.lineTo(sx + Math.cos(an) * a2, sy + Math.sin(an) * a2); ctx.stroke(); }
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, 7); ctx.fill();
    }
    // nuages qui passent
    for (let c = 0; c < 3; c++) {
      const cxn = ((t * (7 + c * 3) + c * L * 0.42) % (L + 220)) - 110, cyn = 26 + c * 20, r = 11 + c * 2;
      ctx.fillStyle = `rgba(255,255,255,${0.78 - nt * 0.35})`;
      for (const [dx, dy, k] of [[-1.5, 0.3, 0.9], [0, 0, 1.25], [1.6, 0.25, 1], [0.4, 0.5, 1.4]]) { ctx.beginPath(); ctx.arc(cxn + dx * r, cyn + dy * r, r * k, 0, 7); ctx.fill(); }
    }
    // un paille-en-queue traverse le ciel
    if (this.oiseau) {
      const o = this.oiseau, ay = o.y + Math.sin(o.t * 1.4) * 8, ail = Math.sin(o.t * 9) * 7, u = Math.min(L, H) * 0.012;
      ctx.save(); ctx.translate(o.x, ay); ctx.strokeStyle = "#e8452e"; ctx.lineWidth = Math.max(1.5, u * 0.22); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-u * 2, 0); ctx.lineTo(-u * 8, u * 1.4); ctx.moveTo(-u * 2, u * 0.3); ctx.lineTo(-u * 7.5, u * 2.4); ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(0, 0, u * 2.4, u * 0.9, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = Math.max(2, u * 0.5); ctx.beginPath(); ctx.moveTo(-u * 0.4, 0); ctx.quadraticCurveTo(-u, -u * 2 - ail, -u * 2.6, -u * 2.6 - ail); ctx.moveTo(u * 0.2, 0); ctx.quadraticCurveTo(u * 0.8, -u * 2 - ail, u * 0.2, -u * 3 - ail); ctx.stroke();
      ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(u * 1.7, -u * 0.2, u * 0.22, 0, 7); ctx.fill(); ctx.restore();
    }
    montagnes(ctx, L, H * 0.3, H * 0.07, "rgba(110,150,140,0.6)", 2, 0, 5); montagnes(ctx, L, H * 0.34, H * 0.05, "rgba(70,130,90,0.7)", 5, 40, 7);
    // cadre du potager
    const cz = this.champ;
    ctx.fillStyle = "rgba(0,0,0,0.25)"; arrondi(ctx, cz.x - 7, cz.y - 5, cz.w + 20, cz.h + 20, 16); ctx.fill();
    const bois = ctx.createLinearGradient(0, cz.y - 10, 0, cz.y + cz.h + 10); bois.addColorStop(0, "#9a6a34"); bois.addColorStop(1, "#5e3c1c");
    ctx.fillStyle = bois; arrondi(ctx, cz.x - 10, cz.y - 10, cz.w + 20, cz.h + 20, 16); ctx.fill();
    ctx.strokeStyle = "#d6aa6c"; ctx.lineWidth = 3; arrondi(ctx, cz.x - 10, cz.y - 10, cz.w + 20, cz.h + 20, 16); ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 2; arrondi(ctx, cz.x - 4, cz.y - 4, cz.w + 8, cz.h + 8, 10); ctx.stroke();
    ctx.fillStyle = "rgba(255,230,180,0.55)";
    for (const [px, py] of [[cz.x - 5, cz.y - 5], [cz.x + cz.w + 5, cz.y - 5], [cz.x - 5, cz.y + cz.h + 5], [cz.x + cz.w + 5, cz.y + cz.h + 5]]) { ctx.beginPath(); ctx.arc(px, py, 2, 0, 7); ctx.fill(); }
    this.cases.forEach((k, i) => this.dessinCase(ctx, k, this.caseZone(i), i));
    // la terre, les feuilles et les brins qui tombent vers le bas
    for (const m of this.miettes) {
      ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, (m.vie - m.t) / 0.35)); ctx.translate(m.x, m.y); ctx.rotate(m.rot);
      if (m.k === "terre") { ctx.fillStyle = m.col; ctx.beginPath(); ctx.ellipse(0, 0, m.r, m.r * 0.8, 0, 0, 7); ctx.fill(); ctx.fillStyle = "rgba(255,225,175,0.25)"; ctx.beginPath(); ctx.arc(-m.r * 0.25, -m.r * 0.3, m.r * 0.35, 0, 7); ctx.fill(); }
      else if (m.k === "feuille") { ctx.fillStyle = m.col; ctx.beginPath(); ctx.ellipse(0, 0, m.r * 1.3, m.r * 0.55, 0, 0, 7); ctx.fill(); }
      else { ctx.strokeStyle = m.col; ctx.lineWidth = Math.max(1.5, m.r * 0.4); ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-m.r * 1.4, 0); ctx.lineTo(m.r * 1.4, 0); ctx.stroke(); }
      ctx.restore();
    }
    // plantes amies : un petit cœur vert entre deux légumes différents voisins
    {
      const vivant = (k: Case | undefined) => !!k && (k.e === "graine" || k.e === "pousse" || k.e === "mur");
      for (let i = 0; i < this.cases.length; i++) {
        const k = this.cases[i], z = this.caseZone(i); if (!vivant(k)) continue;
        const dr = i % this.cols < this.cols - 1 ? this.cases[i + 1] : undefined, bs = this.cases[i + this.cols];
        const coeur = (px: number, py: number, ph: number) => { ctx.save(); ctx.fillStyle = "#fff"; ctx.globalAlpha = 0.6 + 0.3 * Math.sin(t * 3 + ph); emoji(ctx, "💚", px, py, Math.min(16, z.w * 0.24)); ctx.restore(); };
        if (vivant(dr) && dr!.crop !== k.crop) coeur(z.x + z.w + this.champ.gap / 2, z.y + z.w / 2, i);
        if (vivant(bs) && bs!.crop !== k.crop) coeur(z.x + z.w / 2, z.y + z.w + this.champ.gap / 2, i + 1);
      }
    }
    // rythme des gestes : un filet doré sur le haut du cadre, qui se vide tout seul
    if (this.chaine >= 2 && this.chaineT > 0) {
      const w = cz.w * (this.chaineT / 2.4), gr = ctx.createLinearGradient(cz.x, 0, cz.x + cz.w, 0); gr.addColorStop(0, "#ffe066"); gr.addColorStop(1, "#ff9a3c");
      ctx.fillStyle = gr; arrondi(ctx, cz.x, cz.y - 8, Math.max(4, w), 4, 2); ctx.fill();
    }
    // abeille
    if (this.abeille) {
      const b = this.abeille; ctx.save(); ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 8); ctx.strokeStyle = "#fff6b0"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x, b.y, 24 + Math.sin(t * 5) * 2, 0, 7); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.translate(b.x, b.y); ctx.scale(b.dir, 1); ctx.rotate(Math.sin(t * 9) * 0.12); ctx.fillStyle = "#fff"; emoji(ctx, "🐝", 0, 0, 34); ctx.restore();
    }
    // coup de lame : un croissant blanc qui balaye la case
    for (const c of this.coupes) {
      const p = c.t / 0.4, L2 = this.champ.s * 0.75, bal = Math.min(1, p * 3);
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.ang); ctx.lineCap = "round"; ctx.globalAlpha = Math.max(0, 1 - p * 1.4);
      ctx.strokeStyle = "rgba(255,255,255,0.95)"; ctx.lineWidth = 5 + c.q * 1.5; ctx.shadowColor = c.col; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.moveTo(-L2 + 2 * L2 * Math.max(0, bal - 0.5), -L2 * 0.3 + 0.25 * L2 * Math.max(0, bal - 0.5)); ctx.quadraticCurveTo(0, L2 * 0.35 * bal, -L2 + 2 * L2 * bal, -L2 * 0.3 + 0.3 * L2 * bal); ctx.stroke();
      ctx.restore();
    }
    // les récoltes s'envolent vers le bon de commande
    for (const e of this.envols) {
      const p = e.t / 0.6, ez = 1 - Math.pow(1 - p, 3), to = this.slots[e.crop] || { x: this.ticket.x + 40, y: this.ticket.y + 15 };
      dessinLegume(ctx, CULTURES[e.crop], e.x + (to.x - e.x) * ez, e.y + (to.y - e.y) * ez - Math.sin(p * Math.PI) * 40, this.champ.s * 0.5 * (1 - ez) + 24 * ez, p * 6);
    }
    // ondes des gestes
    for (const r of this.ripples) { ctx.strokeStyle = `rgba(${r.c},${0.7 * (1 - r.t / 0.5)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(r.x, r.y, 8 + r.t * 60, 0, 7); ctx.stroke(); }
    // bon de commande du marché
    {
      const tz = this.ticket, gap = 10, items = this.commande.map((o) => { const st = this.stock.filter((x) => x.crop === o.crop).length; return { o, txt: `${Math.min(o.fait, o.n)}/${o.n}${st ? ` +${st}` : ""}` }; });
      const vend = this.stock.length > 0, pul = vend ? 0.5 + 0.5 * Math.sin(this.t * 8) : 0;
      ctx.font = "800 15px Nunito, system-ui, sans-serif";
      const lib = vend ? `Vendre ×${this.stock.length}` : "Marché", labW = Math.max(78, ctx.measureText(lib).width + 22);
      const ws = items.map((it) => 26 + ctx.measureText(it.txt).width + (it.o.fait >= it.o.n ? 18 : 0));
      const tot = ws.reduce((a, b) => a + b, 0) + gap * (items.length - 1) + labW + 14;
      const x0 = tz.x + (this.memeLigne ? 0 : Math.max(0, (tz.w - tot) / 2));
      this.ticketBox = { x: x0, y: tz.y, w: Math.min(tot, tz.w), h: tz.h };
      ctx.fillStyle = vend ? melange("#fff0b0", "#ffc94a", pul) : "rgba(255,246,214,0.92)"; arrondi(ctx, x0, tz.y, Math.min(tot, tz.w), tz.h, 12); ctx.fill();
      ctx.strokeStyle = "#c9a064"; ctx.lineWidth = 2; arrondi(ctx, x0, tz.y, Math.min(tot, tz.w), tz.h, 12); ctx.stroke();
      if (this.ticketPulse > 0) { ctx.save(); ctx.strokeStyle = `rgba(255,214,80,${this.ticketPulse / 0.45})`; ctx.lineWidth = 4; arrondi(ctx, x0 - 2, tz.y - 2, Math.min(tot, tz.w) + 4, tz.h + 4, 14); ctx.stroke(); ctx.restore(); }
      ctx.fillStyle = "#6b4a2c"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(lib, x0 + 10, tz.y + tz.h / 2 + 1);
      let xx = x0 + labW;
      items.forEach((it, i) => {
        const cu = CULTURES[it.o.crop], ok = it.o.fait >= it.o.n;
        this.slots[it.o.crop] = { x: xx + 11, y: tz.y + tz.h / 2 };
        dessinLegume(ctx, cu, xx + 11, tz.y + tz.h / 2, 24);
        ctx.fillStyle = ok ? "#2f8a3a" : "#3a2412"; ctx.textAlign = "left"; ctx.fillText(it.txt + (ok ? " ✓" : ""), xx + 26, tz.y + tz.h / 2 + 1);
        xx += ws[i] + gap;
      });
    }
    // puces de graines
    for (const p of this.puces) {
      const cu = CULTURES[p.i], sel = p.i === this.graineSel;
      ctx.fillStyle = sel ? "rgba(255,240,170,0.97)" : "rgba(255,255,255,0.75)"; arrondi(ctx, p.z.x, p.z.y, p.z.w, p.z.h, 12); ctx.fill();
      if (sel) { ctx.strokeStyle = this.outil === "semer" ? "#e8932a" : "#7a9a4a"; ctx.lineWidth = 3; arrondi(ctx, p.z.x, p.z.y, p.z.w, p.z.h, 12); ctx.stroke(); }
      dessinLegume(ctx, cu, p.z.x + p.z.w / 2, p.z.y + p.z.h / 2, Math.min(p.z.w, p.z.h) * 0.78);
    }
    // letchi précieux
    if (this.precieux) {
      const p = this.precieux, img = this.c.img("letchi");
      const sc = 1 + Math.sin(this.t * 6) * 0.08; ctx.save(); ctx.translate(p.x, p.y - Math.abs(Math.sin(this.t * 3)) * 6); ctx.scale(sc, sc);
      ctx.shadowColor = "rgba(255,90,150,0.95)"; ctx.shadowBlur = 20;
      if (img) ctx.drawImage(img, -26, -26, 52, 52); else emoji(ctx, "🍒", 0, 0, 44);
      ctx.restore();
    }
    // boutons des outils
    const aide = this.inactif > DELAI_AIDE && !this.fini ? this.cibleAide() : null;
    const sug = aide?.outil ?? (this.pb ? null : this.conseil());
    this.outils.forEach((id, k) => {
      const z = this.boutons[k], sel = id === this.outil, pulse = sug === id && !sel ? 0.5 + 0.5 * Math.sin(this.t * 6) : 0;
      if (sel) { ctx.save(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 4; ctx.shadowColor = "#ffe066"; ctx.shadowBlur = 12; arrondi(ctx, z.x - 2, z.y - 2, z.w + 4, z.h + 4, Math.min(20, z.h / 2 + 2)); ctx.stroke(); ctx.restore(); }
      if (pulse) { ctx.save(); ctx.strokeStyle = `rgba(255,255,255,${0.4 + pulse * 0.5})`; ctx.lineWidth = 3; arrondi(ctx, z.x - 2, z.y - 2, z.w + 4, z.h + 4, Math.min(20, z.h / 2 + 2)); ctx.stroke(); ctx.restore(); }
      bouton(ctx, z, OUTILS.find((o) => o.id === id)!.nom, { fond: sel ? "#ffd65a" : "#f4ead0", taille: 15, appui: sel ? this.appui * 3 : 0 });
    });
    // iakwfx : après 0,9 s sans geste, une main montre exactement quoi faire
    if (aide) {
      const bob = Math.abs(Math.sin(this.t * 5)) * 10, ring = 0.5 + 0.5 * Math.sin(this.t * 7);
      if (aide.vendre) {
        const b = this.ticketBox; ctx.save(); ctx.strokeStyle = `rgba(255,224,102,${0.5 + ring * 0.5})`; ctx.lineWidth = 4; arrondi(ctx, b.x - 3, b.y - 3, b.w + 6, b.h + 6, 14); ctx.stroke(); ctx.fillStyle = "#fff"; emoji(ctx, "👆", b.x + b.w / 2, b.y + b.h + 16 + bob, 30); ctx.restore();
      } else if (aide.i !== undefined) {
        const z = this.caseZone(aide.i); ctx.save(); ctx.strokeStyle = `rgba(255,255,255,${0.45 + ring * 0.5})`; ctx.lineWidth = 4; arrondi(ctx, z.x + 2, z.y + 2, z.w - 4, z.h - 4, z.w * 0.14); ctx.stroke();
        const pa = this.pointAide(aide.i, aide.outil, z);
        ctx.fillStyle = "#fff"; ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 6; emoji(ctx, "👆", pa.x, pa.y + (pa.balaye ? 6 : bob), Math.min(34, z.w * 0.4)); ctx.restore();
      }
    }
    // message : dans sa propre zone, jamais sur le potager
    if (this.msgT > 0 && this.msg) {
      const z = this.zoneMsg, a = Math.min(1, this.msgT), w = Math.min(z.w, 440);
      ctx.save(); ctx.globalAlpha = a; ctx.font = "800 14px Nunito, system-ui, sans-serif";
      const lignes = this.coupe(ctx, this.msg, w - 24).slice(0, 2), hh = Math.min(z.h, lignes.length * 18 + 10), yy = z.y + (z.h - hh) / 2;
      ctx.fillStyle = "rgba(40,24,10,0.85)"; arrondi(ctx, z.x + (z.w - w) / 2, yy, w, hh, 12); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      lignes.forEach((l, i) => ctx.fillText(l, z.x + z.w / 2, yy + 5 + 9 + i * 18));
      ctx.restore();
    }
    // le pinceau : un cercle montre la largeur qui nettoie sous le doigt
    if (this.glisse && this.doigt && (this.outil === "herbes" || this.outil === "gratter")) {
      ctx.save(); ctx.strokeStyle = "rgba(255,255,255,0.45)"; ctx.setLineDash([5, 5]); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(this.doigt.x, this.doigt.y, this.rayon(this.outil), 0, 7); ctx.stroke(); ctx.restore();
    }
    // outil sous le doigt
    if (this.glisse && this.doigt) emoji(ctx, OUTILS.find((o) => o.id === this.outil)!.nom.split(" ")[0], this.doigt.x + 18, this.doigt.y - 22, 32);
    if (this.pluie > 0) { ctx.fillStyle = "rgba(60,90,130,0.08)"; ctx.fillRect(0, 0, L, H); }
    if (this.t < 1.6) { ctx.save(); ctx.globalAlpha = Math.min(1, 1.6 - this.t); texteContour(ctx, `Niveau ${this.niveau}`, L / 2, H * 0.22, Math.min(30, L / 12), "#fff"); ctx.restore(); }
  }
  coupe(ctx: CanvasRenderingContext2D, t: string, maxW: number) {
    const l: string[] = []; let cur = "";
    for (const m of t.split(" ")) { const e = cur ? cur + " " + m : m; if (cur && ctx.measureText(e).width > maxW) { l.push(cur); cur = m; } else cur = e; }
    if (cur) l.push(cur); return l;
  }
}

const GROUPES = [
  { nom: "Premières graines", emoji: "🌱", debut: 1, fin: 10 },
  { nom: "Le carré qui grandit", emoji: "🥕", debut: 11, fin: 20 },
  { nom: "Le jardin créole", emoji: "🌶️", debut: 21, fin: 30 },
  { nom: "Le grand potager", emoji: "🍍", debut: 31, fin: 45 },
  { nom: "Le marché du samedi", emoji: "🧺", debut: 46, fin: 60 },
  { nom: "Le jardin des gramoun", emoji: "🏡", debut: 61, fin: 80 },
  { nom: "Maître jardinier", emoji: "🏅", debut: 81, fin: 100 },
];

const def: DefJeu = {
  id: "potager-pei",
  titre: "Mon potager péi",
  accroche: "Désherbe, gratte, troue, sème, arrose et récolte les légumes de La Réunion.",
  regles: ["Glisse le doigt pour arracher toutes les herbes et gratter toute la terre.", "Tapote plusieurs fois pour creuser, puis sème et arrose.", "Récolte et vends la commande du marché."],
  modes: {
    trankil: ["Choisis un outil, puis glisse ou tapote sur les cases.", "Un outil brille pour t'aider à trouver la suite.", "Pas de temps limité : prends ton temps."],
    probleme: ["Glisse sur toute la case, tapote pour creuser, sème, arrose.", "Le soleil sèche vite la terre et les herbes reviennent.", "Termine la commande avant la fin du temps."],
  },
  themeFx: "flore",
  iakwfx: true, echoToucher: true,
  niveaux: 100,
  groupes: GROUPES,
  theme: THEMES.jardin,
  images: { letchi: "/visuels/letchi-precieux.webp" },
  creer: (c, n) => new Potager(c, n),
  progression: P.progression,
};
export default def;
