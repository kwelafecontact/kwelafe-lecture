// Tisaneur : des clients arrivent avec un petit mal du quotidien. Compose la tisane avec les plantes péi que la tradition leur associe.
// Savoir traditionnel, pas un avis médical : on ne remplace pas un médecin.
import { type Contexte, type DefJeu, type Jeu, THEMES, arrondi, texteContour } from "../commun/moteur2d";
import { creerProgression, etoiles3, disposition, bouton, dedans, emoji, borne, paragrapheDans } from "../commun/action-pei";

type Besoin = "digestion" | "rhume" | "fievre" | "detente";
const PLANTES: { id: string; nom: string; ic: string; pour: Besoin[]; fond: string }[] = [
  { id: "ayapana", nom: "Ayapana", ic: "🌿", pour: ["digestion", "fievre"], fond: "#a8e6a0" },
  { id: "citronnelle", nom: "Citronnelle", ic: "🌾", pour: ["digestion", "detente"], fond: "#e8f0a0" },
  { id: "gingembre", nom: "Gingembre", ic: "🫚", pour: ["rhume", "digestion"], fond: "#ffd8a0" },
  { id: "thym", nom: "Thym", ic: "🌱", pour: ["rhume"], fond: "#c8e8b0" },
  { id: "menthe", nom: "Menthe", ic: "🍃", pour: ["digestion"], fond: "#b0f0d0" },
  { id: "geranium", nom: "Géranium", ic: "🌸", pour: ["detente"], fond: "#ffc0d0" },
];
const NOM_BESOIN: Record<Besoin, string> = { digestion: "mal au ventre", rhume: "un rhume", fievre: "de la fièvre", detente: "du mal à se détendre" };
const FAITS = [
  { titre: "Les tisaneurs", texte: "À La Réunion, les tisaneurs transmettent de génération en génération l'usage des plantes de l'île, sous forme de tisanes ou de bains." },
  { titre: "L'ayapana", texte: "L'ayapana est une plante de tisane très connue à La Réunion, traditionnellement bue après les repas." },
  { titre: "La citronnelle", texte: "La citronnelle pousse dans beaucoup de jardins créoles. On l'utilise en tisane et pour parfumer les plats." },
  { titre: "Le thym", texte: "Le thym est à la fois un condiment du cari et, en tisane, un remède de grand-mère pour la gorge." },
  { titre: "Savoir traditionnel", texte: "Ces usages viennent de la tradition. Pour une vraie maladie, on consulte un médecin ou un pharmacien." },
  { titre: "Le jardin créole", texte: "Dans le jardin créole, on trouve ensemble plantes à manger, à parfumer et à soigner, à portée de main de la cuisine." },
];
const DEFIS = [
  { txt: "Sers 5 tisanes parfaites", cle: "parfaites", cible: 5 },
  { txt: "Sers 6 clients sans en perdre", cle: "servis", cible: 6 },
  { txt: "Enchaîne 4 bonnes tisanes de suite", cle: "serie", cible: 4 },
];
const P = creerProgression("tisaneur", "Carnet du tisaneur", DEFIS, FAITS, "🍵");

type Client = { besoins: Besoin[]; t: number; pat: number; face: string };
class Tisaneur implements Jeu {
  L: number; H: number; pb: boolean; z: ReturnType<typeof disposition>;
  pot: string[] = []; client: Client | null = null; att = 1.2; servis = 0; parfaits = 0; perdus = 0; serie = 0; serieMax = 0; score = 0; t = 0; duree: number; total: number; fini = false; bulle = ""; tBulle = 0; sec = -1;
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme"; this.z = disposition(this.L, this.H, 7, 2, 2);
    this.total = 5 + Math.floor(niveau * 0.8); this.duree = this.total * (this.pb ? 11 : 15) + 10; this.hud();
  }
  hud() { this.c.hud({ score: this.score, temps: Math.max(0, this.duree - this.t), objectif: `${this.servis}/${this.total} servis`, info: this.serie >= 2 ? `Série ×${this.serie}` : "Compose la tisane" }); }
  redim(L: number, H: number) { this.L = L; this.H = H; this.z = disposition(L, H, 7, 2, 2); }
  nouveau() {
    const n = this.niveau >= 5 && this.c.rnd() < 0.5 ? 2 : 1, tous = Object.keys(NOM_BESOIN) as Besoin[], bs: Besoin[] = [];
    while (bs.length < n) { const b = tous[Math.floor(this.c.rnd() * tous.length)]; if (!bs.includes(b)) bs.push(b); }
    const pat = Math.max(8, (this.pb ? 14 : 20) - this.niveau * 0.6);
    this.client = { besoins: bs, t: 0, pat, face: ["👵🏽", "👴🏾", "👩🏽", "🧑🏾", "👧🏽", "👨🏽"][Math.floor(this.c.rnd() * 6)] }; this.pot = [];
  }
  down(x: number, y: number) {
    if (this.fini || !this.client) return;
    const i = this.z.boutons.findIndex((b) => dedans(b, x, y)); if (i < 0) return;
    this.c.sons.clic();
    if (i < 6) { const id = PLANTES[i].id; if (this.pot.includes(id)) this.pot = this.pot.filter((p) => p !== id); else if (this.pot.length < 2) this.pot.push(id); else this.pot = [this.pot[1], id]; return; }
    if (!this.pot.length) { this.c.fx.texte("Choisis une plante", this.L / 2, this.z.scene.y + 60, "#ffd0c0", 17); return; }
    this.servir(x, y);
  }
  servir(x: number, y: number) {
    const cl = this.client!, plantes = PLANTES.filter((p) => this.pot.includes(p.id));
    const couvre = cl.besoins.every((b) => plantes.some((p) => p.pour.includes(b))), inutile = plantes.some((p) => !p.pour.some((b) => cl.besoins.includes(b)));
    const bonus = Math.round(borne(1 - cl.t / cl.pat, 0, 1) * 60);
    if (couvre && !inutile) { this.parfaits++; this.serie++; this.serieMax = Math.max(this.serieMax, this.serie); const pts = 100 + bonus + this.serie * 10; this.score += pts; this.bulle = "Merci, ça va mieux !"; this.c.kw.ev("bonne", x, y, { points: pts }); this.c.sons.pop(Math.min(8, this.serie)); this.c.fx.texte(`+${pts}`, x, y - 30, "#bfffc8", 22); }
    else if (couvre) { this.serie = 0; this.score += 50; this.bulle = "Ça ira, merci. Une plante en trop !"; this.c.kw.ev("trouve", x, y, {}); }
    else { this.serie = 0; this.bulle = "Hum… ce n'était pas pour ça."; this.c.kw.ev("erreur", x, y, { grave: false }); this.c.sons.mauvais(); }
    this.servis++; this.tBulle = 1.2; this.client = null; this.att = 0.9; this.hud();
    if (this.servis >= this.total) this.finir();
  }
  maj(dt: number) {
    if (this.fini) return; this.t += dt; if (this.tBulle > 0) this.tBulle -= dt;
    if (!this.client) { this.att -= dt; if (this.att <= 0) this.nouveau(); }
    else { this.client.t += dt; if (this.client.t >= this.client.pat) { this.perdus++; this.serie = 0; this.servis++; this.bulle = "Tant pis, je repasserai…"; this.tBulle = 1.2; this.c.sons.mauvais(); this.client = null; this.att = 0.9; this.hud(); if (this.servis >= this.total) this.finir(); } }
    if (this.t >= this.duree && !this.fini) this.finir();
    const sec = Math.ceil(this.duree - this.t); if (sec !== this.sec) { this.sec = sec; this.hud(); }
  }
  finir() {
    this.fini = true; const ok = this.parfaits >= Math.ceil(this.total * 0.6);
    const b = P.bilan(this.score, { parfaites: this.parfaits, servis: this.servis - this.perdus, serie: this.serieMax }, this.c.rnd);
    this.c.fin({ gagne: ok, score: this.score, etoiles: ok ? etoiles3(this.parfaits, [Math.ceil(this.total * 0.6), Math.ceil(this.total * 0.8), this.total]) : 0, lignes: [`${this.parfaits} tisanes parfaites sur ${this.total} clients.`, ok ? "Les clients repartent contents." : "Il fallait plus de tisanes adaptées : regarde bien ce que chaque plante apporte.", "Savoir traditionnel : pour une vraie maladie, voir un médecin.", ...b.lignes], savoir: b.savoir });
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this, z = this.z, sc = z.scene;
    const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#9ad8a0"); bg.addColorStop(1, "#4a8a58"); ctx.fillStyle = bg; ctx.fillRect(0, 0, L, H);
    ctx.fillStyle = "rgba(255,248,230,0.85)"; arrondi(ctx, sc.x, sc.y, sc.w, sc.h, 16); ctx.fill();
    const cl = this.client, cx = sc.x + sc.w / 2;
    if (cl) {
      emoji(ctx, cl.face, sc.x + sc.w * 0.2, sc.y + sc.h * 0.34, Math.min(64, sc.h * 0.3));
      const k = borne(cl.t / cl.pat, 0, 1); ctx.fillStyle = "rgba(0,0,0,0.15)"; arrondi(ctx, sc.x + 12, sc.y + 10, sc.w - 24, 8, 4); ctx.fill(); ctx.fillStyle = k > 0.7 ? "#e8503a" : "#4fbf6a"; arrondi(ctx, sc.x + 12, sc.y + 10, Math.max(6, (sc.w - 24) * (1 - k)), 8, 4); ctx.fill();
      const bz = { x: sc.x + sc.w * 0.36, y: sc.y + 26, w: sc.w * 0.6, h: Math.max(40, sc.h * 0.36) };
      ctx.fillStyle = "#fff"; arrondi(ctx, bz.x, bz.y, bz.w, bz.h, 14); ctx.fill();
      paragrapheDans(ctx, `J'ai ${cl.besoins.map((b) => NOM_BESOIN[b]).join(" et ")}.`, { x: bz.x + 8, y: bz.y + 4, w: bz.w - 16, h: bz.h - 8 }, 18, "#3a2412", false);
    } else if (this.tBulle > 0) paragrapheDans(ctx, this.bulle, { x: sc.x + 10, y: sc.y + 24, w: sc.w - 20, h: sc.h * 0.3 }, 18, "#3a2412", false);
    const py = sc.y + sc.h * 0.72; ctx.fillStyle = "#8a5a3a"; ctx.beginPath(); ctx.ellipse(cx, py + 20, Math.min(70, sc.w * 0.22), 28, 0, 0, Math.PI); ctx.fill(); ctx.fillRect(cx - Math.min(70, sc.w * 0.22), py - 6, Math.min(140, sc.w * 0.44), 26);
    this.pot.forEach((id, i) => emoji(ctx, PLANTES.find((p) => p.id === id)!.ic, cx + (i - (this.pot.length - 1) / 2) * 44, py - 20 + Math.sin(this.t * 3 + i) * 3, 38));
    if (this.pot.length) texteContour(ctx, "Prépare ta tisane", cx, py + 52, 13, "#fff");
    z.boutons.forEach((b, i) => {
      if (i < 6) { const p = PLANTES[i], sel = this.pot.includes(p.id); bouton(ctx, b, `${p.ic} ${p.nom}`, { fond: sel ? "#ffe066" : p.fond, taille: 15, appui: sel ? 1 : 0 }); }
      else bouton(ctx, b, "🍵 Servir", { fond: this.pot.length ? "#ff9a5a" : "#e8e0d8", actif: !!this.pot.length, taille: 18 });
    });
    if (this.t < 8 && cl) { ctx.save(); ctx.globalAlpha = Math.min(1, 8 - this.t); texteContour(ctx, "Chaque plante soigne un petit mal : lis la demande", L / 2, sc.y + sc.h - 8, Math.min(14, L / 28), "#fff"); ctx.restore(); }
  }
}
const def: DefJeu = {
  id: "tisaneur", titre: "Tisaneur", accroche: "Compose la tisane qui convient avec les plantes péi.",
  regles: ["Un client te dit ce qui ne va pas.", "Choisis une ou deux plantes qui conviennent.", "Touche Servir avant qu'il perde patience."],
  modes: {
    trankil: ["Choisis une ou deux plantes puis sers.", "Les clients sont patients.", "Savoir traditionnel, pas un avis médical."],
    probleme: ["Choisis une ou deux plantes puis sers.", "Les clients s'impatientent vite.", "Les demandes se compliquent."],
  },
  themeFx: "flore", niveaux: 10, theme: THEMES.jardin, creer: (c, n) => new Tisaneur(c, n), progression: P.progression,
};
export default def;
