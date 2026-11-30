// Ramasse les letchis ! : les letchis tombent du pied, on les attrape dans la tant (panier).
// Lot 1 : série visible, letchi doré, étoiles justes, guêpe annoncée, chute depuis le haut de l'écran,
// tant gardée dans l'écran, sons enregistrés, deux modes « Mi vé zoué trankil » et « Mi rode problèm » avec KwFX.
import { type Contexte, type DefJeu, type Jeu, THEMES, sprite, etoilesPour, texteContour } from "../commun/moteur2d";
import { guepe } from "../commun/dessins";

const SONS = "/jeux/sons/rekolt-la/";
type Type = "letchi" | "grappe" | "or" | "guepe" | "feuille";
type Chute = { type: Type; x: number; y: number; v: number; rot: number; vr: number; t: number };

/** Objectif de score du niveau (1re étoile). Le mode trankil demande un peu plus de points : il n'a ni guêpe ni cœur. */
export const objectifDe = (niveau: number, probleme: boolean) => Math.round((350 + 7 * niveau) * (probleme ? 1 : 1.25));
/** Paliers de la 2e et de la 3e étoile, en multiples de l'objectif. */
const PALIERS = { trankil: [1.5, 2.0], probleme: [1.6, 2.2] } as const;
const ORDINAL: Record<number, string> = { 2: "2e", 3: "3e" };

class Letchis implements Jeu {
  L: number; H: number;
  px: number; cibleX: number; chutes: Chute[] = [];
  temps = 0; duree = 40; prochain = 0.4; score = 0; coeurs = 3; serie = 0; serieMax = 0; fini = false;
  objectif: number; paliers: [number, number, number]; vitesse: number; ecrase = 0;
  pb: boolean; pGuepe: number; pFeuille: number; intervalle: number;
  indice: number; bouge = false; dernierBzz = -9;
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H; this.px = this.cibleX = c.L / 2;
    this.pb = c.mode === "probleme";
    this.objectif = objectifDe(niveau, this.pb);
    const [p2, p3] = this.pb ? PALIERS.probleme : PALIERS.trankil;
    this.paliers = [this.objectif, Math.round(this.objectif * p2), Math.round(this.objectif * p3)];
    this.vitesse = Math.min(300, 170 + niveau * 4) * (this.pb ? 1 : 0.85);
    this.pGuepe = this.pb ? Math.min(0.12, 0.05 + niveau * 0.003) : 0;
    this.pFeuille = Math.min(0.1, 0.04 + niveau * 0.002);
    this.intervalle = Math.max(0.34, 0.85 - niveau * 0.012) * (this.pb ? 1 : 1.1);
    this.indice = niveau === 1 ? 6 : 0;
    c.sons.prechargerFichiers(["cueille-1", "cueille-2", "guepe", "gate", "or", "trio"].map((n) => SONS + n + ".mp3"));
    this.hud();
  }
  hud() { this.c.hud({ score: this.score, objectif: `objectif ${this.objectif}`, temps: Math.max(0, this.duree - this.temps), info: this.pb ? "❤".repeat(this.coeurs) + "♡".repeat(Math.max(0, 3 - this.coeurs)) : "" }); }
  redim(L: number, H: number) { this.L = L; this.H = H; this.cibleX = this.caler(this.cibleX); }
  get panierY() { return this.H - 110; }
  get panierW() { return Math.min(130, this.L * 0.3); }
  /** La tant reste dans l'écran, avec une marge (les gestes de bord d'écran ne gênent plus). */
  caler(x: number) { const m = this.panierW / 2 + 16; return Math.max(m, Math.min(this.L - m, x)); }
  down(x: number) { this.bouge = true; this.cibleX = this.caler(x); }
  move(x: number) { this.bouge = true; this.cibleX = this.caler(x); }
  son(n: string, vol = 1, vit = 1) { return this.c.sons.fichier(SONS + n + ".mp3", vol, vit * (0.95 + this.c.rnd() * 0.1)); }
  lacher() {
    const r = this.c.rnd();
    const type: Type = r < this.pGuepe ? "guepe" : r < this.pGuepe + this.pFeuille ? "feuille" : this.c.rnd() < 0.04 ? "or" : this.c.rnd() < 0.075 ? "grappe" : "letchi";
    const v = this.vitesse * (type === "feuille" ? 0.55 : type === "guepe" ? 1.05 : type === "or" ? 1 : 0.85 + this.c.rnd() * 0.35);
    // les fruits arrivent du haut de l'écran, sous le feuillage, au lieu d'apparaître en plein ciel
    const x = 30 + this.c.rnd() * (this.L - 60);
    this.chutes.push({ type, x, y: -40, v, rot: this.c.rnd() * 6, vr: (this.c.rnd() - 0.5) * 4, t: 0 });
    if (type === "guepe" && this.temps - this.dernierBzz > 1.2) { this.dernierBzz = this.temps; this.son("guepe", 0.3, 1.45); }
    if (type === "grappe" || type === "or") this.c.fx.gerbe(x, 8, type === "or" ? "#ffe066" : "#9cff6a", 4, 70, 0, 150);
  }
  attraper(ch: Chute) {
    const pw = this.panierW, py = this.panierY, c = this.c;
    if (ch.type === "guepe") {
      this.coeurs--; this.serie = 0;
      if (!this.son("guepe", 0.9)) c.sons.mauvais();
      c.fx.secouer(0.35); c.fx.eclair("255,80,60", 0.35); c.kw.joue("impact", this.px, py, { intensite: 0.5 });
      c.fx.texte("Aïe ! Piqûre !", this.px, py - 40, "#ff8a7a", 24);
      if (this.coeurs <= 0) this.terminer(true);
    } else if (ch.type === "feuille") {
      const perdue = this.serie;
      if (this.pb) this.score = Math.max(0, this.score - 5);
      this.serie = 0;
      if (!this.son("gate", 0.6)) c.sons.clic();
      c.fx.texte(this.pb ? "−5" : "Oups !", this.px, py - 30, "#c8a07a", 22);
      if (perdue >= 5) c.fx.texte("Série perdue", this.px, py - 62, "#e8d0b0", 18);
    } else {
      this.serie++; this.serieMax = Math.max(this.serieMax, this.serie); this.ecrase = 1;
      const or = ch.type === "or", grappe = ch.type === "grappe";
      const gain = (or ? 50 : grappe ? 30 : 10) + Math.min(this.serie, 15);
      this.score += gain;
      if (or) { if (!this.son("or", 0.85)) c.sons.piece(); }
      else if (grappe) { if (!this.son("trio", 0.7)) c.sons.combo(3); }
      else if (!this.son(c.rnd() < 0.5 ? "cueille-1" : "cueille-2", 0.7, 1 + Math.min(this.serie, 10) * 0.02)) c.sons.pop(Math.min(8, this.serie));
      c.kw.joue(or ? "poussiereOr" : grappe ? "poussiereOr" : "feuilles", this.px, py, { intensite: or ? 0.9 : grappe ? 0.5 : 0.35 });
      c.kw.eclat(this.px, py, or ? "#FFD23F" : grappe ? "#FFE9B5" : "#D8FF6A", pw * 0.7, 420);
      c.fx.gerbe(this.px, py, or ? "#ffe066" : grappe ? "#ffe066" : "#ff6a7a", or ? 18 : 10, or ? 260 : 200, or ? 1 : 0);
      c.fx.texte(`+${gain}`, this.px, py - 30, or ? "#fff0a0" : "#ffe066", or ? 28 : 22);
      if (or) c.fx.texte("Letchi doré !", this.px, py - 70, "#ffe066", 22);
      if (this.serie === 8 || this.serie === 16) c.kw.comboMax(this.px, py - 40, this.serie === 8 ? "POKk !" : "OTÉ !");
      if (this.serie === 5 || this.serie === 10 || this.serie === 15) c.fx.texte(`Série ${this.serie} !`, this.px, py - 62, "#9cff9c", 22);
    }
    this.hud();
  }
  /** Fin de manche : étoiles, et une phrase douce qui donne envie de réessayer. */
  terminer(mort: boolean) {
    if (this.fini) return;
    this.fini = true; this.hud();
    const etoiles = mort ? 0 : etoilesPour(this.score, this.paliers);
    const gagne = etoiles >= 1;
    const lignes: string[] = [];
    if (mort) lignes.push("Trois piqûres : écarte-toi dès que tu vois le « ! » en haut de l'écran.");
    else if (!gagne) { const m = this.objectif - this.score; lignes.push(m <= this.objectif * 0.4 ? `Il te manquait ${m} points. Tu y es presque !` : `Il te manquait ${m} points.`); }
    else if (etoiles < 3) lignes.push(`Plus que ${this.paliers[etoiles as 1 | 2] - this.score} points pour la ${ORDINAL[etoiles + 1]} étoile !`);
    if (this.serieMax >= 5) lignes.push(`Ta plus longue série : ${this.serieMax}`);
    this.c.fin({ gagne, score: this.score, etoiles, lignes });
  }
  maj(dt: number) {
    if (this.fini) return;
    const avant = Math.ceil(this.duree - this.temps);
    this.temps += dt; this.ecrase = Math.max(0, this.ecrase - dt * 4);
    if (this.indice > 0) this.indice = this.bouge ? Math.min(this.indice, 0.6) - dt : this.indice - dt;
    if (Math.ceil(this.duree - this.temps) !== avant) this.hud();
    if (this.temps >= this.duree) { this.terminer(false); return; }
    this.px += (this.cibleX - this.px) * Math.min(1, dt * 14);
    this.prochain -= dt;
    if (this.prochain <= 0) { this.lacher(); this.prochain = this.intervalle * (0.6 + this.c.rnd() * 0.8); }
    const pw = this.panierW, py = this.panierY;
    for (const ch of this.chutes) {
      ch.t += dt; ch.y += ch.v * dt; ch.rot += ch.vr * dt;
      if (ch.type === "feuille") ch.x += Math.sin(ch.t * 3) * 60 * dt;
      if (ch.type === "guepe") ch.x += Math.sin(ch.t * 4) * 60 * dt;
      if (ch.type === "or" && this.c.rnd() < dt * 10) this.c.fx.gerbe(ch.x, ch.y, "#ffe066", 1, 40, 1, 0);
      if (ch.y > py - 10 && ch.y < py + 30 && Math.abs(ch.x - this.px) < pw / 2) {
        ch.y = this.H * 3;
        this.attraper(ch);
        if (this.fini) return;
      }
    }
    this.chutes = this.chutes.filter((ch) => ch.y < this.H + 60);
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this;
    for (const ch of this.chutes) {
      if (ch.type === "guepe") {
        guepe(ctx, ch.x, ch.y, 48, this.temps);
        // la guêpe est annoncée avant d'entrer dans l'écran
        if (ch.y < 34) texteContour(ctx, "!", Math.max(22, Math.min(L - 22, ch.x)), 24, 26, "#ff8a7a");
      } else if (ch.type === "feuille") {
        ctx.save(); ctx.translate(ch.x, ch.y); ctx.rotate(ch.rot); ctx.fillStyle = "#9a6a2a";
        ctx.beginPath(); ctx.ellipse(0, 0, 22, 10, 0, 0, 7); ctx.fill(); ctx.strokeStyle = "#6a4418"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(22, 0); ctx.stroke(); ctx.restore();
      } else if (ch.type === "or") {
        ctx.save(); ctx.globalCompositeOperation = "lighter";
        const g = ctx.createRadialGradient(ch.x, ch.y, 4, ch.x, ch.y, 40 + Math.sin(ch.t * 8) * 4);
        g.addColorStop(0, "rgba(255,225,110,0.55)"); g.addColorStop(1, "rgba(255,200,60,0)");
        ctx.fillStyle = g; ctx.fillRect(ch.x - 50, ch.y - 50, 100, 100); ctx.restore();
        sprite(ctx, this.c.img("letchi-or"), ch.x, ch.y, 54, ch.rot * 0.3);
      } else sprite(ctx, this.c.img(ch.type === "grappe" ? "grappe" : "letchi"), ch.x, ch.y, ch.type === "grappe" ? 72 : 46, ch.rot * 0.3);
    }
    // la tant (panier tressé)
    const pw = this.panierW, py = this.panierY, s = 1 + this.ecrase * 0.06;
    ctx.save(); ctx.translate(this.px, py); ctx.scale(s, 1 / s);
    ctx.fillStyle = "#b8862e"; ctx.beginPath(); ctx.moveTo(-pw / 2, 0); ctx.lineTo(pw / 2, 0); ctx.lineTo(pw * 0.4, 56); ctx.lineTo(-pw * 0.4, 56); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#8a5a1a"; ctx.lineWidth = 2;
    for (let k = 1; k < 5; k++) { ctx.beginPath(); ctx.moveTo(-pw / 2 + k * 2, k * 11); ctx.lineTo(pw / 2 - k * 2, k * 11); ctx.stroke(); }
    for (let k = -4; k <= 4; k++) { ctx.beginPath(); ctx.moveTo((k * pw) / 9, 0); ctx.lineTo((k * pw * 0.8) / 9, 56); ctx.stroke(); }
    ctx.fillStyle = "#d8a84a"; ctx.fillRect(-pw / 2 - 4, -6, pw + 8, 10);
    // la série se lit sur le bord de la tant : la jauge dorée se remplit jusqu'à 15
    if (this.serie >= 2) {
      const p = Math.min(this.serie, 15) / 15;
      ctx.fillStyle = this.serie >= 15 ? "#ff9a3a" : "#ffe066"; ctx.fillRect(-pw / 2 - 4, -6, (pw + 8) * p, 10);
    }
    ctx.restore();
    if (this.serie >= 3) {
      const t = this.serie;
      texteContour(ctx, `Série ${t}`, this.px, py - 18, 17 + Math.min(t, 15) * 0.7, t >= 15 ? "#ff9a3a" : t >= 10 ? "#ffd23f" : t >= 5 ? "#ffe9a0" : "#ffffff");
    }
    // premier niveau : on explique le geste, puis le mot disparaît dès qu'on bouge
    if (this.indice > 0.01) {
      ctx.save(); ctx.globalAlpha = Math.min(1, this.indice * 1.5);
      texteContour(ctx, "Pose ton doigt n'importe où,", L / 2, H * 0.42, 22, "#ffffff");
      texteContour(ctx, "la tant te suit !", L / 2, H * 0.42 + 30, 22, "#ffe066");
      ctx.restore();
    }
  }
}

const def: DefJeu = {
  id: "ramasse-les-letchis",
  titre: "Ramasse les letchis !",
  accroche: "Sous le pied de letchi, attrape les fruits dans ta tant !",
  regles: ["Pose ton doigt n'importe où : la tant (le panier) te suit.", "Attrape les letchis ; les grappes et les letchis dorés rapportent plus.", "Évite les guêpes : une piqûre fait perdre un cœur.", "Les feuilles mortes cassent ta série."],
  modes: {
    trankil: ["Pose ton doigt n'importe où : la tant suit et attrape les letchis qui tombent.", "Les grappes et les letchis dorés rapportent plus. Garde ta série !", "Pas de guêpes ni de cœurs : seules les feuilles mortes cassent ta série."],
    probleme: ["Pose ton doigt n'importe où : la tant suit. Grappes et letchis dorés rapportent plus.", "Une guêpe est annoncée par un « ! » en haut de l'écran : écarte-toi. Trois piqûres et la manche s'arrête.", "Les feuilles mortes font perdre 5 points et ta série."],
  },
  themeFx: "flore",
  niveaux: 30,
  theme: THEMES.jardin,
  images: { grappe: "/jeux/reunion/letchi-grappe.webp" },
  creer: (c, n) => new Letchis(c, n),
};
export default def;
