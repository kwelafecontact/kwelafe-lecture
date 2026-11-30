// L'énigme de la Case Bleue : escape game dans la kaz de Gramoun Zélie, une pièce par niveau.
// Refonte partielle (30 nov. 2026) : mise en page calculée depuis le bas, carnet d'indices sous chaque objet trouvé,
// code incomplet sans erreur, aide qui s'allume, retours à chaque objet, letchi caché, page de recette à gagner,
// modes « Mi vé zoué trankil » et « Mi rode problèm » (lampe de poche), reprise après interruption.
import { type Contexte, type DefJeu, type Jeu, THEMES, sprite, arrondi } from "../commun/moteur2d";
import { paragraphe, panneau, POLICE } from "../commun/texte";
import D from "../serie2/donnees";

type Objet = { x: number; y: number; t: number; img?: string; emoji?: string; nom: string; indice: string; leurre?: boolean };
type Touche = { k: string; x: number; y: number; w: number; h: number; appui: number };

/** Petit mémo écrit sous chaque objet fouillé (il ne donne jamais la réponse, il rappelle l'indice). */
const NOTES: string[][] = [
  ["Doigts d'une main", "1er : pattes de poule", "Dernier : jours/semaine"],
  ["1er chiffre : 1", "L'œuf : 9", "1848 : 2 derniers"],
  ["Devinette : lettres", "Télé 1964 : 2 derniers", "Devinette, puis radio"],
  ["3 + 5 assiettes", "Ajoute un zéro", "2 chiffres"],
  ["Riz blanc : ingrédients", "Épices pilées", "Le riz d'abord"],
  ["1er : cirques", "2e : portes (2)", "Dernier : pattes du cabri"],
  ["Lettres de la réponse", "Canne : 4 encoches", "Écris-le deux fois"],
  ["1er : côtés du samoussa", "Jours du week-end", "Termine par 0"],
  ["Fers : 7 et 5", "Le plus grand d'abord", "Puis le petit + 1"],
  ["Piton des Neiges : 3 070 m", "2 premiers chiffres", "2 chiffres"],
  ["Portail, cour", "Puis la cuisine", "Portail 257, cour 1948, cuisine 23"],
];

/** Un letchi précieux se cache dans chaque pièce, loin des objets à fouiller (coordonnées de la scène 1536 x 1440). */
const LETCHIS: [number, number][] = [
  [1330, 1010], [110, 1180], [1330, 1280], [110, 1020], [1320, 1180], [920, 1290], [120, 1330], [1330, 1010], [500, 1010], [1330, 1180], [1330, 1290],
];
/** Deux faux objets par pièce en mode « Mi rode problèm » : de la poussière, rien d'autre. */
const LEURRES: Objet[][] = LETCHIS.map(([lx], i) => [
  { x: lx > 700 ? 120 : 1300, y: 1050 + (i % 3) * 60, t: 150, emoji: "🕸️", nom: "Une toile d'araignée", indice: "Rien ici, juste de la poussière. Continue de chercher.", leurre: true },
  { x: 800 + (i % 2) * 120, y: 1010, t: 130, emoji: "🐜", nom: "Une file de fourmis", indice: "Elles vont chercher du sucre. Pas d'indice ici.", leurre: true },
]);

class CaseBleue implements Jeu {
  L: number; H: number;
  piece: (typeof D.escape)[number];
  vus = new Set<number>(); ouvert = -1;
  saisie = ""; erreurs = 0; aide = false; reussi = 0;
  letchi = false;
  touches: Touche[] = []; scene = { x: 0, y: 0, w: 0, h: 0 };
  titre = { y: 0, h: 0 }; yq = 0; yc = 0;
  score = 0; fini = false; temps = 0; secoue = 0; message = ""; messageT = 0;
  sautes = new Map<number, number>();
  lampe = { x: 0, y: 0 };
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H;
    this.piece = D.escape[niveau - 1];
    this.disposer();
    this.lampe = { x: this.scene.x + this.scene.w / 2, y: this.scene.y + this.scene.h / 2 };
    this.majHud();
  }
  get probleme() { return this.c.mode === "probleme"; }
  get reels(): Objet[] { return this.piece.objets as unknown as Objet[]; }
  /** Objets de la pièce, plus les leurres du mode « Mi rode problèm » (à la suite des vrais objets). */
  get objets(): Objet[] { return this.probleme ? [...this.reels, ...LEURRES[this.niveau - 1]] : this.reels; }
  get nbVus() { let n = 0; this.vus.forEach((i) => { if (i < this.reels.length) n++; }); return n; }
  get aideDispo() { return this.erreurs >= 2 || this.nbVus === this.reels.length; }
  majHud() { this.c.hud({ score: this.score, objectif: `Pièce ${this.niveau}/${D.escape.length}`, info: `Indices ${this.nbVus}/${this.reels.length} · code à ${this.piece.code.length} chiffres` }); }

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
  pos(o: Objet) { const s = this.scene; return { x: s.x + (o.x / 1536) * s.w, y: s.y + ((o.y - 760) / 680) * s.h, t: Math.min(s.w, s.h * 1.6) * (o.t / 1536) * 1.5 }; }
  posLetchi() { const [lx, ly] = LETCHIS[this.niveau - 1]; return this.pos({ x: lx, y: ly, t: 120 } as Objet); }
  dire(t: string) { this.message = t; this.messageT = 2.2; }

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
    if (i >= 0) {
      this.ouvert = i;
      const p = this.pos(tous[i]);
      this.sautes.set(i, 0.45);
      if (!this.vus.has(i)) {
        this.vus.add(i);
        if (tous[i].leurre) { this.c.sons.clic(); }
        else {
          this.c.sons.pop(this.nbVus); this.score += 20;
          this.c.fx.etoiles(p.x, p.y, 10); this.c.fx.texte("+20", p.x, p.y - p.t * 0.5, "#ffe066", 20);
          this.c.kw.ev("trouve", p.x, p.y);
          this.majHud();
        }
      }
    } else this.ouvert = -1;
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
        const rec = D.recettes[(this.niveau - 1) % D.recettes.length];
        const lignes = [`Page du cahier gagnée : ${rec.nom}`];
        lignes.push(this.letchi ? "Letchi précieux caché trouvé !" : "Un letchi précieux se cachait dans cette pièce…");
        this.c.fin({
          gagne: true, score: this.score, etoiles: this.etoiles(), lignes,
          savoir: { titre: `Cahier de Gramoun Zélie : ${rec.nom} (${rec.fr})`, texte: `Avec : ${rec.bons.join(", ")}.\n${rec.conseil}` },
        });
      }
    }
  }
  instantane() {
    return { vus: [...this.vus], saisie: this.saisie, erreurs: this.erreurs, aide: this.aide, score: this.score, ouvert: this.ouvert, letchi: this.letchi };
  }
  restaurer(e: unknown) {
    const s = e as { vus?: number[]; saisie?: string; erreurs?: number; aide?: boolean; score?: number; ouvert?: number; letchi?: boolean } | null;
    if (!s) return;
    this.vus = new Set(s.vus || []); this.saisie = (s.saisie || "").slice(0, this.piece.code.length); this.erreurs = s.erreurs || 0;
    this.aide = !!s.aide; this.score = s.score || 0; this.ouvert = s.ouvert ?? -1; this.letchi = !!s.letchi;
    this.majHud();
  }

  dessiner(ctx: CanvasRenderingContext2D) {
    const p = this.piece, w = Math.min(this.L - 20, 580), x0 = (this.L - w) / 2, ty = this.titre.y, th = this.titre.h;
    panneau(ctx, x0, ty, w, th);
    paragraphe(ctx, p.titre, this.L / 2, ty + 8, w - 20, 20, "#1b3a6a");
    paragraphe(ctx, this.reussi > 0 ? p.bravo : p.texte, this.L / 2, ty + 36, w - 24, 15, "#3a2412", "center", 700, th - 42);
    // la pièce de la Case Bleue
    const s = this.scene, nuit = this.probleme;
    ctx.save(); arrondi(ctx, s.x, s.y, s.w, s.h, 18); ctx.clip();
    const mur = ctx.createLinearGradient(0, s.y, 0, s.y + s.h); mur.addColorStop(0, "#3a7ac8"); mur.addColorStop(0.68, "#2a5aa0"); mur.addColorStop(0.68, "#8a5a32"); mur.addColorStop(1, "#5e3a1e");
    ctx.fillStyle = mur; ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.strokeStyle = "rgba(255,255,255,0.08)"; ctx.lineWidth = 2;
    for (let x = s.x; x < s.x + s.w; x += 26) { ctx.beginPath(); ctx.moveTo(x, s.y); ctx.lineTo(x, s.y + s.h * 0.68); ctx.stroke(); }
    ctx.strokeStyle = "rgba(0,0,0,0.15)"; for (let y = s.y + s.h * 0.68; y < s.y + s.h; y += 14) { ctx.beginPath(); ctx.moveTo(s.x, y); ctx.lineTo(s.x + s.w, y); ctx.stroke(); }
    ctx.restore();
    const tous = this.objets;
    const dessinerObjet = (o: Objet, i: number) => {
      const q = this.pos(o), saut = this.sautes.get(i) || 0;
      const b = 1 + Math.sin(this.temps * 2.5 + i) * 0.03 + Math.sin((saut / 0.45) * Math.PI) * 0.22;
      const dy = -Math.sin((saut / 0.45) * Math.PI) * q.t * 0.12;
      if (o.img) sprite(ctx, this.c.img(o.img), q.x, q.y + dy, q.t * b);
      else { ctx.font = `${q.t * 0.8 * b}px system-ui, "Apple Color Emoji", sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(o.emoji || "❓", q.x, q.y + dy); }
    };
    tous.forEach(dessinerObjet);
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
      if (!this.vus.has(i) || o.leurre) return;
      const q = this.pos(o), note = NOTES[this.niveau - 1][i];
      ctx.font = `800 12px ${POLICE}`;
      const tw = Math.min(s.w - 16, ctx.measureText(note).width + 16), bas = (o.y - 760) / 680 > 0.7;
      const ny = bas ? q.y - q.t * 0.66 - 12 : q.y + q.t * 0.56 + 4, nx = Math.max(s.x + 8 + tw / 2, Math.min(s.x + s.w - 8 - tw / 2, q.x));
      ctx.fillStyle = "rgba(255,252,235,0.95)"; arrondi(ctx, nx - tw / 2, ny, tw, 22, 11); ctx.fill();
      ctx.fillStyle = "#3a2412"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(note, nx, ny + 12);
    });
    if (this.ouvert >= 0) {
      const o = tous[this.ouvert], hb = s.h * 0.48;
      panneau(ctx, s.x + 12, s.y + s.h - hb - 10, s.w - 24, hb, "rgba(255,252,235,0.97)");
      paragraphe(ctx, o.nom, this.L / 2, s.y + s.h - hb, s.w - 50, 16, "#8a2a12");
      paragraphe(ctx, o.indice, this.L / 2, s.y + s.h - hb + 24, s.w - 50, 15, "#3a2412", "center", 700, hb - 34);
    }
    // question, saisie, clavier
    const w2 = Math.min(this.L - 20, 580);
    const txt = this.messageT > 0 ? this.message : this.aide ? `Aide : ${p.aide}` : p.question;
    paragraphe(ctx, txt, this.L / 2, this.yq, w2 - 10, 14, this.messageT > 0 ? "#ffd0b0" : this.aide ? "#ffe066" : "#fff", "center", 800, 36);
    const n = p.code.length, cw = 40, dx = this.secoue > 0 ? Math.sin(this.temps * 60) * 8 * this.secoue : 0, yc = this.yc;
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
  titre: "L'énigme de la Case Bleue",
  accroche: "Retrouve le cahier de recettes de Gramoun Zélie, caché dans la Case Bleue.",
  regles: ["Touche les objets de la pièce pour trouver des indices.", "Assemble les indices pour trouver le code, puis touche Ouvrir.", "Le bouton Aide brille après deux erreurs ou quand tout est fouillé.", "Une pièce par niveau : sans erreur, 3 étoiles."],
  modes: {
    trankil: ["Touche les objets qui brillent : chaque indice reste écrit sous l'objet.", "Un letchi précieux se cache dans chaque pièce.", "Le bouton Aide ne coûte pas d'étoile."],
    probleme: ["La pièce est dans le noir : promène ta lampe de poche avec ton doigt.", "Attention aux faux objets : toiles et fourmis ne cachent aucun indice.", "Le bouton Aide coûte une étoile."],
  },
  decor: { lieu: "kaz", heure: "soir" }, themeFx: "lontan",
  sigFx: { succes: ["etoiles", "eclat"], grand: ["etoiles", "anneau", "confettis"] },
  nuit: (mode) => (mode === "probleme" ? 0.5 : 0.12),
  niveaux: D.escape.length,
  theme: THEMES.case,
  images: IMGS,
  creer: (c, n) => new CaseBleue(c, n),
};
export default def;
