// Ti Train lontan : poser les rails le long de la côte. On fait glisser le doigt depuis le dépôt pour tracer la voie,
// on passe par les gares dans l'ordre (1, 2, 3…), sans traverser la mer, les rochers ni sa propre voie. Moins de rails = plus d'étoiles.
import { type Contexte, type DefJeu, type Jeu, THEMES, texteContour, arrondi } from "../commun/moteur2d";
import { creerProgression, bouton, dedans, emoji, consigne, graine, HAUT, type Zone } from "../commun/action-pei";

const FAITS = [
  { titre: "Le petit train de La Réunion", texte: "Le chemin de fer de La Réunion a fonctionné de 1882 à 1963 environ, sur plus de cent kilomètres le long de la côte. Les habitants l'appelaient le petit train." },
  { titre: "Canne et voyageurs", texte: "Le petit train transportait la canne à sucre vers les usines, mais aussi des voyageurs, du courrier et des marchandises d'un bout à l'autre de l'île." },
  { titre: "Une voie étroite", texte: "La voie ferrée de l'île était étroite, ce qui permettait de suivre les virages de la côte et de traverser ravines et falaises." },
  { titre: "Les ravines à franchir", texte: "Pour construire la ligne, il a fallu franchir de nombreuses ravines par des ponts et creuser des tunnels dans les falaises, notamment sur la côte nord-ouest." },
  { titre: "Des traces dans le paysage", texte: "Des traces de l'ancien tracé et quelques anciens bâtiments de gare subsistent encore à plusieurs endroits de l'île." },
  { titre: "La route a remplacé le rail", texte: "À partir des années 1960, la route et la voiture ont pris le relais. La fermeture de la ligne a marqué la fin d'une époque pour l'île." },
];
const DEFIS = [
  { txt: "Réussis 3 niveaux", cle: "niveaux", cible: 3 },
  { txt: "Gagne un niveau avec 3 étoiles", cle: "parfait", cible: 1 },
  { txt: "Passe par 5 gares dans un niveau", cle: "gares", cible: 5 },
  { txt: "Réussis un niveau en moins de 20 rails", cle: "court", cible: 1 },
];
const P = creerProgression("ti-train-lontan", "Carnet du petit train", DEFIS, FAITS, "🚂");

type Gen = { w: number; h: number; cases: number[]; stations: number[]; chemin: number[] };  // cases : 0 libre, 1 mer, 2 rocher
const dims = (n: number): [number, number, number] => (n <= 3 ? [5, 5, 2] : n <= 7 ? [6, 5, 3] : n <= 12 ? [6, 6, 4] : n <= 16 ? [7, 6, 4] : [7, 7, 5]);
function generer(n: number): Gen {
  const [w, h, ns] = dims(n), r = graine(7000 + n * 31), voisins = (i: number) => { const x = i % w, y = Math.floor(i / w), o: number[] = []; if (x > 0) o.push(i - 1); if (x < w - 1) o.push(i + 1); if (y > 0) o.push(i - w); if (y < h - 1) o.push(i + w); return o; };
  const cible = Math.round(w * h * (0.45 + Math.min(0.15, n * 0.006)));
  for (let essai = 0; essai < 400; essai++) {
    let cur = Math.floor(r() * w * h); const ch = [cur], vu = new Set(ch);
    for (let k = 0; k < cible * 6 && ch.length < cible; k++) { const o = voisins(cur).filter((v) => !vu.has(v)); if (!o.length) break; cur = o[Math.floor(r() * o.length)]; ch.push(cur); vu.add(cur); }
    if (ch.length < Math.max(ns + 3, cible - 2)) continue;
    const cases = Array(w * h).fill(0).map((_, i) => (vu.has(i) ? 0 : r() < 0.62 ? 1 : 2));
    const st: number[] = [ch[0]]; for (let k = 1; k < ns - 1; k++) st.push(ch[Math.round((k * (ch.length - 1)) / (ns - 1))]); st.push(ch[ch.length - 1]);
    return { w, h, cases, stations: st, chemin: ch };
  }
  const ch = Array.from({ length: w }, (_, i) => i); return { w, h, cases: Array(w * h).fill(0).map((_, i) => (i < w ? 0 : 1)), stations: [0, w - 1], chemin: ch };
}

class Train implements Jeu {
  L: number; H: number; g: Gen; chemin: number[]; tuile = 50; ox = 0; oy = 0; appui = false; fini = false; arrive = -1; essais = 0; zEffacer: Zone = { x: 0, y: 0, w: 0, h: 0 }; dernier: { x: number; y: number } | null = null; t = 0; par: number; t0 = 0;
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H; this.g = generer(niveau); this.chemin = [this.g.stations[0]]; this.par = this.g.chemin.length - 1; this.disposer(); this.hud();
  }
  disposer() { const g = this.g; const hautG = HAUT + 40, dispo = this.H - hautG - 66; this.tuile = Math.max(24, Math.min((this.L - 40) / g.w, dispo / g.h, 82)); this.ox = (this.L - this.tuile * g.w) / 2; this.oy = hautG + Math.max(0, (dispo - this.tuile * g.h) / 2); const bw = Math.min(150, this.L * 0.4); this.zEffacer = { x: (this.L - bw) / 2, y: this.H - 52, w: bw, h: 38 }; }
  prochaine() { const n = this.chemin.filter((i) => this.g.stations.includes(i)).length; return this.g.stations[Math.min(n, this.g.stations.length - 1)]; }
  hud() { const n = this.chemin.filter((i) => this.g.stations.includes(i)).length; this.c.hud({ score: this.chemin.length - 1, objectif: `gare ${Math.min(n, this.g.stations.length)}/${this.g.stations.length} · objectif ${this.par} rails`, info: this.arrive >= 0 ? "En route !" : "Trace la voie du doigt" }); }
  redim(L: number, H: number) { this.L = L; this.H = H; this.disposer(); }
  cell(x: number, y: number) { const i = Math.floor((x - this.ox) / this.tuile), j = Math.floor((y - this.oy) / this.tuile); return i < 0 || j < 0 || i >= this.g.w || j >= this.g.h ? -1 : j * this.g.w + i; }
  down(x: number, y: number) {
    if (this.fini || this.arrive >= 0) return;
    if (dedans(this.zEffacer, x, y)) { this.chemin = [this.g.stations[0]]; this.c.sons.pop(2); this.hud(); return; }
    const k = this.cell(x, y); if (k < 0) return;
    if (this.chemin.includes(k)) { this.chemin.length = this.chemin.indexOf(k) + 1; this.appui = true; this.dernier = { x, y }; this.c.sons.tic(); this.hud(); }
  }
  move(x: number, y: number) {
    if (!this.appui || this.fini || this.arrive >= 0) return;
    const d = this.dernier || { x, y }, n = Math.max(1, Math.ceil(Math.hypot(x - d.x, y - d.y) / (this.tuile * 0.3)));
    for (let s = 1; s <= n; s++) this.pas(d.x + ((x - d.x) * s) / n, d.y + ((y - d.y) * s) / n);
    this.dernier = { x, y };
  }
  up() { this.appui = false; }
  pas(x: number, y: number) {
    const k = this.cell(x, y), fin = this.chemin[this.chemin.length - 1]; if (k < 0 || k === fin) return;
    const idx = this.chemin.indexOf(k); if (idx >= 0) { this.chemin.length = idx + 1; this.hud(); return; }
    const w = this.g.w, a = Math.abs((k % w) - (fin % w)), b = Math.abs(Math.floor(k / w) - Math.floor(fin / w)); if (a + b !== 1) return;
    if (this.g.cases[k] !== 0) { this.refuser(k); return; }
    if (this.g.stations.includes(k) && k !== this.prochaine()) { this.refuser(k, "Pas dans cet ordre !"); return; }
    this.chemin.push(k); const cx = this.ox + ((k % w) + 0.5) * this.tuile, cy = this.oy + (Math.floor(k / w) + 0.5) * this.tuile; this.c.sons.pop(Math.min(8, this.chemin.length % 9)); this.c.kw.joue("poussiere", cx, cy, { intensite: 0.15 });
    if (this.g.stations.includes(k)) { this.c.kw.ev("trouve", cx, cy, { points: 0 }); this.c.fx.texte(`Gare ${this.g.stations.indexOf(k) + 1} !`, cx, cy - this.tuile * 0.6, "#ffe066", 20); this.c.kw.joue("etoiles", cx, cy, { intensite: 0.4 }); }
    this.hud(); if (k === this.g.stations[this.g.stations.length - 1]) this.gagner();
  }
  refuser(k: number, msg = "") {
    const w = this.g.w, cx = this.ox + ((k % w) + 0.5) * this.tuile, cy = this.oy + (Math.floor(k / w) + 0.5) * this.tuile; if (this.t - this.t0 < 0.4) return; this.t0 = this.t;
    this.c.sons.tic(); this.c.fx.secouer(0.08); if (msg) this.c.fx.texte(msg, cx, cy - this.tuile * 0.5, "#ffd0c0", 16);
  }
  gagner() { this.arrive = 0; this.c.sons.bon(); this.c.kw.ev("victoire", this.L / 2, this.H / 2); }
  terminer() {
    this.fini = true; const rails = this.chemin.length - 1, e = rails <= this.par ? 3 : rails <= this.par + 3 ? 2 : 1, sc = Math.max(10, 1000 - Math.max(0, rails - this.par) * 40 + this.g.stations.length * 50);
    const b = P.bilan(sc, { niveaux: 1, parfait: e === 3 ? 1 : 0, gares: this.g.stations.length, court: rails < 20 ? 1 : 0 }, this.c.rnd);
    this.c.fin({ gagne: true, score: sc, etoiles: e, lignes: [`${rails} rails posés (objectif ${this.par})`, e === 3 ? "Une voie parfaite !" : `Encore ${rails - this.par} rail${rails - this.par > 1 ? "s" : ""} de moins pour 3 étoiles.`, ...b.lignes], savoir: b.savoir });
  }
  maj(dt: number) {
    this.t += dt;
    if (this.arrive >= 0 && !this.fini) { this.arrive += dt * 5; if (this.arrive >= this.chemin.length + 1) this.terminer(); }
  }
  centre(k: number) { const w = this.g.w; return { x: this.ox + ((k % w) + 0.5) * this.tuile, y: this.oy + (Math.floor(k / w) + 0.5) * this.tuile }; }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this, g = this.g, t = this.tuile;
    const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#a8e0f0"); bg.addColorStop(1, "#78b8e0"); ctx.fillStyle = bg; ctx.fillRect(0, 0, L, H);
    for (let k = 0; k < g.cases.length; k++) {
      const x = this.ox + (k % g.w) * t, y = this.oy + Math.floor(k / g.w) * t, c = g.cases[k];
      ctx.fillStyle = c === 1 ? "#3a9ad0" : "#9ad07a"; arrondi(ctx, x + 1, y + 1, t - 2, t - 2, 8); ctx.fill();
      if (c === 1) { ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 2; i++) { const yy = y + t * (0.4 + i * 0.25); ctx.moveTo(x + t * 0.2, yy); ctx.quadraticCurveTo(x + t * 0.35, yy - 6, x + t * 0.5, yy); ctx.quadraticCurveTo(x + t * 0.65, yy + 6, x + t * 0.8, yy); } ctx.stroke(); }
      else if (c === 2) emoji(ctx, (k % 3 === 0 ? "⛰️" : "🪨"), x + t / 2, y + t / 2, t * 0.6);
    }
    // voie
    if (this.chemin.length > 1) {
      ctx.lineCap = "round"; ctx.lineJoin = "round"; const pts = this.chemin.map((k) => this.centre(k));
      ctx.strokeStyle = "#7a5230"; ctx.lineWidth = t * 0.5; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke();
      ctx.strokeStyle = "#c8c8c8"; ctx.lineWidth = t * 0.2; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke();
      ctx.strokeStyle = "#7a5230"; ctx.lineWidth = t * 0.07; ctx.setLineDash([t * 0.12, t * 0.12]); ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke(); ctx.setLineDash([]);
    }
    const proch = this.prochaine();
    g.stations.forEach((k, i) => { const c = this.centre(k), vue = this.chemin.includes(k), p = k === proch ? 1 + Math.sin(this.t * 6) * 0.08 : 1; ctx.save(); ctx.translate(c.x, c.y); ctx.scale(p, p); ctx.fillStyle = i === 0 ? "#3a7ae0" : vue ? "#4acf70" : "#e84a3a"; ctx.beginPath(); ctx.arc(0, 0, t * 0.36, 0, 7); ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); texteContour(ctx, i === 0 ? "D" : String(i + 1), c.x, c.y + 1, Math.min(22, t * 0.4), "#fff"); });
    if (this.arrive >= 0) { const i = Math.min(this.chemin.length - 1, Math.floor(this.arrive)), p = this.centre(this.chemin[i]), q = this.centre(this.chemin[Math.min(this.chemin.length - 1, i + 1)]), f = this.arrive - Math.floor(this.arrive); emoji(ctx, "🚂", p.x + (q.x - p.x) * f, p.y + (q.y - p.y) * f - 4, t * 0.8); }
    bouton(ctx, this.zEffacer, "↺ Tout effacer", { fond: "#ffe08a", taille: 15 });
    const aide = this.essais === 0 && this.t < 8;
    if (!aide) texteContour(ctx, `Rails : ${this.chemin.length - 1}`, L / 2, this.oy - 16, 15, "#fff");
    if (aide) { ctx.save(); ctx.globalAlpha = Math.min(1, 8 - this.t); { const cote = L > this.H * 1.25 && this.ox > 150; if (cote) consigne(ctx, "Glisse depuis D jusqu'à la gare 2, 3… dans l'ordre", this.ox / 2, this.oy + this.tuile * this.g.h / 2 - 20, 15, this.ox - 40); else consigne(ctx, "Glisse depuis D jusqu'à la gare 2, 3… dans l'ordre", L / 2, this.oy - 30, Math.min(15, L / 26), L - 70); } ctx.restore(); }
  }
}

const def: DefJeu = {
  id: "ti-train-lontan",
  titre: "Ti Train lontan",
  accroche: "Pose les rails et relie les gares du petit train, dans l'ordre.",
  regles: ["Glisse ton doigt depuis le dépôt D pour poser les rails.", "Passe par les gares dans l'ordre : 2, 3, 4…", "Évite la mer et les rochers, et ne croise pas ta voie."],
  modes: {
    trankil: ["Glisse ton doigt depuis le dépôt D pour poser les rails.", "Passe par les gares dans l'ordre.", "Tu peux effacer et recommencer autant que tu veux."],
    probleme: ["Glisse ton doigt depuis le dépôt D pour poser les rails.", "Passe par les gares dans l'ordre.", "Moins de rails que l'objectif : 3 étoiles."],
  },
  themeFx: "lontan",
  niveaux: 20,
  theme: THEMES.lagon,
  creer: (c, n) => new Train(c, n),
  progression: P.progression,
};
export default def;
