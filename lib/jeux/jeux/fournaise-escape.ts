// Fournaise Escape : une coulée de lave avance sur l'Enclos. On touche chaque personne pour qu'elle coure
// vers la sortie, en bas, avant que la lave ne la rattrape. De plus en plus de monde, de plus en plus vite.
import { type Contexte, type DefJeu, type Jeu, THEMES, texteContour, arrondi } from "../commun/moteur2d";
import { creerProgression, etoiles3, consigne, emoji, borne } from "../commun/action-pei";

const SAVOIRS = [
  { titre: "Un volcan très actif", texte: "Le Piton de la Fournaise est l'un des volcans les plus actifs du monde : il se réveille en moyenne tous les neuf mois environ." },
  { titre: "L'Enclos Fouqué", texte: "La plupart des éruptions ont lieu dans l'Enclos Fouqué, une grande caldeira fermée par un rempart, loin des villages." },
  { titre: "L'Observatoire", texte: "L'Observatoire volcanologique du Piton de la Fournaise surveille le volcan jour et nuit. Quand une éruption se prépare, la préfecture informe le public." },
  { titre: "Notre-Dame-des-Laves", texte: "En 1977, la lave a brûlé le portail de l'église de Piton Sainte-Rose, puis elle s'est arrêtée à l'entrée. On l'appelle depuis Notre-Dame-des-Laves." },
  { titre: "Les consignes en cas d'éruption", texte: "Quand le volcan est en éruption, on reste sur les sentiers autorisés et on suit les consignes de la préfecture et des gendarmes." },
  { titre: "Le Grand Brûlé", texte: "Le Grand Brûlé est la partie basse du volcan, tout près de la mer. C'est là que se terminent les coulées récentes." },
];
const DEFIS = [
  { txt: "Mets 8 personnes à l'abri", cle: "sauves", cible: 8 },
  { txt: "Sauve tout le monde sur un niveau", cle: "parfait", cible: 1 },
  { txt: "Sauve 3 personnes en moins de 5 secondes", cle: "rafale", cible: 3 },
  { txt: "Gagne 2 niveaux", cle: "victoires", cible: 2 },
];
const P = creerProgression("fournaise-escape", "Carnet du volcan", DEFIS, SAVOIRS, "🌋");

type Pers = { x: number; y: number; vx: number; vy: number; etat: "erre" | "court" | "sauve" | "perdu"; coul: string; ph: number; chg: number; t0: number };
const COUL = ["#e04a3a", "#3a7ae0", "#f0b020", "#3aa860", "#a050c8", "#e07a2a", "#2aa8b8"];

class Fournaise implements Jeu {
  L: number; H: number; pb: boolean;
  t = 0; ly = -30; vl: number; gens: Pers[] = []; rochers: { x: number; y: number; r: number }[] = [];
  sauves = 0; perdus = 0; fini = false; celeb = 0; recents: number[] = []; rafale = 0; pret = 1.2;
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme";
    const n = Math.min(10, 4 + Math.floor(niveau / 2));
    this.vl = (this.pb ? 15 : 11) + niveau * 1.6;
    const r = c.rnd;
    for (let i = 0; i < n; i++) this.gens.push({ x: 50 + r() * (c.L - 100), y: c.H * (0.22 + r() * 0.4), vx: 0, vy: 0, etat: "erre", coul: COUL[i % COUL.length], ph: r() * 6, chg: 0, t0: 0 });
    for (let i = 0; i < Math.min(5, 1 + Math.floor(niveau / 2)); i++) this.rochers.push({ x: 60 + r() * (c.L - 120), y: c.H * (0.3 + r() * 0.4), r: 22 + r() * 14 });
    this.hud();
  }
  sortieY() { return this.H * 0.86; }
  hud() { const n = this.gens.length; this.c.hud({ score: this.sauves * 100, objectif: `${this.sauves}/${n} à l'abri`, info: this.perdus ? `${this.perdus} rattrapé${this.perdus > 1 ? "s" : ""}` : "La lave descend" }); }
  redim(L: number, H: number) { this.L = L; this.H = H; }
  down(x: number, y: number) {
    if (this.fini) return;
    let m: Pers | null = null, dm = 64;
    for (const p of this.gens) if (p.etat === "erre") { const d = Math.hypot(p.x - x, p.y - y); if (d < dm) { dm = d; m = p; } }
    if (!m) return;
    m.etat = "court"; m.t0 = this.t; this.c.sons.pop(2); this.c.kw.onoma("ALA !", m.x, m.y - 40, 0.4); this.c.kw.joue("poussiere", m.x, m.y + 10, { intensite: 0.4 });
  }
  fin(gagne: boolean) {
    if (this.fini) return; this.fini = true;
    const n = this.gens.length, e = gagne ? etoiles3(this.sauves / n, [0.5, 0.75, 1]) : 0;
    const b = P.bilan(this.sauves * 100, { sauves: this.sauves, parfait: this.sauves === n ? 1 : 0, rafale: this.rafale, victoires: e > 0 ? 1 : 0 }, this.c.rnd);
    this.c.fin({ gagne: e > 0, score: this.sauves * 100 + (e > 0 ? Math.round(this.H) : 0), etoiles: e,
      lignes: [`${this.sauves} personne${this.sauves > 1 ? "s" : ""} sur ${n} à l'abri`, ...(e === 0 ? ["La lave a été plus rapide cette fois : retente, touche-les plus tôt !"] : e < 3 ? ["Pour 3 étoiles, mets tout le monde à l'abri."] : ["Tout le monde est sauf, bravo !"]), ...b.lignes], savoir: b.savoir });
  }
  maj(dt: number) {
    if (this.fini) return;
    this.t += dt;
    if (this.pret > 0) { this.pret -= dt; if (this.pret <= 0) { this.c.kw.joue("eruption", this.L / 2, 10, { intensite: 0.6 }); this.c.kw.banniere("La lave descend !", 0.5); } }
    else this.ly += this.vl * dt * (1 + this.t / 90);
    this.rafale = Math.max(this.rafale, this.recents.filter((s) => this.t - s <= 5).length);
    const sy = this.sortieY();
    for (const p of this.gens) {
      if (p.etat === "sauve" || p.etat === "perdu") continue;
      if (p.etat === "erre") {
        p.chg -= dt; if (p.chg <= 0) { p.chg = 0.8 + this.c.rnd() * 1.4; const a = this.c.rnd() * 6.28, v = 18 + this.c.rnd() * 14; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v + (this.pb ? 5 : 1); }
      } else {
        // course vers la sortie, en contournant les rochers
        const dx = this.L / 2 - p.x, dy = sy + 24 - p.y, d = Math.hypot(dx, dy) || 1; let ax = dx / d, ay = dy / d;
        for (const r of this.rochers) { const rx = p.x - r.x, ry = p.y - r.y, rd = Math.hypot(rx, ry); if (rd < r.r + 44) { ax += (rx / rd) * 1.6; ay += (ry / rd) * 0.4; } }
        const n = Math.hypot(ax, ay) || 1; const v = 118 + this.niveau * 3; p.vx = (ax / n) * v; p.vy = (ay / n) * v;
      }
      p.x = borne(p.x + p.vx * dt, 24, this.L - 24); p.y = borne(p.y + p.vy * dt, 40, this.H - 8);
      if (p.y >= sy) { p.etat = "sauve"; this.sauves++; this.recents.push(this.t); this.c.kw.ev("trouve", p.x, p.y, { points: 100 }); this.c.sons.bon(); this.c.fx.texte("À l'abri ! +100", p.x, p.y - 30, "#bfffc8", 22); this.c.kw.joue("confettis", p.x, p.y, { intensite: 0.3 }); this.hud(); }
      else if (p.y < this.ly - 4) { p.etat = "perdu"; this.perdus++; this.c.kw.ev("erreur", p.x, this.ly, { grave: true }); this.c.fx.secouer(0.3); this.c.kw.onoma("FSSSH !", p.x, this.ly + 20, 0.6); this.c.fx.texte("Rattrapé par la lave…", p.x, this.ly + 40, "#ffd0c0", 20); this.hud(); }
    }
    if (this.gens.every((p) => p.etat === "sauve" || p.etat === "perdu")) { this.celeb += dt; if (this.celeb > 1.2) this.fin(this.sauves / this.gens.length >= 0.5); }
    if (Math.random() < dt * 14 && this.ly > 0) this.c.kw.joue("braises", this.c.rnd() * this.L, this.ly, { intensite: 0.15 });
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this, sy = this.sortieY();
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#5a4a42"); g.addColorStop(1, "#3a3a30"); ctx.fillStyle = g; ctx.fillRect(0, 0, L, H);
    ctx.fillStyle = "rgba(255,255,255,0.05)"; for (let i = 0; i < 40; i++) ctx.fillRect(((i * 97) % L), ((i * 53) % H), 3, 3);
    emoji(ctx, "🌲", L * 0.1, H * 0.7, 30); emoji(ctx, "🌲", L * 0.9, H * 0.5, 28); emoji(ctx, "🌲", L * 0.85, H * 0.76, 26);
    for (const r of this.rochers) { ctx.fillStyle = "#2c2824"; ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.75, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#4a443c"; ctx.beginPath(); ctx.ellipse(r.x - r.r * 0.2, r.y - r.r * 0.2, r.r * 0.55, r.r * 0.35, 0, 0, 7); ctx.fill(); }
    // sortie
    ctx.fillStyle = "#4a9a50"; ctx.fillRect(0, sy, L, H - sy); ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(0, sy, L, 4);
    texteContour(ctx, "SORTIE", L / 2, sy + (H - sy) / 2, Math.min(22, (H - sy) * 0.6), "#fff");
    for (const p of this.gens) this.perso(ctx, p);
    // lave : vague lumineuse
    if (this.ly > -20) {
      ctx.save(); const lg = ctx.createLinearGradient(0, this.ly - 120, 0, this.ly + 10); lg.addColorStop(0, "#7a1a08"); lg.addColorStop(0.7, "#e8501a"); lg.addColorStop(1, "#ffb030");
      ctx.fillStyle = lg; ctx.shadowColor = "#ff6a00"; ctx.shadowBlur = 30; ctx.beginPath(); ctx.moveTo(0, 0);
      for (let x = 0; x <= L + 10; x += 12) ctx.lineTo(x, this.ly + Math.sin(x * 0.04 + this.t * 3) * 7 + Math.sin(x * 0.11 - this.t * 2) * 4);
      ctx.lineTo(L, 0); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    if (this.t < 6) { ctx.save(); ctx.globalAlpha = Math.min(1, 6 - this.t); consigne(ctx, "Touche une personne pour qu'elle coure vers la sortie", L / 2, Math.max(140, H * 0.2), Math.min(17, L / 24), L - 70); ctx.restore(); }
  }
  perso(ctx: CanvasRenderingContext2D, p: Pers) {
    if (p.etat === "perdu") return;
    const cours = p.etat === "court", pas = Math.sin(this.t * (cours ? 18 : 6) + p.ph) * (cours ? 6 : 3);
    ctx.save(); ctx.translate(p.x, p.y);
    ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.ellipse(0, 18, 12, 4, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "#2a2a3a"; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-3, 8); ctx.lineTo(-3 - pas, 18); ctx.moveTo(3, 8); ctx.lineTo(3 + pas, 18); ctx.stroke();
    ctx.fillStyle = p.coul; arrondi(ctx, -9, -8, 18, 18, 7); ctx.fill();
    ctx.fillStyle = "#f0c8a0"; ctx.beginPath(); ctx.arc(0, -15, 8, 0, 7); ctx.fill();
    if (p.etat === "erre") { texteContour(ctx, "!", 0, -34 + Math.sin(this.t * 8 + p.ph) * 2, 16, "#ffd23f"); }
    ctx.restore();
  }
}

const def: DefJeu = {
  id: "fournaise-escape",
  titre: "Fournaise Escape",
  accroche: "La lave avance : guide tout le monde vers la sortie.",
  regles: ["Touche une personne pour qu'elle coure vers la sortie, en bas.", "La lave descend : attention aux retardataires.", "Mets tout le monde à l'abri pour 3 étoiles."],
  modes: {
    trankil: ["Touche une personne pour qu'elle coure vers la sortie.", "La lave avance doucement.", "Prends ton temps : mets tout le monde à l'abri."],
    probleme: ["Touche une personne pour qu'elle coure vers la sortie.", "La lave accélère et les gens traînent.", "Chaque seconde compte : sauve-les tous."],
  },
  themeFx: "volcan",
  niveaux: 12,
  theme: THEMES.coucher,
  creer: (c, n) => new Fournaise(c, n),
  progression: P.progression,
};
export default def;
