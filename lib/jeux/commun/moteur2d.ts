// Moteur commun des jeux 2D Kwélafé : boucle, dessin haute définition, effets, sons, images.
import { toutesLesImages } from "./produits";
import { PHOTOS } from "./photos";
import { Kw, DecorPei, type Mode, type ConfigDecor, type SigFx, type Ambiance } from "./pei";
import { lireProfil, REGLAGE_PROFIL } from "./profils";
import { GestionnairePerf, dprCible, libererCanvas, reveillerAudio, endormirAudio, journal } from "@/public/jeux-3d/commun/performances";

export type Resultat = { gagne: boolean; score: number; etoiles: number; lignes?: string[]; savoir?: { titre: string; texte: string }; /** Données propres au jeu, envoyées au serveur avec la partie (ex. letchis précieux attrapés). */ extra?: Record<string, unknown>; /** Résultat du duel contre Ti Zan (mode duel seulement). */ duel?: { toi: number; rival: number; gagne: boolean; nom: string } };
/** Progression entre les parties (facultative) : monnaie, boutique, carnet, défi du jour. */
export type ArticleBoutique = { id: string; ic: string; nom: string; txt: string; niveau: number; max: number; prix: number | null; peut: boolean };
export type Progression = {
  monnaie(): string;
  defi(): string;
  boutique(): ArticleBoutique[];
  acheter(id: string): boolean;
  carnet(): { titre: string; total: number; pages: (string | null)[] };
  /** Facultatif : nom du bouton du carnet (« Album »), et phrase d'en-tête selon le nombre de pages ouvertes. */
  nomCarnet?: string;
  texteCarnet?: (ouvertes: number, total: number) => string;
  /** Facultatif : données de progression envoyées au serveur avec chaque partie (album, habitats…), et reprise de celles du serveur au chargement. */
  exporter?: () => Record<string, unknown>;
  importer?: (donnees: Record<string, unknown>) => void;
  /** Facultatif : niveau proposé chaque jour (bouton « Tableau du jour » sur l'accueil). */
  niveauDuJour?: () => { niveau: number; fait: boolean; titre: string };
};
export type Hud = { score?: number; objectif?: string; temps?: number | null; info?: string };

export type Contexte = {
  L: number;                // largeur utile (px CSS)
  H: number;                // hauteur utile
  img: (id: string) => HTMLImageElement | undefined;
  sons: SonsJeu;
  fx: Effets;
  rnd: () => number;
  mode: Mode;               // « Mi vé zoué trankil » ou « Mi rode problèm »
  /** Présent seulement en mode duel : le rival (Ti Zan) joue la même partie, sa durée est celle du duel (en secondes) et son score final est « cible ». */
  duel?: { nom: string; cible: number; duree: number };
  niveau: number;
  kw: Kw;                   // directeur d'effets KwFX v4.1
  nuit: (n: number, duree?: number) => void;   // éclairage megaLumieres (0 jour, 1 nuit) + ciel du décor
  /** Temps qu'il fait : nuit (0 jour, 1 nuit), météo KwFX (pluie, orage, cyclone, alize, ventFort ou null), vent et ciel couvert du décor (0 à 1). */
  ciel: (e: { nuit?: number; meteo?: string | null; force?: number; vent?: number; couvert?: number; duree?: number }) => void;
  fin: (r: Resultat) => void;
  hud: (h: Hud) => void;
};

export interface Jeu {
  maj(dt: number): void;
  dessiner(ctx: CanvasRenderingContext2D): void;
  down?(x: number, y: number): void;
  move?(x: number, y: number): void;
  up?(x: number, y: number): void;
  redim?(L: number, H: number): void;
  /** Photo de la partie en cours (données simples) pour la reprendre après une interruption. */
  instantane?(): unknown;
  /** Remet la partie dans l'état d'une photo prise par instantane(). */
  restaurer?(etat: unknown): void;
  /** Appelé quand la partie est abandonnée ou remplacée (pas quand le jeu se termine lui-même) : annuler minuteurs et écrans différés. */
  detruire?(): void;
}

export type Theme = { haut: string; bas: string; collines: string[]; soleil?: string };
export type DefJeu = {
  id: string;
  /** Paysage : le jeu commence sous la bande du score (le score, centré en haut, ne cache plus son contenu). */
  bandeau?: boolean;
  /** Portrait : bande réservée en haut (score + pastille d'info), en px. */
  hautPortrait?: number;
  titre: string;
  accroche: string;
  /** Sources à citer (données ou images extérieures) : affichées en petit sous les règles, avant de jouer. */
  credits?: string;
  regles: string[];
  niveaux: number;          // 0 = partie sans fin (on bat son record)
  /** Mode duel contre Ti Zan : règles affichées, score final de Ti Zan et durée du duel selon le niveau. Le duel se joue avec les règles du mode « problèm ». */
  duel?: { regles: string[]; cible: (niveau: number) => number; duree: (niveau: number) => number };
  /** Affiche les trois étoiles sur l'écran de fin même pour une partie sans fin. */
  etoilesFin?: boolean;
  /** Jeux refaits (KwFX v4.1) : règles en 3 lignes par mode, décor en plans, thème d'effets. */
  modes?: Record<Mode, string[]>;
  decor?: ConfigDecor;
  themeFx?: string;
  /** Effets signature propres au jeu, à la place de ceux du thème (ex. { succes: ["etoiles", "eclat"] }). */
  sigFx?: SigFx;
  /** Branche iakwfx (Maître de jeu) : l'IA de KwFX mesure le plaisir de jeu et améliore le jeu avec de petits effets réversibles. */
  iakwfx?: boolean;
  /** Chaque toucher reçoit une petite réponse KwFX (étincelles variées) : le joueur sent que le jeu l'écoute. */
  echoToucher?: boolean;
  /** Ambiance sonore en boucle imposée (ex. « volcan »), à la place du choix automatique jardin / lagon / veillée. */
  ambiance?: Ambiance;
  /** Nuit de départ selon le mode (0 à 1). */
  nuit?: (mode: Mode, niveau: number) => number;
  theme: Theme;
  visuels?: "photos";       // images photo des planches de KWélafé à la place des rendus 3D
  images?: Record<string, string>;   // images propres au jeu (id → chemin), préchargées avec lui
  creer: (c: Contexte, niveau: number) => Jeu;
  progression?: Progression;
  /** Décor calé sur le jeu : pas de zoom ni de dérive, et position verticale choisie par le jeu (h = hauteur affichée). */
  fondHaut?: (L: number, H: number, h: number) => number;
  /** Zoom fixe du décor calé par fondHaut, pour lui laisser de la marge de glissement (par défaut 1). */
  fondZoom?: number;
  /** Niveaux rangés par groupes (ex. les pièces d'une kaz) : l'écran des niveaux affiche un titre par groupe. */
  groupes?: { nom: string; emoji?: string; debut: number; fin: number }[];
};

// ---------------------------------------------------------------------------
// Sons (fabriqués par le navigateur, aucune voix)
// ---------------------------------------------------------------------------
export class SonsJeu {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private bruitB: AudioBuffer | null = null;
  private rev: GainNode | null = null;
  actif = true;
  reveiller() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.out = this.ctx.createGain();
      this.out.gain.value = 0.7;
      this.out.connect(this.ctx.destination);
      const n = this.ctx.sampleRate;
      this.bruitB = this.ctx.createBuffer(1, n, n);
      const d = this.bruitB.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      // une petite pièce : la réverbération donne du corps et de la vérité aux sons (cuisine, jardin, atelier)
      const cv = this.ctx.createConvolver(), L = Math.floor(n * 0.6), ib = this.ctx.createBuffer(2, L, n);
      for (let ch = 0; ch < 2; ch++) { const w = ib.getChannelData(ch); for (let i = 0; i < L; i++) w[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 2.8); }
      cv.buffer = ib; this.rev = this.ctx.createGain(); this.rev.gain.value = 0.9; this.rev.connect(cv); cv.connect(this.out);
      this.prechargerFichiers(["juste", "faux", "grandevent", "doux"].map((x) => "/jeux-3d/commun/kwfx-sons/pei/" + x + ".mp3"));
    }
    reveillerAudio(this.ctx);
  }
  /** Arrière-plan : on endort le son (iOS le met parfois en état « interrompu »). */
  endormir() { endormirAudio(this.ctx); }
  private ok() { return this.actif && this.ctx && this.out ? this.ctx : null; }
  private ton(t: number, d: number, f0: number, f1: number, v: number, type: OscillatorType = "sine") {
    const c = this.ctx!, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(this.out!); o.start(t); o.stop(t + d + 0.05);
  }
  private bruit(t: number, d: number, f: number, q: number, v: number) {
    const c = this.ctx!, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.bruitB; fl.type = "bandpass"; fl.frequency.value = f; fl.Q.value = q;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(fl).connect(g).connect(this.out!); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.05);
  }
  /** Grain de bruit filtré dont la fréquence glisse de f0 à f1 : la base de tous les bruits « vrais » (froissement, craquement, eau). */
  private grain(t: number, d: number, f0: number, f1: number, q: number, v: number, type: BiquadFilterType = "bandpass", send = 0.15, att = 0.003) {
    const c = this.ctx!, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.bruitB; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(fl).connect(g); g.connect(this.out!);
    if (this.rev && send > 0) { const sg = c.createGain(); sg.gain.value = send; g.connect(sg).connect(this.rev); }
    s.start(t, Math.random() * 0.5); s.stop(t + d + 0.05);
  }
  /** Un objet qui résonne (bois, céramique, métal, verre) : plusieurs fréquences qui s'éteignent à des vitesses différentes. */
  private corps(t: number, f: number, modes: number[], d: number, v: number, send = 0.12) {
    const c = this.ctx!;
    modes.forEach((mo, i) => {
      const o = c.createOscillator(), g = c.createGain(), dd = d / (1 + i * 0.7), vv = v / (1 + i * 0.8);
      o.type = "sine"; o.frequency.value = f * mo * (1 + (Math.random() - 0.5) * 0.01);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vv, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + dd);
      o.connect(g); g.connect(this.out!);
      if (this.rev && send > 0) { const sg = c.createGain(); sg.gain.value = send; g.connect(sg).connect(this.rev); }
      o.start(t); o.stop(t + dd + 0.05);
    });
  }
  clic() { const c = this.ok(); if (c) this.ton(c.currentTime, 0.05, 900, 700, 0.08, "triangle"); }
  pop(h = 0) { const c = this.ok(); if (!c) return; const t = c.currentTime; this.ton(t, 0.09, 420 + h * 60, 900 + h * 90, 0.14); this.bruit(t, 0.04, 2500, 1, 0.05); }
  /** Bruitage enregistré (sonothèque KwFX, ElevenLabs) ; faux tant que le fichier n'est pas décodé : le son synthétisé prend alors le relais. */
  private rec(nom: string, vol = 0.9) { return this.fichier("/jeux-3d/commun/kwfx-sons/pei/" + nom + ".mp3", vol); }
  bon() { if (this.rec("juste")) return; const c = this.ok(); if (!c) return; const t = c.currentTime; [660, 880, 1320].forEach((f, i) => this.ton(t + i * 0.06, 0.22, f, f, 0.11, "triangle")); }
  mauvais() { if (this.rec("faux", 0.8)) return; const c = this.ok(); if (!c) return; const t = c.currentTime; this.ton(t, 0.22, 300, 170, 0.16, "square"); }
  combo(n: number) { const c = this.ok(); if (!c) return; const t = c.currentTime; const b = 520 * Math.pow(1.06, Math.min(n, 10)); [1, 1.25, 1.5, 2].forEach((m, i) => this.ton(t + i * 0.05, 0.25, b * m, b * m, 0.09, "triangle")); }
  swoosh() { const c = this.ok(); if (c) this.bruit(c.currentTime, 0.18, 1400, 0.8, 0.08); }
  // --- Sons de jardin et d'atelier : bruits filtrés en couches, légères variations à chaque fois, aucune voix ---
  /** Un couteau dans un légume croquant : le « snic » de la lame, le craquement des fibres, le coup sur la planche, le jus ; une note douce monte avec le rythme. */
  coupe(h = 0, q = 1) {
    const c = this.ok(); if (!c) return; const t = c.currentTime, r = 0.94 + Math.random() * 0.12, f = 520 * Math.pow(1.05, Math.min(h, 12)), a = Math.random;
    this.grain(t, 0.03, 7800 * r, 4200, 1.2, 0.07, "bandpass", 0.08);
    for (let k = 0; k < 5; k++) this.grain(t + 0.012 + k * 0.017 + a() * 0.008, 0.03, 2200 + a() * 2600, 1400, 2.2, 0.05 - k * 0.006, "bandpass", 0.1);
    this.corps(t + 0.055, 190 * r, [1, 1.7, 2.6], 0.13, 0.1);
    this.grain(t + 0.045, 0.12, 1100 * r, 480, 1.4, 0.035, "bandpass", 0.22);
    this.ton(t + 0.09, 0.22, f, f, 0.04, "triangle");
    if (q >= 2) this.ton(t + 0.15, 0.25, f * 1.5, f * 1.5, 0.035, "triangle");
    if (q >= 3) this.ton(t + 0.21, 0.3, f * 2, f * 2, 0.035, "triangle");
  }
  /** Des ciseaux qui coupent une feuille : deux lames qui se croisent. */
  snip() { const c = this.ok(); if (!c) return; const t = c.currentTime, r = 0.95 + Math.random() * 0.1; this.grain(t, 0.025, 6500, 4000, 1.5, 0.06, "bandpass", 0.1); this.ton(t, 0.07, 3600 * r, 3450 * r, 0.025); this.ton(t + 0.012, 0.09, 5400 * r, 5300 * r, 0.015); this.corps(t, 420, [1, 2.3], 0.05, 0.03); this.grain(t + 0.02, 0.05, 2600, 1500, 1.2, 0.03); }
  /** Une touffe d'herbe qu'on arrache : fibres qui se déchirent l'une après l'autre, puis les racines qui lâchent. */
  herbe(h = 0) {
    const c = this.ok(); if (!c) return; const t = c.currentTime, a = Math.random;
    for (let k = 0; k < 4; k++) this.grain(t + k * 0.022 + a() * 0.01, 0.05, 3800 + a() * 2500 + h * 70, 2200, 1.6, 0.04, "bandpass", 0.1);
    this.grain(t + 0.09, 0.05, 900, 330, 2, 0.05, "bandpass", 0.15); this.ton(t + 0.1, 0.1, 480 + h * 40, 420 + h * 35, 0.025, "triangle");
  }
  /** De la terre qu'on gratte ou qui s'effrite : quelques grains sourds et un petit frottement. */
  terre() { const c = this.ok(); if (!c) return; const t = c.currentTime, a = Math.random; for (let k = 0; k < 3; k++) this.grain(t + k * 0.03 + a() * 0.015, 0.07, 750 + a() * 500, 280, 0.9, 0.05, "bandpass", 0.1); this.corps(t, 120 + a() * 20, [1, 2.1], 0.06, 0.05); }
  /** Un coup de plantoir : choc sourd dans la terre, craquement des mottes, puis une note qui monte à chaque coup. */
  creuse(n = 1) {
    const c = this.ok(); if (!c) return; const t = c.currentTime, f = 430 + n * 95, a = Math.random;
    this.corps(t, 100 + n * 8 + a() * 10, [1, 2.1, 3.2], 0.16, 0.22); this.grain(t, 0.12, 900, 300, 0.9, 0.07, "bandpass", 0.12);
    for (let k = 0; k < 3; k++) this.grain(t + 0.02 + k * 0.025 + a() * 0.01, 0.04, 1800 + a() * 1500, 900, 2, 0.03, "bandpass", 0.1);
    this.ton(t + 0.08, 0.16, f, f, 0.04, "triangle");
  }
  /** Un filet d'eau qui coule : un souffle clair et de petites bulles. */
  eau(d = 0.4) {
    const c = this.ok(); if (!c) return; const t = c.currentTime, a = Math.random;
    this.grain(t, d, 2500, 1700, 0.9, 0.05, "bandpass", 0.2, 0.02);
    for (let k = 0; k < 7; k++) { const u = t + a() * d; this.ton(u, 0.05, 450 + a() * 400, 1200 + a() * 700, 0.022); }
  }
  /** Des granulés d'engrais qui tombent sur la terre : petits cliquetis qui rebondissent. */
  granules() { const c = this.ok(); if (!c) return; const t = c.currentTime, a = Math.random; for (let k = 0; k < 9; k++) { const u = t + k * 0.03 + a() * 0.02; this.grain(u, 0.02, 4500 + a() * 3000, 3500, 3, 0.04, "bandpass", 0.1); if (k % 3 === 0) this.corps(u, 900 + a() * 400, [1], 0.03, 0.02); } this.terre(); }
  /** Un légume posé dans une caisse en bois : toc de bois et petit bruit de chair. */
  bois(h = 0) { const c = this.ok(); if (!c) return; const t = c.currentTime, r = 0.96 + Math.random() * 0.08; this.corps(t, 240 * r * (1 + 0.04 * h), [1, 1.9, 3.1], 0.11, 0.18); this.grain(t, 0.03, 1800, 900, 1.5, 0.05); this.grain(t + 0.01, 0.06, 500, 260, 0.9, 0.04, "bandpass", 0.1); }
  /** Une pièce qui sonne : tic de métal puis deux harmoniques qui s'éteignent lentement. */
  piece() { const c = this.ok(); if (!c) return; const t = c.currentTime, r = 0.97 + Math.random() * 0.06; this.grain(t, 0.015, 7000, 5000, 2, 0.05, "bandpass", 0.05); this.corps(t, 1320 * r, [1, 2.4, 3.9], 0.32, 0.07, 0.2); this.corps(t + 0.06, 1760 * r, [1, 2.4], 0.4, 0.06, 0.2); }
  /** Une abeille qui passe : bourdonnement qui vibre. */
  bourdon(d = 0.6) {
    const c = this.ok(); if (!c) return; const t = c.currentTime, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = "sawtooth"; o.frequency.setValueAtTime(170, t); o.frequency.linearRampToValueAtTime(205, t + d * 0.5); o.frequency.linearRampToValueAtTime(160, t + d);
    l.frequency.value = 38; lg.gain.value = 14; l.connect(lg).connect(o.frequency); f.type = "bandpass"; f.frequency.value = 650; f.Q.value = 1.3;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(f).connect(g).connect(this.out!); o.start(t); l.start(t); o.stop(t + d + 0.05); l.stop(t + d + 0.05);
  }
  /** Du miel épais qui coule : un souffle grave et lent, de grosses bulles qui éclatent. */
  miel(d = 0.7) {
    const c = this.ok(); if (!c) return; const t = c.currentTime, a = Math.random;
    this.grain(t, d, 520, 260, 0.7, 0.045, "bandpass", 0.2, 0.08);
    for (let k = 0; k < 4; k++) { const u = t + 0.05 + a() * d * 0.9; this.ton(u, 0.12, 170 + a() * 60, 300 + a() * 120, 0.05); }
  }
  /** Une écaille qu'on gratte : raclement fin et petit tic qui s'envole. */
  ecaille() { const c = this.ok(); if (!c) return; const t = c.currentTime, r = 0.94 + Math.random() * 0.12; this.grain(t, 0.045, 5200 * r, 3000, 1.2, 0.05, "bandpass", 0.1); this.ton(t + 0.02, 0.05, 7300 * r, 6800 * r, 0.012); this.grain(t + 0.01, 0.07, 2000, 1200, 1.5, 0.03); }
  /** Une bulle qui éclate dans un chaudron. */
  bulle() { const c = this.ok(); if (!c) return; const t = c.currentTime, a = Math.random, f = 260 + a() * 300; this.ton(t, 0.07, f, f * 2.2, 0.035); this.grain(t, 0.03, 1800, 900, 1, 0.015, "bandpass", 0.2); }
  /** La presse à canne : roulement grave des rouleaux et jus qui gicle. */
  presse(d = 0.5) {
    const c = this.ok(); if (!c) return; const t = c.currentTime, a = Math.random;
    this.ton(t, d, 62, 54, 0.09, "sawtooth"); this.grain(t, d, 300, 200, 0.8, 0.05, "bandpass", 0.15, 0.1);
    for (let k = 0; k < 5; k++) this.grain(t + k * d / 5 + a() * 0.02, 0.025, 900, 600, 2, 0.03);
    this.grain(t + d * 0.2, d * 0.7, 2200, 1500, 0.9, 0.035, "bandpass", 0.2, 0.05);
  }
  /** Du coco qu'on râpe : traits rapides de râpe. */
  rape() { const c = this.ok(); if (!c) return; const t = c.currentTime, a = Math.random; for (let k = 0; k < 4; k++) this.grain(t + k * 0.035 + a() * 0.01, 0.045, 2500 + a() * 1500, 5200, 1.2, 0.045, "bandpass", 0.1); this.corps(t, 160, [1, 2.2], 0.05, 0.04); }
  /** Verre ou céramique qui tinte : récompense claire et agréable. */
  cling(h = 0) { const c = this.ok(); if (!c) return; const t = c.currentTime, f = 1900 * Math.pow(1.06, Math.min(h, 8)) * (0.98 + Math.random() * 0.04); this.corps(t, f, [1, 2.76, 5.4], 0.55, 0.05, 0.28); }
  /** Une réussite tout en douceur : trois petites notes qui montent. */
  doux(h = 0) { const c = this.ok(); if (!c) return; const t = c.currentTime, f = 560 * Math.pow(1.07, Math.min(h, 8)); this.ton(t, 0.3, f, f, 0.05, "triangle"); this.ton(t + 0.07, 0.3, f * 1.26, f * 1.26, 0.045, "triangle"); this.ton(t + 0.14, 0.35, f * 1.5, f * 1.5, 0.04, "triangle"); }
  plouf() { const c = this.ok(); if (!c) return; const t = c.currentTime; this.ton(t, 0.12, 180, 70, 0.25); this.bruit(t, 0.12, 900, 1.2, 0.12); }
  fusion(n: number) { const c = this.ok(); if (!c) return; const t = c.currentTime; const f = 300 * Math.pow(1.12, n); this.ton(t, 0.18, f, f * 1.8, 0.14); this.bruit(t, 0.06, 3000, 1, 0.05); }
  mixeur() { const c = this.ok(); if (!c) return; const t = c.currentTime; for (let i = 0; i < 10; i++) this.bruit(t + i * 0.06, 0.08, 600 + i * 80, 2, 0.08); this.ton(t, 0.6, 90, 140, 0.12, "sawtooth"); }
  victoire() { if (this.rec("grandevent")) return; const c = this.ok(); if (!c) return; const t = c.currentTime; [523, 659, 784, 1047].forEach((f, i) => this.ton(t + i * 0.11, 0.4, f, f, 0.13, "triangle")); }
  defaite() { if (this.rec("doux", 0.8)) return; const c = this.ok(); if (!c) return; const t = c.currentTime; [440, 370, 311, 262].forEach((f, i) => this.ton(t + i * 0.14, 0.4, f, f * 0.98, 0.12, "triangle")); }
  /** Percussions de maloya : 0 rouleur grave, 1 kayamb (hochet), 2 claquement aigu. */
  tambour(k = 0) { const c = this.ok(); if (!c) return; const t = c.currentTime; if (k === 0) { this.ton(t, 0.22, 150, 62, 0.3); this.bruit(t, 0.05, 400, 1, 0.06); } else if (k === 1) { this.bruit(t, 0.12, 5200, 1.4, 0.1); this.bruit(t + 0.05, 0.08, 4200, 1.4, 0.06); } else { this.ton(t, 0.1, 520, 330, 0.16, "triangle"); this.bruit(t, 0.04, 1800, 1, 0.07); } }
  tic() { const c = this.ok(); if (c) this.ton(c.currentTime, 0.03, 1800, 1700, 0.05, "square"); }
  /** Sons enregistrés (fichiers mp3) : chargés au premier besoin ; renvoie false tant qu'ils ne sont pas prêts. */
  private tampons = new Map<string, AudioBuffer | null>();
  prechargerFichiers(urls: string[]) {
    const c = this.ctx; if (!c) return;
    for (const u of urls) if (!this.tampons.has(u)) { this.tampons.set(u, null); fetch(u).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject())).then((b) => c.decodeAudioData(b)).then((d) => this.tampons.set(u, d)).catch(() => {}); }
  }
  fichier(url: string, vol = 1, vit = 1): boolean {
    const c = this.ok(); if (!c) return false;
    const b = this.tampons.get(url); if (!b) { this.prechargerFichiers([url]); return false; }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = vit; g.gain.value = vol; s.connect(g).connect(this.out!); s.start(); return true;
  }
  /** Joue un extrait d'un son enregistré (début et durée en secondes), avec un fondu court : pratique pour les longs bruitages (extracteur, miel qui coule). */
  fichierPartiel(url: string, vol = 1, vit = 1, debut = 0, duree = 0.5): boolean {
    const c = this.ok(); if (!c) return false;
    const b = this.tampons.get(url); if (!b) { this.prechargerFichiers([url]); return false; }
    const d = Math.max(0.05, Math.min(duree, b.duration - 0)), dep = Math.max(0, Math.min(debut, Math.max(0, b.duration - d)));
    const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime, f = Math.min(0.06, d / 3);
    s.buffer = b; s.playbackRate.value = vit;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + f); g.gain.setValueAtTime(vol, t + Math.max(f, d / vit - f)); g.gain.linearRampToValueAtTime(0.0001, t + d / vit);
    s.connect(g).connect(this.out!); s.start(t, dep, d); return true;
  }
  detruire() { this.ctx?.close(); this.ctx = null; }
}

// ---------------------------------------------------------------------------
// Effets : particules, textes flottants, secousses, flash
// ---------------------------------------------------------------------------
type Part = { x: number; y: number; vx: number; vy: number; vie: number; max: number; r: number; c: string; g: number; forme: 0 | 1 | 2; rot: number };
type Texte = { t: string; x: number; y: number; vie: number; c: string; taille: number };

export class Effets {
  parts: Part[] = [];
  textes: Texte[] = [];
  secousse = 0;
  flash = 0;
  flashC = "255,255,255";
  /** Gerbe de particules (forme 0 rond, 1 étoile, 2 goutte). */
  gerbe(x: number, y: number, couleur: string, n = 18, vitesse = 260, forme: 0 | 1 | 2 = 0, gravite = 500) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = vitesse * (0.3 + Math.random() * 0.9);
      const max = 0.5 + Math.random() * 0.6;
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - vitesse * 0.3, vie: max, max, r: 3 + Math.random() * 5, c: couleur, g: gravite, forme, rot: Math.random() * 6 });
    }
    if (this.parts.length > 700) this.parts.splice(0, this.parts.length - 700);
  }
  etoiles(x: number, y: number, n = 14) { this.gerbe(x, y, "#ffe066", n, 300, 1, 300); }
  confettis(L: number) {
    const cs = ["#ff5a5a", "#ffd23a", "#4cd47a", "#4ab0ff", "#ff8ad8"];
    for (let i = 0; i < 120; i++) this.parts.push({ x: Math.random() * L, y: -20, vx: (Math.random() - 0.5) * 120, vy: 80 + Math.random() * 220, vie: 3, max: 3, r: 4 + Math.random() * 4, c: cs[i % 5], g: 60, forme: 1, rot: Math.random() * 6 });
  }
  texte(t: string, x: number, y: number, c = "#ffe066", taille = 30) { this.textes.push({ t, x, y, vie: 1.1, c, taille }); }
  secouer(f = 0.35) { this.secousse = Math.max(this.secousse, f); }
  eclair(c = "255,255,255", f = 0.5) { this.flash = f; this.flashC = c; }
  maj(dt: number) {
    for (const p of this.parts) { p.vie -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 4; }
    this.parts = this.parts.filter((p) => p.vie > 0);
    for (const t of this.textes) { t.vie -= dt; t.y -= 45 * dt; }
    this.textes = this.textes.filter((t) => t.vie > 0);
    this.secousse = Math.max(0, this.secousse - dt);
    this.flash = Math.max(0, this.flash - dt * 2);
  }
  dessiner(ctx: CanvasRenderingContext2D, L: number, H: number) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const p of this.parts) {
      const a = Math.min(1, p.vie / p.max * 1.5);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.c;
      if (p.forme === 1) etoile(ctx, p.x, p.y, p.r * 1.4, p.rot);
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (p.forme === 2 ? 0.8 : 1), 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
    for (const t of this.textes) {
      const a = Math.min(1, t.vie * 2.2), e = 1 + Math.max(0, t.vie - 0.9) * 2.5;
      ctx.save(); ctx.globalAlpha = a; ctx.translate(t.x, t.y); ctx.scale(e, e);
      texteContour(ctx, t.t, 0, 0, t.taille, t.c);
      ctx.restore();
    }
    if (this.flash > 0) { ctx.fillStyle = `rgba(${this.flashC},${this.flash * 0.6})`; ctx.fillRect(0, 0, L, H); }
  }
}

export function etoile(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? r * 0.45 : r, a = rot + (i / 10) * Math.PI * 2 - Math.PI / 2;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fill();
}

export function texteContour(ctx: CanvasRenderingContext2D, t: string, x: number, y: number, taille: number, couleur: string, align: CanvasTextAlign = "center") {
  ctx.font = `800 ${taille}px Nunito, system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(3, taille * 0.18); ctx.strokeStyle = "rgba(40,20,10,0.85)";
  ctx.strokeText(t, x, y);
  ctx.fillStyle = couleur; ctx.fillText(t, x, y);
}

export function arrondi(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

/** Dessine une image centrée en (x, y) dans un carré de côté t, avec ombre douce. */
export function sprite(ctx: CanvasRenderingContext2D, im: HTMLImageElement | undefined, x: number, y: number, t: number, rot = 0, alpha = 1, ombre = true) {
  if (!im || !im.complete) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y); ctx.rotate(rot);
  if (ombre) { ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = t * 0.12; ctx.shadowOffsetY = t * 0.06; }
  ctx.drawImage(im, -t / 2, -t / 2, t, t);
  ctx.restore();
}

export const melanger = <T,>(a: T[], rnd: () => number) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

// ---------------------------------------------------------------------------
// Moteur
// ---------------------------------------------------------------------------
const cacheImages = new Map<string, HTMLImageElement>();
/** Retire des images du cache et libère leur mémoire décodée. */
export function libererImages(ids: string[]) {
  for (const id of ids) {
    const im = cacheImages.get(id);
    if (!im) continue;
    im.onload = im.onerror = null;
    im.removeAttribute("src");
    cacheImages.delete(id);
  }
}
export function precharger(visuels?: "photos", images?: Record<string, string>): Promise<void> {
  const liste = { ...toutesLesImages(), ...(images || {}) };
  if (visuels === "photos") for (const p of PHOTOS) liste["photo:" + p.id] = p.image;
  return Promise.all(Object.entries(liste).map(([id, src]) => new Promise<void>((ok) => {
    if (cacheImages.has(id)) return ok();
    const im = new Image(); im.decoding = "async"; im.src = src;
    im.onload = () => ok(); im.onerror = () => ok();
    cacheImages.set(id, im);
  }))).then(() => undefined);
}

/** Effets KwFX joués à tour de rôle sous le doigt quand un jeu demande echoToucher. */
const ECHOS_TOUCHER = ["etincelles", "eclat", "anneau", "poussiereOr", "etoiles", "petales", "braises", "plumes"];
export class Moteur2D {
  private cv: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private jeu: Jeu | null = null;
  private dernier = 0;
  private pause = false;
  private obs: ResizeObserver;
  private dpr = 1;
  private plafondDpr = 2;
  private temps = 0;
  L = 1; H = 1;
  /** Hauteur réelle de l'écran et bande réservée au score (paysage, jeux marqués « bandeau »). H = Hp - haut. */
  Hp = 1; haut = 0;
  sons = new SonsJeu();
  fx = new Effets();
  private perf: GestionnairePerf;
  private redessin = 0;
  private seed = Date.now() & 0xffff;
  kw: Kw;
  mode: Mode = "trankil";
  /** Rival du duel (Ti Zan) : temps écoulé, score final, dernier score affiché. */
  private rival: { t: number; duree: number; cible: number; aff: number; hudT: number; sens: number } | null = null;
  private dernierHud: Hud = {};
  private decorPei: DecorPei | null = null;
  private nuages = Array.from({ length: 6 }, (_, i) => ({ x: Math.random(), y: 0.05 + Math.random() * 0.25, s: 0.6 + Math.random() * 0.8, v: 0.004 + i * 0.002 }));

  constructor(
    private conteneur: HTMLElement,
    private def: DefJeu,
    private rappels: { fin: (r: Resultat) => void; hud: (h: Hud) => void; interruption?: (raison: string) => void; sauvegarde?: (raison: string) => void },
  ) {
    this.cv = document.createElement("canvas");
    this.cv.classList.add("zone-interactive");
    this.cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block";
    conteneur.appendChild(this.cv);
    this.ctx = this.cv.getContext("2d")!;
    this.kw = new Kw(conteneur, def.id, def.themeFx || "fruits", false, def.sigFx || null, !!def.iakwfx);
    if (def.decor) this.decorPei = new DecorPei(def.id, def.decor);
    // Résolution : 1,5 au plus sur iPhone, 2 ailleurs
    // Profil graphique choisi par le joueur (Auto : le gestionnaire décide seul)
    const profil = lireProfil(), rp = profil === "auto" ? null : REGLAGE_PROFIL[profil];
    this.plafondDpr = rp ? rp.dpr : 2;
    this.dpr = Math.min(dprCible(2), this.plafondDpr);
    this.perf = new GestionnairePerf({
      nom: "jeu-" + def.id,
      niveauInitial: rp ? rp.niveau : 2,
      surPause: (raison) => {
        // Arrière-plan, verrouillage : la partie se met en pause ET l'écran de pause s'affiche
        // (avant, le moteur se figeait sans que l'interface le sache : jeu « bloqué »).
        if (this.jeu && !this.pause) { this.setPause(true); this.rappels.interruption?.(raison); }
        this.sons.endormir(); this.kw.pause(true);
      },
      surReprise: () => {
        // Au retour, iOS a pu vider la mémoire du canvas : on la réalloue et on redessine.
        this.redim();
        this.dernier = performance.now();
      },
      surSauvegarde: (raison) => this.rappels.sauvegarde?.(raison),
      surQualite: (niveau) => {
        // Niveau bas : résolution 1 ; le mode 30 i/s est appliqué par le gestionnaire.
        const d = Math.min(this.plafondDpr, niveau >= 2 ? dprCible(2) : niveau === 1 ? Math.min(dprCible(2), 1.25) : 1);
        if (d !== this.dpr) { this.dpr = d; this.redim(); }
      },
    });
    this.obs = new ResizeObserver(() => this.redim());
    this.obs.observe(conteneur);
    this.redim();
    this.perf.ecouter(this.cv, "pointerdown", this.pd);
    this.perf.ecouter(window, "pointermove", this.pm);
    this.perf.ecouter(window, "pointerup", this.pu);
    this.perf.ecouter(window, "pointercancel", this.pc);
    // Canvas 2D : certains navigateurs signalent la perte de sa mémoire
    this.perf.ecouter(this.cv, "contextlost", () => journal("canvas2d-perdu", def.id));
    this.perf.ecouter(this.cv, "contextrestored", () => { journal("canvas2d-restaure", def.id); this.redim(); });
    this.dernier = performance.now();
    this.perf.boucle(this.boucle);
  }

  private rnd = () => { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296; };

  private appliquerNuit(n: number, duree?: number) {
    this.kw.eclairage(n, duree);
    if (this.def.modes) this.kw.ambiance(this.def.ambiance ? this.def.ambiance : n >= 0.5 ? "veillee" : this.def.decor?.lieu === "lagon" || this.def.themeFx === "lagon" ? "lagon" : "jardin");
    if (this.decorPei) this.decorPei.heure = n >= 0.5 ? "veillee" : n >= 0.2 ? "soir" : this.def.decor!.heure === "veillee" ? "soir" : this.def.decor!.heure;
  }
  /** Score de Ti Zan au temps t : il progresse par petites rafales jusqu'à son score final. */
  private scoreRival(r: { t: number; duree: number; cible: number }) {
    const p = Math.min(1, r.t / r.duree);
    return Math.round(r.cible * Math.min(1, Math.max(0, p + 0.045 * Math.sin(p * 13) * (1 - p))));
  }
  private hudDuel(h: Hud): Hud {
    return this.rival ? { ...h, objectif: `🥊 ${this.rival.aff}`, temps: h.temps ?? Math.max(0, this.rival.duree - this.rival.t) } : h;
  }
  lancer(niveau: number, mode: Mode = "trankil", duel = false) {
    this.sons.reveiller();
    if (duel && this.def.duel) {
      mode = "probleme";
      const duree = Math.max(10, this.def.duel.duree(niveau)), cible = Math.max(1, Math.round(this.def.duel.cible(niveau) * (0.9 + this.rnd() * 0.2)));
      this.rival = { t: 0, duree, cible, aff: 0, hudT: 0, sens: 0 };
    } else this.rival = null;
    this.mode = mode;
    const refait = !!this.def.modes;
    const nuit0 = this.def.nuit ? this.def.nuit(mode, niveau) : this.def.decor?.heure === "veillee" ? 0.6 : this.def.decor?.heure === "soir" ? 0.22 : 0;
    if (refait) {
      this.kw.meteo(null);
      if (this.decorPei) { this.decorPei.heure = this.def.decor!.heure; this.decorPei.ventCible = 0; this.decorPei.couvertCible = 0; }
      this.kw.preparer(mode, nuit0).then(() => { if (this.jeu) { this.appliquerNuit(nuit0, 10); this.kw.ev("debut"); } });
    }
    this.fx = new Effets();
    const c: Contexte = {
      L: this.L, H: this.H,
      img: (id) => (this.def.visuels === "photos" && cacheImages.get("photo:" + id)) || cacheImages.get(id),
      sons: this.sons, fx: this.fx, rnd: this.rnd, mode, niveau, kw: this.kw,
      duel: this.rival ? { nom: "Ti Zan", cible: this.rival.cible, duree: this.rival.duree } : undefined,
      nuit: (n, duree) => this.appliquerNuit(n, duree),
      ciel: (e) => {
        if (e.nuit != null) this.appliquerNuit(e.nuit, e.duree ?? 2500);
        if (e.meteo !== undefined) this.kw.meteo(e.meteo, e.force ?? 1);
        if (this.decorPei) { if (e.vent != null) this.decorPei.ventCible = e.vent; if (e.couvert != null) this.decorPei.couvertCible = e.couvert; }
      },
      fin: (r) => {
        if (this.rival) {
          const rv = this.rival, gagneDuel = r.score > rv.cible;
          r = { ...r, duel: { toi: r.score, rival: rv.cible, gagne: gagneDuel, nom: "Ti Zan" }, lignes: [gagneDuel ? "Bravo, tu as battu Ti Zan !" : "Ti Zan est plus fort cette fois. Revanche ?", ...(r.lignes || [])] };
          this.rival = null;
        }
        this.jeu = null; this.kw.ambiance(null); this.kw.meteo(null);
        if (refait) { if (r.gagne) this.kw.victoire(this.L, this.H); else this.kw.ev("defaite"); const f = this.kw.finPartie(r.score); if (f?.defi?.nouveau) (r.lignes ||= []).push("Défi du jour réussi !"); }
        else if (r.gagne) { this.sons.victoire(); this.fx.confettis(this.L); } else this.sons.defaite();
        this.rappels.fin(r);
      },
      hud: (h) => { this.dernierHud = h; this.rappels.hud(this.hudDuel(h)); },
    };
    this.jeu?.detruire?.();
    this.jeu = this.def.creer(c, niveau);
    // Essais automatiques en local : le jeu en cours est visible pour le robot de test
    if (typeof location !== "undefined" && (location.hostname === "127.0.0.1" || location.hostname === "localhost")) { (window as any).__kwJeu = this.jeu; (window as any).__kw = this.kw; }
  }
  arreter() { this.jeu?.detruire?.(); this.jeu = null; this.rival = null; }
  setPause(p: boolean) { this.pause = p; this.dernier = performance.now(); this.kw.pause(p); }
  get enPause() { return this.pause; }
  get partieEnCours() { return !!this.jeu; }
  /** Photo de la partie en cours (si le jeu sait la prendre). */
  instantane(): unknown { try { return this.jeu?.instantane?.() ?? null; } catch (e) { console.error(e); return null; } }
  /** Reprend une partie photographiée ; renvoie false si le jeu ne sait pas la reprendre. */
  restaurer(etat: unknown): boolean {
    if (!this.jeu?.restaurer || etat == null) return false;
    try { this.jeu.restaurer(etat); return true; } catch (e) { console.error(e); return false; }
  }

  private redim() {
    const r = this.conteneur.getBoundingClientRect();
    const L = Math.max(1, r.width), Hp = Math.max(1, r.height);
    const haut = L >= Hp * 1.1 ? (this.def.bandeau ? 64 : 0) : (this.def.hautPortrait || 0), H = Hp - haut;
    const w = Math.round(L * this.dpr), h = Math.round(Hp * this.dpr);
    const change = L !== this.L || H !== this.H || haut !== this.haut;
    this.L = L; this.H = H; this.Hp = Hp; this.haut = haut;
    // Réaffecter width/height recrée la mémoire du canvas (utile après un retour d'arrière-plan)
    this.cv.width = w; this.cv.height = h;
    if (change) this.jeu?.redim?.(this.L, this.H);
  }
  private nEcho = 0;
  private pos(e: PointerEvent) { const r = this.cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; }
  private appui = false;
  private pd = (e: PointerEvent) => { this.sons.reveiller(); if (this.pause) return; this.appui = true; const [x, y0] = this.pos(e), y = y0 - this.haut; if (this.def.echoToucher) this.kw.joue(ECHOS_TOUCHER[(this.nEcho++) % ECHOS_TOUCHER.length], x, y, { intensite: 0.4 }); this.jeu?.down?.(x, y); };
  private pm = (e: PointerEvent) => { if (this.pause || !this.appui) return; const [x, y0] = this.pos(e), y = y0 - this.haut; this.jeu?.move?.(x, y); };
  private pu = (e: PointerEvent) => { if (!this.appui) return; this.appui = false; if (this.pause) return; const [x, y0] = this.pos(e), y = y0 - this.haut; this.jeu?.up?.(x, y); };
  // Geste annulé par le système (centre de contrôle, appel…) : on relâche proprement
  private pc = (e: PointerEvent) => { this.pu(e); };

  private boucle = (now: number) => {
    // Hors partie ou en pause, le décor n'a pas besoin de 60 images par seconde
    if ((!this.jeu || this.pause) && this.fx.parts.length === 0) {
      if (++this.redessin % 3 !== 0) return;
    }
    now = performance.now();
    const dt = Math.max(0, Math.min(0.05, (now - this.dernier) / 1000));
    this.dernier = now;
    if (!this.pause) {
      this.temps += dt; if (!this.kw.fige()) this.jeu?.maj(dt); this.fx.maj(dt);
      const rv = this.rival;
      if (rv && this.jeu) { rv.t += dt; rv.hudT += dt; if (rv.hudT >= 0.25) { rv.hudT = 0; const a = this.scoreRival(rv); if (a !== rv.aff) { rv.aff = a; this.rappels.hud(this.hudDuel(this.dernierHud)); } } }
    }
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.decor(ctx);
    ctx.save();
    if (this.fx.secousse > 0) { const a = this.fx.secousse * 18; ctx.translate((Math.random() - 0.5) * a, (Math.random() - 0.5) * a); }
    if (this.haut) ctx.translate(0, this.haut);
    this.jeu?.dessiner(ctx);
    this.fx.dessiner(ctx, this.L, this.H);
    ctx.restore();
  };

  /** Décor tropical animé : ciel, soleil, nuages, pitons en silhouette, feuillage. */
  private decor(ctx: CanvasRenderingContext2D) {
    const { L } = this, H = this.Hp, th = this.def.theme;
    if (this.decorPei) { this.decorPei.dessiner(ctx, L, H, this.temps); return; }
    const fond = cacheImages.get("fond:" + this.def.id);
    if (fond && fond.complete && fond.naturalWidth > 0) {
      // fond aquarelle : recadré pour couvrir l'écran, avec une très lente respiration
      const cale = this.def.fondHaut;
      const z = cale ? (this.def.fondZoom ?? 1) : 1.04 + 0.02 * Math.sin(this.temps * 0.12);
      const s = Math.max(L / fond.naturalWidth, H / fond.naturalHeight) * z;
      const w = fond.naturalWidth * s, h = fond.naturalHeight * s;
      ctx.drawImage(fond, (L - w) / 2 + (cale ? 0 : Math.sin(this.temps * 0.07) * L * 0.01), cale ? cale(L, H, h) : (H - h) / 2, w, h);
      ctx.fillStyle = "rgba(255,250,240,0.12)"; ctx.fillRect(0, 0, L, H);
      const v = ctx.createRadialGradient(L / 2, H / 2, Math.min(L, H) * 0.4, L / 2, H / 2, Math.max(L, H) * 0.8);
      v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.22)");
      ctx.fillStyle = v; ctx.fillRect(0, 0, L, H);
      return;
    }
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, th.haut); g.addColorStop(1, th.bas);
    ctx.fillStyle = g; ctx.fillRect(0, 0, L, H);
    if (th.soleil) {
      const sg = ctx.createRadialGradient(L * 0.8, H * 0.15, 0, L * 0.8, H * 0.15, H * 0.35);
      sg.addColorStop(0, th.soleil); sg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = sg; ctx.fillRect(0, 0, L, H);
    }
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    for (const n of this.nuages) {
      const x = ((n.x + this.temps * n.v) % 1.3) * L * 1.1 - L * 0.15, y = n.y * H, s = n.s * Math.min(L, H) * 0.06;
      ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.arc(x + s, y - s * 0.4, s * 1.2, 0, 7); ctx.arc(x + s * 2.1, y, s * 0.9, 0, 7); ctx.fill();
    }
    th.collines.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(0, H);
      const base = H * (0.62 + i * 0.1), amp = H * (0.12 - i * 0.03);
      for (let x = 0; x <= L; x += 20) {
        const y = base - amp * (0.5 + 0.5 * Math.sin(x / L * (3 + i * 2) + i * 1.7 + this.temps * 0.02 * (i + 1))) - amp * 0.4 * Math.sin(x / L * 11 + i);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(L, H); ctx.closePath(); ctx.fill();
    });
    const v = ctx.createRadialGradient(L / 2, H / 2, Math.min(L, H) * 0.35, L / 2, H / 2, Math.max(L, H) * 0.75);
    v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.3)");
    ctx.fillStyle = v; ctx.fillRect(0, 0, L, H);
  }

  detruire() {
    this.perf.detruire();          // boucle, écouteurs et minuteries : tout est arrêté
    this.obs.disconnect();
    this.jeu?.detruire?.();
    this.jeu = null;
    this.fx = new Effets();
    this.sons.detruire();
    this.kw.detruire();
    libererCanvas(this.cv);        // iOS : rend la mémoire du canvas tout de suite
    // Images propres à ce jeu (fond aquarelle, images spéciales, photos) : libérées en partant.
    // Les visuels de fruits communs à presque tous les jeux restent en cache.
    const propres = ["fond:" + this.def.id, ...Object.keys(this.def.images || {})];
    if (this.def.visuels === "photos") for (const p of PHOTOS) propres.push("photo:" + p.id);
    libererImages(propres);
  }
}

/** Calcule les étoiles d'après un score et trois paliers. */
export const etoilesPour = (score: number, paliers: [number, number, number]) => (score >= paliers[2] ? 3 : score >= paliers[1] ? 2 : score >= paliers[0] ? 1 : 0);

/** Jeux qui ont reçu leur fond aquarelle (fichier public/jeux/fonds/<id>.webp). */
export const FONDS_AQUARELLE = new Set<string>([
  "marche-des-jus", "fusion-pei", "bazar-krush", "2048-pei", "memory-pei", "kel-fri-sa", "trie-le-bazar", "rekolt-la", "let-melanze", "marchand-du-bazar",
  "kosa-in-shoz", "zarlor", "oussa-i-le", "memory-lontan", "ramasse-les-letchis", "cari-parfait", "gardiens-de-l-ile", "expressions-a-recoller", "case-bleue", "usine-de-canne", "fournaise-escape", "coulee-de-lave",
]);
/** Version des décors refaits : changer le chiffre force les appareils à retélécharger l'image (cache « d'abord »). */
const VERSIONS_FOND: Record<string, number> = { "rekolt-la": 2, "fusion-pei": 2, "marche-des-jus": 2 };
export const cheminFond = (id: string) => `/jeux/fonds/${id}.webp${VERSIONS_FOND[id] ? `?v=${VERSIONS_FOND[id]}` : ""}`;

export const THEMES: Record<string, Theme> = {
  marche: { haut: "#ffcf8a", bas: "#e9845a", collines: ["#c8644a", "#9e4a3a", "#6e3226"], soleil: "rgba(255,240,180,0.8)" },
  lagon: { haut: "#8fe0ff", bas: "#2aa6c8", collines: ["#2f8f6a", "#1f6a52", "#14473a"], soleil: "rgba(255,255,220,0.8)" },
  jardin: { haut: "#bff0a8", bas: "#5aa848", collines: ["#3f8a3a", "#2c6a2c", "#1c4a20"], soleil: "rgba(255,255,200,0.7)" },
  coucher: { haut: "#ff9a8a", bas: "#7a3a8a", collines: ["#5a2a6a", "#40204e", "#2a1436"], soleil: "rgba(255,210,160,0.8)" },
  nuit: { haut: "#1e2a5a", bas: "#3a2a5a", collines: ["#2a2048", "#1e1838", "#141028"], soleil: "rgba(255,240,200,0.35)" },
  case: { haut: "#a8e6e0", bas: "#4ab0a0", collines: ["#3a8a6a", "#2c6a50", "#1e4a38"], soleil: "rgba(255,250,210,0.7)" },
};
