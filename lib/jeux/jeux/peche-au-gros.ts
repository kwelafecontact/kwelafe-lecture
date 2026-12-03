// Pêche au gros : un bateau au large, une grande canne. On attend la touche, on ferre au bon moment, puis on ramène le poisson
// en gardant la ligne tendue sans la casser. Les prises se vendent : elles améliorent la canne, le moulinet, l'appât et le bateau.
import { type Contexte, type DefJeu, type Jeu, THEMES, texteContour, arrondi } from "../commun/moteur2d";
import { creerProgression, creerBoutique, etoiles3, consigne, borne } from "../commun/action-pei";

const FAITS = [
  { titre: "La pêche au large", texte: "À La Réunion, la pêche au large se pratique depuis les ports comme Saint-Gilles, Saint-Pierre ou Le Port. On y cherche thons, dorades coryphènes, bonites et marlins." },
  { titre: "Le thon jaune", texte: "Le thon jaune est un poisson puissant et rapide, qui peut dépasser cent kilos. Il se pêche au large de l'île, autour des dispositifs de concentration de poissons." },
  { titre: "La dorade coryphène", texte: "La dorade coryphène, ou mahi-mahi, est un beau poisson aux couleurs vives, qui bondit hors de l'eau quand il est ferré. Elle est très appréciée en cuisine." },
  { titre: "L'espadon", texte: "L'espadon se reconnaît à son long rostre en forme d'épée. Il est pêché au large par les palangriers de La Réunion." },
  { titre: "Pêcher durablement", texte: "Respecter les tailles minimales, relâcher les poissons trop petits ou rares et ne pas prélever plus que nécessaire aide à préserver la ressource." },
  { titre: "Les poissons du lagon", texte: "Dans le lagon et sur le récif, la pêche est très encadrée, car le récif corallien est fragile. La réserve marine protège une partie de la côte ouest." },
];
const DEFIS = [
  { txt: "Ramène un poisson de plus de 20 kg", cle: "gros", cible: 20 },
  { txt: "Pêche 5 poissons en une sortie", cle: "prises", cible: 5 },
  { txt: "Ramène 60 kg de poisson", cle: "kg", cible: 60 },
  { txt: "Ramène un thon", cle: "thon", cible: 1 },
];
const P = creerProgression("peche-au-gros", "Carnet du pêcheur", DEFIS, FAITS, "🎣");
const B = creerBoutique("peche-au-gros", [
  { id: "canne", ic: "🎣", nom: "Canne solide", txt: "La ligne casse moins vite.", prix: [40, 100, 220] },
  { id: "moulinet", ic: "⚙️", nom: "Moulinet rapide", txt: "Tu ramènes le poisson plus vite.", prix: [50, 120, 240] },
  { id: "appat", ic: "🪱", nom: "Bon appât", txt: "Les poissons mordent plus vite.", prix: [35, 90] },
  { id: "bateau", ic: "⛵", nom: "Grand bateau", txt: "Plus de gros poissons au large.", prix: [80, 180, 320] },
]);
type Espece = { id: string; nom: string; coul: string; kgMin: number; kgMax: number; force: number; niv: number; poids: number };
const ESPECES: Espece[] = [
  { id: "bonite", nom: "Bonite", coul: "#5a8ac8", kgMin: 4, kgMax: 9, force: 0.5, niv: 1, poids: 5 },
  { id: "coryphene", nom: "Dorade coryphène", coul: "#e8c030", kgMin: 8, kgMax: 16, force: 0.65, niv: 1, poids: 4 },
  { id: "thon", nom: "Thon jaune", coul: "#e8d060", kgMin: 18, kgMax: 40, force: 0.82, niv: 3, poids: 3 },
  { id: "espadon", nom: "Espadon", coul: "#6a7a9a", kgMin: 30, kgMax: 70, force: 1.0, niv: 6, poids: 2 },
];

type Phase = "attente" | "touche" | "combat" | "bilan";

class Peche implements Jeu {
  L: number; H: number; pb: boolean;
  t = 0; duree: number; phase: Phase = "attente"; tp = 0; delai = 2; fenetre = 1; fish: { e: Espece; kg: number } | null = null; tension = 0.2; prog = 0.25; tire = 0; prochainTire = 1.2; reel = false; basTemps = 0;
  kgTotal = 0; prises = 0; max = 0; thon = 0; cible: number; fini = false; score = 0; note = ""; noteT = 0; bouchon = 0;
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme"; this.duree = this.pb ? 90 : 120; this.cible = 25 + niveau * 12; this.nouveauLancer(); this.hud();
  }
  hud() { this.c.hud({ score: Math.round(this.kgTotal * 10), temps: Math.max(0, this.duree - this.t), objectif: `${Math.round(this.kgTotal)}/${this.cible} kg`, info: this.phase === "combat" ? "Ramène, lâche quand il tire !" : this.phase === "touche" ? "Ça mord ! Touche vite !" : "Attends la touche…" }); }
  redim(L: number, H: number) { this.L = L; this.H = H; }
  nouveauLancer() { this.phase = "attente"; this.tp = 0; this.delai = (1.6 + this.c.rnd() * 2.6) * (this.pb ? 1 : 0.8) * Math.pow(0.85, B.niveau("appat")); this.fish = null; this.reel = false; }
  choisir(): { e: Espece; kg: number } {
    const dispo = ESPECES.filter((e) => e.niv <= this.niveau + B.niveau("bateau") * 2), tot = dispo.reduce((s, e) => s + e.poids * (e.niv >= 3 ? 1 + B.niveau("bateau") * 0.4 : 1), 0);
    let r = this.c.rnd() * tot, e = dispo[0]; for (const d of dispo) { r -= d.poids * (d.niv >= 3 ? 1 + B.niveau("bateau") * 0.4 : 1); if (r <= 0) { e = d; break; } }
    return { e, kg: Math.round(e.kgMin + this.c.rnd() * (e.kgMax - e.kgMin)) };
  }
  down() {
    if (this.fini) return;
    if (this.phase === "touche") { this.phase = "combat"; this.tp = 0; this.tension = 0.3; this.prog = 0.28; this.prochainTire = 1; this.tire = 0; this.c.kw.ev("clic"); this.c.sons.pop(4); this.c.kw.joue("bulles", this.L * 0.55, this.H * 0.62, { intensite: 0.5 }); this.c.kw.onoma("FERRÉ !", this.L * 0.4, this.H * 0.3, 0.6); this.hud(); }
    else if (this.phase === "attente") { this.c.fx.texte("Pas encore, attends la touche", this.L / 2, this.H * 0.28, "#fff", 16); this.tp = Math.max(0, this.tp - 0.6); }
    else if (this.phase === "combat") this.reel = true;
  }
  up() { this.reel = false; }
  perdre(raison: string) { this.c.kw.ev("erreur", this.L * 0.4, this.H * 0.5, { grave: true }); this.c.sons.mauvais(); this.c.fx.secouer(0.25); this.note = raison; this.noteT = 1.6; this.phase = "bilan"; this.tp = 0; this.hud(); }
  maj(dt: number) {
    if (this.fini) return;
    this.t += dt; this.tp += dt; this.bouchon += dt; this.noteT = Math.max(0, this.noteT - dt);
    if (this.phase === "attente" && this.tp >= this.delai) { this.fish = this.choisir(); this.phase = "touche"; this.tp = 0; this.fenetre = 1.1 - Math.min(0.3, this.niveau * 0.03); this.c.sons.pop(6); this.c.kw.joue("bulles", this.L * 0.62, this.H * 0.55, { intensite: 0.5 }); this.hud(); }
    else if (this.phase === "touche" && this.tp >= this.fenetre) { this.perdre("Trop tard, il s'est échappé…"); }
    else if (this.phase === "combat" && this.fish) {
      const f = this.fish, force = f.e.force * (1 + this.niveau * 0.02) * (f.kg > 40 ? 1.05 : 1), tol = 1 + B.niveau("canne") * 0.1, rap = 1 + B.niveau("moulinet") * 0.25;
      this.prochainTire -= dt; if (this.prochainTire <= 0 && this.tire <= 0) { this.tire = 0.8; this.prochainTire = (1.4 + this.c.rnd() * 1.4) / (0.8 + force * 0.4); this.c.kw.joue("eclat", this.L * 0.6, this.H * 0.6, { intensite: 0.3 }); }
      const pull = this.tire > 0; this.tire = Math.max(0, this.tire - dt);
      const cible = this.reel ? 0.62 + (pull ? 0.65 * force : 0) : 0.12 + (pull ? 0.3 * force : 0);
      this.tension += (cible / tol - this.tension) * Math.min(1, dt * 2.6);
      if (this.reel) this.prog += dt * 0.16 * rap * (pull ? 0.3 : 1) / (0.7 + f.kg / 60); else this.prog -= dt * 0.045 * (0.6 + force);
      if (this.tension >= 1) { this.perdre("La ligne a cassé ! Lâche quand il tire."); return; }
      if (this.prog <= 0) { this.perdre("Le poisson s'est décroché."); return; }
      if (this.prog >= 1) this.attraper(f);
    } else if (this.phase === "bilan" && this.tp > 1.4) { this.nouveauLancer(); this.hud(); }
    if (this.t >= this.duree) this.finir();
  }
  attraper(f: { e: Espece; kg: number }) {
    this.kgTotal += f.kg; this.prises++; this.max = Math.max(this.max, f.kg); if (f.e.id === "thon") this.thon++;
    this.c.kw.ev(f.kg >= 20 ? "pepite" : "bonne", this.L * 0.4, this.H * 0.4, { points: f.kg * 10 }); this.c.kw.joue("vague", this.L * 0.35, this.H * 0.55, { intensite: 0.6 }); this.c.sons.bon();
    this.note = `${f.e.nom}, ${f.kg} kg !`; this.noteT = 1.8; this.c.fx.texte(`+${f.kg} kg`, this.L * 0.4, this.H * 0.3, "#ffe066", 28); if (f.kg >= 30) this.c.kw.comboMax(this.L * 0.4, this.H * 0.28, "OTÉ !");
    this.phase = "bilan"; this.tp = 0; this.score = Math.round(this.kgTotal * 10); this.hud();
  }
  finir() {
    this.fini = true; const kg = Math.round(this.kgTotal), ok = kg >= this.cible, e = !ok ? 0 : etoiles3(kg, [this.cible, Math.round(this.cible * 1.4), Math.round(this.cible * 1.9)]);
    B.gagner(kg * 2); const b = P.bilan(kg * 10, { gros: this.max, prises: this.prises, kg, thon: this.thon }, this.c.rnd);
    this.c.fin({ gagne: ok, score: kg * 10, etoiles: e, lignes: [`${this.prises} poisson${this.prises > 1 ? "s" : ""}, ${kg} kg ramenés`, `Vente : +${kg * 2} 🪙 (caisse : ${B.pieces()} 🪙)`, ...(ok ? [] : [`Il fallait ${this.cible} kg : ferre vite et ramène par à-coups.`]), ...b.lignes], savoir: b.savoir });
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this, mer = H * 0.45, t = this.t;
    const g = ctx.createLinearGradient(0, 0, 0, mer); g.addColorStop(0, "#7ec8f0"); g.addColorStop(1, "#d8f0ff"); ctx.fillStyle = g; ctx.fillRect(0, 0, L, mer);
    ctx.fillStyle = "#ffe9a0"; ctx.beginPath(); ctx.arc(L * 0.82, H * 0.14, Math.min(34, H * 0.08), 0, 7); ctx.fill();
    const eg = ctx.createLinearGradient(0, mer, 0, H); eg.addColorStop(0, "#2a9ad0"); eg.addColorStop(1, "#0a3a6a"); ctx.fillStyle = eg; ctx.fillRect(0, mer, L, H - mer);
    ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 2; for (let i = 0; i < 7; i++) { ctx.beginPath(); for (let x = 0; x <= L; x += 14) ctx.lineTo(x, mer + i * 2 + Math.sin(x * 0.04 + t * 1.5 + i) * 3); ctx.stroke(); }
    const bx = L * 0.2, by = mer - 4 + Math.sin(t * 1.6) * 3;
    // bateau
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(bx - 70, by - 20); ctx.lineTo(bx + 70, by - 20); ctx.lineTo(bx + 50, by + 18); ctx.lineTo(bx - 50, by + 18); ctx.closePath(); ctx.fill(); ctx.fillStyle = "#e84a3a"; ctx.fillRect(bx - 66, by - 8, 132, 6);
    ctx.fillStyle = "#c8d8e0"; ctx.fillRect(bx - 18, by - 52, 36, 32); ctx.fillStyle = "#5ab4e8"; ctx.fillRect(bx - 12, by - 46, 24, 14);
    const tx = bx + 52, ty = by - 22, cx = L * 0.55, cy = mer + H * 0.1 + Math.sin(this.bouchon * 2) * 3;
    ctx.strokeStyle = "#3a2a1a"; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(tx - 6, ty + 6); ctx.lineTo(tx + 52, ty - 56); ctx.stroke();
    const ex = tx + 52, ey = ty - 56, dx = this.phase === "combat" && this.fish ? L * (0.28 + 0.4 * (1 - this.prog)) + bx : cx, dy = this.phase === "combat" ? mer + H * 0.18 + Math.sin(t * (4 + (this.tire > 0 ? 8 : 0))) * (this.tire > 0 ? 14 : 5) : cy;
    ctx.strokeStyle = this.tension > 0.85 ? "#ff5a3a" : "rgba(255,255,255,0.85)"; ctx.lineWidth = this.tension > 0.85 ? 3 : 1.5; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.quadraticCurveTo((ex + dx) / 2, ey + (dy - ey) * (0.35 + (1 - this.tension) * 0.3), dx, dy); ctx.stroke();
    if (this.phase !== "combat") { ctx.fillStyle = "#e84a3a"; ctx.beginPath(); ctx.arc(dx, mer + 2 + (this.phase === "touche" ? 10 + Math.sin(t * 30) * 4 : 0), 7, 0, 7); ctx.fill(); ctx.fillStyle = "#fff"; ctx.fillRect(dx - 7, mer - 3 + (this.phase === "touche" ? 10 : 0), 14, 4); if (this.phase === "touche") { texteContour(ctx, "!", dx, mer - 34, 32, "#ffd23f"); } }
    if (this.fish && (this.phase === "combat" || this.phase === "touche")) this.poisson(ctx, dx + 18, dy + 8, this.fish.e, this.phase === "combat" ? 0.7 + this.fish.kg / 80 : 0.6, Math.sin(t * 8) * 0.12 + (this.tire > 0 ? Math.sin(t * 40) * 0.25 : 0));
    if (this.phase === "combat") {
      // jauge de tension à droite, avec la zone sûre
      const gx = L - 38, gy = H * 0.12, gh = H * 0.5; ctx.fillStyle = "rgba(0,0,0,0.4)"; arrondi(ctx, gx, gy, 18, gh, 9); ctx.fill(); ctx.fillStyle = "rgba(60,200,100,0.55)"; ctx.fillRect(gx + 2, gy + gh * 0.2, 14, gh * 0.45);
      ctx.fillStyle = this.tension > 0.85 ? "#e84a3a" : this.tension > 0.65 ? "#ffd23f" : "#4acf70"; const hh = gh * borne(this.tension, 0, 1); arrondi(ctx, gx + 2, gy + gh - hh, 14, Math.max(6, hh), 6); ctx.fill(); texteContour(ctx, "ligne", gx + 9, gy - 12, 12, "#fff");
      // progression : distance du poisson
      const pw = Math.min(220, L * 0.5), px = (L - pw) / 2, py = H - 30; ctx.fillStyle = "rgba(0,0,0,0.4)"; arrondi(ctx, px, py, pw, 12, 6); ctx.fill(); ctx.fillStyle = "#ffd23f"; arrondi(ctx, px, py, Math.max(8, pw * borne(this.prog, 0, 1)), 12, 6); ctx.fill(); texteContour(ctx, this.tire > 0 ? "Il tire ! Lâche !" : "Appuie pour ramener", L / 2, py - 14, 15, this.tire > 0 ? "#ffd0c0" : "#fff");
    }
    if (this.noteT > 0) texteContour(ctx, this.note, L / 2, H * 0.22, Math.min(22, L / 16), "#fff6b0");
    if (this.t < 7) { ctx.save(); ctx.globalAlpha = Math.min(1, 7 - this.t); consigne(ctx, "Attends la touche, touche quand ça mord, puis appuie pour ramener", L / 2, Math.max(140, H * 0.2), Math.min(16, L / 26), L - 70); ctx.restore(); }
  }
  poisson(ctx: CanvasRenderingContext2D, x: number, y: number, e: Espece, s: number, rot: number) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.fillStyle = e.coul;
    ctx.beginPath(); ctx.ellipse(0, 0, 34, 14, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(50, -14); ctx.lineTo(50, 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.beginPath(); ctx.ellipse(-4, 5, 24, 5, 0, 0, 7); ctx.fill();
    if (e.id === "espadon") { ctx.fillStyle = "#4a5a7a"; ctx.beginPath(); ctx.moveTo(-34, -2); ctx.lineTo(-74, 0); ctx.lineTo(-34, 3); ctx.fill(); }
    ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(-22, -3, 3, 0, 7); ctx.fill(); ctx.restore();
  }
}

const def: DefJeu = {
  id: "peche-au-gros",
  titre: "Pêche au gros",
  accroche: "Ferre, ramène, améliore ta canne et ton bateau.",
  regles: ["Attends que le bouchon s'enfonce, puis touche pour ferrer.", "Reste appuyé pour ramener le poisson.", "Lâche quand il tire : si la ligne est trop tendue, elle casse."],
  modes: {
    trankil: ["Touche quand le bouchon s'enfonce.", "Reste appuyé pour ramener, lâche quand il tire.", "Le temps est long : prends ton temps."],
    probleme: ["Touche vite quand le bouchon s'enfonce.", "Les poissons tirent plus fort.", "Gagne des pièces pour améliorer ton équipement."],
  },
  themeFx: "lagon",
  niveaux: 12,
  theme: THEMES.lagon,
  creer: (c, n) => new Peche(c, n),
  progression: { ...P.progression, monnaie: () => B.monnaie(), boutique: () => B.boutique(), acheter: (id) => B.acheter(id) },
};
export default def;
