// Coulée de lave : tourner les tuiles pour guider la lave du Piton de la Fournaise jusqu'à la mer, sans toucher les kaz.
// Version refaite (déc. 2026) : décor du volcan, deux modes, défaite possible en mode difficile, « Lé vré ! », défi du jour.
import { type Contexte, type DefJeu, type Jeu, type Progression, THEMES, arrondi, sprite } from "../commun/moteur2d";
import { panneau, POLICE } from "../commun/texte";
import { dessinerBouton, dans, type Bouton } from "../commun/dessins";
import { jourReunion } from "../../jour";
import { PlancheAnimee, LecteurPlanches } from "../commun/unreal";
import { chargerKwPerf, kwPerfPret, type KwPerf } from "../commun/kwperf";
import { creerMerWebGPU, webgpuActif } from "../commun/kwmer-webgpu";
import { creerMerTSL, tslActif } from "../commun/kwmer-tsl";

void chargerKwPerf();   // KwFX Perf : pas de temps fixe (le jeu se passe de lui s'il ne vient pas)

type Type = "I" | "L" | "T" | "V";
type Case = { t: Type; r: number; vis: number; lave: number; pere?: number; aff?: number; sec?: number; froid?: number; peur?: number };
const OUV: Record<Type, number[]> = { I: [0, 2], L: [0, 1], T: [0, 1, 2], V: [] };   // 0 nord, 1 est, 2 sud, 3 ouest
const ouvert = (c: Case, d: number) => OUV[c.t].some((o) => (o + c.r) % 4 === d);
export const TAILLES: [number, number][] = [
  ...Array(8).fill([4, 4]), ...Array(8).fill([4, 5]), ...Array(12).fill([5, 5]), ...Array(12).fill([5, 6]),
  ...Array(14).fill([6, 6]), ...Array(10).fill([6, 7]), ...Array(6).fill([7, 7]),
  // 80 niveaux de plus (10 déc. 2026) : 150 en tout, les 70 premiers ne changent pas
  ...Array(16).fill([7, 8]), ...Array(16).fill([8, 8]), ...Array(16).fill([8, 9]), ...Array(16).fill([9, 9]), ...Array(16).fill([9, 10]),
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
  { titre: "Une île qui grandit", texte: "Quand la lave entre dans l'océan, elle refroidit d'un coup et s'empile en une plateforme de roche toute neuve. C'est ainsi que l'île gagne un peu de terre sur la mer." },
  { titre: "Le panache blanc", texte: "Au contact de la mer, la lave à environ 1 130 °C fait un grand panache blanc. Ce n'est pas que de la vapeur : il contient aussi de l'acide chlorhydrique. On l'observe de loin." },
  { titre: "Dix-neuf ans sans la mer", texte: "Entre 2007 et mars 2026, aucune coulée du Piton de la Fournaise n'avait atteint l'océan. Quand ça arrive, c'est un événement rare." },
  { titre: "Le Pas de Bellecombe", texte: "Ce belvédère, à 2 311 mètres d'altitude, domine l'Enclos Fouqué, la dernière caldeira formée par le Piton de la Fournaise. De là, on voit tout le volcan sans descendre." },
  { titre: "La plaine des Sables", texte: "Ce plateau désertique ressemble à la Lune. Le « sable » est en fait de petits graviers de scories, d'environ cinq millimètres, rejetés par d'anciennes éruptions." },
  { titre: "Le Formica Leo", texte: "Ce petit cône ocre, au pied du Pas de Bellecombe, se serait formé en 1753. Son nom vient du fourmi-lion, un insecte qui creuse un piège en forme d'entonnoir." },
  { titre: "La plage du Tremblet", texte: "En avril 2007, la lave a construit en mer une plateforme d'une quarantaine d'hectares. Elle a donné naissance à la plage du Tremblet, l'une des plus jeunes plages du monde." },
  { titre: "La Route des Laves", texte: "Dans le Grand Brûlé, la route nationale 2 est surnommée la Route des Laves, parce que les coulées la traversent. En avril 2007, l'une d'elles l'a coupée sur plus d'un kilomètre." },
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
/** Le tableau du jour : le même pour tout le monde ce jour-là (niveaux 10 à 139). */
const niveauDuJour = () => ((jourNum(jourReunion()) * 7) % 130) + 10;
const jourFait = () => !!save.jour && save.jour.date === jourReunion() && save.jour.fait;
const serieVivante = () => (save.dernier && jourNum(jourReunion()) - jourNum(save.dernier) <= 3 ? save.serie : 0);
function validerJour(): number {
  const auj = jourReunion(), ecart = save.dernier ? jourNum(auj) - jourNum(save.dernier) : 99;
  save.serie = ecart <= 3 ? save.serie + 1 : 1; save.dernier = auj; save.jour = { date: auj, fait: true }; sauver();
  return save.serie;
}
/** Savoirs de l'album qui correspondent à chaque chapitre du voyage de la lave (indices dans SAVOIRS, qui ne change jamais d'ordre : les albums déjà enregistrés restent valables). */
const SAVOIRS_CHAPITRE: number[][] = [
  [4, 0, 7],     // Le cratère Dolomieu : deux cratères, volcan très actif, cousin d'Hawaï
  [3, 8],        // L'Enclos Fouqué : l'Enclos, durée d'une éruption
  [6, 8, 7],     // Les Grandes Pentes : cheveux de Pélé, durée, point chaud
  [9, 0],        // Le Grand Brûlé
  [1, 2],        // La route nationale 2 : l'église épargnée, la lave à la mer
  [5, 6],        // Les tunnels de lave
  [11, 10, 12],  // L'océan Indien : panache blanc, île qui grandit, dix-neuf ans sans la mer
  [13, 4, 3],    // Le Pas de Bellecombe : belvédère, deux cratères, Enclos Fouqué
  [14, 5, 6],    // La plaine des Sables
  [15, 0, 8],    // Le Formica Leo
  [16, 10, 9],   // Le Tremblet : plage née de la lave
  [17, 1, 2],    // La Route des Laves
];
/** Quelle page de l'album ce niveau enseigne : un savoir de son chapitre pas encore ouvert, sinon le premier savoir encore fermé, sinon -1 (album complet). */
export function pageAOuvrir(niveau: number, album: number[], total = SAVOIRS.length): number {
  const ch = chapitreDe(niveau), liste = SAVOIRS_CHAPITRE[ch].filter((i) => i < total), rang = niveau - CHAPITRES[ch].de;   // le premier niveau d'un chapitre enseigne son savoir principal
  for (let k = 0; k < liste.length; k++) { const i = liste[(rang + k) % liste.length]; if (!album.includes(i)) return i; }
  for (let i = 0; i < total; i++) if (!album.includes(i)) return i;
  return -1;
}
/** Le savoir montré à la fin d'un niveau quand l'album est déjà complet : celui du chapitre. */
export function savoirDuChapitre(niveau: number, total = SAVOIRS.length): number {
  const ch = chapitreDe(niveau), liste = SAVOIRS_CHAPITRE[ch].filter((i) => i < total);
  return liste[(niveau - CHAPITRES[ch].de) % liste.length];
}
/** Ouvre la page de l'album liée au chapitre du niveau ; renvoie son numéro, ou -1 si l'album est complet. */
function ouvrirPage(niveau: number): number {
  const i = pageAOuvrir(niveau, save.album);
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

type Etat = { v: 1; r: number[]; tours: number; indices: number; ltPris?: number; ltPartie?: string };

/** Le voyage de la lave, du sommet à l'océan Indien : les niveaux sont regroupés par taille de plateau. */
const CHAPITRES: { de: number; nom: string }[] = [
  { de: 1, nom: "Le cratère Dolomieu" }, { de: 9, nom: "L'Enclos Fouqué" }, { de: 17, nom: "Les Grandes Pentes" },
  { de: 29, nom: "Le Grand Brûlé" }, { de: 41, nom: "La route nationale 2" }, { de: 55, nom: "Les tunnels de lave" }, { de: 65, nom: "L'océan Indien" },
  { de: 71, nom: "Le Pas de Bellecombe" }, { de: 87, nom: "La plaine des Sables" }, { de: 103, nom: "Le Formica Leo" }, { de: 119, nom: "Le Tremblet" }, { de: 135, nom: "La Route des Laves" },
];
const chapitreDe = (niveau: number) => { let k = 0; CHAPITRES.forEach((c, i) => { if (niveau >= c.de) k = i; }); return k; };
const bruit = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const borne = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const FOND = "fond:coulee-de-lave";   // fond aquarelle préchargé par le moteur (liste FONDS_AQUARELLE)
/** Kaz en aquarelle (facultatives) : si les fichiers sont déposés dans public/jeux/coulee-de-lave/, ils remplacent le dessin des kaz. */
const KAZ_IMAGES = ["kaz-1", "kaz-2", "kaz-3", "kaz-4", "kaz-5", "kaz-6"];
const KAZ_AQUARELLE = true;   // passer à true quand les 4 images de kaz sont déposées dans public/jeux/coulee-de-lave/

/** Letchi précieux : un toutes les 3 à 5 minutes de jeu (temps cumulé sur tous les niveaux joués pendant la visite), 9 s pour l'attraper. */

/** Grondement du volcan : bruit grave synthétisé, sans fichier ni boucle, donc sans coupure. Il dure tant que le jeu est ouvert.
 *  Il survit d'un niveau à l'autre (arrêt retardé) et s'éteint seul quand le jeu se ferme. */
let grondement: { ctx: AudioContext; gain: GainNode; fin: () => void } | null = null; let arretGrondement: ReturnType<typeof setTimeout> | null = null;
function lancerGrondement(volume = 0.16) {
  if (arretGrondement) { clearTimeout(arretGrondement); arretGrondement = null; }
  if (grondement || typeof window === "undefined") { if (grondement) grondement.ctx.resume?.().catch(() => { /* rien */ }); return; }
  try {
    const AC = window.AudioContext || (window as any).webkitAudioContext; if (!AC) return;
    const ctx: AudioContext = new AC();
    // 8 s de bruit brun, raccordé en fondu à ses deux bouts pour qu'on n'entende pas le raccord
    const n = ctx.sampleRate * 8, buf = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); let v = 0; for (let i = 0; i < n; i++) { v = (v + (Math.random() * 2 - 1) * 0.04) / 1.02; d[i] = v * 3.2; }
      const f = Math.floor(ctx.sampleRate * 1.5); for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * k + d[n - f + i] * (1 - k); } }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.loopStart = 1.5; src.loopEnd = 8;
    const bas = ctx.createBiquadFilter(); bas.type = "lowpass"; bas.frequency.value = 170; bas.Q.value = 0.7;
    const gain = ctx.createGain(); gain.gain.value = 0;
    // houle lente : le grondement respire (volume et timbre) sans jamais s'arrêter
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = ctx.createGain(); lg.gain.value = volume * 0.35; lfo.connect(lg).connect(gain.gain);
    const lf2 = ctx.createOscillator(); lf2.frequency.value = 0.11; const lg2 = ctx.createGain(); lg2.gain.value = 60; lf2.connect(lg2).connect(bas.frequency);
    src.connect(bas).connect(gain).connect(ctx.destination); src.start(); lfo.start(); lf2.start();
    gain.gain.setTargetAtTime(volume, ctx.currentTime, 1.2);
    const fin = () => { try { gain.gain.setTargetAtTime(0, ctx.currentTime, 0.3); setTimeout(() => { try { src.stop(); lfo.stop(); lf2.stop(); ctx.close(); } catch { /* rien */ } }, 1200); } catch { /* rien */ } };
    grondement = { ctx, gain, fin };
  } catch { grondement = null; }
}
function eteindreGrondement(ms = 2500) { if (arretGrondement) clearTimeout(arretGrondement); arretGrondement = setTimeout(() => { arretGrondement = null; grondement?.fin(); grondement = null; }, ms); }
let tempsJeu = 0;
let prochainLt = 180 + Math.random() * 120;
const reglerLt = () => { tempsJeu = 0; prochainLt = 180 + Math.random() * 120; };
export const delaiLetchi = () => ({ tempsJeu, prochainLt });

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
  // ---- effets KwFX
  lampes = new Map<number, { eteindre: (ms?: number) => void }>();
  delta = 0; chaud = 0; intro = 0.7; introFait = false; erupT = 2.5; cendreT = 0.8; braiseT = 1; vapeurT = 0; bulleT = 0;
  kazImgs: (HTMLImageElement | null)[] = [];
  P: KwPerf | null = kwPerfPret(); pas: { avancer: (dt: number) => number } | null = null;   // KwFX Perf : pas de temps fixe
  lt: { x: number; t: number; vie: number } | null = null; ltPris = 0;
  ltPartie = Date.now() + "-" + Math.floor(Math.random() * 1e6);
  cacheFond: { cle: string; cv: HTMLCanvasElement } | null = null; cachePave: { cle: string; cv: HTMLCanvasElement } | null = null;
  // Planche animée du jaillissement (fabriquée par outils/unreal/planche.py, remplaçable par un rendu Unreal)
  private planches = new LecteurPlanches(); private jet: PlancheAnimee | null = null;
  // Mer KwFX (eauClaire) : un vrai plan d'eau (réfraction, reflets, écume) posé sous le dessin, qu'on perce à l'endroit de la mer.
  private essaisEau = 0; private eau: any = null; private eauDiv: HTMLDivElement | null = null;
  private eauEnCours = false; private eauWebGPU = false; private webgpuEchec = false; private mort = false; private tslEchec = false;
  private poserEau() {
    try {
      const K = (this.c.kw as any).d, cont: HTMLElement | undefined = (this.c.kw as any).conteneur;
      if (!cont || this.eau || this.eauEnCours) return;
      const voudraWebGPU = !this.webgpuEchec && webgpuActif();
      if (!voudraWebGPU && !K?.eauClaire) return;
      if (!this.eauDiv) {
        const div = document.createElement("div"); div.style.cssText = "position:absolute;pointer-events:none;overflow:hidden;border-radius:14px";
        cont.insertBefore(div, cont.firstChild); this.eauDiv = div; this.placerEau();
      }
      const div = this.eauDiv;
      if (voudraWebGPU && !this.tslEchec && tslActif()) {
        // Mer TSL (matériaux KwFX_TSL sur three.js WebGPU) : eau à profondeur réelle, langue de lave, vapeur. Au moindre échec : mer WebGPU brute.
        this.eauEnCours = true;
        creerMerTSL(div, { onPerte: () => { this.eau = null; this.eauWebGPU = false; this.tslEchec = true; this.essaisEau = 0; } }).then((m) => {
          this.eauEnCours = false;
          if (this.mort || this.eauDiv !== div) { m?.arreter(); return; }
          if (m) { this.eau = m; this.eauWebGPU = true; this.placerEau(); } else { this.tslEchec = true; this.poserEau(); }
        }).catch(() => { this.eauEnCours = false; this.tslEchec = true; });
        return;
      }
      if (voudraWebGPU) {
        // Mer WebGPU (compute shader pour les particules) ; si elle échoue ou se perd, on retombe sur la mer KwFX puis sur le dessin.
        this.eauEnCours = true;
        creerMerWebGPU(div, { vent: 0.95, onPerte: () => { this.eau = null; this.eauWebGPU = false; this.webgpuEchec = true; this.essaisEau = 0; } }).then((m) => {
          this.eauEnCours = false;
          if (this.mort || this.eauDiv !== div) { m?.arreter(); return; }
          if (m) { this.eau = m; this.eauWebGPU = true; this.placerEau(); } else { this.webgpuEchec = true; this.poserEau(); }
        }).catch(() => { this.eauEnCours = false; this.webgpuEchec = true; });
        return;
      }
      this.eau = K.eauClaire(div, { type: "mer", hauteur: "100%", arrondi: 14, poissons: false, rivage: false, profondeur: { min: 5, max: 16 }, echelle: 1, vent: 0.95, caustiques: 0.5, clarte: 0.95, turbidite: 0.05, inclinaison: 0.9, meteo: false });
      this.eau?.canvas && (this.eau.canvas.style.pointerEvents = "none");
    } catch { this.eau = null; this.eauEnCours = false; }
  }
  /** Colle le plan d'eau sur la bande de mer. */
  private placerEau() {
    if (!this.eauDiv) return; const { t, ox, oy } = this, s = this.eauDiv.style;
    s.left = ox - 10 + "px"; s.top = oy + this.h * t + 2 + "px"; s.width = this.w * t + 20 + "px"; s.height = this.hMer + 4 + "px";
  }
  private eauPrete() { try { return !!this.eau && this.eau.etat?.().webgl === true; } catch { return false; } }
  constructor(private c: Contexte, private niveau: number) {
    if ((c.kw as any).sons !== false) lancerGrondement();
    PlancheAnimee.charger("/jeux/unreal/lave-jaillissement").then((p) => { this.jet = p; });
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme";
    const [w, h] = TAILLES[niveau - 1];
    const g = generer(w, h, 1000 + niveau, 0.06 + 0.002 * niveau + (this.pb ? 0.03 : 0));
    this.w = g.w; this.h = g.h; this.sx = g.sx; this.ex = g.ex; this.cases = g.cases; this.par = g.par; this.ordre = g.ordre; this.cible = g.cible;
    this.limite = this.par + Math.ceil(this.par * 0.45) + 3;   // toujours atteignable : la solution du chemin coûte `par` tours
    for (const c of this.cases) { c.aff = 0; c.froid = 0; c.peur = 0; }
    // jamais de niveau déjà résolu au départ
    for (let k = 0; this.couler() && k < this.ordre.length; k++) { const c = this.cases[this.ordre[k]]; c.r = (c.r + 1) % 4; c.vis = c.r; }
    this.disposer(); this.poserEau(); this.couler(); this.hud();
    if (KAZ_AQUARELLE && typeof Image !== "undefined") this.kazImgs = KAZ_IMAGES.map((n) => { const im = new Image(); const r: { v: HTMLImageElement | null } = { v: null }; im.onload = () => { r.v = im; this.kazImgs[KAZ_IMAGES.indexOf(n)] = im; }; im.onerror = () => { /* pas de fichier : on dessine la kaz */ }; im.src = `/jeux/coulee-de-lave/${n}.webp`; return null; });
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
    const haut = m.h + 90, bas = m.b + (paysage ? 46 : 100);   // le bas garde la place du lien kwelafeproduction.com (jamais recouvert)
    const lat = Math.max(m.g, m.d) + 22;
    const dispL = this.L - lat * 2, dispH = Math.max(120, this.H - haut - bas);
    this.t = Math.max(24, Math.min(dispL / this.w, dispH / (this.h + 0.95), 96));
    const bloc = (this.h + 0.95) * this.t;
    this.ox = (this.L - this.t * this.w) / 2;
    this.oy = haut + Math.max(0, (dispH - bloc) / 2) + this.t * 0.5;
    this.hMer = this.t * 0.7;
    // bouton d'indice : en bas au centre en portrait, en bas à gauche en paysage (jamais collé au bord)
    this.aide.y = this.H - Math.max(m.b, 0) - (paysage ? 22 : 52) - this.aide.h;   // en portrait, au-dessus de la pastille du lien
    this.aide.x = paysage ? Math.max(m.g, 0) + 28 : (this.L - this.aide.w) / 2;
  }
  redim(L: number, H: number) { this.L = L; this.H = H; this.disposer(); this.placerEau(); }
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
  nbAllumes() { let n = 0; for (const c of this.cases) if (c.lave > 0) n++; return n; }
  /** Première case du chemin qui n'est pas encore dans le bon sens. */
  prochaineAide() {
    for (const k of this.ordre) {
      const c = this.cases[k], mod = c.t === "I" ? 2 : 4;
      if (((c.r - this.cible[k]) % mod + mod) % mod !== 0) return k;
    }
    return -1;
  }
  centre(k: number) { return { x: this.ox + ((k % this.w) + 0.5) * this.t, y: this.oy + (Math.floor(k / this.w) + 0.5) * this.t }; }
  /** La bouche du volcan : petit cône au-dessus de la case de départ. */
  bouche() { const s = Math.min(this.t, 84); return { x: this.ox + (this.sx + 0.5) * this.t, y: this.oy - 2 - s * 0.5, s }; }
  /** Direction (0 nord, 1 est, 2 sud, 3 ouest) d'où arrive la lave dans une case, ou -1 si elle n'y coule pas. */
  entree(k: number) {
    const c = this.cases[k]; if (c.lave <= 0) return -1;
    const p = c.pere ?? -1; if (p < 0) return k === this.sx ? 0 : -1;
    const dx = (p % this.w) - (k % this.w), dy = Math.floor(p / this.w) - Math.floor(k / this.w);
    return dy < 0 ? 0 : dx > 0 ? 1 : dy > 0 ? 2 : 3;
  }
  /** Une case kaz est-elle frôlée par la lave (une case voisine allumée et ouverte vers elle) ? */
  frolee(k: number) {
    const x = k % this.w, y = Math.floor(k / this.w);
    for (let d = 0; d < 4; d++) {
      const nx = x + (d === 1 ? 1 : d === 3 ? -1 : 0), ny = y + (d === 2 ? 1 : d === 0 ? -1 : 0);
      if (nx < 0 || ny < 0 || nx >= this.w || ny >= this.h) continue;
      const n = this.cases[ny * this.w + nx];
      if (n.t !== "V" && n.lave > 0 && ouvert(n, (d + 2) % 4)) return true;
    }
    return false;
  }
  down(x: number, y: number) {
    if (this.fini || this.gagne || this.perdu) return;
    if (this.lt && Math.hypot(x - this.lt.x, y - this.ltY()) < 48) { this.casserLetchi(); return; }
    if (!this.pb && dans(x, y, this.aide)) {
      this.aide.appui = 1; this.c.sons.clic();
      const k = this.prochaineAide(); if (k >= 0) { this.indice = { k, t: 2.6 }; this.indices++; this.c.kw.ev("clic"); }
      return;
    }
    const i = Math.floor((x - this.ox) / this.t), j = Math.floor((y - this.oy) / this.t);
    if (i < 0 || j < 0 || i >= this.w || j >= this.h) return;
    const c = this.cases[j * this.w + i];
    if (c.t === "V") { this.c.sons.tic(); c.sec = 0.35; return; }   // la kaz tremble, sans bruit désagréable
    const avant = this.nbAllumes();
    c.r = (c.r + 1) % 4; this.tours++; this.c.sons.clic();
    const p = this.centre(j * this.w + i); this.c.kw.ev("clic", p.x, p.y);
    if (this.indice && this.indice.k === j * this.w + i) this.indice = null;
    if (this.couler()) this.gagne = true;   // la fête commence quand la lave arrive vraiment à la mer
    else if (this.pb && this.tours >= this.limite) { this.perdu = true; this.attente = 1.5; this.c.kw.ev("erreur"); this.c.fx.secouer(0.15); }
    this.reaction(avant, this.nbAllumes(), p.x, p.y);
    this.hud();
  }
  /** La coulée avance ou recule : KwFX décide de la fête (plus la coulée gagne de cases d'un coup, plus c'est impressionnant). */
  reaction(avant: number, apres: number, x: number, y: number) {
    const gain = apres - avant, kw = this.c.kw;
    if (gain >= 8) { kw.comboMax(x, y, "FIOUu !!!"); this.c.fx.secouer(0.12); }
    else if (gain >= 5) { kw.ev("bonne", x, y); kw.onoma("FIOUu !", x, y - this.t * 0.6, 0.6); }
    else if (gain >= 2) { const r = kw.ev("bonne", x, y); if (r.m >= 2) this.c.fx.texte(`x${r.m}`, x, y - this.t * 0.55, "#ffd27a", 22); }
    else if (gain === 1) { const r = kw.ev("bonne", x, y); if (r.m >= 3) this.c.fx.texte(`x${r.m}`, x, y - this.t * 0.55, "#ffd27a", 20); }   // chaque case gagnée compte dans la série
    else if (gain <= -3) { kw.joue("fumee", x, y, { intensite: 0.5 }); }   // la lave se fige : un petit nuage de fumée, sans reproche
  }
  up() { this.aide.appui = 0; }
  /** Une case vient de s'allumer : étincelle, note qui monte le long de la coulée, lumière orange qui éclaire le décor. */
  allumer(k: number, c: Case) {
    const { x, y } = this.centre(k);
    this.c.fx.gerbe(x, y, "#ffb347", 3, 110, 0, 200);
    this.allumes++;
    if (this.allumes % 3 === 0) this.c.kw.ev("bonne", x, y);   // la coulée qui s'étire est une série : une réussite sur trois compte pour KwFX
    if (this.temps - this.dernierSon > 0.04) { this.dernierSon = this.temps; this.c.sons.pop(Math.min(Math.max(0, c.lave - 1), 8)); }
    if (!this.lampes.has(k) && this.lampes.size < 9) { const l = this.c.kw.lampe(x, y, { couleur: "#FF5A14", rayon: this.t * 2.2, force: 0.5, scintille: 0.3 }); if (l) this.lampes.set(k, l); }
  }
  eteindreLampes(ms = 400) { for (const l of this.lampes.values()) { try { l.eteindre(ms); } catch { /* rien */ } } this.lampes.clear(); }
  detruire() { this.mort = true; this.eteindreLampes(200); eteindreGrondement(); try { this.eau?.arreter?.(); } catch { /* rien */ } this.eauDiv?.remove(); this.eau = null; this.eauDiv = null; }
  /** Début de niveau : le volcan gronde, le chapitre s'affiche, la coulée du chapitre suivant balaie l'écran. */
  debutEffets() {
    const kw = this.c.kw, ch = chapitreDe(this.niveau), prem = this.niveau === CHAPITRES[ch].de, b = this.bouche();
    kw.joue("lavePei", b.x, b.y, { intensite: 0.9 }); kw.son("volcan");
    this.planches.jouer(this.jet, this.temps, b.x, b.y - 70, 190, { melange: "add" });
    if (prem) { kw.banniere(`Chapitre ${ch + 1} · ${CHAPITRES[ch].nom}`, 0.7); if (this.niveau > 1) kw.transition("lave"); }
  }
  maj(dt: number) {
    if (!this.eau && this.essaisEau < 120) { this.essaisEau++; this.poserEau(); }   // KwFX se charge parfois après le début du niveau : on réessaie
    if (!this.P) this.P = kwPerfPret();
    if (this.P && !this.pas) this.pas = this.P.pasFixe({ pas: 1 / 60, maxPas: 6, maj: (d) => this.avance(d) });
    if (this.pas) this.pas.avancer(dt); else this.avance(dt);
  }
  /** Ordonnée du letchi précieux : dans le ciel, entre la barre du haut et le plateau, qui flotte doucement. */
  ltY() { const m = this.marge.h; return Math.min(this.oy - 20, Math.max(m + 82, this.oy - 50)) + Math.sin((this.lt?.t ?? 0) * 2.4) * 6; }
  /** Fait apparaître le letchi précieux, loin du cône du volcan. */
  lancerLetchi() {
    const b = this.bouche(), W = this.w * this.t;
    let x = this.ox + W * (0.1 + this.c.rnd() * 0.8);
    if (Math.abs(x - b.x) < b.s * 0.9) x = b.x < this.L / 2 ? Math.min(this.ox + W * 0.92, b.x + b.s * 1.1) : Math.max(this.ox + W * 0.08, b.x - b.s * 1.1);
    this.lt = { x, t: 0, vie: 9 };
    this.c.kw.joue("poussiereOr", x, this.ltY(), { intensite: 0.7 }); this.c.kw.banniere("Un letchi précieux !", 0.9);
  }
  /** Le letchi précieux est touché : il se brise et ses éclats s'envolent vers le total de letchis. */
  casserLetchi() {
    const l = this.lt; if (!l) return;
    const x = l.x, y = this.ltY(); this.lt = null; this.ltPris++; reglerLt();
    this.c.kw.ev("letchi", x, y, { n: 1 });
    this.c.kw.joue("poussiereOr", x, y, { intensite: 1 }); this.c.kw.eclat(x, y, "#FF7AA8", 140, 520);
    this.c.kw.banniere("Letchi précieux !", 1);
    this.c.fx.gerbe(x, y, "#ff8ab4", 26, 300, 1); this.c.fx.etoiles(x, y, 18); this.c.fx.secouer(0.2);
    this.c.sons.piece();
  }
  avance(dt: number) {
    this.temps += dt;
    if (this.introFait && !this.fini && !this.gagne && !this.perdu) {
      if (this.lt) {
        this.lt.t += dt; this.lt.vie -= dt;
        if (Math.random() < dt * 14) this.c.kw.eclat(this.lt.x, this.ltY(), "#FF9CC0", 30, 120);
        if (this.lt.vie <= 0) { this.c.kw.joue("poussiereOr", this.lt.x, this.ltY(), { intensite: 0.4 }); this.lt = null; reglerLt(); }
      } else if (this.ltPris < 3) { tempsJeu += dt; if (tempsJeu >= prochainLt) this.lancerLetchi(); }
    }
    this.aide.appui = Math.max(0, this.aide.appui - dt * 6);
    if (this.indice) { this.indice.t -= dt; if (this.indice.t <= 0) this.indice = null; }
    if (!this.introFait) { this.intro -= dt; if (this.intro <= 0 && this.c.kw.d) { this.introFait = true; this.debutEffets(); } else if (this.intro < -8) this.introFait = true; }
    let allumees = 0;
    for (let k = 0; k < this.cases.length; k++) {
      const c = this.cases[k];
      let d = c.r - c.vis; if (d < -2) d += 4; if (d > 2) d -= 4; c.vis += d * Math.min(1, dt * 14);
      if (c.sec) c.sec = Math.max(0, c.sec - dt);
      if (c.t === "V") { c.peur = borne((c.peur ?? 0) + (this.frolee(k) ? dt * 4 : -dt * 3), 0, 1); continue; }
      // la lave avance d'une case à l'autre (environ 6 cases par seconde) et recule vite si on la coupe
      const avant = c.aff ?? 0; let a = avant;
      if (c.lave > 0) { const p = c.pere ?? -1; if (p < 0 || (this.cases[p].aff ?? 0) >= 0.55) a = Math.min(1, a + dt * 9); }
      else a = Math.max(0, a - dt * 12);
      c.aff = a;
      if (a > 0.3 && c.lave > 0) allumees++;
      // la lave coupée se fige : une traînée rouge qui refroidit lentement
      if (c.lave <= 0 && avant > 0.3 && a < avant) c.froid = 1;
      else if ((c.froid ?? 0) > 0) c.froid = Math.max(0, (c.froid ?? 0) - dt * 0.45);
      if (avant < 0.5 && a >= 0.5 && c.lave > 0) this.allumer(k, c);
      if (c.lave <= 0 && this.lampes.has(k)) { try { this.lampes.get(k)!.eteindre(350); } catch { /* rien */ } this.lampes.delete(k); }
      // bulles qui éclatent à la surface de la lave
      if (a > 0.9 && Math.random() < dt * 0.7) { const p = this.centre(k); this.c.fx.gerbe(p.x + (Math.random() - 0.5) * this.t * 0.3, p.y + (Math.random() - 0.5) * this.t * 0.3, "#ffd27a", 2, 46, 2, -40); }
    }
    this.chaud += (allumees / Math.max(1, this.ordre.length) - this.chaud) * Math.min(1, dt * 3);
    // le volcan vit : jets de lave, cendres, braises qui montent des canaux
    const b = this.bouche(), kw = this.c.kw;
    if (this.introFait && !this.fini) {
      this.erupT -= dt; if (this.erupT <= 0) { this.erupT = 2.6 + Math.random() * 2.4; if (this.jet && Math.random() < 0.5) this.planches.jouer(this.jet, this.temps, b.x, b.y - 60, 130 + 60 * this.chaud, { melange: "add", alpha: 0.9 }); kw.joue(Math.random() < 0.35 ? "bombePei" : "lavePei", b.x, b.y, { intensite: 0.3 + 0.5 * this.chaud }); }
      this.cendreT -= dt; if (this.cendreT <= 0) { this.cendreT = this.pb ? 1.1 : 1.8; kw.joue("cendresPei", undefined, undefined, { intensite: this.pb ? 0.8 : 0.5 }); }
      this.braiseT -= dt;
      if (this.braiseT <= 0 && allumees > 0) {
        this.braiseT = 0.9; const lits = this.cases.map((c, k) => (c.lave > 0 && (c.aff ?? 0) > 0.8 ? k : -1)).filter((k) => k >= 0);
        if (lits.length) { const p = this.centre(lits[Math.floor(Math.random() * lits.length)]); kw.joue("braisesPei", p.x, p.y, { intensite: 0.4 }); }
      }
    }
    if (!this.gagne && !this.perdu) {
      const bas = this.cases.slice((this.h - 1) * this.w).some((c) => c.lave > 0 && (c.aff ?? 0) >= 0.9);
      if (this.presque && bas && this.tours > 0 && !this.presqueDit) { this.presqueDit = true; this.c.kw.ev("presque"); }
      if (!this.presque) this.presqueDit = false;
    }
    const mer = this.cases[(this.h - 1) * this.w + this.ex];
    const mx = this.ox + (this.ex + 0.5) * this.t, my = this.oy + this.h * this.t + this.hMer;
    if (this.gagne && !this.celebre && (mer.aff ?? 0) >= 0.9) {
      this.celebre = true; this.attente = 2.2; this.c.sons.bon();
      this.c.fx.gerbe(mx, my, "#6ac8ff", 30, 260, 1);
      kw.joue("mareePei", mx, my, { intensite: 0.9 });
      kw.joue("vapeurPei", mx, my, { intensite: 1 });   // le grand panache blanc de la lave qui entre dans l'océan
      kw.onoma("PSSSSS !", mx, my - this.t * 0.9, 0.5); kw.son("bulles"); kw.son("volcan");
      const lm = kw.lampe(mx, my, { couleur: "#FF5A14", rayon: this.t * 3, force: 0.55, scintille: 0.3 }); if (lm) { try { lm.eteindre(1800); } catch { /* rien */ } }
      kw.banniere("La lave rejoint la mer !", 0.7);
      try { const ex0 = this.ox - 10, ey0 = this.oy + this.h * this.t + 2; this.eau?.goutte?.(mx - ex0, my - ey0 + this.hMer * 0.2, 1); this.eau?.goutte?.(mx - ex0 - this.t * 0.3, my - ey0 + this.hMer * 0.4, 0.6); } catch { /* rien */ }   // la lave tombe dans l'eau : ronds à la surface
      this.c.fx.secouer(0.15);
    }
    if (this.celebre) {
      this.delta = Math.min(1, this.delta + dt * 0.6);   // la plateforme de roche neuve grandit dans l'eau
      this.vapeurT -= dt; if (this.vapeurT <= 0 && !this.fini) { this.vapeurT = 0.6; kw.joue("vapeurPei", mx, my, { intensite: 0.7 }); }
    }
    if (this.perdu && !this.fini) {
      this.attente -= dt;
      if (this.attente <= 0) {
        this.fini = true; this.eteindreLampes(600);
        const nb = this.cases.filter((c) => c.lave > 0).length;
        const lignes = [nb > 1 ? `Plus de tours, mais la lave a coulé sur ${nb} cases.` : "Plus de tours, mais la lave n'a pas encore trouvé son chemin.", "Chaque essai t'apprend où la lave aime passer. On retente ?"];
        this.c.fin({ gagne: false, score: 0, etoiles: 0, lignes, extra: { ltPartie: this.ltPartie, ltPrecieux: Math.min(3, this.ltPris) } });
      }
    }
    if (this.celebre && !this.fini) {
      this.attente -= dt;
      if (this.attente <= 0) {
        this.fini = true; this.eteindreLampes(1800);
        const { s3, s2 } = this.seuils();
        let e = this.tours <= s3 ? 3 : this.tours <= s2 ? 2 : 1;
        if (this.indices > 0) e = Math.min(e, 2);
        const lignes = [e === 3 ? "Parfait, la lave file droit !" : this.indices > 0 && this.tours <= s3 ? "Bravo ! Sans indice, c'étaient 3 étoiles." : e === 2 ? `Encore ${pluriel(this.tours - s3)} de moins et c'étaient 3 étoiles !` : `Encore ${pluriel(this.tours - s2)} de moins pour gagner 2 étoiles.`];
        const kaz = this.cases.reduce((n, c, k) => n + (c.t === "V" && this.frolee(k) ? 1 : 0), 0);
        if (this.ltPris) lignes.push(`💎 ${this.ltPris} letchi${this.ltPris > 1 ? "s" : ""} précieux brisé${this.ltPris > 1 ? "s" : ""}`);
        if (kaz > 0) lignes.push(kaz === 1 ? "Une kaz a eu chaud, mais elle est saine et sauve." : `${kaz} kaz ont eu chaud, mais elles sont saines et sauves.`);
        if (this.niveau === niveauDuJour() && !jourFait()) { const s = validerJour(); lignes.push(`Tableau du jour réussi : ${s} jour${s > 1 ? "s" : ""} de suite !`); }
        const page = ouvrirPage(this.niveau);
        const fait = SAVOIRS[page >= 0 ? page : savoirDuChapitre(this.niveau)];
        if (page >= 0) lignes.push(`Nouvelle page dans ton album Lé vré ! (${save.album.length}/${SAVOIRS.length})`);
        // le jingle de victoire et les confettis sont joués par le moteur à la fin de la partie
        this.c.fin({ gagne: true, score: Math.max(10, 1000 - this.tours * 20), etoiles: e, lignes, extra: { ltPartie: this.ltPartie, ltPrecieux: Math.min(3, this.ltPris) }, savoir: { titre: "Lé vré ! " + fait.titre, texte: fait.texte } });
      }
    }
  }
  // ---------------------------------------------------------------- dessin
  /** Fond aquarelle du volcan et de la mer, calé sur l'écran puis gardé en mémoire (une seule image dessinée par image). */
  fond(ctx: CanvasRenderingContext2D, ratio: number) {
    const im = this.c.img(FOND), pret = !!im && im.complete && im.naturalWidth > 0, cle = `${this.L}x${this.H}x${ratio}${pret ? "i" : "g"}`;
    if (this.cacheFond?.cle !== cle) {
      const cv = document.createElement("canvas"); cv.width = Math.round(this.L * ratio); cv.height = Math.round(this.H * ratio);
      const g = cv.getContext("2d")!; g.scale(ratio, ratio); const { L, H } = this;
      if (!pret) { const d = g.createLinearGradient(0, 0, 0, H); d.addColorStop(0, "#0e1a3c"); d.addColorStop(0.7, "#3a2a5a"); d.addColorStop(1, "#7a3a2a"); g.fillStyle = d; g.fillRect(0, 0, L, H); }
      else {
        const IW = im!.naturalWidth, IH = im!.naturalHeight;
        if (L / H < IW / IH) {   // portrait : l'image couvre l'écran, le volcan reste visible à gauche
          const s = H / IH, w = IW * s, ox = Math.min(0, Math.max(L - w, L * 0.3 - IW * 0.3 * s));
          g.drawImage(im!, ox, 0, w, H);
        } else {   // paysage ou tablette : ciel du milieu étiré, bande du volcan en haut, bande de la mer en bas, fondues l'une dans l'autre
          g.drawImage(im!, 0, IH * 0.25, IW, IH * 0.5, 0, 0, L, H);
          const s = L / IW * 1.3, w = IW * s, ox = Math.min(0, Math.max(L - w, L * 0.12 - IW * 0.3 * s));
          const bande = (sy: number, sh: number, y: number, haut: boolean) => {
            const hh = sh * s, t = document.createElement("canvas"); t.width = Math.round(L * ratio); t.height = Math.max(1, Math.round(hh * ratio));
            const q = t.getContext("2d")!; q.scale(ratio, ratio); q.drawImage(im!, 0, sy, IW, sh, ox, 0, w, hh);
            q.globalCompositeOperation = "destination-out";
            const f = q.createLinearGradient(0, haut ? hh * 0.5 : hh * 0.5, 0, haut ? hh : 0); f.addColorStop(0, "rgba(0,0,0,0)"); f.addColorStop(1, "rgba(0,0,0,1)");
            q.fillStyle = f; q.fillRect(0, 0, L, hh);
            g.drawImage(t, 0, 0, t.width, t.height, 0, y, L, hh);
          };
          bande(IH * 0.8, IH * 0.2, H - IH * 0.2 * s, false);
          bande(0, IH * 0.14, 0, true);
        }
      }
      const v = g.createRadialGradient(this.L / 2, this.H / 2, Math.min(this.L, this.H) * 0.4, this.L / 2, this.H / 2, Math.max(this.L, this.H) * 0.8);
      v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.3)"); g.fillStyle = v; g.fillRect(0, 0, this.L, this.H);
      this.cacheFond = { cle, cv };
    }
    ctx.drawImage(this.cacheFond.cv, 0, 0, this.L, this.H);
  }
  /** Plateau de basalte (cadre + cases) dessiné une fois : grain de roche, vires claires, petits massifs de verdure sous les kaz. */
  pavage(ctx: CanvasRenderingContext2D, ratio: number) {
    const { t, ox, oy } = this, W = this.w * t, Hh = this.h * t;
    const cle = `${this.L}x${this.H}x${ratio}|${this.w}x${this.h}|${Math.round(t)}|${Math.round(ox)}|${Math.round(oy)}|${this.niveau}`;
    if (this.cachePave?.cle !== cle) {
      const cv = document.createElement("canvas"); cv.width = Math.round(this.L * ratio); cv.height = Math.round(this.H * ratio);
      const g = cv.getContext("2d")!; g.scale(ratio, ratio);
      panneau(g, ox - 10, oy - 10, W + 20, Hh + 20, "rgba(22,14,13,0.9)", 16);
      this.cases.forEach((c, k) => {
        const x = ox + (k % this.w) * t, y = oy + Math.floor(k / this.w) * t, i = k % this.w, j = Math.floor(k / this.w), r = Math.min(10, t * 0.16), n = bruit(k, 3);
        if (c.t === "V") {
          g.fillStyle = "#3d6a33"; arrondi(g, x + 2, y + 2, t - 4, t - 4, r); g.fill();
          g.strokeStyle = "#5f9a46"; g.lineWidth = Math.max(1, t * 0.025); g.lineCap = "round";
          for (let q = 0; q < 14; q++) { const bx = x + t * (0.12 + 0.76 * bruit(k, q)), by = y + t * (0.5 + 0.42 * bruit(q, k)); g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + (bruit(q, 9) - 0.5) * t * 0.08, by - t * (0.06 + 0.07 * bruit(k, q + 5))); g.stroke(); }
          g.fillStyle = bruit(k, 8) > 0.5 ? "#ffd23f" : "#ff6a8a"; for (let q = 0; q < 3; q++) { g.beginPath(); g.arc(x + t * (0.15 + 0.7 * bruit(k, q + 20)), y + t * (0.62 + 0.3 * bruit(q + 4, k)), Math.max(1.4, t * 0.03), 0, 7); g.fill(); }
          return;
        }
        const base = (i + j) % 2 ? [74, 58, 53] : [64, 50, 46], dv = Math.round((n - 0.5) * 12);
        g.fillStyle = `rgb(${base[0] + dv},${base[1] + dv},${base[2] + dv})`; arrondi(g, x + 2, y + 2, t - 4, t - 4, r); g.fill();
        g.save(); arrondi(g, x + 2, y + 2, t - 4, t - 4, r); g.clip();
        for (let q = 0; q < 9; q++) { g.fillStyle = bruit(k, q + 40) > 0.5 ? "rgba(255,230,210,0.07)" : "rgba(0,0,0,0.22)"; g.beginPath(); g.arc(x + t * bruit(k, q + 60), y + t * bruit(q, k + 80), t * (0.015 + 0.04 * bruit(k, q + 100)), 0, 7); g.fill(); }
        const hl = g.createLinearGradient(x, y, x + t, y + t); hl.addColorStop(0, "rgba(255,210,170,0.10)"); hl.addColorStop(0.5, "rgba(255,210,170,0)"); hl.addColorStop(1, "rgba(0,0,0,0.18)"); g.fillStyle = hl; g.fillRect(x, y, t, t);
        g.restore();
      });
      this.cachePave = { cle, cv };
    }
    ctx.drawImage(this.cachePave.cv, 0, 0, this.L, this.H);
  }
  /** Le ciel vit : étoiles qui scintillent, nuages qui dérivent et panache de cendres qui monte du cratère. */
  cielVivant(ctx: CanvasRenderingContext2D) {
    const { L, temps: T, t } = this, b = this.bouche(), haut = Math.max(this.oy, this.H * 0.55);
    ctx.save();
    {   // reflet du cratère sur le ciel et la fumée : il respire (3 s), les braises d'en bas l'éclairent par vagues
      const r = Math.max(L, this.H) * 0.62, res = 0.5 + 0.5 * Math.sin(T * 2.1) * (0.6 + 0.4 * Math.sin(T * 0.9));
      const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, r); g.addColorStop(0, `rgba(255,120,40,${0.1 + 0.2 * res})`); g.addColorStop(0.5, `rgba(200,70,50,${0.04 + 0.1 * res})`); g.addColorStop(1, "rgba(120,40,60,0)");
      ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = g; ctx.fillRect(0, 0, L, this.H); ctx.globalCompositeOperation = "source-over";
    }
    for (let i = 0; i < 40; i++) {   // étoiles : position fixe, éclat qui varie
      const x = bruit(i, 11) * L, y = bruit(i, 12) * Math.max(30, haut * 0.9), a = 0.25 + 0.6 * (0.5 + 0.5 * Math.sin(T * (1.2 + bruit(i, 13) * 2.4) + i * 2.1));
      ctx.fillStyle = `rgba(255,248,225,${a})`; ctx.beginPath(); ctx.arc(x, y, 0.8 + bruit(i, 14) * 1.3, 0, 7); ctx.fill();
    }
    for (let i = 0; i < 4; i++) {   // nuages : bandes molles qui traversent l'écran, de nuit à peine éclairées par la lave
      const w = L * (0.35 + 0.15 * bruit(i, 21)), x = ((T * (6 + i * 3) + bruit(i, 22) * (L + w * 2)) % (L + w * 2)) - w, y = 20 + bruit(i, 23) * Math.max(40, haut * 0.7);
      const g = ctx.createRadialGradient(x + w / 2, y, 0, x + w / 2, y, w / 2); g.addColorStop(0, "rgba(190,160,200,0.62)"); g.addColorStop(1, "rgba(120,100,130,0)");
      ctx.fillStyle = g; ctx.save(); ctx.translate(x + w / 2, y); ctx.scale(1, 0.22); ctx.translate(-(x + w / 2), -y); ctx.fillRect(x, y - w / 2, w, w); ctx.restore();
    }
    for (let i = 0; i < 9; i++) {   // panache : bouffées sombres qui montent, grossissent et s'éteignent (cycle de 5 s), poussées par l'alizé
      const u = ((T / 5 + i / 9) % 1), r = t * (0.12 + 0.5 * u), px = b.x + u * t * 0.9 + Math.sin(T * 0.7 + i) * t * 0.08, py = b.y - u * t * 2.4;
      const g = ctx.createRadialGradient(px, py, 0, px, py, r); const al = 0.8 * Math.sin(Math.PI * u) ** 0.8;
      g.addColorStop(0, `rgba(${Math.round(150 + 90 * (1 - u))},${Math.round(110 + 40 * (1 - u))},105,${al})`); g.addColorStop(1, "rgba(60,45,50,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
  kaz(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, k = 0) {
    const im = this.kazImgs[k % KAZ_IMAGES.length];
    if (im && im.complete && im.naturalWidth > 0) {   // vraie kaz créole (varangue, lambrequins, tôle) : posée sur le bas de la case, elle tient dans sa largeur
      const r = im.naturalWidth / im.naturalHeight, w = Math.min(s * 1.1, this.t * 0.9 * r), h = w / r, bas = y + this.t * 0.4;
      ctx.save(); ctx.fillStyle = "rgba(20,12,10,0.28)"; ctx.beginPath(); ctx.ellipse(x, bas - 1, w * 0.46, Math.max(2, h * 0.06), 0, 0, 7); ctx.fill(); ctx.restore();
      ctx.drawImage(im, x - w / 2, bas - h, w, h); return;
    }
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = "#f2d78a"; ctx.fillRect(-0.34 * s, -0.04 * s, 0.68 * s, 0.34 * s);
    ctx.fillStyle = "#c8362a"; ctx.beginPath(); ctx.moveTo(-0.44 * s, -0.02 * s); ctx.lineTo(0, -0.36 * s); ctx.lineTo(0.44 * s, -0.02 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff"; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(-0.39 * s + i * 0.13 * s, -0.01 * s, 0.035 * s, 0, Math.PI); ctx.fill(); }
    ctx.fillStyle = "#3a6ea5"; ctx.fillRect(-0.27 * s, 0.05 * s, 0.14 * s, 0.14 * s); ctx.fillRect(0.13 * s, 0.05 * s, 0.14 * s, 0.14 * s);
    ctx.fillStyle = "#7a4a2a"; ctx.fillRect(-0.06 * s, 0.07 * s, 0.12 * s, 0.23 * s);
    ctx.restore();
  }
  /** Petit cône éruptif au-dessus de la case de départ : scories sombres, cratère incandescent, halo qui respire. */
  cone(ctx: CanvasRenderingContext2D) {
    const b = this.bouche(), s = b.s, base = this.oy - 2, vif = this.cases[this.sx].aff ?? 0, souffle = 0.8 + 0.2 * Math.sin(this.temps * 3.1) + 0.12 * Math.sin(this.temps * 7.3);
    ctx.save();
    const halo = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, s * 1.5); halo.addColorStop(0, `rgba(255,150,50,${0.55 * souffle})`); halo.addColorStop(1, "rgba(255,90,20,0)");
    ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = halo; ctx.fillRect(b.x - s * 1.5, b.y - s * 1.5, s * 3, s * 3); ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#2c1f1d"; ctx.beginPath(); ctx.moveTo(b.x - s * 0.66, base); ctx.quadraticCurveTo(b.x - s * 0.3, base - s * 0.24, b.x - s * 0.17, b.y); ctx.lineTo(b.x + s * 0.17, b.y); ctx.quadraticCurveTo(b.x + s * 0.3, base - s * 0.24, b.x + s * 0.66, base); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#4a3731"; ctx.beginPath(); ctx.moveTo(b.x - s * 0.66, base); ctx.quadraticCurveTo(b.x - s * 0.3, base - s * 0.24, b.x - s * 0.17, b.y); ctx.lineTo(b.x - s * 0.02, b.y); ctx.quadraticCurveTo(b.x - s * 0.2, base - s * 0.22, b.x - s * 0.38, base); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 6; i++) { ctx.fillStyle = `rgba(255,${120 + 60 * bruit(i, 1)},40,${0.35 * souffle})`; ctx.beginPath(); ctx.arc(b.x + (bruit(i, 2) - 0.5) * s * 0.7, base - s * (0.06 + 0.3 * bruit(i, 3)), Math.max(1.2, s * 0.025), 0, 7); ctx.fill(); }
    ctx.fillStyle = `rgb(255,${Math.round(150 + 70 * vif * souffle)},50)`; ctx.beginPath(); ctx.ellipse(b.x, b.y, s * 0.19, s * 0.055, 0, 0, 7); ctx.fill();
    ctx.fillStyle = `rgba(255,236,160,${0.55 + 0.3 * souffle})`; ctx.beginPath(); ctx.ellipse(b.x, b.y, s * 0.1, s * 0.028, 0, 0, 7); ctx.fill();
    if (vif > 0.01) { ctx.fillStyle = `rgba(255,150,40,${vif})`; ctx.fillRect(b.x - this.t * 0.13, base - this.t * 0.04, this.t * 0.26, this.t * 0.1); }
    ctx.restore();
  }
  /** La mer : vagues, reflet orange à l'arrivée de la lave, et la plateforme de roche neuve qui grandit dans l'eau. */
  mer(ctx: CanvasRenderingContext2D) {
    const { t, ox, oy } = this, W = this.w * t, Hh = this.h * t;
    const lueur = this.presqueDit ? 0.5 + 0.5 * Math.sin(this.temps * 8) : 0;
    const my = oy + Hh + 2, mh = this.hMer + 4, ex = ox + (this.ex + 0.5) * t;
    const kwEau = this.eauPrete();
    if (kwEau) { ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = "#000"; arrondi(ctx, ox - 10, my, W + 20, mh, Math.min(14, mh / 2)); ctx.fill(); ctx.restore(); }   // la vraie eau KwFX se voit à travers
    else {
      const gm = ctx.createLinearGradient(0, my, 0, my + mh);
      gm.addColorStop(0, `rgba(${Math.round(40 + 60 * lueur)},${Math.round(130 + 40 * lueur)},${Math.round(190 + 20 * lueur)},0.92)`); gm.addColorStop(1, "rgba(11,79,134,0.92)");
      ctx.fillStyle = gm; arrondi(ctx, ox - 10, my, W + 20, mh, Math.min(14, mh / 2)); ctx.fill();
    }
    ctx.save(); arrondi(ctx, ox - 10, my, W + 20, mh, Math.min(14, mh / 2)); ctx.clip();
    ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = Math.max(1.5, t * 0.04);
    for (let r = 0; r < (kwEau ? 0 : 2); r++) { ctx.beginPath(); for (let x = ox - 10; x <= ox + W + 10; x += 8) { const yy = my + mh * (0.35 + r * 0.32) + Math.sin(x * 0.06 + this.temps * 2 + r) * mh * 0.08; if (x === ox - 10) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); } ctx.stroke(); }
    const fin = this.cases[(this.h - 1) * this.w + this.ex], arrive = this.celebre ? 1 : (fin.aff ?? 0) * (fin.lave > 0 ? 0.6 : 0);
    try { this.eau?.lave?.(ex - (ox - 10), mh * 0.12, this.eauWebGPU ? arrive : 0); } catch { /* rien */ }   // la mer WebGPU s'éclaire et fait jaillir bulles et braises
    const gb = ctx.createRadialGradient(ex, my, 0, ex, my, t * (1.1 + this.delta * 0.6)); gb.addColorStop(0, arrive > 0.01 ? `rgba(255,150,60,${0.65 * arrive})` : "rgba(255,255,255,0.4)"); gb.addColorStop(1, "rgba(255,255,255,0)"); ctx.fillStyle = gb; ctx.fillRect(ex - t * 1.6, my, t * 3.2, mh);
    if (this.delta > 0.01) {   // plateforme de lave refroidie : roche noire bordée d'un liseré qui rougeoie puis s'éteint
      const rx = t * 0.62 * this.delta, ry = mh * 0.62 * this.delta, cy = my + mh * 0.3;
      ctx.beginPath(); for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2, rr = 1 + 0.16 * Math.sin(a * 5 + 1) + 0.1 * Math.sin(a * 9); const px = ex + Math.cos(a) * rx * rr, py = cy + Math.sin(a) * ry * rr; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
      ctx.closePath(); ctx.fillStyle = "#1b1311"; ctx.fill();
      ctx.strokeStyle = `rgba(255,${Math.round(90 + 60 * Math.sin(this.temps * 5))},30,${Math.max(0.15, 0.9 - this.delta * 0.6)})`; ctx.lineWidth = Math.max(1.5, t * 0.04); ctx.stroke();
    }
    ctx.restore();
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { t, ox, oy } = this, W = this.w * t, Hh = this.h * t, ratio = Math.max(1, ctx.getTransform().a || 1);
    const pulse = 0.75 + 0.25 * Math.sin(this.temps * 5);
    this.fond(ctx, ratio);
    this.cielVivant(ctx);
    this.mer(ctx);
    // plateau de basalte, avec un liseré qui rougeoie quand la coulée avance
    this.pavage(ctx, ratio);
    if (this.chaud > 0.02) { ctx.save(); ctx.strokeStyle = `rgba(255,${Math.round(110 + 50 * pulse)},40,${Math.min(0.75, this.chaud * 1.6)})`; ctx.lineWidth = 2.5; arrondi(ctx, ox - 10, oy - 10, W + 20, Hh + 20, 16); ctx.stroke(); ctx.restore(); }
    this.cases.forEach((c, k) => {
      const x = ox + (k % this.w) * t, y = oy + Math.floor(k / this.w) * t;
      if (c.t === "V") {
        const peur = c.peur ?? 0, s = c.sec ? Math.sin(c.sec * 60) * 4 * (c.sec / 0.35) : Math.sin(this.temps * 38 + k) * 1.6 * peur;
        if (peur > 0.02) { const g = ctx.createRadialGradient(x + t / 2, y + t * 0.55, 0, x + t / 2, y + t * 0.55, t * 0.7); g.addColorStop(0, `rgba(255,120,40,${0.45 * peur})`); g.addColorStop(1, "rgba(255,120,40,0)"); ctx.fillStyle = g; ctx.fillRect(x, y, t, t); }
        this.kaz(ctx, x + t / 2 + s, y + t * 0.5, t * 0.9, Math.floor(bruit(k, 7) * KAZ_IMAGES.length)); return;
      }
      const a = c.aff ?? 0, froid = c.froid ?? 0, pointe = a > 0.01 && a < 0.95 ? 1 - a : 0, entree = this.entree(k);
      ctx.save(); ctx.translate(x + t / 2, y + t / 2); ctx.rotate((c.vis * Math.PI) / 2);
      ctx.lineCap = "round";
      const bras: { o: number; ex: number; ey: number; dx: number; dy: number; ent: boolean }[] = OUV[c.t].map((o) => { const ang = (o * Math.PI) / 2 - Math.PI / 2; return { o, ex: Math.cos(ang) * t / 2, ey: Math.sin(ang) * t / 2, dx: Math.cos(ang), dy: Math.sin(ang), ent: (o + c.r) % 4 === entree }; });
      const trait = (couleur: string, ep: number, f?: (b: typeof bras[number]) => number) => {
        ctx.strokeStyle = couleur; ctx.lineWidth = ep;
        for (const b of bras) {
          const fr = f ? f(b) : 1; if (fr <= 0.004) continue;
          const [x0, y0, x1, y1] = b.ent ? [b.ex, b.ey, 0, 0] : [0, 0, b.ex, b.ey];
          ctx.setLineDash(fr >= 0.999 ? [] : [Math.max(0.5, (t / 2) * fr), 1e5]); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        }
        ctx.setLineDash([]);
      };
      trait("rgba(120,84,70,0.45)", t * 0.38);   // lèvre de basalte du canal
      trait("#140c0a", t * 0.31);
      if (froid > 0.02) trait(`rgba(170,64,28,${0.6 * froid})`, t * 0.24);
      if (a > 0.01) {
        const part = (b: { ent: boolean }) => (b.ent ? Math.min(1, a * 2) : Math.max(0, a * 2 - 1));
        ctx.lineCap = "butt"; trait(`rgba(255,110,20,${0.22 * a})`, t * 0.5, part); ctx.lineCap = "round";   // halo de chaleur (un trait large, pas d'ombre lourde)
        trait(`rgb(${Math.round(225 + 30 * pulse)},${Math.round(60 + (60 + 40 * pulse) * a + 70 * pointe)},${Math.round(16 + 50 * pointe)})`, t * 0.26, part);
        trait(`rgba(255,${Math.round(205 + 35 * pulse)},95,${0.85 * a})`, t * 0.1, part);
        // grumeaux plus clairs qui glissent le long du canal
        ctx.fillStyle = "rgba(255,244,190,0.85)";
        for (const b of bras) {
          const lit = (t / 2) * part(b); if (lit < 3) continue;
          for (let j = 0; j < 2; j++) {
            const u = ((this.temps * 0.85 + bruit(k, b.o * 3 + j) + j * 0.5) % 1) * lit, p = b.ent ? (t / 2 - u) : u;
            ctx.beginPath(); ctx.arc(b.dx * p, b.dy * p, t * 0.05, 0, 7); ctx.fill();
          }
        }
        if (pointe > 0) { ctx.fillStyle = `rgba(255,236,170,${0.7 * pointe})`; for (const b of bras) { const lit = (t / 2) * (b.ent ? Math.min(1, a * 2) : Math.max(0, a * 2 - 1)); if (lit < 2) continue; const p = b.ent ? t / 2 - lit : lit; ctx.beginPath(); ctx.arc(b.dx * p, b.dy * p, t * 0.11, 0, 7); ctx.fill(); } }
      }
      ctx.restore();
    });
    // indice : la case à tourner brille doucement
    if (this.indice) { const p = this.centre(this.indice.k), f = Math.min(1, this.indice.t / 0.5); ctx.save(); ctx.strokeStyle = `rgba(255,236,150,${(0.55 + 0.4 * Math.sin(this.temps * 9)) * f})`; ctx.lineWidth = 4; arrondi(ctx, p.x - t / 2 + 3, p.y - t / 2 + 3, t - 6, t - 6, Math.min(10, t * 0.16)); ctx.stroke(); ctx.restore(); }
    this.cone(ctx);
    this.planches.dessiner(ctx, this.temps);
    if (this.lt && !this.fini) {
      const x = this.lt.x, y = this.ltY(), clig = this.lt.vie < 2.5 ? 0.55 + 0.45 * Math.sin(this.lt.t * 16) : 1;
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = clig;
      const hg = ctx.createRadialGradient(x, y, 4, x, y, 58 + Math.sin(this.lt.t * 7) * 7); hg.addColorStop(0, "rgba(255,130,175,0.65)"); hg.addColorStop(1, "rgba(255,60,120,0)");
      ctx.fillStyle = hg; ctx.fillRect(x - 70, y - 70, 140, 140);
      for (let i = 0; i < 4; i++) { const a = this.lt.t * 2.2 + i * 1.57; ctx.fillStyle = "#fff0f6"; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 36, y + Math.sin(a) * 30, 2.6, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
      ctx.save(); ctx.globalAlpha = clig; sprite(ctx, this.c.img("precieux"), x, y, 62, Math.sin(this.lt.t * 3) * 0.2); ctx.restore();
    }
    // bouton d'indice (mode tranquille seulement)
    if (!this.pb && !this.fini && !this.gagne) { this.aide.texte = this.indices > 0 ? `Indice · ${this.indices}` : "Indice"; this.aide.w = 128; dessinerBouton(ctx, this.aide, this.temps); }
    if (this.pb && !this.fini && !this.gagne) {
      // jauge de tours restants, au bas de l'écran
      const paysage = this.L > this.H * 1.1, r = this.restants() / this.limite, w = paysage ? 130 : Math.min(220, this.L - 80), x = paysage ? this.aide.x : (this.L - w) / 2, y = this.aide.y + 12, cx = x + w / 2;
      ctx.fillStyle = "rgba(20,10,4,0.55)"; arrondi(ctx, x, y, w, 20, 10); ctx.fill();
      ctx.fillStyle = r > 0.3 ? "#ffb347" : "#ff5a3c"; arrondi(ctx, x + 2, y + 2, Math.max(8, (w - 4) * r), 16, 8); ctx.fill();
      ctx.font = `800 12px ${POLICE}`; ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(pluriel(this.restants()), cx, y + 10);
    }
    this.lueur(ctx);
  }
  // Essai : lueur de la lave (par défaut, ?lueur=0 pour couper). Copie réduite de l'image, assombrie par multiplication pour ne garder que les zones vives, puis ajoutée en « lighter ». Sans ctx.filter (absent de Safari).
  private lueurCv: HTMLCanvasElement | null = null;
  private lueurOn = typeof location !== "undefined" && !/[?&]lueur=0/.test(location.search);
  lueur(ctx: CanvasRenderingContext2D) {
    if (!this.lueurOn) return;
    try {
      const src = ctx.canvas, w = Math.max(8, Math.round(src.width / 6)), h = Math.max(8, Math.round(src.height / 6));
      if (!this.lueurCv) this.lueurCv = document.createElement("canvas");
      const cv = this.lueurCv; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      const g = cv.getContext("2d"); if (!g) return;
      g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.imageSmoothingEnabled = true; g.drawImage(src, 0, 0, w, h);
      g.globalCompositeOperation = "multiply"; g.drawImage(cv, 0, 0); g.drawImage(cv, 0, 0);   // seuil : les zones sombres s'éteignent
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.9; ctx.imageSmoothingEnabled = true;
      ctx.drawImage(cv, 0, 0, w, h, 0, 0, src.width, src.height); ctx.restore();
    } catch { this.lueurOn = false; }
  }
  instantane(): Etat | null { return this.fini || this.gagne || this.perdu ? null : { v: 1, r: this.cases.map((c) => c.r), tours: this.tours, indices: this.indices, ltPris: this.ltPris, ltPartie: this.ltPartie }; }
  restaurer(e: unknown) {
    const s = e as Etat;
    if (!s || s.v !== 1 || !Array.isArray(s.r) || s.r.length !== this.cases.length) return;
    s.r.forEach((r, i) => { if (Number.isInteger(r) && r >= 0 && r < 4) { this.cases[i].r = r; this.cases[i].vis = r; } });
    this.tours = Math.max(0, Math.min(999, Number(s.tours) || 0)); this.indices = Math.max(0, Number(s.indices) || 0);
    if (typeof s.ltPris === "number") this.ltPris = Math.max(0, Math.min(3, s.ltPris));
    if (typeof s.ltPartie === "string") this.ltPartie = s.ltPartie.slice(0, 40);
    this.couler(); this.hud();
  }
}

const def: DefJeu = {
  id: "coulee-de-lave",
  titre: "Volkan la pété",
  accroche: "Guide la lave du Piton de la Fournaise jusqu'à la mer, sans toucher les kaz.",
  regles: ["Touche une case pour la faire tourner d'un quart de tour.", "La lave s'allume dans les canaux bien reliés.", "Relie le volcan, en haut, à la mer, en bas.", "Les kaz ne bougent pas : contourne-les. Peu de tours = 3 étoiles."],
  modes: {
    trankil: ["Touche une case pour la tourner et relie le volcan à la mer.", "Pas de limite de tours. Le bouton « Indice » te montre la prochaine case à tourner.", "Les kaz ne bougent pas : la lave les contourne."],
    probleme: ["Tu as un nombre de tours limité : la jauge du bas te le montre.", "Pas d'indice : observe bien où la lave s'arrête.", "Moins de tours, plus d'étoiles, et plus de letchis."],
  },
  ambiance: "aucune",
  nuit: (mode) => (mode === "probleme" ? 0.34 : 0.2),
  themeFx: "volcan", iakwfx: true,
  sigFx: { succes: ["etoiles", "eclat"], grand: ["etoiles", "anneau", "confettis"] },
  niveaux: TAILLES.length,
  theme: THEMES.nuit,
  images: { precieux: "/visuels/letchi-precieux.webp" },
  creer: (c, n) => new Lave(c, n),
  progression,
};
export default def;
