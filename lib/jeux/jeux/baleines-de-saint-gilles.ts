// Baleines de Saint-Gilles : la saison des baleines à bosse. Depuis ton bateau, photographie souffles, dos et sauts au bon moment,
// sans jamais déranger les animaux : les clics dans le vide font fuir les baleines.
import { type Contexte, type DefJeu, type Jeu, THEMES, arrondi, texteContour } from "../commun/moteur2d";
import { creerProgression, etoiles3, emoji, borne, consigne } from "../commun/action-pei";

const FAITS = [
  { titre: "La saison des baleines", texte: "Les baleines à bosse viennent dans les eaux chaudes de La Réunion de juin à octobre, pour mettre bas ou s'accoupler. Elles se nourrissent dans les eaux froides de l'Antarctique." },
  { titre: "Respecter la distance", texte: "À La Réunion, un bateau ne doit pas s'approcher à moins de 100 mètres d'une baleine, et il doit ralentir dans la zone autour d'elle." },
  { titre: "Mère et baleineau", texte: "Les femelles viennent mettre bas dans les eaux chaudes. Les baleineaux tètent et prennent des forces avant le long voyage de retour." },
  { titre: "Le saut", texte: "Une baleine à bosse peut sortir presque tout son corps de l'eau en sautant. On appelle ce geste un « breach »." },
  { titre: "Le souffle", texte: "On repère souvent une baleine à son souffle : un jet de vapeur d'eau qui monte quand elle vient respirer." },
  { titre: "Les dauphins", texte: "Des dauphins vivent toute l'année dans les eaux réunionnaises, alors que les baleines à bosse ne sont là qu'en hiver austral." },
];
const DEFIS = [
  { txt: "Prends 6 belles photos", cle: "photos", cible: 6 },
  { txt: "Photographie 2 sauts", cle: "sauts", cible: 2 },
  { txt: "Termine sans déranger une seule baleine", cle: "calme", cible: 1 },
];
const P = creerProgression("baleines-de-saint-gilles", "Carnet des baleines", DEFIS, FAITS, "🐋");
type Type = "dos" | "queue" | "saut" | "mere" | "dauphin";
const TYPES: Record<Type, { ic: string; nom: string; pts: number; duree: number }> = {
  dos: { ic: "🐋", nom: "Dos de baleine", pts: 80, duree: 1.4 },
  queue: { ic: "🐳", nom: "Coup de queue", pts: 110, duree: 1.2 },
  saut: { ic: "🐋", nom: "Saut !", pts: 200, duree: 0.9 },
  mere: { ic: "🐳", nom: "Mère et baleineau", pts: 160, duree: 1.5 },
  dauphin: { ic: "🐬", nom: "Dauphins", pts: 70, duree: 1.0 },
};
type Anim = { type: Type; x: number; y: number; t: number; pris: boolean; sz: number };

class Baleines implements Jeu {
  L: number; H: number; pb: boolean; t = 0; duree: number; obj: number; anims: Anim[] = []; prochain = 0.8; score = 0; photos = 0; sauts = 0; derange = 0; fini = false; flash = 0; sec = -1; vague = 0; calme = 0;
  constructor(private c: Contexte, private niveau: number) { this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme"; this.duree = this.pb ? 40 : 50; this.obj = 5 + Math.floor(niveau * 0.8); this.hud(); }
  hud() { this.c.hud({ score: this.score, temps: Math.max(0, this.duree - this.t), objectif: `${this.photos}/${this.obj} photos`, info: this.derange ? `${this.derange} dérangement${this.derange > 1 ? "s" : ""}` : "Sans déranger" }); }
  redim(L: number, H: number) { this.L = L; this.H = H; }
  mer() { const top = Math.max(150, this.H * 0.24); return { x: 20, y: top, w: this.L - 40, h: this.H - top - 90 }; }
  down(x: number, y: number) {
    if (this.fini) return; this.flash = 0.15;
    let cible: Anim | null = null, dm = 1e9; for (const a of this.anims) { if (a.pris) continue; const d = Math.hypot(a.x - x, a.y - y); if (d < dm) { dm = d; cible = a; } }
    if (!cible || dm > cible.sz * 1.0) {
      this.derange++; this.calme = 1.6; for (const a of this.anims) a.t = Math.max(a.t, TYPES[a.type].duree * 0.8);
      this.c.kw.ev("erreur", x, y, { grave: false }); this.c.sons.mauvais(); this.c.fx.texte("Chut ! Tu les déranges", x, y - 30, "#ffd0c0", 17); this.hud(); return;
    }
    const T = TYPES[cible.type], k = cible.t / T.duree;
    if (k < 0.3 || k > 0.85) { this.c.fx.texte(k < 0.3 ? "Trop tôt" : "Trop tard", cible.x, cible.y - 40, "#ffe9c0", 16); this.c.sons.tic(); return; }
    cible.pris = true; const pts = T.pts; this.score += pts; this.photos++; if (cible.type === "saut") this.sauts++;
    this.c.kw.ev(cible.type === "saut" ? "pepite" : "bonne", cible.x, cible.y, { points: pts }); this.c.kw.joue("vague", cible.x, cible.y, { intensite: 0.5 }); this.c.sons.pop(Math.min(8, this.photos));
    this.c.fx.texte(`${T.nom} ! +${pts}`, cible.x, cible.y - 44, "#bfffc8", 17); this.hud();
  }
  maj(dt: number) {
    if (this.fini) return; this.t += dt; this.vague += dt; if (this.flash > 0) this.flash -= dt; if (this.calme > 0) this.calme -= dt;
    this.prochain -= dt;
    if (this.prochain <= 0 && this.calme <= 0) {
      const m = this.mer(), r = this.c.rnd(), type: Type = r < 0.2 + this.niveau * 0.02 ? "saut" : r < 0.4 ? "queue" : r < 0.55 ? "mere" : r < 0.7 ? "dauphin" : "dos";
      const sz = 52 + this.c.rnd() * 22; this.anims.push({ type, x: m.x + sz + this.c.rnd() * (m.w - 2 * sz), y: m.y + sz + this.c.rnd() * (m.h - 2 * sz), t: 0, pris: false, sz });
      this.prochain = Math.max(0.5, (this.pb ? 1.1 : 1.5) - this.niveau * 0.06) * (0.7 + this.c.rnd() * 0.6);
    } else if (this.prochain <= 0) this.prochain = 0.3;
    const vit = 1 + this.niveau * 0.04 + (this.pb ? 0.2 : 0); for (const a of this.anims) a.t += dt * vit;
    this.anims = this.anims.filter((a) => a.t < TYPES[a.type].duree + 0.6);
    const sec = Math.ceil(this.duree - this.t); if (sec !== this.sec) { this.sec = sec; this.hud(); }
    if (this.t >= this.duree) this.finir();
  }
  finir() {
    this.fini = true; const ok = this.photos >= this.obj;
    const b = P.bilan(this.score, { photos: this.photos, sauts: this.sauts, calme: this.derange === 0 && this.photos > 0 ? 1 : 0 }, this.c.rnd);
    this.c.fin({ gagne: ok, score: this.score, etoiles: ok ? etoiles3(this.photos - this.derange, [this.obj, Math.round(this.obj * 1.3), Math.round(this.obj * 1.6)]) : 0, lignes: [`${this.photos} belles photos, ${this.derange} dérangement${this.derange > 1 ? "s" : ""}.`, ok ? "Une belle sortie en mer !" : `Il fallait ${this.obj} photos : attends le souffle, puis touche la baleine quand elle sort.`, "Dans la vraie vie, le bateau reste à plus de 100 mètres des baleines.", ...b.lignes], savoir: b.savoir });
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this, m = this.mer();
    const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#bfe8f8"); bg.addColorStop(0.3, "#4ab8d8"); bg.addColorStop(1, "#14507a"); ctx.fillStyle = bg; ctx.fillRect(0, 0, L, H);
    ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 2; for (let i = 0; i < 10; i++) { const y = m.y + (i / 10) * m.h + 8; ctx.beginPath(); for (let x = 0; x <= L; x += 14) { const yy = y + Math.sin(x * 0.04 + this.vague * 1.6 + i) * 4; x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy); } ctx.stroke(); }
    for (const a of this.anims) {
      const T = TYPES[a.type], k = a.t / T.duree, souffle = k < 0.3, haut = borne(Math.sin(borne((k - 0.1) / 0.8, 0, 1) * Math.PI), 0, 1);
      if (souffle) { ctx.fillStyle = `rgba(255,255,255,${0.7 - k})`; ctx.beginPath(); ctx.arc(a.x, a.y - 10 - k * 60, 10 + k * 40, 0, 7); ctx.fill(); }
      else if (!a.pris) { ctx.save(); ctx.beginPath(); ctx.rect(a.x - a.sz, a.y - a.sz * 1.4, a.sz * 2, a.sz * 1.4 + 8); ctx.clip(); emoji(ctx, T.ic, a.x, a.y + a.sz * 0.4 - haut * a.sz * (a.type === "saut" ? 1.2 : 0.7), a.sz); ctx.restore(); if (k > 0.3 && k < 0.85) { ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(a.x, a.y - a.sz * 0.2, a.sz * 0.9, 0, 7); ctx.stroke(); } }
      ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(a.x, a.y + a.sz * 0.35, a.sz * (0.6 + k * 0.5), a.sz * 0.2 * (0.6 + k * 0.5), 0, 0, 7); ctx.stroke();
    }
    const by = H - 62 + Math.sin(this.vague * 2) * 3; emoji(ctx, "⛵", L / 2, by, 56);
    if (this.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${this.flash * 3})`; ctx.fillRect(0, 0, L, H); }
    if (this.t < 7) { ctx.save(); ctx.globalAlpha = Math.min(1, 7 - this.t); consigne(ctx, "Touche la baleine quand elle sort de l'eau, pas avant", L / 2, Math.max(140, H * 0.2), Math.min(16, L / 24), L - 70); ctx.restore(); }
    texteContour(ctx, `📷 ${this.photos}/${this.obj}`, L / 2, H - 14, 14, "#fff");
  }
}
const def: DefJeu = {
  id: "baleines-de-saint-gilles", titre: "Baleines de Saint-Gilles", accroche: "Photographie la saison des baleines depuis ton bateau.",
  regles: ["Un souffle annonce une baleine.", "Touche-la quand elle sort de l'eau.", "Ne touche pas l'eau vide : tu les dérangerais."],
  modes: {
    trankil: ["Touche la baleine quand elle sort de l'eau.", "Elles restent plus longtemps.", "Un clic dans le vide les fait fuir un instant."],
    probleme: ["Touche la baleine quand elle sort de l'eau.", "Elles plongent plus vite.", "Les sauts rapportent beaucoup."],
  },
  themeFx: "lagon", niveaux: 8, theme: THEMES.lagon, creer: (c, n) => new Baleines(c, n), progression: P.progression,
};
export default def;
