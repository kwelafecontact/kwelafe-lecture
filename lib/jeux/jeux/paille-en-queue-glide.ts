// Paille-en-queue Glide : tu pilotes l'oiseau Kwélafé dans les remparts. Un toucher donne un coup d'aile,
// les courants d'air (anneaux lumineux) se chaînent pour les points et les ailes qui planent.
import { type Contexte, type DefJeu, type Jeu, THEMES, texteContour } from "../commun/moteur2d";
import { creerProgression, etoiles3, consigne, montagnes, borne } from "../commun/action-pei";

const FAITS = [
  { titre: "Le paille-en-queue", texte: "Le paille-en-queue, ou phaéton à bec jaune, est un oiseau marin blanc aux deux longues plumes de queue. Il niche dans les falaises de l'île." },
  { titre: "Un oiseau des remparts", texte: "Il pond un seul œuf, dans un creux de falaise ou de rempart, à l'abri des prédateurs. On le voit planer le long des parois." },
  { titre: "Les courants ascendants", texte: "Les oiseaux planeurs profitent de l'air chaud qui monte le long des falaises : ils prennent de la hauteur sans battre des ailes." },
  { titre: "Un symbole de l'île", texte: "Le paille-en-queue est un oiseau emblématique de La Réunion : on le voit sur de nombreux logos et dans les chansons de l'île." },
  { titre: "Des remparts impressionnants", texte: "Les cirques de Mafate, Cilaos et Salazie sont entourés de remparts qui dépassent parfois mille mètres de haut." },
];
const DEFIS = [
  { txt: "Passe 15 remparts", cle: "murs", cible: 15 },
  { txt: "Attrape 6 courants d'air", cle: "courants", cible: 6 },
  { txt: "Enchaîne 4 courants d'air d'affilée", cle: "chaine", cible: 4 },
  { txt: "Atteins 400 points", cle: "score", cible: 400 },
];
const P = creerProgression("paille-en-queue-glide", "Carnet des remparts", DEFIS, FAITS, "🪽");

type Mur = { x: number; haut: number; bas: number; passe?: boolean };
type Courant = { x: number; y: number; pris?: boolean; rate?: boolean };

class Glide implements Jeu {
  L: number; H: number; pb: boolean;
  t = 0; y: number; vy = 0; vx = 200; murs: Mur[] = []; courants: Courant[] = []; prochainX: number;
  nMurs = 0; nCourants = 0; chaine = 0; chaineMax = 0; score = 0; coeurs: number; choc = 0; plane = 0; fini = false; dernierY: number;
  constructor(private c: Contexte, _n: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme"; this.y = c.H * 0.45; this.dernierY = c.H * 0.5;
    this.coeurs = this.pb ? 3 : 5; this.vx = this.pb ? 210 : 175; this.prochainX = c.L * 0.9;
    this.hud();
  }
  px() { return this.L * 0.28; }
  trou() { return Math.max(this.H * (this.pb ? 0.3 : 0.38), 150) * (1 - Math.min(0.15, this.t / 400)); }
  hud() { this.c.hud({ score: this.score, objectif: `${this.nMurs} remparts`, info: "🧡".repeat(this.coeurs) + "🤍".repeat(Math.max(0, (this.pb ? 3 : 5) - this.coeurs)) + (this.chaine >= 2 ? ` · chaîne ×${this.chaine}` : "") }); }
  redim(L: number, H: number) { this.L = L; this.H = H; }
  down() { if (this.fini) return; this.vy = -Math.min(330, this.H * 0.62); this.c.sons.swoosh(); this.c.kw.joue("plumes", this.px() - 10, this.y + 10, { intensite: 0.25 }); }
  fin() {
    if (this.fini) return; this.fini = true;
    const e = etoiles3(this.score, [150, 400, 800]);
    const b = P.bilan(this.score, { murs: this.nMurs, courants: this.nCourants, chaine: this.chaineMax, score: this.score }, this.c.rnd);
    this.c.fin({ gagne: e > 0, score: this.score, etoiles: e, lignes: [`${this.nMurs} remparts passés, ${this.nCourants} courants d'air`, ...(e === 0 ? ["Les remparts sont hauts : réessaie, l'oiseau apprend vite !"] : []), ...b.lignes], savoir: b.savoir });
  }
  maj(dt: number) {
    if (this.fini) return;
    this.t += dt; this.vx = Math.min(this.pb ? 330 : 260, this.vx + dt * 2.5);
    this.vy += (this.plane > 0 ? 330 : 780) * dt; this.vy = Math.min(this.vy, 520); this.y += this.vy * dt;
    this.plane = Math.max(0, this.plane - dt); this.choc = Math.max(0, this.choc - dt);
    const d = this.vx * dt; this.prochainX -= d;
    for (const m of this.murs) m.x -= d; for (const k of this.courants) k.x -= d;
    if (this.prochainX <= 0) {
      const trou = this.trou(), marge = 40;
      const centre = borne(this.dernierY + (this.c.rnd() - 0.5) * this.H * 0.4, trou / 2 + marge, this.H - trou / 2 - marge); this.dernierY = centre;
      this.murs.push({ x: this.L + 60, haut: centre - trou / 2, bas: centre + trou / 2 });
      const cy = borne(centre + (this.c.rnd() - 0.5) * this.H * 0.28, 80, this.H - 80);
      this.courants.push({ x: this.L + 60 + 210, y: cy });
      this.prochainX = 420 + this.c.rnd() * 40;
    }
    const px = this.px(), mw = 70;
    // le sol et le plafond sont des murs : on rebondit doucement
    if (this.y > this.H - 20) { this.y = this.H - 20; this.vy = -200; this.toucher(px, this.y); }
    if (this.y < 20) { this.y = 20; this.vy = 80; }
    for (const m of this.murs) {
      if (!m.passe && m.x + mw < px - 12) { m.passe = true; this.nMurs++; this.score += 10; this.hud(); }
      if (px + 12 > m.x && px - 12 < m.x + mw && (this.y - 10 < m.haut || this.y + 10 > m.bas)) this.toucher(px, this.y);
    }
    for (const k of this.courants) {
      if (k.pris || k.rate) continue;
      if (Math.hypot(k.x - px, k.y - this.y) < 46) this.attraper(k);
      else if (k.x < px - 60) { k.rate = true; if (this.chaine > 0) { this.chaine = 0; this.hud(); } }
    }
    this.murs = this.murs.filter((m) => m.x > -120); this.courants = this.courants.filter((k) => k.x > -80);
  }
  attraper(k: Courant) {
    k.pris = true; this.chaine++; this.chaineMax = Math.max(this.chaineMax, this.chaine); this.nCourants++; this.plane = 1.1; this.vy = Math.min(this.vy, -120);
    const g = 25 * this.chaine; this.score += g; this.hud();
    this.c.kw.ev("bonne", k.x, k.y, { points: g }); this.c.sons.pop(Math.min(this.chaine, 9)); this.c.kw.joue("anneau", k.x, k.y, { intensite: 0.5 });
    this.c.fx.texte(this.chaine > 1 ? `Courant ×${this.chaine} · +${g}` : `+${g}`, k.x, k.y - 40, "#bff3ff", 22);
    if (this.chaine === 4) this.c.kw.comboMax(k.x, k.y - 20, "FIOU !");
  }
  toucher(x: number, y: number) {
    if (this.choc > 0) return;
    this.coeurs--; this.choc = 1.2; this.chaine = 0; this.vy = -240;
    this.c.kw.ev("erreur", x, y, { grave: true }); this.c.fx.secouer(0.3); this.c.sons.mauvais(); this.c.kw.onoma("PAF !", x, y - 30, 0.6);
    this.c.fx.texte(this.coeurs > 0 ? "Courage, replane !" : "L'oiseau se pose…", x + 40, y - 40, "#ffd0c0", 20); this.hud();
    if (this.coeurs <= 0) this.fin();
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this;
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#7ec8f0"); g.addColorStop(0.7, "#d4efff"); g.addColorStop(1, "#f6e2c0"); ctx.fillStyle = g; ctx.fillRect(0, 0, L, H);
    montagnes(ctx, L, H * 0.7, H * 0.25, "rgba(120,150,170,0.45)", 2, this.t * 8, 4); montagnes(ctx, L, H * 0.86, H * 0.18, "rgba(80,120,90,0.55)", 5, this.t * 20, 5);
    for (const k of this.courants) {
      if (k.pris) continue;
      const p = 1 + Math.sin(this.t * 6) * 0.08;
      ctx.save(); ctx.shadowColor = "#bff3ff"; ctx.shadowBlur = 18; ctx.strokeStyle = k.rate ? "rgba(255,255,255,0.25)" : "#ffffff"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(k.x, k.y, 24 * p, 38 * p, 0, 0, 7); ctx.stroke(); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(k.x, k.y, 14 * p, 24 * p, 0, 0, 7); ctx.stroke(); ctx.restore();
    }
    for (const m of this.murs) { this.roc(ctx, m.x, 0, 70, m.haut, true); this.roc(ctx, m.x, m.bas, 70, H - m.bas, false); }
    this.oiseau(ctx, this.px(), this.y);
    if (this.t < 5) { ctx.save(); ctx.globalAlpha = Math.min(1, 5 - this.t); consigne(ctx, "Touche pour battre des ailes, passe dans les anneaux", L / 2, Math.max(140, H * 0.2), Math.min(17, L / 24), L - 70); ctx.restore(); }
    if (this.chaine >= 2) texteContour(ctx, `Chaîne ×${this.chaine}`, L / 2, H * 0.93, 18, "#fff6b0");
  }
  roc(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, haut: boolean) {
    if (h <= 0) return;
    const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, "#7a5a44"); g.addColorStop(0.5, "#a07858"); g.addColorStop(1, "#6a4a38");
    ctx.fillStyle = g; ctx.beginPath(); ctx.rect(x, y, w, h); ctx.fill();
    ctx.fillStyle = "#4f8a3c"; const by = haut ? y + h - 12 : y; ctx.fillRect(x - 4, by, w + 8, 12);
    ctx.fillStyle = "rgba(0,0,0,0.12)"; for (let i = 0; i < h; i += 38) ctx.fillRect(x + 8, y + i, w - 16, 3);
  }
  oiseau(ctx: CanvasRenderingContext2D, x: number, y: number) {
    if (this.choc > 0 && Math.floor(this.t * 16) % 2 === 0) return;
    const bat = Math.sin(this.t * 14) * (this.vy < 0 ? 16 : 5), rot = borne(this.vy / 900, -0.4, 0.5);
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.strokeStyle = "#222"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-18, 2); ctx.quadraticCurveTo(-48, 10 + bat * 0.3, -70, 20); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-18, 4); ctx.quadraticCurveTo(-46, 14, -66, 28); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(0, 0, 24, 12, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-4, -2); ctx.quadraticCurveTo(-10, -30 - bat, 8, -34 - bat); ctx.quadraticCurveTo(10, -14, 8, -2); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(20, -4, 9, 0, 7); ctx.fill();
    ctx.fillStyle = "#ffb000"; ctx.beginPath(); ctx.moveTo(27, -6); ctx.lineTo(40, -3); ctx.lineTo(27, 0); ctx.fill();
    ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(22, -6, 2.4, 0, 7); ctx.fill(); ctx.fillRect(14, -7, 6, 2);
    ctx.restore();
    if (this.plane > 0) { ctx.save(); ctx.globalAlpha = Math.min(1, this.plane); ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x - 40 - i * 14, y + 14 + i * 8); ctx.lineTo(x - 70 - i * 14, y + 14 + i * 8); ctx.stroke(); } ctx.restore(); }
  }
}

const def: DefJeu = {
  id: "paille-en-queue-glide",
  titre: "Paille-en-queue Glide",
  accroche: "Plane entre les remparts et chaîne les courants d'air.",
  regles: ["Touche pour battre des ailes.", "Passe entre les remparts sans les toucher.", "Les anneaux lumineux sont des courants d'air : chaîne-les !"],
  modes: {
    trankil: ["Touche pour battre des ailes.", "Cinq cœurs et de larges passages.", "Les anneaux te font planer et rapportent des points."],
    probleme: ["Touche pour battre des ailes.", "Trois cœurs, des passages étroits.", "Chaque anneau d'affilée vaut plus : ne rate pas la chaîne."],
  },
  themeFx: "oiseaux",
  niveaux: 0,
  theme: THEMES.lagon,
  creer: (c, n) => new Glide(c, n),
  progression: P.progression,
};
export default def;
