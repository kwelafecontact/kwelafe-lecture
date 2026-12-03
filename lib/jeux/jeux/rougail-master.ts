// Rougail Master : cuisine chrono. Chaque commande a sa recette (rougail saucisse, carri poulet, samoussas) :
// on ajoute les ingrédients dans l'ordre, et pour les samoussas on retire la friture au bon moment.
import { type Contexte, type DefJeu, type Jeu, THEMES, texteContour, arrondi } from "../commun/moteur2d";
import { creerProgression, etoiles3, bouton, dedans, disposition, emoji, consigne, borne, type Zone } from "../commun/action-pei";

const FAITS = [
  { titre: "Le rougail saucisse", texte: "Le rougail saucisse est un plat emblématique de l'île : des saucisses fumées rissolées, mijotées avec tomates, oignons, ail, gingembre et piment, servies avec du riz." },
  { titre: "Le carri poulet", texte: "Le carri (cari) est un plat mijoté aux épices : oignon, ail, gingembre, tomate et safran péi, ce curcuma qui colore la sauce. On le mange avec du riz et des grains." },
  { titre: "Le riz, base du repas", texte: "À La Réunion, le riz accompagne presque tous les plats. Avec les grains (haricots, lentilles) et le rougail, il forme un repas complet." },
  { titre: "Le safran péi", texte: "Le safran péi n'est pas le vrai safran : c'est le curcuma, une racine qui donne sa couleur jaune aux caris." },
  { titre: "Les samoussas", texte: "Venus d'Inde, les samoussas sont devenus une bouchée de fête dans l'île. On les mange chauds, avec une sauce piment." },
  { titre: "Le piment", texte: "Le piment est partout à La Réunion : on le met dans le rougail, ou on le sert à part en piment pilé. Attention, il peut être très fort !" },
];
const DEFIS = [
  { txt: "Sers 8 commandes en une partie", cle: "servis", cible: 8 },
  { txt: "Réussis 3 fritures de samoussas", cle: "fritures", cible: 3 },
  { txt: "Sers 4 commandes sans erreur d'affilée", cle: "serie", cible: 4 },
  { txt: "Atteins 1 000 points", cle: "score", cible: 1000 },
];
const P = creerProgression("rougail-master", "Carnet du cari", DEFIS, FAITS, "🍛");

const ING: Record<string, { e: string; nom: string }> = {
  saucisse: { e: "🌭", nom: "Saucisse" }, tomate: { e: "🍅", nom: "Tomate" }, oignon: { e: "🧅", nom: "Oignon" }, piment: { e: "🌶️", nom: "Piment" },
  poulet: { e: "🍗", nom: "Poulet" }, safran: { e: "🟡", nom: "Safran" }, riz: { e: "🍚", nom: "Riz" }, pate: { e: "🫓", nom: "Pâte" }, farce: { e: "🥔", nom: "Farce" },
};
const ORDRE_BOUTONS = ["saucisse", "tomate", "oignon", "piment", "poulet", "safran", "riz", "pate", "farce"];
type Recette = { id: string; nom: string; e: string; ing: string[]; friture?: boolean; niv: number };
const RECETTES: Recette[] = [
  { id: "rougail", nom: "Rougail saucisse", e: "🌭", ing: ["saucisse", "tomate", "oignon", "riz"], niv: 1 },
  { id: "carri", nom: "Carri poulet", e: "🍗", ing: ["poulet", "oignon", "tomate", "safran", "riz"], niv: 3 },
  { id: "samoussa", nom: "Samoussas", e: "🥟", ing: ["pate", "farce"], friture: true, niv: 5 },
  { id: "rougail2", nom: "Rougail piquant", e: "🌶️", ing: ["saucisse", "oignon", "tomate", "piment", "riz"], niv: 7 },
];
type Cmd = { r: Recette; fait: number; pat: number; max: number; ok: boolean };

class Rougail implements Jeu {
  L: number; H: number; pb: boolean;
  t = 0; duree: number; dispo: Recette[]; cmds: Cmd[] = []; prochain = 0.2; servis = 0; ratees = 0; erreurs = 0; serie = 0; serieMax = 0; fritures = 0; score = 0; fini = false; cible: number; appui = -1;
  friture: { k: number; sens: number; zone: number; v: number } | null = null; ingr: string[]; zone: Zone; boutons: Zone[]; paysage = false; combo = 0;
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme"; this.duree = this.pb ? 70 : 90;
    this.dispo = RECETTES.filter((r) => r.niv <= niveau); this.cible = 4 + Math.floor(niveau * 0.8);
    const util = new Set<string>(); this.dispo.forEach((r) => r.ing.forEach((i) => util.add(i))); this.ingr = ORDRE_BOUTONS.filter((i) => util.has(i));
    const d = disposition(c.L, c.H, this.ingr.length, 3, 2); this.zone = d.scene; this.boutons = d.boutons; this.paysage = d.paysage; this.hud();
  }
  hud() { this.c.hud({ score: this.score, temps: Math.max(0, this.duree - this.t), objectif: `${this.servis}/${this.cible} commandes`, info: this.serie >= 2 ? `Série ×${this.serie}` : "Ajoute les ingrédients dans l'ordre" }); }
  redim(L: number, H: number) { this.L = L; this.H = H; const d = disposition(L, H, this.ingr.length, 3, 2); this.zone = d.scene; this.boutons = d.boutons; this.paysage = d.paysage; }
  prochainIng() { const c = this.cmds[0]; return c && !this.friture ? c.r.ing[c.fait] : null; }
  down(x: number, y: number) {
    if (this.fini) return;
    if (this.friture) { this.retirer(); return; }
    for (let i = 0; i < this.ingr.length; i++) if (dedans(this.boutons[i], x, y)) { this.appui = i; setTimeout(() => (this.appui = -1), 110); this.ajouter(this.ingr[i], i); return; }
  }
  ajouter(id: string, bi: number) {
    const cm = this.cmds[0], b = this.boutons[bi], x = b.x + b.w / 2, y = b.y + b.h / 2; if (!cm) { this.c.sons.tic(); return; }
    if (cm.r.ing[cm.fait] !== id) { cm.pat -= 3; this.serie = 0; this.erreurs++; this.c.kw.ev("erreur", x, y, { grave: false }); this.c.sons.mauvais(); this.c.fx.texte("Pas celui-là !", this.zone.x + this.zone.w / 2, this.zone.y + this.zone.h * 0.55, "#ffd0c0", 20); this.hud(); return; }
    cm.fait++; this.c.sons.pop(cm.fait); this.c.kw.joue("jus", this.zone.x + this.zone.w / 2, this.zone.y + this.zone.h * 0.62, { intensite: 0.25 }); this.c.fx.gerbe(this.zone.x + this.zone.w / 2, this.zone.y + this.zone.h * 0.6, "#ffb347", 6, 160, 0);
    if (cm.fait >= cm.r.ing.length) { if (cm.r.friture) this.friture = { k: 0, sens: 1, zone: 0.3 + this.c.rnd() * 0.4, v: 0.95 - Math.min(0.35, this.niveau * 0.03) }; else this.servir(cm, 1); }
  }
  retirer() {
    const f = this.friture!, cm = this.cmds[0], bon = Math.abs(f.k - f.zone) < 0.14; this.friture = null;
    if (bon) { this.fritures++; this.servir(cm, 1.5); } else { this.erreurs++; this.serie = 0; this.c.sons.mauvais(); this.c.kw.ev("erreur", this.L / 2, this.H * 0.4, { grave: false }); this.c.fx.texte(f.k < f.zone ? "Trop tôt, c'est cru !" : "Trop tard, c'est brûlé !", this.L / 2, this.zone.y + this.zone.h * 0.55, "#ffd0c0", 20); this.cmds.shift(); this.ratees++; this.hud(); }
  }
  servir(cm: Cmd, m: number) {
    const rap = borne(cm.pat / cm.max, 0, 1), pts = Math.round((100 + rap * 60) * m * (1 + Math.floor(this.serie / 3) * 0.25)); this.score += pts; this.servis++; this.serie++; this.serieMax = Math.max(this.serieMax, this.serie);
    this.cmds.shift(); const x = this.zone.x + this.zone.w / 2, y = this.zone.y + this.zone.h * 0.4;
    this.c.kw.ev("trouve", x, y, { points: pts }); this.c.sons.bon(); this.c.fx.texte(`Servi ! +${pts}`, x, y, "#ffe066", 24); this.c.kw.joue("etoiles", x, y, { intensite: 0.4 });
    if (this.serie === 4) this.c.kw.comboMax(x, y - 30, "VLAP !"); this.hud();
  }
  maj(dt: number) {
    if (this.fini) return;
    this.t += dt; const f = this.friture; if (f) { f.k += f.sens * f.v * dt; if (f.k >= 1) { f.k = 1; f.sens = -1; } if (f.k <= 0) { f.k = 0; f.sens = 1; } }
    this.prochain -= dt; if (this.prochain <= 0 && this.cmds.length < 3) { const r = this.dispo[Math.floor(this.c.rnd() * this.dispo.length)], pat = (this.pb ? 16 : 24) + r.ing.length * 2; this.cmds.push({ r, fait: 0, pat, max: pat, ok: true }); this.prochain = (this.pb ? 3.2 : 4.4) - Math.min(1.6, this.niveau * 0.1); }
    const cm = this.cmds; if (!f) for (const c of cm) { c.pat -= dt; } else if (cm[1]) for (const c of cm.slice(1)) c.pat -= dt;
    for (const c of [...cm]) if (c.pat <= 0) { this.cmds.splice(this.cmds.indexOf(c), 1); this.ratees++; this.serie = 0; if (c === cm[0]) this.friture = null; this.c.kw.ev("erreur", this.L / 2, this.H * 0.3, { grave: false }); this.c.fx.texte("Le client est parti…", this.zone.x + this.zone.w / 2, this.zone.y + this.zone.h * 0.3, "#ffd0c0", 18); this.hud(); }
    if (this.t >= this.duree) this.finir();
  }
  finir() {
    this.fini = true; const ok = this.servis >= this.cible, e = !ok ? 0 : etoiles3(this.servis, [this.cible, this.cible + 3, this.cible + 6]);
    const b = P.bilan(this.score, { servis: this.servis, fritures: this.fritures, serie: this.serieMax, score: this.score }, this.c.rnd);
    this.c.fin({ gagne: ok, score: this.score, etoiles: e, lignes: [`${this.servis} commande${this.servis > 1 ? "s" : ""} servie${this.servis > 1 ? "s" : ""} sur ${this.cible} demandées`, ...(ok ? [] : ["Ajoute les ingrédients sans tarder, le client n'attend pas longtemps !"]), ...b.lignes], savoir: b.savoir });
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this, z = this.zone;
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#ffdca8"); g.addColorStop(1, "#c8682a"); ctx.fillStyle = g; ctx.fillRect(0, 0, L, H);
    ctx.save(); arrondi(ctx, z.x, z.y, z.w, z.h, 18); ctx.clip(); ctx.fillStyle = "rgba(60,30,10,0.25)"; ctx.fillRect(z.x, z.y, z.w, z.h);
    // tickets
    const n = this.cmds.length, tw = Math.min(150, (z.w - 12) / Math.max(1, Math.min(3, n)) - 8), th = Math.min(104, z.h * 0.42);
    this.cmds.forEach((c, i) => {
      const x = z.x + 8 + i * (tw + 8), y = z.y + 8, actif = i === 0, rap = borne(c.pat / c.max, 0, 1); ctx.save(); ctx.globalAlpha = actif ? 1 : 0.8; ctx.fillStyle = "#fffaf0"; arrondi(ctx, x, y, tw, th, 10); ctx.fill(); if (actif) { ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 3; ctx.stroke(); }
      emoji(ctx, c.r.e, x + 18, y + 20, 24); texteContour(ctx, c.r.nom, x + tw / 2 + 12, y + 20, Math.min(13, tw / 10), "#fff");
      c.r.ing.forEach((ing, k) => { const done = k < c.fait, col = Math.min(5, c.r.ing.length), sz = Math.min(22, (tw - 12) / col); emoji(ctx, ING[ing].e, x + 6 + sz / 2 + k * sz, y + 54, sz * 0.8, 0, done ? 0.3 : 1); if (done) { ctx.strokeStyle = "#3aa85a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 6 + k * sz + 2, y + 54); ctx.lineTo(x + 6 + k * sz + sz * 0.4, y + 62); ctx.lineTo(x + 6 + k * sz + sz * 0.9, y + 46); ctx.stroke(); } });
      ctx.fillStyle = "rgba(0,0,0,0.2)"; arrondi(ctx, x + 6, y + th - 14, tw - 12, 7, 3); ctx.fill(); ctx.fillStyle = rap > 0.5 ? "#4acf70" : rap > 0.25 ? "#ffd23f" : "#e84a3a"; arrondi(ctx, x + 6, y + th - 14, Math.max(4, (tw - 12) * rap), 7, 3); ctx.fill(); ctx.restore();
    });
    // marmite
    const mx = z.x + z.w / 2, my = z.y + z.h * 0.72, r = Math.min(50, z.h * 0.18);
    ctx.fillStyle = "#2a2420"; ctx.beginPath(); ctx.ellipse(mx, my, r * 1.3, r * 0.6, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#1a1612"; arrondi(ctx, mx - r * 1.3, my, r * 2.6, r * 0.7, r * 0.3); ctx.fill();
    const cm = this.cmds[0]; if (cm) { for (let k = 0; k < cm.fait; k++) emoji(ctx, ING[cm.r.ing[k]].e, mx - r * 0.8 + (k % 4) * r * 0.5, my - 2 + Math.sin(this.t * 5 + k) * 3, r * 0.5); }
    for (let i = 0; i < 3; i++) { const k = (this.t * 0.7 + i / 3) % 1; ctx.fillStyle = `rgba(255,255,255,${0.4 * (1 - k)})`; ctx.beginPath(); ctx.arc(mx + (i - 1) * r * 0.5, my - r * 0.5 - k * 40, 6 + k * 8, 0, 7); ctx.fill(); }
    if (this.friture) {
      const f = this.friture, bw = Math.min(z.w * 0.8, 260), bx = z.x + (z.w - bw) / 2, by = z.y + z.h * 0.56;
      ctx.fillStyle = "rgba(0,0,0,0.5)"; arrondi(ctx, bx, by, bw, 18, 9); ctx.fill(); ctx.fillStyle = "#3aa85a"; ctx.fillRect(bx + bw * (f.zone - 0.14), by + 2, bw * 0.28, 14); ctx.fillStyle = "#fff"; ctx.fillRect(bx + bw * f.k - 3, by - 4, 6, 26); texteContour(ctx, "Touche quand c'est doré !", z.x + z.w / 2, by - 14, Math.min(15, z.w / 20), "#fff");
    }
    if (this.t < 8) { ctx.save(); ctx.globalAlpha = Math.min(1, 8 - this.t); consigne(ctx, "Touche les ingrédients dans l'ordre du ticket", z.x + z.w / 2, z.y + z.h * 0.84, Math.min(15, z.w / 22), z.w - 20); ctx.restore(); }
    ctx.restore();
    const suiv = this.prochainIng();
    this.ingr.forEach((id, i) => { const on = suiv === id; bouton(ctx, this.boutons[i], `${ING[id].e} ${ING[id].nom}`, { fond: on ? "#ffe066" : "#fffaf0", actif: !this.friture, appui: this.appui === i ? 1 : 0, taille: 14 }); if (on) { ctx.save(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.shadowColor = "#ffe066"; ctx.shadowBlur = 14; const b = this.boutons[i]; arrondi(ctx, b.x - 2, b.y - 2, b.w + 4, b.h + 4, Math.min(18, b.h / 2)); ctx.stroke(); ctx.restore(); } });
  }
}

const def: DefJeu = {
  id: "rougail-master",
  titre: "Rougail Master",
  accroche: "Rougail saucisse, carri poulet, samoussas : cuisine contre la montre.",
  regles: ["Chaque commande a son ticket avec les ingrédients.", "Touche les ingrédients dans l'ordre (le prochain brille).", "Pour les samoussas, touche quand la friture est dorée."],
  modes: {
    trankil: ["Touche les ingrédients dans l'ordre du ticket.", "Les clients attendent longtemps.", "Le prochain ingrédient brille pour t'aider."],
    probleme: ["Touche les ingrédients dans l'ordre du ticket.", "Les clients sont pressés.", "Enchaîne les commandes pour gagner plus de points."],
  },
  themeFx: "reunion",
  niveaux: 12,
  theme: THEMES.marche,
  creer: (c, n) => new Rougail(c, n),
  progression: P.progression,
};
export default def;
