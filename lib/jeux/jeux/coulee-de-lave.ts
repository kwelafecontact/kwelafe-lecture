// Coulée de lave : tourner les tuiles pour guider la lave du Piton de la Fournaise jusqu'à la mer, sans toucher les kaz.
// Version refaite (déc. 2026) : décor du volcan, deux modes, défaite possible en mode difficile, « Lé vré ! », défi du jour.
import { type Contexte, type DefJeu, type Jeu, type Progression, THEMES, arrondi } from "../commun/moteur2d";
import { panneau, POLICE } from "../commun/texte";
import { dessinerBouton, dans, type Bouton } from "../commun/dessins";
import { jourReunion } from "../../jour";

type Type = "I" | "L" | "T" | "V";
type Case = { t: Type; r: number; vis: number; lave: number; pere?: number; aff?: number; sec?: number };
const OUV: Record<Type, number[]> = { I: [0, 2], L: [0, 1], T: [0, 1, 2], V: [] };   // 0 nord, 1 est, 2 sud, 3 ouest
const ouvert = (c: Case, d: number) => OUV[c.t].some((o) => (o + c.r) % 4 === d);
export const TAILLES: [number, number][] = [
  ...Array(8).fill([4, 4]), ...Array(8).fill([4, 5]), ...Array(12).fill([5, 5]), ...Array(12).fill([5, 6]),
  ...Array(14).fill([6, 6]), ...Array(10).fill([6, 7]), ...Array(6).fill([7, 7]),
];

function aleatoire(graine: number) { let s = graine >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Génère un niveau qui a toujours une solution : un chemin du volcan à la mer, le reste rempli au hasard.
 *  `chemin` donne les cases du chemin dans l'ordre (du volcan à la mer) et `cible` la rotation qui les relie. */
export function generer(w: number, h: number, graine: number, taux: number) {
  const rnd = aleatoire(graine);
  for (let essai = 0; essai < 500; essai++) {
    const sx = Math.floor(rnd() * w), ex = Math.floor(rnd() * w);
    const chemin: [number, number][] = [[sx, 0]], vu = new Set([`${sx},0`]); let ok = false;
    for (let k = 0; k < w * h * 3; k++) {
      const [x, y] = chemin[chemin.length - 1];
      if (y === h - 1 && x === ex) { ok = true; break; }
      const pas: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      pas.sort(() => rnd() - 0.5).sort((a, b) => (-(a[1]) + (a[1] === -1 ? 0.6 : 0) + rnd() * 1.2) - (-(b[1]) + (b[1] === -1 ? 0.6 : 0) + rnd() * 1.2));
      let bouge = false;
      for (const [dx, dy] of pas) { const nx = x + dx, ny = y + dy; if (nx >= 0 && nx < w && ny >= 0 && ny < h && !vu.has(`${nx},${ny}`)) { chemin.push([nx, ny]); vu.add(`${nx},${ny}`); bouge = true; break; } }
      if (!bouge) break;
    }
    if (!ok || chemin.length < h + 1) continue;
    const DIR = (dx: number, dy: number) => (dy === -1 ? 0 : dx === 1 ? 1 : dy === 1 ? 2 : 3);
    const cases: (Case | null)[] = Array(w * h).fill(null);
    chemin.forEach(([x, y], k) => {
      const din = k === 0 ? 0 : DIR(chemin[k - 1][0] - x, chemin[k - 1][1] - y);
      const dout = k === chemin.length - 1 ? 2 : DIR(chemin[k + 1][0] - x, chemin[k + 1][1] - y);
      let c: Case;
      if ((din - dout + 4) % 2 === 0) c = { t: "I", r: din % 2 === 0 ? 0 : 1, vis: 0, lave: 0 };
      else { const s = new Set([din, dout]); const r = s.has(0) && s.has(1) ? 0 : s.has(1) && s.has(2) ? 1 : s.has(2) && s.has(3) ? 2 : 3; c = { t: "L", r, vis: 0, lave: 0 }; }
      cases[y * w + x] = c;
    });
    const ordre = chemin.map(([x, y]) => y * w + x);
    const cible: number[] = Array(w * h).fill(-1);
    for (const k of ordre) cible[k] = cases[k]!.r;
    let par = 0;
    const out = cases.map((c, i) => {
      if (!c) return rnd() < taux ? { t: "V" as Type, r: 0, vis: 0, lave: 0 } : { t: (["I", "L", "T"] as Type[])[Math.floor(rnd() * 3)], r: Math.floor(rnd() * 4), vis: 0, lave: 0 };
      let nr = Math.floor(rnd() * 4);
      if (c.t === "I" && nr % 2 === c.r % 2) nr = (c.r + 1) % 4;
      if (c.t === "L" && nr === c.r) nr = (c.r + 1 + Math.floor(rnd() * 3)) % 4;
      par += (c.r - nr + 8) % (c.t === "I" ? 2 : 4);
      return { ...c, r: nr };
    });
    out.forEach((c) => (c.vis = c.r));
    return { w, h, sx, ex, cases: out, par, ordre, cible };
  }
  throw new Error("niveau impossible");
}

/** « Lé vré ! » : petites cartes culturelles montrées à la fin d'un niveau, rangées dans l'album.
 *  Chaque fait a été recoupé avec au moins deux sources (Observatoire volcanologique du Piton de la Fournaise, Futura, Universalis, La 1ère, préfecture et ARS de La Réunion). */
const SAVOIRS: { titre: string; texte: string }[] = [
  { titre: "Un volcan très actif", texte: "Le Piton de la Fournaise se réveille en moyenne tous les neuf mois. C'est l'un des volcans les plus actifs de la planète, et l'observatoire le surveille jour et nuit." },
  { titre: "L'église épargnée", texte: "En avril 1977, la lave a brûlé le portail de l'église de Piton Sainte-Rose, puis elle s'est arrêtée à l'entrée. Depuis, on l'appelle Notre-Dame-des-Laves." },
  { titre: "La lave a rejoint la mer", texte: "En mars 2026, la coulée a traversé la route nationale 2 le 13, puis elle a atteint l'océan le 16. L'éruption avait commencé le 13 février." },
  { titre: "L'Enclos Fouqué", texte: "Au pied du sommet s'ouvre l'Enclos Fouqué, une grande dépression d'environ 9 kilomètres de diamètre. La plupart des éruptions ont lieu là, loin des maisons." },
  { titre: "Deux cratères au sommet", texte: "À 2 632 mètres, le sommet porte deux cratères : Bory à l'ouest, le plus petit, et Dolomieu à l'est, le plus grand." },
  { titre: "Les tunnels de lave", texte: "Quand la surface d'une coulée refroidit, elle forme une croûte. La lave continue de couler dessous et creuse un tunnel." },
  { titre: "Les cheveux de Pélé", texte: "Pendant une éruption, le vent peut emporter de fins fils de verre volcanique qui brillent comme des cheveux. Mieux vaut ne pas y toucher : ils irritent les yeux et la peau." },
  { titre: "Un cousin d'Hawaï", texte: "Comme les volcans d'Hawaï, le Piton de la Fournaise est un volcan de point chaud." },
  { titre: "Une éruption dure combien de temps ?", texte: "Depuis 1979, une éruption dure en moyenne environ 19 jours, et le volcan est en éruption à peu près un jour sur huit." },
  { titre: "Le Grand Brûlé", texte: "Le Grand Brûlé est la partie basse du volcan, tout près de la mer. C'est là que se terminent souvent les coulées récentes." },
];
const pluriel = (n: number) => `${n} tour${n > 1 ? "s" : ""}`;

// ---------------------------------------------------------------- progression : tableau du jour, album « Lé vré ! », jours de suite
// Que des cadeaux : jamais de reproche. Une série ne se perd pas pour 2 jours d'oubli.
const CLE = "couleelave_v1";
type Sauvegarde = { album: number[]; serie: number; dernier: string; jour: { date: string; fait: boolean } | null };
let save: Sauvegarde = { album: [], serie: 0, dernier: "", jour: null };
function charger() { try { const v = JSON.parse(localStorage.getItem(CLE) || "null"); if (v && typeof v === "object") save = { ...save, ...v, album: Array.isArray(v.album) ? v.album.filter((n: unknown) => typeof n === "number") : [] }; } catch { /* rien */ } }
function sauver() { try { localStorage.setItem(CLE, JSON.stringify(save)); } catch { /* rien */ } }
if (typeof window !== "undefined") charger();
const jourNum = (d: string) => Math.floor(Date.parse(d + "T00:00:00Z") / 86400e3);
/** Le tableau du jour : le même pour tout le monde ce jour-là (niveaux 10 à 59). */
const niveauDuJour = () => ((jourNum(jourReunion()) * 7) % 50) + 10;
const jourFait = () => !!save.jour && save.jour.date === jourReunion() && save.jour.fait;
const serieVivante = () => (save.dernier && jourNum(jourReunion()) - jourNum(save.dernier) <= 3 ? save.serie : 0);
function validerJour(): number {
  const auj = jourReunion(), ecart = save.dernier ? jourNum(auj) - jourNum(save.dernier) : 99;
  save.serie = ecart <= 3 ? save.serie + 1 : 1; save.dernier = auj; save.jour = { date: auj, fait: true }; sauver();
  return save.serie;
}
/** Ouvre la prochaine page de l'album (celle du niveau si elle est encore fermée) ; renvoie son numéro, ou -1 si l'album est complet. */
function ouvrirPage(niveau: number): number {
  const voulue = (niveau - 1) % SAVOIRS.length;
  const i = !save.album.includes(voulue) ? voulue : SAVOIRS.findIndex((_, k) => !save.album.includes(k));
  if (i < 0) return -1;
  save.album.push(i); sauver(); return i;
}
const progression: Progression = {
  monnaie: () => { const n = serieVivante(); return n > 0 ? `🌋 ${n} jour${n > 1 ? "s" : ""} de suite` : "🌋 un nouveau départ"; },
  defi: () => { const n = niveauDuJour(); return jourFait() ? `Tableau du jour réussi (niveau ${n}). À demain pour le suivant !` : `Tableau du jour : niveau ${n} · une page d'album offerte et des letchis pour chaque nouvelle étoile`; },
  boutique: () => [],
  acheter: () => false,
  nomCarnet: "Album Lé vré !",
  texteCarnet: (o, t) => `${o}/${t} pages ouvertes. Chaque niveau réussi t'apprend quelque chose sur le volcan.`,
  carnet: () => ({ titre: "Album Lé vré !", total: SAVOIRS.length, pages: SAVOIRS.map((s, i) => (save.album.includes(i) ? `${s.titre} : ${s.texte}` : null)) }),
  niveauDuJour: () => ({ niveau: niveauDuJour(), fait: jourFait(), titre: `Niveau ${niveauDuJour()}` }),
};

/** Marges de sécurité de l'écran (encoche, barre du bas) mesurées une fois. */
function margesEcran() {
  const m = { h: 0, b: 0, g: 0, d: 0 };
  try {
    const e = document.createElement("div");
    e.style.cssText = "position:fixed;top:0;left:0;width:0;height:0;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)";
    document.body.appendChild(e); const s = getComputedStyle(e);
    m.h = parseFloat(s.paddingTop) || 0; m.d = parseFloat(s.paddingRight) || 0; m.b = parseFloat(s.paddingBottom) || 0; m.g = parseFloat(s.paddingLeft) || 0;
    e.remove();
  } catch { /* rien */ }
  return m;
}

type Etat = { v: 1; r: number[]; tours: number; indices: number };

class Lave implements Jeu {
  L: number; H: number;
  w = 0; h = 0; sx = 0; ex = 0; cases: Case[] = []; par = 0; ordre: number[] = []; cible: number[] = [];
  tours = 0; gagne = false; perdu = false; celebre = false; fini = false; temps = 0; attente = 0;
  presque = false; presqueDit = false; dernierSon = -1; allumes = 0;
  t = 50; ox = 0; oy = 0; hMer = 20;
  pb: boolean;                       // « Mi rode problèm » : tours comptés, pas d'indice
  limite = 0;
  indices = 0; indice: { k: number; t: number } | null = null;
  aide: Bouton = { x: 0, y: 0, w: 128, h: 44, texte: "Indice", actif: true, appui: 0, couleur: "#2e7d4f" };
  marge = margesEcran();
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme";
    const [w, h] = TAILLES[niveau - 1];
    const g = generer(w, h, 1000 + niveau, 0.06 + 0.002 * niveau + (this.pb ? 0.03 : 0));
    this.w = g.w; this.h = g.h; this.sx = g.sx; this.ex = g.ex; this.cases = g.cases; this.par = g.par; this.ordre = g.ordre; this.cible = g.cible;
    this.limite = this.par + Math.ceil(this.par * 0.45) + 3;   // toujours atteignable : la solution du chemin coûte `par` tours
    for (const c of this.cases) c.aff = 0;
    // jamais de niveau déjà résolu au départ
    for (let k = 0; this.couler() && k < this.ordre.length; k++) { const c = this.cases[this.ordre[k]]; c.r = (c.r + 1) % 4; c.vis = c.r; }
    this.disposer(); this.couler(); this.hud();
  }
  /** Seuils d'étoiles : 3 étoiles jusqu'à l'objectif, 2 étoiles jusqu'au double. */
  seuils() { return { s3: this.par + 2, s2: this.par * 2 + 4 }; }
  restants() { return Math.max(0, this.limite - this.tours); }
  hud() {
    const { s3, s2 } = this.seuils(), n = this.tours;
    if (this.pb) { this.c.hud({ score: this.tours, objectif: `encore ${pluriel(this.restants())}${n <= s3 ? " · ★★★ possible" : n <= s2 ? " · ★★ possible" : ""}` }); return; }
    const objectif = n < s3 ? `★★★ : encore ${pluriel(s3 - n)}` : n === s3 ? "★★★ : plus de marge" : n < s2 ? `★★ : encore ${pluriel(s2 - n)}` : n === s2 ? "★★ : plus de marge" : "★ : va jusqu'au bout";
    this.c.hud({ score: this.tours, objectif });
  }
  /** Le plateau tient entre la barre du haut et le bas de l'écran, loin des bords. Le volcan est au-dessus, la mer en dessous. */
  disposer() {
    const m = this.marge, paysage = this.L > this.H * 1.1;
    const haut = m.h + 90, bas = m.b + (paysage ? 16 : 78);
    const lat = Math.max(m.g, m.d) + 22;
    const dispL = this.L - lat * 2, dispH = Math.max(120, this.H - haut - bas);
    this.t = Math.max(24, Math.min(dispL / this.w, dispH / (this.h + 0.95), 96));
    const bloc = (this.h + 0.95) * this.t;
    this.ox = (this.L - this.t * this.w) / 2;
    this.oy = haut + Math.max(0, (dispH - bloc) / 2) + this.t * 0.5;
    this.hMer = this.t * 0.45;
    // bouton d'indice : en bas au centre en portrait, en bas à gauche en paysage (jamais collé au bord)
    this.aide.y = this.H - Math.max(m.b, 0) - 22 - this.aide.h;
    this.aide.x = paysage ? Math.max(m.g, 0) + 28 : (this.L - this.aide.w) / 2;
  }
  redim(L: number, H: number) { this.L = L; this.H = H; this.disposer(); }
  /** Calcule où la lave peut aller (tout de suite). Chaque case garde sa distance et sa case d'origine : l'écran la fait couler de proche en proche. */
  couler() {
    for (const c of this.cases) { c.lave = 0; c.pere = -1; }
    const file: number[] = [];
    const debut = this.cases[this.sx];
    if (ouvert(debut, 0)) { debut.lave = 1; file.push(this.sx); }
    for (let i = 0; i < file.length; i++) {
      const k = file[i], x = k % this.w, y = Math.floor(k / this.w), c = this.cases[k];
      for (let d = 0; d < 4; d++) {
        if (!ouvert(c, d)) continue;
        const nx = x + (d === 1 ? 1 : d === 3 ? -1 : 0), ny = y + (d === 2 ? 1 : d === 0 ? -1 : 0);
        if (nx < 0 || ny < 0 || nx >= this.w || ny >= this.h) continue;
        const n = this.cases[ny * this.w + nx];
        if (!n.lave && ouvert(n, (d + 2) % 4)) { n.lave = c.lave + 1; n.pere = k; file.push(ny * this.w + nx); }
      }
    }
    const fin = this.cases[(this.h - 1) * this.w + this.ex];
    const ok = fin.lave > 0 && ouvert(fin, 2);
    // presque : la lave est arrivée sur la dernière rangée sans rejoindre la mer
    this.presque = !ok && this.cases.some((c, k) => c.lave > 0 && Math.floor(k / this.w) === this.h - 1);
    return ok;
  }
  /** Première case du chemin qui n'est pas encore dans le bon sens. */
  prochaineAide() {
    for (const k of this.ordre) {
      const c = this.cases[k], mod = c.t === "I" ? 2 : 4;
      if (((c.r - this.cible[k]) % mod + mod) % mod !== 0) return k;
    }
    return -1;
  }
  centre(k: number) { return { x: this.ox + ((k % this.w) + 0.5) * this.t, y: this.oy + (Math.floor(k / this.w) + 0.5) * this.t }; }
  down(x: number, y: number) {
    if (this.fini || this.gagne || this.perdu) return;
    if (!this.pb && dans(x, y, this.aide)) {
      this.aide.appui = 1; this.c.sons.clic();
      const k = this.prochaineAide(); if (k >= 0) { this.indice = { k, t: 2.6 }; this.indices++; this.c.kw.ev("clic"); }
      return;
    }
    const i = Math.floor((x - this.ox) / this.t), j = Math.floor((y - this.oy) / this.t);
    if (i < 0 || j < 0 || i >= this.w || j >= this.h) return;
    const c = this.cases[j * this.w + i];
    if (c.t === "V") { this.c.sons.tic(); c.sec = 0.35; return; }   // la kaz tremble, sans bruit désagréable
    c.r = (c.r + 1) % 4; this.tours++; this.c.sons.clic();
    const p = this.centre(j * this.w + i); this.c.kw.ev("clic", p.x, p.y);
    if (this.indice && this.indice.k === j * this.w + i) this.indice = null;
    if (this.couler()) this.gagne = true;   // la fête commence quand la lave arrive vraiment à la mer
    else if (this.pb && this.tours >= this.limite) { this.perdu = true; this.attente = 1.5; this.c.kw.ev("erreur"); this.c.fx.secouer(0.15); }
    this.hud();
  }
  up() { this.aide.appui = 0; }
  /** Une case vient de s'allumer : petite étincelle et note qui monte le long de la coulée. */
  allumer(k: number, c: Case) {
    const { x, y } = this.centre(k);
    this.c.fx.gerbe(x, y, "#ffb347", 3, 110, 0, 200);
    this.allumes++;
    if (this.allumes % 3 === 0) this.c.kw.eclat(x, y, "#FF9A3C", this.t * 2.2, 480);
    if (this.temps - this.dernierSon > 0.04) { this.dernierSon = this.temps; this.c.sons.pop(Math.min(Math.max(0, c.lave - 1), 8)); }
  }
  maj(dt: number) {
    this.temps += dt;
    this.aide.appui = Math.max(0, this.aide.appui - dt * 6);
    if (this.indice) { this.indice.t -= dt; if (this.indice.t <= 0) this.indice = null; }
    for (let k = 0; k < this.cases.length; k++) {
      const c = this.cases[k];
      let d = c.r - c.vis; if (d < -2) d += 4; if (d > 2) d -= 4; c.vis += d * Math.min(1, dt * 14);
      if (c.sec) c.sec = Math.max(0, c.sec - dt);
      // la lave avance d'une case à l'autre (environ 6 cases par seconde) et recule vite si on la coupe
      const avant = c.aff ?? 0; let a = avant;
      if (c.lave > 0) { const p = c.pere ?? -1; if (p < 0 || (this.cases[p].aff ?? 0) >= 0.55) a = Math.min(1, a + dt * 9); }
      else a = Math.max(0, a - dt * 12);
      c.aff = a;
      if (avant < 0.5 && a >= 0.5 && c.lave > 0) this.allumer(k, c);
    }
    if (!this.gagne && !this.perdu) {
      const bas = this.cases.slice((this.h - 1) * this.w).some((c) => c.lave > 0 && (c.aff ?? 0) >= 0.9);
      if (this.presque && bas && this.tours > 0 && !this.presqueDit) { this.presqueDit = true; this.c.kw.ev("presque"); }
      if (!this.presque) this.presqueDit = false;
    }
    const mer = this.cases[(this.h - 1) * this.w + this.ex];
    if (this.gagne && !this.celebre && (mer.aff ?? 0) >= 0.9) {
      this.celebre = true; this.attente = 1.8; this.c.sons.bon();
      const x = this.ox + (this.ex + 0.5) * this.t, y = this.oy + this.h * this.t + this.hMer;
      this.c.fx.gerbe(x, y, "#6ac8ff", 30, 260, 1);
      this.c.kw.joue("mareePei", x, y, { intensite: 0.9 });
      this.c.kw.banniere("La lave rejoint la mer !", 0.7);
      this.c.fx.secouer(0.15);
    }
    if (this.perdu && !this.fini) {
      this.attente -= dt;
      if (this.attente <= 0) {
        this.fini = true;
        const nb = this.cases.filter((c) => c.lave > 0).length;
        const lignes = [nb > 1 ? `Plus de tours, mais la lave a coulé sur ${nb} cases.` : "Plus de tours, mais la lave n'a pas encore trouvé son chemin.", "Chaque essai t'apprend où la lave aime passer. On retente ?"];
        this.c.fin({ gagne: false, score: 0, etoiles: 0, lignes });
      }
    }
    if (this.celebre && !this.fini) {
      this.attente -= dt;
      if (this.attente <= 0) {
        this.fini = true;
        const { s3, s2 } = this.seuils();
        let e = this.tours <= s3 ? 3 : this.tours <= s2 ? 2 : 1;
        if (this.indices > 0) e = Math.min(e, 2);
        const lignes = [e === 3 ? "Parfait, la lave file droit !" : this.indices > 0 && this.tours <= s3 ? "Bravo ! Sans indice, c'étaient 3 étoiles." : e === 2 ? `Encore ${pluriel(this.tours - s3)} de moins et c'étaient 3 étoiles !` : `Encore ${pluriel(this.tours - s2)} de moins pour gagner 2 étoiles.`];
        if (this.niveau === niveauDuJour() && !jourFait()) { const s = validerJour(); lignes.push(`Tableau du jour réussi : ${s} jour${s > 1 ? "s" : ""} de suite !`); }
        const page = ouvrirPage(this.niveau);
        const fait = SAVOIRS[page >= 0 ? page : (this.niveau - 1) % SAVOIRS.length];
        if (page >= 0) lignes.push(`Nouvelle page dans ton album Lé vré ! (${save.album.length}/${SAVOIRS.length})`);
        // le jingle de victoire et les confettis sont joués par le moteur à la fin de la partie
        this.c.fin({ gagne: true, score: Math.max(10, 1000 - this.tours * 20), etoiles: e, lignes, savoir: { titre: "Lé vré ! " + fait.titre, texte: fait.texte } });
      }
    }
  }
  // ---------------------------------------------------------------- dessin
  kaz(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = "#f2d78a"; ctx.fillRect(-0.34 * s, -0.04 * s, 0.68 * s, 0.34 * s);
    ctx.fillStyle = "#c8362a"; ctx.beginPath(); ctx.moveTo(-0.44 * s, -0.02 * s); ctx.lineTo(0, -0.36 * s); ctx.lineTo(0.44 * s, -0.02 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff"; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(-0.39 * s + i * 0.13 * s, -0.01 * s, 0.035 * s, 0, Math.PI); ctx.fill(); }
    ctx.fillStyle = "#3a6ea5"; ctx.fillRect(-0.27 * s, 0.05 * s, 0.14 * s, 0.14 * s); ctx.fillRect(0.13 * s, 0.05 * s, 0.14 * s, 0.14 * s);
    ctx.fillStyle = "#7a4a2a"; ctx.fillRect(-0.06 * s, 0.07 * s, 0.12 * s, 0.23 * s);
    ctx.restore();
  }
  piton(ctx: CanvasRenderingContext2D, x: number, yBase: number, s: number, vif: number) {
    ctx.save();
    ctx.fillStyle = "#3b2a27"; ctx.beginPath(); ctx.moveTo(x - s * 0.62, yBase); ctx.lineTo(x - s * 0.2, yBase - s * 0.5); ctx.lineTo(x + s * 0.2, yBase - s * 0.5); ctx.lineTo(x + s * 0.62, yBase); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#523b35"; ctx.beginPath(); ctx.moveTo(x - s * 0.62, yBase); ctx.lineTo(x - s * 0.2, yBase - s * 0.5); ctx.lineTo(x - s * 0.05, yBase - s * 0.5); ctx.lineTo(x - s * 0.3, yBase); ctx.closePath(); ctx.fill();
    const g = ctx.createRadialGradient(x, yBase - s * 0.5, 0, x, yBase - s * 0.5, s * 0.5);
    g.addColorStop(0, `rgba(255,170,60,${0.55 + 0.35 * vif})`); g.addColorStop(1, "rgba(255,90,20,0)");
    ctx.fillStyle = g; ctx.fillRect(x - s * 0.5, yBase - s, s, s * 0.8);
    ctx.fillStyle = `rgba(255,${150 + Math.round(60 * vif)},50,1)`; ctx.beginPath(); ctx.ellipse(x, yBase - s * 0.5, s * 0.2, s * 0.05, 0, 0, 7); ctx.fill();
    ctx.restore();
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { t, ox, oy } = this, W = this.w * t, Hh = this.h * t;
    const pulse = 0.75 + 0.25 * Math.sin(this.temps * 5);
    // mer, sous le plateau
    const lueur = this.presqueDit ? 0.5 + 0.5 * Math.sin(this.temps * 8) : 0;
    const my = oy + Hh + 2, mh = this.hMer + 4;
    const gm = ctx.createLinearGradient(0, my, 0, my + mh);
    gm.addColorStop(0, `rgb(${Math.round(60 + 60 * lueur)},${Math.round(176 + 40 * lueur)},${Math.round(226 + 20 * lueur)})`); gm.addColorStop(1, "#0f6fae");
    ctx.fillStyle = gm; arrondi(ctx, ox - 10, my, W + 20, mh, Math.min(14, mh / 2)); ctx.fill();
    ctx.save(); arrondi(ctx, ox - 10, my, W + 20, mh, Math.min(14, mh / 2)); ctx.clip();
    ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = Math.max(1.5, t * 0.04);
    for (let r = 0; r < 2; r++) { ctx.beginPath(); for (let x = ox - 10; x <= ox + W + 10; x += 8) { const yy = my + mh * (0.35 + r * 0.32) + Math.sin(x * 0.06 + this.temps * 2 + r) * mh * 0.08; if (x === ox - 10) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); } ctx.stroke(); }
    const ex = ox + (this.ex + 0.5) * t; const gb = ctx.createRadialGradient(ex, my, 0, ex, my, t * 0.9); gb.addColorStop(0, "rgba(255,255,255,0.45)"); gb.addColorStop(1, "rgba(255,255,255,0)"); ctx.fillStyle = gb; ctx.fillRect(ex - t, my, t * 2, mh);
    ctx.restore();
    // plateau de basalte
    panneau(ctx, ox - 10, oy - 10, W + 20, Hh + 20, "rgba(28,18,16,0.82)", 16);
    this.cases.forEach((c, k) => {
      const x = ox + (k % this.w) * t, y = oy + Math.floor(k / this.w) * t, i = k % this.w, j = Math.floor(k / this.w);
      ctx.fillStyle = c.t === "V" ? "#5f8a45" : (i + j) % 2 ? "#4a3a35" : "#41322e"; arrondi(ctx, x + 2, y + 2, t - 4, t - 4, Math.min(10, t * 0.16)); ctx.fill();
      if (c.t === "V") { const s = c.sec ? Math.sin(c.sec * 60) * 4 * (c.sec / 0.35) : 0; this.kaz(ctx, x + t / 2 + s, y + t * 0.5, t * 0.9); return; }
      const a = c.aff ?? 0, pointe = a > 0.01 && a < 0.95 ? 1 - a : 0;   // la pointe de la coulée est plus claire
      ctx.save(); ctx.translate(x + t / 2, y + t / 2); ctx.rotate((c.vis * Math.PI) / 2);
      ctx.lineCap = "round";
      const bras = (couleur: string, ep: number) => { ctx.strokeStyle = couleur; ctx.lineWidth = ep; for (const o of OUV[c.t]) { const ang = (o * Math.PI) / 2 - Math.PI / 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ang) * t / 2, Math.sin(ang) * t / 2); ctx.stroke(); } };
      bras("#1b1210", t * 0.3);
      if (a > 0.01) {
        bras(`rgba(255,110,20,${0.28 * a})`, t * 0.5);   // halo de chaleur (un trait large, pas d'ombre lourde)
        bras(`rgb(${Math.round(120 + 135 * a)},${Math.round(40 + (70 + 50 * pulse) * a + 70 * pointe)},${Math.round(16 + 50 * pointe)})`, t * 0.26);
        bras(`rgba(255,${Math.round(200 + 40 * pulse)},90,${0.85 * a})`, t * 0.1);
      }
      ctx.restore();
    });
    // indice : la case à tourner brille doucement
    if (this.indice) { const p = this.centre(this.indice.k), f = Math.min(1, this.indice.t / 0.5); ctx.save(); ctx.strokeStyle = `rgba(255,236,150,${(0.55 + 0.4 * Math.sin(this.temps * 9)) * f})`; ctx.lineWidth = 4; arrondi(ctx, p.x - t / 2 + 3, p.y - t / 2 + 3, t - 6, t - 6, Math.min(10, t * 0.16)); ctx.stroke(); ctx.restore(); }
    // volcan au-dessus de la colonne de départ, et filet de lave jusqu'à la première case
    const vx = ox + (this.sx + 0.5) * t, vif = (this.cases[this.sx].aff ?? 0);
    this.piton(ctx, vx, oy - 2, Math.min(t, 80), vif);
    if (vif > 0.01) { ctx.fillStyle = `rgba(255,140,40,${vif})`; ctx.fillRect(vx - t * 0.13, oy - t * 0.16, t * 0.26, t * 0.2); }
    // bouton d'indice (mode tranquille seulement)
    if (!this.pb && !this.fini && !this.gagne) { this.aide.texte = this.indices > 0 ? `Indice · ${this.indices}` : "Indice"; this.aide.w = 128; dessinerBouton(ctx, this.aide, this.temps); }
    if (this.pb && !this.fini && !this.gagne) {
      // jauge de tours restants, au bas de l'écran
      const paysage = this.L > this.H * 1.1, r = this.restants() / this.limite, w = paysage ? 130 : Math.min(220, this.L - 80), x = paysage ? this.aide.x : (this.L - w) / 2, y = this.aide.y + 12, cx = x + w / 2;
      ctx.fillStyle = "rgba(20,10,4,0.55)"; arrondi(ctx, x, y, w, 20, 10); ctx.fill();
      ctx.fillStyle = r > 0.3 ? "#ffb347" : "#ff5a3c"; arrondi(ctx, x + 2, y + 2, Math.max(8, (w - 4) * r), 16, 8); ctx.fill();
      ctx.font = `800 12px ${POLICE}`; ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(pluriel(this.restants()), cx, y + 10);
    }
  }
  instantane(): Etat | null { return this.fini || this.gagne || this.perdu ? null : { v: 1, r: this.cases.map((c) => c.r), tours: this.tours, indices: this.indices }; }
  restaurer(e: unknown) {
    const s = e as Etat;
    if (!s || s.v !== 1 || !Array.isArray(s.r) || s.r.length !== this.cases.length) return;
    s.r.forEach((r, i) => { if (Number.isInteger(r) && r >= 0 && r < 4) { this.cases[i].r = r; this.cases[i].vis = r; } });
    this.tours = Math.max(0, Math.min(999, Number(s.tours) || 0)); this.indices = Math.max(0, Number(s.indices) || 0);
    this.couler(); this.hud();
  }
}

const def: DefJeu = {
  id: "coulee-de-lave",
  titre: "Coulée de lave",
  accroche: "Guide la lave du Piton de la Fournaise jusqu'à la mer, sans toucher les kaz.",
  regles: ["Touche une case pour la faire tourner d'un quart de tour.", "La lave s'allume dans les canaux bien reliés.", "Relie le volcan, en haut, à la mer, en bas.", "Les kaz ne bougent pas : contourne-les. Peu de tours = 3 étoiles."],
  modes: {
    trankil: ["Touche une case pour la tourner et relie le volcan à la mer.", "Pas de limite de tours. Le bouton « Indice » te montre la prochaine case à tourner.", "Les kaz ne bougent pas : la lave les contourne."],
    probleme: ["Tu as un nombre de tours limité : la jauge du bas te le montre.", "Pas d'indice : observe bien où la lave s'arrête.", "Moins de tours, plus d'étoiles, et plus de letchis."],
  },
  decor: { lieu: "volcan", heure: "soir" },
  themeFx: "volcan", iakwfx: true,
  sigFx: { succes: ["etoiles", "eclat"], grand: ["etoiles", "anneau", "confettis"] },
  niveaux: TAILLES.length,
  theme: THEMES.coucher,
  creer: (c, n) => new Lave(c, n),
  progression,
};
export default def;
