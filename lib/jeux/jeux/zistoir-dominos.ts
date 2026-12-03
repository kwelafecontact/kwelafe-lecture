// Zistoir Dominos : relie chaque expression créole à son vrai sens. Chaque bonne réponse ajoute un domino à la chaîne.
// Expressions tirées du livre « Les expressions de La Réunion, vol. 1 » (Kwélafé Production), liste de Expressions à recoller.
import { type Contexte, type DefJeu, type Jeu, THEMES, arrondi, texteContour, melanger } from "../commun/moteur2d";
import { creerProgression, etoiles3, disposition, dedans, paragrapheDans, borne, type Zone } from "../commun/action-pei";
import D from "../serie2/donnees";

const E = D.expressions;
const FAITS = [
  { titre: "Les expressions", texte: "Les expressions créoles disent beaucoup en peu de mots, souvent avec une image : un œuf qui se casse, un pied qui glisse." },
  { titre: "Une image pour une idée", texte: "Beaucoup d'expressions créoles ne se traduisent pas mot à mot : il faut comprendre l'image qu'elles évoquent." },
  { titre: "Dans les familles", texte: "On apprend les expressions en écoutant les gramoun parler. Chaque famille en a quelques-unes à elle." },
  { titre: "Sagesse populaire", texte: "Proverbes et expressions portent la sagesse populaire : prudence, humour, patience, entraide." },
  { titre: "Un patrimoine vivant", texte: "Les expressions changent d'un quartier à l'autre, et de nouvelles naissent encore aujourd'hui." },
];
const DEFIS = [
  { txt: "Enchaîne 6 dominos sans erreur", cle: "serie", cible: 6 },
  { txt: "Relie 10 expressions", cle: "bonnes", cible: 10 },
  { txt: "Termine une partie sans erreur", cle: "parfait", cible: 1 },
];
const P = creerProgression("zistoir-dominos", "Carnet des expressions", DEFIS, FAITS, "🁢");

class Dominos implements Jeu {
  L: number; H: number; pb: boolean; z: ReturnType<typeof disposition>;
  ordre: number[]; i = 0; choix: string[] = []; bonne = 0; t = 0; limite: number; chaine: string[] = []; bonnes = 0; erreurs = 0; serie = 0; serieMax = 0; score = 0; rep = -1; res = 0; fini = false; total: number; sec = -1;
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme"; this.z = disposition(this.L, this.H, 3, 1, 1);
    this.total = 7 + Math.floor(niveau * 0.8); this.limite = Math.max(6, (this.pb ? 11 : 15) - niveau * 0.5);
    this.ordre = melanger(E.map((_, k) => k), c.rnd); this.suivante(); this.hud();
  }
  suivante() {
    const e = E[this.ordre[this.i]], faux = melanger(E.filter((x) => x.f !== e.f).map((x) => x.f), this.c.rnd).slice(0, 2);
    this.choix = melanger([e.f, ...faux], this.c.rnd); this.bonne = this.choix.indexOf(e.f); this.t = 0; this.rep = -1; this.res = 0;
  }
  hud() { this.c.hud({ score: this.score, objectif: `${this.bonnes}/${this.total} reliés`, info: this.serie >= 3 ? `Chaîne ×${this.serie}` : `Expression ${Math.min(this.i + 1, this.total)}/${this.total}` }); }
  redim(L: number, H: number) { this.L = L; this.H = H; this.z = disposition(L, H, 3, 1, 1); }
  down(x: number, y: number) {
    if (this.fini || this.rep >= 0) return;
    const k = this.z.boutons.findIndex((b) => dedans(b, x, y)); if (k < 0) return; this.rep = k; this.res = 1.6;
    if (k === this.bonne) { this.bonnes++; this.serie++; this.serieMax = Math.max(this.serieMax, this.serie); const pts = 80 + Math.round(60 * borne(1 - this.t / this.limite, 0, 1)) + this.serie * 10; this.score += pts; this.chaine.push(E[this.ordre[this.i]].c); this.c.kw.ev("bonne", x, y, { points: pts }); this.c.sons.pop(Math.min(8, this.serie)); this.c.fx.texte(`+${pts}`, x, y - 30, "#bfffc8", 22); if (this.serie === 6) this.c.kw.comboMax(x, y - 40, "OTÉ !"); }
    else { this.erreurs++; this.serie = 0; this.chaine = []; this.c.kw.ev("erreur", x, y, { grave: false }); this.c.sons.mauvais(); }
    this.hud();
  }
  maj(dt: number) {
    if (this.fini) return;
    if (this.rep < 0) { this.t += dt; if (this.t >= this.limite) { this.rep = -2; this.res = 1.6; this.erreurs++; this.serie = 0; this.chaine = []; this.c.sons.mauvais(); this.hud(); } }
    else { this.res -= dt; if (this.res <= 0) { this.i++; if (this.i >= this.total) this.finir(); else this.suivante(); } }
  }
  finir() {
    this.fini = true; const ok = this.bonnes >= Math.ceil(this.total * 0.7);
    const b = P.bilan(this.score, { serie: this.serieMax, bonnes: this.bonnes, parfait: this.erreurs === 0 ? 1 : 0 }, this.c.rnd);
    this.c.fin({ gagne: ok, score: this.score, etoiles: ok ? etoiles3(this.bonnes, [Math.ceil(this.total * 0.7), Math.ceil(this.total * 0.85), this.total]) : 0, lignes: [`${this.bonnes} expressions reliées sur ${this.total}.`, ok ? "Belle chaîne de dominos !" : "Relis bien l'image de chaque expression avant de choisir.", ...b.lignes], savoir: b.savoir });
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this, z = this.z, sc = z.scene, e = E[this.ordre[Math.min(this.i, this.total - 1)]];
    const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#f0d08a"); bg.addColorStop(1, "#b8643a"); ctx.fillStyle = bg; ctx.fillRect(0, 0, L, H);
    ctx.fillStyle = "rgba(60,30,10,0.35)"; arrondi(ctx, sc.x, sc.y, sc.w, sc.h, 16); ctx.fill();
    const k = borne(this.t / this.limite, 0, 1); ctx.fillStyle = "rgba(255,255,255,0.25)"; arrondi(ctx, sc.x + 10, sc.y + 10, sc.w - 20, 8, 4); ctx.fill(); ctx.fillStyle = k > 0.75 ? "#ff7a50" : "#ffd23f"; arrondi(ctx, sc.x + 10, sc.y + 10, Math.max(6, (sc.w - 20) * (1 - k)), 8, 4); ctx.fill();
    // domino de l'expression
    const dz: Zone = { x: sc.x + 14, y: sc.y + 28, w: sc.w - 28, h: Math.max(60, sc.h * 0.42) };
    ctx.fillStyle = "#fffaf0"; arrondi(ctx, dz.x, dz.y, dz.w, dz.h, 14); ctx.fill(); ctx.strokeStyle = "#3a2412"; ctx.lineWidth = 3; arrondi(ctx, dz.x, dz.y, dz.w, dz.h, 14); ctx.stroke();
    paragrapheDans(ctx, `« ${e.c} »`, { x: dz.x + 10, y: dz.y + 4, w: dz.w - 20, h: dz.h - 8 }, 26, "#3a2412", false);
    // chaîne de dominos gagnés
    const n = this.chaine.length, cw = Math.min(34, (sc.w - 28) / Math.max(8, n)), cy = dz.y + dz.h + 16;
    for (let j = 0; j < Math.min(n, 10); j++) { const x = sc.x + 14 + j * (cw + 3); ctx.fillStyle = "#fffaf0"; arrondi(ctx, x, cy, cw, Math.min(40, sc.h - (cy - sc.y) - 8), 6); ctx.fill(); ctx.fillStyle = "#3a2412"; ctx.beginPath(); ctx.arc(x + cw / 2, cy + 10, 3, 0, 7); ctx.arc(x + cw / 2, cy + 22, 3, 0, 7); ctx.fill(); }
    if (n === 0 && this.serie === 0) texteContour(ctx, "Chaque bonne réponse ajoute un domino", sc.x + sc.w / 2, cy + 18, Math.min(14, L / 28), "#fff");
    z.boutons.forEach((b, j) => {
      const fond = this.rep === -1 ? "#ffe9b0" : j === this.bonne ? "#7fe08a" : j === this.rep ? "#ff9a8a" : "#e8e0d8";
      ctx.fillStyle = fond; arrondi(ctx, b.x, b.y, b.w, b.h, 14); ctx.fill();
      paragrapheDans(ctx, this.choix[j], { x: b.x + 8, y: b.y + 2, w: b.w - 16, h: b.h - 4 }, 16, "#3a2412", false);
    });
  }
}
const def: DefJeu = {
  id: "zistoir-dominos", titre: "Zistoir Dominos", accroche: "Relie chaque expression créole à son sens et bâtis ta chaîne.",
  regles: ["Une expression créole s'affiche.", "Touche son vrai sens parmi trois.", "Chaque bonne réponse ajoute un domino à ta chaîne."],
  modes: {
    trankil: ["Touche le vrai sens de l'expression.", "Tu as le temps de réfléchir.", "Une erreur casse seulement ta chaîne."],
    probleme: ["Touche le vrai sens de l'expression.", "Le temps est court.", "Les séries rapportent plus de points."],
  },
  themeFx: "lontan", niveaux: 10, theme: THEMES.marche, creer: (c, n) => new Dominos(c, n), progression: P.progression,
};
export default def;
