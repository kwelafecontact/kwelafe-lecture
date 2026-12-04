// Moringue Battle : un combat dansé au rythme du maloya. Les notes descendent vers la ligne, on touche la bonne pastille
// au bon moment : chaque coup juste fait reculer l'adversaire, chaque note ratée le fait avancer.
// Décor : la cour d'une kaz au coucher du soleil, un « rond » de terre battue entouré du public, le roulèr et le kayamb au fond.
import { type Contexte, type DefJeu, type Jeu, THEMES, texteContour, arrondi } from "../commun/moteur2d";
import { creerProgression, etoiles3, borne, graine, paragrapheDans } from "../commun/action-pei";

// Faits vérifiés (au moins deux sources chacun : UNESCO, INA, reunion.fr, Wikipédia, portail de l'esclavage de La Réunion, presse).
const SAVOIRS = [
  { titre: "La moringue", texte: "La moringue est une lutte dansée de La Réunion. Elle se joue en cercle, au son des percussions, surtout avec les pieds." },
  { titre: "Un héritage malgache et africain", texte: "La moringue est arrivée avec des Malgaches et des Africains réduits en esclavage. On l'appelait aussi « batay kréol »." },
  { titre: "Le maloya", texte: "Le maloya est une musique, un chant et une danse de La Réunion, nés chez les descendants d'esclaves. L'UNESCO l'a inscrit au patrimoine culturel immatériel de l'humanité en 2009." },
  { titre: "Longtemps interdit", texte: "Pendant longtemps, le maloya a été interdit et jouer du roulèr pouvait coûter une amende. Il n'a été autorisé qu'en 1981." },
  { titre: "Le roulèr", texte: "Le roulèr est le grand tambour du maloya : un fût recouvert d'une peau. Le musicien s'assoit à cheval dessus, et on le chauffe près du feu pour avoir un bon son." },
  { titre: "Le kayamb", texte: "Le kayamb est un hochet plat : un cadre en bois couvert de tiges de fleurs de canne et rempli de graines. On le secoue pour marquer le rythme." },
  { titre: "Le pikèr", texte: "Le pikèr est un bambou creux qu'on frappe avec deux bâtons. Il donne au maloya son tintement clair." },
  { titre: "Le maloya et le séga", texte: "Le maloya et le séga ont des racines communes : un rythme à deux temps, marqué par le kayamb et le roulèr." },
  { titre: "Danyèl Waro", texte: "Danyèl Waro est l'un des artistes de maloya les plus connus. Il joue aussi du kayamb." },
  { titre: "Au conservatoire", texte: "Aujourd'hui, le maloya s'apprend au Conservatoire de La Réunion." },
];
// Petites phrases « Lé vré ! » affichées pendant le décompte (courtes, tirées des faits ci-dessus).
const LE_VRE = [
  "La moringue se joue en cercle, surtout avec les pieds.",
  "Le roulèr se chauffe près du feu pour bien sonner.",
  "Le kayamb est fait de tiges de fleurs de canne et de graines.",
  "Le pikèr est un bambou creux frappé avec deux bâtons.",
  "Le maloya est inscrit à l'UNESCO depuis 2009.",
];
const DEFIS = [
  { txt: "Fais 10 coups parfaits d'affilée", cle: "serie", cible: 10 },
  { txt: "Mets un adversaire KO", cle: "ko", cible: 1 },
  { txt: "Réussis 30 coups parfaits", cle: "parfaits", cible: 30 },
  { txt: "Termine un combat avec 80 % de réussite", cle: "precision", cible: 80 },
  { txt: "Gagne un combat sans rater une note", cle: "sansfaute", cible: 1 },
  { txt: "Gagne un combat en mode « Mi rode problèm »", cle: "probleme", cible: 1 },
];
const P = creerProgression("moringue-battle", "Carnet du maloya", DEFIS, SAVOIRS, "🥁");

const ADVERSAIRES = ["Ti Jo", "Dany", "Nadège", "Yannis", "Jessy", "Gaëtan", "Mireille", "Zef"];
const PEAUX = ["#d9a066", "#9a643c", "#e6b98a", "#7a4a2c", "#c88a55", "#b87a48", "#e0ad78", "#8c5733"];
// Palette de La Réunion : rouge flamboyant, jaune soleil, vert bambou ; bleu océan et terre volcanique pour le décor.
const COUL = ["#e0412f", "#ffc83d", "#3fae6a"], NOMS = ["Roulèr", "Kayamb", "Pikèr"];
const MAISON = "#1f78b4", BLEU_NUIT = "#12304f", TERRE = "#5b3426";

type Note = { t: number; voie: number; etat: "attente" | "ok" | "rate"; q?: "parfait" | "bien" };
// motifs d'une mesure à 6 croches (12 pas à la double croche) : voie par pas, -1 silence
const MOTIFS = [
  [0, -1, -1, 1, -1, 2, 0, -1, -1, 1, -1, -1],
  [0, -1, 2, 1, -1, 2, 0, -1, 1, 1, -1, 2],
  [0, 1, -1, 2, -1, 1, 0, 1, -1, 2, 0, 1],
  [0, 2, 1, 2, 0, -1, 1, 2, 0, 2, 1, 0],
];
let partiesSession = 0;   // sert à varier les phrases « Lé vré ! » et à raccourcir le décompte quand on rejoue

type Geo = { pay: boolean; u: number; fs: number; W: number; l: number; x0: number; haut: number; laneTop: number; r: number; ly: number; arenaTop: number; arenaBot: number; feetY: number; xj: number; xa: number; side: number };
type Pose = { peau: string; short: string; frappe: number; touche: number; ko: number; danse: number; gagne: number };

class Moringue implements Jeu {
  L: number; H: number; pb: boolean; adv: string; peauAdv: string;
  t: number; notes: Note[] = []; hp = 100; hpAdv = 100; combo = 0; comboMax = 0; parfaits = 0; biens = 0; rates = 0; fausses = 0; score = 0; fini = false;
  coup = 0; riposte = 0; koT = 0; vol = 1.65; dernierTemps = -9; fin0 = 0; pouls = 0; gel = 0; delai = 0; sortie: (() => void) | null = null; issue: "ko" | "chute" | "fin" | "" = "";
  appui = [0, 0, 0]; flash = [0, 0, 0]; temps = 0; pas: number; nbParties: number; caption: string;
  private spr = new Map<string, HTMLCanvasElement>();

  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme";
    this.adv = ADVERSAIRES[(niveau - 1) % ADVERSAIRES.length]; this.peauAdv = PEAUX[(niveau - 1) % PEAUX.length];
    const bpm = 84 + niveau * 4 + (this.pb ? 8 : 0); this.pas = 60 / bpm / 3;
    const r = graine(500 + niveau * 7), mesures = 12 + Math.floor(niveau / 2);
    for (let m = 0; m < mesures; m++) {
      const mo = MOTIFS[Math.min(MOTIFS.length - 1, Math.floor(r() * (1 + Math.min(3, niveau / 2 + (this.pb ? 1 : 0)))))];
      mo.forEach((v, i) => { if (v >= 0 && (this.pb || r() > 0.2 || i % 6 === 0)) this.notes.push({ t: (m * 12 + i + 12) * this.pas, voie: v, etat: "attente" }); });
    }
    this.nbParties = partiesSession++;
    this.t = this.nbParties === 0 ? -3.6 : -2.4;
    this.caption = LE_VRE[(niveau + this.nbParties) % LE_VRE.length];
    this.fin0 = this.notes[this.notes.length - 1].t + 1.2; this.hud();
  }

  // ---- géométrie : recalculée à chaque image, donc toujours juste après une rotation de l'écran
  geo(): Geo {
    const { L, H } = this, pay = L > H * 1.25;
    const u = borne(pay ? H / 390 : L / 390, 0.82, 1.5);
    const W = Math.min(L - 24, 420 * Math.min(u, 1.4)), l = W / 3, x0 = (L - W) / 2;
    const haut = 98, laneTop = pay ? 112 : Math.max(haut + 150 * u, H * 0.4);
    const r = Math.min(36 * Math.min(u, 1.3), l * 0.33), ly = Math.min(H * 0.8, H - (r + 82));
    const arenaTop = haut + 34, arenaBot = pay ? H - 56 : laneTop - 12, aH = Math.max(80, arenaBot - arenaTop);
    const fs = Math.min(u * 1.25, aH / 118), feetY = arenaTop + aH * 0.88, side = (L - W) / 2;
    const dx = Math.min(L * 0.2, 86 * u);
    return { pay, u, fs, W, l, x0, haut, laneTop, r, ly, arenaTop, arenaBot, feetY, xj: pay ? side / 2 : L / 2 - dx, xa: pay ? L - side / 2 : L / 2 + dx, side };
  }
  hud() { const n = this.notes.length, f = this.parfaits + this.biens; this.c.hud({ score: this.score, objectif: `${f}/${n} coups`, info: "" }); }
  redim(L: number, H: number) { this.L = L; this.H = H; }
  voie(x: number) { const g = this.geo(); return x < g.x0 || x > g.x0 + g.W ? -1 : Math.min(2, Math.floor((x - g.x0) / g.l)); }
  xv(v: number) { const g = this.geo(); return g.x0 + g.l * (v + 0.5); }
  ligne() { return this.geo().ly; }

  // ---- reprise d'une partie interrompue (rotation, fermeture, arrière-plan)
  instantane() {
    if (this.fini) return null;
    return { v: 1, t: this.t, hp: this.hp, hpAdv: this.hpAdv, combo: this.combo, comboMax: this.comboMax, parfaits: this.parfaits, biens: this.biens, rates: this.rates, fausses: this.fausses, score: this.score, e: this.notes.map((n) => (n.etat === "attente" ? 0 : n.etat === "ok" ? 1 : 2)).join("") };
  }
  restaurer(e: unknown) {
    const s = e as { v?: number; t: number; hp: number; hpAdv: number; combo: number; comboMax: number; parfaits: number; biens: number; rates: number; fausses: number; score: number; e: string };
    if (!s || s.v !== 1 || typeof s.e !== "string" || s.e.length !== this.notes.length || !isFinite(s.t)) return;
    this.t = s.t; this.hp = borne(+s.hp || 1, 1, 100); this.hpAdv = borne(+s.hpAdv || 1, 1, 100); this.combo = 0; this.comboMax = +s.comboMax || 0;
    this.parfaits = +s.parfaits || 0; this.biens = +s.biens || 0; this.rates = +s.rates || 0; this.fausses = +s.fausses || 0; this.score = Math.max(0, +s.score || 0);
    this.notes.forEach((n, i) => { n.etat = s.e[i] === "1" ? "ok" : s.e[i] === "2" ? "rate" : "attente"; });
    this.gel = 2.4;   // petit décompte avant de repartir : le temps reste figé
    this.hud();
  }

  down(x: number) {
    if (this.fini || this.t < 0 || this.gel > 0) return; const v = this.voie(x); if (v < 0) return;
    this.appui[v] = 0.15; this.c.sons.tambour(v);
    let m: Note | null = null, dm = 0.2;
    for (const n of this.notes) if (n.etat === "attente" && n.voie === v && Math.abs(n.t - this.t) < dm) { dm = Math.abs(n.t - this.t); m = n; }
    const g = this.geo(), xx = this.xv(v), y = g.ly;
    if (!m) { this.combo = 0; this.fausses++; this.hp = Math.max(0, this.hp - 2); this.c.kw.joue("poussiere", xx, y, { intensite: 0.15 }); this.hud(); if (this.hp <= 0) this.terminer(false); return; }
    const parfait = dm < 0.075; m.etat = "ok"; m.q = parfait ? "parfait" : "bien"; this.flash[v] = 0.35;
    this.combo++; this.comboMax = Math.max(this.comboMax, this.combo); if (parfait) this.parfaits++; else this.biens++;
    const gain = (parfait ? 100 : 50) * (1 + Math.floor(this.combo / 10) * 0.5); this.score += Math.round(gain);
    this.hpAdv = Math.max(0, this.hpAdv - (parfait ? 1.35 : 0.9) * (100 / (this.notes.length * 0.95))); this.coup = 0.28; this.hp = Math.min(100, this.hp + 0.6); this.pouls = 1;
    this.c.kw.ev("bonne", xx, y, { points: Math.round(gain) }); this.c.kw.joue(parfait ? "etincelles" : "eclat", xx, y, { intensite: parfait ? 0.5 : 0.25 });
    this.c.fx.texte(parfait ? "Parfait !" : "Bien", xx, y - 50, parfait ? "#ffe066" : "#bfffc8", Math.round(20 * g.u));
    if (parfait) this.c.fx.secouer(0.1);
    if (this.combo === 10 || this.combo === 25) this.c.kw.comboMax(xx, y - 40, this.combo === 10 ? "POKk !" : "OTÉ !");
    this.hud();
    if (this.hpAdv <= 0.5) this.terminer(true);
  }

  /** Fin de combat : on laisse l'animation (chute, saut de victoire) se jouer avant l'écran de résultat. */
  terminer(ko: boolean) {
    if (this.fini) return; this.fini = true;
    const jug = this.parfaits + this.biens + this.rates;                        // notes réellement jouées (un KO arrête le combat avant la fin de la musique)
    const prec = jug ? Math.round(((this.parfaits + this.biens) / jug) * 100) : 0;
    const gagne = ko || (this.hp > 0 && prec >= 60), e = !gagne ? 0 : etoiles3(prec, [60, 80, 92]);
    this.issue = ko ? "ko" : gagne ? "fin" : "chute";
    if (ko) { this.c.kw.banniere("KO !", 0.8); this.c.kw.joue("etincelles", this.geo().xa, this.geo().feetY - 60, { intensite: 0.9 }); this.c.fx.secouer(0.4); this.c.fx.eclair("255,230,160", 0.5); }
    this.delai = ko ? 1.5 : gagne ? 0.9 : 1.2;
    this.sortie = () => {
      const b = P.bilan(this.score, { serie: this.comboMax, ko: ko ? 1 : 0, parfaits: this.parfaits, precision: prec, sansfaute: gagne && this.rates === 0 && this.fausses === 0 ? 1 : 0, probleme: gagne && this.pb ? 1 : 0 }, this.c.rnd);
      const lignes = [`${gagne ? `Tu as battu ${this.adv} !` : `${this.adv} a gardé le rythme, ça vient vite !`} ${prec} % de coups réussis, ${this.parfaits} parfaits.`, ...(this.comboMax >= 5 ? [`Meilleure série : ${this.comboMax}`] : []), ...b.lignes.filter((l) => !l.startsWith("Défi du jour"))];
      const neuf = b.savoir.titre.startsWith("Nouveau");
      if (neuf && gagne) lignes.push("Une nouvelle page s'ouvre dans ton Carnet du maloya.");
      const coupe = neuf ? b.savoir.texte.split(" : ") : [b.savoir.titre, b.savoir.texte];
      const fait = { titre: coupe[0], texte: coupe.slice(1).join(" : ") || coupe[0] };
      this.c.fin({ gagne, score: this.score, etoiles: Math.max(e, gagne ? 1 : 0), lignes, savoir: { titre: "Lé vré ! " + fait.titre, texte: fait.texte } });
    };
  }

  maj(dt: number) {
    this.temps += dt; this.pouls = Math.max(0, this.pouls - dt * 3);
    for (let i = 0; i < 3; i++) { this.appui[i] = Math.max(0, this.appui[i] - dt); this.flash[i] = Math.max(0, this.flash[i] - dt); }
    this.coup = Math.max(0, this.coup - dt); this.riposte = Math.max(0, this.riposte - dt);
    if (this.fini) {
      this.koT += dt;
      if (this.delai > 0) { this.delai -= dt; if (this.delai <= 0 && this.sortie) { const s = this.sortie; this.sortie = null; s(); } }
      return;
    }
    if (this.gel > 0) { this.gel -= dt; return; }
    this.t += dt;
    // pouls de la musique : un coup de rouleur sur chaque temps, doux, pour tenir le rythme
    if (this.t > 0) { const temps = Math.floor(this.t / (this.pas * 3)); if (temps !== this.dernierTemps) { this.dernierTemps = temps; this.pouls = Math.max(this.pouls, 0.6); if (temps % 2 === 0) this.c.sons.tambour(1); } }
    const g = this.geo();
    for (const n of this.notes) if (n.etat === "attente" && this.t - n.t > 0.2) {
      n.etat = "rate"; this.rates++; this.combo = 0; this.hp = Math.max(0, this.hp - (this.pb ? 7 : 4.5)); this.riposte = 0.32;
      const x = this.xv(n.voie); this.c.kw.ev("erreur", x, g.ly, { grave: false }); this.c.fx.texte("Raté", x, g.ly - 40, "#ffd0c0", Math.round(18 * g.u)); this.hud();
      if (this.hp <= 0) { this.terminer(false); return; }
    }
    if (this.t > this.fin0) this.terminer(false);
  }

  // ---------------------------------------------------------------------------
  // Dessin
  // ---------------------------------------------------------------------------
  /** Pastille précalculée (forme + halo) : évite les ombres floues recalculées à chaque image, lourdes sur iPhone. */
  sprite(v: number, r: number): HTMLCanvasElement {
    const k = v + ":" + Math.round(r), ex = this.spr.get(k); if (ex) return ex;
    const d = Math.min(2, typeof devicePixelRatio === "number" ? devicePixelRatio : 1), g = Math.ceil(r * 0.55), S = Math.ceil((r * 2.4 + g * 2) * d);
    const cv = document.createElement("canvas"); cv.width = cv.height = S; const x = cv.getContext("2d")!;
    x.scale(d, d); const c0 = S / d / 2;
    x.shadowColor = COUL[v]; x.shadowBlur = g; x.fillStyle = COUL[v]; this.forme(x, v, c0, c0, r); x.fill();
    x.shadowColor = "transparent"; x.lineWidth = Math.max(2, r * 0.1); x.strokeStyle = "rgba(255,255,255,0.55)"; this.forme(x, v, c0, c0, r * 0.82); x.stroke();
    x.fillStyle = "rgba(255,255,255,0.6)"; x.beginPath(); x.arc(c0 - r * 0.28, c0 - r * 0.3, r * 0.22, 0, 7); x.fill();
    this.spr.set(k, cv); return cv;
  }
  /** Trois silhouettes : le roulèr (rond), le kayamb (carré), le pikèr (bambou allongé), pour ne pas se fier à la seule couleur. */
  forme(ctx: CanvasRenderingContext2D, v: number, x: number, y: number, r: number) {
    ctx.beginPath();
    if (v === 0) ctx.arc(x, y, r, 0, 7);
    else if (v === 1) arrondi(ctx, x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8, r * 0.34);
    else arrondi(ctx, x - r * 1.12, y - r * 0.62, r * 2.24, r * 1.24, r * 0.62);
  }

  dessiner(ctx: CanvasRenderingContext2D) {
    const g = this.geo(), { L, H } = this, ly = g.ly;
    this.arene(ctx, g);
    // combattants : toi à gauche, l'adversaire à droite, qui recule à mesure qu'il perd de l'énergie
    const recul = (1 - this.hpAdv / 100) * (g.pay ? g.side * 0.25 : 26 * g.u), pousse = (1 - this.hp / 100) * 14 * g.u;
    const kJ = this.coup > 0 ? Math.sin((1 - this.coup / 0.28) * Math.PI) : 0, kA = this.riposte > 0 ? Math.sin((1 - this.riposte / 0.32) * Math.PI) : 0;
    const finGagne = this.fini && this.issue !== "chute", finPerdu = this.fini && this.issue === "chute";
    const ko = borne(this.koT / 0.9, 0, 1);
    const pJ: Pose = { peau: PEAUX[0], short: MAISON, frappe: kJ, touche: kA, ko: finPerdu ? ko : 0, danse: this.temps, gagne: finGagne ? 1 : 0 };
    const pA: Pose = { peau: this.peauAdv, short: COUL[0], frappe: kA, touche: kJ, ko: this.fini && this.issue === "ko" ? ko : 0, danse: this.temps + 2, gagne: finPerdu ? 1 : 0 };
    this.combattant(ctx, g.xj - pousse + kJ * 16 * g.fs, g.feetY, g.fs, 1, pJ);
    this.combattant(ctx, g.xa + recul + (this.fini && this.issue === "ko" ? ko * 28 * g.fs : 0) - kA * 16 * g.fs, g.feetY, g.fs, -1, pA);
    // barres d'énergie (au-dessus de chaque combattant en paysage, de part et d'autre du centre en portrait)
    const bw = g.pay ? Math.min(g.side - 24, 200) : Math.min(L * 0.4, 190);
    if (g.pay) { this.barre(ctx, g.xj - bw / 2, g.haut, bw, this.hp / 100, "#4acf70", "Toi", g.u); this.barre(ctx, g.xa - bw / 2, g.haut, bw, this.hpAdv / 100, "#ff7a50", this.adv, g.u); }
    else { this.barre(ctx, L / 2 - 12 - bw, g.haut, bw, this.hp / 100, "#4acf70", "Toi", g.u); this.barre(ctx, L / 2 + 12, g.haut, bw, this.hpAdv / 100, "#ff7a50", this.adv, g.u); }
    // pistes
    const top = g.laneTop, bas = H - 40;
    ctx.fillStyle = "rgba(18,12,16,0.62)"; arrondi(ctx, g.x0 - 4, top, g.W + 8, bas - top, 16); ctx.fill();
    for (let v = 0; v < 3; v++) {
      const x = g.x0 + v * g.l, a = 0.05 + (this.appui[v] > 0 ? 0.2 : 0) + this.flash[v] * 0.3;
      ctx.fillStyle = v === 1 ? `rgba(255,214,120,${a})` : `rgba(255,255,255,${a})`; ctx.fillRect(x + 4, top + 4, g.l - 8, bas - top - 8);
      if (v) { ctx.strokeStyle = "rgba(255,255,255,0.14)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, top + 6); ctx.lineTo(x, bas - 6); ctx.stroke(); }
    }
    // ligne de frappe qui bat avec la musique
    ctx.fillStyle = `rgba(255,255,255,${0.55 + this.pouls * 0.4})`; arrondi(ctx, g.x0, ly - 2 - this.pouls * 2, g.W, 4 + this.pouls * 4, 3); ctx.fill();
    // notes
    const zone = ly - top, dg = this.sprite(0, g.r).width / Math.min(2, typeof devicePixelRatio === "number" ? devicePixelRatio : 1);
    for (const n of this.notes) {
      if (n.etat === "ok") continue;
      const y = ly - (n.t - this.t) / this.vol * zone; if (y < top - 20 || y > H + 30) continue;
      const x = this.xv(n.voie), sp = this.sprite(n.voie, g.r), d = sp.width / Math.min(2, typeof devicePixelRatio === "number" ? devicePixelRatio : 1);
      ctx.globalAlpha = n.etat === "rate" ? 0.3 : y < top + 14 ? Math.max(0, (y - top + 20) / 34) : 1;
      ctx.drawImage(sp, x - d / 2, y - d / 2, d, d); ctx.globalAlpha = 1;
    }
    void dg;
    // pastilles de frappe
    for (let v = 0; v < 3; v++) {
      const x = this.xv(v), k = 1 + this.appui[v] * 1.2;
      ctx.save(); ctx.lineWidth = Math.max(3, g.r * 0.15); ctx.strokeStyle = COUL[v]; ctx.fillStyle = this.appui[v] > 0 ? COUL[v] : "rgba(20,10,8,0.5)";
      this.forme(ctx, v, x, ly, g.r * k); ctx.fill(); ctx.stroke(); ctx.restore();
      texteContour(ctx, NOMS[v], x, ly + g.r + 20, Math.round(Math.min(15 * g.u, g.l / 6.5)), "#fff");
    }
    // décompte, consigne et « Lé vré ! » : seulement avant l'arrivée des premières notes
    if (this.gel > 0) texteContour(ctx, `On reprend… ${Math.ceil(this.gel)}`, L / 2, H * 0.5, Math.round(26 * g.u), "#fff");
    else if (this.t < 0 && !this.fini) texteContour(ctx, `Prépare-toi… ${Math.ceil(-this.t)}`, L / 2, (top + ly) / 2 - 20, Math.round(26 * g.u), "#fff");
    if (this.t < 1.0 && !this.fini && this.gel <= 0) {
      const a = this.t < 0.4 ? 1 : Math.max(0, (1 - this.t) / 0.6);
      ctx.save(); ctx.globalAlpha = a;
      const zx = g.x0 + 8, zw = g.W - 16, zy = (top + ly) / 2 + 4;
      ctx.fillStyle = "rgba(18,48,79,0.72)"; arrondi(ctx, zx, zy, zw, 118 * Math.min(g.u, 1.2), 16); ctx.fill();
      paragrapheDans(ctx, "Touche la pastille quand la note arrive sur la ligne", { x: zx + 10, y: zy + 6, w: zw - 20, h: 44 * Math.min(g.u, 1.2) }, Math.round(16 * g.u), "#fff");
      paragrapheDans(ctx, "Lé vré ! " + this.caption, { x: zx + 10, y: zy + 54 * Math.min(g.u, 1.2), w: zw - 20, h: 56 * Math.min(g.u, 1.2) }, Math.round(14 * g.u), "#ffe066");
      ctx.restore();
    }
    if (this.combo >= 4 && !this.fini) {
      const k = 1 + this.pouls * 0.12;
      ctx.save(); ctx.translate(L / 2, top - 4); ctx.scale(k, k);
      ctx.fillStyle = "rgba(18,48,79,0.7)"; arrondi(ctx, -62 * g.u, -16 * g.u, 124 * g.u, 30 * g.u, 15 * g.u); ctx.fill();
      texteContour(ctx, `Série ×${this.combo}`, 0, 0, Math.round(17 * g.u), "#ffe066"); ctx.restore();
    }
  }

  barre(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, k: number, c: string, nom: string, u: number) {
    ctx.fillStyle = "rgba(0,0,0,0.45)"; arrondi(ctx, x, y + 10, w, 12, 6); ctx.fill();
    ctx.fillStyle = k < 0.25 ? "#ff5a4a" : c; arrondi(ctx, x, y + 10, Math.max(8, w * borne(k, 0, 1)), 12, 6); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 1.5; arrondi(ctx, x, y + 10, w, 12, 6); ctx.stroke();
    texteContour(ctx, nom, x + w / 2, y, Math.round(13 * u), "#fff");
  }

  /** Cour de kaz : rond de terre battue, public qui bat des mains, musiciens du maloya au fond. */
  arene(ctx: CanvasRenderingContext2D, g: Geo) {
    const { L } = this, beat = this.temps * (this.pas > 0 ? 1 / (this.pas * 3) : 2), fs = g.fs;
    // terre battue
    const ry = 20 * fs, cx = L / 2, rx = g.pay ? (L - g.W) / 2 + g.W * 0.15 + 90 * fs : L * 0.47;
    const gr = ctx.createRadialGradient(cx, g.feetY + 6, 4, cx, g.feetY + 6, rx);
    gr.addColorStop(0, "rgba(122,76,52,0.9)"); gr.addColorStop(1, "rgba(91,52,38,0.0)");
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(cx, g.feetY + 6, rx, ry, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(255,226,170,0.22)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, g.feetY + 6, rx * 0.86, ry * 0.8, 0, 0, 7); ctx.stroke();
    // public en arc derrière le rond
    const n = 13, cs = fs * 0.48, base = g.feetY - 34 * fs;
    const cols = ["#e0412f", "#ffc83d", "#1f78b4", "#3fae6a", "#f08a3c", "#c9a24a"];
    for (let i = 0; i < n; i++) {
      const q = i / (n - 1), x = L * (0.05 + 0.9 * q);
      if (i === 1 || i === n - 2) continue;                       // places des musiciens
      if (g.pay && x > g.x0 - 6 && x < g.x0 + g.W + 6) continue;   // cachés par les pistes
      const y = base + Math.pow(Math.abs(q - 0.5) * 2, 2) * 16 * fs + Math.sin(beat * Math.PI * 2 + i * 1.3) * 3 * fs;
      this.spectateur(ctx, x, y, cs, PEAUX[(i * 3) % PEAUX.length], cols[i % cols.length], beat + i * 0.17, i % 2 === 0);
    }
    // musiciens : roulèr à gauche, kayamb à droite
    this.roulerJoueur(ctx, L * 0.16, base + 12 * fs, fs * 0.62, beat);
    this.kayambJoueur(ctx, L * 0.84, base + 10 * fs, fs * 0.62, beat);
  }
  spectateur(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, peau: string, haut: string, ph: number, applaudit: boolean) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = haut; arrondi(ctx, -17, -50, 34, 52, 12); ctx.fill();
    ctx.strokeStyle = peau; ctx.lineWidth = 8; ctx.lineCap = "round";
    const m = applaudit ? Math.abs(Math.sin(ph * Math.PI * 2)) : 0.4;
    ctx.beginPath(); ctx.moveTo(-15, -42); ctx.lineTo(-10 + m * 6, -68 + m * 4); ctx.moveTo(15, -42); ctx.lineTo(10 - m * 6, -68 + m * 4); ctx.stroke();
    ctx.fillStyle = peau; ctx.beginPath(); ctx.arc(0, -62, 12, 0, 7); ctx.fill();
    ctx.fillStyle = "#1a1410"; ctx.beginPath(); ctx.arc(0, -66, 12, Math.PI, 0); ctx.fill();
    ctx.restore();
  }
  roulerJoueur(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, ph: number) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = "#8a5530"; arrondi(ctx, -46, -8, 92, 36, 14); ctx.fill();           // le fût couché
    ctx.fillStyle = "#3a3a42"; ctx.fillRect(-26, -8, 7, 36); ctx.fillRect(14, -8, 7, 36);   // cercles de fer
    ctx.fillStyle = "#e8cfa0"; ctx.beginPath(); ctx.ellipse(46, 10, 8, 18, 0, 0, 7); ctx.fill();   // la peau
    ctx.fillStyle = "#2f6f8f"; arrondi(ctx, -14, -58, 30, 54, 12); ctx.fill();            // assis à cheval
    const f = Math.abs(Math.sin(ph * Math.PI * 2));
    ctx.strokeStyle = PEAUX[1]; ctx.lineWidth = 8; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(8, -46); ctx.lineTo(34 + f * 5, 2 - f * 6); ctx.stroke();
    ctx.fillStyle = PEAUX[1]; ctx.beginPath(); ctx.arc(2, -70, 12, 0, 7); ctx.fill(); ctx.fillStyle = "#1a1410"; ctx.beginPath(); ctx.arc(2, -74, 12, Math.PI, 0); ctx.fill();
    ctx.restore();
  }
  kayambJoueur(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, ph: number) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = "#c8372d"; arrondi(ctx, -16, -52, 32, 54, 12); ctx.fill();
    ctx.save(); ctx.translate(0, -36); ctx.rotate(Math.sin(ph * Math.PI * 4) * 0.16 - 0.1);   // le kayamb secoué
    ctx.fillStyle = "#9a6a34"; arrondi(ctx, -30, -12, 60, 24, 5); ctx.fill();
    ctx.fillStyle = "#e8d49a"; for (let i = -24; i <= 24; i += 8) ctx.fillRect(i, -9, 4, 18);
    ctx.restore();
    ctx.fillStyle = PEAUX[2]; ctx.beginPath(); ctx.arc(0, -66, 12, 0, 7); ctx.fill(); ctx.fillStyle = "#1a1410"; ctx.beginPath(); ctx.arc(0, -70, 12, Math.PI, 0); ctx.fill();
    ctx.restore();
  }

  /** Combattant de moringue : sur ses jambes, bras balancés, coup de pied, recul quand il est touché, chute au KO, saut de victoire. */
  combattant(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, face: number, p: Pose) {
    const t = p.danse, bal = Math.sin(t * 6) * 4, saut = p.gagne ? Math.abs(Math.sin(this.koT * 7)) * 18 : 0;
    ctx.save(); ctx.translate(x, y - saut * s); ctx.scale(face * s, s);
    ctx.fillStyle = "rgba(0,0,0,0.28)"; ctx.beginPath(); ctx.ellipse(0, 4 + saut * 0.6, 28 - saut * 0.4, 7, 0, 0, 7); ctx.fill();
    if (p.ko > 0) { ctx.rotate(-p.ko * 1.45 * 1); ctx.translate(-p.ko * 10, p.ko * 4); }
    const k = p.frappe, tch = p.touche, pen = tch * -8;
    ctx.translate(pen, 0);
    const hy = -50;
    // jambes
    ctx.strokeStyle = p.peau; ctx.lineWidth = 12; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(-6, hy); ctx.lineTo(-13 - bal * 0.4, -24); ctx.lineTo(-17 - bal, 0);
    ctx.moveTo(6, hy);
    if (k > 0) ctx.lineTo(6 + 28 * k, hy + 6 - 16 * k), ctx.lineTo(6 + 58 * k, hy - 10 * k + 12 * (1 - k)); else ctx.lineTo(13 + bal * 0.4, -24), ctx.lineTo(18 + bal, 0);
    ctx.stroke();
    // short aux couleurs de l'île
    ctx.fillStyle = p.short; arrondi(ctx, -15, hy - 8, 30, 26, 8); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.fillRect(-15, hy + 6, 30, 3);
    // torse (torse nu), bras en garde
    ctx.fillStyle = p.peau; arrondi(ctx, -13, hy - 42, 26, 40, 11); ctx.fill();
    ctx.strokeStyle = p.peau; ctx.lineWidth = 9;
    const haut = p.gagne ? -1 : 0;
    ctx.beginPath(); ctx.moveTo(-10, hy - 36); ctx.lineTo(-22, hy - 20 + bal + haut * -30); ctx.lineTo(-16, hy - 6 + haut * -50);
    ctx.moveTo(10, hy - 36); ctx.lineTo(24 - k * 12, hy - 46 - bal + haut * -20 - tch * 6); ctx.lineTo(30 - k * 14, hy - 34 + haut * -40); ctx.stroke();
    // tête
    ctx.fillStyle = p.peau; ctx.beginPath(); ctx.arc(2 + tch * -4, hy - 56, 12, 0, 7); ctx.fill();
    ctx.fillStyle = "#1a1410"; ctx.beginPath(); ctx.arc(2 + tch * -4, hy - 59, 12.5, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
    ctx.fillStyle = p.short; ctx.fillRect(-10 + tch * -4, hy - 62, 24, 4);                  // bandeau
    if (tch > 0.2 || p.ko > 0) { ctx.strokeStyle = "#1a1410"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(8, hy - 57); ctx.lineTo(12, hy - 53); ctx.moveTo(12, hy - 57); ctx.lineTo(8, hy - 53); ctx.stroke(); }
    else { ctx.fillStyle = "#1a1410"; ctx.beginPath(); ctx.arc(9, hy - 55, 1.8, 0, 7); ctx.fill(); }
    ctx.restore();
    if (p.ko > 0.7) { // petites étoiles qui tournent autour de la tête
      ctx.save(); ctx.fillStyle = "#ffe066"; for (let i = 0; i < 3; i++) { const a = this.temps * 5 + i * 2.1; ctx.beginPath(); ctx.arc(x + face * 8 + Math.cos(a) * 18 * s, y - 28 * s + Math.sin(a) * 6 * s, 3 * s, 0, 7); ctx.fill(); } ctx.restore();
    }
  }
}

const def: DefJeu = {
  id: "moringue-battle",
  titre: "Moringue Battle",
  accroche: "Un combat dansé, au rythme du maloya.",
  regles: ["Touche la pastille de la couleur de la note quand elle arrive sur la ligne.", "Un coup juste repousse l'adversaire.", "Une note ratée te fait perdre un peu d'énergie."],
  modes: {
    trankil: ["Touche la bonne pastille quand la note arrive sur la ligne.", "Rythme doux et motifs simples.", "Garde le rythme pour battre l'adversaire."],
    probleme: ["Touche la bonne pastille quand la note arrive sur la ligne.", "Rythme rapide, motifs serrés.", "Les notes ratées coûtent plus d'énergie : sois précis."],
  },
  themeFx: "reunion",
  decor: { lieu: "kaz", heure: "soir" },
  nuit: (mode) => (mode === "probleme" ? 0.55 : 0.22),
  niveaux: 8,
  theme: THEMES.coucher,
  creer: (c, n) => new Moringue(c, n),
  progression: P.progression,
};
export default def;
void BLEU_NUIT; void TERRE;
