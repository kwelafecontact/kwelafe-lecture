// Marché forain : tu tiens un étal au marché de Saint-Paul. Les clients arrivent avec leur commande, tu les sers vite,
// tu remplis l'étal quand il est vide, et tes gains de la journée servent à améliorer l'étal pour les jours suivants.
import { type Contexte, type DefJeu, type Jeu, THEMES, texteContour, arrondi } from "../commun/moteur2d";
import { creerProgression, creerBoutique, etoiles3, bouton, dedans, disposition, emoji, consigne, borne, type Zone } from "../commun/action-pei";

const FAITS = [
  { titre: "Le marché forain de Saint-Paul", texte: "Le grand marché de Saint-Paul se tient le vendredi et le samedi, près du front de mer. On y trouve fruits, légumes, épices, artisanat et plats à emporter." },
  { titre: "Des fruits de saison", texte: "Les étals changent avec les saisons : letchis et mangues à la fin de l'année, ananas Victoria presque toute l'année, fruits de la passion en été." },
  { titre: "L'ananas Victoria", texte: "L'ananas Victoria de La Réunion est petit, sucré et parfumé. Il est cultivé surtout dans l'est de l'île." },
  { titre: "Les brèdes", texte: "Les brèdes sont des feuilles cuisinées en rougail ou en bouillon : brède morelle, brède chouchou, brède mafane. Elles sont très présentes dans la cuisine réunionnaise." },
  { titre: "Piments et épices", texte: "Sur les marchés, on vend du piment, du safran péi, du gingembre et du curcuma, qui donnent leur goût aux rougails et aux caris." },
  { titre: "Les samoussas", texte: "Les samoussas sont de petits triangles frits à la farce de légumes, de poulet ou de fromage. Ils font partie des bouchées du marché." },
];
const DEFIS = [
  { txt: "Sers 15 clients en une journée", cle: "clients", cible: 15 },
  { txt: "Gagne 120 pièces en une journée", cle: "gain", cible: 120 },
  { txt: "Sers 5 clients avant qu'ils s'impatientent", cle: "rapides", cible: 5 },
  { txt: "Vends 10 mangues", cle: "mangue", cible: 10 },
];
const P = creerProgression("marche-forain", "Carnet du marché", DEFIS, FAITS, "🧺");
const B = creerBoutique("marche-forain", [
  { id: "etal", ic: "🧺", nom: "Grand étal", txt: "Plus de stock à chaque remplissage.", prix: [40, 90, 180] },
  { id: "panneau", ic: "🪧", nom: "Panneau coloré", txt: "Les clients arrivent plus souvent.", prix: [50, 120] },
  { id: "balance", ic: "⚖️", nom: "Belle balance", txt: "Chaque vente rapporte un peu plus.", prix: [60, 140, 260] },
  { id: "pourboire", ic: "💛", nom: "Sourire du marchand", txt: "Les clients patients laissent plus de pourboire.", prix: [45, 110] },
]);
const PRODUITS = [{ id: "mangue", e: "🥭", nom: "Mangue", prix: 4 }, { id: "ananas", e: "🍍", nom: "Ananas", prix: 5 }, { id: "brede", e: "🥬", nom: "Brèdes", prix: 3 }, { id: "piment", e: "🌶️", nom: "Piments", prix: 3 }, { id: "samoussa", e: "🥟", nom: "Samoussas", prix: 6 }, { id: "coco", e: "🥥", nom: "Coco", prix: 5 }];
const GENS = ["#e0503a", "#3a7ae0", "#d89a20", "#3aa868", "#b050c8", "#e07a3a"];

type Client = { id: number; veut: number[]; pat: number; max: number; x: number; coul: string; sorti?: number; ok?: boolean };

class Marche implements Jeu {
  L: number; H: number; pb: boolean;
  t = 0; duree = 60; prods: typeof PRODUITS; stock: number[]; gain = 0; clients: Client[] = []; prochain = 1; n = 0; servis = 0; rapides = 0; ventes: Record<string, number> = {}; fini = false; score = 0; cible: number; appui = -1;
  zone: Zone; boutons: Zone[]; paysage = false; cash = 0;
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme";
    this.prods = PRODUITS.slice(0, Math.min(6, 3 + Math.floor((niveau - 1) / 2) + 1)); this.cible = 60 + niveau * 18;
    const cap = this.cap(); this.stock = this.prods.map(() => cap);
    const d = disposition(c.L, c.H, this.prods.length, 3); this.zone = d.scene; this.boutons = d.boutons; this.paysage = d.paysage; this.hud();
  }
  cap() { return 6 + B.niveau("etal") * 3; }
  hud() { this.c.hud({ score: Math.round(this.gain), temps: Math.max(0, this.duree - this.t), objectif: `${Math.round(this.gain)}/${this.cible} 🪙`, info: `${this.servis} client${this.servis > 1 ? "s" : ""} servi${this.servis > 1 ? "s" : ""}` }); }
  redim(L: number, H: number) { this.L = L; this.H = H; const d = disposition(L, H, this.prods.length, 3); this.zone = d.scene; this.boutons = d.boutons; this.paysage = d.paysage; }
  down(x: number, y: number) {
    if (this.fini) return;
    for (let i = 0; i < this.prods.length; i++) if (dedans(this.boutons[i], x, y)) { this.appui = i; setTimeout(() => (this.appui = -1), 120); this.vendre(i); return; }
  }
  vendre(i: number) {
    const b = this.boutons[i], p = this.prods[i];
    if (this.stock[i] <= 0) {
      const prix = 4; if (this.gain >= prix) { this.gain -= prix; this.stock[i] = this.cap(); this.c.sons.pop(1); this.c.fx.texte(`Étal rempli −${prix} 🪙`, b.x + b.w / 2, b.y - 8, "#fff6b0", 16); this.hud(); } else this.c.sons.tic();
      return;
    }
    const cl = this.clients.find((k) => !k.sorti && k.veut.includes(i)); if (!cl) { this.c.sons.tic(); this.c.fx.texte("Personne ne le demande", b.x + b.w / 2, b.y - 8, "#fff", 14); return; }
    cl.veut.splice(cl.veut.indexOf(i), 1); this.stock[i]--; const prix = Math.round(p.prix * (1 + 0.12 * B.niveau("balance"))); this.gain += prix; this.ventes[p.id] = (this.ventes[p.id] || 0) + 1;
    const x = this.cx(cl), y = this.zone.y + this.zone.h * 0.45; this.c.sons.piece(); this.c.kw.ev("bonne", x, y, { points: prix }); this.c.fx.texte(`+${prix}`, x, y - 36, "#ffe066", 20);
    if (!cl.veut.length) {
      cl.sorti = 0.6; cl.ok = true; this.servis++; const pat = cl.pat / cl.max; const tip = pat > 0.5 ? Math.round(2 + 3 * B.niveau("pourboire") * pat) : 0; if (pat > 0.5) this.rapides++; if (tip) { this.gain += tip; this.c.fx.texte(`Pourboire +${tip}`, x, y - 62, "#bfffc8", 16); }
      this.c.kw.joue("etoiles", x, y, { intensite: 0.4 }); if (this.servis % 5 === 0) this.c.kw.comboMax(x, y - 30, "OTÉ !");
    }
    this.score = Math.round(this.gain); this.hud();
  }
  cx(cl: Client) { const z = this.zone, n = 4, i = this.clients.filter((k) => !k.sorti || k === cl).indexOf(cl); return z.x + z.w * (0.14 + 0.24 * borne(i < 0 ? 0 : i, 0, n - 1)); }
  maj(dt: number) {
    if (this.fini) return;
    this.t += dt;
    this.prochain -= dt;
    if (this.prochain <= 0 && this.clients.filter((k) => !k.sorti).length < 4) {
      const nb = this.c.rnd() < 0.3 + this.niveau * 0.03 ? 2 : 1, veut: number[] = []; for (let i = 0; i < nb; i++) veut.push(Math.floor(this.c.rnd() * this.prods.length));
      const pat = (this.pb ? 11 : 17) - Math.min(3, this.niveau * 0.2) + nb * 3; this.clients.push({ id: ++this.n, veut, pat, max: pat, x: 0, coul: GENS[this.n % GENS.length] });
      this.prochain = Math.max(1.3, (this.pb ? 2.8 : 3.6) - this.niveau * 0.09) * Math.pow(0.9, B.niveau("panneau")) * (0.7 + this.c.rnd() * 0.6);
    }
    for (const k of this.clients) {
      if (k.sorti != null) { k.sorti -= dt; continue; }
      k.pat -= dt;
      if (k.pat <= 0) { k.sorti = 0.6; k.ok = false; this.c.kw.ev("erreur", this.cx(k), this.zone.y + this.zone.h * 0.45, { grave: false }); this.c.fx.texte("Parti fâché…", this.cx(k), this.zone.y + this.zone.h * 0.3, "#ffd0c0", 16); }
    }
    this.clients = this.clients.filter((k) => k.sorti == null || k.sorti > 0);
    if (this.t >= this.duree) this.finir();
  }
  finir() {
    this.fini = true; const g = Math.round(this.gain), ok = g >= this.cible, e = !ok ? 0 : etoiles3(g, [this.cible, Math.round(this.cible * 1.4), Math.round(this.cible * 1.9)]);
    B.gagner(g); const b = P.bilan(g, { clients: this.servis, gain: g, rapides: this.rapides, mangue: this.ventes.mangue || 0 }, this.c.rnd);
    this.c.fin({ gagne: ok, score: g, etoiles: e, lignes: [`${g} pièces gagnées, ${this.servis} clients servis`, ok ? `Gains ajoutés à ta caisse (${B.pieces()} 🪙) : améliore l'étal dans la boutique.` : `Il fallait ${this.cible} pièces : sers plus vite, et remplis l'étal avant qu'il soit vide.`, ...b.lignes], savoir: b.savoir });
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this, z = this.zone;
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#ffd8a0"); g.addColorStop(1, "#e8905a"); ctx.fillStyle = g; ctx.fillRect(0, 0, L, H);
    ctx.save(); arrondi(ctx, z.x, z.y, z.w, z.h, 18); ctx.clip();
    ctx.fillStyle = "#9ad8f0"; ctx.fillRect(z.x, z.y, z.w, z.h * 0.35); ctx.fillStyle = "#e8c890"; ctx.fillRect(z.x, z.y + z.h * 0.55, z.w, z.h * 0.45);
    // auvent de l'étal
    const ay = z.y + z.h * 0.06; for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? "#fff" : "#e84a3a"; ctx.fillRect(z.x + (z.w / 8) * i, ay, z.w / 8 + 1, z.h * 0.12); }
    // clients
    const vis = this.clients; vis.forEach((k) => {
      const x = this.cx(k), y = z.y + z.h * 0.46, fuite = k.sorti != null ? (1 - k.sorti / 0.6) : 0, ox = fuite * (k.ok ? 30 : -30); ctx.save(); ctx.globalAlpha = 1 - fuite * 0.8; ctx.translate(x + ox, y);
      ctx.fillStyle = k.coul; arrondi(ctx, -14, -6, 28, 38, 9); ctx.fill(); ctx.fillStyle = "#e8c098"; ctx.beginPath(); ctx.arc(0, -16, 12, 0, 7); ctx.fill(); ctx.fillStyle = "#3a2a1a"; ctx.beginPath(); ctx.arc(0, -20, 12, Math.PI, 0); ctx.fill();
      const w = Math.max(54, k.veut.length * 34 + 16); ctx.fillStyle = "rgba(255,255,255,0.95)"; arrondi(ctx, -w / 2, -78, w, 34, 12); ctx.fill(); k.veut.forEach((v, i) => emoji(ctx, this.prods[v].e, -w / 2 + 8 + 17 + i * 34, -61, 24));
      const pa = borne(k.pat / k.max, 0, 1); ctx.fillStyle = "rgba(0,0,0,0.3)"; arrondi(ctx, -22, 38, 44, 6, 3); ctx.fill(); ctx.fillStyle = pa > 0.5 ? "#4acf70" : pa > 0.25 ? "#ffd23f" : "#e84a3a"; arrondi(ctx, -22, 38, Math.max(4, 44 * pa), 6, 3); ctx.fill(); ctx.restore();
    });
    if (!this.clients.length) texteContour(ctx, "Les clients arrivent…", z.x + z.w / 2, z.y + z.h * 0.46, Math.min(18, z.w / 16), "#fff");
    if (this.t < 7) { ctx.save(); ctx.globalAlpha = Math.min(1, 7 - this.t); consigne(ctx, "Touche le produit que le client demande", z.x + z.w / 2, z.y + z.h * 0.8, Math.min(16, z.w / 22), z.w - 20); ctx.restore(); }
    ctx.restore();
    this.prods.forEach((p, i) => { const vide = this.stock[i] <= 0; bouton(ctx, this.boutons[i], vide ? `${p.e} Remplir · 4 🪙` : `${p.e} ${this.stock[i]}`, { fond: vide ? "#ffb08a" : "#ffe08a", actif: vide ? this.gain >= 4 : true, appui: this.appui === i ? 1 : 0, taille: 17 }); });
  }
}

const def: DefJeu = {
  id: "marche-forain",
  titre: "Marché forain",
  accroche: "Tiens un étal au marché de Saint-Paul.",
  regles: ["Un client arrive avec sa commande.", "Touche le produit demandé pour le servir.", "Remplis l'étal quand il est vide, et améliore-le avec tes gains."],
  modes: {
    trankil: ["Touche le produit que le client demande.", "Les clients sont patients.", "Améliore l'étal avec tes gains, jour après jour."],
    probleme: ["Touche le produit que le client demande.", "Les clients s'impatientent vite.", "Les clients servis vite laissent un pourboire."],
  },
  themeFx: "reunion",
  niveaux: 12,
  theme: THEMES.marche,
  creer: (c, n) => new Marche(c, n),
  progression: {
    ...P.progression,
    monnaie: () => `${B.monnaie()}`,
    boutique: () => B.boutique(),
    acheter: (id) => B.acheter(id),
  },
};
export default def;
