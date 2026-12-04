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
const NIVEAU_PAILLAGE = 6;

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
  { titre: "Une commande, des légumes variés", texte: "Cultiver plusieurs légumes différents sur un jardin aide à garder une terre en bonne santé. Chaque plante a ses besoins." },
];
const DEFIS = [
  { txt: "Récolte 8 légumes en une partie", cle: "recoltes", cible: 8 },
  { txt: "Récolte 3 légumes superbes (soin parfait)", cle: "superbes", cible: 3 },
  { txt: "Arrache 15 mauvaises herbes", cle: "herbes", cible: 15 },
  { txt: "Arrose 14 fois", cle: "arrosages", cible: 14 },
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
  herbette: number; paille: boolean; sec: number; envahie: number; pulse: number; sec_t: number;
};
const neuve = (herbe: number): Case => ({ e: "herbes", herbe, gratte: 0, crop: -1, age: 0, eau: 0, germe: 0, herbette: 0, paille: false, sec: 0, envahie: 0, pulse: 0, sec_t: 0 });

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
    emoji(ctx, cu.e, 0, 0, s * 0.8);
  }
  ctx.restore();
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
    this.c.sons.reveiller();
    for (let k = 0; k < this.boutons.length; k++) {
      if (dedans(this.boutons[k], x, y)) {
        this.outil = this.outils[k]; this.appui = 0.2; this.c.sons.clic(); this.c.kw.ev("clic", x, y);
        this.dire(`Outil : ${OUTILS.find((o) => o.id === this.outil)!.court}. Touche ou glisse sur les cases.`, 1.8); this.hud(); return;
      }
    }
    for (const p of this.puces) if (dedans(p.z, x, y)) {
      this.graineSel = p.i; this.outil = "semer"; this.c.sons.clic();
      this.dire(`Graine choisie : ${CULTURES[p.i].nom}`, 1.8); this.hud(); return;
    }
    if (this.precieux && Math.hypot(this.precieux.x - x, this.precieux.y - y) < 40) { this.prendrePrecieux(); return; }
    const i = this.caseSous(x, y);
    this.glisse = true; this.derniere = -1; this.doigt = { x, y };
    if (i >= 0) { this.derniere = i; this.agir(i, true); }
  }
  move(x: number, y: number) {
    if (this.fini) return;
    this.doigt = { x, y };
    if (!this.glisse) return;
    const i = this.caseSous(x, y);
    if (i >= 0 && i !== this.derniere) { this.derniere = i; this.agir(i, false); }
  }
  up() { this.glisse = false; this.derniere = -1; this.doigt = null; }

  prendrePrecieux() {
    if (!this.precieux) return;
    const p = this.precieux; this.precieux = null; this.precieuxPris++; this.score += 150;
    this.c.kw.ev("letchi", p.x, p.y, { n: 1 }); this.c.kw.ev("pepite", p.x, p.y); this.c.sons.piece();
    this.c.kw.joue("poussiereOr", p.x, p.y, { intensite: 0.9 }); this.c.fx.texte("Letchi précieux !", p.x, p.y - 40, "#ffb0cc", 22);
    this.hud();
  }

  agir(i: number, tape: boolean) {
    const k = this.cases[i], z = this.caseZone(i), cx = z.x + z.w / 2, cy = z.y + z.h / 2, o = this.outil;
    const fait = () => { k.pulse = 0.35; this.ripples.push({ x: cx, y: cy, t: 0, c: "255,255,255" }); };
    const refus = (m: string) => { if (tape) { this.dire(m); this.c.sons.mauvais(); } };
    switch (o) {
      case "herbes": {
        if (k.e === "herbes") {
          if (k.herbe > 1 && this.humide <= 0) { k.herbe--; this.c.sons.swoosh(); this.c.kw.joue("feuilles", cx, cy, { intensite: 0.4 }); fait(); this.dire("Il reste des racines : la terre est sèche. Après la pluie, c'est plus facile.", 2.4); return; }
          k.e = "dure"; k.herbe = 0; this.herbesArr++; this.score += 5; this.c.sons.swoosh(); this.c.kw.joue("feuilles", cx, cy, { intensite: 0.7 }); fait();
          this.c.fx.texte("Herbes arrachées", cx, cy - z.h * 0.3, "#d9ffb0", 14);
        } else if (k.herbette > 0) {
          k.herbette = 0; this.herbesArr++; this.score += 3; this.c.sons.swoosh(); this.c.kw.joue("feuilles", cx, cy, { intensite: 0.4 }); fait();
        } else refus("Pas d'herbes ici.");
        break;
      }
      case "gratter": {
        if (k.e === "herbes") return refus(MESSAGES.herbes);
        if (k.herbette > 0 && (k.e === "dure" || k.e === "meuble" || k.e === "trou")) return refus("Des herbes ont repoussé : enlève-les d'abord.");
        if (k.e === "dure") {
          k.gratte++; this.c.sons.swoosh(); this.c.kw.joue("poussiere", cx, cy, { intensite: 0.5 }); fait();
          if (k.gratte >= 2) { k.e = "meuble"; k.gratte = 0; this.score += 8; this.c.sons.pop(1); this.c.fx.texte("Terre meuble", cx, cy - z.h * 0.3, "#ffe0b0", 14); }
        } else refus(k.e === "meuble" ? "La terre est déjà meuble." : MESSAGES[k.e]);
        break;
      }
      case "trouer": {
        if (k.e === "herbes" || k.e === "dure") return refus(MESSAGES[k.e]);
        if (k.herbette > 0 && k.e === "meuble") return refus("Des herbes ont repoussé : enlève-les d'abord.");
        if (k.e === "meuble") { k.e = "trou"; this.score += 5; this.c.sons.clic(); this.c.kw.joue("poussiere", cx, cy, { intensite: 0.3 }); fait(); }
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
          k.eau = Math.min(1, k.eau + 0.75); this.arrosages++; this.c.sons.plouf(); this.c.fx.gerbe(cx, cy - z.h * 0.2, "#7ad0ff", 9, 160, 2, 500); fait();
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
    const pts = q * 40; this.score += pts; this.qTotal += q; this.recoltes++; if (q === 3) this.superbes++;
    const o = this.commande.find((m) => m.crop === k.crop && m.fait < m.n);
    if (o) o.fait++;
    this.c.sons.bon(); this.c.kw.ev("bonne", cx, cy, { points: pts }); this.c.kw.joue("poussiereOr", cx, cy, { intensite: 0.3 + q * 0.2 });
    this.c.fx.texte(q === 3 ? "Superbe !" : q === 2 ? "Belle récolte" : "Récolté", cx, cy - z.h * 0.35, q === 3 ? "#ffe066" : "#d9ffb0", q === 3 ? 20 : 16);
    if (q === 3) this.c.kw.joue("etoiles", cx, cy, { intensite: 0.7 });
    if (!o) this.c.fx.texte("Hors commande, mais ça rapporte", cx, cy + z.h * 0.35, "#ffffff", 12);
    // la terre reste meuble : on peut refaire un trou
    k.e = "meuble"; k.crop = -1; k.age = 0; k.eau = 0; k.sec = 0; k.envahie = 0; k.herbette = 0; k.pulse = 0.4;
    this.hud();
    if (this.commande.every((m) => m.fait >= m.n)) this.terminer(true);
  }

  // ------------------------------------------------------------ boucle
  maj(dt: number) {
    if (this.fini) return;
    this.t += dt; this.appui = Math.max(0, this.appui - dt); this.humide = Math.max(0, this.humide - dt);
    if (this.msgT > 0) this.msgT -= dt;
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
    for (const k of this.cases) {
      k.pulse = Math.max(0, k.pulse - dt);
      const bon = k.paille ? 0.5 : 1;
      if (k.e === "graine" || k.e === "pousse") {
        const cu = CULTURES[k.crop];
        k.eau = Math.max(0, k.eau - dt * evap * cu.soif * bon);
        if (k.eau < 0.02) k.sec += dt;
        if (k.herbette > 0) k.envahie += dt;
        if (k.e === "graine") { if (k.eau > 0.02) k.germe += dt; if (k.germe > 1.6) { k.e = "pousse"; k.age = 0; } }
        else {
          let v = k.eau > 0.02 ? 1 : 0;
          if (k.herbette > 0) v *= 0.45;
          k.age += (dt / cu.duree) * v * (k.paille ? 1.15 : 1);
          if (k.age >= 1) { k.age = 1; k.e = "mur"; k.pulse = 0.5; this.c.kw.joue("anneau", this.caseZone(this.cases.indexOf(k)).x + this.champ.s / 2, this.caseZone(this.cases.indexOf(k)).y + this.champ.s / 2, { intensite: 0.3 }); }
        }
      }
      // les mauvaises herbes reviennent (moins sous paillage)
      if (k.e !== "herbes" && k.e !== "dure" && k.herbette <= 0 && this.rnd() < dt * apparition * (k.paille ? 0.3 : 1)) k.herbette = 1;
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
    const total = this.commande.reduce((s, o) => s + o.n, 0), faits = this.commande.reduce((s, o) => s + Math.min(o.fait, o.n), 0);
    let score = this.score; if (gagne && this.duree) score += Math.round((this.duree - this.t) * 2);
    const moy = this.recoltes ? this.qTotal / this.recoltes : 0;
    const e = !gagne ? 0 : etoiles3(moy * 40 * total + (this.duree ? (this.duree - this.t) * 0.5 : 0), [total * 60, total * 90, total * 108]);
    const b = P.bilan(score, { recoltes: this.recoltes, superbes: this.superbes, herbes: this.herbesArr, arrosages: this.arrosages }, this.c.rnd);
    const lignes = [`${this.recoltes} légume${this.recoltes > 1 ? "s" : ""} récolté${this.recoltes > 1 ? "s" : ""}, dont ${this.superbes} superbe${this.superbes > 1 ? "s" : ""}`];
    lignes.push(gagne ? "Commande du marché livrée !" : `Commande incomplète : ${faits}/${total}. Retente, la terre t'attend.`);
    if (gagne && e < 3) lignes.push("Pour plus d'étoiles : enlève vite les herbes et ne laisse pas la terre sécher.");
    if (this.precieuxPris > 0) lignes.push("Un letchi précieux ramassé");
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
    if (k.e === "herbes") c1 = "#4f7a2e"; else if (k.e === "dure") c1 = "#b9915a"; else if (k.e === "meuble" || k.e === "trou") c1 = "#6a4326";
    ctx.save(); ctx.translate(cx, cy); const gonfle = 1 + k.pulse * 0.12; ctx.scale(gonfle, gonfle); ctx.translate(-cx, -cy);
    ctx.fillStyle = c1; arrondi(ctx, x, y, s, s, s * 0.14); ctx.fill();
    if (hum) { ctx.fillStyle = `rgba(30,18,10,${hum})`; arrondi(ctx, x, y, s, s, s * 0.14); ctx.fill(); }
    ctx.save(); arrondi(ctx, x, y, s, s, s * 0.14); ctx.clip();
    const r = graine(i * 131 + 7);
    if (k.e === "herbes") {
      const n = k.herbe > 1 ? 16 : 9;
      for (let a = 0; a < n; a++) {
        const px = x + (0.1 + r() * 0.8) * s, py = y + (0.35 + r() * 0.6) * s, h = s * (0.22 + r() * 0.2), sw = (r() - 0.5) * s * 0.18;
        ctx.strokeStyle = a % 3 ? "#7bc043" : "#5aa02c"; ctx.lineWidth = Math.max(2, s * 0.045); ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + sw * 0.4, py - h * 0.6, px + sw, py - h); ctx.stroke();
      }
    } else if (k.e === "dure") {
      ctx.strokeStyle = "rgba(90,60,30,0.55)"; ctx.lineWidth = 2;
      for (let a = 0; a < 5; a++) { const px = x + r() * s, py = y + r() * s; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + (r() - 0.5) * s * 0.4, py + (r() - 0.2) * s * 0.3); ctx.lineTo(px + (r() - 0.5) * s * 0.5, py + r() * s * 0.4); ctx.stroke(); }
      if (k.gratte > 0) { ctx.strokeStyle = "rgba(60,36,18,0.7)"; ctx.lineWidth = 3; for (let a = 0; a < 4; a++) { ctx.beginPath(); ctx.moveTo(x + s * 0.15, y + s * (0.25 + a * 0.18)); ctx.lineTo(x + s * 0.85, y + s * (0.3 + a * 0.18)); ctx.stroke(); } }
    } else {
      ctx.fillStyle = "rgba(255,230,190,0.12)";
      for (let a = 0; a < 7; a++) { ctx.beginPath(); ctx.arc(x + r() * s, y + r() * s, s * (0.02 + r() * 0.03), 0, 7); ctx.fill(); }
    }
    if (k.paille) {
      ctx.strokeStyle = "rgba(235,200,90,0.9)"; ctx.lineWidth = Math.max(2, s * 0.03); ctx.lineCap = "round";
      const rp = graine(i * 17 + 3); for (let a = 0; a < 16; a++) { const px = x + rp() * s, py = y + rp() * s, an = rp() * 3; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(an) * s * 0.18, py + Math.sin(an) * s * 0.18); ctx.stroke(); }
    }
    ctx.restore();
    // trou, graine, plante
    if (k.e === "trou" || k.e === "graine") { ctx.fillStyle = "#2e1b0e"; ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.12, s * 0.2, s * 0.09, 0, 0, 7); ctx.fill(); }
    if (k.e === "graine") { ctx.fillStyle = "#e8cf8a"; ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.1, s * 0.07, s * 0.045, 0.4, 0, 7); ctx.fill(); }
    if (k.e === "pousse" || k.e === "mur") this.dessinPlante(ctx, k, cx, y + s, s);
    // herbes revenues
    if (k.herbette > 0 && k.e !== "herbes") {
      ctx.strokeStyle = "#7bc043"; ctx.lineWidth = Math.max(2, s * 0.04); ctx.lineCap = "round";
      [[0.14, 0.9], [0.84, 0.88], [0.5, 0.94]].forEach(([fx, fy], a) => { const px = x + fx * s, py = y + fy * s; for (let b = -1; b <= 1; b++) { ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + b * s * 0.04, py - s * 0.1, px + b * s * 0.1, py - s * (0.2 + a * 0.02)); ctx.stroke(); } });
    }
    // jauge d'eau
    if (k.e === "graine" || k.e === "pousse") {
      const bw = s * 0.7, bx = x + (s - bw) / 2, by = y + s - Math.max(5, s * 0.07) - 2;
      ctx.fillStyle = "rgba(0,0,0,0.35)"; arrondi(ctx, bx, by, bw, Math.max(4, s * 0.06), 3); ctx.fill();
      ctx.fillStyle = k.eau < 0.2 ? "#ffb347" : "#58c4ff"; if (k.eau > 0.01) { arrondi(ctx, bx, by, Math.max(4, bw * k.eau), Math.max(4, s * 0.06), 3); ctx.fill(); }
    }
    ctx.restore();
  }

  /** La plante reste toujours dans sa case : base à 84 % de la hauteur, sommet jamais au-dessus de 34 %. */
  dessinPlante(ctx: CanvasRenderingContext2D, k: Case, cx: number, bas: number, s: number) {
    const cu = CULTURES[k.crop], a = k.age, t = this.t, y0 = bas - s;
    const pied = y0 + s * 0.84, hMax = s * 0.5, h = hMax * (0.2 + 0.8 * a), top = pied - h;
    const sway = Math.sin(t * 2 + cx * 0.05) * s * 0.015 * (k.e === "mur" ? 1.5 : 1), penche = k.eau < 0.02 ? s * 0.05 : 0;
    ctx.save();
    ctx.strokeStyle = "#3f8a3a"; ctx.lineWidth = Math.max(2, s * 0.045); ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(cx, pied); ctx.quadraticCurveTo(cx + sway + penche * 0.5, pied - h * 0.5, cx + sway + penche, top); ctx.stroke();
    const nb = a < 0.3 ? 2 : a < 0.65 ? 4 : 6;
    ctx.fillStyle = k.eau < 0.02 ? "#8aae52" : "#58b84a";
    for (let i = 0; i < nb; i++) {
      const lvl = i / Math.max(1, nb - 1), px = cx + (sway + penche) * lvl, py = pied - h * (0.2 + 0.75 * lvl), dir = i % 2 ? 1 : -1, L = s * (0.08 + 0.04 * a);
      ctx.beginPath(); ctx.ellipse(px + dir * L * 0.8, py, L, L * 0.45, dir * -0.5 + (penche ? dir * 0.3 : 0), 0, 7); ctx.fill();
    }
    if (k.e === "mur") {
      const rebond = Math.sin(t * 5 + cx) * s * 0.015, r = s * 0.27;
      ctx.shadowColor = "rgba(255,230,100,0.9)"; ctx.shadowBlur = s * 0.15;
      dessinLegume(ctx, cu, cx + sway, top + rebond, s * 0.5, Math.sin(t * 3 + cx) * 0.08);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255,240,150,0.9)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx + sway, top, r + Math.sin(t * 6) * 1.5, 0, 7); ctx.stroke();
    } else if (a > 0.55) {
      const g = (a - 0.55) / 0.45; ctx.globalAlpha = 0.5 + g * 0.4;
      dessinLegume(ctx, cu, cx + sway + penche, top, s * (0.16 + 0.16 * g));
    }
    ctx.restore();
  }

  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this;
    // ciel, montagnes, colline
    const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#bfe6ff"); bg.addColorStop(0.35, "#eaf6d0"); bg.addColorStop(1, "#6fb458");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, L, H);
    montagnes(ctx, L, H * 0.3, H * 0.07, "rgba(110,150,140,0.6)", 2, 0, 5); montagnes(ctx, L, H * 0.34, H * 0.05, "rgba(70,130,90,0.7)", 5, 40, 7);
    // cadre du potager
    const cz = this.champ;
    ctx.fillStyle = "rgba(90,58,28,0.92)"; arrondi(ctx, cz.x - 10, cz.y - 10, cz.w + 20, cz.h + 20, 16); ctx.fill();
    ctx.strokeStyle = "#c9a064"; ctx.lineWidth = 3; arrondi(ctx, cz.x - 10, cz.y - 10, cz.w + 20, cz.h + 20, 16); ctx.stroke();
    this.cases.forEach((k, i) => this.dessinCase(ctx, k, this.caseZone(i), i));
    // ondes des gestes
    for (const r of this.ripples) { ctx.strokeStyle = `rgba(${r.c},${0.7 * (1 - r.t / 0.5)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(r.x, r.y, 8 + r.t * 60, 0, 7); ctx.stroke(); }
    // bon de commande du marché
    {
      const tz = this.ticket, gap = 10, items = this.commande.map((o) => ({ o, txt: `${Math.min(o.fait, o.n)}/${o.n}` }));
      ctx.font = "800 15px Nunito, system-ui, sans-serif";
      const ws = items.map((it) => 26 + ctx.measureText(it.txt).width + (it.o.fait >= it.o.n ? 18 : 0));
      const tot = ws.reduce((a, b) => a + b, 0) + gap * (items.length - 1) + 78 + 14;
      const x0 = tz.x + (this.memeLigne ? 0 : Math.max(0, (tz.w - tot) / 2));
      ctx.fillStyle = "rgba(255,246,214,0.92)"; arrondi(ctx, x0, tz.y, Math.min(tot, tz.w), tz.h, 12); ctx.fill();
      ctx.strokeStyle = "#c9a064"; ctx.lineWidth = 2; arrondi(ctx, x0, tz.y, Math.min(tot, tz.w), tz.h, 12); ctx.stroke();
      ctx.fillStyle = "#6b4a2c"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText("Marché", x0 + 10, tz.y + tz.h / 2 + 1);
      let xx = x0 + 78;
      items.forEach((it, i) => {
        const cu = CULTURES[it.o.crop], ok = it.o.fait >= it.o.n;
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
    const sug = this.pb ? null : this.conseil();
    this.outils.forEach((id, k) => {
      const z = this.boutons[k], sel = id === this.outil, pulse = sug === id && !sel ? 0.5 + 0.5 * Math.sin(this.t * 6) : 0;
      if (sel) { ctx.save(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 4; ctx.shadowColor = "#ffe066"; ctx.shadowBlur = 12; arrondi(ctx, z.x - 2, z.y - 2, z.w + 4, z.h + 4, Math.min(20, z.h / 2 + 2)); ctx.stroke(); ctx.restore(); }
      if (pulse) { ctx.save(); ctx.strokeStyle = `rgba(255,255,255,${0.4 + pulse * 0.5})`; ctx.lineWidth = 3; arrondi(ctx, z.x - 2, z.y - 2, z.w + 4, z.h + 4, Math.min(20, z.h / 2 + 2)); ctx.stroke(); ctx.restore(); }
      bouton(ctx, z, OUTILS.find((o) => o.id === id)!.nom, { fond: sel ? "#ffd65a" : "#f4ead0", taille: 15, appui: sel ? this.appui * 3 : 0 });
    });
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
  regles: ["Choisis un outil, puis touche ou glisse sur les cases.", "Désherbe, gratte, fais un trou, sème, arrose.", "Récolte la commande du marché."],
  modes: {
    trankil: ["Choisis un outil, puis touche ou glisse sur les cases.", "Un outil brille pour t'aider à trouver la suite.", "Pas de temps limité : prends ton temps."],
    probleme: ["Désherbe, gratte, fais un trou, sème, arrose.", "Le soleil sèche vite la terre et les herbes reviennent.", "Termine la commande avant la fin du temps."],
  },
  themeFx: "flore",
  iakwfx: true,
  niveaux: 100,
  groupes: GROUPES,
  theme: THEMES.jardin,
  images: { letchi: "/visuels/letchi-precieux.webp" },
  creer: (c, n) => new Potager(c, n),
  progression: P.progression,
};
export default def;
