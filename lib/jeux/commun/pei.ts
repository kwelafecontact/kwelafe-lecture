// Socle « péi » des jeux refaits (nov. 2026) : pont vers KwFX v4.1 et décor réunionnais en plusieurs plans.
// Le jeu dit ce qui se passe ; KwFX choisit effets, lumières et sons.
import { vibrer, lireProfil, REGLAGE_PROFIL } from "./profils";
import { lireReglages } from "@/lib/reglages";
/** Résolution des effets KwFX selon le profil choisi (1,5 par défaut, comme avant). */
const dprKwfx = () => { const p = lireProfil(); return p === "auto" ? 1.5 : Math.min(1.5, REGLAGE_PROFIL[p].dpr) * (p === "ultra" ? 4 / 3 : 1); };
import { DECORS_IMAGES } from "./decors";

export type Mode = "trankil" | "probleme";
export const NOMS_MODE: Record<Mode, string> = { trankil: "Mi vé zoué trankil", probleme: "Mi rode problèm" };
export type Retour = { m: number; pepite: boolean; objet: unknown };
type Etape = Record<string, unknown> & { outil: string };

const SONS = "/jeux-3d/commun/kwfx-sons/";
const SONS_KW = ["bonne", "combo", "erreur", "coupe", "pepite", "niveau", "victoire", "defaite", "clic", "presque", "debut", "eclat", "bulles", "volcan", "impact", "oiseau", "vent"];
/** Bruitages propres aux jeux refaits (fichiers ajoutés dans kwfx-sons/pei/). */
export const SONS_PEI: string[] = ["van", "mixeur", "pieces", "bertel", "pop", "echange", "plop", "petales", "tink", "cueille", "juste", "faux", "decouverte", "parchemin", "souffle", "parfait", "doux", "mariage", "grandevent", "caisse", "etoile", "cristal", "tresor"];
/** Ambiances en boucle (ElevenLabs, sans voix) : jardin créole, lagon, veillée. */
export type Ambiance = "jardin" | "lagon" | "veillee" | "volcan" | "aucune";

let chargement: Promise<void> | null = null;
function chargerKwFX(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  const w = window as any;
  if (w.KwFX && parseFloat(w.KwFX.version) >= 4) return Promise.resolve();
  if (!chargement) chargement = new Promise((ok) => {
    const s = document.createElement("script");
    s.src = "/jeux-3d/commun/kwelafe-fx.js?v=47"; s.async = true;
    s.onload = () => ok(); s.onerror = () => ok();
    document.head.appendChild(s);
  });
  return chargement;
}

/** Effets propres aux jeux refaits, ajoutés à la bibliothèque KwFX (une seule fois). */
const SYSTEMES: [string, Record<string, unknown>[], string][] = [
  ["alizePei", [{ nb: 26, sprite: "petale", zone: "ligne", vie: [0.9, 1.6], vitesse: [260, 520], angle: [-12, 8], taille: [6, 12], couleur: "#9BD86A", gravite: 40 },
    { nb: 14, sprite: "doux", zone: "ligne", vie: [0.5, 1], vitesse: [320, 600], angle: [-6, 6], taille: [3, 6], couleur: "#FFFFFF", melange: "add" }], "Rafale d'alizé"],
  ["vannagePei", [{ nb: 40, sprite: "rect", vie: [0.6, 1.3], vitesse: [120, 340], angle: [-150, -30], taille: [3, 7], couleur: "#E8C56A", gravite: 420 },
    { nb: 16, sprite: "doux", vie: [0.5, 0.9], vitesse: [60, 160], angle: [-140, -40], taille: [8, 16], couleur: "#FFF1C2", melange: "add" }], "Coup de van"],
  ["lusiolPei", [{ nb: 18, sprite: "doux", zone: "cercle", vie: [1.2, 2.4], vitesse: [10, 46], taille: [4, 9], couleur: "#D8FF6A", gravite: -14, melange: "add" },
    { nb: 6, sprite: "etoile", zone: "cercle", vie: [0.8, 1.4], vitesse: [20, 60], taille: [5, 9], couleur: "#FFF7A8", melange: "add" }], "Envol de lucioles"],
  ["mareePei", [{ nb: 36, sprite: "bulle", zone: "ligne", vie: [0.9, 1.7], vitesse: [60, 190], angle: [-110, -70], taille: [5, 13], couleur: "#BFF3FF", gravite: -60 },
    { nb: 22, sprite: "goutte", zone: "ligne", vie: [0.5, 1], vitesse: [140, 300], angle: [-130, -50], taille: [4, 8], couleur: "#3EC5E0", gravite: 520 }], "Vague de marée"],
  ["envolPei", [{ nb: 12, sprite: "petale", vie: [0.6, 1.1], vitesse: [90, 220], angle: [-150, -30], taille: [4, 8], couleur: "#EDE6DA", gravite: -20 },
    { nb: 6, sprite: "doux", vie: [0.4, 0.8], vitesse: [40, 120], angle: [-140, -40], taille: [6, 12], couleur: "#FFFFFF", melange: "add" }], "Envol de zoizo blan"],
  ["brumePei", [{ nb: 22, sprite: "fumee", zone: "cercle", vie: [1.2, 2.2], vitesse: [14, 50], taille: [40, 90], couleur: "#EAF2F5", gravite: -10 }], "Brume des Hauts"],
  ["lavePei", [{ nb: 34, sprite: "etincelle", vie: [0.6, 1.3], vitesse: [160, 420], angle: [-150, -30], taille: [4, 9], couleur: "#FF7A2E", gravite: 520, melange: "add" },
    { nb: 10, sprite: "fumee", vie: [1, 1.8], vitesse: [20, 70], angle: [-110, -70], taille: [30, 60], couleur: "#3A2A26", gravite: -30 }], "Réveil du volcan"],
  // Coulée de lave (déc. 2026) : panache blanc de la lave qui entre dans la mer, cendres, braises et bombes volcaniques
  ["vapeurPei", [{ nb: 10, sprite: "fumee", zone: "point", vie: [1.4, 2.4], vitesse: [30, 80], angle: [-104, -76], taille: [22, 46], couleur: "#E2E9EC", gravite: -30 }], "Panache de vapeur"],
  ["cendresPei", [{ nb: 16, sprite: "doux", zone: "ecran-haut", vie: [3, 5], vitesse: [18, 54], angle: [68, 112], taille: [2, 4.5], couleur: "#7A6E74", gravite: 8 }], "Cendres du volcan"],
  ["braisesPei", [{ nb: 14, sprite: "etincelle", zone: "ligne", vie: [1, 2.2], vitesse: [30, 110], angle: [-120, -60], taille: [2, 5], couleur: "#FF8A3C", gravite: -50, melange: "add" }], "Braises qui montent"],
  ["bombePei", [{ nb: 18, sprite: "etincelle", vie: [0.9, 1.6], vitesse: [220, 520], angle: [-120, -60], taille: [5, 11], couleur: "#FF6A1F", gravite: 640, melange: "add" },
    { nb: 6, sprite: "fumee", vie: [1, 1.8], vitesse: [40, 110], angle: [-110, -70], taille: [26, 56], couleur: "#2F2428", gravite: -24 }], "Bombes volcaniques"],
  ["koudminPei", [{ nb: 30, sprite: "piece", vie: [0.8, 1.4], vitesse: [140, 360], angle: [-140, -40], taille: [7, 12], couleur: "#FFD23F", gravite: 520 },
    { nb: 12, sprite: "etoile", vie: [0.6, 1.1], vitesse: [80, 220], taille: [6, 12], couleur: "#FFFFFF", melange: "add" }], "Koudmin"],
];

/** Pont vers le directeur d'effets : tout appel est sans danger tant que KwFX n'est pas chargé. */
/** Effets signature d'un thème KwFX (listes de noms d'effets). */
export type SigFx = Partial<Record<"succes" | "grand" | "erreur" | "victoire", string[]>>;

const VIBRATIONS: Record<string, number | number[]> = { bonne: 12, trouve: 12, coupe: 12, pepite: [16, 40, 16], erreur: 28, niveau: [20, 50, 20], record: [20, 60, 20, 60, 30], victoire: [20, 60, 20, 60, 30] };

export class Kw {
  d: any = null;
  ml: any = null;
  mode: Mode = "trankil";
  private sons = true;
  private amb: HTMLAudioElement | null = null; private ambNom = "";
  constructor(private conteneur: HTMLElement, private idJeu: string, private theme = "fruits", private complement = false, private sig: SigFx | null = null, private ia = false) {}
  private iaBranchee = false;
  /** iakwfx v2 « Maître de jeu » (jeux qui le demandent) : mesure le plaisir de jeu et ajoute de petits effets légers et réversibles.
   *  Réglage prudent : filtres de sécurité seulement, jamais de voix, d'achat ni de pression ; ne bloque jamais le jeu.
   *  Pour l'éditeur : ouvrir le jeu avec ?iakwfx=1 affiche le tableau de bord (note sur 100, boutons à problème). */
  private async brancherIa() {
    if (!this.ia || this.iaBranchee || !this.d || typeof document === "undefined") return;
    this.iaBranchee = true;
    try {
      if (!(window as any).KwFX?.iakwfx?.maitre) for (const n of ["kwelafe-fx-iakwfx-catalogue.js", "kwelafe-fx-iakwfx.js", "kwelafe-fx-iakwfx-maitre.js"]) {
        await new Promise<void>((ok) => { const s = document.createElement("script"); s.src = "/jeux-3d/commun/" + n + "?v=1"; s.async = false; s.onload = () => ok(); s.onerror = () => ok(); document.head.appendChild(s); });
      }
      if (!this.conteneur.isConnected || !this.d.iakwfx || !(window as any).KwFX?.iakwfx?.maitre) return;
      this.d.iakwfx({ jeu: this.idJeu }).maitre({ auto: true, journal: false, sans: ["echoTouche", "relanceCreux", "etincelleSurprise", "barreObjectif"] });
    } catch (e) { console.error(e); this.iaBranchee = false; }
  }
  /** Remplace les effets signature du thème pour ce jeu seulement (ex. étoiles au lieu du jus). */
  private signature() {
    if (!this.d || !this.sig) return;
    this.d.theme = { ...this.d.theme, sig: { ...this.d.theme.sig, ...this.sig } };
  }

  async preparer(mode: Mode, nuit = 0) {
    this.mode = mode;
    await chargerKwFX();
    const K = (window as any).KwFX;
    if (!K || !this.conteneur.isConnected) return;
    for (const [nom, couches, titre] of SYSTEMES) { try { K.definirSysteme(nom, couches, { nom: titre, remplacer: true }); } catch { /* déjà là */ } }
    const pack: Record<string, string> = {};
    for (const n of SONS_KW) pack[n] = SONS + n + ".mp3";
    for (const n of SONS_PEI) pack[n] = SONS + "pei/" + n + ".mp3";
    try {
      if (!this.d) this.d = K.init({ theme: this.theme, public: "enfant", mode, support: "web", jeu: this.idJeu, conteneur: this.conteneur, sonsPack: pack, sons: this.sons, dprMax: dprKwfx(), reduireAnimations: !lireReglages().animations, hautMessages: "30%", echelleMessages: 0.62, complement: this.complement });
      else { this.d.regler({ mode, sons: this.sons }); this.d.reinitialiser(); }
      if (this.sig && !this.d._sigKw) {   // regler() recharge le thème : on réapplique la signature à chaque fois
        const regler = this.d.regler.bind(this.d);
        this.d.regler = (o: unknown) => { const r = regler(o); this.signature(); return r; };
        this.d._sigKw = true;
      }
      this.signature();
    } catch (e) { console.error(e); this.d = null; return; }
    this.eclairage(nuit);
    void this.brancherIa();
  }
  /** megaLumieres : nuit de 0 (plein jour) à 1 ; les calques restent sous l'interface du jeu. */
  eclairage(nuit: number, duree = 1200) {
    if (!this.d) return;
    try {
      if (!this.ml) this.ml = this.d.megaLumieres({ nuit, z: 3, rebond: 0.45, sol: "#B05A34" });
      else this.ml.regler({ nuit, duree });
    } catch (e) { console.error(e); this.ml = null; }
  }
  /** Signale un événement du jeu. Renvoie le multiplicateur et la pépite décidés par KwFX. */
  ev(type: string, x?: number, y?: number, extra: Record<string, unknown> = {}): Retour {
    // Retour tactile léger (si l'appareil le permet et si le joueur ne l'a pas coupé)
    const vib = VIBRATIONS[type]; if (vib) vibrer(vib);
    if (!this.d) return { m: 1, pepite: false, objet: null };
    try {
      const r = this.d.evenement(type, x == null ? extra : { x, y, ...extra }) || {};
      if (x != null && y != null && (type === "bonne" || type === "coupe" || type === "trouve" || type === "pepite")) this.eclat(x, y, (extra.couleur as string) || "#FFE9B5");
      return { m: Math.max(1, Math.round(r.multiplicateur || 1)), pepite: !!r.pepite, objet: r.objet || null };
    } catch (e) { console.error(e); return { m: 1, pepite: false, objet: null }; }
  }
  joue(nom: string, x?: number, y?: number, opts: Record<string, unknown> = {}) { try { this.d?.joue(nom, x == null ? opts : { x, y, ...opts }); } catch (e) { console.error(e); } }
  son(nom: string) { try { if (SONS_PEI.includes(nom)) { if (this.sons && !this.d?.audio?.echantillon(nom, {})) this.d?.son("clic"); } else this.d?.son(nom); } catch { /* rien */ } }
  /** Ambiance sonore en boucle, douce, sans voix. null pour l'arrêter. */
  ambiance(nom: Ambiance | null) {
    if ((nom || "") === this.ambNom) return;
    this.ambNom = nom || "";
    if (this.amb) { this.amb.pause(); this.amb.src = ""; this.amb = null; }
    if (!nom || nom === "aucune" || typeof Audio === "undefined") return;
    const a = new Audio(nom === "volcan" ? SONS + "volcan.mp3" : SONS + "pei/" + nom + ".mp3"); a.loop = true; a.volume = nom === "volcan" ? 0.28 : 0.2; this.amb = a;
    if (this.sons) a.play().catch(() => { /* le navigateur attend un toucher */ });
  }
  onoma(texte: string, x: number, y: number, k = 0.7) { this.joue("onomatopee", x, y, { texte, intensite: k }); }
  banniere(texte: string, k = 0.6) { this.joue("banniere", undefined, undefined, { texte, intensite: k }); }
  /** Météo KwFX (pluie, orage, cyclone, alize, ventFort) avec son et éclairs ; null pour le beau temps. */
  meteo(nom: string | null, force = 1) { if (nom === this.meteoNom && (nom === null || force === this.meteoForce)) return; this.meteoNom = nom; this.meteoForce = force;
    try {
      this.d?.meteo(nom, { force });
      // pas de banc de brume devant le plateau : les fruits doivent rester lisibles sous la pluie
      const b = this.d?._brumes?.devant; if (b && b._meteo && b.api) b.api.arreter(0);
    } catch { /* rien */ }
  }
  private meteoNom: string | null = null; private meteoForce = 1;
  /** Séquence d'effets en données (vérifiée par KwFX avant d'être jouée). */
  plan(etapes: Etape[]) { try { const p = this.d?.executer(etapes); if (p && p.catch) p.catch((e: unknown) => console.error(e)); } catch (e) { console.error(e); } }
  /** Petit éclat de lumière qui éclaire le décor puis s'éteint. */
  eclat(x: number, y: number, couleur = "#FFE9B5", rayon = 150, duree = 520) {
    if (!this.ml) return;
    try { const l = this.ml.lumiere(x, y, { couleur, rayon, force: 0.9, scintille: 0.15 }); l.eteindre(duree); } catch { /* rien */ }
  }
  /** Lumière durable (lampe, luciole guidée) : renvoie l'objet lumière de KwFX ou null. */
  lampe(x: number, y: number, o: Record<string, unknown> = {}) { try { return this.ml ? this.ml.lumiere(x, y, { couleur: "#FFC46B", rayon: 170, scintille: 0.2, ...o }) : null; } catch { return null; } }
  lucioles(n: number) { try { this.ml?.lucioles(n); } catch { /* rien */ } }
  transition(type: "vague" | "lave" | "cyclone" | "pailleenqueue") { this.joue("transition", undefined, undefined, { type }); }
  fige(): boolean { try { return !!this.d?.estFige(); } catch { return false; } }
  /** Grand moment : combo maximal. */
  comboMax(x: number, y: number, texte = "OTÉ !") {
    this.plan([{ outil: "joue", nom: "hitstop", duree: 90 }, { outil: "joue", nom: "lignes", x, y, intensite: 0.8 }, { outil: "joue", nom: "onomatopee", x, y, texte, intensite: 0.9 },
      { outil: "joue", nom: "aura", x, y, intensite: 0.8 }, { outil: "son", nom: "combo" }]);
  }
  /** Fin de niveau puis victoire, en séquence. */
  victoire(L: number, H: number) {
    this.plan([{ outil: "evenement", type: "victoire" }, { outil: "joue", nom: "plan", x: L / 2, y: H * 0.42, duree: 700 }, { outil: "attendre", ms: 250 },
      { outil: "joue", nom: "confettis", x: L / 2, y: H * 0.2, intensite: 0.9 }, { outil: "joue", nom: "koudminPei", x: L / 2, y: H * 0.5, intensite: 0.8 }]);
  }
  finPartie(score: number) { try { return this.d?.finPartie(score) || null; } catch { return null; } }
  activerSons(v: boolean) { this.sons = v; try { this.d?.regler({ sons: v }); } catch { /* rien */ } if (this.amb) { if (v) this.amb.play().catch(() => {}); else this.amb.pause(); } }
  pause(p: boolean) { try { if (p) this.d?.pause(); else this.d?.reprendre(); } catch { /* rien */ } if (this.amb) { if (p || !this.sons) this.amb.pause(); else this.amb.play().catch(() => {}); } }
  detruire() { try { this.d?.detruire(); } catch { /* rien */ } this.d = null; this.ml = null; this.ambiance(null); }
}

// ---------------------------------------------------------------------------
// Décor réunionnais en quatre plans : ciel, relief, végétation, premier plan
// ---------------------------------------------------------------------------
export type Lieu = "marche" | "lagon" | "hauts" | "jardin" | "kaz" | "volcan" | "phare" | "bazar";
export type Heure = "jour" | "soir" | "veillee";
export type ZoneJeu = { x: number; y: number; w: number; h: number };
/** zone : rectangle occupé par le plateau du jeu, pour que le décor place son sujet à côté ou au-dessus, jamais caché derrière. */
export type ConfigDecor = { lieu: Lieu; heure: Heure; zone?: (L: number, H: number) => ZoneJeu };
const CIELS: Record<Heure, [string, string, string]> = {
  jour: ["#3FA9E0", "#9ADCF5", "#FFF4DC"],
  soir: ["#F28A5B", "#FFC27A", "#FFE9B5"],
  veillee: ["#0E1B3D", "#27305E", "#5A3F6B"],
};
const RELIEFS: Record<Heure, [string, string]> = { jour: ["#6FA98C", "#2E7D4F"], soir: ["#A5647A", "#5A2A4A"], veillee: ["#1D2A52", "#101A36"] };

function bruit(i: number, graine: number) { const s = Math.sin(i * 127.1 + graine * 311.7) * 43758.5453; return s - Math.floor(s); }

export class DecorPei {
  private imgs: Partial<Record<"ciel" | "relief" | "vegetation" | "premier-plan", HTMLImageElement>> = {};
  private feuilles = Array.from({ length: 9 }, (_, i) => ({ x: bruit(i, 1), y: bruit(i, 2), v: 0.03 + bruit(i, 3) * 0.05, r: bruit(i, 4) * 6 }));
  private nuages = Array.from({ length: 5 }, (_, i) => ({ x: bruit(i, 5), y: 0.06 + bruit(i, 6) * 0.2, s: 0.7 + bruit(i, 7) * 0.8, v: 0.006 + i * 0.003 }));
  heure: Heure;
  /** Temps qu'il fait, réglé par le jeu : vent de 0 (calme) à 1 (tempête), ciel couvert de 0 à 1. Le décor y va en douceur. */
  ventCible = 0; couvertCible = 0;
  private vent = 0; private couvert = 0; private souffle = 0; private tPrec = 0;
  constructor(private id: string, public cfg: ConfigDecor) {
    this.heure = cfg.heure;
    for (const plan of DECORS_IMAGES[id] || []) { const im = new Image(); im.decoding = "async"; im.src = `/jeux/decors/${id}/${plan}.webp`; this.imgs[plan] = im; }
  }
  private pret(p: "ciel" | "relief" | "vegetation" | "premier-plan") { const im = this.imgs[p]; return im && im.complete && im.naturalWidth > 0 ? im : null; }
  private couvre(ctx: CanvasRenderingContext2D, im: HTMLImageElement, L: number, H: number, dx: number, bas = true) {
    const s = Math.max(L / im.naturalWidth, bas ? 0 : H / im.naturalHeight) * 1.06, w = im.naturalWidth * s, h = im.naturalHeight * s;
    ctx.drawImage(im, (L - w) / 2 + dx, bas ? H - h : (H - h) / 2, w, h);
  }

  dessiner(ctx: CanvasRenderingContext2D, L: number, H: number, t: number) {
    const h = this.heure, [c0, c1, c2] = CIELS[h], u = Math.min(L, H);
    const dt = Math.max(0, Math.min(0.1, t - this.tPrec)); this.tPrec = t;
    this.vent += (this.ventCible - this.vent) * Math.min(1, dt * 0.9); this.couvert += (this.couvertCible - this.couvert) * Math.min(1, dt * 0.7);
    this.souffle += dt * (1 + this.vent * 3.2);   // horloge du vent : tout ce qui flotte va plus vite quand il souffle
    const cv = this.couvert, clair = 1 - cv;
    // ---- plan 1 : ciel
    const ciel = this.pret("ciel");
    if (ciel) this.couvre(ctx, ciel, L, H, Math.sin(t * 0.03) * 6, false);
    else {
      const g = ctx.createLinearGradient(0, 0, 0, H * 0.75);
      g.addColorStop(0, c0); g.addColorStop(0.6, c1); g.addColorStop(1, c2);
      ctx.fillStyle = g; ctx.fillRect(0, 0, L, H);
      const sx = L * (h === "soir" ? 0.72 : 0.8), sy = H * (h === "soir" ? 0.3 : 0.13), sr = u * 0.07;
      const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr * 5);
      sg.addColorStop(0, h === "veillee" ? "rgba(230,236,255,0.5)" : "rgba(255,246,200,0.9)"); sg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.globalAlpha = 0.15 + 0.85 * clair; ctx.fillStyle = sg; ctx.fillRect(0, 0, L, H * 0.7);
      ctx.globalAlpha = Math.max(0, clair * 1.15 - 0.15);
      ctx.fillStyle = h === "veillee" ? "#EEF1FF" : "#FFF7D6"; ctx.beginPath(); ctx.arc(sx, sy, sr * (h === "veillee" ? 0.8 : 1), 0, 7); ctx.fill();
      if (h === "veillee") {   // la lune : ses mers grises et un halo qui respire
        ctx.fillStyle = "rgba(170,180,215,0.55)"; for (const [mx, my, mr] of [[-0.28, -0.2, 0.2], [0.2, 0.12, 0.26], [-0.1, 0.36, 0.13], [0.34, -0.34, 0.1]]) { ctx.beginPath(); ctx.arc(sx + mx * sr * 0.8, sy + my * sr * 0.8, mr * sr * 0.8, 0, 7); ctx.fill(); }
        ctx.strokeStyle = `rgba(230,236,255,${0.18 + 0.08 * Math.sin(t * 0.8)})`; ctx.lineWidth = sr * 0.12; ctx.beginPath(); ctx.arc(sx, sy, sr * 1.25, 0, 7); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (h === "veillee") { ctx.fillStyle = "#fff"; for (let i = 0; i < 40; i++) { ctx.globalAlpha = clair * (0.35 + 0.5 * Math.abs(Math.sin(t * (0.6 + bruit(i, 8)) + i))); ctx.fillRect(bruit(i, 9) * L, bruit(i, 10) * H * 0.45, 2, 2); } ctx.globalAlpha = 1; }
    }
    if (cv > 0.02) {   // ciel qui se couvre : chape grise, plus sombre la nuit
      const gc = ctx.createLinearGradient(0, 0, 0, H * 0.75), k = h === "veillee" ? "22,26,44" : h === "soir" ? "84,74,92" : "96,106,124";
      gc.addColorStop(0, `rgba(${k},${0.85 * cv})`); gc.addColorStop(1, `rgba(${k},${0.45 * cv})`); ctx.fillStyle = gc; ctx.fillRect(0, 0, L, H * 0.75);
    }
    const derive = this.souffle * 0.35 + t * 0.65;
    for (let passe = 0; passe < (cv > 0.35 ? 2 : 1); passe++) {
      ctx.fillStyle = passe ? `rgba(${h === "veillee" ? "34,40,62" : "74,82,102"},${0.75 * cv})` : h === "veillee" ? "rgba(120,130,190,0.25)" : h === "soir" ? "rgba(255,225,200,0.7)" : cv > 0.5 ? "rgba(196,204,216,0.85)" : "rgba(255,255,255,0.8)";
      for (const n of this.nuages) {
        const x = (((n.x + passe * 0.37 + derive * n.v) % 1.3) + 1.3) % 1.3 * L * 1.15 - L * 0.2, y = (n.y + passe * 0.05) * H, s = n.s * u * 0.055 * (1 + cv * 0.9 + passe * 0.5);
        ctx.beginPath(); ctx.ellipse(x, y, s * 1.6, s * 0.7, 0, 0, 7); ctx.ellipse(x + s * 1.3, y - s * 0.35, s * 1.3, s * 0.8, 0, 0, 7); ctx.ellipse(x + s * 2.6, y, s * 1.2, s * 0.6, 0, 0, 7); ctx.fill();
      }
    }
    // paille-en-queue qui plane (il se met à l'abri quand le temps se gâte)
    if (h !== "veillee" && cv < 0.5 && this.vent < 0.7) for (let k = 0; k < 2; k++) {
      const p = ((t * (0.035 + k * 0.012) + k * 0.47) % 1.4) - 0.2, x = p * L, y = H * (0.14 + k * 0.07) + Math.sin(t * 0.9 + k * 2) * u * 0.02, s = u * 0.022, a = Math.sin(t * 5 + k) * 0.5;
      ctx.strokeStyle = "#fff"; ctx.lineWidth = Math.max(1.5, s * 0.22); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x - s * 1.5, y - s * (0.5 + a)); ctx.quadraticCurveTo(x - s * 0.6, y - s * 0.2, x, y); ctx.quadraticCurveTo(x + s * 0.6, y - s * 0.2, x + s * 1.5, y - s * (0.5 + a));
      ctx.moveTo(x, y); ctx.lineTo(x - s * 2.6, y + s * 0.5); ctx.stroke();
    }
    // ---- plan 2 : relief (pitons et remparts), avec un lent glissement
    const relief = this.pret("relief");
    if (relief) this.couvre(ctx, relief, L, H, Math.sin(t * 0.05) * 10);
    else RELIEFS[h].forEach((c, i) => {
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, H);
      const base = H * (0.5 + i * 0.09), amp = H * (0.2 - i * 0.07), dx = Math.sin(t * 0.05 + i) * (6 + i * 8);
      for (let x = -20; x <= L + 20; x += 16) {
        const q = (x + dx) / L, piton = Math.max(0, 1 - Math.abs(q - (0.3 + i * 0.4)) * (2.4 - i)) ** 1.6;
        ctx.lineTo(x, base - amp * (piton * 0.9 + 0.25 * Math.sin(q * 9 + i * 2) + 0.08 * Math.sin(q * 31 + i)));
      }
      ctx.lineTo(L, H); ctx.closePath(); ctx.fill();
    });
    this.lieu(ctx, L, H, t, u);
    // ---- plan 3 : végétation
    const veg = this.pret("vegetation");
    if (veg) this.couvre(ctx, veg, L, H, Math.sin(t * 0.08) * 16);
    else if (this.cfg.lieu === "bazar") this.bazarDevant(ctx, L, H, t, u);
    else {
      const sombre = h === "veillee" ? "#0C1A22" : h === "soir" ? "#2A3A2A" : "#1F6B3A";
      for (let i = this.cfg.lieu === "phare" ? 2 : 0; i < 4; i++) this.cocotier(ctx, L * (i < 2 ? 0.05 + i * 0.1 : 0.82 + (i - 2) * 0.1), H * 0.72, u * (0.2 + bruit(i, 11) * 0.08), t + i * 1.7, sombre, i % 2 ? 1 : -1);
      const sol = ctx.createLinearGradient(0, H * 0.68, 0, H);
      sol.addColorStop(0, h === "veillee" ? "#12241E" : h === "soir" ? "#5E5A32" : "#58A84A"); sol.addColorStop(1, h === "veillee" ? "#0A1512" : h === "soir" ? "#3A3420" : "#2E7D4F");
      ctx.fillStyle = sol; ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = 0; x <= L; x += 24) ctx.lineTo(x, H * 0.72 + Math.sin(x / L * 5 + 1) * H * 0.012);
      ctx.lineTo(L, H); ctx.closePath(); ctx.fill();
    }
    // ---- plan 4 : premier plan (grandes feuilles dans les coins, pétales de flamboyant)
    const premier = this.pret("premier-plan");
    if (premier) this.couvre(ctx, premier, L, H, Math.sin(t * 0.12) * 24);
    else {
      const f = h === "veillee" ? "#0A2018" : h === "soir" ? "#28482A" : "#1C7A3C";
      for (let k = 0; k < 2; k++) for (let j = 0; j < 3; j++) {
        const cote = k ? 1 : -1, x = k ? L + u * 0.02 : -u * 0.02, a = (k ? Math.PI : 0) + cote * (0.25 + j * 0.42) + Math.sin(t * 0.8 + j + k) * 0.05;
        ctx.save(); ctx.translate(x, H * 1.01); ctx.rotate(-Math.PI / 2 + (k ? -1 : 1) * (0.25 + j * 0.4) + Math.sin(t * 0.8 + j + k * 2) * 0.05);
        ctx.fillStyle = f; ctx.globalAlpha = 0.92; ctx.beginPath(); ctx.ellipse(u * 0.13, 0, u * 0.15, u * 0.045, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.12)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(u * 0.27, 0); ctx.stroke();
        ctx.restore(); void a;
      }
      ctx.fillStyle = h === "veillee" ? "rgba(216,255,106,0.8)" : "#E63946";
      for (const p of this.feuilles) {
        const y = ((p.y + t * p.v) % 1.1) * H, x = (p.x + Math.sin(t * 0.7 + p.r) * 0.03) * L, s = u * 0.008;
        ctx.save(); ctx.translate(x, y); ctx.rotate(t * 1.3 + p.r); ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.ellipse(0, 0, s * 1.6, s * 0.8, 0, 0, 7); ctx.fill(); ctx.restore();
      }
    }
    // voile léger pour que le jeu reste lisible
    const v = ctx.createRadialGradient(L / 2, H / 2, u * 0.35, L / 2, H / 2, Math.max(L, H) * 0.8);
    v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, h === "veillee" ? "rgba(0,0,0,0.45)" : "rgba(0,0,0,0.22)");
    ctx.fillStyle = v; ctx.fillRect(0, 0, L, H);
  }

  private cocotier(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, temps: number, c: string, sens: number) {
    const v = this.vent, penche = sens * t * 0.18 + Math.sin(temps * 0.6) * t * (0.02 + v * 0.05) - v * t * 0.22, hx = x + penche, hy = y - t + v * t * 0.04;
    ctx.strokeStyle = c; ctx.lineWidth = Math.max(3, t * 0.06); ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x, y + 6); ctx.quadraticCurveTo(x + penche * 0.2, y - t * 0.5, hx, hy); ctx.stroke();
    ctx.lineWidth = Math.max(2, t * 0.035);
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.5 + Math.sin(temps * 1.1 + i) * (0.06 + v * 0.16) - v * 0.5, l = t * 0.42;
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(hx + Math.cos(a) * l * 0.7, hy + Math.sin(a) * l * 0.7 - l * 0.2, hx + Math.cos(a) * l, hy + Math.sin(a) * l + l * 0.3); ctx.stroke();
    }
  }

  /** Le phare de Bel-Air à Sainte-Suzanne, vu depuis le front de mer : tour blanche tronconique, lanterne rouge, pointe de basalte, galets noirs. */
  private phare(ctx: CanvasRenderingContext2D, L: number, H: number, t: number, u: number) {
    const h = this.heure, nuit = h === "veillee", soir = h === "soir";
    const yH = H * 0.56, portrait = H > L;
    // ---- l'océan Indien jusqu'à l'horizon
    const g = ctx.createLinearGradient(0, yH, 0, H * 0.76);
    g.addColorStop(0, nuit ? "#10294A" : soir ? "#3F6E9A" : "#1B7FB5"); g.addColorStop(0.5, nuit ? "#163A5C" : soir ? "#5C8FA8" : "#2FA6C8"); g.addColorStop(1, nuit ? "#1E5062" : soir ? "#8DB7B0" : "#7FDCD8");
    ctx.fillStyle = g; ctx.fillRect(0, yH, L, H * 0.22);
    // reflet du soleil ou de la lune sur l'eau
    const sx = L * (soir ? 0.72 : 0.8);
    for (let i = 0; i < 9; i++) {
      const y = yH + (i + 0.6) * H * 0.016, w = u * (0.03 + i * 0.012) * (0.75 + 0.25 * Math.sin(t * 1.4 + i * 1.9));
      ctx.fillStyle = nuit ? `rgba(225,232,255,${0.28 - i * 0.02})` : soir ? `rgba(255,214,150,${0.5 - i * 0.04})` : `rgba(255,255,255,${0.32 - i * 0.025})`;
      ctx.fillRect(sx - w + Math.sin(t * 0.9 + i) * 4, y, w * 2, Math.max(2, H * 0.004));
    }
    // houle qui avance vers la côte
    ctx.lineCap = "round";
    for (let i = 0; i < 7; i++) {
      const p = (i + (t * 0.05) % 1) / 7, y = yH + p * p * H * 0.17, x = ((bruit(i, 12) + t * 0.012 * (i % 2 ? 1 : -1)) % 1 + 1) % 1 * L;
      ctx.strokeStyle = `rgba(255,255,255,${0.12 + p * 0.3})`; ctx.lineWidth = 1 + p * 2.5;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + u * 0.06, y - 2 - p * 3, x + u * (0.1 + p * 0.1), y); ctx.stroke();
    }
    // les deux récifs au large (la Marianne et le Cousin), avec leur écume
    for (let i = 0; i < 2; i++) {
      const x = L * (0.6 + i * 0.13), y = yH + H * (0.022 + i * 0.016), w = u * (0.03 - i * 0.008), e = 0.5 + 0.5 * Math.sin(t * 1.3 + i * 2.4);
      ctx.fillStyle = `rgba(255,255,255,${0.35 + e * 0.4})`; ctx.beginPath(); ctx.ellipse(x, y + w * 0.12, w * (1.25 + e * 0.25), w * 0.2, 0, 0, 7); ctx.fill();
      ctx.fillStyle = nuit ? "#0B1220" : "#2A2630"; ctx.beginPath(); ctx.moveTo(x - w, y + w * 0.1); ctx.quadraticCurveTo(x - w * 0.4, y - w * 0.45, x, y - w * 0.3); ctx.quadraticCurveTo(x + w * 0.6, y - w * 0.4, x + w, y + w * 0.1); ctx.closePath(); ctx.fill();
    }
    // ---- la pointe de Bel-Air : falaise de basalte coiffée d'herbe
    const z = this.cfg.zone?.(L, H), py = yH - H * 0.03;
    let px = L * (portrait ? 0.24 : 0.27), th = u * (portrait ? 0.36 : 0.3);
    if (z && z.x > u * 0.2) { px = z.x * 0.5; th = Math.min(u * 0.5, (py - H * 0.15) / 1.08); }          // paysage : le phare en entier, à gauche du plateau
    else if (z) { px = z.x + z.w * 0.2; th = Math.max(th, (py - z.y + 8) / 0.83); }                      // portrait : la lanterne dépasse au-dessus du plateau
    const bout = Math.max(L * (portrait ? 0.62 : 0.52), px + th * 0.9);
    const pointe = (dy: number) => {
      ctx.beginPath(); ctx.moveTo(-10, yH + H * 0.05);
      ctx.lineTo(-10, py - H * 0.012 + dy);
      ctx.quadraticCurveTo(px * 0.6, py - H * 0.02 + dy, px + u * 0.09, py + dy);
      ctx.quadraticCurveTo(bout * 0.86, py + H * 0.004 + dy, bout, yH + H * 0.012);
      ctx.quadraticCurveTo(bout * 0.7, yH + H * 0.045, -10, yH + H * 0.05); ctx.closePath();
    };
    ctx.fillStyle = nuit ? "#0A0F1A" : soir ? "#2B2230" : "#3A3338"; pointe(0); ctx.fill();
    ctx.save(); pointe(0); ctx.clip();
    ctx.fillStyle = nuit ? "#102A22" : soir ? "#4E5A34" : "#4E9A48"; pointe(0); ctx.fill();
    ctx.fillStyle = nuit ? "#0A0F1A" : soir ? "#2B2230" : "#3A3338"; ctx.beginPath(); ctx.moveTo(-10, H); pointe(H * 0.016); ctx.fill();   // la falaise sous l'herbe
    ctx.strokeStyle = nuit ? "rgba(60,80,110,0.35)" : "rgba(120,105,115,0.45)"; ctx.lineWidth = 1.5;                                  // orgues de basalte
    for (let i = 0; i < 16; i++) { const x = bout * (i + 0.5) / 16; ctx.beginPath(); ctx.moveTo(x, py + H * 0.02); ctx.lineTo(x + bruit(i, 21) * 5 - 2, yH + H * 0.05); ctx.stroke(); }
    ctx.restore();
    // écume au pied de la falaise
    ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = Math.max(2, u * 0.006);
    ctx.beginPath(); for (let x = 0; x <= bout + u * 0.03; x += 10) { const q = x / bout; ctx.lineTo(x, yH + H * (0.05 - 0.037 * q * q) + Math.sin(x * 0.05 + t * 1.8) * 2.2); } ctx.stroke();
    // ---- la maison du gardien et son mur d'enceinte
    const blanc = nuit ? "#8E9BBC" : soir ? "#FFE9D2" : "#FFFFFF", ombre = nuit ? "#56628A" : soir ? "#D9A98F" : "#D5DEE6";
    const mx = px - th * 0.36, mw = th * 0.3, mh = th * 0.13;
    ctx.fillStyle = ombre; ctx.fillRect(px - th * 0.6, py - th * 0.035, th * 1.0, th * 0.04);
    ctx.fillStyle = blanc; ctx.fillRect(mx - mw / 2, py - mh, mw, mh);
    ctx.fillStyle = ombre; ctx.fillRect(mx - mw / 2 - 2, py - mh - th * 0.014, mw + 4, th * 0.018);
    ctx.fillStyle = nuit ? "#FFC46B" : "#6A4A3A"; for (let i = 0; i < 2; i++) ctx.fillRect(mx - mw * 0.3 + i * mw * 0.42, py - mh * 0.72, mw * 0.16, mh * 0.42);
    // ---- la tour : colonne blanche qui s'affine vers le haut
    const b = th * 0.085, s = th * 0.058, yT = py - th * 0.8;
    const corps = ctx.createLinearGradient(px - b, 0, px + b, 0);
    corps.addColorStop(0, ombre); corps.addColorStop(0.55, blanc); corps.addColorStop(1, soir ? "#FFD9A8" : blanc);
    ctx.fillStyle = corps; ctx.beginPath(); ctx.moveTo(px - b, py + 2); ctx.lineTo(px - s, yT); ctx.lineTo(px + s, yT); ctx.lineTo(px + b, py + 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = ombre; ctx.fillRect(px - b * 1.18, py - th * 0.03, b * 2.36, th * 0.034);                              // socle
    ctx.fillStyle = nuit ? "#1A2238" : "#4A3A36";
    ctx.beginPath(); ctx.moveTo(px - b * 0.3, py + 1); ctx.lineTo(px - b * 0.3, py - th * 0.075); ctx.arc(px, py - th * 0.075, b * 0.3, Math.PI, 0); ctx.lineTo(px + b * 0.3, py + 1); ctx.closePath(); ctx.fill();   // porte
    for (let i = 0; i < 3; i++) ctx.fillRect(px - th * 0.008, py - th * (0.24 + i * 0.18), th * 0.016, th * 0.04);          // petites fenêtres
    // galerie à douze pans et garde-corps
    ctx.fillStyle = ombre; ctx.fillRect(px - s * 1.25, yT - th * 0.012, s * 2.5, th * 0.016);
    ctx.fillStyle = blanc; ctx.fillRect(px - s * 1.75, yT - th * 0.03, s * 3.5, th * 0.02);
    ctx.strokeStyle = nuit ? "#2A3352" : "#5A4A48"; ctx.lineWidth = Math.max(1, th * 0.006);
    ctx.beginPath(); ctx.moveTo(px - s * 1.7, yT - th * 0.07); ctx.lineTo(px + s * 1.7, yT - th * 0.07);
    for (let i = 0; i <= 6; i++) { const x = px - s * 1.7 + i * s * 3.4 / 6; ctx.moveTo(x, yT - th * 0.03); ctx.lineTo(x, yT - th * 0.07); }
    ctx.stroke();
    // lanterne vitrée, coupole rouge, paratonnerre
    const lw = s * 0.82, yL = yT - th * 0.03, lh = th * 0.1, allume = h !== "jour", feu = 0.5 + 0.5 * Math.cos(t * 0.9);
    ctx.fillStyle = allume ? `rgba(255,${226 + Math.round(feu * 20)},150,${0.75 + feu * 0.25})` : "#BFE3EE"; ctx.fillRect(px - lw, yL - lh, lw * 2, lh);
    ctx.strokeStyle = nuit ? "#2A3352" : "#5A4A48"; ctx.beginPath(); for (let i = 0; i <= 4; i++) { const x = px - lw + i * lw / 2; ctx.moveTo(x, yL - lh); ctx.lineTo(x, yL); } ctx.stroke();
    ctx.fillStyle = nuit ? "#7A2630" : "#D8322B"; ctx.beginPath(); ctx.moveTo(px - lw * 1.2, yL - lh); ctx.quadraticCurveTo(px - lw * 1.05, yL - lh - th * 0.075, px, yL - lh - th * 0.085); ctx.quadraticCurveTo(px + lw * 1.05, yL - lh - th * 0.075, px + lw * 1.2, yL - lh); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(px, yL - lh - th * 0.092, th * 0.012, 0, 7); ctx.fill();
    ctx.strokeStyle = nuit ? "#7A2630" : "#8A2A26"; ctx.beginPath(); ctx.moveTo(px, yL - lh - th * 0.1); ctx.lineTo(px, yL - lh - th * 0.15); ctx.stroke();
    // ---- le feu : halo et faisceaux qui balaient la mer, dès le soir
    if (allume) {
      const fy = yL - lh / 2, force = nuit ? 1 : 0.6;
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      const halo = ctx.createRadialGradient(px, fy, 0, px, fy, th * 0.3);
      halo.addColorStop(0, `rgba(255,236,170,${(0.55 + feu * 0.35) * force})`); halo.addColorStop(1, "rgba(255,236,170,0)");
      ctx.fillStyle = halo; ctx.fillRect(px - th * 0.3, fy - th * 0.3, th * 0.6, th * 0.6);
      for (let k = 0; k < 2; k++) {
        const c = Math.cos(t * 0.45 + k * Math.PI), sens = c >= 0 ? 1 : -1, long = Math.abs(c) * Math.max(L, H) * 0.75, ouv = th * (0.05 + (1 - Math.abs(c)) * 0.2);
        if (long < 4) continue;
        const fg = ctx.createLinearGradient(px, fy, px + sens * long, fy);
        fg.addColorStop(0, `rgba(255,240,185,${0.42 * force})`); fg.addColorStop(1, "rgba(255,240,185,0)");
        ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(px, fy - lh * 0.25); ctx.lineTo(px + sens * long, fy - ouv); ctx.lineTo(px + sens * long, fy + ouv); ctx.lineTo(px, fy + lh * 0.25); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    // ---- le front de mer : galets noirs roulés par la mer, puis la pelouse
    const yG = H * 0.7;
    ctx.fillStyle = nuit ? "#0C1018" : soir ? "#3A3238" : "#4A464C"; ctx.fillRect(0, yG, L, H * 0.05);
    for (let i = 0; i < 46; i++) {
      const x = bruit(i, 22) * L, y = yG + bruit(i, 23) * H * 0.03, r = u * (0.008 + bruit(i, 24) * 0.012), c = 28 + Math.floor(bruit(i, 25) * 46);
      ctx.fillStyle = nuit ? `rgb(${c * 0.4 | 0},${c * 0.45 | 0},${c * 0.6 | 0})` : `rgb(${c + (soir ? 22 : 8)},${c + 4},${c + 12})`;
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.5, r, bruit(i, 26) - 0.5, 0, 7); ctx.fill();
    }
    const va = 0.5 + 0.5 * Math.sin(t * 0.8), yV = yG - H * 0.006 + va * H * 0.012;       // la vague qui monte et se retire sur les galets
    ctx.fillStyle = nuit ? "rgba(40,90,110,0.55)" : "rgba(140,215,215,0.5)"; ctx.fillRect(0, yG - H * 0.012, L, yV - yG + H * 0.012);
    ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = Math.max(2, u * 0.007);
    ctx.beginPath(); for (let x = 0; x <= L + 12; x += 12) ctx.lineTo(x, yV + Math.sin(x * 0.045 + t * 1.2) * 2.5); ctx.stroke();
  }

  // ---- Le marché forain : bâches rayées, parasols, fanions, étals de fruits péi, bertels en vacoa
  private static readonly TOILES = ["#E63946", "#FFD23F", "#1FA3C4", "#2E9E5B", "#F28A5B", "#C2468F", "#7A4FD0"];
  private static readonly FRUITS = [["#C8243A", "#E0455A"], ["#F6A21E", "#FFC24A"], ["#7DBB2E", "#A5D84A"], ["#FFD23F", "#FFE680"], ["#E8642C", "#F58A4A"], ["#8E2A5A", "#B8467A"], ["#2E7D4F", "#4AA86A"]];
  /** Tas de fruits en pyramide, posé sur la ligne y. */
  private tas(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, k: number, rangs = 3) {
    const [c0, c1] = DecorPei.FRUITS[k % DecorPei.FRUITS.length], n = Math.max(3, rangs + 2), r = w / (n * 2);
    for (let j = 0; j < rangs; j++) for (let i = 0; i < n - j; i++) {
      const fx = x - w / 2 + r * (1 + j) + i * r * 2, fy = y - r - j * r * 1.62;
      ctx.fillStyle = (i + j) % 2 ? c0 : c1; ctx.beginPath(); ctx.arc(fx, fy, r * 1.04, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.32)"; ctx.beginPath(); ctx.arc(fx - r * 0.32, fy - r * 0.36, r * 0.3, 0, 7); ctx.fill();
    }
  }
  /** Ananas Victoria : petit, doré, couronne fine. */
  private ananas(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
    ctx.fillStyle = "#2E7D4F"; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x - s * 0.12, y - s * 1.0); ctx.quadraticCurveTo(x + i * s * 0.3, y - s * 1.5, x + i * s * 0.34, y - s * 1.85); ctx.quadraticCurveTo(x + i * s * 0.16, y - s * 1.4, x + s * 0.12, y - s * 1.0); ctx.fill(); }
    ctx.fillStyle = "#E9A227"; ctx.beginPath(); ctx.ellipse(x, y - s * 0.55, s * 0.42, s * 0.56, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(120,70,10,0.55)"; ctx.lineWidth = Math.max(1, s * 0.05);
    ctx.beginPath(); for (let i = -2; i <= 2; i++) { ctx.moveTo(x - s * 0.4, y - s * 0.55 + i * s * 0.22); ctx.lineTo(x + s * 0.4, y - s * 0.75 + i * s * 0.22); ctx.moveTo(x - s * 0.4, y - s * 0.75 + i * s * 0.22); ctx.lineTo(x + s * 0.4, y - s * 0.55 + i * s * 0.22); } ctx.stroke();
  }
  /** Un étal : piquets, bâche rayée à festons ou parasol, table nappée, fruits. */
  private etal(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, hh: number, i: number, t: number) {
    const toile = DecorPei.TOILES[i % 7], toile2 = DecorPei.TOILES[(i + 3) % 7], vent = Math.sin(t * 1.1 + i * 1.7) * (1 + this.vent * 5), nuit = this.heure !== "jour";
    ctx.lineCap = "round"; ctx.strokeStyle = "#7A4A2A"; ctx.lineWidth = Math.max(3, w * 0.022);
    ctx.beginPath(); ctx.moveTo(x - w * 0.46, y); ctx.lineTo(x - w * 0.46, y - hh); ctx.moveTo(x + w * 0.46, y); ctx.lineTo(x + w * 0.46, y - hh); ctx.stroke();
    // ombre fraîche sous la bâche
    ctx.fillStyle = "rgba(60,30,20,0.28)"; ctx.fillRect(x - w * 0.46, y - hh, w * 0.92, hh * 0.62);
    // table et nappe
    const ty = y - hh * 0.36;
    ctx.fillStyle = "#8A5A34"; ctx.fillRect(x - w * 0.5, ty, w, hh * 0.05);
    ctx.fillStyle = toile2; ctx.fillRect(x - w * 0.48, ty + hh * 0.05, w * 0.96, hh * 0.3);
    ctx.fillStyle = "rgba(255,255,255,0.5)"; for (let k = 0; k < 6; k++) ctx.fillRect(x - w * 0.48 + (k * 2 + 0.5) * w * 0.08, ty + hh * 0.05, w * 0.04, hh * 0.3);
    // fruits sur la table
    this.tas(ctx, x - w * 0.27, ty, w * 0.34, i, 3); this.tas(ctx, x + w * 0.27, ty, w * 0.34, i + 3, 3);
    this.ananas(ctx, x - w * 0.045, ty, w * 0.085); this.ananas(ctx, x + w * 0.05, ty, w * 0.075);
    // régime de bananes pendu au piquet
    ctx.strokeStyle = "#FFD23F"; ctx.lineWidth = Math.max(2, w * 0.022);
    for (let k = 0; k < 5; k++) { const bx = x + w * 0.39 + Math.sin(t * 0.9 + i) * (1.5 + this.vent * 5) - this.vent * k * w * 0.012, by = y - hh * (0.86 - k * 0.045); ctx.beginPath(); ctx.arc(bx, by, w * 0.045, 0.3, 2.3); ctx.stroke(); }
    if (i % 2) {   // parasol à quartiers
      const py = y - hh * 1.0, rw = w * 0.62, rh = hh * 0.34;
      ctx.strokeStyle = "#7A4A2A"; ctx.lineWidth = Math.max(3, w * 0.02); ctx.beginPath(); ctx.moveTo(x, ty); ctx.lineTo(x, py - rh); ctx.stroke();
      for (let k = 0; k < 6; k++) {
        const a0 = Math.PI + k * Math.PI / 6, a1 = a0 + Math.PI / 6;
        ctx.fillStyle = k % 2 ? "#FFF7E6" : toile; ctx.beginPath(); ctx.moveTo(x, py - rh);
        ctx.lineTo(x + Math.cos(a0) * rw, py + vent * 1.5); ctx.quadraticCurveTo(x + Math.cos((a0 + a1) / 2) * rw, py + rh * 0.22, x + Math.cos(a1) * rw, py + vent * 1.5); ctx.closePath(); ctx.fill();
      }
    } else {       // bâche rayée, festons qui bougent à l'alizé
      const by = y - hh * 1.06, bh = hh * 0.26, n = 8, lw = w * 1.08 / n;
      for (let k = 0; k < n; k++) {
        const bx = x - w * 0.54 + k * lw;
        ctx.fillStyle = k % 2 ? "#FFF7E6" : toile;
        ctx.beginPath(); ctx.moveTo(bx + lw * 0.12, by); ctx.lineTo(bx + lw * 0.88 + (k === n - 1 ? 0 : lw * 0.24), by); ctx.lineTo(bx + lw, by + bh); ctx.lineTo(bx, by + bh); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.arc(bx + lw / 2, by + bh + vent * 1.2, lw / 2, 0, Math.PI); ctx.fill();
      }
    }
    if (nuit) {    // marché du soir : une lampe sous chaque étal
      const lx = x, ly = y - hh * 0.72, g = ctx.createRadialGradient(lx, ly, 0, lx, ly, w * 0.5);
      g.addColorStop(0, "rgba(255,214,130,0.75)"); g.addColorStop(1, "rgba(255,214,130,0)");
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = g; ctx.fillRect(lx - w * 0.5, ly - w * 0.5, w, w); ctx.restore();
      ctx.fillStyle = "#FFF1C0"; ctx.beginPath(); ctx.arc(lx, ly, w * 0.025, 0, 7); ctx.fill();
    }
  }
  /** Guirlande de fanions tendue entre deux points. */
  private fanions(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, creux: number, n: number, t: number, s: number) {
    ctx.strokeStyle = "rgba(90,58,34,0.8)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + creux * 2, x1, y1); ctx.stroke();
    for (let i = 0; i < n; i++) {
      const p = (i + 0.5) / n, x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p + creux * 4 * p * (1 - p), d = Math.sin(t * 2.2 + i * 0.9) * s * (0.18 + this.vent * 0.3) - this.vent * s * 0.7;
      ctx.fillStyle = DecorPei.TOILES[i % 7]; ctx.beginPath(); ctx.moveTo(x - s * 0.45, y); ctx.lineTo(x + s * 0.45, y); ctx.lineTo(x + d, y + s * (1 - this.vent * 0.35)); ctx.closePath(); ctx.fill();
    }
  }
  /** Bertel (panier tressé en vacoa) rempli de fruits. */
  private panier(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, k: number) {
    this.tas(ctx, x, y - w * 0.42, w * 0.86, k, 2);
    ctx.fillStyle = "#C9A45A"; ctx.beginPath(); ctx.moveTo(x - w * 0.5, y - w * 0.46); ctx.lineTo(x + w * 0.5, y - w * 0.46); ctx.lineTo(x + w * 0.38, y); ctx.lineTo(x - w * 0.38, y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(122,84,34,0.7)"; ctx.lineWidth = Math.max(1, w * 0.02);
    ctx.beginPath(); for (let i = 1; i < 4; i++) { ctx.moveTo(x - w * (0.5 - i * 0.03), y - w * 0.46 + i * w * 0.115); ctx.lineTo(x + w * (0.5 - i * 0.03), y - w * 0.46 + i * w * 0.115); }
    for (let i = -3; i <= 3; i++) { ctx.moveTo(x + i * w * 0.14, y - w * 0.46); ctx.lineTo(x + i * w * 0.11, y); } ctx.stroke();
    ctx.fillStyle = "#A8843E"; ctx.fillRect(x - w * 0.53, y - w * 0.5, w * 1.06, w * 0.07);
  }
  /** Voile du soir ou de la veillée entre y0 et y1, avec un fondu en haut sur la hauteur f. */
  private voileHeure(ctx: CanvasRenderingContext2D, L: number, y0: number, y1: number, f = 0) {
    if (this.heure === "jour") return;
    const c = this.heure === "veillee" ? "10,16,44" : "120,50,30", a = this.heure === "veillee" ? 0.5 : 0.16;
    const g = ctx.createLinearGradient(0, y0, 0, y0 + Math.max(1, f));
    g.addColorStop(0, `rgba(${c},${f ? 0 : a})`); g.addColorStop(1, `rgba(${c},${a})`);
    ctx.fillStyle = g; ctx.fillRect(0, y0, L, y1 - y0);
  }
  /** Rang du fond : la place du marché, les cocotiers, les étals et les fanions. */
  private bazar(ctx: CanvasRenderingContext2D, L: number, H: number, temps: number, u: number) {
    const z = this.cfg.zone?.(L, H), portrait = !!z && z.x <= u * 0.2, t = this.souffle; void temps;
    // en portrait, les bâches dépassent juste au-dessus du plateau ; en paysage, les étals encadrent le plateau
    const w = portrait ? L / 2.6 : Math.max(u * 0.34, z ? z.x * 0.82 : u * 0.34), hh = w * 0.82;
    const yS = portrait && z ? z.y + hh * 0.78 : H * 0.74, ySol = yS - hh * 0.12;
    // la place : terre battue chaude
    const sol = ctx.createLinearGradient(0, ySol, 0, H);
    sol.addColorStop(0, "#E8C48A"); sol.addColorStop(1, "#C99658"); ctx.fillStyle = sol; ctx.fillRect(0, ySol, L, H - ySol);
    ctx.fillStyle = "rgba(150,100,50,0.25)"; for (let i = 0; i < 26; i++) ctx.fillRect(bruit(i, 31) * L, ySol + bruit(i, 32) * (H - ySol), u * 0.03, 2);
    if (this.couvert > 0.3) {   // sol mouillé : terre plus sombre et flaques qui brillent
      const m = (this.couvert - 0.3) / 0.7;
      ctx.fillStyle = `rgba(70,44,30,${0.3 * m})`; ctx.fillRect(0, ySol, L, H - ySol);
      ctx.fillStyle = `rgba(190,215,235,${0.3 * m})`; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.ellipse(bruit(i, 34) * L, ySol + (0.25 + bruit(i, 35) * 0.7) * (H - ySol), u * (0.05 + bruit(i, 36) * 0.06), u * 0.012, 0, 0, 7); ctx.fill(); }
    }
    // cocotiers derrière les étals
    for (let i = 0; i < 3; i++) this.cocotier(ctx, L * (0.16 + i * 0.34), ySol + 4, Math.min(hh * 1.75, u * 0.5) * (1 + bruit(i, 33) * 0.2), t + i * 1.9, this.heure === "veillee" ? "#0C1A22" : this.heure === "soir" ? "#2A3A2A" : "#1F6B3A", i % 2 ? 1 : -1);
    // les étals
    const n = Math.max(2, Math.ceil(L / (w * 1.12))), pas = L / n;
    for (let i = 0; i < n; i++) this.etal(ctx, pas * (i + 0.5), yS, w, hh, i, t);
    this.voileHeure(ctx, L, ySol - hh * 1.5, H - u * 0.2, hh * 0.5);
    // fanions tendus au-dessus des bâches
    const yF = yS - hh * 1.52;
    this.fanions(ctx, -10, yF, L * 0.5, yF + u * 0.012, u * 0.03, Math.round(L / (u * 0.085) / 2), t, u * 0.04);
    this.fanions(ctx, L * 0.5, yF + u * 0.012, L + 10, yF, u * 0.03, Math.round(L / (u * 0.085) / 2), t + 2, u * 0.04);
  }
  /** Premier rang : bertels remplis, posés au sol de chaque côté et sous le plateau. */
  private bazarDevant(ctx: CanvasRenderingContext2D, L: number, H: number, t: number, u: number) {
    const z = this.cfg.zone?.(L, H), portrait = !!z && z.x <= u * 0.2, w = u * (portrait ? 0.18 : 0.15);
    const y = H - u * 0.03, g = z ? z.x / L : 0.28, xs = portrait ? [0.25, 0.45, 0.65] : [g * 0.36, g * 0.72, 1 - g * 0.85, 1 - g * 0.5];
    xs.forEach((q, i) => {
      const yy = y - (i % 2) * u * 0.035;
      ctx.fillStyle = "rgba(80,40,10,0.22)"; ctx.beginPath(); ctx.ellipse(L * q, yy, w * 0.55, w * 0.1, 0, 0, 7); ctx.fill();
      this.panier(ctx, L * q, yy, w, i + 1);
    });
    this.voileHeure(ctx, L, H - u * 0.2, H);
    void t;
  }

  /** Éléments propres au lieu, entre le relief et la végétation. */
  private lieu(ctx: CanvasRenderingContext2D, L: number, H: number, t: number, u: number) {
    const h = this.heure, lieu = this.cfg.lieu;
    if (lieu === "lagon") {
      const g = ctx.createLinearGradient(0, H * 0.56, 0, H * 0.74);
      g.addColorStop(0, h === "veillee" ? "#14365A" : "#1FA3C4"); g.addColorStop(1, h === "veillee" ? "#1E5A6A" : "#7FE3E0");
      ctx.fillStyle = g; ctx.fillRect(0, H * 0.56, L, H * 0.2);
      ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 3;
      ctx.beginPath(); for (let x = 0; x <= L; x += 14) ctx.lineTo(x, H * 0.575 + Math.sin(x * 0.03 + t * 1.6) * 3); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.3)"; ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) { const y = H * (0.6 + i * 0.022), x = ((bruit(i, 12) + t * 0.02 * (i % 2 ? 1 : -1)) % 1 + 1) % 1 * L; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + u * 0.09, y); ctx.stroke(); }
    } else if (lieu === "phare") {
      this.phare(ctx, L, H, t, u);
    } else if (lieu === "bazar") {
      this.bazar(ctx, L, H, t, u);
    } else if (lieu === "volcan") {
      const x = L * 0.5, y = H * 0.36;
      ctx.fillStyle = h === "veillee" ? "#1A1420" : "#4A3430"; ctx.beginPath(); ctx.moveTo(x - u * 0.42, H * 0.7); ctx.lineTo(x - u * 0.07, y); ctx.lineTo(x + u * 0.07, y); ctx.lineTo(x + u * 0.42, H * 0.7); ctx.closePath(); ctx.fill();
      const lg = ctx.createRadialGradient(x, y, 0, x, y, u * 0.16); lg.addColorStop(0, "rgba(255,140,40,0.85)"); lg.addColorStop(1, "rgba(255,90,20,0)");
      ctx.fillStyle = lg; ctx.fillRect(x - u * 0.2, y - u * 0.2, u * 0.4, u * 0.3);
      for (let i = 0; i < 7; i++) { const p = (t * 0.12 + i / 7) % 1; ctx.fillStyle = `rgba(90,80,90,${0.35 * (1 - p)})`; ctx.beginPath(); ctx.arc(x + Math.sin(i * 2 + t * 0.4) * u * 0.03 + p * u * 0.08, y - p * u * 0.3, u * (0.03 + p * 0.06), 0, 7); ctx.fill(); }
    } else if (lieu === "marche") {
      const cs = ["#E63946", "#FFD23F", "#1FA3C4", "#2E7D4F", "#F28A5B"];
      for (let i = 0; i < 6; i++) {
        const x = L * (0.08 + i * 0.17), y = H * 0.62, w = u * 0.11;
        ctx.strokeStyle = "#5A3A22"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + u * 0.13); ctx.stroke();
        ctx.fillStyle = cs[i % 5]; ctx.globalAlpha = h === "veillee" ? 0.55 : 1; ctx.beginPath(); ctx.moveTo(x - w, y + Math.sin(t + i) * 1.5); ctx.quadraticCurveTo(x, y - w * 0.75, x + w, y + Math.sin(t + i + 1) * 1.5); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
      }
    } else if (lieu === "kaz" || lieu === "jardin") {
      const x = L * (lieu === "kaz" ? 0.5 : 0.76), y = H * 0.66, w = u * (lieu === "kaz" ? 0.34 : 0.22);
      ctx.fillStyle = h === "veillee" ? "#2A3A5A" : "#F4E7C8"; ctx.fillRect(x - w / 2, y - w * 0.42, w, w * 0.48);
      ctx.fillStyle = h === "veillee" ? "#5A2A2E" : "#C8372D"; ctx.beginPath(); ctx.moveTo(x - w * 0.6, y - w * 0.42); ctx.lineTo(x, y - w * 0.82); ctx.lineTo(x + w * 0.6, y - w * 0.42); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#fff"; for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.arc(x - w * 0.55 + i * w * 0.1, y - w * 0.41, w * 0.03, 0, Math.PI); ctx.fill(); }
      ctx.fillStyle = h === "veillee" ? "#FFC46B" : "#3A6EA5"; ctx.fillRect(x - w * 0.34, y - w * 0.28, w * 0.16, w * 0.22); ctx.fillRect(x + w * 0.18, y - w * 0.28, w * 0.16, w * 0.22);
      ctx.fillStyle = "#7A4A2A"; ctx.fillRect(x - w * 0.07, y - w * 0.26, w * 0.14, w * 0.32);
      if (h !== "jour") for (let i = 0; i < 5; i++) { const p = (t * 0.15 + i / 5) % 1; ctx.fillStyle = `rgba(230,230,235,${0.3 * (1 - p)})`; ctx.beginPath(); ctx.arc(x + w * 0.3 + Math.sin(t + i) * 4, y - w * 0.8 - p * u * 0.16, u * (0.012 + p * 0.03), 0, 7); ctx.fill(); }
    } else if (lieu === "hauts") {
      for (let i = 0; i < 5; i++) {   // fanjans (fougères arborescentes)
        const x = L * (0.12 + i * 0.19), y = H * 0.7, s = u * (0.1 + bruit(i, 13) * 0.05);
        ctx.strokeStyle = h === "veillee" ? "#14261E" : "#3A2A1C"; ctx.lineWidth = Math.max(3, s * 0.09); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - s); ctx.stroke();
        ctx.strokeStyle = h === "veillee" ? "#1A3A2A" : "#3E9A58"; ctx.lineWidth = Math.max(2, s * 0.05);
        for (let j = 0; j < 8; j++) { const a = (j / 8) * Math.PI * 2 + Math.sin(t * 0.7 + i + j) * 0.05; ctx.beginPath(); ctx.moveTo(x, y - s); ctx.quadraticCurveTo(x + Math.cos(a) * s * 0.5, y - s * 1.35, x + Math.cos(a) * s * 0.85, y - s * 0.95 + Math.abs(Math.sin(a)) * s * 0.1); ctx.stroke(); }
      }
      for (let i = 0; i < 3; i++) { const x = ((t * 0.012 * (i + 1) + i * 0.4) % 1.4 - 0.2) * L; const g = ctx.createRadialGradient(x, H * (0.5 + i * 0.07), 0, x, H * (0.5 + i * 0.07), u * 0.5); g.addColorStop(0, "rgba(240,246,248,0.4)"); g.addColorStop(1, "rgba(240,246,248,0)"); ctx.fillStyle = g; ctx.fillRect(0, H * 0.3, L, H * 0.5); }
    }
  }
}
