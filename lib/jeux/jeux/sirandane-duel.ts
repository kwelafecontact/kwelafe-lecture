// Sirandane Duel : un duel de devinettes créoles contre Ti Zan. Le plus rapide à trouver gagne le plus de points.
// Les sirandanes viennent de la liste de Kosa in shoz (livre « Kosa in shoz ? »).
import { type Contexte, type DefJeu, type Jeu, THEMES, arrondi, texteContour, melanger } from "../commun/moteur2d";
import { creerProgression, etoiles3, disposition, bouton, dedans, paragrapheDans, emoji, borne, type Zone } from "../commun/action-pei";
import D from "../serie2/donnees";

const S = D.sirandanes;
const FAITS = [
  { titre: "La sirandane", texte: "La sirandane est une devinette traditionnelle de La Réunion, dite en créole, souvent le soir en veillée." },
  { titre: "Moin lé…", texte: "Beaucoup de sirandanes commencent par une image du quotidien : une maison, un moulin, des petits bonshommes. La réponse est souvent une partie du corps ou un objet familier." },
  { titre: "Une tradition orale", texte: "Les sirandanes se transmettaient de bouche à oreille. On les retrouve aussi à Maurice et aux Seychelles, avec des variantes." },
  { titre: "Jouer ensemble", texte: "Autrefois, celui qui donnait la bonne réponse gagnait le droit de poser la devinette suivante." },
  { titre: "Le piège des mots", texte: "Une bonne sirandane joue sur les mots : la réponse est évidente une fois trouvée, mais difficile à deviner avant." },
];
const DEFIS = [
  { txt: "Gagne un duel", cle: "gagne", cible: 1 },
  { txt: "Trouve 4 réponses en une partie", cle: "bonnes", cible: 4 },
  { txt: "Réponds en moins de 4 secondes, deux fois", cle: "rapides", cible: 2 },
];
const P = creerProgression("sirandane-duel", "Carnet des sirandanes", DEFIS, FAITS, "🥊");

class Duel implements Jeu {
  L: number; H: number; pb: boolean;
  manches: number; manche = 0; q!: (typeof S)[number]; choix: string[] = []; bonne = 0; tManche = 0; limite: number; moi = 0; bot = 0; botTemps = 0; botBon = false; botFait = false; reponse = -1; bonnes = 0; rapides = 0; phase: "q" | "res" = "q"; tRes = 0; fini = false; ordre: number[]; vitesse: number; preci: number; zones: ReturnType<typeof disposition>;
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme";
    this.manches = 5 + Math.min(3, Math.floor(niveau / 3)); this.limite = this.pb ? 9 : 13;
    this.preci = borne(0.45 + niveau * 0.04 + (this.pb ? 0.1 : 0), 0.4, 0.85); this.vitesse = Math.max(3.2, 7.5 - niveau * 0.5 - (this.pb ? 1.2 : 0));
    this.ordre = melanger(S.map((_, i) => i), c.rnd); this.zones = disposition(this.L, this.H, 4, 2, 1); this.suivante(); this.hud();
  }
  suivante() {
    this.q = S[this.ordre[this.manche]]; const faux = melanger(S.filter((s) => s.rep !== this.q.rep).map((s) => s.rep), this.c.rnd).slice(0, 3);
    this.choix = melanger([this.q.rep, ...faux], this.c.rnd); this.bonne = this.choix.indexOf(this.q.rep); this.tManche = 0; this.reponse = -1; this.phase = "q";
    this.botBon = this.c.rnd() < this.preci; this.botTemps = this.vitesse * (0.55 + this.c.rnd() * 0.7); this.botFait = false;
  }
  hud() { this.c.hud({ score: this.moi, objectif: `Ti Zan : ${this.bot}`, info: `Sirandane ${Math.min(this.manche + 1, this.manches)}/${this.manches}` }); }
  redim(L: number, H: number) { this.L = L; this.H = H; this.zones = disposition(L, H, 4, 2, 1); }
  down(x: number, y: number) {
    if (this.fini || this.phase !== "q" || this.reponse >= 0) return;
    const i = this.zones.boutons.findIndex((b) => dedans(b, x, y)); if (i < 0) return;
    this.reponse = i; const ok = i === this.bonne, pts = Math.round(60 + 140 * borne(1 - this.tManche / this.limite, 0, 1));
    if (ok) { this.moi += pts; this.bonnes++; if (this.tManche < 4) this.rapides++; this.c.kw.ev("bonne", x, y, { points: pts }); this.c.sons.pop(5); this.c.fx.texte(`+${pts}`, x, y - 30, "#bfffc8", 22); }
    else { this.c.kw.ev("erreur", x, y, { grave: false }); this.c.sons.mauvais(); }
    this.finManche(); this.hud();
  }
  finManche() { this.phase = "res"; this.tRes = 0; }
  maj(dt: number) {
    if (this.fini) return;
    if (this.phase === "q") {
      this.tManche += dt;
      if (!this.botFait && this.tManche >= this.botTemps) { this.botFait = true; if (this.botBon && this.reponse < 0) { this.bot += Math.round(60 + 140 * borne(1 - this.tManche / this.limite, 0, 1)); this.c.fx.texte("Ti Zan a trouvé !", this.L / 2, HAUT_Q, "#ffd0a0", 18); this.hud(); } }
      if (this.tManche >= this.limite && this.reponse < 0) { this.finManche(); }
    } else { this.tRes += dt; if (this.tRes > 2.2) { this.manche++; if (this.manche >= this.manches) this.finir(); else { this.suivante(); this.hud(); } } }
  }
  finir() {
    this.fini = true; const gagne = this.moi > this.bot, marge = this.moi - this.bot;
    const b = P.bilan(this.moi, { gagne: gagne ? 1 : 0, bonnes: this.bonnes, rapides: this.rapides }, this.c.rnd);
    this.c.fin({ gagne, score: this.moi, etoiles: gagne ? etoiles3(marge, [1, 150, 400]) : 0, lignes: [`Toi ${this.moi} points, Ti Zan ${this.bot} points.`, gagne ? "Bravo, tu as gagné le duel !" : "Ti Zan était plus rapide cette fois. Reviens te venger !", ...b.lignes], savoir: b.savoir });
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this, z = this.zones;
    const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#5a2a6a"); bg.addColorStop(1, "#c8643a"); ctx.fillStyle = bg; ctx.fillRect(0, 0, L, H);
    const sc = z.scene, q: Zone = { x: sc.x + 8, y: sc.y + 34, w: sc.w - 16, h: sc.h - 40 };
    ctx.fillStyle = "rgba(0,0,0,0.28)"; arrondi(ctx, sc.x, sc.y, sc.w, sc.h, 16); ctx.fill();
    const k = borne(this.tManche / this.limite, 0, 1); ctx.fillStyle = "rgba(255,255,255,0.2)"; arrondi(ctx, sc.x + 10, sc.y + 10, sc.w - 20, 10, 5); ctx.fill(); ctx.fillStyle = k > 0.75 ? "#ff7a50" : "#ffd23f"; arrondi(ctx, sc.x + 10, sc.y + 10, Math.max(8, (sc.w - 20) * (1 - k)), 10, 5); ctx.fill();
    emoji(ctx, "🥊", sc.x + 22, sc.y + 40, 20); emoji(ctx, this.botFait ? "😏" : "🤔", sc.x + sc.w - 22, sc.y + 40, 20);
    paragrapheDans(ctx, this.q.q, q, 22);
    z.boutons.forEach((b, i) => {
      const fond = this.phase === "res" ? (i === this.bonne ? "#7fe08a" : i === this.reponse ? "#ff9a8a" : "#e8e0d8") : "#ffe08a";
      bouton(ctx, b, this.choix[i], { fond, taille: 16, appui: 0 });
    });
    if (this.phase === "res") { const ok = this.reponse === this.bonne; texteContour(ctx, ok ? "Bravo !" : this.reponse < 0 ? "Temps écoulé" : "Pas tout à fait", sc.x + sc.w / 2, sc.y + sc.h - 12, 16, ok ? "#bfffc8" : "#ffd0c0"); }
  }
}
const HAUT_Q = 170;

const def: DefJeu = {
  id: "sirandane-duel",
  titre: "Sirandane Duel",
  accroche: "Devinettes créoles en duel contre Ti Zan.",
  regles: ["Une sirandane s'affiche : touche la bonne réponse.", "Plus tu es rapide, plus tu gagnes de points.", "Ti Zan joue aussi : fais mieux que lui !"],
  modes: {
    trankil: ["Touche la bonne réponse à la sirandane.", "Ti Zan prend son temps.", "Tu as le temps de réfléchir."],
    probleme: ["Touche la bonne réponse à la sirandane.", "Ti Zan répond vite.", "Le temps est plus court."],
  },
  themeFx: "lontan",
  niveaux: 9,
  theme: THEMES.coucher,
  creer: (c, n) => new Duel(c, n),
  progression: P.progression,
};
export default def;
