// Parapente Saint-Leu : on plane au-dessus de la côte. Rester appuyé tire les freins et fait monter (l'énergie baisse),
// les thermiques rechargent l'énergie et portent l'aile. On passe dans les anneaux, puis on se pose sur la plage.
import { type Contexte, type DefJeu, type Jeu, THEMES, texteContour, arrondi } from "../commun/moteur2d";
import { creerProgression, etoiles3, consigne, emoji, montagnes, borne } from "../commun/action-pei";

const SAVOIRS = [
  { titre: "Saint-Leu, spot de parapente", texte: "Le décollage de la Colimaçons, au-dessus de Saint-Leu, est l'un des sites de parapente les plus connus de l'île. On se pose sur la plage de Saint-Leu, près du lagon." },
  { titre: "Les thermiques", texte: "Le soleil chauffe le sol, l'air chaud monte en colonnes invisibles : ce sont les thermiques. Les pilotes les cherchent pour prendre de la hauteur." },
  { titre: "Le lagon de Saint-Leu", texte: "Saint-Leu est une commune de la côte ouest, connue pour son lagon, sa plage et ses spots de glisse comme la célèbre vague de la Gauche de Saint-Leu." },
  { titre: "Voler en sécurité", texte: "On vole avec un moniteur diplômé, le matin ou en fin de journée, quand le vent est stable. Le biplace permet de découvrir le parapente sans expérience." },
  { titre: "Le vent de la côte ouest", texte: "Sur la côte ouest, les brises de mer et de terre rythment la journée : la brise de mer monte dans l'après-midi." },
];
const DEFIS = [
  { txt: "Passe 6 anneaux", cle: "anneaux", cible: 6 },
  { txt: "Pose-toi au centre de la plage", cle: "centre", cible: 1 },
  { txt: "Réussis 2 atterrissages", cle: "atterr", cible: 2 },
  { txt: "Reste 8 secondes dans les thermiques", cle: "therm", cible: 8 },
];
const P = creerProgression("parapente-saint-leu", "Carnet du vol libre", DEFIS, SAVOIRS, "🪂");

type Anneau = { wx: number; y: number; pris?: boolean; rate?: boolean };
type Therm = { wx: number; larg: number };

class Parapente implements Jeu {
  L: number; H: number; pb: boolean;
  t = 0; wx = 0; y: number; vy = 0; energie = 1; vit: number; D: number; plage = 280; anneaux: Anneau[] = []; therms: Therm[] = [];
  nAnn = 0; serie = 0; dansTherm = 0; tTherm = 0; pris = false; fini = false; pose = 0; score = 0; tMinuteur: ReturnType<typeof setTimeout> | null = null; resultat: string | null = null;
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme"; this.y = c.H * 0.3;
    this.vit = (this.pb ? 150 : 125) + niveau * 4; this.D = 1500 + niveau * 260;
    const r = c.rnd; let x = 380;
    while (x < this.D - 250) {
      this.anneaux.push({ wx: x, y: c.H * (0.2 + r() * 0.5) });
      if (r() < 0.8) this.therms.push({ wx: x - 200 - r() * 120, larg: 110 + r() * 40 });
      x += 330 + r() * 120;
    }
    this.hud();
  }
  sol() { return this.H * 0.88; }
  px() { return this.L * 0.28; }
  hud() { this.c.hud({ score: this.score, objectif: `${this.nAnn}/${this.anneaux.length} anneaux`, info: this.energie < 0.2 ? "Énergie faible : cherche un thermique" : this.dansTherm > 0 ? "Thermique !" : "Atterris sur la plage" }); }
  redim(L: number, H: number) { this.L = L; this.H = H; this.y = Math.min(this.y, this.sol() - 20); }
  down() { if (!this.fini) this.pris = true; }
  up() { this.pris = false; }
  detruire() { if (this.tMinuteur) clearTimeout(this.tMinuteur); }
  enTherm() { return this.therms.find((k) => Math.abs(k.wx - this.wx) < k.larg / 2); }
  maj(dt: number) {
    if (this.fini) { return; }
    this.t += dt;
    const fin = this.D + this.plage + 500, atterri = this.pose > 0;
    if (!atterri && this.wx < fin) this.wx += this.vit * (this.pris && this.energie > 0 ? 0.72 : 1) * dt;
    const k = this.enTherm();
    this.dansTherm = k ? 1 : 0;
    let acc = 1;
    if (k) { this.energie = Math.min(1, this.energie + dt * 0.45); this.tTherm += dt; acc = -2.6; }
    if (this.pris && this.energie > 0) { this.energie = Math.max(0, this.energie - dt * 0.2); acc -= 2.1; }
    const cible = acc * 36 + (acc >= 1 ? 22 : 0); // px/s : positif = descente
    this.vy += (cible - this.vy) * Math.min(1, dt * 3);
    this.y += this.vy * dt; this.y = Math.max(this.H * 0.1, this.y);
    for (const a of this.anneaux) {
      const sx = this.px() + (a.wx - this.wx);
      if (!a.pris && !a.rate && Math.abs(sx - this.px()) < 18 && Math.abs(a.y - this.y) < 54) this.passer(a);
      else if (!a.pris && !a.rate && sx < this.px() - 30) { a.rate = true; this.serie = 0; }
    }
    if (this.y >= this.sol() - 24) this.atterrir();
    if (Math.random() < dt * 10 && this.dansTherm) this.c.kw.joue("fumee", this.px() + (Math.random() - 0.5) * 60, this.sol(), { intensite: 0.08 });
  }
  passer(a: Anneau) {
    a.pris = true; this.nAnn++; this.serie++; const g = 100 * Math.min(this.serie, 5); this.score += g;
    const x = this.px(); this.c.kw.ev("bonne", x, a.y, { points: g }); this.c.sons.pop(Math.min(this.serie + 2, 9)); this.c.kw.joue("anneau", x, a.y, { intensite: 0.6 });
    this.c.fx.texte(this.serie > 1 ? `Anneau ×${this.serie} · +${g}` : `+${g}`, x + 50, a.y - 36, "#fff6b0", 22);
    if (this.serie === 4) this.c.kw.comboMax(x, a.y - 20, "OTÉ !");
    this.hud();
  }
  atterrir() {
    this.fini = true; this.pose = 1; const x = this.wx;
    const dBeach = x - this.D, centre = this.D + this.plage / 2, dist = Math.abs(x - centre);
    let gagne = true, msg = "";
    if (x < this.D) { gagne = false; msg = "Plouf ! Tu as touché l'eau avant la plage."; this.c.kw.ev("erreur", this.px(), this.sol(), { grave: true }); this.c.kw.joue("vague", this.px(), this.sol(), { intensite: 0.7 }); this.c.sons.plouf(); this.c.fx.secouer(0.3); }
    else if (dBeach <= this.plage) { const bonus = Math.round(300 * (1 - dist / (this.plage / 2))); this.score += bonus; msg = bonus > 220 ? `Atterrissage parfait au centre de la plage ! +${bonus}` : `Posé sur la plage ! +${bonus}`; this.c.kw.ev("victoire", this.px(), this.sol()); this.c.kw.joue("confettis", this.px(), this.sol() - 40, { intensite: 0.8 }); this.c.sons.bon(); }
    else { gagne = true; msg = "Posé après la plage, sur l'herbe : c'est sûr, mais sans bonus."; this.c.sons.bon(); }
    this.c.fx.texte(msg, this.L / 2, this.H * 0.3, "#fff", Math.min(22, this.L / 20));
    this.resultat = msg;
    const centreOk = gagne && dBeach >= 0 && dBeach <= this.plage && dist < this.plage * 0.2;
    this.tMinuteur = setTimeout(() => {
      const e = gagne ? Math.max(1, etoiles3(this.score, [200, 500 + this.anneaux.length * 40, 900 + this.anneaux.length * 80])) : 0;
      const b = P.bilan(this.score, { anneaux: this.nAnn, centre: centreOk ? 1 : 0, atterr: gagne ? 1 : 0, therm: this.tTherm }, this.c.rnd);
      this.c.fin({ gagne, score: this.score, etoiles: e, lignes: [msg, `${this.nAnn} anneau${this.nAnn > 1 ? "x" : ""} sur ${this.anneaux.length}`, ...b.lignes], savoir: b.savoir });
    }, 1500);
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this, sol = this.sol(), px = this.px(), sx = (w: number) => px + (w - this.wx);
    const g = ctx.createLinearGradient(0, 0, 0, sol); g.addColorStop(0, "#5ab4ee"); g.addColorStop(1, "#d8f0ff"); ctx.fillStyle = g; ctx.fillRect(0, 0, L, H);
    montagnes(ctx, L, sol - H * 0.1, H * 0.2, "rgba(110,150,170,0.55)", 4, this.wx * 0.15, 4); montagnes(ctx, L, sol - 6, H * 0.14, "rgba(60,120,80,0.7)", 1, this.wx * 0.35, 6);
    // sol : mer, plage, herbe
    const x0 = sx(0), x1 = sx(this.D), x2 = sx(this.D + this.plage);
    ctx.fillStyle = "#2a9ad0"; ctx.fillRect(Math.min(0, x0), sol, Math.max(0, x1), H - sol); ctx.fillStyle = "rgba(255,255,255,0.4)"; for (let i = 0; i < 12; i++) ctx.fillRect(((i * 97 - this.wx * 0.4) % (L + 100) + L + 100) % (L + 100) - 50, sol + 10 + (i % 3) * 12, 40, 3);
    ctx.fillStyle = "#f2dca0"; ctx.fillRect(x1, sol, x2 - x1, H - sol); ctx.fillStyle = "#4f9a48"; ctx.fillRect(x2, sol, Math.max(0, L - x2 + 10), H - sol);
    if (x1 < L + 50 && x2 > -50) { ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.fillRect((x1 + x2) / 2 - 3, sol - 36, 6, 36); ctx.fillStyle = "#e84a3a"; ctx.beginPath(); ctx.moveTo((x1 + x2) / 2, sol - 36); ctx.lineTo((x1 + x2) / 2 + 26, sol - 28); ctx.lineTo((x1 + x2) / 2, sol - 20); ctx.fill(); texteContour(ctx, "PLAGE", (x1 + x2) / 2, sol + 18, 14, "#fff"); }
    // thermiques : colonnes d'air chaud
    for (const k of this.therms) { const x = sx(k.wx); if (x < -k.larg || x > L + k.larg) continue; const gg = ctx.createLinearGradient(0, sol, 0, 0); gg.addColorStop(0, "rgba(255,220,120,0.35)"); gg.addColorStop(1, "rgba(255,220,120,0)"); ctx.fillStyle = gg; ctx.fillRect(x - k.larg / 2, 0, k.larg, sol); ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { const yy = sol - (((this.t * 90 + i * 140) % (sol)) ); ctx.beginPath(); ctx.moveTo(x - 10, yy + 14); ctx.lineTo(x, yy); ctx.lineTo(x + 10, yy + 14); ctx.stroke(); } }
    for (const a of this.anneaux) {
      const x = sx(a.wx); if (x < -60 || x > L + 60) continue;
      ctx.save(); ctx.shadowColor = a.pris ? "transparent" : "#fff6b0"; ctx.shadowBlur = 16; ctx.strokeStyle = a.pris ? "rgba(255,255,255,0.2)" : a.rate ? "rgba(255,255,255,0.35)" : "#ffe066"; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(x, a.y, 16, 52, 0, 0, 7); ctx.stroke(); ctx.restore();
    }
    // pilote : voile rouge et jaune, suspentes
    const y = this.y, inc = borne(this.vy / 400, -0.2, 0.25);
    ctx.save(); ctx.translate(px, y); ctx.rotate(inc);
    ctx.strokeStyle = "rgba(60,40,20,0.7)"; ctx.lineWidth = 1.5; for (const dx of [-34, -12, 12, 34]) { ctx.beginPath(); ctx.moveTo(dx, -26); ctx.lineTo(0, 12); ctx.stroke(); }
    ctx.fillStyle = "#e84a3a"; ctx.beginPath(); ctx.ellipse(0, -40, 46, 16, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.ellipse(0, -40, 24, 16, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#2a5ac0"; arrondi(ctx, -6, 8, 12, 18, 5); ctx.fill(); ctx.fillStyle = "#f0c8a0"; ctx.beginPath(); ctx.arc(0, 4, 6, 0, 7); ctx.fill(); ctx.restore();
    // énergie
    const bw = Math.min(160, L * 0.4), bx = (L - bw) / 2, by = H - 26; ctx.fillStyle = "rgba(0,0,0,0.35)"; arrondi(ctx, bx, by, bw, 12, 6); ctx.fill(); ctx.fillStyle = this.energie < 0.2 ? "#e84a3a" : "#ffd23f"; arrondi(ctx, bx, by, Math.max(8, bw * this.energie), 12, 6); ctx.fill(); texteContour(ctx, "énergie", L / 2, by - 12, 12, "#fff");
    if (this.t < 7) { ctx.save(); ctx.globalAlpha = Math.min(1, 7 - this.t); consigne(ctx, "Appuie pour monter, passe dans les anneaux, pose-toi sur la plage", L / 2, Math.max(140, H * 0.2), Math.min(17, L / 26), L - 70); ctx.restore(); }
    void emoji;
  }
}

const def: DefJeu = {
  id: "parapente-saint-leu",
  titre: "Parapente Saint-Leu",
  accroche: "Plane de thermique en thermique et pose-toi sur la plage.",
  regles: ["Reste appuyé pour monter (ça fatigue l'aile).", "Les colonnes jaunes sont des thermiques : elles portent et rechargent l'énergie.", "Passe dans les anneaux, puis pose-toi sur la plage."],
  modes: {
    trankil: ["Reste appuyé pour monter.", "Vol tranquille, beaucoup de thermiques.", "Pose-toi sur la plage, de préférence au centre."],
    probleme: ["Reste appuyé pour monter.", "Vol plus rapide, moins d'énergie.", "L'eau avant la plage, c'est raté : vise bien."],
  },
  themeFx: "lagon",
  niveaux: 12,
  theme: THEMES.lagon,
  creer: (c, n) => new Parapente(c, n),
  progression: P.progression,
};
export default def;
