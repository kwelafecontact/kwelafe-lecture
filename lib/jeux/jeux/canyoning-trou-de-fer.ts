// Canyoning Trou de Fer : descente en rappel le long de la cascade. Tu restes appuyé pour descendre, tu lâches pour t'arrêter,
// et ton doigt glisse de gauche à droite pour viser le passage libre entre les jets d'eau qui s'ouvrent et se ferment.
import { type Contexte, type DefJeu, type Jeu, THEMES, texteContour } from "../commun/moteur2d";
import { creerProgression, consigne, borne } from "../commun/action-pei";

const SAVOIRS = [
  { titre: "Le Trou de Fer", texte: "Le Trou de Fer est un canyon profond du cirque de Salazie, creusé par le Bras de Caverne. L'eau y tombe en cascades de plus de 200 mètres, dans un décor de forêt humide." },
  { titre: "Salazie, le cirque d'eau", texte: "Salazie est le plus arrosé des trois cirques de La Réunion : ses nombreux ruisseaux et cascades nourrissent une forêt luxuriante." },
  { titre: "La sécurité en canyon", texte: "On ne descend jamais un canyon sans guide formé ni matériel adapté. L'eau peut monter très vite après la pluie dans les Hauts." },
  { titre: "Les voiles de la mariée", texte: "Le voile de la mariée, à Salazie, est une cascade fine qui tombe d'une paroi très haute. On la voit depuis la route de Hell-Bourg." },
  { titre: "Les cascades de l'île", texte: "À La Réunion, les cascades grossissent après les pluies de la saison chaude, de décembre à avril." },
];
const DEFIS = [
  { txt: "Descends un canyon sans toucher un seul jet", cle: "propre", cible: 1 },
  { txt: "Passe 12 jets d'eau", cle: "jets", cible: 12 },
  { txt: "Termine 2 descentes", cle: "descentes", cible: 2 },
  { txt: "Rattrape 6 perles de cascade", cle: "perles", cible: 6 },
];
const P = creerProgression("canyoning-trou-de-fer", "Carnet de canyoning", DEFIS, SAVOIRS, "💧");

type Jet = { y: number; haut: number; gap: number; gx: number; per: number; ph: number; passe?: boolean; touche?: boolean };

class Canyon implements Jeu {
  L: number; H: number; pb: boolean;
  t = 0; prof = 0; x: number; cible: number; appui = false; jets: Jet[] = []; perles: { x: number; y: number; pris?: boolean }[] = []; total: number;
  coups = 0; nJets = 0; nPerles = 0; coeurs: number; choc = 0; fini = false; arrive = 0; ptsX = 0; eclat = 0;
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme"; this.x = c.L / 2; this.cible = this.x; this.coeurs = this.pb ? 3 : 99;
    this.total = 1300 + niveau * 170;
    const r = c.rnd; let y = 420;
    while (y < this.total - 220) {
      const gap = Math.max(90, c.L * (this.pb ? 0.2 : 0.28) - niveau * 3);
      const gx = borne(c.L * (0.25 + r() * 0.5), gap / 2 + 40, c.L - gap / 2 - 40);
      this.jets.push({ y, haut: 56, gap, gx, per: (this.pb ? 1.9 : 2.5) - Math.min(0.5, niveau * 0.03), ph: r() * 2 });
      if (r() < 0.6) this.perles.push({ x: borne(gx + (r() - 0.5) * gap, 50, c.L - 50), y: y + 120 + r() * 40 });
      y += 270 + r() * 70;
    }
    this.hud();
  }
  py() { return this.H * 0.3; }
  hud() { this.c.hud({ score: Math.max(0, Math.round(this.score())), objectif: `${Math.max(0, Math.round(this.total - this.prof))} m restants`, info: this.pb ? "🧡".repeat(this.coeurs) + "🤍".repeat(3 - this.coeurs) : this.coups ? `${this.coups} jet${this.coups > 1 ? "s" : ""} touché${this.coups > 1 ? "s" : ""}` : "Descente propre" }); }
  score() { return 1000 - this.coups * 150 - this.t * 3 + this.nPerles * 60; }
  redim(L: number, H: number) { this.L = L; this.H = H; }
  down(x: number) { if (this.fini) return; this.appui = true; this.cible = x; }
  move(x: number) { this.cible = x; }
  up() { this.appui = false; }
  actif(j: Jet) { const k = ((this.t + j.ph) % j.per) / j.per; return k > 0.45 ? 1 : k > 0.3 ? 0.5 : 0; }
  maj(dt: number) {
    if (this.fini) { return; }
    this.t += dt; this.choc = Math.max(0, this.choc - dt); this.eclat += dt;
    this.x += (borne(this.cible, 36, this.L - 36) - this.x) * Math.min(1, dt * 10);
    if (this.appui && this.choc <= 0) this.prof += (150 + this.niveau * 3) * dt;
    if (this.prof >= this.total) { this.arrivee(); return; }
    for (const j of this.jets) {
      const bas = j.y + j.haut, a = this.actif(j) === 1;
      const dedans = this.prof + 14 > j.y && this.prof - 14 < bas, horsTrou = Math.abs(this.x - j.gx) > j.gap / 2 - 14;
      if (a && dedans && horsTrou && this.choc <= 0) this.toucher(j);
      if (!j.passe && this.prof > bas + 10) { j.passe = true; if (!j.touche) { this.nJets++; this.c.kw.ev("bonne", this.x, this.py(), { points: 20 }); this.c.sons.pop(Math.min(6, this.nJets)); } this.hud(); }
    }
    for (const p of this.perles) if (!p.pris && Math.abs(p.y - this.prof) < 26 && Math.abs(p.x - this.x) < 34) { p.pris = true; this.nPerles++; this.c.kw.ev("pepite", p.x, this.py(), { points: 60 }); this.c.sons.piece(); this.c.fx.texte("+60", p.x, this.py() - 30, "#bff3ff", 22); this.c.kw.joue("bulles", p.x, this.py(), { intensite: 0.4 }); this.hud(); }
  }
  toucher(j: Jet) {
    j.touche = true; this.coups++; this.choc = 0.7; this.prof = Math.max(0, this.prof - 70); this.coeurs = Math.max(0, this.coeurs - (this.pb ? 1 : 0));
    this.c.kw.ev("erreur", this.x, this.py(), { grave: true }); this.c.fx.secouer(0.3); this.c.sons.plouf(); this.c.kw.onoma("SPLASH !", this.x, this.py() - 40, 0.6);
    this.c.fx.texte("Le jet te repousse !", this.x, this.py() + 60, "#e6f6ff", 20); this.hud();
    if (this.coeurs <= 0 && this.pb) { this.fini = true; this.sortie(false); }
  }
  arrivee() { this.fini = true; this.c.kw.joue("vague", this.L / 2, this.H * 0.5, { intensite: 0.8 }); this.c.sons.plouf(); this.c.fx.texte("Bravo, tu es en bas !", this.L / 2, this.H * 0.35, "#e6f6ff", 28); this.minuteur = setTimeout(() => this.sortie(true), 1100); }
  minuteur: ReturnType<typeof setTimeout> | null = null;
  detruire() { if (this.minuteur) clearTimeout(this.minuteur); }
  sortie(gagne: boolean) {
    const e = gagne ? (this.coups === 0 ? 3 : this.coups <= 3 ? 2 : 1) : 0, sc = Math.max(10, Math.round(this.score()));
    const b = P.bilan(sc, { propre: gagne && this.coups === 0 ? 1 : 0, jets: this.nJets, descentes: gagne ? 1 : 0, perles: this.nPerles }, this.c.rnd);
    this.c.fin({ gagne, score: sc, etoiles: e, lignes: [`${this.nJets} jets passés, ${this.nPerles} perles`, ...(gagne ? [this.coups === 0 ? "Descente parfaite, pas un jet touché !" : `${this.coups} jet${this.coups > 1 ? "s" : ""} touché${this.coups > 1 ? "s" : ""} : encore moins pour 3 étoiles.`] : ["La corde t'a remonté : retente, observe le rythme des jets."]), ...b.lignes], savoir: b.savoir });
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this, oy = this.py() - this.prof, ecr = (y: number) => y + oy;
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#5a7a4a"); g.addColorStop(1, "#2e5a4a"); ctx.fillStyle = g; ctx.fillRect(0, 0, L, H);
    // parois
    const mur = Math.min(46, L * 0.09);
    for (let y = -((this.prof * 0.9) % 60); y < H; y += 60) { ctx.fillStyle = "rgba(255,255,255,0.05)"; ctx.fillRect(0, y, L, 3); }
    ctx.fillStyle = "#3a3a30"; ctx.fillRect(0, 0, mur, H); ctx.fillRect(L - mur, 0, mur, H);
    ctx.fillStyle = "rgba(90,140,70,0.7)"; for (let i = 0; i < 9; i++) { const y = ((i * 130 - this.prof * 0.8) % (H + 160) + H + 160) % (H + 160) - 80; ctx.beginPath(); ctx.ellipse(mur * 0.5, y, mur * 0.7, 24, 0, 0, 7); ctx.ellipse(L - mur * 0.5, y + 40, mur * 0.7, 24, 0, 0, 7); ctx.fill(); }
    // cascade de fond
    ctx.fillStyle = "rgba(220,240,255,0.14)"; ctx.fillRect(L * 0.3, 0, L * 0.4, H);
    // bassin
    if (ecr(this.total) < H + 60) { const by = ecr(this.total) + 14; ctx.fillStyle = "#2a8ac0"; ctx.fillRect(0, by, L, H); ctx.fillStyle = "rgba(255,255,255,0.4)"; for (let i = 0; i < 10; i++) ctx.fillRect((i * 83 + this.t * 20) % L, by + 10 + (i % 3) * 12, 40, 3); }
    for (const p of this.perles) if (!p.pris) { const y = ecr(p.y); if (y > -30 && y < H + 30) { ctx.save(); ctx.shadowColor = "#bff3ff"; ctx.shadowBlur = 14; ctx.fillStyle = "#e6fbff"; ctx.beginPath(); ctx.arc(p.x, y + Math.sin(this.t * 4 + p.x) * 3, 9, 0, 7); ctx.fill(); ctx.restore(); } }
    for (const j of this.jets) {
      const y = ecr(j.y); if (y < -80 || y > H + 80) continue; const a = this.actif(j);
      const bandes: [number, number][] = [[mur, j.gx - j.gap / 2], [j.gx + j.gap / 2, L - mur]];
      // corniche en pierre
      ctx.fillStyle = "#6a5a48"; for (const [a0, b0] of bandes) ctx.fillRect(a0, y - 8, b0 - a0, 12);
      if (a > 0) for (const [a0, b0] of bandes) {
        ctx.save(); ctx.globalAlpha = a === 1 ? 0.92 : 0.45 + 0.25 * Math.sin(this.t * 22); ctx.fillStyle = "#e8f6ff"; ctx.fillRect(a0, y, b0 - a0, j.haut);
        ctx.strokeStyle = "rgba(120,190,240,0.9)"; ctx.lineWidth = 2; for (let x = a0 + 8; x < b0; x += 18) { const o = (this.t * 300 + x * 3) % j.haut; ctx.beginPath(); ctx.moveTo(x, y + o); ctx.lineTo(x, y + Math.min(j.haut, o + 20)); ctx.stroke(); } ctx.restore();
      }
      else for (const [a0, b0] of bandes) { ctx.fillStyle = "rgba(200,230,255,0.15)"; ctx.fillRect(a0, y, b0 - a0, 6); }
    }
    // corde et grimpeur
    const py = this.py(); ctx.strokeStyle = "#f0d070"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(this.x, 0); ctx.lineTo(this.x, py - 20); ctx.stroke();
    const clig = this.choc > 0 && Math.floor(this.t * 16) % 2 === 0;
    if (!clig) { ctx.fillStyle = "#e84a3a"; ctx.beginPath(); ctx.arc(this.x, py - 16, 9, 0, 7); ctx.fill(); ctx.fillStyle = "#f0c8a0"; ctx.beginPath(); ctx.arc(this.x, py - 14, 6, 0, 7); ctx.fill(); ctx.fillStyle = "#2a5ac0"; ctx.fillRect(this.x - 8, py - 6, 16, 20); ctx.strokeStyle = "#2a5ac0"; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(this.x - 6, py + 14); ctx.lineTo(this.x - 10, py + 28); ctx.moveTo(this.x + 6, py + 14); ctx.lineTo(this.x + 10, py + 28); ctx.stroke(); }
    if (this.t < 7) { ctx.save(); ctx.globalAlpha = Math.min(1, 7 - this.t); consigne(ctx, "Reste appuyé pour descendre, glisse pour viser le passage libre", L / 2, Math.max(140, H * 0.2), Math.min(17, L / 24), L - 70); ctx.restore(); }
  }
}

const def: DefJeu = {
  id: "canyoning-trou-de-fer",
  titre: "Canyoning Trou de Fer",
  accroche: "Descends en rappel en passant entre les jets d'eau.",
  regles: ["Reste appuyé pour descendre, lâche pour t'arrêter.", "Glisse ton doigt pour viser le passage libre.", "Passe quand le jet d'eau est éteint."],
  modes: {
    trankil: ["Reste appuyé pour descendre, lâche pour t'arrêter.", "Les jets sont lents et les passages larges.", "Un jet touché te repousse un peu, sans fin de partie."],
    probleme: ["Reste appuyé pour descendre, lâche pour t'arrêter.", "Trois cœurs, des jets rapides et des passages étroits.", "Observe le rythme avant de passer."],
  },
  themeFx: "lagon",
  niveaux: 12,
  theme: THEMES.lagon,
  creer: (c, n) => new Canyon(c, n),
  progression: P.progression,
};
export default def;
