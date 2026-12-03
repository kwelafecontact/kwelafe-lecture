// Usine de canne : une campagne sucrière de deux minutes. On coupe la canne d'un toucher, on embauche des coupeurs,
// on achète le camion, la sucrerie et la distillerie : chaque étape fait grimper la valeur de la canne.
import { type Contexte, type DefJeu, type Jeu, THEMES, texteContour, arrondi } from "../commun/moteur2d";
import { creerProgression, etoiles3, bouton, dedans, disposition, emoji, consigne, type Zone } from "../commun/action-pei";

const FAITS = [
  { titre: "La canne, reine de l'île", texte: "La canne à sucre est la grande culture de La Réunion : elle couvre une grande partie des terres cultivées et fait vivre des milliers de familles." },
  { titre: "La campagne sucrière", texte: "La coupe se fait pendant la campagne sucrière, à peu près de juillet à décembre. Les cannes sont ensuite amenées à l'usine par camion." },
  { titre: "Sucre et rhum", texte: "Avec la canne, on fabrique du sucre, mais aussi du rhum. Le rhum agricole est fait avec le jus de canne, le rhum traditionnel avec la mélasse." },
  { titre: "La bagasse", texte: "Une fois pressée, la canne laisse la bagasse, une fibre qui sert de combustible pour produire de l'électricité dans les centrales sucrières." },
  { titre: "Les usines de l'île", texte: "Il ne reste que deux sucreries à La Réunion : Bois-Rouge, à Saint-André, et Le Gol, à Saint-Louis." },
  { titre: "Le sucre spécial", texte: "La Réunion produit des sucres spéciaux, comme le sucre roux, vendus dans de nombreux pays." },
];
const DEFIS = [
  { txt: "Gagne 2 500 pièces en une campagne", cle: "total", cible: 2500 },
  { txt: "Embauche 5 coupeurs", cle: "coupeurs", cible: 5 },
  { txt: "Attrape 2 cannes dorées", cle: "dorees", cible: 2 },
  { txt: "Ouvre la distillerie", cle: "distillerie", cible: 1 },
];
const P = creerProgression("usine-de-canne", "Carnet de la canne", DEFIS, FAITS, "🍬");

class Usine implements Jeu {
  L: number; H: number; pb: boolean;
  t = 0; duree: number; argent = 0; total = 0; coupeurs = 0; machette = 0; camion = 0; sucrerie = false; distillerie = false;
  dore: { x: number; y: number; vie: number } | null = null; doreDans = 14; doreBonus = 0; dores = 0; fini = false; appui = -1; coups: { x: number; y: number; t: number }[] = []; fumee = 0; acc = 0;
  zone: Zone; boutons: Zone[]; paysage = false; coupe = 0;
  constructor(private c: Contexte, _n: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme"; this.duree = this.pb ? 120 : 150;
    const d = disposition(c.L, c.H, 5); this.zone = d.scene; this.boutons = d.boutons; this.paysage = d.paysage; this.hud();
  }
  valeur() { return (1 + (this.sucrerie ? 2 : 0) + (this.distillerie ? 4 : 0)) * (1 + 0.25 * this.camion) * (this.doreBonus > 0 ? 5 : 1); }
  prix(i: number) { return [Math.round(15 * Math.pow(1.38, this.coupeurs)), Math.round(25 * Math.pow(1.6, this.machette)), Math.round(60 * Math.pow(1.8, this.camion)), 150, 700][i]; }
  possible(i: number) { return this.argent >= this.prix(i) && !(i === 3 && this.sucrerie) && !(i === 4 && (this.distillerie || !this.sucrerie)); }
  hud() { this.c.hud({ score: Math.floor(this.total), temps: Math.max(0, this.duree - this.t), objectif: `${Math.floor(this.argent)} 🪙`, info: this.doreBonus > 0 ? "Canne dorée : gains ×5 !" : `${(this.coupeurs * 0.8 * this.valeur()).toFixed(1)} 🪙 par seconde` }); }
  redim(L: number, H: number) { this.L = L; this.H = H; const d = disposition(L, H, 5); this.zone = d.scene; this.boutons = d.boutons; this.paysage = d.paysage; }
  down(x: number, y: number) {
    if (this.fini) return;
    for (let i = 0; i < 5; i++) if (dedans(this.boutons[i], x, y)) { this.appui = i; setTimeout(() => (this.appui = -1), 120); this.acheter(i); return; }
    if (this.dore && Math.hypot(this.dore.x - x, this.dore.y - y) < 48) { this.dores++; this.doreBonus = 8; this.dore = null; this.c.kw.ev("pepite", x, y, { points: 0 }); this.c.kw.banniere("Canne dorée ! Gains ×5", 0.7); this.c.sons.piece(); return; }
    if (dedans(this.zone, x, y)) this.couper(x, y);
  }
  couper(x: number, y: number) {
    const g = this.valeur() * (1 + this.machette); this.argent += g; this.total += g; this.coupe++;
    this.coups.push({ x, y, t: 0 }); this.c.sons.pop(this.coupe % 8); this.c.kw.joue("feuilles", x, y, { intensite: 0.3 }); this.c.fx.texte(`+${Math.round(g)}`, x, y - 20, "#ffe066", 20);
    if (this.coupe % 25 === 0) this.c.kw.ev("combo", x, y);
  }
  acheter(i: number) {
    if (!this.possible(i)) { this.c.sons.tic(); return; }
    this.argent -= this.prix(i);
    if (i === 0) this.coupeurs++; else if (i === 1) this.machette++; else if (i === 2) this.camion++; else if (i === 3) this.sucrerie = true; else this.distillerie = true;
    const b = this.boutons[i]; this.c.kw.ev("niveau", b.x + b.w / 2, b.y, { transition: false }); this.c.sons.bon(); this.c.fx.gerbe(b.x + b.w / 2, b.y + b.h / 2, "#ffd23f", 14, 220, 1);
    if (i >= 3) this.c.kw.banniere(i === 3 ? "La sucrerie est ouverte !" : "La distillerie est ouverte !", 0.7);
    this.hud();
  }
  maj(dt: number) {
    if (this.fini) return;
    this.t += dt; this.fumee += dt; this.doreBonus = Math.max(0, this.doreBonus - dt);
    const g = this.coupeurs * 0.8 * this.valeur() * dt; this.argent += g; this.total += g;
    this.acc += dt; if (this.acc > 0.25) { this.acc = 0; this.hud(); }
    for (const k of this.coups) k.t += dt; this.coups = this.coups.filter((k) => k.t < 0.4);
    if (this.dore) { this.dore.vie -= dt; if (this.dore.vie <= 0) this.dore = null; }
    else if ((this.doreDans -= dt) <= 0) { this.doreDans = 14 + this.c.rnd() * 10; this.dore = { x: this.zone.x + 50 + this.c.rnd() * (this.zone.w - 100), y: this.zone.y + this.zone.h * (0.35 + this.c.rnd() * 0.4), vie: 4.5 }; }
    if (this.t >= this.duree) this.finir();
  }
  finir() {
    this.fini = true; const sc = Math.floor(this.total), e = etoiles3(sc, [1200, 3000, 6000]);
    const b = P.bilan(sc, { total: sc, coupeurs: this.coupeurs, dorees: this.dores, distillerie: this.distillerie ? 1 : 0 }, this.c.rnd);
    this.c.fin({ gagne: e > 0, score: sc, etoiles: e, lignes: [`${sc} pièces gagnées pendant la campagne`, e === 0 ? "Les premières cannes sont lentes : embauche vite des coupeurs !" : e < 3 ? "Ouvre la sucrerie et la distillerie plus tôt pour aller plus haut." : "Une campagne de maître !", ...b.lignes], savoir: b.savoir });
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this, z = this.zone;
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#9edcf5"); g.addColorStop(0.55, "#d8f0c8"); g.addColorStop(1, "#6aa850"); ctx.fillStyle = g; ctx.fillRect(0, 0, L, H);
    ctx.save(); arrondi(ctx, z.x, z.y, z.w, z.h, 18); ctx.clip();
    ctx.fillStyle = "#a8e0f0"; ctx.fillRect(z.x, z.y, z.w, z.h * 0.35); ctx.fillStyle = "#7ab04a"; ctx.fillRect(z.x, z.y + z.h * 0.35, z.w, z.h * 0.65);
    // bâtiments de la chaîne
    const by = z.y + z.h * 0.35;
    this.bat(ctx, z.x + z.w * 0.12, by, 54, 40, "#c8c0b0", "🚚", this.camion > 0, `x${this.camion}`);
    this.bat(ctx, z.x + z.w * 0.5, by, 66, 56, "#d86a4a", "🏭", this.sucrerie, "");
    this.bat(ctx, z.x + z.w * 0.86, by, 56, 46, "#b8742a", "🥃", this.distillerie, "");
    if (this.sucrerie) for (let i = 0; i < 3; i++) { const k = (this.fumee * 0.5 + i / 3) % 1; ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - k)})`; ctx.beginPath(); ctx.arc(z.x + z.w * 0.5 + 16 + k * 14, by - 70 - k * 40, 8 + k * 12, 0, 7); ctx.fill(); }
    // champ de cannes
    const rangs = 3, cy = z.y + z.h * 0.58;
    for (let r = 0; r < rangs; r++) for (let i = 0; i < Math.floor(z.w / 22); i++) { const x = z.x + 10 + i * 22 + (r % 2) * 11, y = cy + r * z.h * 0.12, h = 38 + ((i * 7 + r * 3) % 5) * 5, o = Math.sin(this.t * 1.6 + i + r) * 2; ctx.strokeStyle = r % 2 ? "#3f8a3a" : "#4fa048"; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + o, y - h); ctx.stroke(); ctx.strokeStyle = "#b8d86a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + o, y - h); ctx.lineTo(x + o - 9, y - h - 10); ctx.moveTo(x + o, y - h); ctx.lineTo(x + o + 9, y - h - 8); ctx.stroke(); }
    // coupeurs
    for (let i = 0; i < Math.min(this.coupeurs, 8); i++) { const x = z.x + 40 + ((i * 53) % (z.w - 80)), y = cy + 30 + (i % 3) * z.h * 0.1, b = Math.sin(this.t * 6 + i) * 3; emoji(ctx, "🧑‍🌾", x, y + b, 26); }
    for (const k of this.coups) { ctx.strokeStyle = `rgba(255,255,255,${1 - k.t / 0.4})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(k.x - 24, k.y - 18 + k.t * 30); ctx.lineTo(k.x + 24, k.y + 18 - k.t * 30); ctx.stroke(); }
    if (this.dore) { const p = 1 + Math.sin(this.t * 10) * 0.12; ctx.save(); ctx.shadowColor = "#ffd23f"; ctx.shadowBlur = 24; ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(this.dore.x, this.dore.y + 26 * p); ctx.lineTo(this.dore.x, this.dore.y - 26 * p); ctx.stroke(); ctx.restore(); texteContour(ctx, "Touche !", this.dore.x, this.dore.y - 42, 14, "#fff6b0"); }
    if (this.t < 7) { ctx.save(); ctx.globalAlpha = Math.min(1, 7 - this.t); consigne(ctx, "Touche le champ pour couper la canne", z.x + z.w / 2, z.y + z.h * 0.3, Math.min(16, z.w / 22), z.w - 20); ctx.restore(); }
    ctx.restore();
    const noms = ["Coupeur", "Machette", "Camion", "Sucrerie", "Distillerie"], ics = ["🧑‍🌾", "🔪", "🚚", "🏭", "🥃"];
    for (let i = 0; i < 5; i++) {
      const fait = (i === 3 && this.sucrerie) || (i === 4 && this.distillerie), niv = [this.coupeurs, this.machette, this.camion, 0, 0][i];
      const txt = fait ? `${ics[i]} ${noms[i]} ✓` : `${ics[i]} ${noms[i]}${i < 3 && niv ? " " + niv : ""} · ${this.prix(i)} 🪙`;
      bouton(ctx, this.boutons[i], txt, { actif: !fait && this.possible(i), fond: fait ? "#9bd88a" : "#ffd65a", appui: this.appui === i ? 1 : 0, taille: 15 });
    }
  }
  bat(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string, e: string, ouvert: boolean, tag: string) {
    ctx.save(); ctx.globalAlpha = ouvert ? 1 : 0.35; ctx.fillStyle = c; arrondi(ctx, x - w / 2, y - h, w, h, 6); ctx.fill(); emoji(ctx, e, x, y - h / 2, h * 0.7); ctx.restore();
    if (tag && ouvert) texteContour(ctx, tag, x, y + 12, 13, "#fff");
  }
}

const def: DefJeu = {
  id: "usine-de-canne",
  titre: "Usine de canne",
  accroche: "Une campagne sucrière : de la coupe au sucre et au rhum.",
  regles: ["Touche le champ pour couper la canne.", "Achète des coupeurs, un camion, la sucrerie, la distillerie.", "Touche les cannes dorées : gains ×5 pendant 8 secondes."],
  modes: {
    trankil: ["Touche le champ pour couper la canne.", "Une campagne plus longue, sans pression.", "Prends le temps d'acheter chaque étape."],
    probleme: ["Touche le champ pour couper la canne.", "Une campagne courte de deux minutes.", "Choisis vite tes achats pour battre ton record."],
  },
  themeFx: "fruits",
  niveaux: 0,
  theme: THEMES.jardin,
  creer: (c, n) => new Usine(c, n),
  progression: P.progression,
};
export default def;
