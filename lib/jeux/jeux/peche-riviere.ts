// Pêche de rivière : un bassin sous la cascade, l'eau est claire et on voit les poissons passer.
// On touche l'eau pour lancer la ligne, on ferre quand le bouchon plonge, puis on tient le poisson dans la zone verte
// en appuyant (la zone monte) et en relâchant (elle descend). Les prises se vendent et améliorent le matériel.
import { type Contexte, type DefJeu, type Jeu, THEMES, texteContour, arrondi, sprite } from "../commun/moteur2d";
import { creerProgression, creerBoutique, etoiles3, consigne, borne, HAUT } from "../commun/action-pei";

const FAITS = [
  { titre: "Des poissons qui voyagent", texte: "Les rivières de La Réunion abritent des poissons et des crevettes qui passent une partie de leur vie en eau douce et une autre en mer. Ils montent et descendent la rivière selon leur âge." },
  { titre: "Le cabot et le bichique", texte: "Le cabot bouche ronde racle les algues sur les roches. Quand il est tout jeune, on l'appelle le bichique : il remonte les rivières depuis la mer." },
  { titre: "L'anguille marbrée", texte: "Malgré son allure de serpent, c'est un poisson. Elle se cache entre les roches, aime les abords des chutes d'eau et peut même ramper sur la terre pour rejoindre un autre point d'eau." },
  { titre: "La chevaquine", texte: "La chevaquine est une grande crevette d'eau douce des rivières de l'île. Elle se cache sous les pierres le jour et sort surtout à la tombée de la nuit." },
  { titre: "Le tilapia", texte: "Le tilapia a été introduit dans les eaux douces de l'île. On le trouve dans les rivières et dans les étangs." },
  { titre: "Treize rivières pérennes", texte: "La Réunion compte treize rivières qui coulent toute l'année, ainsi que quelques étangs. Beaucoup d'autres cours d'eau, les ravines, ne coulent qu'après la pluie." },
  { titre: "Pêcher avec respect", texte: "La pêche en eau douce est encadrée par un arrêté du préfet, publié chaque année. Respecter les règles et remettre à l'eau ce qu'on ne mange pas aide les rivières à rester vivantes." },
];
const DEFIS = [
  { txt: "Ramène un poisson de plus de 400 g", cle: "gmax", cible: 400 },
  { txt: "Pêche 6 prises en une sortie", cle: "prises", cible: 6 },
  { txt: "Attrape 3 chevaquines", cle: "chev", cible: 3 },
  { txt: "Fais une série de 4 prises sans rien rater", cle: "serie", cible: 4 },
  { txt: "Attrape une anguille marbrée", cle: "anguille", cible: 1 },
];
const P = creerProgression("peche-riviere", "Carnet du pêcheur de rivière", DEFIS, FAITS, "🎣");
const B = creerBoutique("peche-riviere", [
  { id: "canne", ic: "🎣", nom: "Canne souple", txt: "La zone verte est plus grande.", prix: [40, 100, 220] },
  { id: "moulinet", ic: "⚙️", nom: "Moulinet doux", txt: "Tu gagnes la prise plus vite.", prix: [50, 120, 240] },
  { id: "appat", ic: "🪱", nom: "Bon appât", txt: "Les poissons mordent plus vite.", prix: [35, 90] },
  { id: "epuisette", ic: "🥅", nom: "Épuisette", txt: "Chaque prise rapporte 10 % de plus.", prix: [60, 150] },
]);

type Forme = "poisson" | "crevette" | "anguille" | "cabot";
type Espece = { id: string; nom: string; coul: string; gMin: number; gMax: number; force: number; niv: number; poids: number; prof: [number, number]; forme: Forme; taille: number };
// prof : profondeur où on la trouve (0 surface, 1 fond)
const ESPECES: Espece[] = [
  { id: "cabot", nom: "Cabot bouche ronde", coul: "#7a7a62", gMin: 25, gMax: 90, force: 0.5, niv: 1, poids: 5, prof: [0.45, 1], forme: "cabot", taille: 0.8 },
  { id: "tilapia", nom: "Tilapia", coul: "#c8a878", gMin: 150, gMax: 650, force: 0.7, niv: 1, poids: 4, prof: [0, 0.7], forme: "poisson", taille: 1.05 },
  { id: "chevaquine", nom: "Chevaquine", coul: "#e07a4a", gMin: 40, gMax: 160, force: 0.6, niv: 2, poids: 4, prof: [0.5, 1], forme: "crevette", taille: 0.9 },
  { id: "anguille", nom: "Anguille marbrée", coul: "#6a6a40", gMin: 600, gMax: 2200, force: 1.0, niv: 5, poids: 1.4, prof: [0.55, 1], forme: "anguille", taille: 1.3 },
];
type Nageur = { e: Espece; x: number; y: number; vx: number; g: number; ph: number };
type Phase = "vise" | "attente" | "touche" | "combat" | "bilan";
type Pt = { x: number; y: number };

class Riviere implements Jeu {
  L: number; H: number; pb: boolean;
  t = 0; duree: number; phase: Phase = "vise"; tp = 0; delai = 0; fenetre = 1; cible: Nageur | null = null; spot: Pt = { x: 0, y: 0 };
  nageurs: Nageur[] = []; prise: { e: Espece; g: number } | null = null;
  zy = 0.5; zv = 0; fy = 0.5; fcible = 0.5; fchange = 0; prog = 0.3; presse = false;
  pts = 0; prises = 0; gmax = 0; chev = 0; anguille = 0; serie = 0; serieMax = 0; objectif: number; fini = false;
  note = ""; noteT = 0; bouchon = 0; ondes: { x: number; y: number; t: number }[] = [];
  letchi: { x: number; y: number; t: number } | null = null; letchiAt: number; ltPris = 0; ltPartie = Date.now() + "-" + Math.floor(Math.random() * 1e6);
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme"; this.duree = this.pb ? 90 : 120; this.objectif = 40 + niveau * 22;
    this.letchiAt = 25 + c.rnd() * 55;
    const n = 6; for (let i = 0; i < n; i++) this.nageurs.push(this.nouveau(true)); this.hud();
  }
  // ---- géométrie : la scène commence sous la pastille du haut
  get surf() { return HAUT + (this.H - HAUT) * 0.2; }
  get fond() { return this.H - 26; }
  get bar() { const h = Math.min(this.H - HAUT - 90, 300); return { x: this.L - 50, y: HAUT + 24, w: 26, h: Math.max(110, h) }; }
  prof(y: number) { return borne((y - this.surf) / (this.fond - this.surf), 0, 1); }
  hud() { this.c.hud({ score: this.pts, temps: Math.max(0, this.duree - this.t), objectif: `${this.pts}/${this.objectif} pts`, info: this.phase === "combat" ? "Appuie pour monter la zone verte" : this.phase === "touche" ? "Ça mord ! Touche vite !" : this.phase === "attente" ? "Attends que le bouchon plonge…" : "Touche l'eau pour lancer" }); }
  redim(L: number, H: number) { const rx = L / this.L, ry = (H - HAUT) / Math.max(1, this.H - HAUT); for (const n of this.nageurs) { n.x *= rx; n.y = HAUT + (n.y - HAUT) * ry; } this.spot = { x: this.spot.x * rx, y: HAUT + (this.spot.y - HAUT) * ry }; this.L = L; this.H = H; }
  choisirEspece(prof?: number): Espece {
    const dispo = ESPECES.filter((e) => e.niv <= this.niveau + 1 && (prof == null || (prof >= e.prof[0] - 0.12 && prof <= e.prof[1] + 0.12)));
    const liste = dispo.length ? dispo : [ESPECES[0]]; let r = this.c.rnd() * liste.reduce((s, e) => s + e.poids, 0);
    for (const e of liste) { r -= e.poids; if (r <= 0) return e; } return liste[0];
  }
  nouveau(init = false): Nageur {
    const e = this.choisirEspece(), p = e.prof[0] + this.c.rnd() * (e.prof[1] - e.prof[0]);
    const dir = this.c.rnd() < 0.5 ? -1 : 1, x = init ? this.L * (0.12 + this.c.rnd() * 0.7) : dir > 0 ? -60 : this.L + 60;
    return { e, x, y: this.surf + 30 + p * (this.fond - this.surf - 50), vx: dir * (22 + this.c.rnd() * 26) * (e.forme === "anguille" ? 0.7 : 1), g: Math.round(e.gMin + this.c.rnd() * (e.gMax - e.gMin)), ph: this.c.rnd() * 6 };
  }
  down(x: number, y: number) {
    if (this.fini) return;
    if (this.letchi && Math.hypot(x - this.letchi.x, y - this.letchi.y) < 46) { this.prendreLetchi(); return; }
    if (this.phase === "vise" || this.phase === "bilan" && this.tp > 0.5) {
      if (y < this.surf + 6 || y > this.fond + 10) { this.c.fx.texte("Touche l'eau", this.L / 2, this.surf - 18, "#fff", 16); return; }
      this.spot = { x: borne(x, 40, this.L - 110), y: borne(y, this.surf + 14, this.fond - 6) }; this.phase = "attente"; this.tp = 0; this.cible = null; this.bouchon = 0;
      const pr = this.prof(this.spot.y), proche = this.nageurs.filter((n) => Math.hypot(n.x - this.spot.x, n.y - this.spot.y) < 110 && pr >= n.e.prof[0] - 0.2 && pr <= n.e.prof[1] + 0.2).sort((a, b) => Math.hypot(a.x - this.spot.x, a.y - this.spot.y) - Math.hypot(b.x - this.spot.x, b.y - this.spot.y))[0];
      this.cible = proche || null; this.delai = (proche ? 0.4 : 2.2 + this.c.rnd() * 2) * (this.pb ? 1.1 : 0.85) * Math.pow(0.85, B.niveau("appat"));
      this.ondes.push({ x: this.spot.x, y: this.spot.y, t: 0 }); this.c.sons.pop(3); this.c.kw.joue("bulles", this.spot.x, this.spot.y, { intensite: 0.4 }); this.hud();
    } else if (this.phase === "touche") {
      this.phase = "combat"; this.tp = 0; const f = this.cible!; this.prise = { e: f.e, g: f.g }; this.nageurs = this.nageurs.filter((n) => n !== f);
      this.zy = 0.6; this.zv = 0; this.fy = 0.55; this.fcible = 0.4; this.prog = 0.3; this.presse = true; this.c.kw.ev("clic"); this.c.sons.pop(4);
      this.c.kw.joue("eclat", this.spot.x, this.spot.y, { intensite: 0.5 }); this.c.kw.onoma("FERRÉ !", this.L * 0.4, this.surf + 30, 0.6); this.hud();
    } else if (this.phase === "combat") this.presse = true;
    else if (this.phase === "attente") { this.c.fx.texte("Pas encore…", this.spot.x, this.spot.y - 30, "#fff", 15); }
  }
  up() { this.presse = false; }
  prendreLetchi() {
    if (!this.letchi) return; const { x, y } = this.letchi; this.letchi = null; this.ltPris++; this.pts += 25; B.gagner(20);
    this.c.kw.ev("pepite", x, y, { points: 25 }); this.c.kw.joue("etoiles", x, y, { intensite: 0.8 }); this.c.sons.bon(); this.c.fx.texte("Letchi précieux ! +25", x, y - 20, "#ffe066", 24); this.hud();
  }
  rater(raison: string) {
    this.c.kw.ev("erreur", this.spot.x, this.spot.y, { grave: false }); this.c.sons.mauvais(); this.c.fx.secouer(0.15); this.note = raison; this.noteT = 1.7; this.serie = 0;
    if (this.cible && this.phase !== "combat" && !this.nageurs.includes(this.cible)) this.nageurs.push(this.cible);
    if (this.cible) { this.cible.vx = (this.cible.vx || 30) * 1.6; } this.phase = "bilan"; this.tp = 0; this.cible = null; this.prise = null; this.hud();
  }
  maj(dt: number) {
    if (this.fini) return;
    this.t += dt; this.tp += dt; this.bouchon += dt; this.noteT = Math.max(0, this.noteT - dt);
    for (const o of this.ondes) o.t += dt; this.ondes = this.ondes.filter((o) => o.t < 1.4);
    // nageurs de décor : ils passent, le plus proche du bouchon s'approche
    for (const n of this.nageurs) {
      n.ph += dt * 3;
      if (n === this.cible && this.phase === "attente") { const dx = this.spot.x - n.x, dy = this.spot.y - n.y, d = Math.hypot(dx, dy) || 1; n.x += dx / d * Math.min(d, 80 * dt); n.y += dy / d * Math.min(d, 80 * dt); n.vx = dx > 0 ? 30 : -30; }
      else { n.x += n.vx * dt; n.y += Math.sin(n.ph) * 6 * dt; n.y = borne(n.y, this.surf + 24, this.fond - 14); }
    }
    this.nageurs = this.nageurs.filter((n) => n.x > -90 && n.x < this.L + 90 || n === this.cible);
    while (this.nageurs.length < 6) this.nageurs.push(this.nouveau());
    // letchi précieux : un seul par partie, il glisse au fil de l'eau
    if (!this.letchi && this.ltPris === 0 && this.t >= this.letchiAt && this.letchiAt > 0) { this.letchi = { x: -30, y: this.surf + 4, t: 0 }; this.letchiAt = -1; }
    if (this.letchi) { this.letchi.t += dt; this.letchi.x += (this.L + 60) / 7 * dt; this.letchi.y = this.surf + 6 + Math.sin(this.letchi.t * 3) * 4; if (this.letchi.x > this.L + 40) this.letchi = null; }
    if (this.phase === "attente") {
      if (this.cible && Math.hypot(this.cible.x - this.spot.x, this.cible.y - this.spot.y) < 14 && this.tp >= this.delai) { this.phase = "touche"; this.tp = 0; this.fenetre = (this.pb ? 0.85 : 1.15) - Math.min(0.25, this.niveau * 0.02); this.c.sons.pop(6); this.c.kw.joue("bulles", this.spot.x, this.spot.y, { intensite: 0.6 }); this.hud(); }
      else if (!this.cible && this.tp >= this.delai) { const e = this.choisirEspece(this.prof(this.spot.y)), f: Nageur = { e, x: this.spot.x + (this.c.rnd() < 0.5 ? -120 : 120), y: this.spot.y, vx: 30, g: Math.round(e.gMin + this.c.rnd() * (e.gMax - e.gMin)), ph: 0 }; this.nageurs.push(f); this.cible = f; this.tp = 0; this.delai = 0.2; }
      else if (this.tp > 9) { this.cible = null; this.phase = "vise"; this.note = "Rien ne mord ici, essaie ailleurs"; this.noteT = 1.4; this.hud(); }
    } else if (this.phase === "touche") {
      if (this.tp >= this.fenetre) this.rater("Trop tard, il est parti…");
    } else if (this.phase === "combat" && this.prise) {
      const e = this.prise.e, force = e.force * (1 + this.niveau * 0.025) * (this.pb ? 1.25 : 1), taille = (this.pb ? 0.2 : 0.27) * (1 + B.niveau("canne") * 0.16);
      this.fchange -= dt; if (this.fchange <= 0) { this.fcible = this.c.rnd(); this.fchange = (0.7 + this.c.rnd() * 1.1) / (0.6 + force * 0.6); }
      this.fy += (this.fcible - this.fy) * Math.min(1, dt * (1.2 + force * 2.2));
      this.zv += (this.presse ? -2.6 : 2.0) * dt; this.zv = borne(this.zv, -1.1, 1.1); this.zy += this.zv * dt;
      if (this.zy < taille / 2) { this.zy = taille / 2; this.zv = Math.max(0, this.zv) * 0.2; } if (this.zy > 1 - taille / 2) { this.zy = 1 - taille / 2; this.zv = Math.min(0, this.zv) * -0.25; }
      const dedans = Math.abs(this.fy - this.zy) < taille / 2, rap = 1 + B.niveau("moulinet") * 0.25;
      this.prog += dt * (dedans ? 0.2 * rap / (0.8 + this.prise.g / 900) : -0.11 * (0.7 + force * 0.5));
      if (this.prog >= 1) this.attraper(); else if (this.prog <= 0) this.rater("Le poisson s'est décroché.");
    } else if (this.phase === "bilan" && this.tp > 1.5) { this.phase = "vise"; this.hud(); }
    if (this.t >= this.duree && this.phase !== "combat") this.finir(); else if (this.t >= this.duree + 6) this.finir();
  }
  attraper() {
    const f = this.prise!; this.serie++; this.serieMax = Math.max(this.serieMax, this.serie); this.prises++; this.gmax = Math.max(this.gmax, f.g);
    if (f.e.id === "chevaquine") this.chev++; if (f.e.id === "anguille") this.anguille++;
    const bonus = 1 + B.niveau("epuisette") * 0.1 + Math.min(0.3, (this.serie - 1) * 0.1), rel = f.e.id === "anguille" ? 1.5 : 1, p = Math.max(1, Math.round(f.g / 10 * bonus * rel));
    this.pts += p; const g = f.g >= 1000 ? `${(f.g / 1000).toFixed(1).replace(".", ",")} kg` : `${f.g} g`;
    this.c.kw.ev(f.g >= 400 ? "pepite" : "bonne", this.spot.x, this.spot.y, { points: p }); this.c.kw.joue("vague", this.spot.x, this.spot.y, { intensite: 0.6 }); this.c.sons.bon();
    this.note = f.e.id === "anguille" ? `Anguille marbrée, ${g} ! Tu la remets à l'eau : bonus` : `${f.e.nom}, ${g} !`; this.noteT = 2.1;
    this.c.fx.texte(`+${p}`, this.spot.x, this.spot.y - 30, "#ffe066", 28);
    if (f.g >= 600 || this.serie >= 4) this.c.kw.comboMax(this.L * 0.4, this.surf + 20, this.serie >= 4 ? `SÉRIE ×${this.serie} !` : "OTÉ !");
    this.phase = "bilan"; this.tp = 0; this.prise = null; this.cible = null; this.nageurs.push(this.nouveau()); this.hud();
  }
  finir() {
    this.fini = true; const ok = this.pts >= this.objectif, e = !ok ? 0 : etoiles3(this.pts, [this.objectif, Math.round(this.objectif * 1.4), Math.round(this.objectif * 1.9)]);
    B.gagner(Math.round(this.pts * 1.5)); const b = P.bilan(this.pts, { gmax: this.gmax, prises: this.prises, chev: this.chev, serie: this.serieMax, anguille: this.anguille }, this.c.rnd);
    this.c.fin({
      gagne: ok, score: this.pts, etoiles: e,
      lignes: [`${this.prises} prise${this.prises > 1 ? "s" : ""}, plus gros poisson : ${this.gmax} g`, `Vente : +${Math.round(this.pts * 1.5)} 🪙 (caisse : ${B.pieces()} 🪙)`, ...(ok ? [] : [`Il fallait ${this.objectif} points : lance près des poissons que tu vois.`]), ...b.lignes],
      savoir: b.savoir, extra: { ltPartie: this.ltPartie, ltPrecieux: Math.min(3, this.ltPris) },
    });
  }
  // ---------------------------------------------------------------- dessin
  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this, s = this.surf, f = this.fond, t = this.t;
    // ciel et forêt de fond
    const ciel = ctx.createLinearGradient(0, 0, 0, s); ciel.addColorStop(0, "#9fdcf2"); ciel.addColorStop(1, "#d8f2e6"); ctx.fillStyle = ciel; ctx.fillRect(0, 0, L, s + 2);
    ctx.fillStyle = "#2e6f4a"; ctx.beginPath(); ctx.moveTo(0, s); for (let x = 0; x <= L; x += 20) ctx.lineTo(x, s - 34 - Math.sin(x * 0.03) * 16 - Math.sin(x * 0.011 + 1) * 20); ctx.lineTo(L, s); ctx.fill();
    ctx.fillStyle = "#3f8f58"; ctx.beginPath(); ctx.moveTo(0, s); for (let x = 0; x <= L; x += 20) ctx.lineTo(x, s - 14 - Math.sin(x * 0.05 + 2) * 10); ctx.lineTo(L, s); ctx.fill();
    // cascade
    const cx = L * 0.72, cw = Math.max(34, L * 0.07); ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.fillRect(cx, Math.max(HAUT - 8, s - 70), cw, s - Math.max(HAUT - 8, s - 70));
    for (let i = 0; i < 6; i++) { const yy = ((t * 120 + i * 30) % 60); ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.fillRect(cx + 4 + i * (cw / 7), Math.max(HAUT - 8, s - 70) + yy, 3, 14); }
    // eau
    const eau = ctx.createLinearGradient(0, s, 0, f + 26); eau.addColorStop(0, "#7fd6dc"); eau.addColorStop(0.5, "#2fa5b4"); eau.addColorStop(1, "#14606e"); ctx.fillStyle = eau; ctx.fillRect(0, s, L, H - s);
    ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.beginPath(); ctx.ellipse(cx + cw / 2, s + 6, cw * 0.9, 8, 0, 0, 7); ctx.fill(); // écume au pied de la chute
    ctx.strokeStyle = "rgba(255,255,255,0.22)"; ctx.lineWidth = 2; for (let i = 0; i < 5; i++) { ctx.beginPath(); const y0 = s + 10 + i * 20; for (let x = 0; x <= L; x += 16) ctx.lineTo(x, y0 + Math.sin(x * 0.04 + t * 1.6 + i) * 3); ctx.stroke(); }
    // galets du fond
    ctx.fillStyle = "#3a3a38"; for (let i = 0; i < 12; i++) { const gx = (i * 97) % (L + 40), gy = H - 12 - (i * 13) % 14; ctx.beginPath(); ctx.ellipse(gx, gy, 24 + (i % 4) * 8, 11, 0, 0, 7); ctx.fill(); }
    ctx.fillStyle = "#5a5a54"; for (let i = 0; i < 8; i++) { const gx = (i * 151 + 40) % (L + 40), gy = H - 8 - (i * 7) % 8; ctx.beginPath(); ctx.ellipse(gx, gy, 18 + (i % 3) * 7, 8, 0, 0, 7); ctx.fill(); }
    // berge et pêcheur (à gauche, sur la rive)
    const bx = L * 0.1, by = s - 6; ctx.fillStyle = "#6a5a46"; ctx.beginPath(); ctx.ellipse(bx, by + 8, 52, 18, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#c0392b"; ctx.fillRect(bx - 12, by - 36, 22, 30); ctx.fillStyle = "#f0c8a0"; ctx.beginPath(); ctx.arc(bx - 1, by - 46, 10, 0, 7); ctx.fill();
    ctx.fillStyle = "#e8d070"; ctx.beginPath(); ctx.ellipse(bx - 1, by - 52, 16, 5, 0, 0, 7); ctx.fill(); ctx.fillRect(bx - 9, by - 62, 16, 11);
    const tipx = bx + 24, tipy = by - 62;
    // poissons visibles (silhouettes sous l'eau)
    for (const n of this.nageurs) this.dessinerNageur(ctx, n, n === this.cible && this.phase === "touche" ? 0.95 : 0.7);
    // ondes + bouchon + ligne
    for (const o of this.ondes) { ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - o.t / 1.4)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(o.x, s + 4 + (o.y - s) * 0.05, 10 + o.t * 44, 4 + o.t * 14, 0, 0, 7); ctx.stroke(); }
    if (this.phase !== "vise" && !(this.phase === "bilan" && this.tp > 0.9)) {
      const sx = this.spot.x, plonge = this.phase === "touche" ? 8 + Math.sin(t * 34) * 4 : this.phase === "combat" ? 0 : Math.sin(this.bouchon * 3) * 1.5;
      const sy = this.phase === "combat" ? this.spot.y : s + 2 + plonge;
      ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(tipx, tipy); ctx.quadraticCurveTo((tipx + sx) / 2, tipy - 24, sx, sy); ctx.stroke();
      if (this.phase !== "combat") { ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, this.spot.y); ctx.stroke(); ctx.fillStyle = "#f4d0a0"; ctx.beginPath(); ctx.arc(sx, this.spot.y, 4, 0, 7); ctx.fill(); ctx.fillStyle = "#e84a3a"; ctx.beginPath(); ctx.arc(sx, sy - 3, 7, 0, 7); ctx.fill(); ctx.fillStyle = "#fff"; ctx.fillRect(sx - 7, sy - 3, 14, 4); if (this.phase === "touche") texteContour(ctx, "!", sx, sy - 34, 34, "#ffd23f"); }
      else if (this.prise) { ctx.save(); ctx.translate(this.spot.x, this.spot.y); ctx.rotate(Math.sin(t * 14) * 0.25); this.dessinerEspece(ctx, this.prise.e, 1.15, 1); ctx.restore(); }
    }
    ctx.strokeStyle = "#3a2a1a"; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(bx + 4, by - 32); ctx.lineTo(tipx, tipy); ctx.stroke();
    // letchi précieux qui glisse
    if (this.letchi) { const l = this.letchi; ctx.save(); ctx.shadowColor = "#ffe066"; ctx.shadowBlur = 18; const im = this.c.img("precieux"); if (im) sprite(ctx, im, l.x, l.y, 56, Math.sin(l.t * 4) * 0.2); else { ctx.fillStyle = "#e8374a"; ctx.beginPath(); ctx.arc(l.x, l.y, 15, 0, 7); ctx.fill(); } ctx.restore(); }
    // jauge du combat
    if (this.phase === "combat" && this.prise) {
      const g = this.bar; ctx.fillStyle = "rgba(0,0,0,0.45)"; arrondi(ctx, g.x, g.y, g.w, g.h, 10); ctx.fill();
      const taille = (this.pb ? 0.2 : 0.27) * (1 + B.niveau("canne") * 0.16), zh = g.h * taille, zy = g.y + g.h * this.zy - zh / 2;
      const dans = Math.abs(this.fy - this.zy) < taille / 2; ctx.fillStyle = dans ? "rgba(70,220,120,0.9)" : "rgba(70,200,120,0.5)"; arrondi(ctx, g.x + 2, zy, g.w - 4, zh, 8); ctx.fill();
      ctx.save(); ctx.translate(g.x + g.w / 2, g.y + g.h * this.fy); ctx.scale(0.36, 0.36); this.dessinerEspece(ctx, this.prise.e, 1, 1, true); ctx.restore();
      const pw = Math.min(210, L * 0.5), px = (L - pw) / 2 - 20, py = H - 24; ctx.fillStyle = "rgba(0,0,0,0.45)"; arrondi(ctx, px, py, pw, 12, 6); ctx.fill(); ctx.fillStyle = "#ffd23f"; arrondi(ctx, px, py, Math.max(8, pw * borne(this.prog, 0, 1)), 12, 6); ctx.fill();
      texteContour(ctx, dans ? "Bien ! Garde-le dans la zone" : "Appuie pour monter la zone", L / 2 - 20, py - 12, Math.min(15, L / 24), dans ? "#d0ffd8" : "#fff");
    }
    if (this.noteT > 0) texteContour(ctx, this.note, L / 2, Math.max(HAUT + 12, s - 16), Math.min(20, L / 18), "#fff6b0");
    if (this.t < 8 && this.phase === "vise") { ctx.save(); ctx.globalAlpha = Math.min(1, 8 - this.t); consigne(ctx, "Touche l'eau près d'un poisson, ferre quand le bouchon plonge, garde-le dans la zone verte", L / 2, s + 40, Math.min(15, L / 26), L - 80); ctx.restore(); }
  }
  dessinerNageur(ctx: CanvasRenderingContext2D, n: Nageur, a: number) {
    ctx.save(); ctx.globalAlpha = a * (0.55 + 0.45 * (1 - this.prof(n.y) * 0.6)); ctx.translate(n.x, n.y); if (n.vx < 0) ctx.scale(-1, 1); ctx.scale(n.e.taille * 0.5 * (0.8 + n.g / (n.e.gMax * 2)), n.e.taille * 0.5 * (0.8 + n.g / (n.e.gMax * 2)));
    this.dessinerEspece(ctx, n.e, 1, n.ph); ctx.restore();
  }
  dessinerEspece(ctx: CanvasRenderingContext2D, e: Espece, s: number, ph: number, plein = false) {
    ctx.save(); ctx.scale(s, s); ctx.fillStyle = e.coul; ctx.strokeStyle = e.coul;
    const queue = Math.sin(ph * 2) * 6;
    if (e.forme === "anguille") { ctx.lineWidth = 12; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-60, 0); for (let i = 0; i <= 12; i++) { const x = -60 + i * 10; ctx.lineTo(x, Math.sin(ph * 2 + i * 0.7) * 9); } ctx.stroke(); ctx.fillStyle = "rgba(40,40,20,0.6)"; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-40 + i * 20, Math.sin(ph * 2 + (i * 2 + 2) * 0.7) * 9, 3, 0, 7); ctx.fill(); } ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(57, Math.sin(ph * 2 + 8.4) * 9 - 3, 2.5, 0, 7); ctx.fill(); }
    else if (e.forme === "crevette") { ctx.lineWidth = 10; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(0, 0, 22, Math.PI * 1.05, Math.PI * 2.05); ctx.stroke(); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-20, -4); ctx.quadraticCurveTo(-46, -24, -58, -12); ctx.moveTo(-20, -6); ctx.quadraticCurveTo(-44, -34, -64, -26); ctx.stroke(); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(-40, 14); ctx.moveTo(-14, 0); ctx.lineTo(-26, 20); ctx.stroke(); ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(-16, -8, 2.2, 0, 7); ctx.fill(); }
    else { const long = e.forme === "cabot" ? 32 : 36, haut = e.forme === "cabot" ? 10 : 14; ctx.beginPath(); ctx.ellipse(0, 0, long, haut, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(long - 4, 0); ctx.lineTo(long + 18, -12 + queue * 0.4); ctx.lineTo(long + 18, 12 + queue * 0.4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.3)"; ctx.beginPath(); ctx.ellipse(-3, haut * 0.35, long * 0.7, haut * 0.3, 0, 0, 7); ctx.fill(); if (e.forme === "cabot") { ctx.fillStyle = "rgba(0,0,0,0.25)"; for (let i = 0; i < 3; i++) ctx.fillRect(-14 + i * 12, -6, 6, 8); }
      ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(-long * 0.6, -haut * 0.2, 2.8, 0, 7); ctx.fill(); }
    ctx.restore(); void plein;
  }
}

const def: DefJeu = {
  id: "peche-riviere",
  titre: "Pêche de rivière",
  accroche: "Lance sous la cascade, ferre et ramène cabots, chevaquines et tilapias.",
  regles: ["Touche l'eau près d'un poisson pour lancer la ligne.", "Quand le bouchon plonge, touche vite pour ferrer.", "Reste appuyé pour monter la zone verte, relâche pour la descendre : garde le poisson dedans."],
  modes: {
    trankil: ["Lance près d'un poisson que tu vois.", "Touche quand le bouchon plonge.", "La zone verte est grande : prends ton temps."],
    probleme: ["Les poissons mordent et filent plus vite.", "La zone verte est plus petite.", "Enchaîne les prises pour gagner une série."],
  },
  themeFx: "lagon",
  images: { precieux: "/visuels/letchi-precieux.webp" },
  niveaux: 12,
  theme: THEMES.lagon,
  creer: (c, n) => new Riviere(c, n),
  progression: { ...P.progression, monnaie: () => B.monnaie(), boutique: () => B.boutique(), acheter: (id) => B.acheter(id) },
};
export default def;
