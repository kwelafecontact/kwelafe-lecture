// Safari endémique : photographie les animaux de La Réunion quand ils sortent des buissons. Chaque espèce nouvelle entre dans ton album.
// Attention aux intrus : les espèces introduites n'ont rien d'endémique.
import { type Contexte, type DefJeu, type Jeu, THEMES, arrondi, texteContour } from "../commun/moteur2d";
import { creerProgression, etoiles3, emoji, borne, consigne } from "../commun/action-pei";

type Espece = { id: string; nom: string; ic: string; pts: number; vie: number; fait: string; intrus?: boolean };
const ESPECES: Espece[] = [
  { id: "tectec", nom: "Tec-tec", ic: "🐦", pts: 60, vie: 1.9, fait: "Le tec-tec (Tarier de La Réunion) est un petit oiseau protégé qui vit seulement sur l'île. Il suit souvent les randonneurs." },
  { id: "papangue", nom: "Papangue", ic: "🦅", pts: 140, vie: 1.2, fait: "Le papangue (Busard de Maillard) est un rapace qui ne vit qu'à La Réunion. Il est en danger et protégé." },
  { id: "petrel", nom: "Pétrel de Barau", ic: "🕊️", pts: 120, vie: 1.3, fait: "Le pétrel de Barau (le « taille-vent ») pêche en mer, mais niche en montagne, vers 2 700 à 2 900 mètres, sur le Piton des Neiges." },
  { id: "gecko", nom: "Gecko vert de Manapany", ic: "🦎", pts: 150, vie: 1.2, fait: "Le gecko vert de Manapany vit seulement sur la côte sud de l'île. Il est très menacé." },
  { id: "merle", nom: "Merle péi", ic: "🐤", pts: 50, vie: 2.0, fait: "Le merle péi (Bulbul de Bourbon) est un oiseau de l'île, souvent entendu avant d'être vu dans les forêts." },
  { id: "tuit", nom: "Tuit-tuit", ic: "🪶", pts: 160, vie: 1.1, fait: "Le tuit-tuit (Échenilleur de La Réunion) est un oiseau rare et menacé, qui ne vit que dans les forêts de l'île." },
  { id: "chameleon", nom: "Caméléon", ic: "🦎", pts: -40, vie: 1.8, intrus: true, fait: "Le caméléon panthère vit à La Réunion, mais il a été introduit : il n'est pas endémique." },
];
const FAITS = ESPECES.filter((e) => !e.intrus).map((e) => ({ titre: e.nom, texte: e.fait })).concat([{ titre: "Endémique", texte: "Une espèce endémique vit naturellement à un seul endroit du monde. La Réunion en compte beaucoup, surtout dans ses forêts et ses montagnes." }]);
const DEFIS = [
  { txt: "Prends 8 bonnes photos", cle: "photos", cible: 8 },
  { txt: "Réussis 3 photos parfaites", cle: "parfaites", cible: 3 },
  { txt: "Photographie 3 espèces différentes", cle: "especes", cible: 3 },
];
const P = creerProgression("safari-endemique", "Album du safari", DEFIS, FAITS, "📷");
const POS: [number, number][] = [[0.18, 0.35], [0.5, 0.28], [0.82, 0.38], [0.3, 0.68], [0.7, 0.72]];
type Apparu = { esp: Espece; b: number; t: number; pris: boolean };

class Safari implements Jeu {
  L: number; H: number; pb: boolean; t = 0; duree: number; obj: number; apparus: Apparu[] = []; prochain = 1; score = 0; photos = 0; parfaites = 0; vus = new Set<string>(); fini = false; curseur = { x: 0, y: 0 }; flash = 0; sec = -1; tests = 0; album: string[];
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme"; this.duree = this.pb ? 40 : 50; this.obj = 5 + Math.floor(niveau * 0.9); this.album = P.extra.lire<string[]>("album", []); this.hud();
  }
  hud() { this.c.hud({ score: this.score, temps: Math.max(0, this.duree - this.t), objectif: `${this.photos}/${this.obj} photos`, info: `Album : ${this.album.length}/${ESPECES.length - 1} espèces` }); }
  redim(L: number, H: number) { this.L = L; this.H = H; }
  zone() { const top = Math.max(120, this.H * 0.16); return { x: 20, y: top, w: this.L - 40, h: this.H - top - 24 }; }
  pos(b: number) { const z = this.zone(); return { x: z.x + z.w * POS[b][0], y: z.y + z.h * POS[b][1] }; }
  move(x: number, y: number) { this.curseur = { x, y }; }
  down(x: number, y: number) {
    if (this.fini) return; this.curseur = { x, y }; this.flash = 0.18; this.tests++;
    let a: Apparu | null = null, dm = 1e9; for (const q of this.apparus) { if (q.pris) continue; const p = this.pos(q.b), d = Math.hypot(p.x - x, p.y - y); if (d < dm) { dm = d; a = q; } }
    const rayon = Math.min(70, this.zone().w * 0.14);
    if (!a || dm > rayon) { this.c.sons.tic(); return; }
    a.pris = true; const p = this.pos(a.b), e = a.esp, k = a.t / e.vie, parfait = k > 0.25 && k < 0.7;
    if (e.intrus) { this.score = Math.max(0, this.score + e.pts); this.c.kw.ev("erreur", p.x, p.y, { grave: false }); this.c.sons.mauvais(); this.c.fx.texte("Introduit, pas endémique", p.x, p.y - 40, "#ffd0c0", 16); }
    else {
      this.photos++; const pts = Math.round(e.pts * (parfait ? 1.5 : 1)); this.score += pts; if (parfait) this.parfaites++;
      const nouveau = !this.album.includes(e.id); if (nouveau) { this.album.push(e.id); P.extra.ecrire("album", this.album); }
      this.vus.add(e.id); this.c.kw.ev(parfait ? "trouve" : "bonne", p.x, p.y, { points: pts }); this.c.sons.pop(Math.min(8, this.photos));
      this.c.fx.texte(nouveau ? `${e.nom} : nouveau dans l'album !` : parfait ? "Photo parfaite !" : "Photo prise", p.x, p.y - 44, nouveau ? "#ffe066" : "#bfffc8", 16);
    }
    this.hud();
  }
  maj(dt: number) {
    if (this.fini) return; this.t += dt; if (this.flash > 0) this.flash -= dt;
    this.prochain -= dt;
    if (this.prochain <= 0) {
      const libres = POS.map((_, i) => i).filter((i) => !this.apparus.some((a) => a.b === i)); if (libres.length) {
        const pool = ESPECES.filter((e) => !e.intrus || this.niveau >= 2 || this.c.rnd() < 0.15), esp = this.c.rnd() < 0.2 + Math.min(0.2, this.niveau * 0.02) ? ESPECES[6] : pool[Math.floor(this.c.rnd() * pool.length)];
        this.apparus.push({ esp, b: libres[Math.floor(this.c.rnd() * libres.length)], t: 0, pris: false });
      }
      this.prochain = Math.max(0.45, (this.pb ? 0.9 : 1.2) - this.niveau * 0.05) * (0.7 + this.c.rnd() * 0.6);
    }
    const vitesse = 1 + this.niveau * 0.05 + (this.pb ? 0.25 : 0);
    for (const a of this.apparus) a.t += dt * vitesse;
    this.apparus = this.apparus.filter((a) => a.t < a.esp.vie + 0.5);
    const sec = Math.ceil(this.duree - this.t); if (sec !== this.sec) { this.sec = sec; this.hud(); }
    if (this.t >= this.duree) this.finir();
  }
  finir() {
    this.fini = true; const ok = this.photos >= this.obj;
    const b = P.bilan(this.score, { photos: this.photos, parfaites: this.parfaites, especes: this.vus.size }, this.c.rnd);
    this.c.fin({ gagne: ok, score: this.score, etoiles: ok ? etoiles3(this.photos, [this.obj, Math.round(this.obj * 1.3), Math.round(this.obj * 1.7)]) : 0, lignes: [`${this.photos} bonnes photos, ${this.vus.size} espèce${this.vus.size > 1 ? "s" : ""} différente${this.vus.size > 1 ? "s" : ""}.`, ok ? "Ton album s'enrichit !" : `Il fallait ${this.obj} photos : appuie au moment où l'animal est bien sorti.`, ...b.lignes], savoir: b.savoir });
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this, z = this.zone();
    const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#bfe8b0"); bg.addColorStop(1, "#3f8a48"); ctx.fillStyle = bg; ctx.fillRect(0, 0, L, H);
    ctx.fillStyle = "rgba(30,90,40,0.5)"; for (let i = 0; i < 6; i++) { const x = (i + 0.5) * L / 6; ctx.beginPath(); ctx.moveTo(x - 36, H); ctx.lineTo(x, z.y - 20 - (i % 2) * 24); ctx.lineTo(x + 36, H); ctx.fill(); }
    const rb = Math.min(52, z.w * 0.1);
    POS.forEach((_, b) => {
      const p = this.pos(b), a = this.apparus.find((q) => q.b === b);
      if (a) { const k = a.t / a.esp.vie, haut = Math.sin(borne(k, 0, 1) * Math.PI), sz = Math.min(64, z.w * 0.14); ctx.save(); ctx.beginPath(); ctx.rect(p.x - 80, p.y - sz * 1.6, 160, sz * 1.6 + 6); ctx.clip(); emoji(ctx, a.esp.ic, p.x, p.y + 8 - haut * sz * 0.95, sz, 0, a.pris ? 0.4 : 1); ctx.restore(); if (!a.pris && k > 0.25 && k < 0.7) { ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y - sz * 0.4, sz * 0.7, 0, 7); ctx.stroke(); } }
      ctx.fillStyle = "#2f7a3a"; ctx.beginPath(); ctx.ellipse(p.x, p.y + 10, rb, rb * 0.55, 0, 0, 7); ctx.ellipse(p.x - rb * 0.55, p.y + 14, rb * 0.6, rb * 0.4, 0, 0, 7); ctx.ellipse(p.x + rb * 0.55, p.y + 14, rb * 0.6, rb * 0.4, 0, 0, 7); ctx.fill();
    });
    // viseur
    const c = this.curseur; if (c.x || c.y) { ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 2; ctx.strokeRect(c.x - 24, c.y - 24, 48, 48); ctx.beginPath(); ctx.moveTo(c.x - 8, c.y); ctx.lineTo(c.x + 8, c.y); ctx.moveTo(c.x, c.y - 8); ctx.lineTo(c.x, c.y + 8); ctx.stroke(); }
    if (this.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${this.flash * 3})`; ctx.fillRect(0, 0, L, H); }
    if (this.t < 7) { ctx.save(); ctx.globalAlpha = Math.min(1, 7 - this.t); consigne(ctx, "Touche l'animal quand il est bien sorti du buisson", L / 2, H - 50, Math.min(16, L / 24), L - 70); ctx.restore(); }
    texteContour(ctx, `📷 ${this.photos}/${this.obj}`, L / 2, Math.max(112, H * 0.14), 14, "#fff");
  }
}
const def: DefJeu = {
  id: "safari-endemique", titre: "Safari endémique", accroche: "Photographie les animaux de l'île et complète ton album.",
  regles: ["Les animaux sortent des buissons.", "Touche-les au bon moment pour les photographier.", "Les espèces introduites ne comptent pas."],
  modes: {
    trankil: ["Touche l'animal quand il est bien sorti.", "Ils restent un peu plus longtemps.", "Complète ton album espèce après espèce."],
    probleme: ["Touche l'animal quand il est bien sorti.", "Ils filent plus vite.", "Les intrus te font perdre des points."],
  },
  themeFx: "oiseaux", niveaux: 8, theme: THEMES.jardin, creer: (c, n) => new Safari(c, n), progression: P.progression,
};
export default def;
