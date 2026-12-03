// Vanille de Bourbon : dans la serre, chaque fleur de vanille ne s'ouvre que quelques heures. Il faut la féconder à la main
// au bon moment, comme Edmond Albius en 1841. Chaque fleur réussie devient une gousse, prête pour l'export.
import { type Contexte, type DefJeu, type Jeu, THEMES, texteContour, arrondi } from "../commun/moteur2d";
import { creerProgression, etoiles3, consigne, emoji, borne } from "../commun/action-pei";

const FAITS = [
  { titre: "Edmond Albius", texte: "En 1841, Edmond Albius, un jeune garçon esclave de 12 ans, a trouvé à La Réunion le geste qui féconde la fleur de vanille à la main. Ce geste est encore utilisé aujourd'hui." },
  { titre: "Une fleur, une matinée", texte: "La fleur de vanille ne reste ouverte que quelques heures. Si elle n'est pas fécondée ce jour-là, elle se fane et ne donnera pas de gousse." },
  { titre: "Une orchidée", texte: "La vanille est une orchidée grimpante. Au Mexique, d'où elle vient, un petit insecte la féconde naturellement, ce qui n'existait pas dans l'île." },
  { titre: "Des mois de préparation", texte: "Après la cueillette, les gousses vertes sont ébouillantées, étuvées puis séchées pendant des semaines avant de devenir noires et parfumées." },
  { titre: "La vanille Bourbon", texte: "On parle de vanille Bourbon, du nom ancien de La Réunion, l'île Bourbon. La vanille est cultivée surtout dans l'est de l'île." },
  { titre: "Le geste précis", texte: "Le geste de fécondation soulève une petite membrane avec une tige fine, puis presse le pollen sur le stigmate. Un bon planteur féconde plusieurs centaines de fleurs par jour." },
];
const DEFIS = [
  { txt: "Féconde 12 fleurs en une journée", cle: "fleurs", cible: 12 },
  { txt: "Réussis 8 gestes parfaits", cle: "parfaits", cible: 8 },
  { txt: "Enchaîne 6 fleurs sans en abîmer", cle: "serie", cible: 6 },
  { txt: "Récolte 3 journées", cle: "jours", cible: 3 },
];
const P = creerProgression("vanille-de-bourbon", "Carnet de la vanille", DEFIS, FAITS, "🌼");

type Fleur = { c: number; etat: "libre" | "bouton" | "ouverte" | "gousse" | "fanee" | "abimee"; t: number; fen: number; q?: "parfait" | "bien" };

class Vanille implements Jeu {
  L: number; H: number; pb: boolean;
  t = 0; duree: number; cols: number; lig: number; fleurs: Fleur[] = []; prochain = 0.8; obj: number; gousses = 0; parfaits = 0; serie = 0; serieMax = 0; abimes = 0; ratees = 0; fini = false; score = 0; baguette: { x: number; y: number; t: number } | null = null; fen: number;
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme"; this.duree = this.pb ? 40 : 55;
    this.cols = 4; this.lig = 3; this.fleurs = Array.from({ length: this.cols * this.lig }, (_, c) => ({ c, etat: "libre", t: 0, fen: 0 }));
    this.obj = 6 + Math.floor(niveau * 1.2); this.fen = Math.max(1.5, (this.pb ? 2.4 : 3.2) - niveau * 0.08); this.hud();
  }
  grille() { const m = 20, top = Math.max(124, this.H * 0.16), bas = 24, w = this.L - 2 * m, h = this.H - top - bas, cw = w / this.cols, ch = h / this.lig; return { m, top, cw, ch, taille: Math.min(cw, ch) * 0.84 }; }
  pos(i: number) { const g = this.grille(); return { x: g.m + (i % this.cols + 0.5) * g.cw, y: g.top + (Math.floor(i / this.cols) + 0.5) * g.ch }; }
  hud() { this.c.hud({ score: this.score, temps: Math.max(0, this.duree - this.t), objectif: `${this.gousses}/${this.obj} gousses`, info: this.serie >= 3 ? `Série ×${this.serie}` : "Féconde les fleurs bien ouvertes" }); }
  redim(L: number, H: number) { this.L = L; this.H = H; }
  down(x: number, y: number) {
    if (this.fini) return;
    let m = -1, dm = 1e9; this.fleurs.forEach((f, i) => { if (f.etat === "libre") return; const p = this.pos(i), d = Math.hypot(p.x - x, p.y - y); if (d < dm) { dm = d; m = i; } });
    const g = this.grille(); if (m < 0 || dm > g.taille * 0.62) return;
    const f = this.fleurs[m], p = this.pos(m); this.baguette = { x: p.x, y: p.y, t: 0.3 };
    if (f.etat === "ouverte") {
      const k = f.t / f.fen, parfait = k > 0.25 && k < 0.8; f.etat = "gousse"; f.t = 0; f.q = parfait ? "parfait" : "bien"; this.gousses++; this.serie++; this.serieMax = Math.max(this.serieMax, this.serie); if (parfait) this.parfaits++;
      const pts = (parfait ? 100 : 60) * (1 + Math.floor(this.serie / 5) * 0.5); this.score += Math.round(pts);
      this.c.kw.ev("bonne", p.x, p.y, { points: Math.round(pts) }); this.c.kw.joue("poussiereOr", p.x, p.y, { intensite: parfait ? 0.6 : 0.3 }); this.c.sons.pop(Math.min(8, this.serie));
      this.c.fx.texte(parfait ? "Parfait !" : "Féconde", p.x, p.y - 40, parfait ? "#ffe066" : "#bfffc8", 20);
      if (this.serie === 6) this.c.kw.comboMax(p.x, p.y - 30, "OTÉ !");
      this.hud();
    } else if (f.etat === "bouton") {
      f.etat = "abimee"; f.t = 0; this.abimes++; this.serie = 0; this.score = Math.max(0, this.score - 40);
      this.c.kw.ev("erreur", p.x, p.y, { grave: false }); this.c.sons.mauvais(); this.c.fx.texte("Trop tôt, la fleur est abîmée", p.x, p.y - 30, "#ffd0c0", 17); this.hud();
    }
  }
  maj(dt: number) {
    if (this.fini) return;
    this.t += dt; if (this.baguette) { this.baguette.t -= dt; if (this.baguette.t <= 0) this.baguette = null; }
    this.prochain -= dt;
    if (this.prochain <= 0) { const libres = this.fleurs.filter((f) => f.etat === "libre"); if (libres.length) { const f = libres[Math.floor(this.c.rnd() * libres.length)]; f.etat = "bouton"; f.t = 0; f.fen = this.fen; } this.prochain = Math.max(0.45, (this.pb ? 1.0 : 1.4) - this.niveau * 0.04) * (0.7 + this.c.rnd() * 0.6); }
    for (const f of this.fleurs) {
      if (f.etat === "libre") continue; f.t += dt;
      if (f.etat === "bouton" && f.t > 1.0) { f.etat = "ouverte"; f.t = 0; }
      else if (f.etat === "ouverte" && f.t > f.fen) { f.etat = "fanee"; f.t = 0; this.ratees++; this.serie = 0; const p = this.pos(f.c); this.c.fx.texte("Fanée…", p.x, p.y - 30, "#e0d0c0", 16); this.hud(); }
      else if ((f.etat === "fanee" || f.etat === "abimee") && f.t > 0.8) { f.etat = "libre"; f.t = 0; }
      else if (f.etat === "gousse" && f.t > 1.4) { f.etat = "libre"; f.t = 0; }
    }
    if (this.t >= this.duree) this.finir();
  }
  finir() {
    this.fini = true; const ok = this.gousses >= this.obj, e = !ok ? 0 : etoiles3(this.gousses, [this.obj, Math.round(this.obj * 1.3), Math.round(this.obj * 1.6)]);
    const caisses = Math.ceil(this.gousses / 4);
    const b = P.bilan(this.score, { fleurs: this.gousses, parfaits: this.parfaits, serie: this.serieMax, jours: ok ? 1 : 0 }, this.c.rnd);
    this.c.fin({ gagne: ok, score: this.score, etoiles: e, lignes: [`${this.gousses} fleurs fécondées, ${this.parfaits} gestes parfaits`, ok ? `📦 Export : ${caisses} caisse${caisses > 1 ? "s" : ""} de gousses prêtes pour le départ.` : `Il fallait ${this.obj} gousses : attends que la fleur soit bien ouverte, puis touche.`, ...b.lignes], savoir: b.savoir });
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this, g = this.grille();
    const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#d8f0c8"); bg.addColorStop(1, "#7ab868"); ctx.fillStyle = bg; ctx.fillRect(0, 0, L, H);
    // serre : arceaux
    ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 3; for (let i = 0; i <= 4; i++) { const x = 10 + i * (L - 20) / 4; ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x, 8); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(10, 8); ctx.lineTo(L - 10, 8); ctx.stroke();
    this.fleurs.forEach((f, i) => {
      const p = this.pos(i), s = g.taille;
      // liane et feuilles
      ctx.strokeStyle = "#3f8a3a"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(p.x, p.y - g.ch * 0.5); ctx.quadraticCurveTo(p.x + 8, p.y - s * 0.2, p.x, p.y); ctx.stroke();
      ctx.fillStyle = "#4fa048"; ctx.beginPath(); ctx.ellipse(p.x - s * 0.32, p.y - s * 0.12, s * 0.2, s * 0.08, -0.5, 0, 7); ctx.ellipse(p.x + s * 0.32, p.y - s * 0.2, s * 0.2, s * 0.08, 0.5, 0, 7); ctx.fill();
      if (f.etat === "bouton") { const k = f.t / 1.0; ctx.fillStyle = "#cfe8a0"; ctx.beginPath(); ctx.ellipse(p.x, p.y, s * 0.1 + k * s * 0.05, s * 0.16 + k * s * 0.06, 0, 0, 7); ctx.fill(); }
      else if (f.etat === "ouverte") {
        const k = f.t / f.fen, pulse = 1 + Math.sin(this.t * 10) * 0.04, bon = k > 0.25 && k < 0.8;
        ctx.save(); ctx.translate(p.x, p.y); ctx.scale(pulse, pulse);
        for (let a = 0; a < 5; a++) { ctx.rotate((Math.PI * 2) / 5); ctx.fillStyle = "#f2f0a0"; ctx.beginPath(); ctx.ellipse(0, -s * 0.2, s * 0.09, s * 0.2, 0, 0, 7); ctx.fill(); }
        ctx.fillStyle = "#e8b030"; ctx.beginPath(); ctx.arc(0, 0, s * 0.1, 0, 7); ctx.fill(); ctx.restore();
        ctx.strokeStyle = bon ? "#fff" : "rgba(255,255,255,0.35)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, s * 0.42, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - k)); ctx.stroke();
        if (bon) { ctx.save(); ctx.strokeStyle = "#ffe066"; ctx.lineWidth = 3; ctx.shadowColor = "#ffe066"; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(p.x, p.y, s * 0.46, 0, 7); ctx.stroke(); ctx.restore(); }
      }
      else if (f.etat === "gousse") { const k = Math.min(1, f.t / 0.6); ctx.strokeStyle = "#5a9a3a"; ctx.lineWidth = 7; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(p.x, p.y - s * 0.1); ctx.lineTo(p.x + 4, p.y - s * 0.1 + s * 0.4 * k); ctx.stroke(); if (f.t < 1) emoji(ctx, "✨", p.x, p.y - s * 0.2, s * 0.3, 0, 1 - f.t); }
      else if (f.etat === "fanee" || f.etat === "abimee") { ctx.globalAlpha = Math.max(0, 1 - f.t / 0.8); ctx.fillStyle = "#b09a70"; ctx.beginPath(); ctx.ellipse(p.x, p.y + f.t * 20, s * 0.14, s * 0.08, 0.5, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    });
    if (this.baguette) { const b = this.baguette; ctx.strokeStyle = "#8a5a2a"; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(b.x + 40, b.y + 46); ctx.lineTo(b.x + 4, b.y + 4); ctx.stroke(); }
    const pw = Math.min(200, L * 0.5), px = (L - pw) / 2, py = 106; ctx.fillStyle = "rgba(0,0,0,0.3)"; arrondi(ctx, px, py, pw, 10, 5); ctx.fill(); ctx.fillStyle = "#ffd23f"; arrondi(ctx, px, py, Math.max(8, pw * borne(this.gousses / this.obj, 0, 1)), 10, 5); ctx.fill(); texteContour(ctx, `📦 ${this.gousses}/${this.obj}`, L / 2, py - 10, 13, "#fff");
    if (this.t < 6) { ctx.save(); ctx.globalAlpha = Math.min(1, 6 - this.t); consigne(ctx, "Touche la fleur quand elle est grande ouverte", L / 2, H - 46, Math.min(16, L / 24), L - 70); ctx.restore(); }
  }
}

const def: DefJeu = {
  id: "vanille-de-bourbon",
  titre: "Vanille de Bourbon",
  accroche: "Féconde les fleurs à la main et prépare l'export.",
  regles: ["Les fleurs s'ouvrent quelques instants.", "Touche une fleur bien ouverte pour la féconder.", "Un bouton touché trop tôt est abîmé."],
  modes: {
    trankil: ["Touche une fleur bien ouverte pour la féconder.", "Les fleurs restent ouvertes plus longtemps.", "Pas de pression : vise le cercle lumineux."],
    probleme: ["Touche une fleur bien ouverte pour la féconder.", "Les fleurs se ferment vite.", "Enchaîne sans abîmer pour gagner plus de points."],
  },
  themeFx: "flore",
  niveaux: 12,
  theme: THEMES.jardin,
  creer: (c, n) => new Vanille(c, n),
  progression: P.progression,
};
export default def;
