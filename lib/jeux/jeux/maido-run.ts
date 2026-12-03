// Maïdo Run : course sans fin sur les sentiers du Maïdo. On change de voie d'un toucher, on évite les rochers
// et les tec-tec, on ramasse les fleurs jaunes. La brume des Hauts descend de temps en temps : fleurs doublées.
import { type Contexte, type DefJeu, type Jeu, THEMES, texteContour } from "../commun/moteur2d";
import { creerProgression, etoiles3, emoji, consigne, montagnes, borne } from "../commun/action-pei";

const FAITS = [
  { titre: "Le belvédère du Maïdo", texte: "Le Maïdo domine le cirque de Mafate, à environ 2 200 mètres d'altitude. Par temps clair, on y voit les remparts et les îlets en contrebas." },
  { titre: "Le cirque de Mafate", texte: "On ne peut rejoindre Mafate qu'à pied ou en hélicoptère : aucune route n'y entre. Les habitants y marchent sur les sentiers, comme ceux de la course." },
  { titre: "Le tec-tec", texte: "Le tec-tec, ou traquet de La Réunion, est un petit oiseau que l'on ne trouve que sur l'île. On le croise surtout dans les Hauts, sur les rochers et les sentiers." },
  { titre: "La brume des Hauts", texte: "Dans les Hauts, les nuages montent souvent l'après-midi et enveloppent les sentiers. Mieux vaut partir tôt le matin, quand le ciel est dégagé." },
  { titre: "Le Piton des Neiges", texte: "Avec ses 3 070 mètres, le Piton des Neiges est le point culminant de l'île. C'est un volcan éteint, très ancien." },
  { titre: "Les sentiers de l'île", texte: "La Réunion compte des centaines de kilomètres de sentiers balisés. Le GR R2 traverse l'île du nord au sud." },
];
const DEFIS = [
  { txt: "Ramasse 12 fleurs jaunes", cle: "fleurs", cible: 12 },
  { txt: "Cours 400 mètres", cle: "metres", cible: 400 },
  { txt: "Évite 15 rochers", cle: "rochers", cible: 15 },
  { txt: "Fais 8 fleurs d'affilée", cle: "serie", cible: 8 },
  { txt: "Ramasse 8 fleurs dans la brume", cle: "brume", cible: 8 },
];
const P = creerProgression("maido-run", "Carnet du Maïdo", DEFIS, FAITS, "⛰️");

type Ent = { type: "roche" | "tectec" | "fleur"; voie: number; y: number; x?: number; ph: number; pris?: boolean; passe?: boolean };

class Maido implements Jeu {
  L: number; H: number; pb: boolean;
  t = 0; vit = 0; dist = 0; fleurs = 0; serie = 0; serieMax = 0; rochers = 0; brumeFleurs = 0; score = 0;
  voie = 1; px = 0; coeurs: number; choc = 0; fini = false;
  ents: Ent[] = []; reste = 0; defile = 0;
  brume = 0; brumeDans: number; brumeAlpha = 0;
  appui = 0;
  constructor(private c: Contexte, _n: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme";
    this.coeurs = this.pb ? 3 : 5; this.vit = this.pb ? 300 : 240; this.brumeDans = this.pb ? 12 : 20; this.reste = 200;
    this.px = this.xVoie(1); this.hud();
  }
  larg() { return Math.min(this.L / 3.3, 150); }
  xVoie(i: number) { return this.L / 2 + (i - 1) * this.larg(); }
  hud() { this.c.hud({ score: this.score, objectif: `${Math.floor(this.dist)} m`, info: "🧡".repeat(this.coeurs) + "🤍".repeat(Math.max(0, (this.pb ? 3 : 5) - this.coeurs)) + (this.brume > 0 ? " · brume : fleurs ×2" : "") }); }
  redim(L: number, H: number) { this.L = L; this.H = H; }
  down(x: number) {
    if (this.fini) return;
    this.voie = borne(this.voie + (x < this.L / 2 ? -1 : 1), 0, 2); this.c.sons.swoosh(); this.appui = 0.15;
    this.c.kw.joue("poussiere", this.px, this.H * 0.82, { intensite: 0.3 });
  }
  apparait() {
    const libre = Math.floor(this.c.rnd() * 3), r = this.c.rnd();
    for (let v = 0; v < 3; v++) {
      if (v === libre) { if (this.c.rnd() < 0.5) this.ents.push({ type: "fleur", voie: v, y: -50, ph: 0 }); continue; }
      if (this.c.rnd() < (this.pb ? 0.75 : 0.55)) this.ents.push({ type: r < 0.25 + (this.pb ? 0.1 : 0) && this.t > 8 ? "tectec" : "roche", voie: v, y: -50, ph: this.c.rnd() * 6, x: this.xVoie(v) });
    }
    this.reste = Math.max(150, 280 - this.t * 2.2);
  }
  fin() {
    if (this.fini) return; this.fini = true;
    const sc = this.score, e = etoiles3(sc, [250, 600, 1100]);
    const b = P.bilan(sc, { fleurs: this.fleurs, metres: this.dist, rochers: this.rochers, serie: this.serieMax, brume: this.brumeFleurs }, this.c.rnd);
    this.c.fin({ gagne: e > 0, score: sc, etoiles: e, lignes: [`${Math.floor(this.dist)} m parcourus, ${this.fleurs} fleurs`, ...(e === 0 ? ["Le sentier est long : retente, tu iras plus loin !"] : []), ...b.lignes], savoir: b.savoir });
  }
  maj(dt: number) {
    if (this.fini) return;
    this.t += dt; this.vit = Math.min(this.pb ? 620 : 470, this.vit + dt * (this.pb ? 7 : 4.5));
    const d = this.vit * dt; this.dist += d / 50; this.defile = (this.defile + d) % 80;
    this.px += (this.xVoie(this.voie) - this.px) * Math.min(1, dt * 14); this.appui = Math.max(0, this.appui - dt); this.choc = Math.max(0, this.choc - dt);
    this.reste -= d; if (this.reste <= 0) this.apparait();
    // la brume descend, puis se lève
    if (this.brume > 0) { this.brume -= dt; this.brumeAlpha = Math.min(0.62, this.brumeAlpha + dt * 0.6); if (this.brume <= 0) { this.brumeAlpha = 0; this.hud(); } }
    else { this.brumeAlpha = Math.max(0, this.brumeAlpha - dt * 0.8); if ((this.brumeDans -= dt) <= 0) { this.brumeDans = (this.pb ? 14 : 24) + this.c.rnd() * 6; this.brume = 6; this.c.kw.joue("brumePei", this.L / 2, this.H * 0.4, { intensite: 0.8 }); this.c.fx.texte("La brume descend : fleurs ×2", this.L / 2, this.H * 0.2, "#EAF2F5", 20); this.hud(); } }
    const py = this.H * 0.8, rp = this.larg() * 0.24;
    for (const e of this.ents) {
      e.y += d;
      if (e.type === "tectec") e.x = this.xVoie(e.voie) + Math.sin(e.y / 70 + e.ph) * this.larg() * 0.4;
      const ex = e.type === "tectec" ? e.x! : e.type === "roche" ? e.x! : this.xVoie(e.voie);
      if (e.type !== "roche" && e.type !== "tectec") { if (!e.pris && Math.abs(e.y - py) < 40 && Math.abs(ex - this.px) < this.larg() * 0.38) this.prendre(e, ex, py); continue; }
      if (!e.pris && Math.abs(e.y - py) < 34 && Math.abs(ex - this.px) < rp + this.larg() * 0.2 && this.choc <= 0) this.heurter(e, ex, py);
      if (!e.passe && e.y > py + 50 && !e.pris) { e.passe = true; if (e.type === "roche") { this.rochers++; } }
    }
    this.ents = this.ents.filter((e) => e.y < this.H + 80 && !e.pris);
    this.score = Math.floor(this.dist) + this.fleurs * 10; this.hud();
  }
  prendre(e: Ent, x: number, y: number) {
    e.pris = true; this.serie++; this.serieMax = Math.max(this.serieMax, this.serie); this.fleurs++;
    const dans = this.brumeAlpha > 0.2; if (dans) this.brumeFleurs++;
    const g = 10 * (dans ? 2 : 1); this.c.kw.ev("bonne", x, y, { points: g }); this.c.sons.pop(Math.min(this.serie, 8));
    this.c.kw.joue("petales", x, y, { intensite: 0.4 }); this.c.fx.texte(`+${g}`, x, y - 30, "#ffe066", 22);
    if (this.serie === 8) this.c.kw.comboMax(x, y - 20, "OTÉ !");
  }
  heurter(e: Ent, x: number, y: number) {
    e.pris = true; this.coeurs--; this.serie = 0; this.choc = 0.9; this.vit = Math.max(220, this.vit * 0.82);
    this.c.kw.ev("erreur", x, y, { grave: true }); this.c.fx.secouer(0.3); this.c.sons.mauvais();
    this.c.kw.onoma(e.type === "tectec" ? "TEC !" : "PAF !", x, y - 30, 0.6);
    this.c.fx.texte(this.coeurs > 0 ? "Aïe, courage !" : "Le sentier est fini…", x, y - 60, "#ffd0c0", 22);
    if (this.coeurs <= 0) this.fin();
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this, lw = this.larg();
    // ciel de montagne et crêtes lointaines
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#bfe3ee"); g.addColorStop(0.5, "#cfe9d0"); g.addColorStop(1, "#6a9a52"); ctx.fillStyle = g; ctx.fillRect(0, 0, L, H);
    montagnes(ctx, L, H * 0.34, H * 0.12, "rgba(110,150,170,0.55)", 1, this.t * 6, 5); montagnes(ctx, L, H * 0.42, H * 0.1, "rgba(70,120,100,0.7)", 3, this.t * 14, 7);
    // sentier : terre rouge entre deux bandes d'herbe
    ctx.fillStyle = "#4f8a3c"; ctx.fillRect(0, H * 0.38, L, H);
    const w = lw * 3.2; ctx.fillStyle = "#b5714a"; ctx.fillRect(L / 2 - w / 2, H * 0.38, w, H);
    ctx.fillStyle = "rgba(60,30,10,0.25)"; ctx.fillRect(L / 2 - w / 2, H * 0.38, 4, H); ctx.fillRect(L / 2 + w / 2 - 4, H * 0.38, 4, H);
    ctx.strokeStyle = "rgba(255,240,210,0.5)"; ctx.lineWidth = 3; ctx.setLineDash([22, 26]); ctx.lineDashOffset = -this.defile * 0.6;
    for (const v of [-0.5, 0.5]) { ctx.beginPath(); ctx.moveTo(L / 2 + v * lw, H * 0.38); ctx.lineTo(L / 2 + v * lw, H); ctx.stroke(); }
    ctx.setLineDash([]);
    // touffes qui défilent sur les bords
    for (let i = 0; i < 9; i++) { const y = ((i * 90 + this.defile * 3) % (H * 0.7)) + H * 0.34, k = (y - H * 0.34) / (H * 0.66); emoji(ctx, "🌿", L / 2 - w / 2 - 14, y, 14 + 26 * k); emoji(ctx, "🌿", L / 2 + w / 2 + 14, y, 14 + 26 * k); }
    // objets
    for (const e of this.ents) {
      const k = 0.5 + 0.5 * borne((e.y - H * 0.38) / (H * 0.5), 0, 1);
      const x = e.type === "fleur" ? this.xVoie(e.voie) : e.x!;
      if (e.type === "fleur") { ctx.save(); ctx.shadowColor = "#ffe066"; ctx.shadowBlur = 14; emoji(ctx, "🌼", x, e.y, 38 * k); ctx.restore(); }
      else if (e.type === "roche") { ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.ellipse(x, e.y + 18 * k, 34 * k, 10 * k, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#6c6660"; ctx.beginPath(); ctx.ellipse(x, e.y, 32 * k, 24 * k, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#8b857d"; ctx.beginPath(); ctx.ellipse(x - 8 * k, e.y - 8 * k, 16 * k, 10 * k, 0, 0, 7); ctx.fill(); }
      else { ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.beginPath(); ctx.ellipse(x, e.y + 26 * k, 18 * k, 6 * k, 0, 0, 7); ctx.fill(); this.tecTec(ctx, x, e.y - 8 * k, k); }
    }
    // coureur
    const py = H * 0.8, bob = Math.sin(this.t * 14) * 3, clig = this.choc > 0 && Math.floor(this.t * 14) % 2 === 0;
    ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.ellipse(this.px, py + 30, 22, 7, 0, 0, 7); ctx.fill();
    if (!clig) { emoji(ctx, "🏃", this.px, py + bob, 52, 0); }
    // brume
    if (this.brumeAlpha > 0.01) { const f = ctx.createRadialGradient(this.px, py, 70, this.px, py, Math.max(L, H) * 0.7); f.addColorStop(0, "rgba(234,242,245,0)"); f.addColorStop(0.35, `rgba(234,242,245,${this.brumeAlpha * 0.8})`); f.addColorStop(1, `rgba(234,242,245,${this.brumeAlpha + 0.3})`); ctx.fillStyle = f; ctx.fillRect(0, 0, L, H); }
    if (this.t < 5) { ctx.save(); ctx.globalAlpha = Math.min(1, 5 - this.t); consigne(ctx, "Touche à gauche ou à droite pour changer de voie", L / 2, Math.max(140, H * 0.2), Math.min(17, L / 22), L - 70); ctx.restore(); }
    if (this.serie >= 3) texteContour(ctx, `Série ×${this.serie}`, L / 2, H * 0.93, 18, "#ffe066");
  }
  tecTec(ctx: CanvasRenderingContext2D, x: number, y: number, k: number) {
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k); const ail = Math.sin(this.t * 22) * 8;
    ctx.fillStyle = "#4a3a30"; ctx.beginPath(); ctx.ellipse(0, 0, 16, 11, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#e8803a"; ctx.beginPath(); ctx.ellipse(2, 5, 11, 7, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#2a2018"; ctx.beginPath(); ctx.arc(11, -8, 8, 0, 7); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(13, -9, 2.2, 0, 7); ctx.fill();
    ctx.fillStyle = "#222"; ctx.beginPath(); ctx.moveTo(18, -8); ctx.lineTo(25, -6); ctx.lineTo(18, -4); ctx.fill();
    ctx.fillStyle = "#3a2c24"; ctx.beginPath(); ctx.ellipse(-4, -6 - ail * 0.4, 14, 6, -0.5, 0, 7); ctx.fill();
    ctx.restore();
    texteContour(ctx, "!", x, y - 30 * k, 16 * k, "#ffd23f");
  }
}

const def: DefJeu = {
  id: "maido-run",
  titre: "Maïdo Run",
  accroche: "Cours sur les sentiers du Maïdo, évite les rochers et les tec-tec.",
  regles: ["Touche à gauche ou à droite pour changer de voie.", "Évite les rochers et les tec-tec.", "Ramasse les fleurs jaunes : elles valent double dans la brume."],
  modes: {
    trankil: ["Touche à gauche ou à droite pour changer de voie.", "Cinq cœurs et une course tranquille.", "Ramasse les fleurs jaunes pour battre ton record."],
    probleme: ["Touche à gauche ou à droite pour changer de voie.", "Trois cœurs, et ça accélère vite.", "Dans la brume, les fleurs valent double."],
  },
  themeFx: "reunion",
  niveaux: 0,
  theme: THEMES.jardin,
  creer: (c, n) => new Maido(c, n),
  progression: P.progression,
};
export default def;
