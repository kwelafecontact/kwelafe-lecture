// Usine de canne : une campagne sucrière de deux minutes. On coupe la canne d'un toucher, on embauche des coupeurs,
// on achète le cachalot (camion), la sucrerie et la distillerie : chaque étape fait grimper la valeur de la canne.
// Illustrations de la bibliothèque Kwélafé (cannes, cachalot, canne dorée, moulin, turbine, alambic).
import { type Contexte, type DefJeu, type Jeu, THEMES, texteContour, arrondi, sprite } from "../commun/moteur2d";
import { creerProgression, etoiles3, bouton, dedans, disposition, consigne, type Zone } from "../commun/action-pei";

const KK = "/jeux-3d/koup-kann-v2/", AT = "/jeux-3d/commun/atelier/";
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
const SEUILS: [number, number, number] = [1500, 4000, 9000];
const OR = "#f2b630", ROUGE = "#c8402b", VERT = "#3f8a3a", BLEU = "#1f5f8b", TERRE = "#6b4a32";
type Tige = { x: number; y: number; k: number; coupe: number };

class Usine implements Jeu {
  L: number; H: number; pb: boolean;
  t = 0; duree: number; argent = 0; total = 0; coupeurs = 0; machette = 0; camion = 0; sucrerie = false; distillerie = false;
  dore: { x: number; y: number; vie: number } | null = null; doreDans = 14; doreBonus = 0; dores = 0; fini = false; appui = -1; coups: { x: number; y: number; t: number }[] = []; fumee = 0; acc = 0;
  zone: Zone; boutons: Zone[]; paysage = false; coupe = 0; tiges: Tige[] = []; entree = 0; minuteurs: ReturnType<typeof setTimeout>[] = [];
  constructor(private c: Contexte, _n: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme"; this.duree = this.pb ? 120 : 150;
    const d = disposition(c.L, c.H, 5); this.zone = d.scene; this.boutons = d.boutons; this.paysage = d.paysage; this.semer(); this.hud();
  }
  valeur() { return (1 + (this.sucrerie ? 1 : 0) + (this.distillerie ? 2 : 0)) * (1 + 0.2 * this.camion) * (this.doreBonus > 0 ? 5 : 1); }
  prix(i: number) { return [Math.round(20 * Math.pow(1.6, this.coupeurs)), Math.round(40 * Math.pow(2.1, this.machette)), Math.round(120 * Math.pow(2.4, this.camion)), 500, 2500][i]; }
  plein(i: number) { return (i === 0 && this.coupeurs >= 12) || (i === 1 && this.machette >= 5) || (i === 2 && this.camion >= 5); }
  possible(i: number) { return this.argent >= this.prix(i) && !this.plein(i) && !(i === 3 && this.sucrerie) && !(i === 4 && (this.distillerie || !this.sucrerie)); }
  hud() { this.c.hud({ score: Math.floor(this.total), temps: Math.max(0, this.duree - this.t) }); }
  /** Cases du champ : trois rangs de tiges, de l'arrière vers l'avant. */
  semer() {
    const z = this.zone, h = this.hTige(), w = h * 0.4, cols = Math.max(4, Math.floor(z.w / (w * 0.85)));
    this.tiges = [];
    for (let r = 0; r < 3; r++) for (let i = 0; i < cols; i++) this.tiges.push({ x: z.x + (z.w * (i + 0.5 + (r % 2) * 0.5)) / (cols + 0.5), y: z.y + z.h * (0.66 + r * 0.14), k: (i + r) % 3, coupe: -1 });
  }
  hTige() { return Math.max(70, Math.min(190, this.zone.h * 0.34)); }
  redim(L: number, H: number) { this.L = L; this.H = H; const d = disposition(L, H, 5); this.zone = d.scene; this.boutons = d.boutons; this.paysage = d.paysage; this.semer(); }
  down(x: number, y: number) {
    if (this.fini) return;
    for (let i = 0; i < 5; i++) if (dedans(this.boutons[i], x, y)) { this.appui = i; this.minuteurs.push(setTimeout(() => (this.appui = -1), 120)); this.acheter(i); return; }
    if (this.dore && Math.hypot(this.dore.x - x, this.dore.y - y) < 60) { this.dores++; this.doreBonus = 8; this.c.kw.ev("pepite", this.dore.x, this.dore.y, { points: 0 }); this.c.fx.etoiles(this.dore.x, this.dore.y, 12); this.dore = null; this.c.kw.banniere("Canne dorée ! Gains ×5", 0.7); this.c.sons.piece(); this.hud(); return; }
    if (dedans(this.zone, x, y)) this.couper(x, y);
  }
  couper(x: number, y: number) {
    const g = this.valeur() * (1 + 0.5 * this.machette); this.argent += g; this.total += g; this.coupe++;
    this.coups.push({ x, y, t: 0 }); this.c.sons.pop(this.coupe % 8); this.c.kw.joue("feuilles", x, y, { intensite: 0.3 }); this.c.fx.texte(`+${Math.round(g)}`, x, y - 20, "#ffe066", 20);
    const proches = this.tiges.filter((q) => q.coupe < 0 && Math.abs(q.x - x) < this.hTige() * 0.45 && q.y - this.hTige() < y && y < q.y + 30).slice(0, 2 + this.machette);
    for (const q of proches) q.coupe = 0;
    if (this.coupe % 25 === 0) this.c.kw.ev("combo", x, y);
    this.hud();
  }
  acheter(i: number) {
    if (!this.possible(i)) { this.c.sons.tic(); return; }
    this.argent = Math.max(0, this.argent - this.prix(i));
    if (i === 0) this.coupeurs++; else if (i === 1) this.machette++; else if (i === 2) this.camion++; else if (i === 3) this.sucrerie = true; else this.distillerie = true;
    const b = this.boutons[i]; this.c.kw.joue("etoiles", b.x + b.w / 2, b.y + b.h / 2, { intensite: 0.5 }); this.c.sons.bon(); this.c.fx.gerbe(b.x + b.w / 2, b.y + b.h / 2, OR, 14, 220, 1);
    if (i >= 3) { this.c.kw.banniere(i === 3 ? "La sucrerie est ouverte !" : "La distillerie est ouverte !", 0.7); this.c.kw.ev("objectif", this.L / 2, this.zone.y + 40); }
    this.hud();
  }
  maj(dt: number) {
    this.entree = Math.min(1, this.entree + dt * 2.2);
    if (this.fini) return;
    this.t += dt; this.fumee += dt; this.doreBonus = Math.max(0, this.doreBonus - dt);
    const g = this.coupeurs * 0.5 * this.valeur() * dt; this.argent += g; this.total += g;
    this.acc += dt; if (this.acc > 0.25) { this.acc = 0; this.hud(); }
    for (const k of this.coups) k.t += dt; this.coups = this.coups.filter((k) => k.t < 0.4);
    for (const q of this.tiges) if (q.coupe >= 0) { q.coupe += dt; if (q.coupe > 1.6) q.coupe = -1; }
    if (this.coupeurs > 0 && this.c.rnd() < dt * Math.min(this.coupeurs, 8) * 0.9) { const libres = this.tiges.filter((q) => q.coupe < 0); if (libres.length) libres[Math.floor(this.c.rnd() * libres.length)].coupe = 0; }
    if (this.dore) { this.dore.vie -= dt; if (this.dore.vie <= 0) this.dore = null; }
    else if ((this.doreDans -= dt) <= 0) { this.doreDans = 14 + this.c.rnd() * 10; this.dore = { x: this.zone.x + 60 + this.c.rnd() * (this.zone.w - 120), y: this.zone.y + this.zone.h * (0.5 + this.c.rnd() * 0.25), vie: 4.5 }; }
    if (this.t >= this.duree) this.finir();
  }
  finir() {
    this.fini = true; const sc = Math.floor(this.total), e = etoiles3(sc, SEUILS);
    const b = P.bilan(sc, { total: sc, coupeurs: this.coupeurs, dorees: this.dores, distillerie: this.distillerie ? 1 : 0 }, this.c.rnd);
    this.c.fin({ gagne: e > 0, score: sc, etoiles: e, lignes: [`${sc} pièces gagnées pendant la campagne`, e === 0 ? "Les premières cannes sont lentes : embauche vite des coupeurs, tu vas y arriver !" : e < 3 ? "Ouvre la sucrerie et la distillerie un peu plus tôt pour aller plus haut." : "Une belle campagne, bravo !", ...b.lignes], savoir: b.savoir, extra: { ltPartie: Date.now() + "-" + Math.floor(this.c.rnd() * 1e6), ltPrecieux: Math.min(3, this.dores) } });
  }
  instantane() { return { t: this.t, argent: this.argent, total: this.total, coupeurs: this.coupeurs, machette: this.machette, camion: this.camion, sucrerie: this.sucrerie, distillerie: this.distillerie, dores: this.dores, coupe: this.coupe, doreDans: this.doreDans, doreBonus: this.doreBonus }; }
  restaurer(e: unknown) {
    const o = e as Record<string, number | boolean>, n = (k: string) => Math.max(0, Number(o?.[k]) || 0);
    this.t = Math.min(this.duree - 1, n("t")); this.argent = n("argent"); this.total = Math.max(n("total"), 0); this.coupeurs = Math.floor(n("coupeurs")); this.machette = Math.floor(n("machette")); this.camion = Math.floor(n("camion"));
    this.sucrerie = !!o?.sucrerie; this.distillerie = !!o?.distillerie && this.sucrerie; this.dores = Math.floor(n("dores")); this.coupe = Math.floor(n("coupe")); this.doreDans = Math.max(3, n("doreDans") || 14); this.doreBonus = Math.min(8, n("doreBonus")); this.dore = null; this.hud();
  }
  detruire() { this.minuteurs.forEach(clearTimeout); this.minuteurs = []; }
  img(id: string) { return this.c.img(id); }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this, z = this.zone, ouv = 1 - Math.pow(1 - this.entree, 3);
    // fond : paysage de la bibliothèque, recadré pour couvrir l'écran
    const fond = this.img(L > H ? "fondP" : "fondV");
    if (fond && fond.complete && fond.naturalWidth) { const s = Math.max(L / fond.naturalWidth, H / fond.naturalHeight), w = fond.naturalWidth * s, h = fond.naturalHeight * s; ctx.drawImage(fond, (L - w) / 2, (H - h) / 2, w, h); }
    else { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#9edcf5"); g.addColorStop(1, "#6aa850"); ctx.fillStyle = g; ctx.fillRect(0, 0, L, H); }
    ctx.fillStyle = "rgba(255,250,235,0.10)"; ctx.fillRect(0, 0, L, H);
    ctx.save(); ctx.globalAlpha = ouv; ctx.translate(0, (1 - ouv) * 24);
    // cadre de la scène
    ctx.save(); arrondi(ctx, z.x, z.y, z.w, z.h, 18); ctx.clip();
    const veil = ctx.createLinearGradient(0, z.y, 0, z.y + z.h); veil.addColorStop(0, "rgba(255,255,255,0.18)"); veil.addColorStop(0.5, "rgba(255,255,255,0.04)"); veil.addColorStop(1, "rgba(40,70,20,0.22)"); ctx.fillStyle = veil; ctx.fillRect(z.x, z.y, z.w, z.h);
    // tiges de canne, de l'arrière vers l'avant
    const h = this.hTige(), w = h * 0.4;
    for (const q of this.tiges) {
      const im = this.img("canne" + q.k); if (!im || !im.complete) continue;
      const sway = Math.sin(this.t * 1.5 + q.x * 0.03) * 0.02;
      if (q.coupe < 0) { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(sway); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); }
      else if (q.coupe < 0.45) { const k = q.coupe / 0.45; ctx.save(); ctx.globalAlpha = 1 - k; ctx.translate(q.x, q.y); ctx.rotate(k * 1.2 * (q.k % 2 ? 1 : -1)); ctx.translate(0, k * h * 0.15); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); }
      else if (q.coupe > 1.1) { const k = (q.coupe - 1.1) / 0.5; ctx.save(); ctx.translate(q.x, q.y); ctx.scale(1, 0.3 + 0.7 * k); ctx.globalAlpha = k; ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); }
    }
    this.stations(ctx);
    // coupeurs : silhouettes au salako
    for (let i = 0; i < Math.min(this.coupeurs, 8); i++) {
      const x = z.x + z.w * ((i + 0.6) / (Math.min(this.coupeurs, 8) + 0.6)) * 0.94 + 10, y = z.y + z.h * 0.93, b = Math.sin(this.t * 6 + i) * 2.5;
      this.coupeur(ctx, x, y + b, Math.max(0.8, Math.min(1.25, z.h / 380)), i);
    }
    for (const k of this.coups) { ctx.strokeStyle = `rgba(255,255,255,${1 - k.t / 0.4})`; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(k.x - 24, k.y - 18 + k.t * 30); ctx.lineTo(k.x + 24, k.y + 18 - k.t * 30); ctx.stroke(); }
    if (this.dore) { const p = 1 + Math.sin(this.t * 10) * 0.06, d = this.dore, im = this.img("doree"); ctx.save(); ctx.shadowColor = OR; ctx.shadowBlur = 26; if (im && im.complete) ctx.drawImage(im, d.x - 28 * p, d.y - 38 * p, 56 * p, 75 * p); ctx.restore(); texteContour(ctx, "Touche !", d.x, d.y - 48, 14, "#fff6b0"); }
    if (this.t < 7) { ctx.save(); ctx.globalAlpha = Math.min(1, 7 - this.t); consigne(ctx, "Touche le champ pour couper la canne", z.x + z.w / 2, z.y + z.h * 0.3, Math.min(17, z.w / 20), z.w - 30); ctx.restore(); }
    ctx.restore();
    this.bandeau(ctx);
    ctx.restore();
    const noms = ["Coupeur", "Machette", "Cachalot", "Sucrerie", "Distillerie"], ics = ["🧑‍🌾", "🔪", "🚚", "🏭", "🥃"];
    for (let i = 0; i < 5; i++) {
      const fait = (i === 3 && this.sucrerie) || (i === 4 && this.distillerie) || this.plein(i), niv = [this.coupeurs, this.machette, this.camion, 0, 0][i];
      const txt = fait ? `${noms[i]} ${i < 3 ? [this.coupeurs, this.machette, this.camion][i] + " " : ""}✓` : `${noms[i]}${i < 3 && niv ? " " + niv : ""} · ${this.prix(i)}`;
      void ics;
      bouton(ctx, this.boutons[i], txt, { actif: fait || this.possible(i), fond: fait ? "#9bd88a" : "#ffd65a", appui: this.appui === i ? 1 : 0, taille: 15 });
    }
  }
  /** Pièces et rythme, dessinés dans la scène (plus de pastille qui chevauche l'écran). */
  bandeau(ctx: CanvasRenderingContext2D) {
    const z = this.zone, y = z.y + 10, w = Math.min(z.w - 20, 240), x = z.x + z.w / 2 - w / 2, h = 34;
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.25)"; ctx.shadowBlur = 8; ctx.fillStyle = "rgba(255,248,230,0.92)"; arrondi(ctx, x, y, w, h, 17); ctx.fill(); ctx.restore();
    ctx.fillStyle = OR; ctx.strokeStyle = "#a8741a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + 20, y + h / 2, 9, 0, 7); ctx.fill(); ctx.stroke();
    ctx.font = "900 17px Nunito, system-ui, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillStyle = TERRE; ctx.fillText(String(Math.floor(this.argent)), x + 36, y + h / 2 + 1);
    const taux = this.coupeurs * 0.5 * this.valeur();
    ctx.font = "800 12px Nunito, system-ui, sans-serif"; ctx.textAlign = "right"; ctx.fillStyle = this.doreBonus > 0 ? ROUGE : VERT;
    ctx.fillText(this.doreBonus > 0 ? "Gains ×5 !" : `${taux.toFixed(1)} par seconde`, x + w - 14, y + h / 2 + 1);
  }
  /** Trois stations dans le haut de la scène : cachalot, sucrerie (turbine), distillerie (alambic). */
  stations(ctx: CanvasRenderingContext2D) {
    const z = this.zone, y = z.y + z.h * 0.46, hh = Math.min(z.h * 0.26, 150);
    const liste: { id: string; x: number; ok: boolean; tag: string; ratio: number }[] = [
      { id: this.camion > 0 ? "camionP" : "camionV", x: z.x + z.w * 0.2, ok: this.camion > 0, tag: this.camion > 0 ? `Cachalot ×${this.camion}` : "Cachalot", ratio: 4 },
      { id: "turbine", x: z.x + z.w * 0.52, ok: this.sucrerie, tag: "Sucrerie", ratio: 1 },
      { id: "alambic", x: z.x + z.w * 0.82, ok: this.distillerie, tag: "Distillerie", ratio: 1 },
    ];
    for (const s of liste) {
      const im = this.img(s.id); if (!im || !im.complete || !im.naturalWidth) continue;
      const w = Math.min(z.w * 0.28, hh * (im.naturalWidth / im.naturalHeight));
      const hs = w * (im.naturalHeight / im.naturalWidth);
      ctx.save(); ctx.globalAlpha = s.ok ? 1 : 0.32; ctx.translate(s.x, y); if (!s.ok) ctx.filter = "grayscale(0.7)"; ctx.drawImage(im, -w / 2, -hs, w, hs); ctx.restore();
      ctx.font = "800 12px Nunito, system-ui, sans-serif"; const tw = ctx.measureText(s.tag).width + 16; ctx.fillStyle = s.ok ? "rgba(31,95,139,0.85)" : "rgba(60,45,30,0.7)"; arrondi(ctx, s.x - tw / 2, y + 4, tw, 20, 10); ctx.fill(); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff"; ctx.fillText(s.tag, s.x, y + 14);
    }
    if (this.sucrerie) for (let i = 0; i < 3; i++) { const k = (this.fumee * 0.5 + i / 3) % 1; ctx.fillStyle = `rgba(255,255,255,${0.5 * (1 - k)})`; ctx.beginPath(); ctx.arc(z.x + z.w * 0.52 + 10 + k * 14, y - hh * 0.9 - k * 34, 6 + k * 10, 0, 7); ctx.fill(); }
  }
  coupeur(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, i: number) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.beginPath(); ctx.ellipse(0, 2, 16, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = i % 2 ? BLEU : ROUGE; arrondi(ctx, -9, -34, 18, 30, 6); ctx.fill();
    ctx.fillStyle = "#8a5a3a"; ctx.beginPath(); ctx.arc(0, -42, 8, 0, 7); ctx.fill();
    ctx.fillStyle = "#e8c66a"; ctx.beginPath(); ctx.ellipse(0, -47, 17, 5, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(-8, -48); ctx.lineTo(0, -62); ctx.lineTo(8, -48); ctx.fill();
    ctx.strokeStyle = "#caa24a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-15, -47); ctx.lineTo(15, -47); ctx.stroke();
    const a = Math.sin(this.t * 6 + i) * 0.5; ctx.strokeStyle = "#8a5a3a"; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(8, -28); ctx.lineTo(8 + Math.cos(a) * 14, -28 + Math.sin(a) * 14); ctx.stroke();
    ctx.strokeStyle = "#cfd6dc"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(8 + Math.cos(a) * 14, -28 + Math.sin(a) * 14); ctx.lineTo(8 + Math.cos(a) * 26, -28 + Math.sin(a) * 26); ctx.stroke();
    ctx.restore();
  }
}

const def: DefJeu = {
  id: "usine-de-canne",
  titre: "Usine de canne",
  accroche: "Une campagne sucrière : de la coupe au sucre et au rhum.",
  regles: ["Touche le champ pour couper la canne.", "Achète des coupeurs, un cachalot, la sucrerie, la distillerie.", "Touche les cannes dorées : gains ×5 pendant 8 secondes."],
  modes: {
    trankil: ["Touche le champ pour couper la canne.", "Une campagne plus longue, sans pression.", "Prends le temps d'acheter chaque étape."],
    probleme: ["Touche le champ pour couper la canne.", "Une campagne courte de deux minutes.", "Choisis vite tes achats pour battre ton record."],
  },
  themeFx: "jardin",
  niveaux: 0,
  theme: THEMES.jardin,
  images: { fondP: KK + "fond-paysage.webp", fondV: KK + "fond-portrait.webp", canne0: KK + "canne0.webp", canne1: KK + "canne1.webp", canne2: KK + "canne2.webp", doree: KK + "doree.webp", camionP: KK + "camion-plein.webp", camionV: KK + "camion-vide.webp", turbine: AT + "turbine.webp", alambic: AT + "alambic.webp" },
  iakwfx: true,
  creer: (c, n) => new Usine(c, n),
  progression: P.progression,
};
export default def;
