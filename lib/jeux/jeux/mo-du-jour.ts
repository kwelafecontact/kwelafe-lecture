// Mo du jour : un mot créole par jour (le même pour tout le monde), à trouver en 6 essais.
// Vert : bonne lettre bien placée. Jaune : bonne lettre, mauvaise place. Mots tirés de la liste vérifiée de Zarlor.
import { type Contexte, type DefJeu, type Jeu, THEMES, arrondi, texteContour } from "../commun/moteur2d";
import { creerProgression, etoiles3, consigne, MARGE, HAUT } from "../commun/action-pei";
import { sansAccent } from "../commun/texte";
import { jourReunion } from "../../jour";
import D from "../serie2/donnees";

const MOTS = D.zarlor;
const FAITS = MOTS.map((m) => ({ titre: m.mot, texte: `${m.sens}. ${m.indice}` }));
const DEFIS = [
  { txt: "Trouve le mot du jour", cle: "trouve", cible: 1 },
  { txt: "Trouve le mot en 4 essais ou moins", cle: "vite", cible: 1 },
  { txt: "Trouve deux mots dans la journée", cle: "mots", cible: 2 },
];
const P = creerProgression("mo-du-jour", "Carnet des mots", DEFIS, FAITS, "🔤");
const LIGNES = ["AZERTYUIOP", "QSDFGHJKLM", "WXCVBN"];
const jourNum = (d: string) => Math.floor(Date.parse(d + "T00:00:00Z") / 86400e3);
type Etat = "g" | "y" | "n";
type Touche = { k: string; x: number; y: number; w: number; h: number };

class MoDuJour implements Jeu {
  L: number; H: number; pb: boolean;
  mot: string; sens: string; cible: string; essais: string[] = []; etats: Etat[][] = []; saisie = ""; fini = false; quotidien: boolean; couleurs: Record<string, Etat> = {}; t = 0; secoue = 0; touches: Touche[] = []; grilleG = { x: 0, y: 0, cell: 40 }; score = 0;
  constructor(private c: Contexte, niveau: number) {
    void niveau;
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme";
    const j = jourReunion(), fait = P.extra.lire<string>("jourFait", "");
    this.quotidien = fait !== j;
    const i = this.quotidien ? jourNum(j) % MOTS.length : Math.floor(c.rnd() * MOTS.length);
    this.mot = MOTS[i].mot; this.sens = MOTS[i].sens; this.cible = sansAccent(this.mot);
    this.agencer(); this.hud();
  }
  max() { return this.pb ? 5 : 6; }
  agencer() {
    const { L, H } = this, n = this.cible.length, lignes = this.max(), paysage = L > H * 1.25, m = MARGE, g = 6;
    const zoneH = H - HAUT - m;
    let cell: number, gx: number, gy: number, kx: number, ky: number, kw: number, kh: number;
    if (paysage) {
      cell = Math.min(46, (zoneH - (lignes - 1) * g) / lignes, (L * 0.45 - (n - 1) * g) / n);
      gx = m + 6; gy = HAUT; kx = L * 0.5; kw = L - kx - m; kh = Math.min(48, (zoneH - 2 * g) / 3); ky = HAUT + (zoneH - (3 * kh + 2 * g)) / 2;
    } else {
      kh = Math.min(50, H * 0.062); kw = L - 2 * m; kx = m; ky = H - m - (3 * kh + 2 * g);
      cell = Math.min(54, (ky - HAUT - 24 - (lignes - 1) * g) / lignes, (L - 2 * m - (n - 1) * g) / n); gx = (L - (n * cell + (n - 1) * g)) / 2; gy = HAUT + 6;
    }
    this.grilleG = { x: paysage ? Math.max(m, (L * 0.5 - (n * cell + (n - 1) * g)) / 2) : gx, y: gy, cell };
    this.touches = [];
    LIGNES.forEach((ln, r) => {
      const ks = r === 2 ? ["<", ...ln.split(""), ">"] : ln.split(""), nb = LIGNES[0].length, kwid = (kw - (nb - 1) * 4) / nb;
      const total = ks.length * kwid + (ks.length - 1) * 4, x0 = kx + (kw - total) / 2;
      ks.forEach((k, i) => this.touches.push({ k, x: x0 + i * (kwid + 4), y: ky + r * (kh + g), w: kwid, h: kh }));
    });
  }
  hud() { this.c.hud({ score: this.score, objectif: this.quotidien ? "Mot du jour" : "Mot bonus", info: `Essai ${Math.min(this.essais.length + 1, this.max())}/${this.max()} · ${this.cible.length} lettres` }); }
  redim(L: number, H: number) { this.L = L; this.H = H; this.agencer(); }
  down(x: number, y: number) {
    if (this.fini) return;
    for (const t of this.touches) {
      if (x < t.x || x > t.x + t.w || y < t.y || y > t.y + t.h) continue;
      this.c.sons.clic();
      if (t.k === "<") this.saisie = this.saisie.slice(0, -1);
      else if (t.k === ">") this.valider();
      else if (this.saisie.length < this.cible.length) this.saisie += t.k;
      return;
    }
  }
  valider() {
    if (this.saisie.length < this.cible.length) { this.secoue = 0.4; this.c.sons.mauvais(); this.c.fx.texte("Il manque des lettres", this.L / 2, HAUT + 60, "#ffd0c0", 17); return; }
    const e: Etat[] = Array(this.cible.length).fill("n"), reste: Record<string, number> = {};
    for (let i = 0; i < e.length; i++) { if (this.saisie[i] === this.cible[i]) e[i] = "g"; else reste[this.cible[i]] = (reste[this.cible[i]] || 0) + 1; }
    for (let i = 0; i < e.length; i++) if (e[i] === "n" && reste[this.saisie[i]] > 0) { e[i] = "y"; reste[this.saisie[i]]--; }
    this.essais.push(this.saisie); this.etats.push(e);
    e.forEach((s, i) => { const k = this.saisie[i], av = this.couleurs[k]; if (s === "g" || (s === "y" && av !== "g") || (!av)) this.couleurs[k] = s; });
    const gagne = this.saisie === this.cible; this.saisie = "";
    const p = { x: this.L / 2, y: HAUT + 40 };
    if (gagne) { this.score = (this.max() + 1 - this.essais.length) * 100; this.c.kw.ev("victoire", p.x, p.y, {}); this.finir(true); }
    else if (this.essais.length >= this.max()) { this.c.kw.ev("erreur", p.x, p.y, { grave: false }); this.finir(false); }
    else { this.c.sons.pop(e.filter((s) => s === "g").length * 2); this.hud(); }
  }
  finir(ok: boolean) {
    this.fini = true; const n = this.essais.length;
    if (this.quotidien) P.extra.ecrire("jourFait", jourReunion());
    const nb = (P.extra.lire<number>("jourNb", 0) || 0) + (ok ? 1 : 0);
    const dernier = P.extra.lire<string>("jourNbDate", ""); const auj = jourReunion();
    const total = dernier === auj ? nb : (ok ? 1 : 0); P.extra.ecrire("jourNb", total); P.extra.ecrire("jourNbDate", auj);
    const b = P.bilan(this.score, { trouve: ok ? 1 : 0, vite: ok && n <= 4 ? 1 : 0, mots: total }, this.c.rnd);
    this.c.fin({ gagne: ok, score: this.score, etoiles: ok ? etoiles3(this.max() + 1 - n, [1, 3, 4]) : 0, lignes: [ok ? `Bravo ! « ${this.mot} » (${this.sens}) en ${n} essai${n > 1 ? "s" : ""}.` : `C'était « ${this.mot} » : ${this.sens}.`, this.quotidien ? "Un nouveau mot t'attend demain." : "Mot bonus : le mot du jour est déjà fait.", ...b.lignes], savoir: b.savoir });
  }
  maj(dt: number) { this.t += dt; if (this.secoue > 0) this.secoue -= dt; }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this, { x, y, cell } = this.grilleG, n = this.cible.length, g = 6;
    const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#2a6a6a"); bg.addColorStop(1, "#154848"); ctx.fillStyle = bg; ctx.fillRect(0, 0, L, H);
    const dx = this.secoue > 0 ? Math.sin(this.t * 60) * 6 : 0, COUL = { g: "#4fbf6a", y: "#e8b838", n: "#566a6a" };
    for (let r = 0; r < this.max(); r++) for (let i = 0; i < n; i++) {
      const cx = x + i * (cell + g) + (r === this.essais.length ? dx : 0), cy = y + r * (cell + g);
      const texte = r < this.essais.length ? this.essais[r][i] : r === this.essais.length ? this.saisie[i] || "" : "";
      ctx.fillStyle = r < this.essais.length ? COUL[this.etats[r][i]] : "rgba(255,255,255,0.14)"; arrondi(ctx, cx, cy, cell, cell, 8); ctx.fill();
      if (r === this.essais.length && !this.fini) { ctx.strokeStyle = i === this.saisie.length ? "#ffe066" : "rgba(255,255,255,0.3)"; ctx.lineWidth = 2; arrondi(ctx, cx, cy, cell, cell, 8); ctx.stroke(); }
      if (texte) texteContour(ctx, texte, cx + cell / 2, cy + cell / 2 + 1, cell * 0.55, "#fff");
    }
    for (const t of this.touches) {
      const e = this.couleurs[t.k]; ctx.fillStyle = e ? COUL[e] : t.k === ">" ? "#ffd65a" : "rgba(255,255,255,0.78)"; arrondi(ctx, t.x, t.y, t.w, t.h, 8); ctx.fill();
      texteContour(ctx, t.k === "<" ? "⌫" : t.k === ">" ? "OK" : t.k, t.x + t.w / 2, t.y + t.h / 2 + 1, Math.min(18, t.h * 0.42, t.w * 0.6), e ? "#fff" : "#2a2a2a");
    }
    if (this.essais.length === 0 && this.t < 7) { ctx.save(); ctx.globalAlpha = Math.min(1, 7 - this.t); consigne(ctx, "Trouve le mot créole : vert, bien placé ; jaune, mal placé", L / 2, Math.max(140, H * 0.2) + (L > H * 1.25 ? 0 : 0), Math.min(15, L / 26), (L > H * 1.25 ? L * 0.46 : L - 70)); ctx.restore(); }
  }
}

const def: DefJeu = {
  id: "mo-du-jour",
  titre: "Mo du jour",
  accroche: "Un mot créole par jour, à trouver en 6 essais.",
  regles: ["Un seul mot du jour, le même pour tout le monde.", "Vert : la lettre est bien placée.", "Jaune : la lettre est dans le mot, mais ailleurs."],
  modes: {
    trankil: ["Tu as 6 essais pour trouver le mot.", "Vert : bonne lettre bien placée.", "Jaune : bonne lettre, mauvaise place."],
    probleme: ["Tu n'as que 5 essais.", "Vert : bonne lettre bien placée.", "Jaune : bonne lettre, mauvaise place."],
  },
  themeFx: "lontan",
  niveaux: 0,
  theme: THEMES.case,
  creer: (c, n) => new MoDuJour(c, n),
  progression: P.progression,
};
export default def;
