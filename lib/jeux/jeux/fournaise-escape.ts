// Fournaise Escape : une coulée de lave descend dans l'Enclos Fouqué. On touche chaque randonneur pour qu'il coure
// vers la sortie du Pas de Bellecombe avant que la lave n'arrive. De plus en plus de monde, de plus en plus vite.
// Décor : l'illustration de l'Enclos de la bibliothèque Kwélafé (public/jeux/fonds/fournaise-escape.webp).
// Tout est repérable à l'écran : les positions sont recalées quand l'écran tourne, et la partie se reprend après une interruption.
import { type Contexte, type DefJeu, type Jeu, THEMES, texteContour, arrondi } from "../commun/moteur2d";
import { creerProgression, etoiles3, borne } from "../commun/action-pei";

// Lé vré ! Des faits vérifiés (Observatoire volcanologique du Piton de la Fournaise, préfecture, CNES, Université de La Réunion).
const FAITS = [
  { titre: "Un volcan très actif", texte: "Le Piton de la Fournaise est l'un des volcans les plus actifs du monde. Depuis 1998, il s'éveille en moyenne deux fois par an, avec parfois de longues pauses." },
  { titre: "L'Enclos Fouqué", texte: "Presque toutes les éruptions ont lieu dans l'Enclos Fouqué, une grande caldeira en forme de fer à cheval, ouverte du côté de la mer." },
  { titre: "Le Grand Brûlé", texte: "Le Grand Brûlé est la partie basse de l'Enclos, tout près de la mer. Les coulées récentes y terminent leur course, et la Route des Laves le traverse." },
  { titre: "L'Observatoire", texte: "L'Observatoire volcanologique du Piton de la Fournaise surveille le volcan depuis 1979, avec des capteurs installés sur la montagne. Il prévient la préfecture quand une éruption se prépare." },
  { titre: "Quand le volcan s'éveille", texte: "Quand une éruption a lieu dans l'Enclos, la préfecture en interdit l'accès au public. On attend la réouverture avant d'y retourner." },
  { titre: "Notre-Dame-des-Laves", texte: "En avril 1977, la lave a traversé le village de Piton Sainte-Rose et brûlé le portail de l'église, puis elle s'est arrêtée presque sur son seuil. L'église a reçu le nom de Notre-Dame-des-Laves." },
  { titre: "Le Pas de Bellecombe", texte: "Le Pas de Bellecombe est le belvédère d'où l'on domine l'Enclos Fouqué. C'est le point de départ des randonnées vers le cratère Dolomieu." },
  { titre: "Deux visages de la lave", texte: "Une fois refroidie, la lave a deux visages : la lave cordée, lisse et en forme de cordes, et les gratons, rugueux et coupants." },
  { titre: "Les cheveux de Pelé", texte: "Quand la lave est projetée, elle peut s'étirer en fins fils de verre que l'on appelle cheveux de Pelé. Ils sont coupants : on ne les touche pas." },
  { titre: "Les premiers habitants de la lave", texte: "Sur une coulée récente, ce sont les lichens et les fougères qui arrivent les premiers. Petit à petit, un sol se forme et d'autres plantes s'installent." },
];
const DEFIS = [
  { txt: "Mets 5 personnes à l'abri", cle: "sauves", cible: 5 },
  { txt: "Mets tout le monde à l'abri sur un niveau", cle: "parfait", cible: 1 },
  { txt: "Mets 3 personnes à l'abri en moins de 5 secondes", cle: "rafale", cible: 3 },
  { txt: "Ramasse un letchi précieux", cle: "letchis", cible: 1 },
];
const P = creerProgression("fournaise-escape", "Carnet du volcan", DEFIS, FAITS, "🌋");

// Palette de La Réunion : flamboyant, océan, soleil, canne, forêt, terre volcanique.
const COUL_HABITS = ["#D9342B", "#2E9BD0", "#FFC93A", "#5BA83F", "#F28A2E", "#1FA3A8", "#C94A8A"];
const COUL_PEAU = ["#F0C8A0", "#D9A066", "#B87A4B", "#8D5A3A"];
const HAUT = 128;          // le bandeau de score et la consigne occupent le haut de l'écran
const NB_MAX = 10;

type Genre = "adulte" | "marmaille" | "gramoun";
type Pers = { x: number; y: number; vx: number; vy: number; etat: "erre" | "court" | "sauve" | "perdu"; genre: Genre; coul: string; peau: string; ph: number; chg: number; tp: number; slot: number; tx: number; saute: number };
type Rocher = { x: number; y: number; r: number; g: number };
type Letchi = { x: number; y: number; pris: boolean };

// ---- dessins mis en cache (une seule fois) ----
let tuileLave: HTMLCanvasElement | null = null;
function lave(): HTMLCanvasElement | null {
  if (tuileLave || typeof document === "undefined") return tuileLave;
  const c = document.createElement("canvas"); c.width = c.height = 192;
  const g = c.getContext("2d"); if (!g) return null;
  let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const fond = g.createLinearGradient(0, 0, 192, 192); fond.addColorStop(0, "#2a120c"); fond.addColorStop(1, "#43180d"); g.fillStyle = fond; g.fillRect(0, 0, 192, 192);
  // plaques de croûte sombre et fissures lumineuses (le motif se répète sans raccord visible)
  for (let i = 0; i < 26; i++) {
    const x = r() * 192, y = r() * 192, rr = 14 + r() * 26;
    for (const [dx, dy] of [[0, 0], [-192, 0], [192, 0], [0, -192], [0, 192]]) { g.fillStyle = `rgba(20,8,6,${0.35 + r() * 0.3})`; g.beginPath(); g.ellipse(x + dx, y + dy, rr, rr * 0.7, r() * 3, 0, 7); g.fill(); }
  }
  g.lineCap = "round";
  for (let i = 0; i < 38; i++) {
    const x = r() * 192, y = r() * 192, a = r() * 6.28, l = 12 + r() * 30;
    for (const [dx, dy] of [[0, 0], [-192, 0], [192, 0], [0, -192], [0, 192]]) {
      g.strokeStyle = "rgba(255,110,30,0.35)"; g.lineWidth = 4; g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + Math.cos(a) * l * 0.5 + 6, y + dy + Math.sin(a) * l * 0.5 - 6, x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); g.stroke();
      g.strokeStyle = "rgba(255,190,70,0.8)"; g.lineWidth = 1.6; g.stroke();
    }
  }
  tuileLave = c; return c;
}

class Fournaise implements Jeu {
  L: number; H: number; pb: boolean;
  t = 0; ly = -30; vl: number; gens: Pers[] = []; rochers: Rocher[] = []; letchis: Letchi[] = [];
  sauves = 0; perdus = 0; fini = false; celeb = 0; recents: number[] = []; rafale = 0; pret = 1.2;
  score = 0; ramasses = 0; tuto = true; serie = 0; derniere = -9; vague: number[] = [];
  lumieres: ({ deplacer?: (x: number, y: number) => void; eteindre?: (d?: number) => void } | null)[] = [];
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme";
    const n = Math.min(NB_MAX, 4 + Math.floor(niveau / 2));
    this.vl = (this.pb ? 0.0195 : 0.0145) + niveau * 0.0016;      // en parts de la hauteur par seconde : même durée sur tous les écrans
    const r = c.rnd;
    const nbMarmaille = niveau >= 8 ? 2 : niveau >= 2 ? 1 : 0, nbGramoun = niveau >= 8 ? 2 : niveau >= 4 ? 1 : 0;
    const haut = this.hautJeu(), bas = this.basJeu();
    for (let i = 0; i < Math.min(5, 1 + Math.floor(niveau / 2)); i++) {
      for (let essai = 0; essai < 12; essai++) {
        const rr = 20 + r() * 12, x = 56 + r() * (c.L - 112), y = haut + 30 + r() * Math.max(10, bas - haut - 110);
        if (this.rochers.every((o) => Math.hypot(o.x - x, o.y - y) > o.r + rr + 40)) { this.rochers.push({ x, y, r: rr, g: r() * 6 }); break; }
      }
    }
    for (let i = 0; i < n; i++) {
      const genre: Genre = i < nbGramoun ? "gramoun" : i < nbGramoun + nbMarmaille ? "marmaille" : "adulte";
      let x = 40, y = haut + 40;
      for (let essai = 0; essai < 30; essai++) {
        x = 40 + r() * (c.L - 80); y = haut + 30 + r() * Math.max(20, bas - haut - 90);
        if (this.rochers.every((o) => Math.hypot(o.x - x, o.y - y) > o.r + 30) && this.gens.every((p) => Math.hypot(p.x - x, p.y - y) > 46)) break;
      }
      this.gens.push({ x, y, vx: 0, vy: 0, etat: "erre", genre, coul: COUL_HABITS[(i + Math.floor(r() * 3)) % COUL_HABITS.length], peau: COUL_PEAU[Math.floor(r() * COUL_PEAU.length)], ph: r() * 6, chg: 0, tp: 0, slot: -1, tx: 0, saute: 0 });
    }
    // une coupe de vie : on mélange pour que les gramoun et les marmailles ne soient pas toujours en haut
    for (let i = this.gens.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const a = this.gens[i].genre; this.gens[i].genre = this.gens[j].genre; this.gens[j].genre = a; }
    const nl = niveau >= 5 ? 2 : 1;
    for (let i = 0; i < nl; i++) {
      for (let essai = 0; essai < 30; essai++) {
        const x = 50 + r() * (c.L - 100), y = haut + 50 + r() * Math.max(10, bas - haut - 130);
        if (this.rochers.every((o) => Math.hypot(o.x - x, o.y - y) > o.r + 34) && this.letchis.every((l) => Math.hypot(l.x - x, l.y - y) > 80)) { this.letchis.push({ x, y, pris: false }); break; }
      }
    }
    for (let i = 0; i < 3; i++) this.lumieres.push(c.kw.lampe(c.L * (0.2 + 0.3 * i), 0, { couleur: "#FF6A1A", rayon: 190, force: 0.9, scintille: 0.3 }));
    c.kw.ambiance("volcan");
    this.hud();
  }
  hautJeu() { return Math.min(HAUT + 10, this.H * 0.34); }
  sortieY() { return this.H - Math.max(58, Math.min(100, this.H * 0.13)); }
  basJeu() { return this.sortieY() - 40; }
  hud() {
    const n = this.gens.length;
    this.c.hud({ score: this.score, objectif: `${this.sauves}/${n} à l'abri`, info: this.tuto ? "Touche une personne pour la guider" : this.perdus ? `${this.perdus} récupéré${this.perdus > 1 ? "s" : ""} par l'hélico` : "La lave descend" });
  }
  /** L'écran a tourné ou changé de taille : tout est recalé, rien ne sort du cadre. */
  redim(L: number, H: number) {
    if (!(L > 0 && H > 0)) return;
    const kx = L / this.L, ky = H / this.H, k = Math.min(kx, ky);
    for (const p of this.gens) { p.x *= kx; p.y *= ky; p.tx *= kx; }
    for (const o of this.rochers) { o.x *= kx; o.y *= ky; o.r *= k; }
    for (const l of this.letchis) { l.x *= kx; l.y *= ky; }
    this.ly *= ky; this.L = L; this.H = H;
    this.rangerTout();
  }
  rangerTout() {
    const haut = this.hautJeu(), sy = this.sortieY();
    for (const p of this.gens) {
      if (p.etat === "erre") { p.x = borne(p.x, 24, this.L - 24); p.y = borne(p.y, haut, sy - 50); }
      else if (p.etat === "court") { p.x = borne(p.x, 24, this.L - 24); p.y = borne(p.y, 40, this.H - 12); }
      else if (p.etat === "sauve") { p.x = borne(p.x, 24, this.L - 24); p.y = Math.max(sy + 8, borne(p.y, 40, this.H - 14)); }
    }
  }
  down(x: number, y: number) {
    if (this.fini || this.pret > 0.6 && this.t < 0.2) return;
    let m: Pers | null = null, dm = 70;
    for (const p of this.gens) if (p.etat === "erre") { const d = Math.hypot(p.x - x, p.y - 8 - y); if (d < dm) { dm = d; m = p; } }
    if (!m) { this.c.kw.joue("poussiere", x, y, { intensite: 0.2 }); return; }
    m.etat = "court"; m.saute = 0.25;
    if (this.tuto) { this.tuto = false; this.hud(); }
    this.c.sons.pop(2); this.c.kw.ev("clic", m.x, m.y);
    this.c.kw.onoma("Alé !", m.x, m.y - 46, 0.4); this.c.kw.joue("poussiere", m.x, m.y + 14, { intensite: 0.4 });
  }
  gagneLetchi(l: Letchi) {
    l.pris = true; this.ramasses++; this.score += 50;
    this.c.kw.ev("letchi", l.x, l.y, { n: 1 }); this.c.sons.piece();
    this.c.fx.texte("+1 letchi précieux", l.x, l.y - 24, "#ffd0d0", 20); this.c.fx.etoiles(l.x, l.y, 12);
    this.hud();
  }
  fin(gagne: boolean) {
    if (this.fini) return; this.fini = true;
    const n = this.gens.length, e = gagne ? etoiles3(this.sauves / n, [0.5, 0.75, 1]) : 0;
    if (e > 0) this.score += 100 * e;
    const b = P.bilan(this.score, { sauves: this.sauves, parfait: this.sauves === n ? 1 : 0, rafale: this.rafale, letchis: this.ramasses }, this.c.rnd);
    for (const l of this.lumieres) { try { l?.eteindre?.(400); } catch { /* rien */ } }
    this.c.kw.ambiance(null);
    this.c.fin({
      gagne: e > 0, score: this.score, etoiles: e,
      lignes: [
        `${this.sauves} personne${this.sauves > 1 ? "s" : ""} sur ${n} à l'abri`,
        ...(this.ramasses ? [`${this.ramasses} letchi${this.ramasses > 1 ? "s" : ""} précieux ramassé${this.ramasses > 1 ? "s" : ""}`] : []),
        ...(e === 0 ? ["Pas de souci : l'hélico a mis les autres en sécurité. Retente, touche-les un peu plus tôt !"] : e < 3 ? ["Pour 3 étoiles, mets tout le monde à l'abri."] : ["Tout le monde est à l'abri, bravo !"]),
        ...b.lignes,
      ],
      savoir: { titre: b.savoir.titre, texte: b.savoir.texte },
      extra: { ltPartie: Date.now() + "-" + Math.floor(this.c.rnd() * 1e6), ltPrecieux: Math.min(3, this.ramasses) },
    });
  }
  /** Un randonnerr entre dans la zone d'abri. */
  arrive(p: Pers) {
    p.etat = "sauve"; p.saute = 1.3;
    const k = this.gens.filter((q) => q.etat === "sauve").length - 1, n = this.gens.length;
    p.slot = k; p.tx = this.L * (0.07 + 0.86 * ((k + 0.5) / n));
    this.sauves++; this.recents.push(this.t);
    this.serie = this.t - this.derniere < 3.2 ? this.serie + 1 : 1; this.derniere = this.t;
    const r = this.c.kw.ev("trouve", p.x, p.y, { points: 100 });
    const pts = 100 * Math.max(1, r.m); this.score += pts + (r.pepite ? 100 : 0);
    this.c.sons.bon();
    this.c.fx.texte(this.serie >= 2 ? `À l'abri ! +${pts}  ×${this.serie}` : `À l'abri ! +${pts}`, p.x, p.y - 30, "#c9ffd2", 21);
    if (r.pepite) this.c.fx.texte("Pépite !", p.x, p.y - 56, "#ffe066", 22);
    this.c.fx.gerbe(p.x, p.y, "#7be08a", 10, 170, 1, 260);
    if (this.serie === 3) this.c.kw.ev("combo", p.x, p.y - 40);
    this.c.kw.joue("confettis", p.x, p.y, { intensite: 0.3 });
    this.hud();
  }
  /** La lave arrive : l'hélico de secours l'emmène en sécurité (il n'est pas compté à l'abri). */
  evacue(p: Pers) {
    p.etat = "perdu"; p.tp = 0; this.perdus++;
    this.c.kw.ev("presque", p.x, this.ly);
    this.c.fx.secouer(0.15); this.c.kw.onoma("FSSSH !", p.x, this.ly + 24, 0.5);
    this.c.fx.texte("L'hélico arrive !", p.x, p.y - 34, "#ffe9c4", 19);
    this.hud();
  }
  maj(dt: number) {
    if (this.fini) return;
    this.t += dt;
    const k = this.H / 800, haut = this.hautJeu(), sy = this.sortieY();
    if (this.pret > 0) {
      this.pret -= dt;
      if (this.pret <= 0) { this.c.kw.joue("eruption", this.L / 2, 10, { intensite: 0.6 }); this.c.kw.son("volcan"); this.c.kw.banniere("La lave descend !", 0.5); }
    } else this.ly += this.vl * this.H * dt * (1 + this.t / 90);
    this.rafale = Math.max(this.rafale, this.recents.filter((s) => this.t - s <= 5).length);
    // lumières de la lave : elles suivent le front
    for (let i = 0; i < this.lumieres.length; i++) { try { this.lumieres[i]?.deplacer?.(this.L * (0.15 + 0.35 * i), Math.max(0, this.ly)); } catch { /* rien */ } }
    for (const p of this.gens) {
      if (p.etat === "perdu") { p.tp += dt; continue; }
      p.saute = Math.max(0, p.saute - dt);
      if (p.etat === "sauve") {
        // il rejoint sa place dans la zone d'abri
        const cy = sy + (this.H - sy) / 2 + 8; p.x += borne(p.tx - p.x, -90 * dt, 90 * dt); p.y += borne(cy - p.y, -90 * dt, 90 * dt);
        continue;
      }
      if (p.etat === "erre") {
        p.chg -= dt;
        if (p.chg <= 0) { p.chg = 0.8 + this.c.rnd() * 1.4; const a = this.c.rnd() * 6.28, v = 16 + this.c.rnd() * 12; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v + (this.pb ? -3 : 0); }
      } else {
        // il court vers la sortie, en contournant les rochers par le côté le plus court
        const dx = p.x + (this.L / 2 - p.x) * 0.3 - p.x, dy = sy + 30 - p.y, d = Math.hypot(dx, dy) || 1; let ax = dx / d, ay = dy / d;
        for (const r of this.rochers) {
          const rx = p.x - r.x, ry = p.y - r.y, rd = Math.hypot(rx, ry) || 1;
          if (rd < r.r + 46) {
            let tx = -ry / rd, ty = rx / rd; if (tx * ax + ty * ay < 0) { tx = -tx; ty = -ty; }
            const w = 1 - (rd - r.r) / 46; ax += (rx / rd) * 1.3 * w + tx * 1.4 * w; ay += (ry / rd) * 0.5 * w + ty * 1.4 * w;
          }
        }
        const nn = Math.hypot(ax, ay) || 1; const v = ((p.genre === "gramoun" ? 82 : p.genre === "marmaille" ? 104 : 120) + this.niveau * 3) * Math.max(0.8, k);
        p.vx = (ax / nn) * v; p.vy = (ay / nn) * v;
      }
      p.x = borne(p.x + p.vx * dt, 22, this.L - 22);
      p.y = p.etat === "erre" ? borne(p.y + p.vy * dt, haut, sy - 50) : borne(p.y + p.vy * dt, haut - 40, this.H - 10);
      for (const r of this.rochers) {   // un rocher ne se traverse pas
        const rx = p.x - r.x, ry = p.y - r.y, rd = Math.hypot(rx, ry) || 1, mini = r.r + 12;
        if (rd < mini) { p.x = r.x + (rx / rd) * mini; p.y = r.y + (ry / rd) * mini; }
      }
      for (const l of this.letchis) if (!l.pris && Math.hypot(l.x - p.x, l.y - p.y) < 30) this.gagneLetchi(l);
      if (p.y >= sy) this.arrive(p);
      else if (p.y < this.ly - 4) this.evacue(p);
    }
    if (this.gens.every((p) => p.etat === "sauve" || (p.etat === "perdu" && p.tp > 1.7))) { this.celeb += dt; if (this.celeb > 1.2) this.fin(this.sauves / this.gens.length >= 0.5); }
    if (this.pret <= 0 && this.ly > 0 && Math.random() < dt * 6) this.c.kw.joue("braises", this.c.rnd() * this.L, this.ly, { intensite: 0.12 });
    if (this.tuto && this.t > 9) { this.tuto = false; this.hud(); }
  }
  instantane() {
    return { v: 1, L: this.L, H: this.H, t: this.t, ly: this.ly, pret: this.pret, sauves: this.sauves, perdus: this.perdus, score: this.score, ramasses: this.ramasses, rafale: this.rafale, recents: this.recents, tuto: this.tuto, serie: this.serie, derniere: this.derniere,
      gens: this.gens.map((p) => ({ ...p })), rochers: this.rochers.map((o) => ({ ...o })), letchis: this.letchis.map((l) => ({ ...l })) };
  }
  restaurer(etat: unknown) {
    const s = etat as ReturnType<Fournaise["instantane"]> | null;
    if (!s || s.v !== 1 || !Array.isArray(s.gens) || !s.gens.length || !(s.L > 0) || !(s.H > 0)) return;
    this.gens = s.gens.map((p) => ({ ...p })); this.rochers = s.rochers.map((o) => ({ ...o })); this.letchis = s.letchis.map((l) => ({ ...l }));
    this.t = +s.t || 0; this.ly = +s.ly || -30; this.pret = +s.pret || 0; this.sauves = s.sauves | 0; this.perdus = s.perdus | 0; this.score = Math.max(0, +s.score || 0);
    this.ramasses = s.ramasses | 0; this.rafale = s.rafale | 0; this.recents = Array.isArray(s.recents) ? s.recents.slice(-20) : []; this.tuto = !!s.tuto; this.serie = s.serie | 0; this.derniere = +s.derniere || -9;
    // l'écran peut avoir changé depuis la photo : on recale les positions
    const L = this.L, H = this.H; this.L = s.L; this.H = s.H; this.redim(L, H);
    this.hud();
  }
  detruire() { for (const l of this.lumieres) { try { l?.eteindre?.(0); } catch { /* rien */ } } this.lumieres = []; this.c.kw.ambiance(null); }

  // ---------------------------------------------------------------- dessin
  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this, sy = this.sortieY(), t = this.t;
    // voile : le décor reste lisible sans écraser les personnages
    const v = ctx.createLinearGradient(0, 0, 0, H); v.addColorStop(0, "rgba(20,8,6,0.35)"); v.addColorStop(0.55, "rgba(20,10,8,0.12)"); v.addColorStop(1, "rgba(10,12,8,0.35)"); ctx.fillStyle = v; ctx.fillRect(0, 0, L, H);
    for (const r of this.rochers) this.rocher(ctx, r);
    for (const l of this.letchis) if (!l.pris) this.letchi(ctx, l);
    this.sortie(ctx, sy);
    const ordre = this.gens.filter((p) => p.etat !== "perdu").sort((a, b) => a.y - b.y);
    for (const p of ordre) this.perso(ctx, p);
    this.laveDessin(ctx);
    for (const p of this.gens) if (p.etat === "perdu") this.helico(ctx, p);
    if (this.tuto && this.pret <= 0.6 || this.tuto && this.t < 9) this.indice(ctx);
    void t;
  }
  rocher(ctx: CanvasRenderingContext2D, r: Rocher) {
    ctx.save(); ctx.translate(r.x, r.y);
    ctx.fillStyle = "rgba(0,0,0,0.3)"; ctx.beginPath(); ctx.ellipse(3, r.r * 0.55, r.r * 1.05, r.r * 0.4, 0, 0, 7); ctx.fill();
    const g = ctx.createRadialGradient(-r.r * 0.3, -r.r * 0.4, 2, 0, 0, r.r * 1.1); g.addColorStop(0, "#6a5a4e"); g.addColorStop(1, "#231c19");
    ctx.fillStyle = g; ctx.beginPath();
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283 + r.g, rr = r.r * (0.82 + 0.22 * Math.sin(i * 2.3 + r.g)); ctx.lineTo(Math.cos(a) * rr * 1.05, Math.sin(a) * rr * 0.78); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(160,190,140,0.55)"; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(Math.cos(r.g + i * 1.9) * r.r * 0.45, Math.sin(r.g + i * 2.4) * r.r * 0.3 - r.r * 0.12, 2.4 + (i % 2), 0, 7); ctx.fill(); }   // lichens
    ctx.restore();
  }
  letchi(ctx: CanvasRenderingContext2D, l: Letchi) {
    const pulse = 0.5 + 0.5 * Math.sin(this.t * 4 + l.x), im = this.c.img("letchi-or");
    ctx.save(); ctx.globalCompositeOperation = "lighter"; const g = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, 34 + pulse * 6); g.addColorStop(0, "rgba(255,210,90,0.65)"); g.addColorStop(1, "rgba(255,160,40,0)"); ctx.fillStyle = g; ctx.fillRect(l.x - 44, l.y - 44, 88, 88); ctx.restore();
    if (im && im.complete && im.naturalWidth > 0) { ctx.save(); ctx.translate(l.x, l.y + Math.sin(this.t * 3 + l.y) * 2); ctx.shadowColor = "rgba(0,0,0,0.4)"; ctx.shadowBlur = 5; ctx.drawImage(im, -15, -15, 30, 30); ctx.restore(); }
    else { ctx.fillStyle = "#e0264a"; ctx.beginPath(); ctx.arc(l.x, l.y, 10, 0, 7); ctx.fill(); }
  }
  sortie(ctx: CanvasRenderingContext2D, sy: number) {
    const { L, H } = this, bande = H - sy;
    const g = ctx.createLinearGradient(0, sy - 34, 0, H); g.addColorStop(0, "rgba(46,125,79,0)"); g.addColorStop(0.28, "rgba(46,125,79,0.9)"); g.addColorStop(1, "#1d5a37"); ctx.fillStyle = g; ctx.fillRect(0, sy - 34, L, bande + 34);
    // petites touffes d'herbe
    ctx.strokeStyle = "rgba(160,225,120,0.55)"; ctx.lineWidth = 2; ctx.lineCap = "round";
    for (let i = 0; i < Math.floor(L / 34); i++) { const x = 14 + i * 34 + ((i * 17) % 11), y = sy + 14 + ((i * 29) % Math.max(8, bande - 22)); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y - 7); ctx.moveTo(x, y); ctx.lineTo(x + 1, y - 9); ctx.moveTo(x, y); ctx.lineTo(x + 4, y - 6); ctx.stroke(); }
    // barrière en bois
    ctx.fillStyle = "#8a5a32"; for (let x = 18; x < L; x += 44) { arrondi(ctx, x - 3, sy - 10, 6, 20, 2); ctx.fill(); }
    ctx.fillStyle = "#b07a4a"; ctx.fillRect(0, sy - 3, L, 4); ctx.fillStyle = "rgba(255,230,180,0.5)"; ctx.fillRect(0, sy - 3, L, 1);
    // porte lumineuse et panneau
    const pulse = 0.5 + 0.5 * Math.sin(this.t * 3); ctx.save(); ctx.globalCompositeOperation = "lighter";
    const gg = ctx.createRadialGradient(L / 2, sy, 4, L / 2, sy, 90); gg.addColorStop(0, `rgba(190,255,170,${0.28 + pulse * 0.12})`); gg.addColorStop(1, "rgba(190,255,170,0)"); ctx.fillStyle = gg; ctx.fillRect(L / 2 - 100, sy - 90, 200, 120); ctx.restore();
    ctx.save(); ctx.translate(L / 2, sy - 18);
    ctx.fillStyle = "#6e4222"; arrondi(ctx, -62, -15, 124, 30, 9); ctx.fill(); ctx.strokeStyle = "#f0cf8e"; ctx.lineWidth = 2; arrondi(ctx, -62, -15, 124, 30, 9); ctx.stroke();
    texteContour(ctx, "SORTIE", 0, -2, 17, "#fff6dc"); ctx.font = "700 9px Nunito, system-ui, sans-serif"; ctx.fillStyle = "#f6dfae"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("Pas de Bellecombe", 0, 9);
    ctx.restore();
  }
  perso(ctx: CanvasRenderingContext2D, p: Pers) {
    const cours = p.etat === "court", t = this.t;
    const s = p.genre === "marmaille" ? 0.8 : p.genre === "gramoun" ? 0.95 : 1;
    const pas = Math.sin(t * (cours ? 18 : 6) + p.ph) * (cours ? 6 : 3) * s;
    const bond = p.saute > 0 ? Math.abs(Math.sin(p.saute * 11)) * 7 : 0;
    ctx.save(); ctx.translate(p.x, p.y - bond); ctx.scale(s, s);
    ctx.fillStyle = "rgba(0,0,0,0.28)"; ctx.beginPath(); ctx.ellipse(0, 19 + bond / s, 13, 4.5, 0, 0, 7); ctx.fill();
    // jambes
    ctx.strokeStyle = p.genre === "gramoun" ? "#4a4036" : "#2c3550"; ctx.lineWidth = 4.6; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-3.5, 8); ctx.lineTo(-3.5 - pas, 18); ctx.moveTo(3.5, 8); ctx.lineTo(3.5 + pas, 18); ctx.stroke();
    // sac à dos
    if (p.genre !== "gramoun") { ctx.fillStyle = "#3a2c22"; arrondi(ctx, -12, -6, 7, 16, 3); ctx.fill(); }
    // corps
    const gc = ctx.createLinearGradient(0, -9, 0, 10); gc.addColorStop(0, p.coul); gc.addColorStop(1, "rgba(0,0,0,0.35)"); ctx.fillStyle = p.coul; arrondi(ctx, -9.5, -9, 19, 19, 7.5); ctx.fill(); ctx.fillStyle = gc; ctx.globalAlpha = 0.45; arrondi(ctx, -9.5, -9, 19, 19, 7.5); ctx.fill(); ctx.globalAlpha = 1;
    // bras
    ctx.strokeStyle = p.coul; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.moveTo(-8, -5); ctx.lineTo(-12 + (cours ? pas : 0), 3); ctx.moveTo(8, -5); ctx.lineTo(12 - (cours ? pas : 0), 3); ctx.stroke();
    // canne du gramoun
    if (p.genre === "gramoun") { ctx.strokeStyle = "#7a5230"; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(15, 19); ctx.stroke(); }
    // tête
    ctx.fillStyle = p.peau; ctx.beginPath(); ctx.arc(0, -16, 8, 0, 7); ctx.fill();
    ctx.fillStyle = "#2a1c14"; ctx.beginPath(); ctx.arc(-2.8, -16, 1, 0, 7); ctx.arc(2.8, -16, 1, 0, 7); ctx.fill();
    // chapeaux : chapeau de paille (gramoun), casquette (adulte), bonnet à pompon (marmaille)
    if (p.genre === "gramoun") { ctx.fillStyle = "#e8cf86"; ctx.beginPath(); ctx.ellipse(0, -21, 14, 4.2, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#d4b66a"; ctx.beginPath(); ctx.ellipse(0, -24, 7.5, 5, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = "#c8342b"; ctx.fillRect(-7.5, -24, 15, 2.2); }
    else if (p.genre === "adulte") { ctx.fillStyle = "#f4efe4"; ctx.beginPath(); ctx.ellipse(0, -21, 8.4, 5, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(2, -21.6, 9, 2.6); }
    else { ctx.fillStyle = "#FFC93A"; ctx.beginPath(); ctx.ellipse(0, -21, 8.4, 5.4, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = "#D9342B"; ctx.beginPath(); ctx.arc(0, -27, 2.8, 0, 7); ctx.fill(); }
    ctx.restore();
    // bulle de surprise au-dessus de celui qui attend d'être guidé
    if (p.etat === "erre") {
      const proche = this.ly > 0 && this.ly > p.y - 110, bx = p.x, by = p.y - 44 * s - 8 + Math.sin(t * 8 + p.ph) * 2;
      ctx.save(); ctx.translate(bx, by); ctx.fillStyle = proche ? "#fff1e8" : "#fffdf3"; ctx.strokeStyle = proche ? "#D9342B" : "#f0b020"; ctx.lineWidth = 2;
      arrondi(ctx, -9, -11, 18, 20, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-3, 9); ctx.lineTo(0, 14); ctx.lineTo(3, 9); ctx.closePath(); ctx.fill();
      ctx.font = "900 15px Nunito, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = proche ? "#D9342B" : "#e08a00"; ctx.fillText("!", 0, -1); ctx.restore();
    }
  }
  laveDessin(ctx: CanvasRenderingContext2D) {
    if (this.ly <= -20) return;
    const { L, ly, t } = this, pas = 14, n = Math.ceil(L / pas) + 2;
    const ys: number[] = [];
    for (let i = 0; i < n; i++) { const x = i * pas; ys.push(ly + Math.sin(x * 0.045 + t * 2.4) * 6 + Math.sin(x * 0.11 - t * 1.7) * 3.5 + Math.sin(x * 0.014 + t * 0.6) * 12); }
    ctx.save();
    // chaleur devant le front : le sol s'éclaire
    const ch = ctx.createLinearGradient(0, ly, 0, ly + 150); ch.addColorStop(0, "rgba(255,120,30,0.30)"); ch.addColorStop(1, "rgba(255,120,30,0)"); ctx.fillStyle = ch; ctx.fillRect(0, ly - 6, L, 156);
    // corps de la coulée : croûte sombre fissurée, de plus en plus chaude vers le front
    ctx.beginPath(); ctx.moveTo(0, 0); for (let i = 0; i < n; i++) ctx.lineTo(i * pas, ys[i]); ctx.lineTo(L + pas, 0); ctx.closePath();
    ctx.save(); ctx.clip();
    const lg = ctx.createLinearGradient(0, Math.max(-200, ly - 260), 0, ly + 10); lg.addColorStop(0, "#1b0a07"); lg.addColorStop(0.55, "#5a1f0d"); lg.addColorStop(0.88, "#c8441a"); lg.addColorStop(1, "#ff9a2e"); ctx.fillStyle = lg; ctx.fillRect(0, 0, L, ly + 20);
    const tl = lave(); if (tl) { const pat = ctx.createPattern(tl, "repeat"); if (pat) { const off = (t * 9) % 192; ctx.globalCompositeOperation = "screen"; ctx.globalAlpha = 0.55; ctx.translate(0, off); ctx.fillStyle = pat; ctx.fillRect(0, -off - 192, L, ly + off + 220); } }
    ctx.restore();
    // lèvre incandescente du front
    ctx.lineJoin = "round"; ctx.globalCompositeOperation = "lighter";
    ctx.beginPath(); for (let i = 0; i < n; i++) (i ? ctx.lineTo(i * pas, ys[i]) : ctx.moveTo(0, ys[0]));
    ctx.strokeStyle = "rgba(255,90,20,0.22)"; ctx.lineWidth = 20; ctx.stroke(); ctx.strokeStyle = "rgba(255,160,50,0.5)"; ctx.lineWidth = 9; ctx.stroke(); ctx.strokeStyle = "rgba(255,235,150,0.95)"; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }
  helico(ctx: CanvasRenderingContext2D, p: Pers) {
    const t = p.tp; if (t > 1.7) return;
    const entre = Math.min(1, t / 0.55), monte = Math.max(0, t - 0.7), hx = p.x + (1 - entre) * 160, hy = p.y - 84 - monte * 120;
    // le randonneur monte dans l'hélico
    if (t > 0.35) { const py = p.y - Math.max(0, t - 0.7) * 120 * 0.9; ctx.save(); ctx.globalAlpha = 1 - Math.max(0, t - 1.2) / 0.5;
      ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(hx, hy + 8); ctx.lineTo(p.x, py - 22); ctx.stroke();
      const q = { ...p, x: p.x, y: py, etat: "court" as const, saute: 0 }; this.perso(ctx, q); ctx.restore(); }
    ctx.save(); ctx.translate(hx, hy); ctx.globalAlpha = 1 - Math.max(0, t - 1.35) / 0.35;
    ctx.fillStyle = "#d9342b"; ctx.beginPath(); ctx.ellipse(0, 0, 21, 11, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#fff"; ctx.fillRect(-21, -1, 42, 3.4);
    ctx.fillStyle = "#bfe9ff"; ctx.beginPath(); ctx.ellipse(10, -2, 7, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#d9342b"; ctx.fillRect(-36, -3, 18, 4); ctx.fillRect(-38, -9, 3, 12);
    ctx.strokeStyle = "#333"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(0, -15); const rot = Math.cos(this.t * 40) * 34; ctx.moveTo(-rot, -15); ctx.lineTo(rot, -15); ctx.moveTo(-14, 13); ctx.lineTo(14, 13); ctx.stroke();
    ctx.restore();
  }
  indice(ctx: CanvasRenderingContext2D) {
    const cible = this.gens.filter((p) => p.etat === "erre").sort((a, b) => b.y - a.y)[0]; if (!cible) return;
    const pulse = (this.t * 1.6) % 1;
    ctx.save(); ctx.strokeStyle = `rgba(255,236,150,${0.9 - pulse * 0.8})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cible.x, cible.y + 4, 22 + pulse * 22, 0, 7); ctx.stroke();
    ctx.font = "28px system-ui, \"Apple Color Emoji\", sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("👆", cible.x + 12, cible.y + 36 + Math.sin(this.t * 6) * 3); ctx.restore();
  }
}

const def: DefJeu = {
  id: "fournaise-escape",
  titre: "Fournaise Escape",
  accroche: "La lave descend dans l'Enclos : guide tout le monde vers la sortie.",
  regles: ["Touche une personne pour qu'elle coure vers la sortie, en bas.", "La lave descend : touche d'abord celles qui sont les plus proches.", "Mets tout le monde à l'abri pour 3 étoiles."],
  modes: {
    trankil: ["Touche une personne pour qu'elle coure vers la sortie.", "La lave avance doucement.", "Prends ton temps : mets tout le monde à l'abri."],
    probleme: ["Touche une personne pour qu'elle coure vers la sortie.", "La lave accélère et certains randonneurs s'approchent d'elle.", "Chaque seconde compte : mets-les tous à l'abri."],
  },
  themeFx: "volcan",
  echoToucher: true,
  niveaux: 12,
  theme: THEMES.coucher,
  nuit: (mode) => (mode === "probleme" ? 0.42 : 0.28),
  creer: (c, n) => new Fournaise(c, n),
  progression: P.progression,
};
export default def;
