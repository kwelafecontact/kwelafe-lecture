// Kas letchi (ex Ramasse les letchis !) : les letchis tombent du pied, on les attrape dans la tant (panier).
// Lot 1 : série visible, letchi doré, étoiles justes, guêpe annoncée, chute depuis le haut de l'écran,
//         tant gardée dans l'écran, sons enregistrés, deux modes « Mi vé zoué trankil » et « Mi rode problèm » avec KwFX.
// Lot 3 (passe d'amélioration iakwfx, 2 déc. 2026) : vraie tant en image avec les letchis qui s'empilent dedans, letchi précieux
//         (rare, branché sur le portefeuille commun de letchis), aimant, brise douce, tant dorée, 100 niveaux en 10 chapitres.
// Lot 4 (3 déc. 2026) : barre de progression avec les 3 étoiles, annonce de chaque étoile gagnée en cours de manche,
//         guêpe frôlée (+8), letchis ratés qui éclatent au sol, tant qui s'incline quand on la déplace.
// Lot 5 (8 déc. 2026, passe « plaisir 100 % » iakwfx) : 150 niveaux en 15 chapitres, attrape « Pile ! » (chaîne de précision),
//         guirlandes de letchis (motifs à compléter), tec-tec qui calme la manche, 3 défis du jour, fiches « Lé vré ! » vérifiées,
//         KwFX Perf (pas de temps fixe, vent par curl noise).
// Lot 2 : événements dans la manche (coup de vent, averse, paille-en-queue, veillée, orage, pluie de letchis,
//         dernière chance), défi du jour avec série de jours, et 10 premiers niveaux qui apportent chacun du nouveau.
import { type Contexte, type DefJeu, type Jeu, THEMES, sprite, etoilesPour, texteContour } from "../commun/moteur2d";
import { guepe } from "../commun/dessins";
import { chargerKwPerf, kwPerfPret, type KwPerf } from "../commun/kwperf";
import { cadencePrecieux } from "../commun/cadence-precieux";
import { chargerKwGardiens, geste as gesteGardiens, lignesBilan, type FicheGardiens } from "../commun/kwgardiens";

// KwFX Perf se charge dès que le jeu est ouvert : il est prêt bien avant la première manche.
void chargerKwPerf();
void chargerKwGardiens();

/** Fiche « Gardiens de l'île » : le letchi, fruit de Noël, et les vergers qui le font vivre. */
const FICHE_GARDIENS: FicheGardiens = {
  nom: "Kas letchi", richesse: "Le letchi de La Réunion, fruit de Noël récolté de fin novembre à la mi-janvier.",
  menace: "Si on oublie les vergers et leurs gestes, la récolte de Noël et ses savoirs peuvent se perdre.",
  action: "Le joueur récolte les letchis et lit à chaque manche réussie une fiche « Lé vré ! » sourcée.",
  savoir: "La saison, la récolte et les usages du letchi à La Réunion.",
  responsabilite: "Chacun peut choisir des letchis péi de saison et transmettre ce savoir.",
  sources: ["Fiches « Lé vré ! » du jeu (CIRAD, Réunion Tourisme, Réussir, DAAF, Atout France)"],
  piliers: { nature: "Le letchi dépend de la pluie, du vent et des oiseaux du verger.", patrimoine: "Les gestes de la cueillette, transmis de famille en famille.", richesse: "Une récolte qui fait vivre des producteurs de l'île.", histoire: "Le letchi fait partie des fêtes de fin d'année réunionnaises.", langue: "Les mots créoles du verger.", gardien: "Le joueur garde et transmet ce savoir." },
};

const SONS = "/jeux/sons/rekolt-la/";
/** Sons récupérés dans la sonothèque KwFX : kayamb, pluie sur tôle, cloche de fin, étoile. */
const SONS_KW = "/jeux/sons/ramasse-letchis/";
/** Bourdonnements de guêpe faits avec ElevenLabs (text-to-sound v3), partagés par les jeux : /jeux/sons/guepes/guepe-1.mp3 et guepe-2.mp3. */
const SONS_GUEPES = "/jeux/sons/guepes/";
type Type = "letchi" | "grappe" | "or" | "guepe" | "feuille" | "precieux" | "aimant" | "brise" | "calme" | "goutte" | "peau" | "noyau" | "ouvert" | "chair" | "croquee";
/** Les trois gouttes (jus, huile, ambre) arrivent au fil des niveaux et se ramassent comme les fruits. */
type Goutte = "claire" | "rose" | "jaune" | "ambre";
const GOUTTES: Record<Goutte, { depuis: number; points: number; couleur: string; halo: string; nom: string }> = {
  claire: { depuis: 8, points: 15, couleur: "#FFF1DA", halo: "255,240,210", nom: "Goutte claire" },
  rose: { depuis: 12, points: 20, couleur: "#FF9FB4", halo: "255,130,160", nom: "Goutte rose" },
  jaune: { depuis: 18, points: 25, couleur: "#FFE680", halo: "255,225,110", nom: "Goutte dorée" },
  ambre: { depuis: 26, points: 35, couleur: "#FFB020", halo: "255,170,40", nom: "Goutte d'ambre" },
};
const gouttesDispo = (n: number): Goutte[] => (Object.keys(GOUTTES) as Goutte[]).filter((g) => n >= GOUTTES[g].depuis);
type Chute = { type: Type; x: number; y: number; v: number; rot: number; vr: number; t: number; g?: Goutte; k?: number; sol?: boolean; /** guêpe : le bourdonnement d'approche a déjà été joué */ bzz?: boolean; /** guirlande : numéro du motif auquel appartient ce fruit */ m?: number };
type Stats = { fruits: number; grappes: number; ors: number; feuilles: number; serieMax: number; precieux: number; parfaits: number; parfaitsMax: number; motifs: number; gouttes: number };

/** Objectif de score du niveau (1re étoile). Le mode trankil demande un peu plus de points : il n'a ni guêpe ni cœur. */
export const objectifDe = (niveau: number, probleme: boolean) => Math.round((niveau <= 100 ? 450 + 6 * niveau : 1050 + 3 * (niveau - 100)) * (probleme ? 1 : 1.25) * (1 + 1.2 * Math.min(1, niveau / 60)));
/** Paliers de la 2e et de la 3e étoile, en multiples de l'objectif. */
const PALIERS = { trankil: [1.5, 2.0], probleme: [1.6, 2.2] } as const;
/** Nombre de vies en mode « Mi rode problèm » : guêpes, peaux de letchi et noyaux en retirent une. */
const VIES = 5;
const ORDINAL: Record<number, string> = { 2: "2e", 3: "3e" };

// ---------------------------------------------------------------- niveaux : chaque palier apporte quelque chose
type Cfg = { motifs: boolean; calme: boolean; grappes: boolean; feuilles: boolean; guepes: boolean; vent: boolean; dores: boolean; averse: boolean; oiseau: boolean; nuit: boolean; orage: boolean; precieux: boolean; aimant: boolean; brise: boolean; degats: boolean };
const cfgDe = (n: number): Cfg => ({
  motifs: n >= 13, calme: n >= 31, grappes: n >= 2, feuilles: n >= 3, guepes: n >= 4, vent: n >= 5 && n % 10 !== 0, dores: n >= 6,
  averse: n >= 7, oiseau: n >= 8, nuit: n >= 9, orage: n % 10 === 0,
  precieux: n >= 3, aimant: n >= 11, brise: n >= 21, degats: n >= 3,
});
/** Petit mot d'accueil du niveau : t = titre, l = ligne (mode problèm), lt = ligne pour le mode trankil si elle diffère. */
type Intro = { t: string; l: string; tt?: string; lt?: string };
const INTRO: Record<number, Intro> = {
  1: { t: "Sous le pied de letchi", l: "Attrape les letchis !" },
  2: { t: "Les grappes", l: "Une grappe vaut trois letchis" },
  4: { t: "La première guêpe", l: "Écarte-toi quand tu vois le « ! »", tt: "Ça accélère", lt: "Les fruits tombent un peu plus vite" },
  5: { t: "Le coup de vent", l: "Le vent pousse les fruits" },
  6: { t: "Le letchi doré", l: "Rare : il vaut 50 points" },
  7: { t: "L'averse", l: "La pluie fait tomber les fruits plus vite" },
  9: { t: "La veillée", l: "La nuit tombe : les lucioles t'éclairent" },
  10: { t: "Le grand orage de Noël", l: "Tiens bon : une pluie dorée t'attend" },
  3: { t: "Peaux et noyaux", l: "Ils font perdre une vie : évite-les", tt: "Les feuilles mortes", lt: "Un letchi précieux peut apparaître : il est rare" },
  8: { t: "Le paille-en-queue", l: "Fais une série de 8 : il t'apporte un cadeau doré" },
  11: { t: "L'aimant", l: "Attrape-le : les fruits viennent à ta tant" },
  15: { t: "La tant dorée", l: "Série de 15 : tout vaut le double un instant" },
  21: { t: "La brise douce", l: "Attrape-la : les fruits tombent plus doucement" },
  13: { t: "Les guirlandes", l: "Attrape toute la guirlande : +50" },
  31: { t: "Le tec-tec", l: "Ce petit oiseau de l'île te calme : tout ralentit un peu" },
  12: { t: "La goutte rose", l: "Du jus de letchi : 20 points" },
  18: { t: "La goutte dorée", l: "Elle brille : 25 points" },
  26: { t: "La goutte d'ambre", l: "La plus précieuse : 35 points" },
};
/** Les 150 niveaux, en 15 chapitres de 10 : un titre par chapitre dans l'écran des niveaux. */
const CHAPITRES = ["Les premiers fruits", "Le vent se lève", "Les grappes mûres", "Les vergers du matin", "Les lucioles", "La saison des pluies", "Les paille-en-queue", "Les fêtes de fin d'année", "La grande récolte", "Le verger doré", "Les Hauts parfumés", "Les cirques en fleurs", "La nuit étoilée", "Après la pluie", "Le verger de Gramoun"];
/** Les 15 places des fruits dans la tant (en unités de l\'image du panier, 520 x 352) : un tas qui se remplit par le bas. */
const PLACES: [number, number, number][] = [
  [260, 122, 0.1], [185, 122, -0.2], [335, 122, 0.25], [110, 122, -0.1], [410, 122, 0.15],
  [222, 96, -0.3], [298, 96, 0.2], [148, 96, 0.1], [372, 96, -0.15],
  [260, 70, 0.3], [185, 70, -0.1], [335, 70, 0.1],
  [222, 46, 0.2], [298, 46, -0.25], [260, 24, 0.05],
];
const IMG_ASPECT = 352 / 520, OUVERTURE = 0.8, Y_OUVERTURE = 0.3, Y_BORD = 0.5;

// ---------------------------------------------------------------- sauvegarde légère (défi du jour, jours de suite)
const CLE_SAVE = "ramasse_letchis_v1";
type Save = { defis?: { date: string; faits: number[] } | null; jours?: { dernier: string; n: number } };
function lire(): Save { try { if (typeof localStorage === "undefined") return {}; return JSON.parse(localStorage.getItem(CLE_SAVE) || "{}") || {}; } catch { return {}; } }
function ecrire(s: Save) { try { localStorage.setItem(CLE_SAVE, JSON.stringify(s)); } catch { /* rien */ } }
const cleDate = (d: Date) => d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
/** Huit défis possibles ; chaque jour en propose trois, tous atteignables dès les premiers niveaux. Un défi ne se rate jamais : il reste à faire jusqu'au soir. */
const DEFIS: { txt: string; ok: (s: Stats, fin: boolean) => boolean }[] = [
  { txt: "Attrape 3 grappes dans la même manche", ok: (s) => s.grappes >= 3 },
  { txt: "Fais une série de 12", ok: (s) => s.serieMax >= 12 },
  { txt: "Attrape un letchi doré", ok: (s) => s.ors >= 1 },
  { txt: "Attrape 40 fruits dans une manche", ok: (s) => s.fruits >= 40 },
  { txt: "Finis une manche sans toucher une feuille morte", ok: (s, fin) => fin && s.fruits >= 20 && s.feuilles === 0 },
  { txt: "Fais 8 « Pile ! » dans la même manche", ok: (s) => s.parfaits >= 8 },
  { txt: "Enchaîne 4 « Pile ! » de suite", ok: (s) => s.parfaitsMax >= 4 },
  { txt: "Fais une série de 20", ok: (s) => s.serieMax >= 20 },
];
/** Les trois défis du jour (numéros) : toujours les mêmes pour tout le monde un même jour. */
function defisDuJour(d: Date = new Date()): number[] {
  const k = (d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()) % DEFIS.length;
  return [k, (k + 3) % DEFIS.length, (k + 6) % DEFIS.length];
}
function defisFaits(s: Save = lire()): number[] { const date = cleDate(new Date()); return s.defis && s.defis.date === date ? s.defis.faits : []; }
/** Jours de suite : seulement une récompense, jamais un reproche si on saute un jour. Renvoie n (≥ 2) la première fois du jour. */
function jourDeSuite(): number | null {
  const s = lire(), auj = cleDate(new Date()), hier = cleDate(new Date(Date.now() - 86400000));
  if (s.jours && s.jours.dernier === auj) return null;
  const n = s.jours && s.jours.dernier === hier ? s.jours.n + 1 : 1;
  ecrire({ ...s, jours: { dernier: auj, n } });
  return n >= 2 ? n : null;
}
function lignesDefi(): string[] {
  const s = lire(), faits = defisFaits(s);
  const out = defisDuJour().map((k) => (faits.includes(k) ? "✅ " : "🎯 ") + DEFIS[k].txt);
  const auj = cleDate(new Date()), hier = cleDate(new Date(Date.now() - 86400000));
  if (s.jours && s.jours.n >= 2 && (s.jours.dernier === auj || s.jours.dernier === hier)) out.push(`🌋 ${s.jours.n} jours de suite`);
  return out;
}

/** Fiches « Lé vré ! » de la fin de manche. Chaque fait a été vérifié (CIRAD, Réunion Tourisme, Réussir, DAAF, Atout France) le 8 déc. 2026. */
const SAVOIRS: { titre: string; texte: string }[] = [
  { titre: "Plus de 200 ans de letchis", texte: "Le letchi est cultivé à La Réunion depuis plus de deux siècles." },
  { titre: "Le fruit de Noël", texte: "La récolte se fait de fin novembre à la mi-janvier : les letchis arrivent juste pour les fêtes." },
  { titre: "Des vergers sur l'île", texte: "À La Réunion, les vergers de letchis couvrent environ 500 hectares et donnent quelque 8 000 tonnes de fruits." },
  { titre: "Un fruit venu de Chine", texte: "Le letchi est originaire de Chine. Aujourd'hui, on le cultive dans de nombreuses régions chaudes du monde." },
  { titre: "Letchi, pas litchi", texte: "Dans l'île, on écrit et on dit « letchi »." },
  { titre: "Kwaï Mi, la variété d'autrefois", texte: "La variété Kwaï Mi a longtemps dominé les vergers réunionnais. Elle résiste mal aux vents de cyclone, d'où l'intérêt d'avoir d'autres variétés." },
  { titre: "26 variétés en 1985", texte: "En 1985, vingt-six variétés de letchis ont été importées pour élargir le choix des producteurs." },
  { titre: "Le Noël lontan", texte: "Au Noël d'autrefois, on mangeait le riz, le cari et le rougail, puis on finissait avec des letchis." },
  { titre: "Des letchis en avion", texte: "Chaque année, des letchis de La Réunion voyagent en avion jusqu'en Europe pour les fêtes de fin d'année." },
  { titre: "Ce qu'on mange", texte: "La partie qu'on mange est l'arille, la chair claire qui entoure le noyau. La peau rouge et le noyau ne se mangent pas." },
  { titre: "Le paille-en-queue", texte: "Le paille-en-queue est un oiseau marin à longue queue blanche, très présent dans le ciel de La Réunion." },
  { titre: "Le tec-tec", texte: "Le tec-tec, appelé aussi tarier de La Réunion, est un petit oiseau qu'on ne trouve qu'à La Réunion." },
];
const savoirDu = (niveau: number) => SAVOIRS[(niveau + Math.floor(Date.now() / 86400000)) % SAVOIRS.length];

/** Le tec-tec (tarier de La Réunion). Si l'illustration /jeux/reunion/tec-tec.webp existe, elle est utilisée ; sinon un petit oiseau dessiné prend sa place. */
let imgTecTec: HTMLImageElement | null = null;
function tecTecImage(): HTMLImageElement | null {
  if (typeof Image === "undefined") return null;
  if (!imgTecTec) { imgTecTec = new Image(); imgTecTec.src = "/jeux/reunion/tec-tec.webp"; }
  return imgTecTec.complete && imgTecTec.naturalWidth > 0 ? imgTecTec : null;
}
/** Les vrais tec-tec animés (mâle et femelle) viennent du module KwFX Oiseaux ; le petit dessin plus bas reste le repli. */
type OiseauxKw = { dessiner: (g: CanvasRenderingContext2D, id: string, o: { sexe: string; anim: string; t: number; x: number; y: number; taille: number; sens: number }) => boolean; charger: (id: string) => unknown };
let oiseauxKw: OiseauxKw | null = null, oiseauxDemande = false;
function oiseaux(): OiseauxKw | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { KwFX_OISEAUX?: OiseauxKw };
  if (w.KwFX_OISEAUX) { if (!oiseauxKw) { oiseauxKw = w.KwFX_OISEAUX; oiseauxKw.charger("tectec"); } return oiseauxKw; }
  if (!oiseauxDemande) { oiseauxDemande = true; const s = document.createElement("script"); s.src = "/jeux-3d/commun/kwelafe-fx-oiseaux.js"; s.async = true; document.head.appendChild(s); }
  return null;
}
/** Les trois guêpes jaunes de La Réunion (jaune, rayée, orangée) viennent du module KwFX Guêpes ; le petit dessin du moteur reste le repli. */
type GuepesKw = { dessiner: (g: CanvasRenderingContext2D, espece: string, o: { t: number; x: number; y: number; taille: number; angle: number; sens: number }) => boolean; charger: () => unknown };
const ESPECES = ["jaune", "rayee", "orangee"];
let guepesKw: GuepesKw | null = null, guepesDemande = false;
function guepesModule(): GuepesKw | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { KwFX_GUEPES?: GuepesKw };
  if (w.KwFX_GUEPES) { if (!guepesKw) { guepesKw = w.KwFX_GUEPES; guepesKw.charger(); } return guepesKw; }
  if (!guepesDemande) { guepesDemande = true; const s = document.createElement("script"); s.src = "/jeux-3d/commun/kwelafe-fx-guepes.js"; s.async = true; document.head.appendChild(s); }
  return null;
}
/** Nombre d'espèces rencontrées au niveau n : la jaune dès le 4, la rayée dès le 10, l'orangée dès le 20. */
const nbEspeces = (n: number) => (n >= 20 ? 3 : n >= 10 ? 2 : 1);
/** angle = cap de la guêpe en radians (0 = vers la droite) ; la planche regarde à droite, on la retourne quand elle va vers la gauche. */
function guepeKwDessin(ctx: CanvasRenderingContext2D, esp: number, x: number, y: number, taille: number, t: number, cap: number) {
  const gm = guepesModule(), gauche = Math.cos(cap) < 0;
  if (gm && gm.dessiner(ctx, ESPECES[esp] ?? "jaune", { t, x, y, taille: taille * 1.9, angle: gauche ? Math.atan2(-Math.sin(cap), -Math.cos(cap)) : cap, sens: gauche ? -1 : 1 })) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(gauche ? Math.atan2(-Math.sin(cap), -Math.cos(cap)) : cap); if (!gauche) ctx.scale(-1, 1);
  guepe(ctx, 0, 0, taille, t); ctx.restore();
}
function tecTec(ctx: CanvasRenderingContext2D, x: number, y: number, taille: number, t: number, sens = 1, sexe: "male" | "femelle" = "male", anim = "Fly") {
  const ox = oiseaux();
  if (ox && ox.dessiner(ctx, "tectec", { sexe, anim, t, x, y, taille: taille * 1.5, sens })) return;
  const im = tecTecImage();
  ctx.save(); ctx.translate(x, y); ctx.scale(sens, 1);
  if (im) { const h = taille * im.naturalHeight / im.naturalWidth; ctx.drawImage(im, -taille / 2, -h / 2, taille, h); ctx.restore(); return; }
  const k = taille / 40, hop = Math.sin(t * 5) * 1.2 * k;
  ctx.translate(0, hop); ctx.scale(k, k);
  ctx.fillStyle = "#6b5a4a"; ctx.beginPath(); ctx.moveTo(-14, 4); ctx.lineTo(-24, 10); ctx.lineTo(-12, 9); ctx.closePath(); ctx.fill();   // queue
  ctx.fillStyle = "#8a7360"; ctx.beginPath(); ctx.ellipse(-2, 2, 15, 11, -0.15, 0, 7); ctx.fill();                                 // dos
  ctx.fillStyle = "#e08a3a"; ctx.beginPath(); ctx.ellipse(3, 6, 10, 8, 0, 0, 7); ctx.fill();                                       // poitrine orangée
  ctx.fillStyle = "#2b2420"; ctx.beginPath(); ctx.arc(12, -7, 8, 0, 7); ctx.fill();                                                 // tête sombre
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(14.5, -8, 2.2, 0, 7); ctx.fill(); ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(15, -8, 1.1, 0, 7); ctx.fill();
  ctx.fillStyle = "#2b2420"; ctx.beginPath(); ctx.moveTo(19, -7); ctx.lineTo(26, -5); ctx.lineTo(19, -4); ctx.closePath(); ctx.fill();   // bec
  ctx.strokeStyle = "#2b2420"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, 17); ctx.moveTo(6, 12); ctx.lineTo(6, 17); ctx.stroke();
  ctx.restore();
}

/** Les tec-tec du sol (dès le niveau 3) : un oiseau, l'autre, puis le couple ; ils sautillent, picorent, chantent, repartent. L'orage les fait s'envoler. */
type Oi = { sexe: "male" | "femelle"; e: "attente" | "arrive" | "sol" | "decol" | "part"; t0: number; x: number; y: number; cible: number; sens: number; anim: string; fin: number; pause: number; saut: boolean; dep: number };
const VISITES: ("male" | "femelle")[][] = [["male"], ["femelle"], ["male", "femelle"]];

class Letchis implements Jeu {
  oi: Oi[] = [{ sexe: "male", e: "attente", t0: 0, x: -99, y: 0, cible: 0, sens: 1, anim: "Idle_Perch", fin: 0, pause: 0, saut: false, dep: 1 }, { sexe: "femelle", e: "attente", t0: 0, x: -99, y: 0, cible: 0, sens: 1, anim: "Idle_Perch", fin: 0, pause: 0, saut: false, dep: 1 }];
  oiProchain = 1.5; oiNum = 0;
  // le vent peut emporter un letchi du panier (le tas redescend, le bonus « panier plein » recule)
  ventPerte = 2; ventPertes = 0; emportes: { id: string; x: number; y: number; vx: number; vy: number; rot: number; t: number }[] = [];
  L: number; H: number;
  px: number; cibleX: number; chutes: Chute[] = [];
  temps = 0; duree = 40; prochain = 0.4; score = 0; coeurs = VIES; serie = 0; fini = false;
  objectif: number; paliers: [number, number, number]; vitesse: number; ecrase = 0;
  pb: boolean; cfg: Cfg; pGuepe: number; pDegat: number; pFeuille: number; pile: string[] = []; vols: { id: string; x0: number; y0: number; x: number; y: number; t: number; dur: number; cote: number; dernier: boolean; fini?: boolean }[] = []; dernierTink = 0; nTink = 0; intervalle: number;
  indice: number; bouge = false; dernierBzz = -9; dernierBzz2 = -9;
  stats: Stats = { fruits: 0, grappes: 0, ors: 0, feuilles: 0, serieMax: 0, precieux: 0, parfaits: 0, parfaitsMax: 0, motifs: 0, gouttes: 0 };
  // KwFX Perf : pas de temps fixe (même jeu sur tous les appareils) et vent par curl noise
  P: KwPerf | null = kwPerfPret(); pas: { avancer: (dt: number) => number } | null = null;
  // Lot 5 : chaîne de « Pile ! », guirlandes, tec-tec
  chaine = 0; calmeFin = 0; larg = 1; motifs: Record<number, { n: number; pris: number; rate: boolean }> = {}; motifNum = 0;
  // événements de la manche
  evs: { t: number; fait: boolean; fn: () => void }[] = [];
  tPluie: number; dPluie: number; ventV = 0; ventFin = 0; averse = false; derniere = false; defisNouveaux = 0;
  intro = 0; introL: [string, string] | null = null;
  aimantFin = 0; briseFin = 0; doreeFin = 0; palier = 0; lueur = 0;
  oiseau: { t: number; sens: 1 | -1; lache: boolean } | null = null;
  constructor(private c: Contexte, private niveau: number) {
    this.L = c.L; this.H = c.H; this.px = this.cibleX = c.L / 2;
    this.pb = c.mode === "probleme";
    this.cfg = cfgDe(niveau);
    this.objectif = objectifDe(niveau, this.pb);
    const [p2, p3] = this.pb ? PALIERS.probleme : PALIERS.trankil;
    this.paliers = [this.objectif, Math.round(this.objectif * p2), Math.round(this.objectif * p3)];
    this.vitesse = Math.min(300, 170 + niveau * 4) * (this.pb ? 1 : 0.85);
    this.pGuepe = this.pb && this.cfg.guepes ? Math.min(0.16, 0.05 + niveau * 0.0035) * (this.cfg.orage ? 1.4 : 1) : 0;
    this.pDegat = this.pb && this.cfg.degats ? Math.min(0.13, 0.05 + niveau * 0.003) : 0;
    this.pFeuille = this.cfg.feuilles ? Math.min(0.1, 0.04 + niveau * 0.002) : 0;
    this.intervalle = Math.max(0.34, 0.85 - niveau * 0.012) * (this.pb ? 1 : 1.1);
    this.indice = niveau === 1 ? 6 : 0;
    this.tPluie = this.cfg.orage ? 31 : 27; this.dPluie = this.cfg.orage ? 8 : 6;
    const it = INTRO[this.cfg.orage ? 10 : niveau];
    if (it && niveau !== 1) { this.intro = 4; this.introL = this.pb ? [it.t, it.l] : [it.tt ?? it.t, it.lt ?? it.l]; }
    // programme de la manche
    const e = (t: number, fn: () => void) => this.evs.push({ t, fait: false, fn });
    e(this.tPluie, () => this.debutPluie());
    if (this.cfg.averse) { e(5, () => { this.averse = true; c.ciel({ meteo: "pluie", force: 0.6 }); this.sonKw("pluie-tole", 0.45); }); e(12, () => { this.averse = false; c.ciel({ meteo: null }); }); }
    if (this.cfg.vent) e(13, () => this.lancerVent());
    if (this.cfg.orage) e(14, () => { c.ciel({ meteo: "orage", force: 0.9 }); c.kw.banniere("L'orage arrive !", 0.7); this.sonKw("pluie-tole-longue", 0.5); });
    if (this.cfg.oiseau) { e(16, () => this.envol(1)); e(30, () => this.envol(-1)); }
    if (this.cfg.nuit) e(18, () => { c.nuit(0.55, 2500); c.kw.lucioles(14); c.fx.texte("La veillée commence", this.L / 2, this.H * 0.2, "#D8FF6A", 22); });
    if (this.cfg.precieux && c.rnd() < 0.55) e(8 + c.rnd() * 16, () => { if (!this.enPluie && cadencePrecieux.demander()) this.chutes.push({ type: "precieux", x: 60 + c.rnd() * (this.L - 120), y: -40, v: this.vitesse * 0.7, rot: 0, vr: 1, t: 0 }); });
    if (this.cfg.aimant) { e(9, () => this.bonus("aimant")); e(24, () => { if (c.rnd() < 0.6) this.bonus("aimant"); }); }
    if (this.cfg.brise) e(20, () => this.bonus("brise"));
    if (niveau === 6) e(10, () => this.chutes.push({ type: "or", x: 60 + c.rnd() * (this.L - 120), y: -40, v: this.vitesse, rot: 0, vr: 1, t: 0 }));
    c.sons.prechargerFichiers(["cueille-1", "cueille-2", "guepe", "gate", "or", "trio"].map((n) => SONS + n + ".mp3"));
    c.sons.prechargerFichiers(["guepe-1", "guepe-2"].map((n) => SONS_GUEPES + n + ".mp3"));
    c.sons.prechargerFichiers(["kayamb", "pluie-tole", "pluie-tole-longue", "cloche-fin", "etoile"].map((n) => SONS_KW + n + ".mp3"));
    // guirlandes : une toutes les 8 à 10 secondes dès le niveau 13, hors pluie de letchis (plus nombreuses aux niveaux élevés)
    if (this.cfg.motifs) for (const t of niveau >= 40 ? [8, 16, 23, 35] : [9, 19, 24]) e(t, () => this.guirlande());
    // tec-tec : un ou deux passages par manche dès le niveau 31
    if (this.cfg.calme) { e(12, () => this.bonus("calme")); e(30, () => { if (c.rnd() < 0.7) this.bonus("calme"); }); }
    if (this.P) this.pas = this.P.pasFixe({ pas: 1 / 60, maj: (d) => this.etape(d) });
    this.hud();
  }
  /** Un fruit attrapé se pose dans la tant : 15 places, puis les fruits du dessus sont remplacés. */
  empiler(id: string) {
    this.pile.push(id);
    if (this.pile.length >= PLACES.length) this.vider();
  }
  /** Panier plein : tous les fruits sont aspirés vers le score, en une longue spirale, puis le panier est vide. */
  vider() {
    const c = this.c, w = this.imgW, h = this.imgH, haut = this.panierY - h * Y_OUVERTURE, ux = w / 520, uy = h / 352, x0 = this.px - w / 2;
    this.pile.forEach((id, i) => {
      const [ux0, uy0] = PLACES[i];
      const x = x0 + ux0 * ux, y = haut + uy0 * uy;
      this.vols.push({ id, x0: x, y0: y, x, y, t: -i * 0.07, dur: 1.1, cote: (i % 2 ? 1 : -1) * (90 + (i % 5) * 22), dernier: i === this.pile.length - 1 });
    });
    this.pile = [];
    c.kw.banniere("Panier plein !", 0.8); c.kw.joue("poussiereOr", this.px, this.panierY, { intensite: 1 });
    this.sonKw("kayamb", 0.7); if (!this.son("or", 0.8)) c.sons.piece();
  }
  majVols(dt: number) {
    if (!this.vols.length) return;
    const c = this.c, cx = this.L / 2, cy = 46;
    for (const v of this.vols) {
      v.t += dt; if (v.t < 0) continue;
      const k = Math.min(1, v.t / v.dur), e = k * k * (3 - 2 * k), mx = (v.x0 + cx) / 2 + v.cote, my = Math.min(v.y0, cy) + (v.y0 - cy) * 0.35;
      v.x = (1 - e) * (1 - e) * v.x0 + 2 * (1 - e) * e * mx + e * e * cx;
      v.y = (1 - e) * (1 - e) * v.y0 + 2 * (1 - e) * e * my + e * e * cy;
      if (Math.random() < dt * 40) c.fx.gerbe(v.x, v.y, "#ffd0a0", 1, 30, 1, 0);
      if (k >= 1 && !v.fini) {
        v.fini = true;
        c.fx.gerbe(cx, cy, "#ffe066", 5, 120, 1, 0);
        if (this.temps - this.dernierTink > 0.05) { this.dernierTink = this.temps; this.sonKw("etoile", 0.3, 1 + Math.min(0.6, this.nTink++ * 0.04)); }
        if (v.dernier && !this.fini) {
          this.score += 60; this.hud(); this.verifierPaliers(); this.nTink = 0;
          c.fx.texte("+60", cx, cy + 40, "#ffe066", 28); c.kw.joue("etoiles", cx, cy, { intensite: 0.8 });
        }
      }
    }
    this.vols = this.vols.filter((v) => !v.fini);
  }
  hud() { this.c.hud({ score: this.score, objectif: `objectif ${this.objectif}`, temps: Math.max(0, this.duree - this.temps), info: "" }); }
  redim(L: number, H: number) { this.L = L; this.H = H; this.cibleX = this.caler(this.cibleX); this.cibleY = this.py0 = this.calerY(this.cibleY + 60); }
  py0 = 0; cibleY = 0;
  get panierY() { return this.py0 || (this.py0 = this.cibleY = this.H - 132); }
  /** La tant se déplace partout dans l'écran : elle se place un peu au-dessus du doigt pour rester visible. */
  calerY(y: number) { return Math.max(190, Math.min(this.H - 70, y - 60)); }
  get panierW() { return Math.min(130, this.L * 0.3) * this.larg; }
  get imgW() { return this.panierW / OUVERTURE; }
  get imgH() { return this.imgW * IMG_ASPECT; }
  get enPluie() { return this.temps >= this.tPluie && this.temps < this.tPluie + this.dPluie; }
  /** La tant reste dans l'écran, avec une marge (les gestes de bord d'écran ne gênent plus). */
  caler(x: number) { const m = this.panierW / 2 + 16; return Math.max(m, Math.min(this.L - m, x)); }
  down(x: number, y?: number) { this.bouge = true; this.cibleX = this.caler(x); if (y != null) this.cibleY = this.calerY(y); }
  move(x: number, y?: number) { this.bouge = true; this.cibleX = this.caler(x); if (y != null) this.cibleY = this.calerY(y); }
  /** Bourdonnement de guêpe (ElevenLabs) : l'une des deux prises au hasard, plus aiguë quand les niveaux montent. */
  bzz(vol = 0.5, plus = 0) { return this.c.sons.fichier(SONS_GUEPES + "guepe-" + (this.c.rnd() < 0.5 ? 1 : 2) + ".mp3", vol, 1 + Math.min(0.25, this.niveau * 0.003) + plus + (this.c.rnd() - 0.5) * 0.08); }
  sonKw(n: string, vol = 1, vit = 1) { return this.c.sons.fichier(SONS_KW + n + ".mp3", vol, vit); }
  son(n: string, vol = 1, vit = 1) { return this.c.sons.fichier(SONS + n + ".mp3", vol, vit * (0.95 + this.c.rnd() * 0.1)); }

  // ---------------------------------------------------------------- événements
  debutPluie() {
    const c = this.c;
    this.prochain = 0.1;
    c.kw.banniere("Pluie de letchis !", 0.8); c.kw.joue("poussiereOr", this.L / 2, this.H * 0.3, { intensite: 0.9 });
    if (!this.son("or", 0.8)) c.sons.piece();
  }
  bonus(type: "aimant" | "brise" | "calme") { this.chutes.push({ type, x: 50 + this.c.rnd() * (this.L - 100), y: -40, v: this.vitesse * 0.75, rot: this.c.rnd() * 6, vr: 1, t: 0 }); }
  lancerVent() {
    const dir = this.c.rnd() < 0.5 ? -1 : 1;
    this.ventV = dir * 55; this.ventFin = this.temps + 5;
    this.c.kw.banniere("Coup de vent !", 0.7); this.c.ciel({ meteo: "ventFort", force: 0.8 });
    this.c.fx.texte(dir > 0 ? "Le vent pousse vers la droite ›" : "‹ Le vent pousse vers la gauche", this.L / 2, this.H * 0.26, "#EAF2F5", 20);
  }
  envol(sens: 1 | -1) { this.oiseau = { t: 0, sens, lache: false }; this.c.sons.swoosh(); }
  lacher() {
    const c = this.c, cf = this.cfg;
    const pluie = this.enPluie, r = c.rnd();
    let type: Type;
    if (pluie) { const q = c.rnd(); type = q < 0.15 ? "or" : q < 0.4 ? "grappe" : "letchi"; }
    else type = r < this.pGuepe ? "guepe" : r < this.pGuepe + this.pDegat ? (c.rnd() < 0.35 ? "noyau" : "peau") : r < this.pGuepe + this.pDegat + this.pFeuille ? "feuille" : cf.dores && c.rnd() < 0.04 ? "or" : cf.grappes && c.rnd() < 0.075 ? "grappe" : "letchi";
    let g: Goutte | undefined, k = 0;
    if (type === "peau") k = c.rnd() < 0.5 ? 0 : 1;
    if (type === "guepe") k = Math.floor(c.rnd() * nbEspeces(this.niveau));
    // variété de fruits au fil des niveaux : letchi ouvert, chair pelée, chair croquée
    if (type === "letchi") {
      const q = c.rnd(), n = this.niveau;
      if (n >= 8 && q < 0.08) type = "chair"; else if (n >= 6 && q >= 0.08 && q < 0.14) type = "croquee"; else if (n >= 4 && q >= 0.14 && q < 0.26) type = "ouvert";
    }
    const dispo = gouttesDispo(this.niveau);
    // une goutte remplace parfois un letchi ordinaire, jamais une guêpe ni une feuille
    if (type === "letchi" && dispo.length && c.rnd() < Math.min(0.2, 0.09 + dispo.length * 0.03)) { type = "goutte"; g = dispo[Math.floor(c.rnd() * dispo.length)]; }
    const mult = this.averse ? 1.1 : 1;
    const v = this.vitesse * mult * (type === "feuille" ? 0.55 : type === "guepe" ? 1.05 + Math.min(0.35, this.niveau * 0.004) + (k === 2 ? 0.1 : 0) : type === "peau" || type === "noyau" ? 0.95 : type === "or" ? 1 : 0.85 + c.rnd() * 0.35);
    // les fruits arrivent du haut de l'écran, sous le feuillage, au lieu d'apparaître en plein ciel
    const x = 30 + c.rnd() * (this.L - 60);
    this.chutes.push({ type, x, y: -40, v, rot: c.rnd() * 6, vr: (c.rnd() - 0.5) * 4, t: 0, g, k });
    // aux niveaux élevés, les guêpes vont parfois par deux
    if (type === "guepe" && this.niveau >= 40 && c.rnd() < 0.25) this.chutes.push({ type, x: Math.max(30, Math.min(this.L - 30, x + (c.rnd() < 0.5 ? -80 : 80))), y: -70, v, rot: c.rnd() * 6, vr: 0, t: 0, k: Math.floor(c.rnd() * nbEspeces(this.niveau)) });
    if (type === "guepe" && this.temps - this.dernierBzz > 1.2) { this.dernierBzz = this.temps; this.bzz(0.3, 0.1); }
    if (!pluie && (type === "grappe" || type === "or")) c.fx.gerbe(x, 8, type === "or" ? "#ffe066" : "#9cff6a", 4, 70, 0, 150);
    if (!pluie && type === "goutte" && g) c.fx.gerbe(x, 8, GOUTTES[g].couleur, 4, 60, 0, 150);
  }

  /** Guirlande : sept fruits en file, posés en forme de vague, d'escalier, de V ou de colonne. Tous tombent à la même vitesse : la forme reste lisible. */
  guirlande() {
    if (this.enPluie || this.fini) return;
    const c = this.c, n = 7, formes = ["vague", "escalier", "v", "colonne"] as const, f = formes[Math.floor(c.rnd() * formes.length)];
    const cx = 110 + c.rnd() * Math.max(10, this.L - 220), m = ++this.motifNum, v = this.vitesse * 0.85;
    this.motifs[m] = { n, pris: 0, rate: false };
    for (let i = 0; i < n; i++) {
      const dx = f === "vague" ? Math.sin(i * 0.95) * 62 : f === "escalier" ? (i - 3) * 36 : f === "v" ? Math.abs(i - 3) * 38 - 56 : 0;
      this.chutes.push({ type: i === n - 1 ? "grappe" : "letchi", x: Math.max(30, Math.min(this.L - 30, cx + dx)), y: -40 - i * 64, v, rot: 0, vr: 0.4, t: 0, m });
    }
    c.fx.texte("Une guirlande !", this.L / 2, this.H * 0.26, "#ffe9a0", 22);
    this.sonKw("etoile", 0.35, 1.2);
  }
  /** Un fruit de guirlande est attrapé ou tombe : quand tout est ramassé, +50. */
  suiviMotif(ch: Chute, pris: boolean) {
    if (ch.m == null) return;
    const g = this.motifs[ch.m]; if (!g) return;
    if (pris) g.pris++; else g.rate = true;
    if (pris && g.pris === g.n && !g.rate) {
      delete this.motifs[ch.m]; this.stats.motifs++; this.score += 50; this.lueur = 1;
      const c = this.c;
      c.kw.banniere("Guirlande complète ! +50", 0.9); c.kw.joue("confettis", this.px, this.panierY - 40, { intensite: 0.7 }); c.kw.joue("poussiereOr", this.px, this.panierY, { intensite: 0.8 });
      if (!this.son("trio", 0.8)) c.sons.combo(4);
      this.hud();
    }
  }

  // ---------------------------------------------------------------- défis du jour (trois par jour)
  verifierDefi(fin: boolean) {
    const faits = defisFaits(), nouveaux = defisDuJour().filter((k) => !faits.includes(k) && DEFIS[k].ok(this.stats, fin));
    if (!nouveaux.length) return;
    const tous = [...faits, ...nouveaux];
    ecrire({ ...lire(), defis: { date: cleDate(new Date()), faits: tous } });
    this.defisNouveaux += nouveaux.length;
    const c = this.c, trois = tous.length >= 3;
    c.kw.banniere(trois ? "Les 3 défis du jour !" : "Défi du jour réussi !", 0.9); c.kw.joue("confettis", this.L / 2, this.H * 0.25, { intensite: trois ? 1 : 0.8 });
    if (!this.son("or", 0.8)) c.sons.bon();
  }

  attraper(ch: Chute) {
    const pw = this.panierW, py = this.panierY, c = this.c, st = this.stats;
    if (ch.type === "precieux") {
      st.precieux++; this.score += 40; this.lueur = 1; this.empiler("precieux");
      c.kw.ev("letchi", this.px, py, { n: 1 });
      c.kw.joue("poussiereOr", this.px, py, { intensite: 1 }); c.kw.eclat(this.px, py, "#FF7AA8", pw, 520);
      c.fx.gerbe(this.px, py, "#ff8ab4", 22, 280, 1);
      c.fx.texte("Letchi précieux !", this.px, py - 74, "#ffb0cc", 26); c.fx.texte("+40", this.px, py - 36, "#ffe0ec", 26);
      if (!this.son("or", 0.9)) c.sons.piece();
      this.hud(); return;
    }
    if (ch.type === "calme") {
      this.calmeFin = this.temps + 8; this.lueur = 0.6;
      c.kw.banniere("Le tec-tec veille sur toi", 0.8); c.kw.joue("etoiles", this.px, py, { intensite: 0.7 }); c.kw.joue("feuilles", this.px, py, { intensite: 0.5 });
      c.fx.texte("8 s sans danger, tant plus large", this.px, py - 58, "#bff0d8", 17);
      this.sonKw("kayamb", 0.45, 1.25);
      return;
    }
    if (ch.type === "aimant" || ch.type === "brise") {
      const am = ch.type === "aimant";
      if (am) this.aimantFin = this.temps + 6; else this.briseFin = this.temps + 7;
      c.kw.banniere(am ? "Aimant !" : "Brise douce", 0.6); c.kw.joue("etoiles", this.px, py, { intensite: 0.6 });
      if (!this.son("trio", 0.6)) c.sons.combo(3);
      return;
    }
    if (ch.type === "guepe" || ch.type === "peau" || ch.type === "noyau") {
      // le tec-tec veille : le danger glisse sans faire de mal
      if (this.temps < this.calmeFin) { c.fx.gerbe(this.px, py, "#bff0d8", 6, 120, 0); return; }
      this.coeurs--; this.serie = 0; this.chaine = 0;
      const gu = ch.type === "guepe";
      if (!(gu ? this.bzz(0.9) : this.son("gate", 0.9))) c.sons.mauvais();
      c.fx.secouer(0.35); c.fx.eclair("255,80,60", 0.35); c.kw.joue("impact", this.px, py, { intensite: 0.5 });
      c.fx.texte(gu ? "Aïe ! Piqûre !" : ch.type === "noyau" ? "Aïe ! Le noyau !" : "Beurk ! La peau !", this.px, py - 40, "#ff8a7a", 24);
      c.fx.texte("−1 vie", this.px, py - 70, "#ffd0c8", 20);
      if (this.coeurs <= 0) this.terminer(true);
    } else if (ch.type === "feuille") {
      const perdue = this.serie;
      st.feuilles++; this.chaine = 0;
      if (this.pb) this.score = Math.max(0, this.score - 5);
      this.serie = 0;
      if (!this.son("gate", 0.6)) c.sons.clic();
      c.fx.texte(this.pb ? "−5" : "Oups !", this.px, py - 30, "#c8a07a", 22);
      if (perdue >= 5) c.fx.texte("Série perdue", this.px, py - 62, "#e8d0b0", 18);
    } else {
      this.serie++; st.serieMax = Math.max(st.serieMax, this.serie); this.ecrase = 1; st.fruits++;
      // « Pile ! » : le fruit tombe au centre de la tant. Chaque Pile de suite chante une note plus haute et rapporte un peu plus.
      const pile = Math.abs(ch.x - this.px) < pw * 0.2;
      if (pile) { this.chaine++; st.parfaits++; st.parfaitsMax = Math.max(st.parfaitsMax, this.chaine); } else this.chaine = 0;
      this.suiviMotif(ch, true);
      const or = ch.type === "or", grappe = ch.type === "grappe", gt = ch.type === "goutte" && ch.g ? GOUTTES[ch.g] : null;
      if (or) st.ors++; if (grappe) st.grappes++;
      const base = or ? 50 : grappe ? 30 : gt ? gt.points : ch.type === "chair" ? 20 : ch.type === "ouvert" ? 15 : ch.type === "croquee" ? 8 : 10;
      if (!gt) this.empiler(or ? "letchi-or" : ch.type === "ouvert" ? "letchi-ouvert" : ch.type === "chair" ? "chair" : ch.type === "croquee" ? "chair-croquee" : "letchi-reel");
      // pendant la pluie de letchis, c'est une fête : gains simples, sans bonus de série
      const gain = Math.round(((this.enPluie ? Math.round(base / 2) : base + Math.min(this.serie, 15)) + (pile ? Math.min(6, this.chaine * 2) : 0)) * (this.temps < this.doreeFin ? 2 : 1) * (this.temps < this.aimantFin ? 0.6 : 1));
      this.score += gain;
      if (pile) {
        c.sons.pop(Math.min(8, this.chaine + 2));
        c.fx.texte(this.chaine >= 3 ? `Pile ×${this.chaine}` : "Pile !", this.px + 40, py - 54, "#9cffd6", 16 + Math.min(this.chaine, 6));
        if (this.chaine === 5 || this.chaine === 10) c.kw.joue("etoiles", this.px, py - 20, { intensite: 0.5 });
      }
      if (gt) {
        st.gouttes++;
        // goutte : éclaboussure de sa couleur, pluie d'étoiles, puis le gain
        this.son(c.rnd() < 0.5 ? "cueille-1" : "cueille-2", 0.7, 1.25 + (ch.g === "ambre" ? 0.1 : 0));
        c.kw.eclat(this.px, py, gt.couleur, pw * 0.8, 460);
        c.kw.joue(ch.g === "ambre" ? "poussiereOr" : "etoiles", this.px, py, { intensite: ch.g === "ambre" ? 0.8 : 0.5 });
        c.fx.gerbe(this.px, py, gt.couleur, 14, 230, 0);
        c.fx.texte(`+${gain}`, this.px, py - 30, gt.couleur, 24);
        this.hud();
        this.verifierDefi(false);
        return;
      }
      if (or) { if (!this.son("or", 0.85)) c.sons.piece(); }
      else if (grappe) { if (!this.son("trio", 0.7)) c.sons.combo(3); }
      else if (!this.son(c.rnd() < 0.5 ? "cueille-1" : "cueille-2", 0.7, 1 + Math.min(this.serie, 10) * 0.02)) c.sons.pop(Math.min(8, this.serie));
      c.kw.joue(or || grappe ? "poussiereOr" : "feuilles", this.px, py, { intensite: or ? 0.9 : grappe ? 0.5 : 0.35 });
      c.kw.eclat(this.px, py, or ? "#FFD23F" : grappe ? "#FFE9B5" : "#D8FF6A", pw * 0.7, 420); c.kw.son(or ? "tink" : "cueille");
      c.fx.gerbe(this.px, py, or || grappe ? "#ffe066" : "#ff6a7a", or ? 18 : 10, or ? 260 : 200, or ? 1 : 0);
      c.fx.texte(`+${gain}`, this.px, py - 30, or ? "#fff0a0" : "#ffe066", or ? 28 : 22);
      if (or) c.fx.texte("Letchi doré !", this.px, py - 70, "#ffe066", 22);
      if (this.serie === 8 || this.serie === 16) c.kw.comboMax(this.px, py - 40, this.serie === 8 ? "POKk !" : "OTÉ !");
      if (this.serie > 0 && this.serie % 15 === 0) {
        this.doreeFin = this.temps + 6; this.lueur = 1;
        c.kw.banniere("Tant dorée !", 0.8); this.sonKw("kayamb", 0.8); setTimeout(() => { if (!this.fini) this.sonKw("kayamb", 0.6, 1.12); }, 420); c.kw.joue("confettis", this.px, py - 40, { intensite: 0.7 }); c.kw.joue("poussiereOr", this.px, py, { intensite: 1 });
        if (!this.son("or", 0.9)) c.sons.piece();
      } else if (this.serie === 5 || this.serie === 10) c.fx.texte(`Série ${this.serie} !`, this.px, py - 62, "#9cff9c", 22);
      this.verifierDefi(false);
    }
    this.hud();
    this.verifierPaliers();
  }
  /** Annonce chaque étoile dès qu'elle est gagnée : on voit le but avancer et on a envie d'aller chercher la suivante. */
  verifierPaliers() {
    const c = this.c;
    while (this.palier < 3 && this.score >= this.paliers[this.palier]) {
      this.palier++;
      const nom = this.palier === 1 ? "1re étoile !" : this.palier === 2 ? "2e étoile !" : "3e étoile !";
      c.kw.banniere(nom, 0.8); this.lueur = 1;
      c.kw.joue(this.palier === 3 ? "confettis" : "etoiles", this.L / 2, this.H * 0.3, { intensite: 0.6 + this.palier * 0.15 });
      this.sonKw("etoile", 0.7, 1 + this.palier * 0.1);
    }
  }
  /** Fin de manche : étoiles, et une phrase douce qui donne envie de réessayer. */
  terminer(mort: boolean) {
    if (this.fini) return;
    this.fini = true; this.hud();
    this.c.ciel({ meteo: null });
    this.verifierDefi(true);
    const etoiles = mort ? 0 : etoilesPour(this.score, this.paliers);
    const gagne = etoiles >= 1;
    const lignes: string[] = [];
    if (mort) lignes.push("Plus de vies : écarte-toi des guêpes (le « ! » en haut de l'écran), des peaux et des noyaux.");
    else if (!gagne) { const m = this.objectif - this.score; lignes.push(m <= this.objectif * 0.4 ? `Il te manquait ${m} points. Tu y es presque !` : `Il te manquait ${m} points.`); }
    else if (etoiles < 3) lignes.push(`Plus que ${this.paliers[etoiles as 1 | 2] - this.score} points pour la ${ORDINAL[etoiles + 1]} étoile !`);
    if (this.stats.serieMax >= 5) lignes.push(`Ta plus longue série : ${this.stats.serieMax}`);
    if (this.stats.parfaitsMax >= 3) lignes.push(`🎯 ${this.stats.parfaits} « Pile ! », dont ${this.stats.parfaitsMax} de suite`);
    if (this.stats.motifs > 0) lignes.push(`🌺 ${this.stats.motifs} guirlande${this.stats.motifs > 1 ? "s" : ""} complète${this.stats.motifs > 1 ? "s" : ""}`);
    if (this.defisNouveaux) lignes.push(this.defisNouveaux > 1 ? `${this.defisNouveaux} défis du jour réussis !` : "Défi du jour réussi !");
    const jours = jourDeSuite();
    if (jours) lignes.push(`${jours} jours de suite : bravo !`);
    if (this.stats.precieux > 0) lignes.push(`💎 ${this.stats.precieux} letchi${this.stats.precieux > 1 ? "s" : ""} précieux attrapé${this.stats.precieux > 1 ? "s" : ""}`);
    if (gagne) {
      if (this.stats.fruits > 0) gesteGardiens(FICHE_GARDIENS, "richesse", "letchis récoltés dans le verger", this.stats.fruits);
      gesteGardiens(FICHE_GARDIENS, "patrimoine", "fait appris sur le letchi", 1);
    }
    for (const l of lignesBilan()) lignes.push("🌿 " + l);
    if (gagne) { this.sonKw("cloche-fin", 0.7); for (let k = 1; k <= etoiles; k++) setTimeout(() => this.sonKw("etoile", 0.7, 1 + k * 0.08), 500 + k * 380); }
    this.c.fin({ gagne, score: this.score, etoiles, lignes, savoir: mort ? undefined : savoirDu(this.niveau), extra: { ltPartie: Date.now() + "-" + Math.floor(this.c.rnd() * 1e6), ltPrecieux: Math.min(3, this.stats.precieux) } });
  }
  /** Avance la partie : par pas fixes de 1/60 s quand KwFX Perf est chargé. */
  maj(dt: number) { if (this.pas) this.pas.avancer(dt); else this.etape(dt); }
  /** Le vent fort fait branler le dernier letchi du tas, puis l'emporte : il part sous le vent et tombe. Il en reste toujours deux. */
  majPerteVent(dt: number) {
    const c = this.c;
    for (const f of this.emportes) { f.t += dt; f.vy += 700 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vx * 0.012 * dt; }
    this.emportes = this.emportes.filter((f) => f.y < this.H + 40);
    const v = Math.abs(this.ventV);
    if (v < 28 || this.pile.length < 3 || this.enPluie) { this.ventPerte = Math.max(this.ventPerte, 1.4); return; }
    this.ventPerte -= dt * (v / 50);
    if (this.ventPerte > 0) return;
    const id = this.pile.pop() as string, i = this.pile.length, w = this.imgW, h = this.imgH, haut = this.panierY - h * Y_OUVERTURE;
    const [ux0, uy0] = PLACES[i], x = this.px - w / 2 + ux0 * (w / 520), y = haut + uy0 * (h / 352), dir = this.ventV > 0 ? 1 : -1;
    this.emportes.push({ id, x, y, vx: dir * (150 + c.rnd() * 70), vy: -170 - c.rnd() * 60, rot: 0, t: 0 });
    this.ventPerte = 2.2 + c.rnd() * 1.6; this.ventPertes++;
    c.sons.swoosh(); c.fx.gerbe(x, y, "#e8f4ff", 5, 90, 0, 0);
    if (this.ventPertes <= 2) c.fx.texte("Le vent emporte un letchi !", this.px, this.panierY - 70, "#d8ecff", 22);
  }
  get solOiseau() { return this.H - 30; }
  get orageEnCours() { return this.cfg.orage && this.temps >= 14; }
  majOiseaux(dt: number) {
    if (this.niveau < 3) return;
    const c = this.c, L = this.L, sol = this.solOiseau, T = this.temps, orage = this.orageEnCours;
    if (this.oi.every((o) => o.e === "attente") && T >= this.oiProchain && !orage && T < this.duree - 4) {
      const n = this.oiNum++, v = n % 2 === 0 ? VISITES[Math.floor(n / 2 + this.niveau) % 2] : VISITES[2], duo = v.length > 1, duree = duo ? 12 + c.rnd() * 6 : 6 + c.rnd() * 3, cote = c.rnd() < 0.5 ? -1 : 1, base = 70 + c.rnd() * (L - 140);
      v.forEach((sx, i) => { const o = this.oi.find((q) => q.sexe === sx)!; Object.assign(o, { e: "arrive", t0: T, x: cote < 0 ? -30 - i * 40 : L + 30 + i * 40, y: sol - 150 - c.rnd() * 60, cible: Math.max(50, Math.min(L - 50, base + i * 70)), anim: "Fly", fin: T + duree + i * 0.2, pause: 0, saut: false, dep: c.rnd() < 0.5 ? -1 : 1 }); o.sens = cote < 0 ? 1 : -1; });
    }
    for (const o of this.oi) {
      if (o.e === "attente") continue;
      if ((orage || T >= o.fin) && (o.e === "arrive" || o.e === "sol")) { o.e = "decol"; o.t0 = T; o.anim = "Takeoff"; o.saut = false; if (orage) c.kw.joue("feuilles", o.x, o.y, { intensite: 0.3 }); }
      if (o.e === "arrive") {
        const dx = o.cible - o.x; o.sens = dx >= 0 ? 1 : -1; o.x += Math.sign(dx) * Math.min(Math.abs(dx), 190 * dt);
        o.y += (sol - o.y) * Math.min(1, dt * (Math.abs(dx) < 220 ? 2.2 : 0.4));
        if (Math.abs(dx) < 6 && sol - o.y < 8) { o.e = "sol"; o.y = sol; o.t0 = T; o.anim = "Land"; o.pause = 0.8; }
      } else if (o.e === "sol") {
        o.y = sol;
        if (o.saut) { const dx = o.cible - o.x; o.sens = dx >= 0 ? 1 : -1; o.x += Math.sign(dx) * Math.min(Math.abs(dx), 85 * dt); if (Math.abs(dx) < 3) { o.saut = false; o.pause = 0.8 + c.rnd() * 1.8; o.anim = ["Idle_Perch", "Look", "Peck", "Sing_Perch", "Flick"][Math.floor(c.rnd() * 5)]; o.t0 = T; } }
        else { o.pause -= dt; if (o.pause <= 0) { if (c.rnd() < 0.7) { o.cible = Math.max(40, Math.min(L - 40, o.x + (c.rnd() - 0.5) * 260)); o.saut = true; o.anim = c.rnd() < 0.5 ? "Hop" : "Hop_Small"; o.t0 = T; } else { o.pause = 0.8 + c.rnd() * 1.6; o.anim = ["Idle_Perch", "Look", "Peck", "Sing_Perch"][Math.floor(c.rnd() * 4)]; o.t0 = T; } } }
      } else if (o.e === "decol") {
        if (T - o.t0 > 0.7) { o.e = "part"; o.t0 = T; o.anim = "Fly"; o.sens = o.dep; }
      } else if (o.e === "part") {
        o.x += o.dep * 230 * dt; o.y -= (orage ? 200 : 120) * dt;
        if (o.x < -60 || o.x > L + 60 || o.y < -60) { o.e = "attente"; this.oiProchain = T + 2 + c.rnd() * 2.5; }
      }
    }
  }
  etape(dt: number) {
    if (this.fini) return;
    const c = this.c, avant = Math.ceil(this.duree - this.temps);
    this.temps += dt; this.larg += ((this.temps < this.calmeFin ? 1.25 : 1) - this.larg) * Math.min(1, dt * 6); this.ecrase = Math.max(0, this.ecrase - dt * 4); this.lueur = Math.max(0, this.lueur - dt * 1.6);
    if (this.indice > 0) this.indice = this.bouge ? Math.min(this.indice, 0.6) - dt : this.indice - dt;
    if (this.intro > 0) this.intro -= dt;
    if (Math.ceil(this.duree - this.temps) !== avant) this.hud();
    for (const ev of this.evs) if (!ev.fait && this.temps >= ev.t) { ev.fait = true; ev.fn(); }
    this.majOiseaux(dt);
    this.majPerteVent(dt);
    // vent : un coup de vent de 5 s, ou un vent changeant pendant l'orage
    if (this.cfg.orage && this.temps >= 14) this.ventV = Math.sin(this.temps * 0.9) * 45;
    else if (this.ventFin && this.temps >= this.ventFin) { this.ventFin = 0; this.ventV = 0; c.ciel({ meteo: null }); }
    // dernière chance : deux letchis dorés si on est tout près de l'objectif
    if (!this.derniere && this.temps >= 33 && this.score >= this.objectif * 0.8 && this.score < this.objectif) {
      this.derniere = true;
      for (const d of [-70, 70]) this.chutes.push({ type: "or", x: Math.max(30, Math.min(this.L - 30, this.px + d)), y: -40, v: this.vitesse * 0.9, rot: 0, vr: 1, t: 0 });
      c.fx.texte("Dernière chance !", this.L / 2, this.H * 0.26, "#ffe066", 26);
    }
    // le paille-en-queue traverse le ciel et lâche un cadeau : doré si la série est bonne
    if (this.oiseau) {
      const o = this.oiseau; o.t += dt;
      const x = o.sens > 0 ? -90 + (this.L + 180) * (o.t / 3.2) : this.L + 90 - (this.L + 180) * (o.t / 3.2);
      if (!o.lache && o.t >= 1.6) {
        o.lache = true; const or = this.serie >= 8, xc = Math.max(30, Math.min(this.L - 30, x));
        this.chutes.push({ type: or ? "or" : "grappe", x: xc, y: this.H * 0.16, v: this.vitesse * 0.85, rot: 0, vr: 1, t: 0 });
        c.fx.texte(or ? "Cadeau doré !" : "Un cadeau !", xc, this.H * 0.24, "#ffe066", 22);
      }
      if (o.t >= 3.2) this.oiseau = null;
    }
    if (this.temps >= this.duree) { this.terminer(false); return; }
    this.majVols(dt);
    this.px += (this.cibleX - this.px) * Math.min(1, dt * 14);
    this.py0 += (this.cibleY - this.panierY) * Math.min(1, dt * 14);
    this.prochain -= dt;
    if (this.prochain <= 0) { this.lacher(); this.prochain = this.enPluie ? 0.22 : this.intervalle * (0.6 + c.rnd() * 0.8); }
    const pw = this.panierW, py = this.panierY;
    for (const ch of this.chutes) {
      const lent = (this.temps < this.briseFin && ch.type !== "guepe" ? 0.6 : 1) * (this.temps < this.calmeFin && ch.type !== "calme" ? 0.8 : 1);
      // vent doux par curl noise (KwFX Perf) : les fruits se balancent comme dans un vrai verger ; les guirlandes gardent leur forme
      if (this.P && ch.m == null && ch.type !== "guepe" && ch.type !== "feuille") { const w = this.P.curl2(ch.x * 0.012, ch.y * 0.012, this.temps * 0.25, 7); ch.x = Math.max(20, Math.min(this.L - 20, ch.x + w.x * 3.2 * dt)); }
      ch.t += dt; ch.y += ch.v * lent * dt; ch.rot += ch.vr * dt;
      // aimant : les fruits (jamais les guêpes ni les feuilles) glissent vers la tant
      if (this.temps < this.aimantFin && (ch.type === "letchi" || ch.type === "grappe" || ch.type === "or" || ch.type === "precieux" || ch.type === "goutte" || ch.type === "ouvert" || ch.type === "chair" || ch.type === "croquee") && ch.y > this.H * 0.12) ch.x += (this.px - ch.x) * Math.min(1, dt * 3.2);
      if (this.ventV) ch.x = Math.max(20, Math.min(this.L - 20, ch.x + this.ventV * dt));
      if (ch.type === "feuille") ch.x += Math.sin(ch.t * 3) * 60 * dt;
      if (ch.type === "guepe") {
        ch.x += Math.sin(ch.t * 4) * 60 * dt;
        if (!ch.bzz && ch.y > py - 330 && ch.y < py - 60) { ch.bzz = true; if (this.temps - this.dernierBzz2 > 0.7) { this.dernierBzz2 = this.temps; this.bzz(0.45); } }
        // plus le niveau monte, plus la guêpe se tourne vers la tant (la rayée est la plus agile) ; elle lâche prise tout près, pour qu'on puisse l'éviter au dernier moment
        const agr = Math.max(0, Math.min(1, (this.niveau - 4) / 60)) * (ch.k === 1 ? 1.4 : 1);
        if (agr > 0 && ch.y > 0 && ch.y < py - 150) ch.x += Math.max(-1, Math.min(1, (this.px - ch.x) / 40)) * 75 * agr * dt;
      }
      if (ch.type === "or" && c.rnd() < dt * 10) c.fx.gerbe(ch.x, ch.y, "#ffe066", 1, 40, 1, 0);
      if (ch.y > py - 10 && ch.y < py + 30 && Math.abs(ch.x - this.px) < pw / 2) {
        ch.y = this.H * 3;
        this.attraper(ch);
        if (this.fini) return;
      } else if (!ch.sol && ch.y >= py + 30) {
        ch.sol = true;
        const d = Math.abs(ch.x - this.px);
        if (ch.type === "guepe") {
          // guêpe évitée de justesse : une petite récompense pour le sang-froid
          if (d < pw / 2 + 46) { this.score += 8; c.fx.texte("Frôlé ! +8", ch.x, py - 20, "#ffd9a0", 20); c.kw.joue("etoiles", ch.x, py, { intensite: 0.3 }); this.hud(); this.verifierPaliers(); }
        } else if (ch.type === "letchi" || ch.type === "grappe" || ch.type === "or") {
          this.suiviMotif(ch, false);
          // un fruit raté éclate doucement au sol (sans pénalité)
          c.fx.gerbe(ch.x, Math.min(this.H - 20, py + 70), ch.type === "or" ? "#ffe066" : "#ff6a7a", 4, 90, 0, 120);
        }
      }
    }
    this.chutes = this.chutes.filter((ch) => ch.y < this.H + 60);
  }
  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this;
    // fil doré des guirlandes : on voit la forme à suivre
    {
      const par: Record<number, Chute[]> = {};
      for (const ch of this.chutes) if (ch.m != null && ch.y > -30) (par[ch.m] ||= []).push(ch);
      ctx.save(); ctx.strokeStyle = "rgba(255,226,140,0.55)"; ctx.lineWidth = 2; ctx.lineCap = "round";
      for (const k in par) { const a = par[k]; if (a.length < 2) continue; ctx.beginPath(); ctx.moveTo(a[0].x, a[0].y); for (let i = 1; i < a.length; i++) ctx.lineTo(a[i].x, a[i].y); ctx.stroke(); }
      ctx.restore();
    }
    for (const ch of this.chutes) {
      if (ch.type === "guepe") {
        guepeKwDessin(ctx, ch.k ?? 0, ch.x, ch.y, 52, this.temps + ch.rot, Math.PI / 2 + Math.sin(ch.t * 4) * 0.35);
        // la guêpe est annoncée avant d'entrer dans l'écran
        if (ch.y < 34) texteContour(ctx, "!", Math.max(22, Math.min(L - 22, ch.x)), 24, 26, "#ff8a7a");
      } else if (ch.type === "feuille") {
        ctx.save(); ctx.translate(ch.x, ch.y); ctx.rotate(ch.rot); ctx.fillStyle = "#9a6a2a";
        ctx.beginPath(); ctx.ellipse(0, 0, 22, 10, 0, 0, 7); ctx.fill(); ctx.strokeStyle = "#6a4418"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(22, 0); ctx.stroke(); ctx.restore();
      } else if (ch.type === "or") {
        ctx.save(); ctx.globalCompositeOperation = "lighter";
        const g = ctx.createRadialGradient(ch.x, ch.y, 4, ch.x, ch.y, 40 + Math.sin(ch.t * 8) * 4);
        g.addColorStop(0, "rgba(255,225,110,0.55)"); g.addColorStop(1, "rgba(255,200,60,0)");
        ctx.fillStyle = g; ctx.fillRect(ch.x - 50, ch.y - 50, 100, 100); ctx.restore();
        sprite(ctx, this.c.img("letchi-or"), ch.x, ch.y, 54, ch.rot * 0.3);
      } else if (ch.type === "precieux") {
        ctx.save(); ctx.globalCompositeOperation = "lighter";
        const g = ctx.createRadialGradient(ch.x, ch.y, 4, ch.x, ch.y, 52 + Math.sin(ch.t * 7) * 6);
        g.addColorStop(0, "rgba(255,120,170,0.6)"); g.addColorStop(1, "rgba(255,60,120,0)");
        ctx.fillStyle = g; ctx.fillRect(ch.x - 60, ch.y - 60, 120, 120); ctx.restore();
        sprite(ctx, this.c.img("precieux"), ch.x, ch.y, 58, Math.sin(ch.t * 3) * 0.2);
      } else if (ch.type === "peau" || ch.type === "noyau") {
        // danger : halo rouge sombre, et le morceau tourne doucement
        ctx.save(); ctx.globalCompositeOperation = "lighter";
        const gr = ctx.createRadialGradient(ch.x, ch.y, 3, ch.x, ch.y, 34);
        gr.addColorStop(0, "rgba(255,50,40,0.28)"); gr.addColorStop(1, "rgba(255,50,40,0)");
        ctx.fillStyle = gr; ctx.fillRect(ch.x - 40, ch.y - 40, 80, 80); ctx.restore();
        const id = ch.type === "noyau" ? "noyau" : ch.k ? "peau-petite" : "peau-grande";
        sprite(ctx, this.c.img(id), ch.x, ch.y, ch.type === "noyau" ? 40 : 50, ch.rot * 0.5);
      } else if (ch.type === "goutte" && ch.g) {
        const gt = GOUTTES[ch.g], im = this.c.img("goutte-" + ch.g);
        ctx.save(); ctx.globalCompositeOperation = "lighter";
        const gr = ctx.createRadialGradient(ch.x, ch.y, 3, ch.x, ch.y, 36 + Math.sin(ch.t * 6) * 3);
        gr.addColorStop(0, `rgba(${gt.halo},0.4)`); gr.addColorStop(1, `rgba(${gt.halo},0)`);
        ctx.fillStyle = gr; ctx.fillRect(ch.x - 46, ch.y - 46, 92, 92); ctx.restore();
        // la goutte reste pointe en haut, et se balance doucement (pas de culbute)
        sprite(ctx, im, ch.x, ch.y, 46, Math.sin(ch.t * 3 + ch.rot) * 0.18);
      } else if (ch.type === "calme") {
        ctx.save(); ctx.globalCompositeOperation = "lighter";
        const g = ctx.createRadialGradient(ch.x, ch.y, 3, ch.x, ch.y, 44);
        g.addColorStop(0, "rgba(150,255,210,0.5)"); g.addColorStop(1, "rgba(150,255,210,0)");
        ctx.fillStyle = g; ctx.fillRect(ch.x - 50, ch.y - 50, 100, 100); ctx.restore();
        tecTec(ctx, ch.x, ch.y, 66, ch.t, 1, Math.floor(ch.rot * 7) % 2 ? "femelle" : "male", "Fly");
      } else if (ch.type === "aimant" || ch.type === "brise") {
        const am = ch.type === "aimant";
        ctx.save(); ctx.globalCompositeOperation = "lighter";
        const g = ctx.createRadialGradient(ch.x, ch.y, 3, ch.x, ch.y, 34);
        g.addColorStop(0, am ? "rgba(255,120,110,0.55)" : "rgba(130,230,255,0.55)"); g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g; ctx.fillRect(ch.x - 40, ch.y - 40, 80, 80); ctx.restore();
        ctx.save(); ctx.font = "34px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.translate(ch.x, ch.y); ctx.rotate(Math.sin(ch.t * 4) * 0.15); ctx.fillText(am ? "🧲" : "🍃", 0, 0); ctx.restore();
      } else if (ch.type === "ouvert") sprite(ctx, this.c.img("letchi-ouvert"), ch.x, ch.y, 48, ch.rot * 0.3);
      else if (ch.type === "chair") sprite(ctx, this.c.img("chair"), ch.x, ch.y, 44, ch.rot * 0.3);
      else if (ch.type === "croquee") sprite(ctx, this.c.img("chair-croquee"), ch.x, ch.y, 42, ch.rot * 0.3);
      else sprite(ctx, this.c.img(ch.type === "grappe" ? "grappe" : "letchi-reel"), ch.x, ch.y, ch.type === "grappe" ? 72 : 46, ch.rot * 0.3);
    }
    // le paille-en-queue (la mascotte), qui bat des ailes en traversant le ciel
    if (this.oiseau) {
      const o = this.oiseau, im = this.c.img("oiseau");
      if (im && im.complete && im.naturalWidth) {
        const w = 150, h = w * im.naturalHeight / im.naturalWidth;
        const x = o.sens > 0 ? -90 + (L + 180) * (o.t / 3.2) : L + 90 - (L + 180) * (o.t / 3.2);
        ctx.save(); ctx.translate(x, H * 0.16 + Math.sin(o.t * 5) * 8); ctx.scale(o.sens, 1);
        ctx.shadowColor = "rgba(0,0,0,0.25)"; ctx.shadowBlur = 10; ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore();
      }
    }
    for (const o of this.oi) if (o.e !== "attente") tecTec(ctx, o.x, o.y - 10, 64, this.temps - o.t0, o.sens, o.sexe, o.anim);
    // la tant (vraie tant en image) : les letchis attrapés s'empilent dedans, et la jauge de série se lit sur son bord
    const pw = this.panierW, py = this.panierY, w = this.imgW, h = this.imgH, haut = py - h * Y_OUVERTURE, yBord = haut + h * Y_BORD;
    const im = this.c.img("panier"), doree = this.temps < this.doreeFin;
    const s = 1 + this.ecrase * 0.06;
    ctx.save(); ctx.translate(this.px, py + h * (1 - Y_OUVERTURE)); ctx.scale(s, 1 / s); ctx.translate(-this.px, -(py + h * (1 - Y_OUVERTURE)));
    // la tant s'incline un peu dans le sens du déplacement
    const incl = Math.max(-0.14, Math.min(0.14, (this.cibleX - this.px) * 0.0035));
    ctx.translate(this.px, py + h * (1 - Y_OUVERTURE)); ctx.rotate(incl); ctx.translate(-this.px, -(py + h * (1 - Y_OUVERTURE)));
    if (doree || this.lueur > 0.02) {
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      const k = doree ? 0.55 + Math.sin(this.temps * 9) * 0.1 : this.lueur * 0.5, g = ctx.createRadialGradient(this.px, py, 6, this.px, py, w * 0.8);
      g.addColorStop(0, `rgba(255,214,90,${k})`); g.addColorStop(1, "rgba(255,170,40,0)");
      ctx.fillStyle = g; ctx.fillRect(this.px - w, py - w, w * 2, w * 2); ctx.restore();
    }
    const ok = !!(im && im.complete && im.naturalWidth), ux = w / 520, uy = h / 352, x0 = this.px - w / 2;
    if (ok) {
      ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.3)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
      ctx.drawImage(im!, x0, haut, w, h); ctx.restore();
    } else {
      ctx.fillStyle = "#c9a35a"; ctx.beginPath(); ctx.moveTo(this.px - pw / 2, py); ctx.lineTo(this.px + pw / 2, py); ctx.lineTo(this.px + pw * 0.4, py + 56); ctx.lineTo(this.px - pw * 0.4, py + 56); ctx.closePath(); ctx.fill();
    }
    // les fruits attrapés se posent dans la tant : ils sont dessinés entre le fond et le bord avant du panier
    const dor = doree ? this.c.img("letchi-or") : null;
    for (let i = 0; i < this.pile.length; i++) {
      const [ux0, uy0, r] = PLACES[i], f = dor ?? this.c.img(this.pile[i]);
      const branle = i === this.pile.length - 1 && this.ventPerte < 0.7 && Math.abs(this.ventV) >= 28 && !dor ? Math.sin(this.temps * 38) : 0;
      sprite(ctx, f, x0 + ux0 * ux + branle * 3 * ux, haut + uy0 * uy - Math.abs(branle) * 2 * uy, 84 * ux, r + branle * 0.25, 1, false);
    }
    // bord avant : on redessine la partie du panier sous la courbe du bord, par-dessus les fruits
    if (ok) {
      ctx.save(); ctx.beginPath();
      ctx.moveTo(x0 + 28 * ux, haut + 92 * uy); ctx.quadraticCurveTo(x0 + 260 * ux, haut + 196 * uy, x0 + 492 * ux, haut + 92 * uy);
      ctx.lineTo(x0 + w + 4, haut + h + 4); ctx.lineTo(x0 - 4, haut + h + 4); ctx.closePath(); ctx.clip();
      ctx.drawImage(im!, x0, haut, w, h); ctx.restore();
    }
    // le tec-tec se pose sur le bord de la tant pendant qu'il veille
    if (this.temps < this.calmeFin) { const reste = this.calmeFin - this.temps; ctx.save(); ctx.globalAlpha = Math.min(1, reste * 2); tecTec(ctx, this.px + w * 0.27, haut + h * 0.14, 58, this.temps, 1, "male", "Sing_Perch"); tecTec(ctx, this.px + w * 0.03, haut + h * 0.15, 52, this.temps + 0.7, -1, "femelle", this.temps % 6 < 1.2 ? "Look" : "Idle_Perch"); ctx.restore(); }
    // jauge de série : un liseré doré le long du bord avant
    if (this.serie >= 2) {
      const p = Math.min(this.serie % 15 || 15, 15) / 15;
      ctx.fillStyle = doree ? "#ff9a3a" : "#ffe066"; ctx.globalAlpha = 0.9;
      ctx.fillRect(this.px - pw * 0.48, yBord + 3, pw * 0.96 * p, 5); ctx.globalAlpha = 1;
    }
    ctx.restore();
    if (this.serie >= 3) {
      const t = this.serie;
      texteContour(ctx, `Série ${t}`, this.px, haut - 4, 17 + Math.min(t, 15) * 0.7, t >= 15 ? "#ff9a3a" : t >= 10 ? "#ffd23f" : t >= 5 ? "#ffe9a0" : "#ffffff");
    }
    // état des bonus : une petite pastille qui se vide
    const bon: [string, number, number][] = [["🧲", this.aimantFin, 6], ["🍃", this.briseFin, 7], ["✨", this.doreeFin, 6], ["🐦", this.calmeFin, 8]];
    let by = 100;
    for (const [e, fin, d] of bon) {
      const r = (fin - this.temps) / d; if (r <= 0) continue;
      ctx.save(); ctx.fillStyle = "rgba(20,10,4,0.45)"; ctx.fillRect(14, by, 44, 30); ctx.fillStyle = "#ffe066"; ctx.fillRect(14, by + 26, 44 * r, 4);
      if (e === "🐦") tecTec(ctx, 36, by + 17, 26, this.temps, 1, "male", "Idle_Perch");
      else { ctx.font = "20px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(e, 36, by + 12); }
      ctx.restore(); by += 36;
    }
    // fruits aspirés vers le score quand le panier est plein
    for (const v of this.vols) {
      if (v.t < 0) continue;
      const k = Math.min(1, v.t / v.dur), f = this.c.img(v.id);
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.5;
      const g = ctx.createRadialGradient(v.x, v.y, 2, v.x, v.y, 26); g.addColorStop(0, "rgba(255,220,150,0.8)"); g.addColorStop(1, "rgba(255,160,60,0)");
      ctx.fillStyle = g; ctx.fillRect(v.x - 28, v.y - 28, 56, 56); ctx.restore();
      sprite(ctx, f, v.x, v.y, 40 * (1 - k * 0.6), k * 9, 1, false);
    }
    // letchis emportés par le vent
    for (const f of this.emportes) sprite(ctx, this.c.img(f.id), f.x, f.y, 40, f.rot, Math.max(0, 1 - f.t * 0.5), false);
    // barre de progression : le score avance vers les trois étoiles
    {
      const bw = Math.min(L * 0.6, 260), bx = (L - bw) / 2, by0 = L < 500 ? 152 : 140, max = this.paliers[2], r = Math.min(1, this.score / max);
      // les cœurs (mode problèm) sont dessinés ici, au-dessus de la barre : plus de pastille qui recouvre le titre
      if (this.pb && this.cfg.degats) texteContour(ctx, "❤".repeat(Math.max(0, this.coeurs)) + "♡".repeat(Math.max(0, VIES - this.coeurs)), L / 2, by0 - 20, 24, "#ff7a7a");
      ctx.save();
      ctx.fillStyle = "rgba(20,10,4,0.5)"; ctx.fillRect(bx - 2, by0 - 2, bw + 4, 12);
      ctx.fillStyle = this.palier >= 3 ? "#ffb03a" : "#ffe066"; ctx.fillRect(bx, by0, bw * r, 8);
      for (let k = 0; k < 3; k++) {
        const sx = bx + bw * (this.paliers[k] / max), ok = this.palier > k;
        ctx.font = (ok ? 22 : 18) + "px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.globalAlpha = ok ? 1 : 0.55; ctx.fillStyle = ok ? "#ffe066" : "#ffffff";
        ctx.fillText(ok ? "★" : "☆", Math.min(bx + bw, sx), by0 + 4);
      }
      ctx.restore();
    }
    // mot d'accueil du niveau : ce qu'il y a de nouveau
    if (this.intro > 0.01 && this.introL) {
      ctx.save(); ctx.globalAlpha = Math.min(1, this.intro * 1.2);
      texteContour(ctx, this.introL[0], L / 2, H * 0.36, 26, "#ffffff");
      texteContour(ctx, this.introL[1], L / 2, H * 0.36 + 32, 17, "#ffe066");
      ctx.restore();
    }
    // premier niveau : on explique le geste, puis le mot disparaît dès qu'on bouge
    if (this.indice > 0.01) {
      ctx.save(); ctx.globalAlpha = Math.min(1, this.indice * 1.5);
      texteContour(ctx, "Pose ton doigt n'importe où,", L / 2, H * 0.42, 22, "#ffffff");
      texteContour(ctx, "la tant te suit !", L / 2, H * 0.42 + 30, 22, "#ffe066");
      ctx.restore();
    }
  }
}

const BASE_TRANKIL = ["Pose ton doigt n'importe où : la tant suit et attrape les letchis qui tombent. Au centre de la tant, c'est « Pile ! » : un petit bonus.", "Les grappes et les letchis dorés rapportent plus. Garde ta série !", "Pas de guêpes ni de cœurs : seules les feuilles mortes cassent ta série."];
const BASE_PROBLEME = ["Pose ton doigt n'importe où : la tant suit. Grappes et letchis dorés rapportent plus. Attrape au centre de la tant : « Pile ! » rapporte un bonus.", "Une guêpe est annoncée par un « ! » en haut de l'écran : écarte-toi. Plus tu avances, plus les guêpes sont agressives : elles se tournent vers ta tant. Guêpes, peaux de letchi et noyaux te retirent une vie : à la cinquième, la manche s'arrête.", "Les feuilles mortes font perdre 5 points et ta série."];

const def: DefJeu = {
  id: "ramasse-les-letchis",
  titre: "Kas letchi",
  accroche: "Sous le pied de letchi, attrape les fruits dans ta tant !",
  regles: ["Pose ton doigt n'importe où : la tant (le panier) te suit.", "Attrape les letchis ; les grappes, les letchis dorés et, plus tard, les gouttes rapportent plus.", "Évite les guêpes, les peaux et les noyaux de letchi : chacun fait perdre une vie (5 vies).", "Plus les niveaux montent, plus les guêpes sont agressives : elles se tournent vers ta tant.", "Les feuilles mortes cassent ta série."],
  // le défi du jour s'ajoute aux règles, et se met à jour quand on revient à l'accueil
  modes: {
    get trankil() { return [...BASE_TRANKIL, ...lignesDefi()]; },
    get probleme() { return [...BASE_PROBLEME, ...lignesDefi()]; },
  },
  duel: {
    regles: ["Duel contre Ti Zan : vous attrapez les mêmes letchis pendant 40 secondes, avec les règles du mode « problèm » (5 vies).", "Le score de Ti Zan monte en haut de l'écran. Dépasse son score final pour gagner le duel.", "Choisis un niveau : plus il est haut, plus Ti Zan est fort."],
    cible: (n) => objectifDe(n, true) * 1.1,
    duree: () => 40,
  },
  themeFx: "flore",
  niveaux: 150,
  theme: THEMES.jardin,
  images: { grappe: "/jeux/reunion/letchi-grappe.webp", oiseau: "/jeux-3d/marche-des-jus-v2/paille-en-queue.webp", panier: "/jeux/reunion/panier-tant.webp", precieux: "/visuels/letchi-precieux.webp", "goutte-rose": "/jeux/reunion/goutte-rose.webp", "goutte-claire": "/jeux/reunion/goutte-claire.webp", "letchi-reel": "/jeux/reunion/letchi-reel.webp", "letchi-ouvert": "/jeux/reunion/letchi-ouvert.webp", chair: "/jeux/reunion/chair.webp", "chair-croquee": "/jeux/reunion/chair-croquee.webp", noyau: "/jeux/reunion/noyau.webp", "peau-grande": "/jeux/reunion/peau-grande.webp", "peau-petite": "/jeux/reunion/peau-petite.webp", "goutte-jaune": "/jeux/reunion/goutte-jaune.webp", "goutte-ambre": "/jeux/reunion/goutte-ambre.webp" },
  iakwfx: true,
  groupes: CHAPITRES.map((nom, i) => ({ nom, emoji: ["🌱", "🍃", "🍒", "🌅", "✨", "🌧️", "🐦", "🎄", "🧺", "🏆", "⛰️", "🌄", "🌌", "🌈", "👵"][i], debut: i * 10 + 1, fin: i * 10 + 10 })),
  creer: (c, n) => new Letchis(c, n),
};
export default def;
