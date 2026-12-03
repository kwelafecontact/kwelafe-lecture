// Moringue Battle : un combat dansé au rythme du maloya. Les notes descendent vers la ligne, on touche la bonne pastille
// au bon moment : chaque coup juste fait reculer l'adversaire, chaque note ratée le fait avancer.
import { type Contexte, type DefJeu, type Jeu, THEMES, texteContour, arrondi } from "../commun/moteur2d";
import { creerProgression, etoiles3, consigne, borne, graine } from "../commun/action-pei";

const SAVOIRS = [
  { titre: "La moringue", texte: "La moringue est une lutte dansée, pratiquée à La Réunion. Deux combattants s'affrontent surtout à coups de pied, au rythme des percussions, plus pour le jeu que pour faire mal." },
  { titre: "Le maloya", texte: "Le maloya est une musique et une danse de La Réunion, née chez les descendants d'esclaves. Il est inscrit au patrimoine culturel immatériel de l'humanité par l'UNESCO depuis 2009." },
  { titre: "Le kayamb", texte: "Le kayamb est un instrument typique du maloya : un cadre plat rempli de graines de fleurs de canne, qu'on secoue pour faire un bruit de pluie." },
  { titre: "Le roulèr", texte: "Le roulèr est un grand tambour du maloya. On le chauffe près du feu pour tendre sa peau et obtenir un son plus aigu." },
  { titre: "Un art de résistance", texte: "La moringue vient d'un héritage africain et malgache. Elle s'est transmise dans la mémoire de l'île, par les chants et la danse." },
];
const DEFIS = [
  { txt: "Fais 10 coups parfaits d'affilée", cle: "serie", cible: 10 },
  { txt: "Mets un adversaire KO", cle: "ko", cible: 1 },
  { txt: "Réussis 30 coups parfaits", cle: "parfaits", cible: 30 },
  { txt: "Termine un combat avec 80 % de réussite", cle: "precision", cible: 80 },
];
const P = creerProgression("moringue-battle", "Carnet du maloya", DEFIS, SAVOIRS, "🥁");

type Note = { t: number; voie: number; etat: "attente" | "ok" | "rate"; q?: "parfait" | "bien" };
const COUL = ["#e84a3a", "#ffd23f", "#2aa8d8"], NOMS = ["Roulèr", "Kayamb", "Pikèr"];
// motifs d'une mesure à 6 croches (12 pas à la double croche) : voie par pas, -1 silence
const MOTIFS = [
  [0, -1, -1, 1, -1, 2, 0, -1, -1, 1, -1, -1],
  [0, -1, 2, 1, -1, 2, 0, -1, 1, 1, -1, 2],
  [0, 1, -1, 2, -1, 1, 0, 1, -1, 2, 0, 1],
  [0, 2, 1, 2, 0, -1, 1, 2, 0, 2, 1, 0],
];

class Moringue implements Jeu {
  L: number; H: number; pb: boolean;
  t = -2.2; notes: Note[] = []; hp = 100; hpAdv = 100; combo = 0; comboMax = 0; parfaits = 0; biens = 0; rates = 0; score = 0; fini = false; bat = 0; coup = 0; riposte = 0;
  duree: number; pas: number; appui = [0, 0, 0]; vol = 1.65; dernierTemps = -9; fin0 = 0;
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme";
    const bpm = 84 + niveau * 4 + (this.pb ? 8 : 0); this.pas = 60 / bpm / 3;
    const r = graine(500 + niveau * 7), mesures = 12 + Math.floor(niveau / 2);
    for (let m = 0; m < mesures; m++) {
      const mo = MOTIFS[Math.min(MOTIFS.length - 1, Math.floor(r() * (1 + Math.min(3, niveau / 2 + (this.pb ? 1 : 0)))))];
      mo.forEach((v, i) => { if (v >= 0 && (this.pb || r() > 0.2 || i % 6 === 0)) this.notes.push({ t: (m * 12 + i + 12) * this.pas, voie: v, etat: "attente" }); });
    }
    this.duree = (mesures * 12 + 24) * this.pas; this.fin0 = this.notes[this.notes.length - 1].t + 1.2; this.hud();
  }
  ligne() { return this.H * 0.8; }
  hud() { const n = this.notes.length, f = this.parfaits + this.biens; this.c.hud({ score: this.score, objectif: `${f}/${n} coups`, info: this.combo >= 4 ? `Série ×${this.combo}` : "Suis le rythme" }); }
  redim(L: number, H: number) { this.L = L; this.H = H; }
  voie(x: number) { const l = Math.min(this.L - 24, 420) / 3, x0 = (this.L - l * 3) / 2; return x < x0 || x > x0 + l * 3 ? -1 : Math.floor((x - x0) / l); }
  xv(v: number) { const l = Math.min(this.L - 24, 420) / 3, x0 = (this.L - l * 3) / 2; return x0 + l * (v + 0.5); }
  down(x: number) {
    if (this.fini || this.t < 0) return; const v = this.voie(x); if (v < 0) return;
    this.appui[v] = 0.15; this.c.sons.tambour(v);
    let m: Note | null = null, dm = 0.2;
    for (const n of this.notes) if (n.etat === "attente" && n.voie === v && Math.abs(n.t - this.t) < dm) { dm = Math.abs(n.t - this.t); m = n; }
    const xx = this.xv(v), y = this.ligne();
    if (!m) { this.combo = 0; this.hp = Math.max(0, this.hp - 2); this.c.kw.joue("poussiere", xx, y, { intensite: 0.15 }); this.hud(); return; }
    const parfait = dm < 0.075; m.etat = "ok"; m.q = parfait ? "parfait" : "bien";
    this.combo++; this.comboMax = Math.max(this.comboMax, this.combo); if (parfait) this.parfaits++; else this.biens++;
    const g = (parfait ? 100 : 50) * (1 + Math.floor(this.combo / 10) * 0.5); this.score += Math.round(g);
    this.hpAdv = Math.max(0, this.hpAdv - (parfait ? 1.35 : 0.9) * (100 / (this.notes.length * 0.95)) * 1); this.coup = 0.25; this.hp = Math.min(100, this.hp + 0.6);
    this.c.kw.ev("bonne", xx, y, { points: Math.round(g) }); this.c.kw.joue(parfait ? "etincelles" : "eclat", xx, y, { intensite: parfait ? 0.5 : 0.25 });
    this.c.fx.texte(parfait ? "Parfait !" : "Bien", xx, y - 50, parfait ? "#ffe066" : "#bfffc8", 20);
    if (this.combo === 10 || this.combo === 25) this.c.kw.comboMax(xx, y - 40, this.combo === 10 ? "BOUF !" : "OTÉ !");
    this.hud();
    if (this.hpAdv <= 0.5) this.terminer(true, true);
  }
  terminer(ko: boolean, gagneKo = false) {
    if (this.fini) return; this.fini = true;
    const n = this.notes.length, prec = Math.round(((this.parfaits + this.biens) / n) * 100);
    const gagne = gagneKo || (this.hp > 0 && prec >= 60), e = !gagne ? 0 : etoiles3(prec, [60, 80, 92]);
    if (ko && gagne) this.c.kw.banniere("KO !", 0.8);
    const b = P.bilan(this.score, { serie: this.comboMax, ko: gagneKo ? 1 : 0, parfaits: this.parfaits, precision: prec }, this.c.rnd);
    this.c.fin({ gagne, score: this.score, etoiles: Math.max(e, gagne ? 1 : 0), lignes: [`${prec} % de coups réussis, ${this.parfaits} parfaits`, ...(gagne ? [] : ["Le rythme est difficile au début : réécoute les pastilles et retente !"]), ...b.lignes], savoir: b.savoir });
  }
  maj(dt: number) {
    if (this.fini) return;
    this.t += dt; for (let i = 0; i < 3; i++) this.appui[i] = Math.max(0, this.appui[i] - dt);
    this.coup = Math.max(0, this.coup - dt); this.riposte = Math.max(0, this.riposte - dt);
    // pouls de la musique : un coup de rouleur sur chaque temps, doux, pour tenir le rythme
    if (this.t > 0) { const temps = Math.floor(this.t / (this.pas * 3)); if (temps !== this.dernierTemps) { this.dernierTemps = temps; if (temps % 2 === 0) this.c.sons.tambour(1); } }
    for (const n of this.notes) if (n.etat === "attente" && this.t - n.t > 0.2) {
      n.etat = "rate"; this.rates++; this.combo = 0; this.hp = Math.max(0, this.hp - (this.pb ? 7 : 4.5)); this.riposte = 0.3;
      const x = this.xv(n.voie); this.c.kw.ev("erreur", x, this.ligne(), { grave: false }); this.c.fx.texte("Raté", x, this.ligne() - 40, "#ffd0c0", 18); this.hud();
      if (this.hp <= 0) { this.terminer(false); return; }
    }
    if (this.t > this.fin0) this.terminer(false);
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this, ly = this.ligne(), l = Math.min(L - 24, 420) / 3, x0 = (L - l * 3) / 2;
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#3a1a3a"); g.addColorStop(0.5, "#7a2a3a"); g.addColorStop(1, "#d8742a"); ctx.fillStyle = g; ctx.fillRect(0, 0, L, H);
    // combattants en haut
    const pay = L > H * 1.25, hy = pay ? H * 0.5 : H * 0.2, dx = pay ? L * 0.38 : 70, recul = (1 - this.hpAdv / 100) * 30;
    this.combattant(ctx, L / 2 - dx + (this.coup > 0 ? 18 : 0), hy, "#2a8ad0", true, this.coup);
    this.combattant(ctx, L / 2 + dx + recul * 0 - (this.riposte > 0 ? 18 : 0) + (this.coup > 0 ? 14 : 0), hy, "#e8503a", false, this.riposte);
    // barres de vie
    const bw = Math.min(L * 0.38, 180); this.barre(ctx, L / 2 - 14 - bw, 108, bw, this.hp / 100, "#4acf70", "Toi"); this.barre(ctx, L / 2 + 14, 108, bw, this.hpAdv / 100, "#ff7a50", "Adversaire");
    // pistes
    for (let v = 0; v < 3; v++) {
      const x = x0 + v * l; ctx.fillStyle = `rgba(255,255,255,${0.07 + (this.appui[v] > 0 ? 0.18 : 0)})`; ctx.fillRect(x + 3, H * 0.34, l - 6, H - H * 0.34);
      ctx.strokeStyle = "rgba(255,255,255,0.12)"; ctx.lineWidth = 2; ctx.strokeRect(x + 3, H * 0.34, l - 6, H - H * 0.34);
    }
    for (const n of this.notes) {
      if (n.etat === "ok") continue; const y = ly - (n.t - this.t) / this.vol * (ly - H * 0.34); if (y < H * 0.34 - 20 || y > H + 30) continue;
      const x = this.xv(n.voie), a = n.etat === "rate" ? 0.3 : 1; ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = COUL[n.voie]; ctx.shadowColor = COUL[n.voie]; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(x, y, Math.min(30, l * 0.3), 0, 7); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.beginPath(); ctx.arc(x - 6, y - 6, 8, 0, 7); ctx.fill(); ctx.restore();
    }
    ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.fillRect(x0, ly - 2, l * 3, 4);
    for (let v = 0; v < 3; v++) { const x = this.xv(v), r = Math.min(34, l * 0.34) * (1 + this.appui[v]); ctx.save(); ctx.strokeStyle = COUL[v]; ctx.lineWidth = 5; ctx.fillStyle = this.appui[v] > 0 ? COUL[v] : "rgba(0,0,0,0.35)"; ctx.beginPath(); ctx.arc(x, ly, r, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); texteContour(ctx, NOMS[v], x, ly + r + 18, Math.min(14, l / 6), "#fff"); }
    if (this.t < 0) { texteContour(ctx, `Prépare-toi… ${Math.ceil(-this.t)}`, L / 2, H * 0.46, 26, "#fff"); }
    if (this.t > -2 && this.t < 5) { ctx.save(); ctx.globalAlpha = this.t < 4 ? 1 : 5 - this.t; consigne(ctx, "Touche la pastille quand la note arrive sur la ligne", L / 2, H * 0.56, Math.min(16, L / 26), L - 70); ctx.restore(); }
    if (this.combo >= 4) texteContour(ctx, `Série ×${this.combo}`, L / 2, H * 0.31, 18, "#ffe066");
  }
  barre(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, k: number, c: string, nom: string) {
    ctx.fillStyle = "rgba(0,0,0,0.4)"; arrondi(ctx, x, y, w, 10, 5); ctx.fill(); ctx.fillStyle = c; arrondi(ctx, x, y, Math.max(6, w * borne(k, 0, 1)), 10, 5); ctx.fill(); texteContour(ctx, nom, x + w / 2, y - 8, 12, "#fff");
  }
  combattant(ctx: CanvasRenderingContext2D, x: number, y: number, coul: string, gauche: boolean, frappe: number) {
    const s = gauche ? 1 : -1, danse = Math.sin(this.t * 6 + (gauche ? 0 : 2)) * 5; ctx.save(); ctx.translate(x, y + danse * 0.5);
    ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.ellipse(0, 50, 26, 7, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "#2a2018"; ctx.lineWidth = 7; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-6, 22); ctx.lineTo(-14, 48); ctx.moveTo(6, 22); ctx.lineTo(frappe > 0 ? s * 36 : 14, frappe > 0 ? 14 : 48); ctx.stroke();
    ctx.fillStyle = coul; arrondi(ctx, -14, -16, 28, 40, 10); ctx.fill();
    ctx.strokeStyle = "#c89870"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-12 * s, -8); ctx.lineTo(-24 * s, 6 + danse); ctx.moveTo(12 * s, -8); ctx.lineTo(24 * s, -10 - danse); ctx.stroke();
    ctx.fillStyle = "#d8a878"; ctx.beginPath(); ctx.arc(0, -28, 12, 0, 7); ctx.fill(); ctx.fillStyle = "#1a1410"; ctx.beginPath(); ctx.arc(0, -33, 12, Math.PI, 0); ctx.fill(); ctx.restore();
  }
}

const def: DefJeu = {
  id: "moringue-battle",
  titre: "Moringue Battle",
  accroche: "Un combat dansé, au rythme du maloya.",
  regles: ["Touche la pastille de la couleur de la note quand elle arrive sur la ligne.", "Un coup juste repousse l'adversaire.", "Une note ratée te fait perdre de l'énergie."],
  modes: {
    trankil: ["Touche la bonne pastille quand la note arrive sur la ligne.", "Rythme doux et motifs simples.", "Garde le rythme pour battre l'adversaire."],
    probleme: ["Touche la bonne pastille quand la note arrive sur la ligne.", "Rythme rapide, motifs serrés.", "Les notes ratées font mal : sois précis."],
  },
  themeFx: "reunion",
  niveaux: 8,
  theme: THEMES.coucher,
  creer: (c, n) => new Moringue(c, n),
  progression: P.progression,
};
export default def;
