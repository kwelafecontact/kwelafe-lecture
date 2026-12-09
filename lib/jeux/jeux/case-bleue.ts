// L'énigme de la Case Bleue : escape game dans la kaz de Gramoun Zélie, une pièce par niveau (50 pièces + la pièce mystère du jour).
// Refonte partielle (30 nov. 2026) : mise en page calculée depuis le bas, mémo sous chaque indice trouvé, code incomplet sans erreur,
// aide qui s'allume, retours à chaque objet, letchi caché, page de recette, modes « Mi vé zoué trankil » / « Mi rode problèm »,
// décor différent par pièce, objets à ramasser (clé, outil), 50 niveaux et pièce du jour, reprise après interruption.
import { type Contexte, type DefJeu, type Jeu, THEMES, sprite, arrondi } from "../commun/moteur2d";
import { paragraphe, panneau, POLICE } from "../commun/texte";
import D from "../serie2/donnees";
import { type Objet, type Salle, NB_SALLES, NIVEAU_DEFI, salleDuNiveau } from "./case-bleue-salles";

type Touche = { k: string; x: number; y: number; w: number; h: number; appui: number };

// ---------------------------------------------------------------------------------------------
// Décors : un par type de pièce, dessinés au canvas (murs, sol, fenêtre, lumière)
// ---------------------------------------------------------------------------------------------
type Decor = { ciel?: [string, string]; mur: [string, string]; sol: [string, string]; horizon: number; motif: "planches" | "carreaux" | "poutres" | "piquets" | "auvent" | "herbe" | "terre"; fenetre?: string; feu?: boolean; lune?: boolean };
const DECORS: Record<string, Decor> = {
  portail: { ciel: ["#7ec8f0", "#cfeaff"], mur: ["#cfeaff", "#e6f6ff"], sol: ["#5aa848", "#3f8a3a"], horizon: 0.62, motif: "piquets" },
  cour: { ciel: ["#8ad0f4", "#d6efff"], mur: ["#f0e3c8", "#e2d0aa"], sol: ["#c89a68", "#a87a48"], horizon: 0.6, motif: "terre", fenetre: "#7ab0f0" },
  varangue: { mur: ["#3a7ac8", "#2a5aa0"], sol: ["#8a5a32", "#5e3a1e"], horizon: 0.68, motif: "planches", fenetre: "#ffe9b0" },
  salle: { mur: ["#3a7ac8", "#2a5aa0"], sol: ["#8a5a32", "#5e3a1e"], horizon: 0.68, motif: "planches", fenetre: "#ffe9b0" },
  cuisine: { mur: ["#efe0b8", "#e0cb98"], sol: ["#c0603a", "#a04a2a"], horizon: 0.66, motif: "carreaux", fenetre: "#ffe9b0" },
  chambre: { mur: ["#8fb0e0", "#6a90c8"], sol: ["#8a5a32", "#5e3a1e"], horizon: 0.68, motif: "planches", fenetre: "#c0d8ff", lune: true },
  boucan: { mur: ["#4a3020", "#2e1c12"], sol: ["#3a2a1a", "#241810"], horizon: 0.68, motif: "planches", feu: true },
  grenier: { mur: ["#3a2818", "#241810"], sol: ["#2e2012", "#1a120a"], horizon: 0.7, motif: "poutres", fenetre: "#ffd890" },
  marche: { mur: ["#3aa0a0", "#2a7a80"], sol: ["#9a9a98", "#74746f"], horizon: 0.66, motif: "auvent" },
  usine: { ciel: ["#9ac8e8", "#dcecf6"], mur: ["#8a8a92", "#6a6a74"], sol: ["#6a6a70", "#4a4a50"], horizon: 0.66, motif: "carreaux", fenetre: "#bfe0ff" },
  nuit: { mur: ["#1e2a5a", "#141c40"], sol: ["#3a2a1a", "#241810"], horizon: 0.68, motif: "planches", fenetre: "#223470", lune: true },
};

function dessinerDecor(ctx: CanvasRenderingContext2D, s: { x: number; y: number; w: number; h: number }, cle: string, t: number) {
  const d = DECORS[cle] || DECORS.salle, hy = s.y + s.h * d.horizon;
  // ciel ou mur
  const haut = ctx.createLinearGradient(0, s.y, 0, hy); haut.addColorStop(0, (d.ciel || d.mur)[0]); haut.addColorStop(1, (d.ciel || d.mur)[1]);
  ctx.fillStyle = haut; ctx.fillRect(s.x, s.y, s.w, hy - s.y);
  if (d.ciel) {   // mur de kaz au fond
    const g = ctx.createLinearGradient(0, s.y + s.h * 0.2, 0, hy); g.addColorStop(0, d.mur[0]); g.addColorStop(1, d.mur[1]);
    ctx.fillStyle = g; ctx.fillRect(s.x, s.y + s.h * 0.2, s.w, hy - s.y - s.h * 0.2);
  }
  const sol = ctx.createLinearGradient(0, hy, 0, s.y + s.h); sol.addColorStop(0, d.sol[0]); sol.addColorStop(1, d.sol[1]);
  ctx.fillStyle = sol; ctx.fillRect(s.x, hy, s.w, s.y + s.h - hy);
  ctx.lineWidth = 2;
  if (d.motif === "planches") {
    ctx.strokeStyle = "rgba(255,255,255,0.08)"; for (let x = s.x; x < s.x + s.w; x += 26) { ctx.beginPath(); ctx.moveTo(x, s.y); ctx.lineTo(x, hy); ctx.stroke(); }
    ctx.strokeStyle = "rgba(0,0,0,0.15)"; for (let y = hy; y < s.y + s.h; y += 14) { ctx.beginPath(); ctx.moveTo(s.x, y); ctx.lineTo(s.x + s.w, y); ctx.stroke(); }
  } else if (d.motif === "carreaux") {
    ctx.fillStyle = "rgba(0,0,0,0.12)"; const c = 30;
    for (let y = hy, r = 0; y < s.y + s.h; y += c * 0.55, r++) for (let x = s.x + (r % 2) * c; x < s.x + s.w; x += c * 2) ctx.fillRect(x, y, c, c * 0.55);
  } else if (d.motif === "poutres") {
    ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 6;
    for (let i = 0; i < 5; i++) { const x = s.x + (s.w / 4) * i; ctx.beginPath(); ctx.moveTo(x, s.y); ctx.lineTo(s.x + s.w / 2, s.y + s.h * 0.34); ctx.stroke(); }
    ctx.lineWidth = 2; ctx.strokeStyle = "rgba(255,255,255,0.05)"; for (let y = hy; y < s.y + s.h; y += 16) { ctx.beginPath(); ctx.moveTo(s.x, y); ctx.lineTo(s.x + s.w, y); ctx.stroke(); }
  } else if (d.motif === "piquets") {
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    for (let x = s.x + 6; x < s.x + s.w; x += 22) { ctx.fillRect(x, s.y + s.h * 0.3, 10, hy - s.y - s.h * 0.3); }
    ctx.fillRect(s.x, s.y + s.h * 0.42, s.w, 6); ctx.fillRect(s.x, s.y + s.h * 0.55, s.w, 6);
    ctx.strokeStyle = "rgba(20,70,20,0.3)"; for (let x = s.x; x < s.x + s.w; x += 14) { ctx.beginPath(); ctx.moveTo(x, hy + 6); ctx.lineTo(x + 4, hy + 16); ctx.stroke(); }
  } else if (d.motif === "auvent") {
    for (let x = s.x, i = 0; x < s.x + s.w; x += 28, i++) { ctx.fillStyle = i % 2 ? "#ffffff" : "#d8432a"; ctx.fillRect(x, s.y, 28, s.h * 0.14); }
    ctx.strokeStyle = "rgba(0,0,0,0.12)"; for (let y = hy; y < s.y + s.h; y += 18) { ctx.beginPath(); ctx.moveTo(s.x, y); ctx.lineTo(s.x + s.w, y); ctx.stroke(); }
  } else if (d.motif === "terre" || d.motif === "herbe") {
    ctx.strokeStyle = "rgba(60,30,10,0.18)"; for (let i = 0; i < 40; i++) { const x = s.x + ((i * 97) % s.w), y = hy + 8 + ((i * 53) % Math.max(10, s.y + s.h - hy - 10)); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 6, y + 2); ctx.stroke(); }
  }
  if (d.fenetre) {   // fenêtre avec sa lumière sur le sol
    const wx = s.x + s.w * 0.64, wy = s.y + s.h * 0.1, ww = s.w * 0.2, wh = (hy - s.y) * 0.5;
    ctx.fillStyle = d.fenetre; arrondi(ctx, wx, wy, ww, wh, 8); ctx.fill();
    if (d.lune) { ctx.fillStyle = "rgba(255,250,220,0.9)"; ctx.beginPath(); ctx.arc(wx + ww * 0.65, wy + wh * 0.35, Math.min(ww, wh) * 0.16, 0, 7); ctx.fill(); }
    ctx.strokeStyle = "rgba(60,36,18,0.85)"; ctx.lineWidth = 4; arrondi(ctx, wx, wy, ww, wh, 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.moveTo(wx, wy + wh / 2); ctx.lineTo(wx + ww, wy + wh / 2); ctx.stroke();
    const l = ctx.createLinearGradient(0, hy, 0, s.y + s.h); l.addColorStop(0, "rgba(255,240,190,0.22)"); l.addColorStop(1, "rgba(255,240,190,0)");
    ctx.fillStyle = l; ctx.beginPath(); ctx.moveTo(wx, hy); ctx.lineTo(wx + ww, hy); ctx.lineTo(wx + ww * 1.6, s.y + s.h); ctx.lineTo(wx - ww * 0.4, s.y + s.h); ctx.fill();
  }
  if (d.feu) {   // le foyer du boucan : une lueur qui danse
    const fx = s.x + s.w * 0.5, fy = s.y + s.h * 0.78, r = s.w * (0.34 + 0.02 * Math.sin(t * 7) + 0.015 * Math.sin(t * 11));
    const g = ctx.createRadialGradient(fx, fy, 4, fx, fy, r); g.addColorStop(0, "rgba(255,170,60,0.55)"); g.addColorStop(0.5, "rgba(255,100,30,0.2)"); g.addColorStop(1, "rgba(255,80,20,0)");
    ctx.fillStyle = g; ctx.fillRect(s.x, s.y, s.w, s.h);
  }
}

// ---------------------------------------------------------------------------------------------
// Le jeu
// ---------------------------------------------------------------------------------------------
class CaseBleue implements Jeu {
  L: number; H: number;
  piece: Salle;
  vus = new Set<number>(); ouvert = -1;
  prise = false; utilisee = false;
  saisie = ""; erreurs = 0; aide = false; reussi = 0;
  letchi = false;
  touches: Touche[] = []; scene = { x: 0, y: 0, w: 0, h: 0 };
  titre = { y: 0, h: 0 }; yq = 0; yc = 0;
  score = 0; fini = false; temps = 0; secoue = 0; message = ""; messageT = 0;
  sautes = new Map<number, number>();
  lampe = { x: 0, y: 0 };
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H;
    this.piece = salleDuNiveau(niveau);
    this.disposer();
    this.lampe = { x: this.scene.x + this.scene.w / 2, y: this.scene.y + this.scene.h / 2 };
    this.majHud();
  }
  get probleme() { return this.c.mode === "probleme"; }
  get reels(): Objet[] { return this.piece.objets; }
  /** Objets de la pièce, plus les leurres du mode « Mi rode problèm » (à la suite des vrais objets). */
  get objets(): Objet[] { return this.probleme ? [...this.reels, ...this.piece.leurres] : this.reels; }
  get nbVus() { let n = 0; this.vus.forEach((i) => { if (i < this.reels.length) n++; }); return n; }
  get aideDispo() { return this.erreurs >= 2 || this.nbVus === this.reels.length; }
  get defi() { return !!this.piece.defi; }
  majHud() {
    this.c.hud({
      score: this.score, objectif: this.defi ? "Défi du jour" : `Pièce ${this.niveau}/${NB_SALLES}`,
      info: `Indices ${this.nbVus}/${this.reels.length} · code à ${this.piece.code.length} chiffres`,
    });
  }

  /** Tout est calculé depuis le bas de l'écran : clavier, bouton Ouvrir, cases du code, question, puis la pièce prend la place restante. */
  disposer() {
    const H = this.H, L = this.L;
    const kw = Math.min(74, (L - 60) / 4), kh = Math.min(48, H * 0.06);
    const yk = H - (kh + 8) * 3 - 30;
    const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "<", "0", "?"];
    this.touches = keys.map((k, i) => ({ k, x: L / 2 - (kw * 4 + 24) / 2 + (i % 4) * (kw + 8), y: yk + Math.floor(i / 4) * (kh + 8), w: kw, h: kh, appui: 0 }));
    const yo = yk - kh - 12;
    this.touches.push({ k: ">", x: L / 2 - 90, y: yo, w: 180, h: kh, appui: 0 });
    this.yc = yo - 46 - 10;
    this.yq = this.yc - 38;
    let th = H * 0.18;
    const ty = H * 0.03;
    if (this.yq - 6 - (ty + th + 8) < 110) th = Math.max(H * 0.12, this.yq - 6 - 110 - ty - 8);
    this.titre = { y: ty, h: th };
    const sy = ty + th + 8;
    this.scene = { x: 10, y: sy, w: L - 20, h: Math.max(90, this.yq - 6 - sy) };
  }
  redim(L: number, H: number) { this.L = L; this.H = H; this.disposer(); }
  pos(o: { x: number; y: number; t: number }) { const s = this.scene; return { x: s.x + (o.x / 1536) * s.w, y: s.y + ((o.y - 760) / 680) * s.h, t: Math.min(s.w, s.h * 1.6) * (o.t / 1536) * 1.5 }; }
  posLetchi() { const [lx, ly] = this.piece.letchi; return this.pos({ x: lx, y: ly, t: 120 }); }
  posCle() { const k = this.piece.cle!; return this.pos({ x: k.x, y: k.y, t: 170 }); }
  dire(t: string) { this.message = t; this.messageT = 2.6; }
  /** Le verrou est-il encore fermé (objet qui demande la clé) ? */
  ferme(i: number) { const k = this.piece.cle; return !!k && k.verrou === i && !this.vus.has(i); }

  down(x: number, y: number) {
    if (this.fini || this.reussi > 0) return;
    this.lampe = { x: Math.max(this.scene.x, Math.min(this.scene.x + this.scene.w, x)), y: Math.max(this.scene.y, Math.min(this.scene.y + this.scene.h, y)) };
    const k = this.touches.find((t) => x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h);
    if (k) {
      k.appui = 1; this.c.sons.clic();
      if (k.k === "<") this.saisie = this.saisie.slice(0, -1);
      else if (k.k === "?") {
        if (this.aideDispo) { if (!this.aide) { this.aide = true; this.score = Math.max(0, this.score - 40); this.majHud(); } }
        else this.dire("Fouille d'abord la pièce, touche les objets qui brillent.");
      }
      else if (k.k === ">") this.valider();
      else if (this.saisie.length < this.piece.code.length) this.saisie += k.k;
      return;
    }
    // l'objet à ramasser (clé, outil)
    if (this.piece.cle && !this.prise) {
      const q = this.posCle();
      if (Math.hypot(x - q.x, y - q.y) < Math.max(34, q.t * 0.6)) {
        this.prise = true; this.c.sons.piece(); this.c.fx.etoiles(q.x, q.y, 14); this.c.fx.texte(`${this.piece.cle.nom} ramassé`, q.x, q.y - 26, "#ffe066", 16);
        this.c.kw.ev("trouve", q.x, q.y); this.dire(this.piece.cle.prise); this.ouvert = -1;
        return;
      }
    }
    // le letchi précieux caché
    if (!this.letchi) {
      const q = this.posLetchi();
      if (Math.hypot(x - q.x, y - q.y) < Math.max(34, q.t * 0.6)) {
        this.letchi = true; this.score += 60;
        this.c.fx.etoiles(q.x, q.y, 26); this.c.fx.texte("Letchi précieux ! +60", q.x, q.y - 24, "#ff9cc0", 20);
        this.c.sons.piece(); this.c.kw.ev("trouve", q.x, q.y, { couleur: "#FF9CC0" });
        this.majHud();
        return;
      }
    }
    const tous = this.objets;
    let i = -1, d = 1e9;
    tous.forEach((o, j) => { const p = this.pos(o); const dd = Math.hypot(x - p.x, y - p.y); if (dd < Math.max(34, p.t * 0.6) && dd < d) { d = dd; i = j; } });
    if (i < 0) { this.ouvert = -1; return; }
    const o = tous[i], p = this.pos(o);
    this.sautes.set(i, 0.45);
    if (this.ferme(i)) {   // objet fermé : il faut la clé
      if (!this.prise) { this.ouvert = i; this.c.sons.clic(); return; }
      this.utilisee = true; this.c.sons.bon(); this.dire(this.piece.cle!.ouvre); this.c.fx.etoiles(p.x, p.y, 16);
    }
    this.ouvert = i;
    if (!this.vus.has(i)) {
      this.vus.add(i);
      if (o.leurre) { this.c.sons.clic(); }
      else {
        this.c.sons.pop(this.nbVus); this.score += 20;
        this.c.fx.etoiles(p.x, p.y, 10); this.c.fx.texte("+20", p.x, p.y - p.t * 0.5, "#ffe066", 20);
        this.c.kw.ev("trouve", p.x, p.y);
        this.majHud();
      }
    }
  }
  move(x: number, y: number) {
    if (this.fini || this.reussi > 0) return;
    this.lampe = { x: Math.max(this.scene.x, Math.min(this.scene.x + this.scene.w, x)), y: Math.max(this.scene.y, Math.min(this.scene.y + this.scene.h, y)) };
  }
  up() { for (const t of this.touches) t.appui = 0; }
  valider() {
    if (this.saisie.length < this.piece.code.length) { this.dire(`Il manque des chiffres : le code en a ${this.piece.code.length}.`); return; }
    if (this.saisie === this.piece.code) {
      const gain = Math.max(100, 300 - this.erreurs * 60); this.score += gain;
      this.reussi = 3.2; this.c.sons.bon(); this.c.fx.etoiles(this.L / 2, this.yc + 20, 30);
      this.c.kw.ev("bonne", this.L / 2, this.yc + 20);
    } else { this.erreurs++; this.saisie = ""; this.secoue = 0.4; this.c.sons.mauvais(); this.c.fx.secouer(0.2); this.dire(this.erreurs >= 2 ? "Pas encore. Le bouton Aide s'allume !" : "Pas tout à fait, essaie encore."); }
    this.majHud();
  }
  /** Étoiles : 3 sans erreur, 2 avec une ou deux erreurs, 1 sinon. En mode « Mi rode problèm », l'aide coûte une étoile. */
  etoiles() {
    let e = this.erreurs === 0 ? 3 : this.erreurs <= 2 ? 2 : 1;
    if (this.probleme && this.aide) e = Math.max(1, e - 1);
    return e;
  }
  maj(dt: number) {
    this.temps += dt; this.secoue = Math.max(0, this.secoue - dt); this.messageT = Math.max(0, this.messageT - dt);
    this.sautes.forEach((v, k) => { if (v - dt <= 0) this.sautes.delete(k); else this.sautes.set(k, v - dt); });
    if (this.reussi > 0 && !this.fini) {
      this.reussi -= dt;
      if (this.reussi <= 0) {
        this.fini = true;
        const lignes = [this.piece.savoir.titre.startsWith("Cahier") ? `Page du cahier gagnée : ${this.piece.savoir.titre.replace(/^Cahier de Gramoun Zélie : /, "").replace(/ \(.*$/, "")}` : "Pièce ouverte !"];
        lignes.push(this.letchi ? "Letchi précieux caché trouvé !" : "Un letchi précieux se cachait dans cette pièce…");
        this.c.fin({ gagne: true, score: this.score, etoiles: this.etoiles(), lignes, savoir: this.piece.savoir });
      }
    }
  }
  instantane() {
    return { vus: [...this.vus], saisie: this.saisie, erreurs: this.erreurs, aide: this.aide, score: this.score, ouvert: this.ouvert, letchi: this.letchi, prise: this.prise, utilisee: this.utilisee };
  }
  restaurer(e: unknown) {
    const s = e as { vus?: number[]; saisie?: string; erreurs?: number; aide?: boolean; score?: number; ouvert?: number; letchi?: boolean; prise?: boolean; utilisee?: boolean } | null;
    if (!s) return;
    this.vus = new Set(s.vus || []); this.saisie = (s.saisie || "").slice(0, this.piece.code.length); this.erreurs = s.erreurs || 0;
    this.aide = !!s.aide; this.score = s.score || 0; this.ouvert = s.ouvert ?? -1; this.letchi = !!s.letchi; this.prise = !!s.prise; this.utilisee = !!s.utilisee;
    this.majHud();
  }

  dessiner(ctx: CanvasRenderingContext2D) {
    const p = this.piece, w = Math.min(this.L - 20, 580), x0 = (this.L - w) / 2, ty = this.titre.y, th = this.titre.h;
    panneau(ctx, x0, ty, w, th);
    paragraphe(ctx, p.titre, this.L / 2, ty + 8, w - 20, 20, "#1b3a6a");
    paragraphe(ctx, this.reussi > 0 ? p.bravo : p.texte, this.L / 2, ty + 36, w - 24, 15, "#3a2412", "center", 700, th - 42);
    // la pièce, avec son décor
    const s = this.scene, nuit = this.probleme;
    ctx.save(); arrondi(ctx, s.x, s.y, s.w, s.h, 18); ctx.clip();
    dessinerDecor(ctx, s, p.decor, this.temps);
    ctx.restore();
    const tous = this.objets;
    const dessinerObjet = (o: Objet, i: number) => {
      const q = this.pos(o), saut = this.sautes.get(i) || 0;
      const b = 1 + Math.sin(this.temps * 2.5 + i) * 0.03 + Math.sin((saut / 0.45) * Math.PI) * 0.22;
      const dy = -Math.sin((saut / 0.45) * Math.PI) * q.t * 0.12;
      if (o.img) sprite(ctx, this.c.img(o.img), q.x, q.y + dy, q.t * b);
      else { ctx.font = `${q.t * 0.8 * b}px system-ui, "Apple Color Emoji", sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(o.emoji || "❓", q.x, q.y + dy); }
      if (this.ferme(i)) {   // petit cadenas sur l'objet fermé
        ctx.font = `${Math.max(16, q.t * 0.4)}px system-ui, "Apple Color Emoji", sans-serif`; ctx.fillText("🔒", q.x + q.t * 0.32, q.y - q.t * 0.28);
      }
    };
    tous.forEach(dessinerObjet);
    // l'objet à ramasser
    if (p.cle && !this.prise) {
      const q = this.posCle(), b = 1 + 0.06 * Math.sin(this.temps * 4);
      ctx.fillStyle = `rgba(255,224,120,${0.25 + 0.15 * Math.sin(this.temps * 4)})`; ctx.beginPath(); ctx.arc(q.x, q.y, q.t * 0.55, 0, 7); ctx.fill();
      ctx.font = `${q.t * 0.7 * b}px system-ui, "Apple Color Emoji", sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(p.cle.emoji, q.x, q.y);
    }
    // mode « Mi rode problèm » : la pièce est dans le noir, seule la lampe de poche éclaire
    if (nuit) {
      ctx.save(); arrondi(ctx, s.x, s.y, s.w, s.h, 18); ctx.clip();
      const r = Math.max(70, Math.min(s.w, s.h * 1.7) * 0.34);
      const g = ctx.createRadialGradient(this.lampe.x, this.lampe.y, r * 0.35, this.lampe.x, this.lampe.y, r);
      g.addColorStop(0, "rgba(10,16,40,0)"); g.addColorStop(1, "rgba(10,16,40,0.82)");
      ctx.fillStyle = g; ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.restore();
    }
    // halo jaune des objets pas encore fouillés (toujours visible, même dans le noir)
    tous.forEach((o, i) => {
      if (this.vus.has(i) || o.leurre) return;
      const q = this.pos(o);
      ctx.fillStyle = `rgba(255,240,150,${(nuit ? 0.3 : 0.25) + 0.15 * Math.sin(this.temps * 4 + i)})`; ctx.beginPath(); ctx.arc(q.x, q.y, q.t * 0.58, 0, 7); ctx.fill();
    });
    // le letchi précieux caché : une petite lueur rose qui respire
    if (!this.letchi) {
      const q = this.posLetchi(), r = Math.max(14, q.t * 0.36), a = (nuit ? 0.35 : 0.6) + 0.25 * Math.sin(this.temps * 3);
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = "rgba(255,140,190,0.35)"; ctx.beginPath(); ctx.arc(q.x, q.y, r * 1.5, 0, 7); ctx.fill();
      sprite(ctx, this.c.img("letchi"), q.x, q.y, r * 1.6, 0, 1, false); ctx.restore();
    }
    // carnet : le mémo de chaque indice trouvé reste écrit sous l'objet (au-dessus pour la rangée du bas)
    tous.forEach((o, i) => {
      if (!this.vus.has(i) || o.leurre || !o.note) return;
      const q = this.pos(o);
      ctx.font = `800 12px ${POLICE}`;
      const tw = Math.min(s.w - 16, ctx.measureText(o.note).width + 16), bas = (o.y - 760) / 680 > 0.7;
      const ny = bas ? q.y - q.t * 0.66 - 12 : q.y + q.t * 0.56 + 4, nx = Math.max(s.x + 8 + tw / 2, Math.min(s.x + s.w - 8 - tw / 2, q.x));
      ctx.fillStyle = "rgba(255,252,235,0.95)"; arrondi(ctx, nx - tw / 2, ny, tw, 22, 11); ctx.fill();
      ctx.fillStyle = "#3a2412"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(o.note, nx, ny + 12);
    });
    // sac à dos : l'objet ramassé attend d'être utilisé
    if (p.cle && this.prise && !this.utilisee) {
      const bx = s.x + s.w - 52, by = s.y + 8;
      ctx.fillStyle = "rgba(255,252,235,0.95)"; arrondi(ctx, bx, by, 44, 44, 12); ctx.fill();
      ctx.font = "26px system-ui, \"Apple Color Emoji\", sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(p.cle.emoji, bx + 22, by + 23);
    }
    if (this.ouvert >= 0) {
      const o = tous[this.ouvert], hb = s.h * 0.48;
      panneau(ctx, s.x + 12, s.y + s.h - hb - 10, s.w - 24, hb, "rgba(255,252,235,0.97)");
      paragraphe(ctx, o.nom, this.L / 2, s.y + s.h - hb, s.w - 50, 16, "#8a2a12");
      paragraphe(ctx, this.ferme(this.ouvert) ? p.cle!.ferme : o.indice, this.L / 2, s.y + s.h - hb + 24, s.w - 50, 15, "#3a2412", "center", 700, hb - 34);
    }
    // question, saisie, clavier
    const w2 = Math.min(this.L - 20, 580);
    const txt = this.messageT > 0 ? this.message : this.aide ? `Aide : ${p.aide}` : p.question;
    paragraphe(ctx, txt, this.L / 2, this.yq, w2 - 10, 14, this.messageT > 0 ? "#ffd0b0" : this.aide ? "#ffe066" : "#fff", "center", 800, 36);
    const n = p.code.length, cw = n > 5 ? 36 : 40, dx = this.secoue > 0 ? Math.sin(this.temps * 60) * 8 * this.secoue : 0, yc = this.yc;
    for (let i = 0; i < n; i++) {
      const x = this.L / 2 - (n * (cw + 8)) / 2 + i * (cw + 8) + dx;
      ctx.fillStyle = this.reussi > 0 ? "#3aa85a" : "rgba(255,255,255,0.92)"; arrondi(ctx, x, yc, cw, 46, 10); ctx.fill();
      ctx.font = `800 26px ${POLICE}`; ctx.fillStyle = this.reussi > 0 ? "#fff" : "#1b3a6a"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(this.reussi > 0 ? p.code[i] : this.saisie[i] || "", x + cw / 2, yc + 24);
    }
    const pret = this.saisie.length === n && this.reussi <= 0;
    for (const k of this.touches) {
      ctx.save(); ctx.translate(k.x + k.w / 2, k.y + k.h / 2);
      let sc = 1 - k.appui * 0.08;
      if (k.k === ">" && pret) sc *= 1 + 0.04 * Math.sin(this.temps * 7);
      if (k.k === "?" && this.aideDispo && !this.aide) sc *= 1 + 0.05 * Math.sin(this.temps * 6);
      ctx.scale(sc, sc);
      const aideOn = k.k === "?" && this.aideDispo;
      ctx.fillStyle = k.k === ">" ? (pret ? "#37b25a" : "#2e8a4a") : k.k === "<" ? "#b8361d" : k.k === "?" ? (aideOn ? "#ffc533" : "#9a8a68") : "rgba(255,250,240,0.95)";
      arrondi(ctx, -k.w / 2, -k.h / 2, k.w, k.h, 10); ctx.fill();
      if (aideOn && !this.aide) { ctx.strokeStyle = `rgba(255,240,150,${0.5 + 0.4 * Math.sin(this.temps * 6)})`; ctx.lineWidth = 3; arrondi(ctx, -k.w / 2, -k.h / 2, k.w, k.h, 10); ctx.stroke(); }
      ctx.font = `800 ${k.k.length > 1 || /[<>?]/.test(k.k) ? 15 : 22}px ${POLICE}`; ctx.fillStyle = /[<>?]/.test(k.k) ? "#fff" : "#1b3a6a";
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(k.k === "<" ? "Effacer" : k.k === ">" ? "Ouvrir" : k.k === "?" ? "Aide" : k.k, 0, 1);
      ctx.restore();
    }
  }
}

const IMGS: Record<string, string> = { letchi: "/visuels/letchi-precieux.webp" };
for (const p of D.escape) for (const o of p.objets as unknown as Objet[]) if (o.img) IMGS[o.img] = `/jeux/lontan/${o.img}.webp`;

const def: DefJeu = {
  id: "case-bleue",
  bandeau: true,
  hautPortrait: 136,
  titre: "L'énigme de la Case Bleue",
  accroche: "Retrouve le cahier de recettes de Gramoun Zélie, caché dans la Case Bleue.",
  regles: ["Touche les objets de la pièce pour trouver des indices.", "Assemble les indices pour trouver le code, puis touche Ouvrir.", "Le bouton Aide brille après deux erreurs ou quand tout est fouillé.", "Une pièce par niveau : sans erreur, 3 étoiles."],
  modes: {
    trankil: ["Touche les objets qui brillent : chaque indice reste écrit sous l'objet.", "Ramasse la clé ou l'outil pour ouvrir ce qui est fermé. Un letchi précieux se cache dans chaque pièce.", "Le niveau 51 est la pièce mystère du jour. Le bouton Aide ne coûte pas d'étoile."],
    probleme: ["La pièce est dans le noir : promène ta lampe de poche avec ton doigt.", "Attention aux faux objets : toiles et fourmis ne cachent aucun indice.", "Le bouton Aide coûte une étoile."],
  },
  decor: { lieu: "kaz", heure: "soir" }, themeFx: "lontan",
  sigFx: { succes: ["etoiles", "eclat"], grand: ["etoiles", "anneau", "confettis"] },
  nuit: (mode) => (mode === "probleme" ? 0.5 : 0.12),
  niveaux: NIVEAU_DEFI,
  theme: THEMES.case,
  images: IMGS,
  creer: (c, n) => new CaseBleue(c, n),
};
export default def;
