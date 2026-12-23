// Mon potager péi : on prépare vraiment la terre. Il faut enlever les mauvaises herbes, gratter la terre dure, faire un trou,
// mettre la graine, arroser, puis récolter la commande du marché. Les gestes viennent des jeux de ferme étudiés par iakwfx
// (cycle de gestes, croissance visible, arrosage sans punition, commandes) et des guides de jardinage de La Réunion
// (désherber sur sol humide, paillage). Aucun achat, aucune plante qui meurt : le manque d'eau ou d'entretien ralentit seulement.
import { type Contexte, type DefJeu, type Jeu, THEMES, texteContour, arrondi } from "../commun/moteur2d";
import { creerProgression, etoiles3, emoji, bouton, dedans, disposition, graine, borne, MARGE, type Zone } from "../commun/action-pei";
import { dessinCulture, dessinDecor, etoile5, papillon, coccinelle, pucerons, abeille, verDeTerre, merleMaurice } from "../commun/potager-dessins";
import { chargerPlantes, chargerVivants, photoCulture, photoPapillon, photoRecolte } from "../commun/potager-photos";
import { chargerTerre, photoArrachee, photoBois, photoGratte, photoHerbe, photoPaille, photoSol, photoTas, photoTrou, quelleHerbe, terrePrete } from "../commun/potager-terre";
import { chargerFond } from "../commun/potager-fond";
import { boutonOutil, chargerOutils, photoEpouvantail, photoFilet, photoGraine, photoOutil, photoPailleEnQueue, photoPousse } from "../commun/potager-outils";
import { cadencePrecieux } from "../commun/cadence-precieux";
import { REEL, MOIS, saisonDuMois, nomSaison, facteurSaison, facteurRotation, ajouterHist, jourReel, secheresse } from "../commun/potager-reel";
import { QUESTIONS_JARDIN, type QuestionJardin } from "../commun/potager-questions";
import { chargerKwGardiens, geste as gesteGardiens, lignesBilan, type FicheGardiens } from "../commun/kwgardiens";
import { chargerKwPerf, kwPerfPret } from "../commun/kwperf";

void chargerKwGardiens();   // KwFX Gardiens : chargement discret, le jeu se passe de lui s'il ne vient pas
void chargerKwPerf();       // KwFX Perf : pas de temps fixe

/** Fiche « Gardiens de l'île » : le potager péi, ses légumes et les gestes qui protègent la terre. */
const FICHE_GARDIENS: FicheGardiens = {
  nom: "Mon potager péi", richesse: "Les légumes et fruits cultivés à La Réunion, du bord de mer aux Hauts.",
  menace: "Une terre épuisée, un sol nu sous la pluie ou la sécheresse, et des savoir-faire de jardinier qui ne se transmettent plus.",
  action: "Le joueur désherbe à la main, alterne les cultures, paille le sol, protège ses plants et lit des fiches sourcées.",
  savoir: "La rotation des cultures, les saisons réunionnaises, le paillage et les gestes de la terre.",
  responsabilite: "Chacun peut cultiver de saison, alterner ses légumes et garder son sol vivant.",
  sources: ["DAAF Réunion (Agreste n° 100, 2016)", "Cirad (Ecofrut, Tropileg)", "Météo-France Réunion", "KwFX Champ v4.6 à v4.9 (repères à faire valider)"],
  piliers: { nature: "Le sol, l'eau, les abeilles et les coccinelles du jardin.", patrimoine: "Les légumes péi : brèdes, chouchou, songe, patate douce.", richesse: "Des légumes de saison vendus au marché.", histoire: "Le jardin créole, transmis de famille en famille.", langue: "Les mots du jardin : brède, chouchou, songe, kaz.", gardien: "Le joueur garde la terre vivante et transmet ces gestes." },
};

// ---------------------------------------------------------------------------------------------------------------------
// Les cultures (durées raccourcies pour jouer ; la fiche du carnet donne le vrai savoir)
// ---------------------------------------------------------------------------------------------------------------------
type Culture = { id: string; nom: string; e: string; duree: number; soif: number; niveau: number; soin?: boolean };
const CULTURES: Culture[] = [
  { id: "carotte", nom: "carotte", e: "🥕", duree: 16, soif: 1.0, niveau: 1 },
  { id: "tomate", nom: "tomate", e: "🍅", duree: 20, soif: 1.1, niveau: 1 },
  { id: "brede", nom: "brède mafane", e: "🌿", duree: 12, soif: 0.9, niveau: 1 },
  { id: "chou", nom: "chou de Chine", e: "🥬", duree: 18, soif: 1.0, niveau: 4 },
  { id: "piment", nom: "piment", e: "🌶️", duree: 22, soif: 0.8, niveau: 8 },
  { id: "chouchou", nom: "chouchou", e: "🍐", duree: 26, soif: 1.1, niveau: 12 },
  { id: "patate", nom: "patate douce", e: "🍠", duree: 24, soif: 0.8, niveau: 18 },
  { id: "ananas", nom: "ananas", e: "🍍", duree: 32, soif: 0.7, niveau: 25 },
  { id: "songe", nom: "songe", e: "🌱", duree: 28, soif: 1.4, niveau: 32 },
  { id: "fraise", nom: "fraise", e: "🍓", duree: 18, soif: 1.2, niveau: 40 },
];
for (const c of CULTURES) c.duree = Math.round(c.duree * 0.75);   // un agriculteur pressé : le jeu doit rester vif
for (const id of ["carotte", "brede", "chou", "patate", "songe"]) CULTURES.find((c) => c.id === id)!.soin = true;   // légumes à feuilles ou à racines : on les nettoie avant la vente
const IDS = CULTURES.map((c) => c.id);
/** Carte posée sur le jeu (le jeu s'arrête) : fiche de la Loupe ou question du jardinier. Facultative, sans minuteur ni note. */
type Carte = { kind: "fiche" | "question"; titre: string; corps: string[]; pied: string; q?: QuestionJardin; ordre?: number[]; choisi: number; zones: Zone[]; fermer: Zone };
const NIVEAU_PAILLAGE = 6;
const NIVEAU_ENGRAIS = 2;   // l'engrais arrive dès le niveau 2, quand le joueur a compris l'arrosage
const BOOST_ENGRAIS = 1.7;  // une plante fertilisée pousse 70 % plus vite
/** Couleur du jus et des éclats à la coupe, par culture. */
const DELAI_AIDE = 0.9;   // iakwfx : le joueur ne reste jamais plus de 1,5 s sans savoir quoi faire
const GR = 10;            // la terre dure se gratte par tout petits pixels de terre (18 x 18) : toute la surface doit être nettoyée
// vrais bruitages ElevenLabs déjà dans la sonothèque Kwélafé (aucune voix)
const FICHIERS = { merle: "/jeux/sons/rekolt-la/merle.mp3", guepe: "/jeux/sons/rekolt-la/guepe.mp3", cyclone: "/jeux-3d/marche-des-jus-v2/sons/vent-cyclone.mp3", fort: "/jeux-3d/canons-barachois/sons/ventfort.mp3", tonnerre: "/jeux-3d/commun/kwfx-sons/tonnerre.mp3" };
const SEUIL_GRATTE = 0.7;   // la terre est prête quand 70 % est grattée : plus besoin de chasser le dernier pixel
const TAPS_TROU = 2;      // un trou se creuse en tapotant plusieurs fois
const TERRE = ["#3e2819", "#5a3d28", "#6d4b31", "#80593a", "#96704a"];
type Touffe = { x: number; y: number; h: number; hp: number; sh: number; cd: number; ph: number };
/** Terre, feuille ou brin qui tombe vers le bas après un geste. */
type Miette = { x: number; y: number; vx: number; vy: number; t: number; vie: number; r: number; rot: number; vr: number; k: "terre" | "feuille" | "brin" | "jus" | "herbe"; col: string; n?: number };
/** Distance d'un point à un segment : le doigt qui glisse n'oublie aucune touffe, même s'il va vite. */
function dSeg(px: number, py: number, x0: number, y0: number, x1: number, y1: number) {
  const dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy;
  const u = l > 0 ? Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / l)) : 0;
  return Math.hypot(px - (x0 + u * dx), py - (y0 + u * dy));
}
function mixHex(a: string, b: string, t: number) {
  const f = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = f(a), y = f(b), u = Math.max(0, Math.min(1, t));
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * u).toString(16).padStart(2, "0")).join("");
}

const FAITS = [
  { titre: "La carotte", texte: "La carotte aime une terre meuble et sans cailloux : c'est pour cela qu'on gratte bien le sol avant de semer." },
  { titre: "La tomate", texte: "La tomate a besoin de beaucoup de soleil pour devenir rouge et sucrée. On la récolte quand elle est bien colorée." },
  { titre: "La brède mafane", texte: "La brède mafane fait picoter la langue. Elle est connue à La Réunion pour le bouillon de brèdes et le rougail." },
  { titre: "Le chou de Chine", texte: "Le chou de Chine aime la fraîcheur et un arrosage régulier. On mange ses feuilles en brèdes. Quand il fait trop chaud, il monte en fleurs jaunes." },
  { titre: "Le piment", texte: "Un tout petit piment suffit à relever un rougail ou un carri : on le met toujours en petite quantité sur la table." },
  { titre: "Le chouchou", texte: "Le chouchou pousse en liane, sur une treille. On mange le fruit, mais aussi les jeunes pousses, appelées brèdes chouchou." },
  { titre: "La patate douce", texte: "On plante la patate douce avec une bouture de liane. Ses jeunes feuilles se mangent aussi en brèdes." },
  { titre: "L'ananas", texte: "L'ananas Victoria est une variété réputée de La Réunion. On peut le replanter à partir de la couronne de feuilles du fruit." },
  { titre: "Le songe", texte: "Le songe est le taro de La Réunion. Il aime la terre bien humide. On mange le tubercule et aussi les feuilles, les brèdes songe." },
  { titre: "La fraise", texte: "La fraise aime la fraîcheur. On la plante en rangs, souvent sur un paillage qui garde l'humidité et protège les fruits." },
  { titre: "Désherber après la pluie", texte: "Il est plus facile de désherber sur un sol humide : les racines sortent entières. On arrache les herbes avant qu'elles montent en graines. L'herbe à bouc, aux petites fleurs mauves, sent fort quand on l'écrase." },
  { titre: "Le paillage", texte: "Le paillage est une couche de paille ou de feuilles posée sur la terre. Il garde l'humidité et limite les mauvaises herbes." },
  { titre: "Pourquoi gratter la terre ?", texte: "Une terre meuble laisse passer l'eau et l'air, et les racines s'enfoncent mieux. On dit qu'on ameublit le sol." },
  { titre: "L'engrais", texte: "Le compost, le fumier ou les cendres nourrissent la terre. À La Réunion, on met un peu d'engrais au pied de la plante, sur une terre humide. Trop d'engrais brûle les racines." },
  { titre: "Bien préparer avant de vendre", texte: "Avant le marché, on retire les feuilles abîmées ou jaunies des carottes, des choux et des brèdes. Le légume est plus beau, il se garde mieux et il se vend mieux." },
  { titre: "Les plantes amies", texte: "Deux légumes différents côte à côte se protègent et se partagent la terre : on appelle cela le compagnonnage. Un jardin varié pousse souvent mieux qu'un rang de la même plante." },
  { titre: "Les abeilles", texte: "Les abeilles butinent les fleurs et transportent le pollen d'une fleur à l'autre : c'est la pollinisation. Sans elles, beaucoup de légumes donneraient moins de fruits." },
  { titre: "La coccinelle, amie du jardinier", texte: "La coccinelle mange les pucerons, ces minuscules insectes qui sucent la sève des plantes. Quand elle vient au jardin, on peut protéger ses légumes sans aucun produit." },
  { titre: "L'alizé", texte: "À La Réunion, l'alizé est un vent régulier qui souffle de l'est. Il rafraîchit le jardin, mais il dessèche aussi la terre : on arrose bien, et on pose du paillage pour garder l'eau." },
  { titre: "Le tuteur et la treille", texte: "La tomate est attachée à un tuteur pour ne pas tomber sous le poids de ses fruits. Le chouchou grimpe sur une treille : cultiver en hauteur fait gagner de la place et de la lumière." },
  { titre: "Le ver de terre", texte: "Le ver de terre creuse de petites galeries : l'air et l'eau passent mieux et les racines respirent. Ses déjections nourrissent aussi la terre. Un sol qui a des vers est un sol vivant." },
  { titre: "Reboucher le trou", texte: "Une fois la graine déposée, on la recouvre de la terre sortie du trou, puis on tasse doucement. La graine reste au chaud, à l'abri des oiseaux, et la terre garde l'humidité." },
  { titre: "Le merle Maurice", texte: "Le merle Maurice, ou bulbul orphée, a une huppe noire et une tache rouge sur la joue. Il vient d'Asie et il est arrivé à La Réunion en 1972. Il aime beaucoup les fruits, et il transporte les graines de plantes envahissantes. Au jardin, un filet protège les récoltes. Ne le confonds pas avec le merle péi, qui ne vit que sur notre île." },
  { titre: "Le filet et l'épouvantail", texte: "Un filet à mailles fines posé sur les plants empêche les oiseaux de picorer, sans leur faire de mal. Un épouvantail éloigne aussi les oiseaux, surtout si on le déplace de temps en temps : ils s'habituent vite." },
  { titre: "L'alerte cyclonique", texte: "À La Réunion, l'alerte cyclonique a plusieurs niveaux : pré-alerte jaune (je m'informe), alerte orange (je me prépare), alerte rouge (je me confine), puis alerte violette pour un danger exceptionnel. Au jardin, on récolte ce qui est mûr et on protège les plantes avant l'alerte rouge." },
  { titre: "Une commande, des légumes variés", texte: "Cultiver plusieurs légumes différents sur un jardin aide à garder une terre en bonne santé. Chaque plante a ses besoins." },
];
const DEFIS = [
  { txt: "Récolte 8 légumes en une partie", cle: "recoltes", cible: 8 },
  { txt: "Récolte 3 légumes superbes (soin parfait)", cle: "superbes", cible: 3 },
  { txt: "Arrache 15 mauvaises herbes", cle: "herbes", cible: 15 },
  { txt: "Arrose 14 fois", cle: "arrosages", cible: 14 },
  { txt: "Enchaîne 10 gestes de suite", cle: "chaine", cible: 10 },
];
const P = creerProgression("potager-pei", "Carnet du potager", DEFIS, FAITS, "🥕");

// ---------------------------------------------------------------------------------------------------------------------
// Les outils
// ---------------------------------------------------------------------------------------------------------------------
const OUTILS = [
  { id: "herbes", nom: "🌿 Herbes", court: "désherber" },
  { id: "gratter", nom: "⛏️ Gratter", court: "gratter" },
  { id: "trouer", nom: "🕳️ Trouer", court: "trouer" },
  { id: "semer", nom: "🌱 Semer", court: "semer" },
  { id: "reboucher", nom: "🤲 Reboucher", court: "reboucher" },
  { id: "arroser", nom: "💧 Arroser", court: "arroser" },
  { id: "recolter", nom: "🧺 Récolter", court: "récolter" },
  { id: "engrais", nom: "🧪 Engrais", court: "fertiliser" },
  { id: "pailler", nom: "🌾 Pailler", court: "pailler" },
  { id: "filet", nom: "🕸️ Filet", court: "filet" },
  { id: "epouvantail", nom: "🧑‍🌾 Épouvantail", court: "épouvantail" },
  { id: "loupe", nom: "🔍 Loupe", court: "observer" },
] as const;
type IdOutil = (typeof OUTILS)[number]["id"];

/** Le tri avant la vente : un légume à la fois, on coupe d'un geste ses feuilles abîmées. */
type Feuille = { a: number; mal: boolean; coupe: number };
type Tri = { it: { crop: number; t: number; f: number }; feuilles: Feuille[]; n: number; pause: number; trace: { x: number; y: number; t: number }[]; retour: Zone };
/** La cajette : on glisse les légumes propres dans les cases de la caisse avant de les vendre. */
type Stk = { crop: number; t: number; f: number };
type Emb = { items: Stk[]; place: (Stk | null)[]; drag: { it: Stk; x: number; y: number; x0: number; y0: number } | null; pause: number; retour: Zone };
type Etat = "herbes" | "dure" | "meuble" | "trou" | "semee" | "graine" | "pousse" | "mur";
type Case = {
  e: Etat; herbe: number; gratte: number; crop: number; age: number; eau: number; germe: number;
  herbette: number; paille: boolean; sec: number; envahie: number; pulse: number; sec_t: number; arro: number;
  tf: Touffe[]; tfN: number; tfPret: boolean; gen: number; gr: number[]; grN: number; fo: number; t0: number; fert: boolean; pucerons: number; reb: number; verN: number; filet: boolean; hist: number[]; fat: string;
};
const neuve = (herbe: number): Case => ({ e: "herbes", herbe, gratte: 0, crop: -1, age: 0, eau: 0, germe: 0, herbette: 0, paille: false, sec: 0, envahie: 0, pulse: 0, sec_t: 0, arro: 0, tf: [], tfN: 0, tfPret: false, gen: 0, gr: [], grN: 0, fo: 0, t0: -1 , fert: false, pucerons: 0, reb: 0, verN: 0, filet: false, hist: [], fat: "" });

const MESSAGES: Record<Etat, string> = {
  herbes: "Il faut d'abord enlever les mauvaises herbes.",
  dure: "La terre est dure : gratte-la d'abord.",
  meuble: "Fais un trou avec le plantoir.",
  trou: "Mets une graine dans le trou.",
  semee: "La graine est dans le trou : rebouche-le avec la terre.",
  graine: "Arrose la graine pour qu'elle germe.",
  pousse: "Elle pousse. Pense à l'arroser.",
  mur: "C'est mûr : récolte !",
};

// ---------------------------------------------------------------------------------------------------------------------
// Dessin d'un légume (emoji ou forme dessinée quand l'emoji ne ressemble pas)
// ---------------------------------------------------------------------------------------------------------------------
function dessinLegume(ctx: CanvasRenderingContext2D, cu: Culture, x: number, y: number, s: number, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  if (photoRecolte(ctx, cu.id, s)) { ctx.restore(); return; }   // le vrai légume du Directeur ; sinon le dessin d'avant
  if (cu.id === "chouchou") {
    ctx.fillStyle = "#8fcf6a"; ctx.strokeStyle = "#4f8a3a"; ctx.lineWidth = Math.max(2, s * 0.05);
    ctx.beginPath(); ctx.moveTo(0, -s * 0.42);
    ctx.bezierCurveTo(s * 0.22, -s * 0.3, s * 0.38, s * 0.1, s * 0.2, s * 0.38);
    ctx.quadraticCurveTo(0, s * 0.48, -s * 0.2, s * 0.38);
    ctx.bezierCurveTo(-s * 0.38, s * 0.1, -s * 0.22, -s * 0.3, 0, -s * 0.42); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#5a9a45"; ctx.beginPath(); ctx.moveTo(0, -s * 0.3); ctx.lineTo(0, s * 0.3); ctx.stroke();
  } else if (cu.id === "songe") {
    ctx.fillStyle = "#3f9a4a"; ctx.strokeStyle = "#245a2c"; ctx.lineWidth = Math.max(2, s * 0.05);
    ctx.beginPath(); ctx.moveTo(0, s * 0.42);
    ctx.bezierCurveTo(-s * 0.5, s * 0.1, -s * 0.38, -s * 0.38, 0, -s * 0.3);
    ctx.bezierCurveTo(s * 0.38, -s * 0.38, s * 0.5, s * 0.1, 0, s * 0.42); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#9bd68c"; ctx.beginPath(); ctx.moveTo(0, s * 0.38); ctx.lineTo(0, -s * 0.2); ctx.moveTo(0, s * 0.15); ctx.lineTo(-s * 0.22, -s * 0.05); ctx.moveTo(0, s * 0.15); ctx.lineTo(s * 0.22, -s * 0.05); ctx.stroke();
  } else if (cu.id === "brede") {
    ctx.fillStyle = "#4fae4a"; ctx.strokeStyle = "#2a6a2c"; ctx.lineWidth = Math.max(2, s * 0.04);
    for (let i = -2; i <= 2; i++) { ctx.save(); ctx.rotate(i * 0.42); ctx.beginPath(); ctx.ellipse(0, -s * 0.2, s * 0.11, s * 0.24, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); }
    ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.arc(0, -s * 0.02, s * 0.07, 0, 7); ctx.fill();
  } else {
    ctx.fillStyle = "#ffffff";   // l'opacité du remplissage s'applique aussi aux emojis couleur
    emoji(ctx, cu.e, 0, 0, s * 0.8);
  }
  ctx.restore();
}

/** Mélange deux couleurs hexadécimales (t de 0 à 1) : sert à faire descendre le soleil sans changer le dessin. */
function melange(a: string, b: string, t: number) {
  const f = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = f(a), y = f(b), u = Math.max(0, Math.min(1, t));
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * u)).join(",")})`;
}
function etincelle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath(); ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
}

// ---------------------------------------------------------------------------------------------------------------------
class Potager implements Jeu {
  L: number; H: number; pb: boolean;
  niveau: number;
  cases: Case[] = [];
  cols = 3; lig = 3;
  scene: Zone = { x: 0, y: 0, w: 0, h: 0 };
  boutons: Zone[] = [];
  outils: IdOutil[] = [];
  puces: { z: Zone; i: number }[] = [];
  ticket: Zone = { x: 0, y: 0, w: 0, h: 0 };
  zoneMsg: Zone = { x: 0, y: 0, w: 0, h: 0 };
  memeLigne = false;
  champ: Zone & { s: number; gap: number } = { x: 0, y: 0, w: 0, h: 0, s: 0, gap: 6 };
  outil: IdOutil = "herbes";
  graineSel = 0;
  dispo: number[] = [];
  commande: { crop: number; n: number; fait: number }[] = [];
  t = 0; duree = 0; fini = false;
  score = 0; recoltes = 0; superbes = 0; herbesArr = 0; arrosages = 0; pailles = 0; qTotal = 0;
  msg = ""; msgT = 0;
  pluie = 0; prochainePluie = 18; humide = 0; ciel = false;
  appui = 0; glisse = false; derniere = -1; doigt: { x: number; y: number } | null = null;
  precieux: { x: number; y: number; t: number } | null = null; precieuxPris = 0; precieuxVu = false;
  hudT = 0; rnd: () => number;
  ripples: { x: number; y: number; t: number; c: string }[] = [];
  // iakwfx : rythme des gestes, abeille qui aide, plantes amies ; KwFX : lumière du soir, envol des récoltes
  chaine = 0; chaineT = 0; chaineMax = 0;
  envols: { x: number; y: number; crop: number; t: number }[] = [];
  slots: Record<number, { x: number; y: number }> = {};
  ticketPulse = 0;
  abeille: { x: number; y: number; dir: number; t: number; y0: number } | null = null; prochaineAbeille = 14; abeillePrise = 0;
  nuit = 0; nuitCible = 0; nuitEnvoyee = 0; amis: number[] = []; amiDit = false;
  lampes: Record<number, { eteindre: (ms?: number) => void } | null> = {};
  stock: { crop: number; t: number; f: number }[] = []; ventes: { crop: number; age: number }[] = []; venteT = 0; venteBonus = { n: 0, somme: 0 };
  inactif = 0; ticketBox: Zone = { x: 0, y: 0, w: 0, h: 0 };
  coupes: { x: number; y: number; t: number; ang: number; q: number; crop: number }[] = [];
  ventT = 4; oiseau: { x: number; y: number; t: number } | null = null; prochainOiseau = 12;
  // KwFX : vent, soleil du jour, papillons ; iakwfx : arrosoir large gagné au rythme, coccinelle contre les pucerons
  vent = 0.2; ventCible = 0.2; rafaleT = 12; rafale = 0; couvert = 0; soleil = 0; alizeDit = false;
  large = 0; largeDit = false; arcEnCiel = 0;
  epouv = -1; merlesBloques = 0; filetDit = false;
  cyclone: { ph: "pre" | "orange" | "rouge" | "fin"; t: number } | null = null; prochainCyclone = 70; cycProt = 0; cycAbim = 0; cyclonesVus = 0; cycDit = false;
  vers: { x: number; y: number; t: number; vie: number; sens: number }[] = []; verDit = false; versPris = 0;
  merle: { x: number; y: number; tx: number; ty: number; ph: "vol" | "pose" | "pique" | "fuite"; t: number; cible: number; dir: number; coups: number; pk: number; vu: number } | null = null; prochainMerle = 26; merleDit = false; merlesChasses = 0; merleMange = 0; rebDit = false;
  abeillesA: { x: number; y: number; ci: number; t: number; ph: number; dir: number; visite: boolean }[] = []; abeilleDit = false; coccinellesTerre = 0;
  cocc: { x: number; y: number; tx: number; ty: number; ph: "arrive" | "attend" | "mange" | "part"; t: number; cible: number; ang: number } | null = null; proPuceron = 34; coccPris = 0; coccDans = 0; puceronDit = false;
  papillons = Array.from({ length: 4 }, (_, i) => ({ ph: i * 1.7 + 0.4, vx: 0.05 + i * 0.013, ox: 0.2 + i * 0.2, oy: 0.2 + (i % 2) * 0.12, c1: ["#ff9a3c", "#ffd23f", "#6ab8ff", "#ff6aa8"][i], c2: ["#e8452e", "#f0a82a", "#3a6ad8", "#c8408a"][i] }));
  motes = Array.from({ length: 22 }, (_, i) => ({ x: (i * 0.6180339) % 1, y: (i * 0.3819660 + 0.1) % 1, v: 0.012 + (i % 5) * 0.006, r: 1.2 + (i % 3) * 0.9, ph: i * 1.3 }));
  // KwFX Champ (v4.6 à v4.9) : calendrier réunionnais, terre fatiguée, loupe, sécheresse, questions du jardinier (jamais de punition)
  mois = 0; seche = false; saisonDit = false; rotDit = false; secheDit = false; loupeDit = false;
  qDispo = false; qFaite = false; qBonnes = 0; qRepondues = 0; qBtn: Zone = { x: 0, y: 0, w: 0, h: 0 }; moisBox: Zone = { x: 0, y: 0, w: 0, h: 0 };
  carte: Carte | null = null; tireesQ = 0; fatSemees = 0;
  gd = { herbes: 0, semis: 0, alterne: 0, paille: 0, alliees: 0, ventes: 0, cyclone: 0 };
  pas: { avancer: (dt: number) => number } | null = null;
  miettes: Miette[] = []; engraisDit = false; tri: Tri | null = null; emb: Emb | null = null; sonGratte = 0; racineDit = false; survol = -1; survolT = 0;

  constructor(private c: Contexte, niveau: number) {
    this.L = c.L; this.H = c.H; this.pb = c.mode === "probleme"; this.niveau = niveau;
    this.rnd = graine(niveau * 7919 + (this.pb ? 13 : 0));
    this.dispo = CULTURES.map((cu, i) => (cu.niveau <= niveau ? i : -1)).filter((i) => i >= 0);
    chargerPlantes(this.dispo.map((i) => IDS[i])); chargerVivants(); chargerTerre(); chargerFond(); chargerOutils();
    this.graineSel = this.dispo[0];
    this.outils = OUTILS.filter((o) => (o.id !== "pailler" || niveau >= NIVEAU_PAILLAGE) && (o.id !== "engrais" || niveau >= NIVEAU_ENGRAIS) && (o.id !== "filet" || niveau >= 4) && (o.id !== "epouvantail" || niveau >= 10) && (o.id !== "loupe" || niveau >= 3)).map((o) => o.id);
    try { c.sons.prechargerFichiers(Object.values(FICHIERS)); } catch { /* jamais bloquant */ }
    // le calendrier : le niveau 1 tombe dans le mois réel, chaque niveau fait avancer d'un mois (`window.__kwPotagerMois` pour les essais)
    { const w = typeof window !== "undefined" ? (window as unknown as { __kwPotagerMois?: number }) : null; const base = w?.__kwPotagerMois ?? new Date().getMonth(); this.mois = (((base + niveau - 1) % 12) + 12) % 12; }
    this.seche = secheresse(niveau, this.mois);
    if (this.seche) this.prochainePluie = 90;
    this.nouvelleParcelle();
    this.mise(true);
    this.dire(niveau <= 2 ? "Choisis un outil, puis touche ou glisse sur les cases." : "Prépare tes parcelles et sers la commande du marché.", 6);
    if (this.seche) { this.dire("Saison sèche : la terre sèche vite. Le paillage aide.", 5); this.secheDit = true; }
    this.hud();
    this.meteo(null);
    this.soleil = ((niveau * 37) % 100) / 100 * 0.45;   // chaque niveau commence à une autre heure du jour
    const chap = GROUPES.find((g) => g.debut === niveau);
    if (chap) setTimeout(() => { try { this.c.kw.banniere(`${chap.emoji} ${chap.nom}`, 0.6); } catch { /* jamais bloquant */ } }, 1100);
    this.nuitCible = !this.pb && niveau % 10 === 0 ? 0.35 : 0;
    if (this.nuitCible > 0) { this.nuit = this.nuitCible; this.nuitEnvoyee = this.nuitCible; try { this.c.kw.lucioles(5); } catch { /* jamais bloquant */ } }
  }

  // ------------------------------------------------------------ préparation du niveau
  nouvelleParcelle() {
    const n = this.niveau;
    const nb = borne(4 + Math.floor(n / 5) + (n >= 3 ? Math.floor((n - 3) / 4) : 0), 4, 16);
    const dur = n < 10 ? 1 : 2;
    this.cases = Array.from({ length: nb }, () => neuve(this.rnd() < 0.4 ? dur : 1));
    // commande du marché : plus longue et plus variée avec les niveaux
    // dès le niveau 3, la commande mélange plusieurs légumes ; plus on monte, plus il y en a en même temps (jusqu'à 6)
    const types = Math.min(this.dispo.length, n < 3 ? 1 : 2 + Math.floor((n - 3) / 3), 6);
    const K = borne(2 + Math.floor(n / 4) + (types - 1), types, 14);
    const choix: number[] = [];
    const pool = this.dispo.slice();
    { const sais = pool.filter((i) => facteurSaison(CULTURES[i].id, this.mois) >= 1); if (sais.length >= types) pool.splice(0, pool.length, ...sais); }   // la commande du marché suit la saison quand c'est possible
    while (choix.length < types && pool.length) choix.push(pool.splice(Math.floor(this.rnd() * pool.length), 1)[0]);
    this.commande = choix.map((crop, i) => ({ crop, n: Math.floor(K / choix.length) + (i < K % choix.length ? 1 : 0), fait: 0 }));
    this.commande = this.commande.filter((o) => o.n > 0);
    this.duree = this.pb ? borne(Math.round(90 + K * 16 - n * 0.3), 100, 260) : 0;
  }

  mise(ajuster = false) {
    // 40 px sont gardés en bas pour le lien kwelafeproduction.com, qui flotte au centre de l'écran
    const d = disposition(this.L, this.H - 40, this.outils.length, this.outils.length > 9 ? 4 : this.outils.length > 8 ? 3 : this.outils.length > 6 ? 4 : 3, 2);
    this.boutons = d.boutons; this.scene = { ...d.scene };
    if (d.paysage) { const haut = 96; this.scene.h += this.scene.y - haut; this.scene.y = haut; }
    const compact = this.H < 520;
    // puces de graines en haut de la scène
    const pw = compact ? 40 : 46, g = 6, par = Math.max(1, Math.floor((this.scene.w + g) / (pw + g)));
    this.puces = this.dispo.map((i, k) => ({ i, z: { x: this.scene.x + (k % par) * (pw + g), y: this.scene.y + Math.floor(k / par) * (pw - 2 + g), w: pw, h: pw - 4 } }));
    const rows = Math.ceil(this.dispo.length / par), chipsH = rows * (pw - 2 + g) + 2;
    const derniere = (this.dispo.length - (rows - 1) * par) * (pw + g), tw = 96 + 64 * this.commande.length;
    this.memeLigne = rows === 1 && derniere + tw <= this.scene.w;
    // petit écran en paysage : le bon de commande passe au-dessus des boutons, à droite, pour laisser la place au potager
    const droite = d.paysage && compact && this.boutons.length > 0;
    const bandeau = chipsH + (this.memeLigne || droite ? 0 : 34), msgH = compact ? 36 : 52;
    const bx = droite ? Math.min(...this.boutons.map((b) => b.x)) : 0;
    this.ticket = droite ? { x: bx, y: 92, w: this.L - MARGE - bx, h: 30 } : this.memeLigne ? { x: this.scene.x + derniere + 4, y: this.scene.y + 4, w: this.scene.w - derniere - 4, h: 30 } : { x: this.scene.x, y: this.scene.y + chipsH, w: this.scene.w, h: 30 };
    this.zoneMsg = { x: this.scene.x, y: this.scene.y + this.scene.h - msgH + 4, w: this.scene.w, h: msgH - 6 };
    const zh = this.scene.h - bandeau - msgH - 20, zy = this.scene.y + bandeau + 10, gap = 6, nb = this.cases.length;
    // la grille qui donne les plus grandes cases dans la place disponible
    let meilleur = { s: 0, cols: 3 };
    const portrait = this.H > this.L;   // sur téléphone tenu droit, le potager est vertical : peu de colonnes, beaucoup de rangées
    for (let cols = 2; cols <= Math.min(portrait ? (nb <= 9 ? 2 : 3) : 10, nb); cols++) {
      const lig = Math.ceil(nb / cols), s = Math.min((this.scene.w - gap * (cols - 1)) / cols, (zh - gap * (lig - 1)) / lig);
      if (s > meilleur.s) meilleur = { s, cols };
    }
    this.cols = meilleur.cols;
    // au départ, on arrondit le nombre de cases pour que la dernière rangée soit pleine
    if (ajuster) {
      const cible = this.cols * Math.max(1, Math.round(nb / this.cols));
      while (this.cases.length < cible) this.cases.push(neuve(1));
      while (this.cases.length > cible) this.cases.pop();
    }
    this.lig = Math.ceil(this.cases.length / this.cols);
    {
      const sRec = Math.min((this.scene.w - gap * (this.cols - 1)) / this.cols, (zh - gap * (this.lig - 1)) / this.lig);
      if (sRec > 0) meilleur.s = sRec;
    }
    const s = Math.max(12, meilleur.s), w = s * this.cols + gap * (this.cols - 1), h = s * this.lig + gap * (this.lig - 1);
    this.champ = { x: this.scene.x + (this.scene.w - w) / 2, y: zy + Math.max(0, (zh - h) / 2), w, h, s, gap };
  }
  redim(L: number, H: number) { this.L = L; this.H = H; this.mise(); }

  caseZone(i: number): Zone {
    const { s, gap } = this.champ, cx = i % this.cols, cy = Math.floor(i / this.cols);
    return { x: this.champ.x + cx * (s + gap), y: this.champ.y + cy * (s + gap), w: s, h: s };
  }
  caseSous(x: number, y: number) {
    for (let i = 0; i < this.cases.length; i++) if (dedans(this.caseZone(i), x, y)) return i;
    return -1;
  }

  // ------------------------------------------------------------ messages, HUD, météo
  dire(t: string, d = 2.6) { this.msg = t; this.msgT = d; }
  hud() {
    const reste = this.duree ? Math.max(0, this.duree - this.t) : null;
    const total = this.commande.reduce((a, o) => a + o.n, 0), faits = this.commande.reduce((a, o) => a + Math.min(o.fait, o.n), 0);
    this.c.hud({ score: this.score, temps: reste, objectif: `${faits}/${total}` });
  }
  meteo(nom: string | null) {
    try { this.c.ciel({ meteo: nom, force: nom ? 0.55 : 0, vent: 0.15 }); } catch { /* jamais bloquant */ }
  }

  // ------------------------------------------------------------ gestes
  down(x: number, y: number) {
    if (this.fini) return;
    this.c.sons.reveiller(); this.inactif = 0;
    if (this.carte) { this.carteDown(x, y); return; }
    if (this.qDispo && !this.qFaite && !this.emb && !this.tri && dedans(this.qBtn, x, y)) { this.ouvrirQuestion(); return; }
    if (this.emb) {
      if (dedans(this.emb.retour, x, y)) { this.emb = null; this.c.sons.clic(); this.glisse = false; return; }
      this.doigt = { x, y }; this.embDown(x, y); return;
    }
    if (this.tri) {
      if (dedans(this.tri.retour, x, y)) { this.tri = null; this.c.sons.clic(); this.glisse = false; return; }
      this.glisse = true; this.doigt = { x, y }; return;
    }
    if (this.stock.length && dedans({ x: this.ticketBox.x - 8, y: this.ticketBox.y - 8, w: this.ticketBox.w + 16, h: this.ticketBox.h + 16 }, x, y)) { this.vendre(); return; }
    for (let k = 0; k < this.boutons.length; k++) {
      if (dedans(this.boutons[k], x, y)) {
        this.outil = this.outils[k]; this.appui = 0.2; this.c.sons.clic();
        this.dire(this.consigneOutil(), 2.4); this.hud(); return;
      }
    }
    for (const p of this.puces) if (dedans(p.z, x, y)) {
      this.graineSel = p.i; this.outil = "semer"; this.c.sons.clic();
      this.dire(`Graine choisie : ${CULTURES[p.i].nom}`, 1.8); this.hud(); return;
    }
    if (this.abeille && Math.hypot(this.abeille.x - x, this.abeille.y - y) < 38) { this.prendreAbeille(); return; }
    if (this.cocc && this.cocc.ph === "attend" && Math.hypot(this.cocc.x - x, this.cocc.y - y) < 40) { this.guiderCocc(); return; }
    if (this.chasser(x, y)) { this.glisse = true; this.doigt = { x, y }; return; }
    if (this.attraperVer(x, y)) return;
    if (this.precieux && Math.hypot(this.precieux.x - x, this.precieux.y - y) < 40) { this.prendrePrecieux(); return; }
    const i = this.caseSous(x, y);
    this.glisse = true; this.derniere = -1; this.doigt = { x, y };
    if (i >= 0) { this.derniere = i; this.survol = i; this.survolT = 0.9; this.agir(i, true, { x, y }, { x, y }); }
  }
  move(x: number, y: number) {
    if (this.fini || this.carte) return;
    if (this.emb) { this.doigt = { x, y }; this.inactif = 0; if (this.emb.drag) { this.emb.drag.x = x; this.emb.drag.y = y; } return; }
    if (this.tri) { const q0 = this.doigt ?? { x, y }; this.doigt = { x, y }; this.inactif = 0; if (this.glisse) this.triGeste(q0, { x, y }); return; }
    const p0 = this.doigt ?? { x, y };
    this.doigt = { x, y };
    const i = this.caseSous(x, y);
    if (i >= 0) { this.survol = i; this.survolT = 0.9; }   // l'outil de la case apparaît quand on passe dessus
    if (!this.glisse) return;
    this.inactif = 0;
    this.chasser(x, y); this.attraperVer(x, y);
    if (i < 0) return;
    // les herbes et la terre se travaillent en continu, sur toute la surface ; le trou, case par case
    const brosse = this.outil === "herbes" || this.outil === "gratter" || this.outil === "reboucher";
    if (i !== this.derniere) { this.derniere = i; this.agir(i, false, p0, { x, y }); }
    else if (brosse) this.agir(i, false, p0, { x, y });
  }
  up() { if (this.carte) return; if (this.emb) { this.embUp(); this.doigt = null; return; } this.glisse = false; this.derniere = -1; this.doigt = null; this.survolT = Math.min(this.survolT, 0.5); }

  /** iakwfx : le rythme des gestes. Aucune punition quand la chaîne se rompt, elle repart simplement. */
  /** iakwfx : au bout de 12 gestes de suite, l'arrosoir devient large (il mouille aussi les cases voisines). Jamais de perte si on s'arrête. */
  rythmeFort(cx: number, cy: number) {
    if (this.chaine > 0 && this.chaine % 12 === 0 && this.large === 0 && this.outils.includes("arroser")) {
      this.large = 1; this.c.sons.doux(6); this.c.kw.joue("anneau", cx, cy, { intensite: 0.5 });
      this.dire("Bravo, quel rythme ! Ton arrosoir est large : le prochain arrosage mouille aussi les cases voisines.", 3.6);
      this.largeDit = true;
    }
    if (this.chaine === 15) this.c.kw.comboMax(this.L / 2, this.H * 0.3, "OTÉ !");
  }
  geste(cx: number, cy: number) {
    this.chaine = this.chaineT > 0 ? this.chaine + 1 : 1; this.chaineT = 2.4;
    if (this.chaine > this.chaineMax) this.chaineMax = this.chaine;
    this.rythmeFort(cx, cy);
    try { this.c.kw.ev(this.chaine % 5 === 0 ? "trouve" : "bonne", cx, cy); } catch { /* jamais bloquant */ }   // chaque geste juste est une petite victoire pour KwFX
    if (this.chaine % 5 === 0) {
      this.score += Math.min(30, 10 * (this.chaine / 5));
      this.c.kw.joue("etoiles", cx, cy, { intensite: 0.25 }); this.c.sons.doux(Math.min(this.chaine / 5, 6));
    }
  }
  prendreAbeille() {
    const b = this.abeille; if (!b) return; this.abeille = null; this.abeillePrise++; this.score += 30;
    let aide = 0; for (const k of this.cases) if (k.e === "pousse") { k.age = Math.min(0.999, k.age + 0.09); aide++; }
    this.c.sons.doux(3); this.c.kw.joue("poussiereOr", b.x, b.y, { intensite: 0.4 });
    this.dire(aide ? "L'abeille a butiné : tes plantes poussent plus vite." : "L'abeille te dit merci.", 2.6);
    if (this.abeillePrise === 1) this.hud();
  }

  /** La coccinelle attend qu'on la guide : elle mange les pucerons (lutte naturelle, sans produit). */
  guiderCocc() {
    const c = this.cocc; if (!c || c.ph !== "attend") return;
    const z = this.caseZone(c.cible); c.ph = "mange"; c.t = 0; c.tx = z.x + z.w * 0.5; c.ty = z.y + z.h * 0.45;
    this.c.sons.doux(2); this.c.kw.joue("etoiles", c.x, c.y, { intensite: 0.3 });
  }
  /** Pucerons et coccinelle : un petit événement sans pression. Les pucerons ralentissent une plante, puis s'en vont d'eux-mêmes. */
  vieInsectes(dt: number) {
    this.proPuceron -= dt;
    if (this.proPuceron <= 0 && !this.cocc && this.niveau >= 4 && !this.cases.some((k) => k.pucerons > 0)) {
      const cand = this.cases.map((k, i) => (k.e === "pousse" && k.age > 0.12 && k.age < 0.85 ? i : -1)).filter((i) => i >= 0);
      if (cand.length) {
        const i = cand[Math.floor(this.rnd() * cand.length)], z = this.caseZone(i);
        this.cases[i].pucerons = 30; this.proPuceron = 50 + this.rnd() * 25;
        const dir = this.rnd() < 0.5 ? 1 : -1;
        this.cocc = { x: dir > 0 ? -20 : this.L + 20, y: z.y - 10, tx: z.x + z.w * 0.5, ty: z.y + z.h * 0.12, ph: "arrive", t: 0, cible: i, ang: 0 };
        if (!this.puceronDit) { this.puceronDit = true; this.dire("Des pucerons sur une plante ! Une coccinelle arrive : touche-la pour qu'elle les mange.", 4.2); }
      } else this.proPuceron = 8;
    }
    for (const k of this.cases) if (k.pucerons > 0) { k.pucerons -= dt; if (k.e !== "pousse") k.pucerons = 0; }
    const c = this.cocc; if (!c) return;
    c.t += dt;
    const vers = (vit: number) => { const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy) || 1; c.x += (dx / d) * Math.min(d, vit * dt); c.y += (dy / d) * Math.min(d, vit * dt); c.ang = Math.atan2(dy, dx) + Math.PI / 2; return d; };
    if (c.ph === "arrive") { if (vers(this.L * 0.3) < 4) { c.ph = "attend"; c.t = 0; } }
    else if (c.ph === "attend") { c.x = c.tx + Math.sin(c.t * 2) * 6; c.y = c.ty + Math.cos(c.t * 3) * 4; c.ang = Math.sin(c.t * 2) * 0.5; if (c.t > 10) { c.ph = "part"; c.t = 0; c.tx = c.x > this.L / 2 ? this.L + 40 : -40; c.ty = c.y - 40; } }
    else if (c.ph === "mange") {
      const d = vers(this.L * 0.35);
      if (d < 4 && c.t > 0.4) {
        const k = this.cases[c.cible];
        if (k.pucerons > 0) { k.pucerons = 0; const z = this.caseZone(c.cible); this.score += 25; this.coccPris++; this.c.kw.joue("etoiles", z.x + z.w / 2, z.y + z.h * 0.4, { intensite: 0.4 }); this.c.sons.doux(4); this.c.kw.joue("poussiereOr", z.x + z.w / 2, z.y + z.h * 0.4, { intensite: 0.3 }); this.dire("La coccinelle mange les pucerons : une aide naturelle du jardin, sans produit !", 3.2); }
        c.ph = "part"; c.t = 0; c.tx = c.x > this.L / 2 ? this.L + 40 : -40; c.ty = c.y - 60;
      }
    } else { vers(this.L * 0.3); if (c.t > 4 || c.x < -30 || c.x > this.L + 30) this.cocc = null; }
  }


  // ------------------------------------------------------------ vers de terre, rebouchage, merle Maurice
  /** Un ver de terre sort de la terre un instant : décor vivant, et petit merci quand on le touche. */
  versSortir(x: number, y: number) {
    if (this.vers.length >= 3) return;
    this.vers.push({ x, y, t: 0, vie: 3.4, sens: this.rnd() < 0.5 ? 1 : -1 });
    if (!this.verDit) { this.verDit = true; this.dire("Un ver de terre ! Il aère la terre : touche-le pour lui dire merci.", 3.4); }
  }
  attraperVer(x: number, y: number) {
    const r = Math.max(24, this.champ.s * 0.2);
    for (const v of this.vers) {
      if (v.t < 0.35 || v.vie - v.t < 0.3) continue;
      if (Math.hypot(x - v.x, y - (v.y - this.champ.s * 0.1)) < r) {
        this.vers = this.vers.filter((u) => u !== v); this.versPris++; this.score += 12;
        this.c.kw.joue("etoiles", v.x, v.y - this.champ.s * 0.1, { intensite: 0.3 }); this.c.sons.doux(3);
        this.dire("Merci, ver de terre ! Il aère le sol : l'eau et l'air arrivent mieux aux racines.", 3);
        return true;
      }
    }
    return false;
  }
  /** Reboucher : on glisse le doigt, la terre mise de côté retombe dans le trou sur la graine. */
  reboucher(i: number, p0: { x: number; y: number }, p1: { x: number; y: number }, tape: boolean) {
    const k = this.cases[i], z = this.caseZone(i), s = z.w, hx = z.x + s * 0.5, hy = z.y + s * 0.62, px = z.x + s * 0.8, py = hy + s * 0.05;
    const d = Math.hypot(p1.x - p0.x, p1.y - p0.y);
    if (d < 1) { if (!tape) return; k.reb = Math.min(1, k.reb + 0.03); this.dire("Glisse le doigt sur la case : la terre du côté retombe dans le trou.", 2.6); }
    else k.reb = Math.min(1, k.reb + d / (s * 0.9));
    const u = Math.random(); this.jeter(px + (hx - px) * u, py - s * 0.05 - Math.sin(u * Math.PI) * s * 0.06, "terre", 1, { vx: 0.35, haut: 0.1 });
    k.pulse = Math.max(k.pulse, 0.08);
    if (this.t - this.sonGratte > 0.07) { this.sonGratte = this.t; this.c.sons.terre(); }
    if (k.reb >= 1) {
      k.e = "graine"; k.germe = 0; k.reb = 0; this.score += 10;
      this.jeter(hx, hy, "terre", 8, { vx: 1.6, haut: 0.6 }); this.c.sons.pop(2); this.c.sons.doux(3);
      this.c.kw.joue("poussiere", hx, hy, { intensite: 0.3 }); this.c.kw.joue("etoiles", hx, hy, { intensite: 0.2 });
      k.pulse = 0.3; this.ripples.push({ x: hx, y: hy, t: 0, c: "255,255,255" }); this.geste(hx, hy);
      this.dire(this.rebDit ? "Graine recouverte : arrose-la pour qu'elle germe." : "Graine recouverte : elle est au chaud et à l'abri. Arrose-la pour qu'elle germe.", 2.8); this.rebDit = true;
    }
  }
  fx(n: keyof typeof FICHIERS, vol = 1, vit = 1) { try { this.c.sons.fichier(FICHIERS[n], vol, vit); } catch { /* jamais bloquant */ } }
  /** Une case est à l'abri des oiseaux : filet sur la plante, ou épouvantail à côté (ou sur la case). */
  protegee(i: number) { return !!this.cases[i]?.filet || (this.epouv >= 0 && (i === this.epouv || this.voisins(i).includes(this.epouv))); }
  tailleMerle() { return Math.max(30, Math.min(54, this.champ.s * 0.42)); }
  /** Un geste du doigt sur le merle le fait fuir : jamais de punition, il revient plus tard. */
  chasser(x: number, y: number) {
    const m = this.merle; if (!m || m.ph === "fuite") return false;
    if (Math.hypot(x - m.x, y - m.y) < this.tailleMerle() * 0.95) { this.fuiteMerle(true); return true; }
    return false;
  }
  fuiteMerle(chasse: boolean) {
    const m = this.merle; if (!m) return; const S = this.tailleMerle();
    m.ph = "fuite"; m.t = 0; m.tx = m.x < this.L / 2 ? -90 : this.L + 90; m.ty = -S * 2; m.dir = m.tx > m.x ? 1 : -1;
    if (chasse) {
      this.fx("merle", 0.8, 1.35); this.merlesChasses++; this.score += 40; this.c.kw.joue("plumes", m.x, m.y, { intensite: 0.5 }); this.c.kw.onoma("FIOU !", m.x, m.y - S, 0.6); this.c.sons.doux(4);
      this.dire("Bravo, le merle s'enfuit ! Un filet ou un épouvantail protège aussi les graines.", 3.2);
    }
  }
  /** Vers, abeilles du jardin et merle Maurice. Les abeilles aident un peu ; le merle picore une plante, mais on peut toujours le chasser. */
  vieBestioles(dt: number) {
    for (const v of this.vers) v.t += dt; this.vers = this.vers.filter((v) => v.t < v.vie);
    const jour = this.nuit < 0.2 && this.pluie <= 0, clock = this.t;
    const vivante = (k: Case | undefined) => !!k && (k.e === "graine" || k.e === "pousse" || k.e === "mur");
    // abeilles butineuses : elles passent de plante en plante (elles dorment la nuit et sous la pluie)
    const nb = Math.min(4, 2 + Math.floor(this.niveau / 12));
    while (this.abeillesA.length < nb) { const j = this.abeillesA.length; this.abeillesA.push({ x: j % 2 ? this.L + 20 : -20, y: this.champ.y + this.champ.h * 0.3, ci: -1, t: j * 1.7, ph: j * 2.1, dir: j % 2 ? -1 : 1, visite: false }); }
    const cibles = this.cases.map((k, i) => (k.e === "pousse" || k.e === "mur" ? i : -1)).filter((i) => i >= 0);
    this.abeillesA.forEach((b, j) => {
      b.t += dt;
      if (b.t > 5.5 + j * 0.8 || (b.ci >= 0 && !cibles.includes(b.ci))) { b.t = 0; b.visite = false; b.ci = cibles.length ? cibles[Math.floor(this.rnd() * cibles.length)] : -1; }
      let tx: number, ty: number;
      if (b.ci >= 0) { const z = this.caseZone(b.ci); tx = z.x + z.w * 0.5 + Math.cos(clock * 2.6 + b.ph) * z.w * 0.26; ty = z.y + z.h * 0.34 + Math.sin(clock * 3.7 + b.ph) * z.h * 0.1; }
      else { tx = this.champ.x + this.champ.w * (0.5 + 0.45 * Math.sin(clock * 0.5 + b.ph)); ty = this.champ.y - 14 + Math.sin(clock * 2 + b.ph) * 10; }
      const dx = tx - b.x; if (Math.abs(dx) > 1.5) b.dir = dx > 0 ? 1 : -1;
      b.x += dx * Math.min(1, dt * 2.2); b.y += (ty - b.y) * Math.min(1, dt * 2.2);
      if (jour && b.ci >= 0 && b.t > 2.5 && !b.visite) {
        b.visite = true; const k = this.cases[b.ci];
        if (k.e === "pousse") { k.age = Math.min(0.999, k.age + 0.015); this.c.kw.joue("poussiereOr", b.x, b.y, { intensite: 0.15 }); if (!this.abeilleDit) { this.abeilleDit = true; this.dire("Les abeilles butinent tes fleurs : elles aident les plantes à pousser.", 3); } }
      }
    });
    // le merle Maurice
    this.prochainMerle -= dt;
    if (!this.merle && this.prochainMerle <= 0 && this.niveau >= 2) {
      const cand = this.cases.map((k, i) => (vivante(k) && !this.protegee(i) ? i : -1)).filter((i) => i >= 0);
      if (this.cyclone) this.prochainMerle = 10;
      else if (cand.length) {
        const ci = cand[Math.floor(this.rnd() * cand.length)], z = this.caseZone(ci), dir = this.rnd() < 0.5 ? 1 : -1, S = this.tailleMerle();
        this.merle = { x: dir > 0 ? -60 : this.L + 60, y: Math.max(S, this.champ.y - S), tx: z.x + z.w * 0.5 - dir * z.w * 0.2, ty: z.y + z.h * 0.86 - S * 0.52, ph: "vol", t: 0, cible: ci, dir, coups: 0, pk: 0, vu: 0 };
        this.prochainMerle = 42 + this.rnd() * 24;
        this.fx("merle", 0.7, 1);
        if (!this.merleDit) { this.merleDit = true; this.dire(this.outils.includes("filet") ? "Un merle Maurice veut picorer une plante ! Chasse-le du doigt, ou protège tes plantes avec un filet." : "Un merle Maurice veut picorer une plante ! Glisse vite le doigt sur lui pour le chasser.", 4.4); }
      } else this.prochainMerle = 6;
    }
    const m = this.merle; if (!m) return;
    m.t += dt; const S = this.tailleMerle(), k = this.cases[m.cible];
    if (m.ph !== "fuite" && !vivante(k)) this.fuiteMerle(false);
    else if (m.ph !== "fuite" && (this.protegee(m.cible) || this.cyclone)) {
      if (!this.cyclone) { this.merlesBloques++; this.score += 15; this.c.kw.joue("etoiles", m.x, m.y, { intensite: 0.3 }); this.dire("Le filet ou l'épouvantail protège la plante : le merle repart les pattes vides !", 3); }
      this.fuiteMerle(false);
    }
    const vers = (vit: number) => { const dx = m.tx - m.x, dy = m.ty - m.y, d = Math.hypot(dx, dy) || 1, st = Math.min(d, vit * dt); m.x += (dx / d) * st; m.y += (dy / d) * st; return d; };
    if (m.ph === "vol") { if (vers(this.L * 0.42) < 5) { m.ph = "pose"; m.t = 0; } }
    else if (m.ph === "pose") { if (m.t > 1.3) { m.ph = "pique"; m.t = 0; m.vu = 0; m.coups = 0; } }
    else if (m.ph === "pique") {
      const u = m.t % 1.0; m.pk = u < 0.55 ? Math.sin((u / 0.55) * Math.PI) : 0;
      const n = Math.floor((m.t + 0.725) / 1.0);
      if (n > m.vu) {
        m.vu = n; m.coups++;
        const z = this.caseZone(m.cible);
        if (k.e === "pousse") k.age = Math.max(0, k.age - 0.06); else if (k.e === "graine") k.germe = Math.max(0, k.germe - 0.3);
        k.pulse = 0.2; this.jeter(z.x + z.w * 0.5, z.y + z.h * 0.84, "terre", 3, { vx: 1, haut: 0.5 }); this.c.sons.pop(1);
        if (m.coups === 1) { this.dire("Il picore ta plante : chasse-le vite !", 2); this.fx("merle", 0.45, 1.2); }
        if (m.coups >= (this.niveau < 6 ? 4 : 3)) {   // la plante est mangée : on replante, sans reproche
          this.merleMange++; if (this.lampes[m.cible]) { this.lampes[m.cible]!.eteindre(300); this.lampes[m.cible] = null; }
          this.c.kw.joue("poussiere", z.x + z.w / 2, z.y + z.h * 0.7, { intensite: 0.4 }); this.c.kw.joue("plumes", m.x, m.y, { intensite: 0.3 });
          k.e = "meuble"; k.crop = -1; k.age = 0; k.eau = 0; k.sec = 0; k.envahie = 0; k.fo = 0; k.reb = 0; k.filet = false; k.fert = false; k.pucerons = 0; k.pulse = 0.3; this.hud();
          this.dire("Le merle a mangé la plante. Ce n'est pas grave : creuse un nouveau trou et replante !", 3.6);
          this.fuiteMerle(false);
        }
      }
    } else { vers(this.L * 0.7); if (m.t > 4 || m.x < -70 || m.x > this.L + 70 || m.y < -S * 2.2) this.merle = null; }
  }


  /** Alerte cyclonique (dès le niveau 12) : pré-alerte jaune, alerte orange, alerte rouge. On récolte et on protège ; rien n'est détruit. */
  vieCyclone(dt: number) {
    const vivante = (k: Case) => k.e === "graine" || k.e === "pousse" || k.e === "mur";
    const cy = this.cyclone;
    if (!cy) {
      this.prochainCyclone -= dt;
      if (this.prochainCyclone <= 0 && this.niveau >= 12 && this.pluie <= 0 && this.cases.some(vivante)) {
        this.cyclone = { ph: "pre", t: 0 }; this.cycProt = 0; this.cycAbim = 0; this.cyclonesVus++;
        this.c.kw.banniere("🟡 Pré-alerte cyclonique", 0.7); this.fx("cyclone", 0.5, 1);
        this.dire("Pré-alerte jaune : un cyclone approche. Je m'informe : je récolte ce qui est mûr et je protège mes plantes (filet ou paillage).", 5);
      } else if (this.prochainCyclone <= 0) this.prochainCyclone = 12;
      return;
    }
    cy.t += dt;
    if (cy.ph === "pre" && cy.t > 16) {
      cy.ph = "orange"; cy.t = 0; this.c.kw.banniere("🟠 Alerte orange cyclonique", 0.8); this.c.kw.meteo("cyclone", 0.6); this.fx("cyclone", 0.7, 1);
      this.dire("Alerte orange : je me prépare. Récolte vite et couvre tes plantes avant l'alerte rouge.", 5);
    } else if (cy.ph === "orange") {
      for (const k of this.cases) if (k.e === "graine" || k.e === "pousse") k.eau = Math.min(1, k.eau + dt * 0.08);
      if (cy.t > 14) {
        cy.ph = "rouge"; cy.t = 0; this.c.kw.banniere("🔴 Alerte rouge : à l'abri !", 0.9); this.c.kw.meteo("cyclone", 1); this.fx("fort", 0.8, 1); this.fx("tonnerre", 0.7, 1);
        this.c.kw.onoma("VROUUM !", this.L / 2, this.H * 0.3, 0.9);
        for (let i = 0; i < this.cases.length; i++) {   // le vent secoue les plantes : ce qui est protégé ne craint rien
          const k = this.cases[i]; if (!vivante(k)) continue; const z = this.caseZone(i), cx = z.x + z.w / 2, cyy = z.y + z.h / 2;
          if (k.filet || k.paille) { this.cycProt++; this.score += 10; this.c.kw.joue("etoiles", cx, cyy, { intensite: 0.3 }); }
          else {
            this.cycAbim++; if (k.e === "pousse") k.age = Math.max(0, k.age - 0.18); else if (k.e === "graine") k.germe = Math.max(0, k.germe - 0.4); else k.sec += 3;
            this.jeter(cx, cyy, "feuille", 8, { vx: 3, haut: 0.7 }); k.pulse = 0.3;
          }
        }
        this.dire("Alerte rouge : je me confine ! Le vent secoue le jardin.", 4);
      }
    } else if (cy.ph === "rouge") {
      for (const k of this.cases) if (k.e === "graine" || k.e === "pousse") k.eau = Math.min(1, k.eau + dt * 0.1);
      if (cy.t > 7) {
        cy.ph = "fin"; cy.t = 0; this.c.kw.meteo(null); this.meteo(null); this.arcEnCiel = 10;
        this.dire(this.cycAbim === 0 && this.cycProt > 0 ? "Le cyclone est passé : tes plantes protégées n'ont rien eu. Bravo, bien préparé !" : this.cycAbim > 0 ? "Le cyclone est passé. Quelques plantes ont été secouées : la prochaine fois, un filet ou du paillage les protège. Courage !" : "Le cyclone est passé. Le jardin est calme.", 5);
        this.c.kw.joue("etoiles", this.L / 2, this.H * 0.3, { intensite: 0.4 });
      }
    } else if (cy.ph === "fin" && cy.t > 5) { this.cyclone = null; this.prochainCyclone = 95 + this.rnd() * 50; }
  }

  prendrePrecieux() {
    if (!this.precieux) return;
    const p = this.precieux; this.precieux = null; this.precieuxPris++; this.score += 150;
    this.c.sons.doux(6); this.c.kw.joue("poussiereOr", p.x, p.y, { intensite: 0.6 });
    this.hud();
  }

  /** Largeur du pinceau : proportionnelle à la case, mais jamais trop fine pour un doigt (surtout sur petit écran en paysage). */
  rayon(o: IdOutil) { return o === "herbes" ? Math.max(this.champ.s * 0.24, 18) : Math.max(this.champ.s * 0.21, 16); }
  consigneOutil() {
    switch (this.outil) {
      case "herbes": return "Glisse le doigt sur les herbes : arrache-les toutes.";
      case "gratter": return "Gratte toute la surface en glissant le doigt.";
      case "trouer": return "Tapote plusieurs fois pour creuser : la terre sortie se met sur le côté du trou.";
      case "semer": return "Touche un trou pour y déposer la graine choisie.";
      case "reboucher": return "Glisse le doigt pour pousser la terre du côté dans le trou.";
      case "filet": return "Touche une plante pour la couvrir d'un filet : le merle ne pourra plus la picorer.";
      case "epouvantail": return "Touche une case pour y planter l'épouvantail : il garde aussi les cases voisines.";
      case "engrais": return "Touche une graine ou une plante arrosée : elle grandira plus vite.";
      case "loupe": return "Touche une case : la loupe montre le jour de culture, la saison et l'état de la terre.";
      default: return `Outil : ${OUTILS.find((o) => o.id === this.outil)!.court}. Touche ou glisse sur les cases.`;
    }
  }

  /** Terre, feuilles et brins qui tombent vers le bas : chaque geste laisse une trace qui bouge (décor seulement, sans effet sur le jeu). */
  jeter(x: number, y: number, k: Miette["k"], n: number, o: { vx?: number; haut?: number; col?: string } = {}) {
    const s = this.champ.s;
    for (let a = 0; a < n && this.miettes.length < 260; a++) {
      const col = o.col ?? (k === "terre" ? TERRE[Math.floor(Math.random() * TERRE.length)] : k === "feuille" ? (Math.random() < 0.5 ? "#7bc043" : "#5aa02c") : "#8fd45a");
      this.miettes.push({
        x: x + (Math.random() - 0.5) * s * 0.12, y: y + (Math.random() - 0.5) * s * 0.08,
        vx: (Math.random() - 0.5) * s * (o.vx ?? 1.2), vy: -s * (o.haut ?? 0.5) * (0.3 + Math.random()),
        t: 0, vie: 0.9 + Math.random() * 0.6, r: s * (k === "terre" || k === "jus" ? 0.022 + Math.random() * 0.03 : 0.04 + Math.random() * 0.03),
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12, k, col,
      });
    }
  }
  /** Un petit geste (une touffe, un carreau) fait avancer le rythme ; la fête n'éclate que de temps en temps. */
  micro(x: number, y: number) {
    this.chaine = this.chaineT > 0 ? this.chaine + 1 : 1; this.chaineT = 2.4;
    if (this.chaine > this.chaineMax) this.chaineMax = this.chaine;
    this.rythmeFort(x, y);
    if (this.chaine % 8 === 0) { this.score += 5; this.c.kw.joue("etoiles", x, y, { intensite: 0.2 }); this.c.sons.doux(Math.min(9, this.chaine / 4)); }
  }
  voisins(i: number) {
    const L = i % this.cols, r: number[] = [];
    if (L > 0) r.push(i - 1); if (L < this.cols - 1 && i + 1 < this.cases.length) r.push(i + 1);
    if (i - this.cols >= 0) r.push(i - this.cols); if (i + this.cols < this.cases.length) r.push(i + this.cols);
    return r;
  }
  assurerTouffes(k: Case, i: number) {
    if (k.tfPret || (k.e !== "herbes" && k.herbette <= 0)) return;
    k.tfPret = true; k.gen++;
    const r = graine(i * 977 + k.gen * 131 + 5);
    if (k.e === "herbes") {
      const cols = 5, rows = k.herbe > 1 ? 6 : 5, n = cols * rows;
      k.tf = Array.from({ length: n }, (_, a) => ({ x: 0.08 + (((a % cols) + 0.5) / cols) * 0.84 + (Math.floor(a / cols) % 2 ? 0.04 : -0.04) + (r() - 0.5) * 0.06, y: 0.3 + ((Math.floor(a / cols) + 0.5) / rows) * 0.66 + (r() - 0.5) * 0.04, h: 0.22 + r() * 0.14, hp: 1, sh: 0, cd: 0, ph: r() * 6 }));
    } else k.tf = [[0.15, 0.9], [0.4, 0.95], [0.65, 0.88], [0.88, 0.93], [0.28, 0.75], [0.55, 0.72], [0.8, 0.76]].map(([x, y]) => ({ x, y, h: 0.17, hp: 1, sh: 0, cd: 0, ph: r() * 6 }));
    k.tfN = k.tf.length;
  }
  viderHerbes(k: Case) { k.tf = []; k.tfN = 0; k.tfPret = false; k.t0 = -1; }

  /** Le doigt glisse sur les herbes : chaque touffe touchée s'arrache (deux passages si la terre est sèche). */
  desherber(i: number, p0: { x: number; y: number }, p1: { x: number; y: number }, tape: boolean) {
    const k = this.cases[i], z = this.caseZone(i), s = z.w, cx = z.x + s / 2, cy = z.y + s / 2;
    this.assurerTouffes(k, i);
    if (!k.tf.length) return;
    const R = this.rayon("herbes"), dure = false;
    let touche = 0, retire = 0;
    for (const f of k.tf) {
      if (f.hp <= 0 || f.cd > 0) continue;
      if (dSeg(z.x + f.x * s, z.y + (f.y - f.h * 0.4) * s, p0.x, p0.y, p1.x, p1.y) > R) continue;
      touche++; f.cd = 0.16; f.sh = 0.3; if (k.t0 < 0) k.t0 = this.t;
      const bx = z.x + f.x * s, by = z.y + f.y * s;
      if (dure && f.hp > 0.75) {
        f.hp = 0.5; this.jeter(bx, by, "terre", 2, { haut: 0.3 }); this.c.sons.terre();
        if (!this.racineDit) { this.racineDit = true; this.dire("Il reste des racines : la terre est sèche. Passe encore, ou attends la pluie.", 2.8); }
        continue;
      }
      f.hp = 0; retire++;
      if (this.miettes.length < 200) this.miettes.push({ x: bx, y: by - f.h * s * 0.4, vx: (Math.random() - 0.5) * s * 1.6, vy: -s * (1.5 + Math.random()), t: 0, vie: 0.95, r: f.h * s * 1.2, rot: (Math.random() - 0.5) * 0.5, vr: (Math.random() - 0.5) * 7, k: "herbe", col: "#5aa02c", n: quelleHerbe(i, Math.floor(f.ph * 1000)) });   // l'herbe sort entière, avec ses racines
      if (!terrePrete()) { this.jeter(bx, by - f.h * s * 0.4, "feuille", 2, { haut: 0.5 }); this.jeter(bx, by - f.h * s * 0.3, "brin", 2, { haut: 0.4 }); } this.jeter(bx, by, "terre", 2, { haut: 0.25 });
      this.score += 1; this.micro(bx, by - f.h * s);
    }
    if (retire) {
      this.c.sons.herbe(Math.min(10, Math.floor(this.chaine / 2)));
      this.c.kw.joue("feuilles", cx, z.y + z.h * 0.6, { intensite: 0.1 + 0.04 * retire }); k.pulse = Math.max(k.pulse, 0.12);
    }
    k.tf = k.tf.filter((f) => f.hp > 0);
    if (retire && !k.tf.length) {
      const vite = k.t0 >= 0 && this.t - k.t0 < 3.2;
      if (k.e === "herbes") { k.e = "dure"; k.herbe = 0; this.herbesArr++; this.score += 5; }
      else { k.herbette = 0; this.herbesArr++; this.score += 3; }
      this.viderHerbes(k);
      this.jeter(cx, cy, "feuille", 6, { haut: 0.8, vx: 2 }); this.c.sons.doux(3);
      if (vite) this.score += 8;
      k.pulse = 0.2; this.ripples.push({ x: cx, y: cy, t: 0, c: "190,255,140" }); this.geste(cx, cy);
      for (const v of this.voisins(i)) this.cases[v].pulse = Math.max(this.cases[v].pulse, 0.15);
    } else if (!touche && tape) this.dire("Glisse le doigt sur les herbes pour les arracher.", 2);
  }

  /** Gratter : la terre dure est un damier de petits carreaux ; chaque carreau frotté devient de la terre fine. Il faut tous les faire. */
  gratterSurface(i: number, p0: { x: number; y: number }, p1: { x: number; y: number }, tape: boolean) {
    const k = this.cases[i], z = this.caseZone(i), s = z.w, n = GR * GR, cx = z.x + s / 2, cy = z.y + s / 2;
    if (k.gr.length !== n) { k.gr = new Array(n).fill(0); k.grN = 0; }
    const R = this.rayon("gratter"); let nouveaux = 0, mx = cx, my = cy;
    for (let a = 0; a < n; a++) {
      if (k.gr[a]) continue;
      const px = z.x + (((a % GR) + 0.5) / GR) * s, py = z.y + ((Math.floor(a / GR) + 0.5) / GR) * s;
      if (dSeg(px, py, p0.x, p0.y, p1.x, p1.y) > R) continue;
      k.gr[a] = 1; k.grN++; nouveaux++; mx = px; my = py; if (k.t0 < 0) k.t0 = this.t;
      if ((k.grN & 3) === 0) this.jeter(px, py, "terre", 1, { vx: 0.6, haut: 0.15 });
    }
    if (!k.verN && k.grN > n * 0.3) { k.verN = 1; if (this.rnd() < 0.85) this.versSortir(mx, my); }
    if (nouveaux) {
      this.score += Math.max(1, Math.round(nouveaux / 4)); this.micro(mx, my); k.pulse = Math.max(k.pulse, 0.1);
      if (this.t - this.sonGratte > 0.07) { this.sonGratte = this.t; this.c.sons.terre(); if (k.grN % 40 < nouveaux) this.c.sons.doux(Math.floor(k.grN / 40) % 8); }
    } else if (tape && k.grN < n) this.dire("Glisse le doigt partout : toute la terre doit être grattée.", 2);
    if (k.grN >= n * SEUIL_GRATTE) {
      const vite = k.t0 >= 0 && this.t - k.t0 < 3.5;
      k.e = "meuble"; k.gr = []; k.grN = 0; k.t0 = -1; k.gratte = 0; this.score += 8;
      this.jeter(cx, cy, "terre", 8, { vx: 2.2, haut: 0.8 }); this.c.sons.doux(3);
      if (vite) this.score += 10;
      this.c.kw.joue("poussiere", cx, cy, { intensite: 0.35 }); k.pulse = 0.2;
      this.ripples.push({ x: cx, y: cy, t: 0, c: "230,190,130" }); this.geste(cx, cy);
      for (const v of this.voisins(i)) this.cases[v].pulse = Math.max(this.cases[v].pulse, 0.15);
    }
  }

  /** Creuser : plusieurs coups de plantoir, la terre jaillit à chaque coup et le trou s'agrandit. */
  creuser(i: number) {
    const k = this.cases[i], z = this.caseZone(i), cx = z.x + z.w / 2, cy = z.y + z.h * 0.62, sn = this.c.sons;
    k.fo++; k.pulse = 0.18; sn.creuse(k.fo);
    this.jeter(cx, cy, "terre", 6 + k.fo, { vx: 2, haut: 0.9 });
    this.ripples.push({ x: cx, y: cy, t: 0, c: "200,150,90" });
    if (k.fo === 1 && !k.verN) { k.verN = 1; if (this.rnd() < 0.7) this.versSortir(cx - z.w * 0.22, z.y + z.h * 0.78); }
    if (k.fo >= TAPS_TROU) {
      k.e = "trou"; k.fo = 0; this.score += 5; sn.doux(4);
      this.c.kw.joue("poussiere", cx, cy, { intensite: 0.3 }); this.geste(cx, cy);
    } else this.micro(cx, cy);
  }

  /** Où la main d'aide doit aller : sur une touffe qui reste, un carreau pas gratté, ou le centre du trou à creuser. */
  pointAide(i: number, outil: IdOutil | undefined, z: Zone) {
    const k = this.cases[i], s = z.w, bal = z.x + z.w * (0.12 + 0.76 * (0.5 + 0.5 * Math.sin(this.t * 3.2)));
    if (outil === "herbes") { this.assurerTouffes(k, i); const f = k.tf.find((u) => u.hp > 0); if (f) return { x: bal, y: z.y + (f.y - f.h * 0.2) * s + 12, balaye: true }; }
    if (outil === "gratter") { const a = k.gr.findIndex((v) => !v); return { x: bal, y: z.y + (((a >= 0 ? Math.floor(a / GR) : 1) + 0.5) / GR) * s + 12, balaye: true }; }
    if (outil === "trouer") return { x: z.x + z.w * 0.5, y: z.y + z.h * 0.78, balaye: false };
    if (outil === "reboucher") return { x: z.x + z.w * (0.8 - 0.3 * (0.5 + 0.5 * Math.sin(this.t * 3.2))), y: z.y + z.h * 0.74, balaye: true };
    return { x: z.x + z.w * 0.55, y: z.y + z.h * 0.72, balaye: false };
  }

  /** iakwfx : l'outil dont cette case a besoin maintenant (le joueur n'a pas à deviner, il apprend le geste juste en le voyant). */
  outilPour(k: Case): IdOutil | null {
    if (k.e === "herbes" || k.herbette > 0) return "herbes";
    if (k.e === "dure") return "gratter";
    if (k.e === "meuble") return "trouer";
    if (k.e === "trou") return "semer";
    if (k.e === "semee") return "reboucher";
    if ((k.e === "graine" || k.e === "pousse") && k.eau < 0.75) return "arroser";
    if (k.e === "mur") return "recolter";
    return null;
  }
  agir(i: number, tape: boolean, p0?: { x: number; y: number }, p1?: { x: number; y: number }) {
    const k = this.cases[i], z = this.caseZone(i), cx = z.x + z.w / 2, cy = z.y + z.h / 2, o = this.outil;
    const fait = () => { k.pulse = 0.35; this.ripples.push({ x: cx, y: cy, t: 0, c: "255,255,255" }); this.geste(cx, cy); };
    // l'outil ne change jamais tout seul : si ce n'est pas le bon, on dit sur quel onglet toucher
    const refus = (m: string) => {
      if (!tape) return;
      const b = this.outilPour(k), bn = b && b !== o && this.outils.includes(b) ? OUTILS.find((u) => u.id === b) : null;
      this.dire(bn ? `Touche l'onglet « ${bn.court} » pour cette case.` : m); this.c.sons.mauvais();
    };
    const a0 = p0 ?? { x: cx, y: cy }, a1 = p1 ?? a0;
    switch (o) {
      case "herbes": {
        if (k.e === "herbes" || k.herbette > 0) this.desherber(i, a0, a1, tape);
        else refus("Pas d'herbes ici.");
        break;
      }
      case "gratter": {
        if (k.e === "herbes") return refus(MESSAGES.herbes);
        if (k.herbette > 0 && (k.e === "dure" || k.e === "meuble" || k.e === "trou")) return refus("Des herbes ont repoussé : enlève-les d'abord.");
        if (k.e === "dure") this.gratterSurface(i, a0, a1, tape);
        else refus(k.e === "meuble" ? "La terre est déjà meuble." : MESSAGES[k.e]);
        break;
      }
      case "trouer": {
        if (k.e === "herbes" || k.e === "dure") return refus(MESSAGES[k.e]);
        if (k.herbette > 0 && k.e === "meuble") return refus("Des herbes ont repoussé : enlève-les d'abord.");
        if (k.e === "meuble") this.creuser(i);
        else refus(k.e === "trou" ? "Le trou est prêt : sème une graine." : MESSAGES[k.e]);
        break;
      }
      case "semer": {
        if (k.e === "herbes" || k.e === "dure" || k.e === "meuble") return refus(MESSAGES[k.e]);
        if (k.herbette > 0 && k.e === "trou") return refus("Des herbes ont repoussé : enlève-les d'abord.");
        if (k.e === "trou") {
          k.e = "semee"; k.reb = 0; k.crop = this.graineSel; k.fert = false; k.age = 0; k.germe = 0; k.sec_t = 0; k.envahie = 0; k.sec = 0; this.score += 6;
          const rot = facteurRotation(k.hist, this.graineSel, IDS); k.fat = rot.etat === "neuve" ? "" : rot.etat; this.gd.semis++;
          let note = "";
          if (rot.etat === "fatigue") { this.fatSemees++; if (!this.rotDit) { this.rotDit = true; note = "Terre fatiguée : alterne tes légumes."; } }
          else if (rot.etat === "repos") this.gd.alterne++;
          if (!note && !this.saisonDit && facteurSaison(CULTURES[this.graineSel].id, this.mois) < 1) { this.saisonDit = true; note = `${CULTURES[this.graineSel].nom} hors saison : elle pousse plus lentement.`; }
          this.c.sons.pop(2); this.c.kw.joue("etoiles", cx, cy, { intensite: 0.15 }); fait();
          this.dire(note ? `${note} Rebouche.` : "Graine dans le trou : touche l'onglet « Reboucher », puis glisse la terre dessus.", note ? 4.2 : 3.2);
        } else refus(k.e === "semee" ? "La graine est déjà dans le trou : rebouche-le." : MESSAGES[k.e]);
        break;
      }
      case "reboucher": {
        if (k.e !== "semee") return refus(k.e === "trou" ? "Mets d'abord une graine dans le trou." : k.e === "meuble" ? "Il faut d'abord creuser un trou." : MESSAGES[k.e]);
        this.reboucher(i, a0, a1, tape); break;
      }
      case "arroser": {
        if (k.e === "graine" || k.e === "pousse") {
          k.eau = Math.min(1, k.eau + 0.75); k.arro = 0.7; this.arrosages++; this.c.sons.eau(0.45); this.c.fx.gerbe(cx, cy - z.h * 0.2, "#7ad0ff", 5, 110, 2, 450); fait();
          this.c.kw.joue("goutte", cx, cy - z.h * 0.2, { intensite: 0.2 });
          if (this.large > 0) {   // arrosoir large : toutes les cases voisines reçoivent de l'eau
            this.large = 0; let n = 0;
            for (const v of this.voisins(i)) { const w = this.cases[v]; if (w.e === "graine" || w.e === "pousse") { w.eau = Math.min(1, w.eau + 0.75); w.arro = 0.7; n++; const zz = this.caseZone(v); this.c.fx.gerbe(zz.x + zz.w / 2, zz.y + zz.h * 0.3, "#7ad0ff", 4, 100, 2, 420); } }
            this.c.sons.eau(0.8); this.c.kw.joue("etoiles", cx, cy, { intensite: 0.25 });
            if (n) this.dire("Arrosoir large : les voisines sont arrosées aussi !", 2.4);
          }
        } else if (k.e === "mur") { /* rien à faire */ } else refus("Rien à arroser ici pour l'instant.");
        break;
      }
      case "recolter": {
        if (k.e !== "mur") return refus(k.e === "pousse" ? "Pas encore mûr : continue d'arroser." : MESSAGES[k.e]);
        this.recolter(i); break;
      }
      case "engrais": {
        if (k.e !== "graine" && k.e !== "pousse") return refus(k.e === "mur" ? "C'est déjà mûr : récolte !" : "L'engrais se met sur une graine ou une plante.");
        if (k.fert) return refus("Cette plante a déjà son engrais : trop d'engrais brûle les racines.");
        if (k.eau < 0.08) return refus("Arrose d'abord : l'engrais sur une terre sèche brûle les racines.");
        k.fert = true; this.score += 6; this.c.sons.granules(); setTimeout(() => this.c.sons.doux(2), 60);
        this.jeter(cx, cy - z.h * 0.22, "terre", 7, { vx: 0.9, haut: 0.1, col: "#d8c46a" });
        this.jeter(cx, cy - z.h * 0.1, "feuille", 3, { vx: 0.8, haut: 0.4, col: "#9be37a" });
        this.c.kw.joue("etoiles", cx, cy, { intensite: 0.25 }); this.ripples.push({ x: cx, y: cy, t: 0, c: "170,235,120" }); fait();
        if (!this.engraisDit) { this.engraisDit = true; this.dire("L'engrais nourrit la plante : elle pousse plus vite.", 3); }
        break;
      }
      case "filet": {
        if (k.e !== "graine" && k.e !== "pousse" && k.e !== "mur" && k.e !== "semee") return refus("Le filet se pose sur une graine ou une plante.");
        if (k.filet) return refus("Cette plante est déjà sous son filet.");
        k.filet = true; this.score += 4; this.c.sons.swoosh(); this.c.kw.joue("etoiles", cx, cy, { intensite: 0.2 }); fait();
        this.dire(this.filetDit ? "Filet posé : les oiseaux ne passent pas." : "Filet posé : les oiseaux ne pourront plus picorer cette plante, et le vent fort s'y brise aussi.", 2.8); this.filetDit = true;
        break;
      }
      case "epouvantail": {
        if (k.e === "herbes" || k.e === "dure") return refus(MESSAGES[k.e]);
        if (this.epouv === i) return refus("L'épouvantail est déjà ici.");
        this.epouv = i; this.score += 4; this.c.sons.swoosh(); this.c.kw.joue("poussiere", cx, cy, { intensite: 0.3 }); fait();
        this.dire("Épouvantail planté : il garde cette case et ses voisines. Pense à le déplacer de temps en temps, les oiseaux s'habituent.", 3.4);
        break;
      }
      case "loupe": { if (tape) this.loupe(i); break; }
      case "pailler": {
        if (k.e === "herbes" || k.e === "dure") return refus(MESSAGES[k.e]);
        if (k.paille) return refus("Cette case est déjà paillée.");
        k.paille = true; this.pailles++; this.score += 4; this.c.sons.swoosh(); this.c.kw.joue("poussiere", cx, cy, { intensite: 0.3 }); fait();
        this.dire("Paillage posé : la terre garde l'eau et les herbes repoussent moins.", 2.4);
        break;
      }
    }
  }

  recolter(i: number) {
    const k = this.cases[i], z = this.caseZone(i), cx = z.x + z.w / 2, cy = z.y + z.h / 2;
    const q = 1 + (k.sec > 2.5 ? 0 : 1) + (k.envahie > 3.5 ? 0 : 1);   // 1 correcte, 2 belle, 3 superbe
    const mult = 1 + Math.min(3, Math.floor(this.chaine / 5)) * 0.25, pts = Math.round(q * 40 * mult); this.score += pts; this.qTotal += q; this.recoltes++; if (q === 3) this.superbes++;
    this.stock.push({ crop: k.crop, t: this.t, f: CULTURES[k.crop].soin ? 4 - q : 0 }); this.envols.push({ x: cx, y: cy, crop: k.crop, t: 0 });
    this.cueillir(cx, cy, k.crop, q); try { this.c.kw.ev("niveau", cx, cy); } catch { /* jamais bloquant */ }
    if (q === 3) { this.c.kw.joue("etoiles", cx, cy, { intensite: 0.3 }); if (this.superbes % 2 === 1) this.c.kw.onoma("SUPERBE !", cx, cy - this.champ.s * 0.4, 0.55); }
    if (this.stock.length === 1) this.dire(CULTURES[k.crop].soin ? "Touche le Marché : coupe d'abord les feuilles abîmées." : "Touche le Marché pour vendre vite : plus c'est frais, plus ça rapporte !", 3);
    if (this.lampes[i]) { this.lampes[i]!.eteindre(300); this.lampes[i] = null; }
    k.hist = ajouterHist(k.hist, k.crop); k.fat = "";   // la parcelle se souvient de ses 4 derniers légumes (rotation)
    if (!this.qFaite && this.recoltes >= 1) this.qDispo = true;
    // la terre reste meuble : on peut refaire un trou
    k.e = "meuble"; k.crop = -1; k.age = 0; k.eau = 0; k.sec = 0; k.envahie = 0; k.herbette = 0; k.pulse = 0.4; k.fo = 0; k.reb = 0; k.verN = 0; k.filet = false; k.fert = false; this.viderHerbes(k);
    this.hud();
  }

  /** La cueillette : le légume sort entier, un peu de terre et quelques feuilles retombent, puis il part au panier. */
  cueillir(cx: number, cy: number, crop: number, q: number) {
    this.c.sons.herbe(Math.min(10, this.chaine + q)); this.c.sons.terre();
    this.coupes.push({ x: cx, y: cy, t: 0, ang: -0.5 + this.rnd() * 1, q, crop });
    this.jeter(cx, cy + this.champ.s * 0.25, "terre", 5 + q * 2, { vx: 1.5, haut: 0.7 });
    this.jeter(cx, cy, "feuille", 3, { vx: 1.2, haut: 0.6 });
    this.c.kw.joue("feuilles", cx, cy, { intensite: 0.2 + q * 0.06 });
    this.ripples.push({ x: cx, y: cy, t: 0, c: "255,255,255" });
  }

  /** Vendre vite : les légumes du panier partent au marché un par un ; les plus frais rapportent jusqu'à +50 %. */
  vendre() {
    if (!this.stock.length) return;
    if (this.stock.some((x) => x.f > 0)) this.ouvrirTri(); else this.ouvrirEmb();
    this.hud();
  }

  // ------------------------------------------------------------ le tri : couper les feuilles abîmées
  // ------------------------------------------------------------ la cajette : ranger les légumes propres
  ouvrirEmb() {
    const propres = this.stock.filter((x) => x.f <= 0).sort((a, b) => a.crop - b.crop || a.t - b.t);
    if (!propres.length) return;
    const items = propres.slice(0, 4);
    this.emb = { items, place: items.map(() => null), drag: null, pause: 0, retour: { x: 0, y: 0, w: 0, h: 0 } };
    this.inactif = 0; this.c.sons.clic(); this.dire("Glisse chaque légume dans la cajette, puis elle part au marché.", 3.4);
  }
  embGeo() {
    const P = this.triZone(), e = this.emb!, n = e.items.length, w = Math.min(P.w * 0.86, 78 * n + 30), h = Math.min(P.h * 0.34, 104);
    const crate = { x: P.x + (P.w - w) / 2, y: P.y + 62, w, h }, sw = (w - 20) / n;
    const slots: Zone[] = e.items.map((_, i) => ({ x: crate.x + 10 + i * sw, y: crate.y + 22, w: sw - 6, h: h - 32 }));
    const ry = P.y + Math.max(h + 100, P.h * 0.7), sp = Math.min(76, (P.w - 20) / (n + 0.5));
    const home = (i: number) => ({ x: P.x + P.w / 2 + (i - (n - 1) / 2) * sp, y: ry });
    return { P, crate, slots, home, sz: Math.min(52, sw * 0.85) };
  }
  embDown(x: number, y: number) {
    const e = this.emb!; if (e.pause > 0) return; const g = this.embGeo();
    for (let i = 0; i < e.items.length; i++) {
      const it = e.items[i]; if (e.place.includes(it)) continue;
      const h = g.home(i);
      if (Math.hypot(x - h.x, y - h.y) < g.sz * 0.75) { e.drag = { it, x, y, x0: x, y0: y }; this.glisse = true; return; }
    }
  }
  embUp() {
    const e = this.emb; if (!e || !e.drag) return; const d = e.drag; e.drag = null; this.glisse = false;
    const g = this.embGeo(); let s = g.slots.findIndex((z, i) => !e.place[i] && dedans({ x: z.x - 8, y: z.y - 8, w: z.w + 16, h: z.h + 16 }, d.x, d.y));
    if (s < 0 && Math.hypot(d.x - d.x0, d.y - d.y0) < 12) s = e.place.findIndex((v) => !v);   // un simple toucher range aussi le légume
    if (s < 0) return;
    e.place[s] = d.it; const z = g.slots[s], cx = z.x + z.w / 2, cy = z.y + z.h / 2;
    this.c.sons.bois(s); this.jeter(cx, cy, "feuille", 2, { vx: 0.8, haut: 0.3 });
    this.c.kw.joue("etoiles", cx, cy, { intensite: 0.12 }); this.score += 2;
    if (e.place.every(Boolean)) { e.pause = 0.8; this.c.sons.doux(4); }
  }
  finEmb() {
    const e = this.emb!, memes = e.items.every((x) => x.crop === e.items[0].crop) && e.items.length >= 3;
    for (const it of e.items) this.ventes.push({ crop: it.crop, age: this.t - it.t });
    this.stock = this.stock.filter((x) => !e.items.includes(x));
    this.venteT = 0; this.venteBonus = { n: 0, somme: 0 };
    if (memes) { this.score += 15; this.c.sons.piece(); }
    this.emb = null;
    if (this.stock.some((x) => x.f <= 0)) this.ouvrirEmb();
    this.hud();
  }

  triZone(): Zone { const z = this.scene; return { x: z.x, y: z.y, w: z.w, h: Math.max(120, this.zoneMsg.y - z.y - 6) }; }
  ouvrirTri() {
    const it = this.stock.find((x) => x.f > 0); if (!it) return;
    this.tri = { it, feuilles: [], n: 0, pause: 0, trace: [], retour: { x: 0, y: 0, w: 0, h: 0 } };
    this.chargerTri(it); this.inactif = 0; this.c.sons.clic();
    this.dire("Glisse le doigt sur les feuilles jaunes ou abîmées pour les couper.", 3.4);
  }
  chargerTri(it: { crop: number; t: number; f: number }) {
    const total = 3 + it.f, mal = new Set<number>();
    while (mal.size < it.f) mal.add(Math.floor(this.rnd() * total));
    const feuilles: Feuille[] = [];
    for (let j = 0; j < total; j++) feuilles.push({ a: -Math.PI / 2 + (j / (total - 1) - 0.5) * 2.1, mal: mal.has(j), coupe: -1 });
    this.tri = { it, feuilles, n: this.tri?.n ?? 0, pause: 0, trace: [], retour: this.tri?.retour ?? { x: 0, y: 0, w: 0, h: 0 } };
  }
  triGeo() {
    const P = this.triZone(), S = Math.min(P.w * 0.8, P.h * 0.52, (P.h - 110) / 0.9), cx = P.x + P.w / 2;
    const libre = Math.max(0, P.h - 110 - 0.9 * S), base = { x: cx, y: P.y + 62 + 0.4 * S + libre * 0.45 };
    return { P, S, cx, base };
  }
  triCentre(f: Feuille, g: { S: number; base: { x: number; y: number } }) { return { x: g.base.x + Math.cos(f.a) * g.S * 0.3, y: g.base.y + Math.sin(f.a) * g.S * 0.3 }; }
  triGeste(p0: { x: number; y: number }, p1: { x: number; y: number }) {
    const tr = this.tri; if (!tr || tr.pause > 0) return; const g = this.triGeo();
    tr.trace.push({ x: p1.x, y: p1.y, t: this.t });
    for (const f of tr.feuilles) {
      if (!f.mal || f.coupe >= 0) continue;
      const c = this.triCentre(f, g);
      if (dSeg(c.x, c.y, p0.x, p0.y, p1.x, p1.y) < g.S * 0.15 + 8) {
        f.coupe = this.t; tr.n++; this.score += 3;
        this.c.sons.snip(); if (tr.n % 3 === 0) this.c.sons.cling(tr.n / 3);
        this.jeter(c.x, c.y, "feuille", 4, { vx: 1.4, haut: 0.5, col: "#c2a63c" });
        this.jeter(c.x, c.y, "jus", 3, { vx: 1, haut: 0.4, col: "#a8c85a" });
        this.c.kw.joue("jus", c.x, c.y, { couleur: "#a8c85a", intensite: 0.25 });
      }
    }
    if (tr.feuilles.every((f) => !f.mal || f.coupe >= 0)) {
      tr.it.f = 0; tr.pause = 0.55; this.score += 10; this.c.sons.doux(Math.min(6, 2 + tr.n / 3));
      this.c.kw.joue("etoiles", g.base.x, g.base.y, { intensite: 0.3 });
    }
  }
  suivantTri() {
    const nx = this.stock.find((x) => x.f > 0);
    if (nx) this.chargerTri(nx); else { this.tri = null; this.ouvrirEmb(); }
  }
  traiterVentes(dt: number) {
    if (!this.ventes.length) return;
    this.venteT -= dt; if (this.venteT > 0) return;
    this.venteT = 0.13;
    const v = this.ventes.shift()!, fraicheur = 1.5 - 0.5 * Math.min(1, v.age / 8);
    const o = this.commande.find((m) => m.crop === v.crop && m.fait < m.n);
    const gain = Math.round((o ? 30 : 8) * fraicheur); this.score += gain; this.venteBonus.n++; this.venteBonus.somme += v.age;
    const s = this.slots[v.crop] || { x: this.ticket.x + 40, y: this.ticket.y + 15 }; this.ticketPulse = 0.45;
    if (o) o.fait++;
    this.c.sons.piece(); this.c.kw.joue("etoiles", s.x, s.y, { intensite: 0.2 });
    this.hud();
    if (!this.ventes.length) {
      if (this.venteBonus.n >= 2 && this.venteBonus.somme / this.venteBonus.n < 3.5) { this.score += 20; this.c.kw.joue("etoiles", this.L / 2, this.ticket.y + 60, { intensite: 0.3 }); }
      if (this.commande.every((m) => m.fait >= m.n)) this.terminer(true);
    }
  }

  /** Ce que le joueur devrait faire maintenant : toujours une cible, pour qu'il ne reste jamais sans rien à faire. */
  cibleAide(): { i?: number; outil?: IdOutil; vendre?: boolean } | null {
    if (this.stock.length) return { vendre: true };
    const choisir = (f: (k: Case) => boolean, outil: IdOutil, tri?: (k: Case) => number) => {
      let m = -1, best = 1e9;
      this.cases.forEach((k, i) => { if (f(k)) { const sc = tri ? tri(k) : i; if (sc < best) { best = sc; m = i; } } });
      return m >= 0 ? { i: m, outil } : null;
    };
    return choisir((k) => k.e === "mur", "recolter")
      || choisir((k) => (k.e === "graine" || k.e === "pousse") && k.eau < 0.35, "arroser", (k) => k.eau)
      || choisir((k) => k.e === "herbes" || k.herbette > 0, "herbes")
      || choisir((k) => k.e === "dure", "gratter")
      || choisir((k) => k.e === "meuble", "trouer")
      || choisir((k) => k.e === "trou", "semer")
      || choisir((k) => k.e === "semee", "reboucher")
      || (this.outils.includes("engrais") ? choisir((k) => (k.e === "graine" || k.e === "pousse") && !k.fert && k.eau > 0.3, "engrais") : null)
      || choisir((k) => k.e === "graine" || k.e === "pousse", "arroser", (k) => k.eau);
  }

  // ------------------------------------------------------------ boucle
  /** KwFX Perf : le même jeu à vitesse égale sur un iPad 120 Hz et un iPhone 30 Hz (pas de temps fixe), repli sur le pas libre. */
  maj(dt: number) {
    if (!this.pas) { const P = kwPerfPret(); if (P) this.pas = P.pasFixe({ pas: 1 / 60, maxPas: 6, maj: (d) => this.avance(d) }); }
    if (this.pas) this.pas.avancer(dt); else this.avance(dt);
  }
  avance(dt: number) {
    if (this.fini || this.carte) return;   // la question du jardinier met le jeu en pause : aucun minuteur ne court
    this.t += dt; this.appui = Math.max(0, this.appui - dt); this.humide = Math.max(0, this.humide - dt);
    if (this.msgT > 0) this.msgT -= dt;
    this.inactif += dt;
    this.chaineT = Math.max(0, this.chaineT - dt); if (this.chaineT <= 0) this.chaine = 0;
    this.ticketPulse = Math.max(0, this.ticketPulse - dt);
    if (this.emb && this.emb.pause > 0) { this.emb.pause -= dt; if (this.emb.pause <= 0) this.finEmb(); }
    if (this.tri && this.tri.pause > 0) { this.tri.pause -= dt; if (this.tri.pause <= 0) this.suivantTri(); }
    this.vie(dt);
    this.ripples.forEach((r) => (r.t += dt)); this.ripples = this.ripples.filter((r) => r.t < 0.5);
    // pluie
    this.prochainePluie -= dt;
    if (this.pluie <= 0 && this.prochainePluie <= 0 && !this.cyclone) { this.pluie = this.pb ? 6 : 9; this.meteo("pluie"); this.dire("La pluie arrose tes cultures. Les herbes s'arrachent mieux !", 3); }
    if (this.pluie > 0) {
      this.pluie -= dt; this.humide = 12;
      for (const k of this.cases) if (k.e === "graine" || k.e === "pousse") k.eau = Math.min(1, k.eau + dt * 0.16);
      if (this.pluie <= 0) { this.meteo(null); this.prochainePluie = (this.pb ? 30 : 26) + this.rnd() * 14; if (this.nuit < 0.2) { this.arcEnCiel = 10; this.dire("Le soleil revient après la pluie : un arc-en-ciel !", 2.8); } }
    }
    const evap = (this.pb ? 0.075 : 0.05) * (1 + 0.35 * Math.max(0, this.vent - 0.3)) * (this.seche ? 1.4 : 1), apparition = this.pb ? 0.025 : 0.008;
    this.calculerAmis();
    for (let ci = 0; ci < this.cases.length; ci++) {
      const k = this.cases[ci];
      k.pulse = Math.max(0, k.pulse - dt); k.arro = Math.max(0, k.arro - dt);
      const bon = k.paille ? 0.5 : 1;
      if (k.e === "graine" || k.e === "pousse") {
        const cu = CULTURES[k.crop];
        k.eau = Math.max(0, k.eau - dt * evap * cu.soif * bon);
        if (k.eau < 0.02) k.sec += dt;
        if (k.herbette > 0) k.envahie += dt;
        if (k.e === "graine") { if (k.eau > 0.02) k.germe += dt * (k.fert ? 1.5 : 1); if (k.germe > 1.6) { k.e = "pousse"; k.age = 0; { const zz = this.caseZone(this.cases.indexOf(k)); this.c.kw.joue("etoiles", zz.x + zz.w / 2, zz.y + zz.h / 2, { intensite: 0.15 }); this.c.sons.pop(1); } } }
        else {
          let v = k.eau > 0.02 ? 1 + 0.3 * k.eau : 0;   // une plante bien arrosée pousse plus vite
          if (k.herbette > 0) v *= 0.45;
          if (k.pucerons > 0) v *= 0.6;   // les pucerons ralentissent la plante, jamais ne la tuent
          v *= facteurSaison(cu.id, this.mois) * facteurRotation(k.hist, k.crop, IDS).f;   // KwFX Champ : saison et terre (jamais de perte)
          k.age += (dt / cu.duree) * v * (k.paille ? 1.15 : 1) * (k.fert ? BOOST_ENGRAIS : 1) * (1 + 0.12 * (this.amis[ci] || 0));
          if (k.age >= 1) { k.age = 1; k.e = "mur"; k.pulse = 0.5; { const zz = this.caseZone(this.cases.indexOf(k)); this.c.sons.doux(2); } this.c.kw.joue("anneau", this.caseZone(this.cases.indexOf(k)).x + this.champ.s / 2, this.caseZone(this.cases.indexOf(k)).y + this.champ.s / 2, { intensite: 0.3 }); }
        }
      }
      // les mauvaises herbes reviennent (moins sous paillage)
      if (k.e !== "herbes" && k.e !== "dure" && k.herbette <= 0 && this.rnd() < dt * apparition * (k.paille ? 0.3 : 1)) { k.herbette = 1; this.viderHerbes(k); }
      if (k.e === "dure" && this.rnd() < dt * 0.002) { /* la terre reste dure : rien à faire */ }
    }
    // letchi précieux : un seul par partie, rare, jamais sans que le joueur ait déjà joué un peu
    if (!this.precieux && !this.precieuxVu && this.t > 25 && this.rnd() < dt * 0.025 && cadencePrecieux.demander()) {
      const z = this.caseZone(Math.floor(this.rnd() * this.cases.length));
      this.precieux = { x: z.x + z.w / 2, y: z.y + z.h * 0.2, t: 0 }; this.precieuxVu = true;
      this.c.kw.joue("anneau", this.precieux.x, this.precieux.y, { intensite: 0.5 });
    }
    if (this.precieux) { this.precieux.t += dt; if (this.precieux.t > 9) this.precieux = null; }
    this.hudT -= dt; if (this.hudT <= 0) { this.hud(); this.hudT = 0.5; }
    if (this.duree && this.t >= this.duree) this.terminer(false);
  }

  // ------------------------------------------------------------ KwFX Champ : loupe, questions du jardinier (cartes facultatives, le jeu s'arrête)
  /** La Loupe : jour de culture réel, saison, terre et un fait sourcé. Chaque donnée dit si elle est « source » ou « repère ». */
  loupe(i: number) {
    const k = this.cases[i], saison = nomSaison(saisonDuMois(this.mois));
    const hist = k.hist.map((h) => CULTURES[h].nom);
    let titre = "🔍 La parcelle", corps: string[] = [];
    if (k.crop >= 0 && (k.e === "semee" || k.e === "graine" || k.e === "pousse" || k.e === "mur")) {
      const cu = CULTURES[k.crop], R = REEL[cu.id], age = k.e === "mur" ? 1 : k.e === "pousse" ? k.age : 0;
      titre = `${cu.e} ${cu.nom[0].toUpperCase() + cu.nom.slice(1)} · ${R.famille}`;
      corps.push(k.e === "pousse" || k.e === "mur" ? `Jour ${jourReel(cu.id, age)} sur ${R.jours} en vrai (le jeu accélère le temps). ${R.joursNiv === "source" ? "Source" : "Repère"} : ${R.joursNote}.` : "La graine germe : il lui faut de l'eau.");
      corps.push(`${MOIS[this.mois][0].toUpperCase() + MOIS[this.mois].slice(1)}, ${saison} : ` + (facteurSaison(cu.id, this.mois) >= 1 ? (R.saison ? "c'est sa saison, elle pousse à pleine vitesse." : "elle pousse toute l'année.") : "hors saison, elle pousse à 60 % de sa vitesse (aucune perte)."));
      corps.push(k.fat === "fatigue" ? "Terre fatiguée : le même légume deux fois de suite ralentit la pousse. Alterne !" : k.fat === "famille" ? "Terre un peu fatiguée : même famille que le légume d'avant." : k.fat === "repos" ? "Terre reposée : tu as alterné les familles, bravo." : "Terre neuve : aucun légume avant celui-ci.");
      corps.push(`Eau ${Math.round(k.eau * 100)} %${k.paille ? " · paillée" : ""}${k.fert ? " · engrais" : ""}.`);
      corps.push(R.fait);
    } else {
      corps.push(k.e === "herbes" ? "Des herbes couvrent la parcelle : arrache-les à la main." : k.e === "dure" ? "La terre est dure : gratte-la avant de creuser." : "La terre est prête pour un nouveau légume.");
      corps.push(hist.length ? `Derniers légumes ici : ${hist.join(", ")}.` : "Aucun légume n'a encore poussé ici.");
      if (hist.length) { const d = k.hist[k.hist.length - 1], f = REEL[CULTURES[d].id].famille; corps.push(`Pour reposer la terre, choisis un légume qui n'est pas de la famille des ${f}.`); }
      corps.push(`${MOIS[this.mois][0].toUpperCase() + MOIS[this.mois].slice(1)}, ${saison}.`);
    }
    this.carte = { kind: "fiche", titre, corps, pied: "Les mentions « repère » sont à faire valider par la Chambre d'agriculture.", choisi: -1, zones: [], fermer: { x: 0, y: 0, w: 0, h: 0 } };
    this.glisse = false; this.c.sons.clic(); this.hud();
  }
  /** Une question du jardinier : le thème suit ce qui se passe (sécheresse, cyclone), sinon rotation, sol, altitude... Jamais de note ni de minuteur. */
  ouvrirQuestion() {
    const th = this.seche ? "secheresse" : this.cyclonesVus > 0 ? "cyclone" : this.cases.some((k) => k.fat === "fatigue") ? "rotation" : (this.mois >= 10 || this.mois <= 2) && this.rnd() < 0.3 ? "ravine" : null;
    let liste = QUESTIONS_JARDIN.filter((q) => (th ? q.th === th : q.th !== "gel"));
    if (!liste.length) liste = QUESTIONS_JARDIN;
    const q = liste[Math.floor(this.rnd() * liste.length)];
    const ordre = [0, 1, 2]; for (let a = 2; a > 0; a--) { const b = Math.floor(this.rnd() * (a + 1)); [ordre[a], ordre[b]] = [ordre[b], ordre[a]]; }
    this.carte = { kind: "question", titre: "❓ Question du jardinier", corps: [q.q], pied: "Facultatif : pas de note, pas de minuteur.", q, ordre, choisi: -1, zones: [], fermer: { x: 0, y: 0, w: 0, h: 0 } };
    this.qFaite = true; this.glisse = false; this.c.sons.clic();
  }
  carteDown(x: number, y: number) {
    const c = this.carte; if (!c) return;
    if (c.kind === "question" && c.choisi < 0) {
      const j = c.zones.findIndex((z) => dedans(z, x, y)); if (j < 0) return;
      c.choisi = j; this.qRepondues++;
      if (c.ordre![j] === c.q!.b) { this.qBonnes++; this.score += 25; this.c.sons.doux(2); this.c.kw.joue("etoiles", this.L / 2, this.H * 0.4, { intensite: 0.3 }); } else this.c.sons.clic();
      return;
    }
    if (dedans(c.fermer, x, y) || c.kind === "fiche") { this.carte = null; this.c.sons.clic(); this.hud(); }
  }
  /** Dessine la carte : fond sombre, texte lisible, boutons de 40 px au moins. La mise en page se réduit (jusqu'à 70 %) pour tenir en paysage. */
  dessinCarte(ctx: CanvasRenderingContext2D) {
    const c = this.carte; if (!c) return;
    const { L, H } = this, W = Math.min(L - 20, 480), x0 = (L - W) / 2, pad = 14, compact = H < 520;
    const repondu = c.kind === "question" && c.choisi >= 0, bonne = repondu && c.ordre![c.choisi] === c.q!.b;
    const passe = (u: number, dessiner: boolean, y0: number) => {
      const F = (px: number, w = 700) => `${w} ${Math.max(11, Math.round(px * u))}px Nunito, system-ui, sans-serif`;
      const lh = Math.round(19 * u), lp = Math.round(16 * u), mes = (t: string, f: string) => { ctx.font = f; return this.coupe(ctx, t, W - pad * 2); };
      let y = y0 + pad;
      const texte = (lignes: string[], f: string, col: string, h: number) => { if (dessiner) { ctx.font = f; ctx.fillStyle = col; ctx.textAlign = "left"; ctx.textBaseline = "top"; lignes.forEach((l, i) => ctx.fillText(l, x0 + pad, y + i * h)); } y += lignes.length * h; };
      texte(mes(c.titre, F(17, 900)), F(17, 900), "#5a3412", Math.round(22 * u)); y += 4;
      for (const t of c.corps) { texte(mes(t, F(14)), F(14), "#3b2a18", lh); y += c.kind === "fiche" ? (compact ? 3 : 8) : 0; }
      if (c.kind === "question") {
        y += 8;
        // une fois répondu, en paysage : seulement la réponse choisie et la bonne ; en portrait : les trois
        const idx = repondu && compact ? [...new Set([c.choisi, c.ordre!.indexOf(c.q!.b)])] : [0, 1, 2];
        if (!repondu) c.zones = [];
        for (const j of idx) {
          const o = c.ordre![j], t = mes(c.q!.c[o], F(14, 800)), hh = Math.max(Math.round(42 * u), t.length * lh + 12), ok = o === c.q!.b, ch = c.choisi === j;
          if (dessiner) {
            const z = { x: x0 + pad, y, w: W - pad * 2, h: hh }; if (!repondu) c.zones[j] = z;
            ctx.fillStyle = repondu ? (ok ? "#bfeaa8" : ch ? "#f6c9b8" : "#efe3c8") : "#f4e2b8"; arrondi(ctx, z.x, z.y, z.w, z.h, 12); ctx.fill();
            ctx.strokeStyle = repondu && ok ? "#3f9a2e" : ch ? "#c0522e" : "#c9a45e"; ctx.lineWidth = 2; arrondi(ctx, z.x, z.y, z.w, z.h, 12); ctx.stroke();
            ctx.fillStyle = "#3b2a18"; ctx.font = F(14, 800); ctx.textAlign = "left"; ctx.textBaseline = "top"; t.forEach((l, i) => ctx.fillText(l, z.x + 12, z.y + (hh - t.length * lh) / 2 + i * lh));
          }
          y += hh + 6;
        }
        if (repondu) {
          y += 2; texte([bonne ? "Lé vré ! Bien vu." : "Pas grave, voici pourquoi :"], F(14, 900), bonne ? "#2f7a2e" : "#8a4a1e", lh);
          texte(mes(c.q!.e, F(14)), F(14), "#3b2a18", lh);
          texte(mes(c.q!.niv === "source" ? `Source : ${c.q!.s}` : `Repère à valider : ${c.q!.s}`, F(12)), F(12), "#7a6a52", lp);
        }
      }
      if (!(repondu && compact)) { y += 2; texte(mes(c.pied, F(12)), F(12), "#7a6a52", lp); }
      if (c.kind === "fiche" || repondu) {
        y += 6; const bh = Math.round(42 * u);
        if (dessiner) {
          const z = { x: x0 + W / 2 - 90, y, w: 180, h: bh }; c.fermer = z;
          ctx.fillStyle = "#ffd65a"; arrondi(ctx, z.x, z.y, z.w, z.h, 14); ctx.fill(); ctx.strokeStyle = "#b9822a"; ctx.lineWidth = 2; arrondi(ctx, z.x, z.y, z.w, z.h, 14); ctx.stroke();
          ctx.fillStyle = "#5a3412"; ctx.font = F(16, 900); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(c.kind === "fiche" ? "Fermer" : "Continuer", z.x + z.w / 2, z.y + z.h / 2 + 1);
        }
        y += bh;
      } else if (dessiner) c.fermer = { x: -9, y: -9, w: 0, h: 0 };
      return y + pad - y0;
    };
    let u = 1; while (u > 0.72 && passe(u, false, 0) > H - 12) u -= 0.07;
    const h = passe(u, false, 0), y0 = Math.max(6, (H - h) / 2);
    ctx.save(); ctx.fillStyle = "rgba(20,12,6,0.62)"; ctx.fillRect(0, 0, L, H);
    ctx.fillStyle = "#fff6e2"; arrondi(ctx, x0, y0, W, h, 18); ctx.fill(); ctx.strokeStyle = "#a9722f"; ctx.lineWidth = 3; arrondi(ctx, x0, y0, W, h, 18); ctx.stroke();
    passe(u, true, y0);
    ctx.restore();
  }
  /** Le calendrier réunionnais et la pastille de question, au bas de la scène (le mois ne se montre que quand aucun message n'est affiché). */
  dessinStatut(ctx: CanvasRenderingContext2D) {
    const z = this.zoneMsg, msg = this.msgT > 0 && !!this.msg;
    ctx.save(); ctx.textBaseline = "middle";
    if (this.qDispo && !this.qFaite && !this.emb && !this.tri) {
      const r = 20, bx = z.x + z.w - r - 2, by = z.y + z.h / 2, p = 1 + 0.06 * Math.sin(this.t * 4);
      this.qBtn = { x: bx - 24, y: by - 24, w: 48, h: 48 };
      ctx.fillStyle = "#ffd65a"; ctx.beginPath(); ctx.arc(bx, by, r * p, 0, 7); ctx.fill(); ctx.strokeStyle = "#b9822a"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#5a3412"; ctx.font = "900 22px Nunito, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.fillText("?", bx, by + 1);
    } else this.qBtn = { x: -9, y: -9, w: 0, h: 0 };
    if (!msg) {
      const txt = `📅 ${MOIS[this.mois]} · ${saisonDuMois(this.mois) === "chaude" ? "chaude et humide" : "fraîche et sèche"}${this.seche ? " · sécheresse" : ""}`;
      ctx.font = "800 13px Nunito, system-ui, sans-serif"; const w = Math.min(z.w - 60, ctx.measureText(txt).width + 22), x = z.x + (z.w - w) / 2 - 20 * (this.qBtn.w ? 1 : 0);
      ctx.fillStyle = "rgba(40,24,10,0.55)"; arrondi(ctx, x, z.y + z.h / 2 - 14, w, 28, 14); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText(txt, x + w / 2, z.y + z.h / 2 + 1, w - 10);
    }
    ctx.restore();
  }

  /** Plantes amies : un voisin d'une autre espèce (haut, bas, gauche, droite) fait pousser plus vite, jusqu'à +24 %. */
  calculerAmis() {
    const vivant = (k: Case | undefined) => !!k && (k.e === "graine" || k.e === "pousse" || k.e === "mur");
    this.amis = this.cases.map((k, i) => {
      if (!vivant(k)) return 0;
      const v = [i % this.cols > 0 ? this.cases[i - 1] : undefined, i % this.cols < this.cols - 1 ? this.cases[i + 1] : undefined, this.cases[i - this.cols], this.cases[i + this.cols]];
      return Math.min(2, v.filter((n) => vivant(n) && n!.crop !== k.crop).length);
    });
    if (!this.amiDit && this.amis.some((a) => a > 0)) { this.amiDit = true; this.dire("Plantes amies : deux légumes différents côte à côte poussent mieux.", 3.4); }
  }

  /** Vie du potager : abeille qui aide, oiseau, vent, lumière du soir, envol des récoltes (KwFX). */
  vie(dt: number) {
    // l'abeille : un petit bonus, jamais une obligation
    this.prochaineAbeille -= dt;
    if (!this.abeille && this.prochaineAbeille <= 0 && this.cases.some((k) => k.e === "pousse")) {
      const dir = this.rnd() < 0.5 ? 1 : -1;
      this.abeille = { x: dir > 0 ? -20 : this.L + 20, y: this.champ.y + this.champ.h * (0.25 + this.rnd() * 0.5), dir, t: 0, y0: 0 };
      this.abeille.y0 = this.abeille.y; this.prochaineAbeille = 24 + this.rnd() * 12;
      this.dire("Une abeille ! Touche-la pour aider tes plantes.", 3); this.fx("guepe", 0.22, 1.6);
    } else if (this.prochaineAbeille <= 0 && !this.abeille) this.prochaineAbeille = 6;
    if (this.abeille) {
      const b = this.abeille; b.t += dt; b.x += b.dir * this.L * 0.13 * dt; b.y = b.y0 + Math.sin(b.t * 2.6) * 22;
      if (b.t > 9 || b.x < -40 || b.x > this.L + 40) this.abeille = null;
    }
    // vent de KwFX : brise douce, rafales d'alizé de temps en temps, plus fort sous la pluie
    this.rafaleT -= dt;
    if (this.rafale > 0) { this.rafale -= dt; if (this.rafale <= 0) this.ventCible = 0.2; }
    else if (this.rafaleT <= 0 && this.pluie <= 0) {
      this.rafale = 4 + this.rnd() * 3; this.rafaleT = 22 + this.rnd() * 16; this.ventCible = 0.95;
      this.c.kw.joue("alizePei", this.champ.x - 8, this.champ.y + this.champ.h * (0.2 + this.rnd() * 0.6), { intensite: 0.5 }); try { this.c.kw.son("vent"); } catch { /* jamais bloquant */ }
      if (!this.alizeDit) { this.alizeDit = true; this.dire("L'alizé souffle : regarde les feuilles danser.", 2.8); }
    }
    if (this.pluie > 0) this.ventCible = Math.max(this.ventCible, 0.5);
    if (this.cyclone && this.cyclone.ph !== "fin") this.ventCible = Math.max(this.ventCible, { pre: 0.6, orange: 0.9, rouge: 1 }[this.cyclone.ph]);
    this.vent += (this.ventCible - this.vent) * Math.min(1, dt * 1.3);
    this.couvert += ((this.pluie > 0 ? 0.7 : 0) - this.couvert) * Math.min(1, dt * 0.6);
    // le soleil avance doucement dans le ciel pendant la partie
    this.soleil = Math.min(0.95, ((this.niveau * 37) % 100) / 100 * 0.45 + (this.duree ? this.t / this.duree * 0.5 : this.t / 420));
    this.vieInsectes(dt); this.vieBestioles(dt); this.vieCyclone(dt); if (this.arcEnCiel > 0) this.arcEnCiel = Math.max(0, this.arcEnCiel - dt);
    // oiseau paille-en-queue qui traverse le ciel
    this.prochainOiseau -= dt;
    if (!this.oiseau && this.prochainOiseau <= 0) { this.oiseau = { x: -30, y: this.H * (0.1 + this.rnd() * 0.06), t: 0 }; this.prochainOiseau = 22 + this.rnd() * 14; if (this.rnd() < 0.5) { try { this.c.kw.son("oiseau"); } catch { /* jamais bloquant */ } } }
    if (this.oiseau) { this.oiseau.t += dt; this.oiseau.x += this.L * 0.09 * dt; if (this.oiseau.x > this.L + 40) this.oiseau = null; }
    // petit vent : quelques feuilles
    this.ventT -= dt;
    if (this.ventT <= 0) { this.ventT = 5 + this.rnd() * 4; this.c.kw.joue("feuilles", this.champ.x - 6, this.champ.y + this.rnd() * this.champ.h, { intensite: 0.25 }); }
    // lumière : en mode problème, le soleil descend doucement (aucune punition, juste de la beauté)
    this.nuitCible = this.pb && this.duree ? Math.round((0.3 * Math.min(1, this.t / this.duree)) * 20) / 20 : !this.pb && this.niveau % 10 === 0 ? 0.35 : 0;
    if (this.cyclone && this.cyclone.ph !== "fin") this.nuitCible = Math.max(this.nuitCible, { pre: 0.1, orange: 0.25, rouge: 0.35 }[this.cyclone.ph]);
    this.nuit += (this.nuitCible - this.nuit) * Math.min(1, dt * 0.8);
    if (Math.abs(this.nuitCible - this.nuitEnvoyee) >= 0.05) { this.nuitEnvoyee = this.nuitCible; try { this.c.ciel({ nuit: this.nuitCible, duree: 4000 }); } catch { /* jamais bloquant */ } }
    // le soir, les légumes mûrs s'allument comme de petites lampes
    for (let i = 0; i < this.cases.length; i++) {
      const k = this.cases[i], mur = k.e === "mur" && this.nuitCible >= 0.3;
      if (mur && !this.lampes[i]) { const z = this.caseZone(i); this.lampes[i] = this.c.kw.lampe(z.x + z.w / 2, z.y + z.h * 0.45, { rayon: z.w * 1.1, couleur: "#FFD27A" }); }
      else if (!mur && this.lampes[i]) { this.lampes[i]!.eteindre(300); this.lampes[i] = null; }
    }
    this.traiterVentes(dt);
    for (const m of this.miettes) { m.t += dt; m.vy += this.champ.s * 9 * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.rot += m.vr * dt; }
    this.miettes = this.miettes.filter((m) => m.t < m.vie && m.y < this.H + 30); this.survolT = Math.max(0, this.survolT - dt);
    for (const k of this.cases) for (const f of k.tf) { f.cd = Math.max(0, f.cd - dt); f.sh = Math.max(0, f.sh - dt); }
    for (const c of this.coupes) c.t += dt; this.coupes = this.coupes.filter((c) => c.t < 0.85);
    // les récoltes s'envolent vers le bon de commande
    for (const e of this.envols) {
      e.t += dt;
      if (e.t >= 0.85) { const s = this.slots[e.crop] || { x: this.ticket.x + 40, y: this.ticket.y + 15 }; this.ticketPulse = 0.45; this.c.kw.joue("etoiles", s.x, s.y, { intensite: 0.15 }); this.c.sons.pop(4); }
    }
    this.envols = this.envols.filter((e) => e.t < 0.85);
  }

  conseil(): IdOutil | null {
    const n = (e: Etat) => this.cases.filter((k) => k.e === e).length;
    if (n("mur")) return "recolter";
    if (this.cases.some((k) => (k.e === "graine" || k.e === "pousse") && k.eau < 0.3)) return "arroser";
    if (this.cases.some((k) => k.herbette > 0 || k.e === "herbes")) return "herbes";
    if (n("dure")) return "gratter";
    if (n("meuble")) return "trouer";
    if (n("trou")) return "semer";
    if (n("semee")) return "reboucher";
    if (this.outils.includes("engrais") && this.cases.some((k) => (k.e === "graine" || k.e === "pousse") && !k.fert && k.eau > 0.3)) return "engrais";
    return null;
  }

  terminer(gagne: boolean) {
    if (this.fini) return; this.fini = true; this.meteo(null);
    for (const k of Object.keys(this.lampes)) { this.lampes[+k]?.eteindre(300); this.lampes[+k] = null; }
    const total = this.commande.reduce((s, o) => s + o.n, 0), faits = this.commande.reduce((s, o) => s + Math.min(o.fait, o.n), 0);
    let score = this.score; if (gagne && this.duree) score += Math.round((this.duree - this.t) * 2);
    const moy = this.recoltes ? this.qTotal / this.recoltes : 0;
    const e = !gagne ? 0 : etoiles3(moy * 40 * total + (this.duree ? (this.duree - this.t) * 0.5 : 0), [total * 60, total * 90, total * 108]);
    const b = P.bilan(score, { recoltes: this.recoltes, superbes: this.superbes, herbes: this.herbesArr, arrosages: this.arrosages, chaine: this.chaineMax }, this.c.rnd);
    const lignes = [`${this.recoltes} légume${this.recoltes > 1 ? "s" : ""} récolté${this.recoltes > 1 ? "s" : ""}, dont ${this.superbes} superbe${this.superbes > 1 ? "s" : ""}`];
    lignes.push(gagne ? "Commande du marché livrée !" : `Commande incomplète : ${faits}/${total}. Retente, la terre t'attend.`);
    if (gagne && e < 3) lignes.push("Pour plus d'étoiles : enlève vite les herbes et ne laisse pas la terre sécher.");
    if (this.precieuxPris > 0) lignes.push("Un letchi précieux ramassé");
    if (this.chaineMax >= 5) lignes.push(`Meilleur rythme : ${this.chaineMax} gestes de suite`);
    if (this.merlesChasses > 0) lignes.push(`Tu as chassé ${this.merlesChasses} fois le merle Maurice`);
    if (this.cyclonesVus > 0) lignes.push(this.cycAbim === 0 && this.cycProt > 0 ? "Alerte cyclone : tes plantes étaient bien protégées" : "Alerte cyclone traversée : un filet ou du paillage protège mieux");
    if (this.abeillePrise > 0) lignes.push("Une abeille t'a aidé à polliniser");
    if (this.gd.alterne > 0) lignes.push(`Tu as alterné tes légumes ${this.gd.alterne} fois : la terre s'est reposée`);
    if (this.fatSemees > 0) lignes.push("Le même légume deux fois de suite fatigue la terre : alterne les familles");
    if (this.qRepondues > 0) lignes.push(`Question du jardinier : ${this.qBonnes}/${this.qRepondues} (pour apprendre, sans note)`);
    lignes.push(`${MOIS[this.mois][0].toUpperCase() + MOIS[this.mois].slice(1)} : ${nomSaison(saisonDuMois(this.mois))}${this.seche ? ", sécheresse sur la côte ouest" : ""}`);
    // KwFX Gardiens : seuls les gestes réellement faits sont comptés
    if (this.herbesArr > 0) gesteGardiens(FICHE_GARDIENS, "nature", "mauvaises herbes arrachées à la main, sans produit", this.herbesArr);
    if (this.pailles > 0) gesteGardiens(FICHE_GARDIENS, "nature", "paillages posés pour garder l'eau du sol", this.pailles);
    if (this.abeillePrise + this.coccPris + this.versPris > 0) gesteGardiens(FICHE_GARDIENS, "nature", "alliés du jardin aidés (abeilles, coccinelles, vers de terre)", this.abeillePrise + this.coccPris + this.versPris);
    if (this.gd.semis > 0) gesteGardiens(FICHE_GARDIENS, "patrimoine", "graines de légumes péi semées", this.gd.semis);
    if (this.recoltes > 0) gesteGardiens(FICHE_GARDIENS, "richesse", "légumes récoltés pour le marché", this.recoltes);
    if (this.gd.alterne > 0) gesteGardiens(FICHE_GARDIENS, "gardien", "alternances de cultures qui reposent la terre", this.gd.alterne);
    if (this.cyclonesVus > 0 && this.cycProt > 0 && this.cycAbim === 0) gesteGardiens(FICHE_GARDIENS, "gardien", "cyclone traversé avec des plantes protégées", 1);
    if (this.qRepondues > 0) gesteGardiens(FICHE_GARDIENS, "histoire", "questions du jardinier lues avec leur source", this.qRepondues);
    for (const l of lignesBilan()) lignes.push("🌿 " + l);
    lignes.push(...b.lignes);
    if (b.neuf) lignes.push(`Nouvelle page dans ton carnet (${b.nbFaits}/${b.total})`);
    this.c.fin({
      gagne, score, etoiles: e, lignes,
      savoir: { titre: `Lé vré ! ${b.fait.titre}`, texte: b.fait.texte },
      extra: { ltPartie: Date.now() + "-" + Math.floor(this.c.rnd() * 1e6), ltPrecieux: Math.min(3, this.precieuxPris) },
    });
  }

  // ------------------------------------------------------------ dessin
  dessinCase(ctx: CanvasRenderingContext2D, k: Case, z: Zone, i: number) {
    const { x, y, w } = z, cx = x + w / 2, cy = y + w / 2, s = w;
    const hum = k.e === "graine" || k.e === "pousse" ? 0.25 + k.eau * 0.35 : 0;
    // fond de case
    let c1 = "#6b4a2c";
    if (k.e === "herbes") c1 = mixHex("#4f7a2e", "#b9915a", k.tfPret && k.tfN ? (1 - k.tf.length / k.tfN) * 0.85 : 0); else if (k.e === "dure") c1 = "#b9915a"; else if (k.e === "meuble" || k.e === "trou" || k.e === "semee") c1 = "#6a4326";
    if (k.fat === "fatigue" && (k.e === "semee" || k.e === "graine" || k.e === "pousse" || k.e === "mur")) c1 = mixHex(c1, "#c8b088", 0.4);   // terre fatiguée : plus claire
    ctx.save(); ctx.translate(cx, cy); const gonfle = 1 + k.pulse * 0.12; ctx.scale(gonfle, gonfle); ctx.translate(-cx, -cy);
    ctx.save(); arrondi(ctx, x, y, s, s, s * 0.14); ctx.clip(); const vrai = photoSol(ctx, k.e === "herbes" || k.e === "dure" ? "dure" : "meuble", x, y, s, i, k.fat === "fatigue" && (k.e === "semee" || k.e === "graine" || k.e === "pousse" || k.e === "mur")); ctx.restore();   // la vraie terre ; sinon le dessin d'avant
    const gr = ctx.createLinearGradient(0, y, 0, y + s); gr.addColorStop(0, melange(c1, "#ffffff", 0.14)); gr.addColorStop(1, melange(c1, "#000000", 0.24));
    if (!vrai) { ctx.fillStyle = gr; arrondi(ctx, x, y, s, s, s * 0.14); ctx.fill(); }
    if (hum) { ctx.fillStyle = `rgba(30,18,10,${hum})`; arrondi(ctx, x, y, s, s, s * 0.14); ctx.fill(); }
    ctx.save(); arrondi(ctx, x, y, s, s, s * 0.14); ctx.clip();
    const r = graine(i * 131 + 7);
    if (k.e === "herbes") {
      this.dessinTouffes(ctx, k, z, i);
    } else if (k.e === "dure") {
      ctx.strokeStyle = "rgba(90,60,30,0.55)"; ctx.lineWidth = 2;
      if (!vrai) for (let a = 0; a < 5; a++) { const px = x + r() * s, py = y + r() * s; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + (r() - 0.5) * s * 0.4, py + (r() - 0.2) * s * 0.3); ctx.lineTo(px + (r() - 0.5) * s * 0.5, py + r() * s * 0.4); ctx.stroke(); }
      if (k.grN > 0 && k.gr.length) {   // la terre grattée : taches rondes et douces (petit calque lissé à l'agrandissement)
        const cs = s / GR, reste = GR * GR - k.grN, K = k as Case & { grCv?: HTMLCanvasElement; grV?: number; grT?: { c?: HTMLCanvasElement } }, neuf = !K.grCv || K.grV !== k.grN;
        if (!K.grCv || K.grV !== k.grN) {
          const Q = 6, cv = K.grCv || document.createElement("canvas"); cv.width = cv.height = GR * Q; const g = cv.getContext("2d")!; g.clearRect(0, 0, cv.width, cv.height);
          const teintes = ["#7a4f2c", "#6f4727", "#84582f"];
          for (let a = 0; a < k.gr.length; a++) if (k.gr[a]) { g.fillStyle = teintes[(a * 7 + Math.floor(a / GR) * 3) % 3]; g.beginPath(); g.arc(((a % GR) + 0.5) * Q, (Math.floor(a / GR) + 0.5) * Q, Q * 0.95, 0, 7); g.fill(); }
          K.grCv = cv; K.grV = k.grN;
        }
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high"; if (!photoGratte(ctx, K.grCv, neuf, (K.grT ??= {}), x, y, s, i)) ctx.drawImage(K.grCv, x, y, s, s);
        if (reste <= 24) { ctx.fillStyle = `rgba(255,255,255,${0.18 + 0.14 * Math.sin(this.t * 8)})`; for (let a = 0; a < k.gr.length; a++) if (!k.gr[a]) { ctx.beginPath(); ctx.arc(x + ((a % GR) + 0.5) * cs, y + (Math.floor(a / GR) + 0.5) * cs, cs * 0.6, 0, 7); ctx.fill(); } }   // les derniers endroits brillent : on voit où finir
      }
    } else if (!vrai) {
      ctx.fillStyle = "rgba(255,230,190,0.12)";
      for (let a = 0; a < 7; a++) { ctx.beginPath(); ctx.arc(x + r() * s, y + r() * s, s * (0.02 + r() * 0.03), 0, 7); ctx.fill(); }
    }
    if (!vrai && k.e !== "herbes" && k.e !== "dure") {
      ctx.lineCap = "round";
      for (let a = 0; a < 3; a++) {
        const yy = y + s * (0.32 + a * 0.24), sw = Math.sin(this.t * 0.7 + i + a) * 0;
        ctx.strokeStyle = "rgba(0,0,0,0.16)"; ctx.lineWidth = s * 0.05; ctx.beginPath(); ctx.moveTo(x + s * 0.06, yy + sw); ctx.quadraticCurveTo(x + s * 0.5, yy + s * 0.04, x + s * 0.94, yy); ctx.stroke();
        ctx.strokeStyle = "rgba(255,225,175,0.10)"; ctx.lineWidth = s * 0.025; ctx.beginPath(); ctx.moveTo(x + s * 0.06, yy - s * 0.04); ctx.quadraticCurveTo(x + s * 0.5, yy, x + s * 0.94, yy - s * 0.04); ctx.stroke();
      }
    }
    if (k.arro > 0) { ctx.fillStyle = `rgba(30,80,140,${0.28 * (k.arro / 0.7)})`; ctx.fillRect(x, y, s, s); }
    if (k.paille && !photoPaille(ctx, x, y, s, i)) {
      ctx.strokeStyle = "rgba(235,200,90,0.9)"; ctx.lineWidth = Math.max(2, s * 0.03); ctx.lineCap = "round";
      const rp = graine(i * 17 + 3); for (let a = 0; a < 16; a++) { const px = x + rp() * s, py = y + rp() * s, an = rp() * 3; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(an) * s * 0.18, py + Math.sin(an) * s * 0.18); ctx.stroke(); }
    }
    ctx.restore();
    ctx.strokeStyle = "rgba(0,0,0,0.30)"; ctx.lineWidth = 2; arrondi(ctx, x, y, s, s, s * 0.14); ctx.stroke();
    ctx.strokeStyle = "rgba(255,240,210,0.22)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + s * 0.16, y + 1.5); ctx.lineTo(x + s * 0.84, y + 1.5); ctx.stroke();
    // trou, terre mise de côté, graine, plante
    {
      const creux = k.e === "trou" || k.e === "semee" ? 1 : k.e === "meuble" ? k.fo / TAPS_TROU : 0, reb = k.e === "semee" ? k.reb : 0;
      if (creux > 0) {
        const hx = cx, hy = cy + s * 0.12, f = 1 - reb * 0.9, rx = s * (0.06 + 0.14 * creux) * f, ry = s * (0.03 + 0.06 * creux) * f;
        this.dessinPile(ctx, cx + s * 0.29, hy + s * 0.05, s, (k.e === "meuble" ? creux : 1) * (1 - reb), i);   // la terre sortie du trou, posée à côté : elle servira à reboucher
        const cavite = photoTrou(ctx, hx, hy, s, (0.55 + 0.75 * creux) * f);
        if (!cavite) { ctx.fillStyle = "#2e1b0e"; ctx.beginPath(); ctx.ellipse(hx, hy, rx, ry, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = "rgba(0,0,0,0.4)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(hx, hy, rx, ry, 0, 0, 7); ctx.stroke(); }
        if (k.e === "semee") {
          if (!photoGraine(ctx, hx, hy + ry * 0.1, s * 0.17 * f)) {
          ctx.fillStyle = "#e8cf8a"; ctx.beginPath(); ctx.ellipse(hx, hy + ry * 0.1, s * 0.06 * f, s * 0.038 * f, 0.4, 0, 7); ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,0.5)"; ctx.beginPath(); ctx.arc(hx - s * 0.02 * f, hy - ry * 0.15, s * 0.011 * f, 0, 7); ctx.fill();
          }
          if (reb > 0 && !photoTas(ctx, "butte", hx, hy + s * 0.01, s * (0.05 + 0.13 * reb), Math.min(1, reb * 1.6))) { ctx.fillStyle = `rgba(125,83,48,${Math.min(0.95, reb * 1.1)})`; ctx.beginPath(); ctx.ellipse(hx, hy, rx * 0.98, ry * 0.98, 0, 0, 7); ctx.fill(); }
        }
      }
    }
    if (k.e === "graine" && !photoTas(ctx, "butte", cx, cy + s * 0.13, s * 0.18)) {   // la graine est recouverte : une petite bosse de terre tassée
      ctx.fillStyle = "rgba(160,118,72,0.55)"; ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.12, s * 0.11, s * 0.04, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255,225,175,0.25)"; ctx.beginPath(); ctx.ellipse(cx - s * 0.03, cy + s * 0.105, s * 0.05, s * 0.013, 0, 0, 7); ctx.fill();
    }
    if (k.e === "graine" && k.germe > 0.6) {
      const g = Math.min(1, (k.germe - 0.6) / 1), hh = s * 0.12 * g; const vraie = photoPousse(ctx, cx, cy + s * 0.12, s * 0.27 * g, this.t); if (!vraie) {
      ctx.strokeStyle = "#69c04f"; ctx.lineWidth = Math.max(2, s * 0.03); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(cx, cy + s * 0.1); ctx.lineTo(cx, cy + s * 0.1 - hh); ctx.stroke(); ctx.fillStyle = "#7fd45a";
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + d * s * 0.04 * g, cy + s * 0.1 - hh, s * 0.05 * g, s * 0.025 * g, d * -0.5, 0, 7); ctx.fill(); }
      }
    }
    if (k.e === "pousse" || k.e === "mur") this.dessinPlante(ctx, k, cx, y + s, s);
    if (k.arro > 0) {
      const ph = 1 - k.arro / 0.7; ctx.fillStyle = `rgba(140,220,255,${0.9 * (1 - ph)})`;
      for (let d = 0; d < 6; d++) { const dx = x + s * (0.2 + d * 0.12), dy = y + s * (-0.05 + ph * (0.55 + (d % 3) * 0.1)); ctx.beginPath(); ctx.ellipse(dx, dy, s * 0.016, s * 0.034, 0, 0, 7); ctx.fill(); }
    }
    // herbes revenues : de petites touffes à arracher du doigt
    if (k.herbette > 0 && k.e !== "herbes") this.dessinTouffes(ctx, k, z, i);
    if (k.filet && !photoFilet(ctx, cx, y + s * 0.985, s * 1.0)) {   // le filet : une maille fine posée sur la plante
      ctx.save(); arrondi(ctx, x, y, s, s, s * 0.14); ctx.clip();
      ctx.fillStyle = "rgba(255,255,255,0.07)"; ctx.fillRect(x, y, s, s);
      ctx.strokeStyle = "rgba(255,255,255,0.4)"; ctx.lineWidth = Math.max(1, s * 0.01); ctx.beginPath();
      const pas = s * 0.1; for (let d = -s; d < s * 2; d += pas) { ctx.moveTo(x + d, y); ctx.lineTo(x + d + s, y + s); ctx.moveTo(x + d, y + s); ctx.lineTo(x + d + s, y); }
      ctx.stroke(); ctx.strokeStyle = "rgba(255,240,200,0.7)"; ctx.lineWidth = Math.max(2, s * 0.025); ctx.strokeRect(x + 2, y + 2, s - 4, s - 4); ctx.restore();
    }
    // jauge d'eau
    if (k.e === "graine" || k.e === "pousse") {
      const bw = s * 0.7, bx = x + (s - bw) / 2, by = y + s - Math.max(5, s * 0.07) - 2;
      ctx.fillStyle = "rgba(0,0,0,0.35)"; arrondi(ctx, bx, by, bw, Math.max(4, s * 0.06), 3); ctx.fill();
      ctx.fillStyle = k.eau < 0.2 ? "#ffb347" : "#58c4ff"; if (k.eau > 0.01) { arrondi(ctx, bx, by, Math.max(4, bw * k.eau), Math.max(4, s * 0.06), 3); ctx.fill(); }
    }
    ctx.restore();
  }

  /** L'épouvantail : poteau, bras en croix, chemise rouge, chapeau de paille, rubans brillants qui bougent avec le vent. */
  dessinEpouvantail(ctx: CanvasRenderingContext2D, z: Zone) {
    const s = z.w, t = this.t, px = z.x + s * 0.84, bas = z.y + s * 0.96, haut = z.y + s * 0.16, sw = Math.sin(t * 2.2) * s * 0.012 * (0.5 + this.vent * 2.5), v = this.vent;
    if (photoEpouvantail(ctx, px, bas, s * 0.98, t, v)) return;
    ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.ellipse(px, bas + s * 0.005, s * 0.09, s * 0.022, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "#7a5230"; ctx.lineWidth = Math.max(3, s * 0.035); ctx.beginPath(); ctx.moveTo(px, bas); ctx.lineTo(px, haut + s * 0.12); ctx.stroke();
    const by = haut + s * 0.3;   // bras
    ctx.lineWidth = Math.max(3, s * 0.03); ctx.beginPath(); ctx.moveTo(px - s * 0.15 + sw, by); ctx.lineTo(px + s * 0.15 + sw, by); ctx.stroke();
    ctx.fillStyle = "#d84a3a"; ctx.beginPath(); ctx.moveTo(px - s * 0.13, by - s * 0.03); ctx.lineTo(px + s * 0.13, by - s * 0.03); ctx.lineTo(px + s * 0.09, by + s * 0.24); ctx.lineTo(px - s * 0.09, by + s * 0.24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f2c230"; ctx.fillRect(px - s * 0.05, by + s * 0.07, s * 0.045, s * 0.05); ctx.fillStyle = "#3c8fd8"; ctx.fillRect(px + s * 0.01, by + s * 0.12, s * 0.05, s * 0.045);
    ctx.strokeStyle = "#e8c050"; ctx.lineWidth = Math.max(1.5, s * 0.014);
    for (const d of [-1, 1]) for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(px + d * s * 0.15 + sw, by); ctx.lineTo(px + d * s * (0.2 + 0.02 * Math.abs(k)) + sw, by + k * s * 0.03); ctx.stroke(); }
    ctx.fillStyle = "#d9b87a"; ctx.beginPath(); ctx.arc(px + sw * 0.6, haut + s * 0.15, s * 0.085, 0, 7); ctx.fill();
    ctx.fillStyle = "#3a2412"; ctx.beginPath(); ctx.arc(px - s * 0.03 + sw * 0.6, haut + s * 0.14, s * 0.012, 0, 7); ctx.arc(px + s * 0.03 + sw * 0.6, haut + s * 0.14, s * 0.012, 0, 7); ctx.fill();
    ctx.strokeStyle = "#3a2412"; ctx.lineWidth = Math.max(1, s * 0.01); ctx.beginPath(); ctx.arc(px + sw * 0.6, haut + s * 0.16, s * 0.03, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.fillStyle = "#e0b040"; ctx.beginPath(); ctx.ellipse(px + sw * 0.6, haut + s * 0.085, s * 0.14, s * 0.03, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(px - s * 0.07 + sw * 0.6, haut + s * 0.085); ctx.quadraticCurveTo(px + sw * 0.6, haut - s * 0.06, px + s * 0.07 + sw * 0.6, haut + s * 0.085); ctx.fill();
    for (const d of [-1, 1]) {   // rubans brillants
      const rx = px + d * s * 0.16 + sw, ry = by + s * 0.01; ctx.strokeStyle = `rgba(220,235,255,${0.6 + 0.3 * Math.sin(t * 6 + d)})`; ctx.lineWidth = Math.max(1.5, s * 0.016);
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.quadraticCurveTo(rx + d * s * 0.05 * (0.6 + v), ry + s * 0.08, rx + d * s * 0.09 * (0.6 + v) + Math.sin(t * 7 + d) * s * 0.01, ry + s * 0.16); ctx.stroke();
    }
    ctx.restore();
  }

  /** Le tas de terre à côté du trou : il grandit quand on creuse, il fond quand on rebouche. */
  dessinPile(ctx: CanvasRenderingContext2D, px: number, py: number, s: number, q: number, i: number) {
    if (q < 0.05) return;
    if (photoTas(ctx, "tas", px, py, s * 0.18 * (0.35 + 0.65 * q))) return;
    const r = graine(i * 53 + 9), W = s * 0.16 * (0.35 + 0.65 * q), Hh = s * 0.12 * (0.3 + 0.7 * q);
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.26)"; ctx.beginPath(); ctx.ellipse(px, py + Hh * 0.12, W * 1.12, Hh * 0.34, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#7d5330"; ctx.beginPath(); ctx.moveTo(px - W, py); ctx.quadraticCurveTo(px - W * 0.45, py - Hh * 1.55, px, py - Hh * 1.2); ctx.quadraticCurveTo(px + W * 0.45, py - Hh * 1.55, px + W, py); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#a57a4a"; ctx.beginPath(); ctx.moveTo(px - W * 0.95, py - Hh * 0.05); ctx.quadraticCurveTo(px - W * 0.45, py - Hh * 1.45, px - W * 0.05, py - Hh * 1.15); ctx.quadraticCurveTo(px - W * 0.4, py - Hh * 0.7, px - W * 0.6, py - Hh * 0.05); ctx.closePath(); ctx.fill();
    for (let a = 0; a < 9; a++) { const ux = (r() - 0.5) * W * 1.6, uy = -r() * Hh * (1 - Math.abs(ux) / (W * 1.05)) * 1.1; ctx.fillStyle = TERRE[Math.floor(r() * TERRE.length)]; ctx.beginPath(); ctx.ellipse(px + ux, py + uy - Hh * 0.08, s * 0.016 * (0.6 + q * 0.5), s * 0.012 * (0.6 + q * 0.5), r() * 3, 0, 7); ctx.fill(); }
    ctx.restore();
  }

  /** Les touffes d'herbe : elles se balancent, tremblent quand on les touche, et disparaissent une à une. */
  dessinTouffes(ctx: CanvasRenderingContext2D, k: Case, z: Zone, i: number) {
    this.assurerTouffes(k, i);
    if (k.e !== "herbes" || typeof document === "undefined") { this.dessinTouffesVif(ctx, k, z, i); return; }
    // une parcelle pleine compte trente herbes : elle est dessinée dans son calque une image sur cinq (à tour de rôle), et tout de suite quand on y touche
    const K = k as Case & { hCv?: HTMLCanvasElement; hN?: number; hF?: number }, m = ctx.getTransform(), e = Math.max(1, Math.min(2, Math.hypot(m.a, m.b))), p = Math.ceil(z.w * e);
    K.hF = (K.hF ?? i % 5) + 1;
    if (!K.hCv || K.hCv.width !== p || K.hN !== k.tf.length || K.hF >= 5 || k.tf.some((f) => f.sh > 0)) {
      const c = K.hCv || document.createElement("canvas"); c.width = c.height = p; const g = c.getContext("2d");
      if (!g) { this.dessinTouffesVif(ctx, k, z, i); return; }
      g.scale(p / z.w, p / z.w); g.translate(-z.x, -z.y); this.dessinTouffesVif(g, k, z, i); K.hCv = c; K.hN = k.tf.length; K.hF = 0;
    }
    ctx.drawImage(K.hCv, z.x, z.y, z.w, z.w);
  }
  dessinTouffesVif(ctx: CanvasRenderingContext2D, k: Case, z: Zone, i: number) {
    const s = z.w, t = this.t;
    ctx.save(); ctx.lineCap = "round";
    for (const f of k.tf) {
      const bx = z.x + f.x * s, by = z.y + f.y * s, H = f.h * s * (f.hp < 1 ? 0.85 : 1), n = quelleHerbe(i, Math.floor(f.ph * 1000));
      const sh = f.sh > 0 ? Math.sin(f.sh * 70) * s * 0.035 * (f.sh / 0.3) : 0, sw = Math.sin(t * 2.2 + f.ph) * s * 0.012 + sh;
      ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.beginPath(); ctx.ellipse(bx, by + s * 0.01, s * 0.07, s * 0.022, 0, 0, 7); ctx.fill();
      if (photoHerbe(ctx, bx, by, H * 1.3, n, sw * 1.6)) continue;   // une vraie herbe du jardin ; sinon le dessin d'avant
      if (k.e === "herbes" && k.herbe > 1) { ctx.fillStyle = f.hp < 1 ? "#a07a48" : "#7a5a34"; ctx.beginPath(); ctx.ellipse(bx, by, s * 0.05, s * 0.025, 0, 0, 7); ctx.fill(); }   // les racines accrochées se voient
      for (let b = -2; b <= 2; b++) {
        const hh = H * (1 - Math.abs(b) * 0.14), tx = bx + b * s * 0.045 + sw * (1 + Math.abs(b) * 0.4);
        ctx.strokeStyle = b % 2 ? "#5aa02c" : "#7bc043"; ctx.lineWidth = Math.max(2, s * 0.04);
        ctx.beginPath(); ctx.moveTo(bx + b * s * 0.012, by); ctx.quadraticCurveTo(bx + b * s * 0.03 + sw * 0.3, by - hh * 0.6, tx, by - hh); ctx.stroke();
      }
      ctx.strokeStyle = "rgba(210,255,160,0.45)"; ctx.lineWidth = Math.max(1, s * 0.014);
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + sw * 0.3, by - H * 0.6, bx + sw, by - H); ctx.stroke();
    }
    ctx.restore();
  }

  dessinMiettes(ctx: CanvasRenderingContext2D) {
    for (const m of this.miettes) {
      ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, (m.vie - m.t) / 0.35)); ctx.translate(m.x, m.y); ctx.rotate(m.rot);
      if (m.k === "herbe") photoArrachee(ctx, m.r, m.n ?? 0);
      else if (m.k === "terre") { ctx.fillStyle = m.col; ctx.beginPath(); ctx.ellipse(0, 0, m.r, m.r * 0.8, 0, 0, 7); ctx.fill(); ctx.fillStyle = "rgba(255,225,175,0.25)"; ctx.beginPath(); ctx.arc(-m.r * 0.25, -m.r * 0.3, m.r * 0.35, 0, 7); ctx.fill(); }
      else if (m.k === "jus") { ctx.fillStyle = m.col; ctx.beginPath(); ctx.arc(0, 0, m.r, 0, 7); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.beginPath(); ctx.arc(-m.r * 0.3, -m.r * 0.3, m.r * 0.32, 0, 7); ctx.fill(); }
      else if (m.k === "feuille") { ctx.fillStyle = m.col; ctx.beginPath(); ctx.ellipse(0, 0, m.r * 1.3, m.r * 0.55, 0, 0, 7); ctx.fill(); }
      else { ctx.strokeStyle = m.col; ctx.lineWidth = Math.max(1.5, m.r * 0.4); ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-m.r * 1.4, 0); ctx.lineTo(m.r * 1.4, 0); ctx.stroke(); }
      ctx.restore();
    }
  }

  /** La plante reste toujours dans sa case : base à 84 % de la hauteur, sommet jamais au-dessus de 34 %.
   *  Chaque culture a sa vraie silhouette (potager-dessins.ts) ; le vent de KwFX la fait danser ; une étoile marque le soin parfait. */
  dessinPlante(ctx: CanvasRenderingContext2D, k: Case, cx: number, bas: number, s: number) {
    const cu = CULTURES[k.crop], a = k.e === "mur" ? 1 : Math.min(0.995, k.age), t = this.t, pied = bas - s + s * 0.84, sec = k.eau < 0.02;
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.24)"; ctx.beginPath(); ctx.ellipse(cx, pied + s * 0.02, s * (0.1 + 0.1 * a), s * 0.04, 0, 0, 7); ctx.fill();
    if (k.e === "mur") {   // le fruit mûr : un halo doré qui respire, plus fort le soir
      const r = s * 0.42, g = ctx.createRadialGradient(cx, pied - s * 0.2, 0, cx, pied - s * 0.2, r);
      const p = 0.5 + 0.5 * Math.sin(t * 3 + cx * 0.1);
      g.addColorStop(0, `rgba(255,236,140,${0.26 + 0.14 * p})`); g.addColorStop(1, "rgba(255,236,140,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, pied - s * 0.2, r, 0, 7); ctx.fill();
    }
    if (!photoCulture(ctx, cu.id, cx, pied, s, a, t, { sec, vent: this.vent })) dessinCulture(ctx, cu.id, cx, pied, s, a, t, { sec, vent: this.vent, fleur: a > 0.38 && a < 0.62 });
    if (k.e === "mur") {
      ctx.fillStyle = "#ffffff"; dessinLegume(ctx, cu, cx - s * 0.2, pied - s * 0.1 + Math.sin(t * 2.4 + cx) * s * 0.012, s * 0.38, 0);   // le légume prêt, posé devant sa plante : lisible même dans une petite case
      ctx.fillStyle = "#fff6b0";
      for (let j = 0; j < 3; j++) { const an = t * 1.6 + j * 2.094, sz = s * 0.045 * (0.7 + 0.3 * Math.sin(t * 6 + j * 2)); etincelle(ctx, cx + Math.cos(an) * s * 0.3, pied - s * 0.24 + Math.sin(an) * s * 0.24, sz); }
      if (k.sec <= 2.5 && k.envahie <= 3.5) {   // soin parfait : une petite étoile dorée annonce un légume superbe
        const bob = Math.sin(t * 4 + cx) * s * 0.012;
        ctx.save(); ctx.shadowColor = "rgba(255,200,40,0.95)"; ctx.shadowBlur = s * 0.14; ctx.fillStyle = "#ffd23f"; etoile5(ctx, cx + s * 0.27, pied - s * 0.48 + bob, s * 0.065, Math.sin(t * 2) * 0.2); ctx.restore();
      }
    }
    if (k.pucerons > 0) pucerons(ctx, cx, pied - s * 0.2, s, t, 8);
    if (k.fert && k.e !== "mur") {   // l'engrais travaille : de petites étincelles vertes montent doucement
      ctx.fillStyle = "#c9ff9a";
      for (let j = 0; j < 3; j++) { const u = (t * 0.45 + j / 3) % 1; ctx.globalAlpha = Math.sin(u * Math.PI) * 0.8; etincelle(ctx, cx + Math.sin(t + j * 2.1) * s * 0.18, pied - u * s * 0.5, s * 0.03); }
    }
    ctx.restore();
  }

  /** Le ciel vivant : le paille-en-queue qui plane (derrière le potager). */
  dessinVivant(ctx: CanvasRenderingContext2D) {
    if (this.arcEnCiel > 0) {   // l'arc-en-ciel d'après la pluie : sept bandes douces qui apparaissent puis s'effacent
      const a = Math.min(1, this.arcEnCiel / 2, (10 - this.arcEnCiel) / 1.5) * 0.45, cx = this.L * 0.3, cy = this.H * 0.36, R = Math.min(this.L * 0.5, this.H * 0.4);
      ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.lineWidth = Math.max(3, R * 0.03);
      ["#ff5a5a", "#ff9a3c", "#ffe14a", "#6ccf5c", "#4ab0ff", "#5a6ae0", "#a05ae0"].forEach((c, i) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(cx, cy, R - i * R * 0.034, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); });
      ctx.restore();
    }
    if (!this.oiseau) return;
    const { L, H } = this, o = this.oiseau, ay = o.y + Math.sin(o.t * 1.4) * 8, ail = Math.sin(o.t * 9) * 7, u = Math.min(L, H) * 0.012;
    if (photoPailleEnQueue(ctx, o.x, ay, Math.min(L, H) * 0.19, o.t, this.nuit)) return;
    ctx.save(); ctx.translate(o.x, ay); ctx.strokeStyle = "#e8452e"; ctx.lineWidth = Math.max(1.5, u * 0.22); ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-u * 2, 0); ctx.lineTo(-u * 8, u * 1.4); ctx.moveTo(-u * 2, u * 0.3); ctx.lineTo(-u * 7.5, u * 2.4); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(0, 0, u * 2.4, u * 0.9, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = Math.max(2, u * 0.5); ctx.beginPath(); ctx.moveTo(-u * 0.4, 0); ctx.quadraticCurveTo(-u, -u * 2 - ail, -u * 2.6, -u * 2.6 - ail); ctx.moveTo(u * 0.2, 0); ctx.quadraticCurveTo(u * 0.8, -u * 2 - ail, u * 0.2, -u * 3 - ail); ctx.stroke();
    ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(u * 1.7, -u * 0.2, u * 0.22, 0, 7); ctx.fill(); ctx.restore();
  }

  /** Devant le potager : poussières de lumière, papillons, rafales d'alizé, coccinelle. Tout reste décoratif ou facultatif. */
  dessinAir(ctx: CanvasRenderingContext2D) {
    const { L, H } = this, t = this.t, jour = this.nuit < 0.2 && this.pluie <= 0;
    // poussières de lumière qui montent doucement (pollen), portées par le vent
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (const m of this.motes) {
      const x = (((m.x + t * m.v * (0.4 + this.vent * 2.5) * 0.6) % 1) + 1) % 1 * L, y = (((m.y - t * m.v) % 1) + 1) % 1 * H;
      const a = (0.25 + 0.2 * Math.sin(t * 1.7 + m.ph)) * (this.nuit > 0.2 ? 0.5 : 1);
      ctx.fillStyle = this.nuit > 0.2 ? `rgba(216,255,106,${a})` : `rgba(255,240,170,${a})`; ctx.beginPath(); ctx.arc(x, y, m.r, 0, 7); ctx.fill();
    }
    ctx.restore();
    if (jour) for (const b of this.papillons) {
      const ph = b.ph + t * b.vx * 6, x = L * (((b.ox + Math.sin(ph) * 0.3 + t * 0.01) % 1 + 1) % 1), y = H * (b.oy + 0.05 * Math.sin(ph * 2.3) + 0.12 * Math.sin(ph * 0.7 + 1));
      if (!photoPapillon(ctx, x, y, Math.min(L, H) * 0.017, t + b.ph, Math.floor(b.ph * 7), Math.sin(ph) * 0.3)) papillon(ctx, x, y, Math.min(L, H) * 0.017, t + b.ph, b.c1, b.c2, Math.sin(ph) * 0.3);
    }
    if (this.rafale > 0) {   // l'alizé : quelques traits clairs qui traversent
      ctx.save(); ctx.strokeStyle = `rgba(255,255,255,${0.28 * Math.min(1, this.rafale)})`; ctx.lineWidth = 2; ctx.lineCap = "round";
      for (let i = 0; i < 7; i++) { const u = (t * 1.6 + i * 0.37) % 1, y = this.champ.y + ((i * 0.61) % 1) * this.champ.h, x = -60 + u * (L + 120); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 30, y - 6, x + 70, y); ctx.stroke(); }
      ctx.restore();
    }
    if (jour) {   // abeilles du jardin et coccinelles qui se promènent sur le cadre
      for (const b of this.abeillesA) abeille(ctx, b.x, b.y + Math.sin(t * 9 + b.ph) * 1.5, Math.min(14, Math.max(9, this.champ.s * 0.11)), t + b.ph, b.dir, Math.sin(t * 5 + b.ph) * 0.12);
      const cz = this.champ, W = cz.w + 8, Hh = cz.h + 8, P = 2 * (W + Hh);
      for (let j = 0; j < 2; j++) {
        let d = ((t * (9 + j * 3) + j * P * 0.5) % P + P) % P, px: number, py: number, ang: number;
        if (d < W) { px = cz.x - 4 + d; py = cz.y - 9; ang = Math.PI / 2; } else if ((d -= W) < Hh) { px = cz.x + cz.w + 9; py = cz.y - 4 + d; ang = Math.PI; } else if ((d -= Hh) < W) { px = cz.x + cz.w + 4 - d; py = cz.y + cz.h + 9; ang = -Math.PI / 2; } else { d -= W; px = cz.x - 9; py = cz.y + cz.h + 4 - d; ang = 0; }
        coccinelle(ctx, px, py, 6.5, t, ang, false);
      }
    }
    const m = this.merle;
    if (m) {   // le merle Maurice
      const S = this.tailleMerle(), bat = m.ph === "vol" || m.ph === "fuite";
      if (m.ph === "pique" || m.ph === "pose") { ctx.save(); ctx.strokeStyle = `rgba(255,255,255,${0.35 + 0.35 * Math.sin(t * 7)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(m.x, m.y, S * 0.95, 0, 7); ctx.stroke(); ctx.restore(); }   // un cercle montre où glisser le doigt
      merleMaurice(ctx, m.x, m.y + (bat ? Math.sin(t * 9) * 3 : 0), S, t, { pose: bat ? "vol" : m.ph === "pique" ? "pique" : "sol", dir: m.dir, p: m.pk, peur: m.ph === "fuite" ? 1 : 0 });
    }
    const c = this.cocc;
    if (c) {
      if (c.ph === "attend") { const ring = 0.5 + 0.5 * Math.sin(t * 7); ctx.save(); ctx.strokeStyle = `rgba(255,255,255,${0.4 + ring * 0.5})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(c.x, c.y, 28 + ring * 4, 0, 7); ctx.stroke(); ctx.restore(); }
      coccinelle(ctx, c.x, c.y, Math.min(24, Math.max(14, this.champ.s * 0.2)), t, c.ang, c.ph === "arrive" || c.ph === "part");
    }
  }

  dessiner(ctx: CanvasRenderingContext2D) {
    const { L, H } = this;
    // décor vivant : ciel du jour qui avance, rayons, kaz, flamboyant, cocotiers, champs (potager-dessins.ts)
    const t = this.t;
    dessinDecor(ctx, { L, H, t, nuit: this.nuit, vent: this.vent, couvert: this.pluie > 0 ? 0.75 : this.couvert, soleil: this.soleil });
    this.dessinVivant(ctx);
    // cadre du potager
    const cz = this.champ;
    ctx.fillStyle = "rgba(0,0,0,0.25)"; arrondi(ctx, cz.x - 7, cz.y - 5, cz.w + 20, cz.h + 20, 16); ctx.fill();
    const bois = ctx.createLinearGradient(0, cz.y - 10, 0, cz.y + cz.h + 10); bois.addColorStop(0, "#9a6a34"); bois.addColorStop(1, "#5e3c1c");
    ctx.fillStyle = bois; arrondi(ctx, cz.x - 10, cz.y - 10, cz.w + 20, cz.h + 20, 16); ctx.fill();
    ctx.save(); arrondi(ctx, cz.x - 10, cz.y - 10, cz.w + 20, cz.h + 20, 16); ctx.clip(); photoBois(ctx, cz.x - 10, cz.y - 10, cz.w + 20, cz.h + 20); ctx.restore();
    ctx.strokeStyle = "#d6aa6c"; ctx.lineWidth = 3; arrondi(ctx, cz.x - 10, cz.y - 10, cz.w + 20, cz.h + 20, 16); ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 2; arrondi(ctx, cz.x - 4, cz.y - 4, cz.w + 8, cz.h + 8, 10); ctx.stroke();
    ctx.fillStyle = "rgba(255,230,180,0.55)";
    for (const [px, py] of [[cz.x - 5, cz.y - 5], [cz.x + cz.w + 5, cz.y - 5], [cz.x - 5, cz.y + cz.h + 5], [cz.x + cz.w + 5, cz.y + cz.h + 5]]) { ctx.beginPath(); ctx.arc(px, py, 2, 0, 7); ctx.fill(); }
    this.cases.forEach((k, i) => this.dessinCase(ctx, k, this.caseZone(i), i));
    if (this.epouv >= 0 && this.epouv < this.cases.length) this.dessinEpouvantail(ctx, this.caseZone(this.epouv));
    for (const v of this.vers) verDeTerre(ctx, v.x, v.y, this.champ.s, this.t + v.sens, Math.min(1, v.t / 0.6, (v.vie - v.t) / 0.6), v.sens);
    // la terre, les feuilles et les brins qui tombent vers le bas
    if (!this.tri && !this.emb) { this.dessinMiettes(ctx); this.dessinAir(ctx); }
    // plantes amies : un petit cœur vert entre deux légumes différents voisins
    {
      const vivant = (k: Case | undefined) => !!k && (k.e === "graine" || k.e === "pousse" || k.e === "mur");
      for (let i = 0; i < this.cases.length; i++) {
        const k = this.cases[i], z = this.caseZone(i); if (!vivant(k)) continue;
        const dr = i % this.cols < this.cols - 1 ? this.cases[i + 1] : undefined, bs = this.cases[i + this.cols];
        const coeur = (px: number, py: number, ph: number) => { ctx.save(); ctx.fillStyle = "#fff"; ctx.globalAlpha = 0.6 + 0.3 * Math.sin(t * 3 + ph); emoji(ctx, "💚", px, py, Math.min(16, z.w * 0.24)); ctx.restore(); };
        if (vivant(dr) && dr!.crop !== k.crop) coeur(z.x + z.w + this.champ.gap / 2, z.y + z.w / 2, i);
        if (vivant(bs) && bs!.crop !== k.crop) coeur(z.x + z.w / 2, z.y + z.w + this.champ.gap / 2, i + 1);
      }
    }
    // rythme des gestes : un filet doré sur le haut du cadre, qui se vide tout seul
    if (this.chaine >= 2 && this.chaineT > 0) {
      const w = cz.w * (this.chaineT / 2.4), gr = ctx.createLinearGradient(cz.x, 0, cz.x + cz.w, 0); gr.addColorStop(0, "#ffe066"); gr.addColorStop(1, "#ff9a3c");
      ctx.fillStyle = gr; arrondi(ctx, cz.x, cz.y - 8, Math.max(4, w), 4, 2); ctx.fill();
    }
    // abeille
    if (this.abeille) {
      const b = this.abeille; ctx.save(); ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 8); ctx.strokeStyle = "#fff6b0"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x, b.y, 24 + Math.sin(t * 5) * 2, 0, 7); ctx.stroke(); ctx.restore();
      abeille(ctx, b.x, b.y, 17, t, b.dir, Math.sin(t * 9) * 0.12);
    }
    // la récolte : le légume sort de terre entier, se balance un instant, puis saute dans le panier (jamais de fruit tranché)
    for (const c of this.coupes) {
      const s2 = this.champ.s, T = c.t, cu = CULTURES[c.crop], to = this.slots[c.crop] || { x: this.ticket.x + 40, y: this.ticket.y + 15 };
      const sort = Math.min(1, T / 0.3), es = 1 - Math.pow(1 - sort, 3), fly = T < 0.32 ? 0 : Math.min(1, (T - 0.32) / 0.53), ef = fly * fly * (3 - 2 * fly);
      const bx = c.x, by = c.y - s2 * 0.3 * es, size = s2 * (0.4 + 0.24 * es) * (1 - ef) + 24 * ef;
      const x = bx + (to.x - bx) * ef, y = by + (to.y - by) * ef - Math.sin(ef * Math.PI) * 34;
      ctx.save(); ctx.shadowColor = "rgba(40,20,0,0.35)"; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3; dessinLegume(ctx, cu, x, y, size, Math.sin(T * 16) * 0.16 * (1 - ef) + c.ang * 0.3 * ef); ctx.restore();
    }
    // ondes des gestes
    for (const r of this.ripples) { ctx.strokeStyle = `rgba(${r.c},${0.35 * (1 - r.t / 0.5)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(r.x, r.y, 8 + r.t * 44, 0, 7); ctx.stroke(); }
    // bon de commande du marché
    {
      const tz = this.ticket, gap = 10, items = this.commande.map((o) => { const st = this.stock.filter((x) => x.crop === o.crop).length; return { o, txt: `${Math.min(o.fait, o.n)}/${o.n}${st ? ` +${st}` : ""}` }; });
      const vend = this.stock.length > 0, pul = vend ? 0.5 + 0.5 * Math.sin(this.t * 8) : 0;
      ctx.font = "800 15px Nunito, system-ui, sans-serif";
      const lib = vend ? `Vendre ×${this.stock.length}` : "Marché";
      const mesure = (f: number) => { ctx.font = `800 ${15 * f}px Nunito, system-ui, sans-serif`; const lw = Math.max(78 * f, ctx.measureText(lib).width + 22 * f); const w = items.map((it) => (26 + (it.o.fait >= it.o.n ? 18 : 0)) * f + ctx.measureText(it.txt).width); return { lw, w, t: w.reduce((a, b) => a + b, 0) + gap * f * (items.length - 1) + lw + 14 * f }; };
      let fac = 1, m = mesure(1);
      if (m.t > tz.w) { fac = Math.max(0.6, tz.w / m.t); m = mesure(fac); }   // beaucoup de légumes à la fois : le bon de commande rétrécit pour tout montrer
      const labW = m.lw, ws = m.w, tot = m.t;
      const x0 = tz.x + (this.memeLigne ? 0 : Math.max(0, (tz.w - tot) / 2));
      this.ticketBox = { x: x0, y: tz.y, w: Math.min(tot, tz.w), h: tz.h };
      ctx.fillStyle = vend ? melange("#fff0b0", "#ffc94a", pul) : "rgba(255,246,214,0.92)"; arrondi(ctx, x0, tz.y, Math.min(tot, tz.w), tz.h, 12); ctx.fill();
      ctx.strokeStyle = "#c9a064"; ctx.lineWidth = 2; arrondi(ctx, x0, tz.y, Math.min(tot, tz.w), tz.h, 12); ctx.stroke();
      if (this.ticketPulse > 0) { ctx.save(); ctx.strokeStyle = `rgba(255,214,80,${this.ticketPulse / 0.45})`; ctx.lineWidth = 4; arrondi(ctx, x0 - 2, tz.y - 2, Math.min(tot, tz.w) + 4, tz.h + 4, 14); ctx.stroke(); ctx.restore(); }
      ctx.fillStyle = "#6b4a2c"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(lib, x0 + 10, tz.y + tz.h / 2 + 1);
      let xx = x0 + labW;
      items.forEach((it, i) => {
        const cu = CULTURES[it.o.crop], ok = it.o.fait >= it.o.n;
        this.slots[it.o.crop] = { x: xx + 11 * fac, y: tz.y + tz.h / 2 };
        dessinLegume(ctx, cu, xx + 11 * fac, tz.y + tz.h / 2, 24 * fac);
        ctx.fillStyle = ok ? "#2f8a3a" : "#3a2412"; ctx.textAlign = "left"; ctx.fillText(it.txt + (ok ? " ✓" : ""), xx + 26 * fac, tz.y + tz.h / 2 + 1);
        xx += ws[i] + gap * fac;
      });
    }
    // puces de graines
    for (const p of this.puces) {
      const cu = CULTURES[p.i], sel = p.i === this.graineSel;
      ctx.fillStyle = sel ? "rgba(255,240,170,0.97)" : "rgba(255,255,255,0.75)"; arrondi(ctx, p.z.x, p.z.y, p.z.w, p.z.h, 12); ctx.fill();
      if (sel) { ctx.strokeStyle = this.outil === "semer" ? "#e8932a" : "#7a9a4a"; ctx.lineWidth = 3; arrondi(ctx, p.z.x, p.z.y, p.z.w, p.z.h, 12); ctx.stroke(); }
      dessinLegume(ctx, cu, p.z.x + p.z.w / 2, p.z.y + p.z.h / 2, Math.min(p.z.w, p.z.h) * 0.78);
    }
    // letchi précieux
    if (this.precieux) {
      const p = this.precieux, img = this.c.img("letchi");
      const sc = 1 + Math.sin(this.t * 6) * 0.08; ctx.save(); ctx.translate(p.x, p.y - Math.abs(Math.sin(this.t * 3)) * 6); ctx.scale(sc, sc);
      ctx.shadowColor = "rgba(255,90,150,0.95)"; ctx.shadowBlur = 20;
      if (img) ctx.drawImage(img, -26, -26, 52, 52); else emoji(ctx, "🍒", 0, 0, 44);
      ctx.restore();
    }
    // boutons des outils
    const aide = this.inactif > DELAI_AIDE && !this.fini ? this.cibleAide() : null;
    const sug = aide?.outil ?? (this.pb ? null : this.conseil());
    this.outils.forEach((id, k) => {
      const z = this.boutons[k], sel = id === this.outil, pulse = sug === id && !sel ? 0.5 + 0.5 * Math.sin(this.t * 6) : 0;
      if (sel) { ctx.save(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 4; ctx.shadowColor = "#ffe066"; ctx.shadowBlur = 12; arrondi(ctx, z.x - 2, z.y - 2, z.w + 4, z.h + 4, Math.min(20, z.h / 2 + 2)); ctx.stroke(); ctx.restore(); }
      if (pulse) { ctx.save(); ctx.strokeStyle = `rgba(255,255,255,${0.4 + pulse * 0.5})`; ctx.lineWidth = 3; arrondi(ctx, z.x - 2, z.y - 2, z.w + 4, z.h + 4, Math.min(20, z.h / 2 + 2)); ctx.stroke(); ctx.restore(); }
      const large = id === "arroser" && this.large > 0;
      if (large) { ctx.save(); const p = 0.5 + 0.5 * Math.sin(this.t * 7); ctx.strokeStyle = `rgba(90,200,255,${0.55 + p * 0.4})`; ctx.lineWidth = 4; ctx.shadowColor = "#6ad0ff"; ctx.shadowBlur = 14; arrondi(ctx, z.x - 2, z.y - 2, z.w + 4, z.h + 4, Math.min(20, z.h / 2 + 2)); ctx.stroke(); ctx.restore(); }
      const fondB = sel ? "#ffd65a" : large ? "#dff4ff" : "#f4ead0", nomB = OUTILS.find((o) => o.id === id)!.nom.replace(/^\S+ /, "");
      if (!boutonOutil(ctx, z, id, large ? "Large" : nomB, { fond: fondB, appui: sel ? this.appui * 3 : 0 })) bouton(ctx, z, large ? "💧 Large ✨" : OUTILS.find((o) => o.id === id)!.nom, { fond: sel ? "#ffd65a" : large ? "#dff4ff" : "#f4ead0", taille: 15, appui: sel ? this.appui * 3 : 0 });
    });
    // iakwfx : après 0,9 s sans geste, une main montre exactement quoi faire
    if (aide) {
      const bob = Math.abs(Math.sin(this.t * 5)) * 10, ring = 0.5 + 0.5 * Math.sin(this.t * 7);
      if (aide.vendre) {
        const b = this.ticketBox; ctx.save(); ctx.strokeStyle = `rgba(255,224,102,${0.5 + ring * 0.5})`; ctx.lineWidth = 4; arrondi(ctx, b.x - 3, b.y - 3, b.w + 6, b.h + 6, 14); ctx.stroke(); ctx.fillStyle = "#fff"; emoji(ctx, "👆", b.x + b.w / 2, b.y + b.h + 16 + bob, 30); ctx.restore();
      } else if (aide.i !== undefined) {
        const z = this.caseZone(aide.i); ctx.save(); ctx.strokeStyle = `rgba(255,255,255,${0.45 + ring * 0.5})`; ctx.lineWidth = 4; arrondi(ctx, z.x + 2, z.y + 2, z.w - 4, z.h - 4, z.w * 0.14); ctx.stroke();
        const pa = this.pointAide(aide.i, aide.outil, z);
        ctx.fillStyle = "#fff"; ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 6; emoji(ctx, "👆", pa.x, pa.y + (pa.balaye ? 6 : bob), Math.min(34, z.w * 0.4)); ctx.restore();
      }
    }
    // message : dans sa propre zone, jamais sur le potager
    if (this.msgT > 0 && this.msg) {
      const zz = this.zoneMsg, rg = this.qBtn.w ? 50 : 0, z = { x: zz.x, y: zz.y, w: zz.w - rg, h: zz.h }, a = Math.min(1, this.msgT), w = Math.min(z.w, 560);
      ctx.save(); ctx.globalAlpha = a; ctx.font = "800 14px Nunito, system-ui, sans-serif";
      const lignes = this.coupe(ctx, this.msg, w - 24).slice(0, 2), hh = Math.min(z.h, lignes.length * 18 + 10), yy = z.y + (z.h - hh) / 2;
      ctx.fillStyle = "rgba(40,24,10,0.85)"; arrondi(ctx, z.x + (z.w - w) / 2, yy, w, hh, 12); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      lignes.forEach((l, i) => ctx.fillText(l, z.x + z.w / 2, yy + 5 + 9 + i * 18));
      ctx.restore();
    }
    this.dessinStatut(ctx);
    // le pinceau : un cercle montre la largeur qui nettoie sous le doigt
    if (this.glisse && this.doigt && (this.outil === "herbes" || this.outil === "gratter")) {
      ctx.save(); ctx.strokeStyle = "rgba(255,255,255,0.45)"; ctx.setLineDash([5, 5]); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(this.doigt.x, this.doigt.y, this.rayon(this.outil), 0, 7); ctx.stroke(); ctx.restore();
    }
    // l'outil de la case apparaît quand on passe dessus
    if (this.survolT > 0 && this.survol >= 0 && this.survol < this.cases.length) {
      const nd = this.outilPour(this.cases[this.survol]);
      if (nd) {
        const z = this.caseZone(this.survol), sz = Math.min(38, z.w * 0.42), bob = Math.sin(this.t * 6) * 3, sw = this.glisse ? Math.sin(this.t * 14) * 0.3 : 0;
        ctx.save(); ctx.globalAlpha = Math.min(1, this.survolT * 3) * 0.95; ctx.translate(z.x + z.w / 2, z.y + z.h * 0.2 + bob);
        ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.beginPath(); ctx.arc(0, 0, sz * 0.7, 0, 7); ctx.fill();
        ctx.rotate(sw); ctx.fillStyle = "#fff"; if (!photoOutil(ctx, nd, 0, 0, sz * 1.25)) emoji(ctx, OUTILS.find((o) => o.id === nd)!.nom.split(" ")[0], 0, 0, sz); ctx.restore();
      }
    }
    if (this.stock.some((x) => x.f > 0) && !this.tri && !this.emb) { const b = this.ticketBox; ctx.save(); ctx.fillStyle = "#fff"; emoji(ctx, "✂️", b.x + b.w - 4, b.y - 2, 22); ctx.restore(); }
    if (this.tri) this.dessinTri(ctx);
    if (this.emb) this.dessinEmb(ctx);
    if (this.tri || this.emb) this.dessinMiettes(ctx);
    if (this.pluie > 0) { ctx.fillStyle = "rgba(60,90,130,0.08)"; ctx.fillRect(0, 0, L, H); }
    if (this.cyclone && this.cyclone.ph !== "fin") {   // le ciel prend la couleur de l'alerte : jaune, orange, rouge
      const ph = this.cyclone.ph, p = 0.5 + 0.5 * Math.sin(this.t * (ph === "rouge" ? 6 : 3));
      ctx.fillStyle = ph === "pre" ? `rgba(255,214,60,${0.05 + 0.03 * p})` : ph === "orange" ? `rgba(255,140,30,${0.08 + 0.04 * p})` : `rgba(200,30,30,${0.1 + 0.06 * p})`; ctx.fillRect(0, 0, L, H);
      const reste = ph === "pre" ? 16 - this.cyclone.t : ph === "orange" ? 14 - this.cyclone.t : 7 - this.cyclone.t, tot = ph === "pre" ? 16 : ph === "orange" ? 14 : 7;
      ctx.fillStyle = ph === "pre" ? "#ffd23f" : ph === "orange" ? "#ff8a2a" : "#e03030"; ctx.fillRect(0, 0, L * Math.max(0, reste / tot), 5);   // un fil qui se vide : le temps avant le niveau suivant
    }
    if (this.carte) this.dessinCarte(ctx);
    if (this.t < 1.6) { ctx.save(); ctx.globalAlpha = Math.min(1, 1.6 - this.t); texteContour(ctx, `Niveau ${this.niveau}`, L / 2, H * 0.22, Math.min(30, L / 12), "#fff"); ctx.restore(); }
  }
  /** La cajette : une petite caisse en bois à remplir, un légume glissé dans chaque case. */
  dessinEmb(ctx: CanvasRenderingContext2D) {
    const e = this.emb!, g = this.embGeo(), { P, crate, slots, home, sz } = g, t = this.t, cx = P.x + P.w / 2;
    ctx.save();
    ctx.fillStyle = "rgba(34,22,10,0.97)"; arrondi(ctx, P.x, P.y, P.w, P.h, 18); ctx.fill();
    ctx.font = "800 14px Nunito, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#ffeccf";
    ctx.fillText("Range les légumes dans la cajette", cx, P.y + 30);
    const plein = e.pause > 0, haut = plein ? Math.sin((0.8 - e.pause) / 0.8 * Math.PI) * 10 : 0;
    ctx.translate(0, -haut);
    const bois = ctx.createLinearGradient(0, crate.y, 0, crate.y + crate.h); bois.addColorStop(0, "#d6a566"); bois.addColorStop(1, "#a8743a");
    ctx.fillStyle = bois; arrondi(ctx, crate.x, crate.y, crate.w, crate.h, 12); ctx.fill();
    ctx.strokeStyle = "#6b4520"; ctx.lineWidth = 3; arrondi(ctx, crate.x, crate.y, crate.w, crate.h, 12); ctx.stroke();
    ctx.strokeStyle = "rgba(90,54,20,0.4)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(crate.x + 8, crate.y + 14); ctx.lineTo(crate.x + crate.w - 8, crate.y + 14); ctx.stroke();
    slots.forEach((z, i) => {
      ctx.fillStyle = "rgba(60,34,10,0.55)"; arrondi(ctx, z.x, z.y, z.w, z.h, 10); ctx.fill();
      if (!e.place[i] && !plein) { ctx.strokeStyle = `rgba(255,236,170,${0.35 + 0.25 * Math.sin(t * 4 + i)})`; ctx.setLineDash([5, 5]); ctx.lineWidth = 2; arrondi(ctx, z.x + 2, z.y + 2, z.w - 4, z.h - 4, 8); ctx.stroke(); ctx.setLineDash([]); }
      const it = e.place[i]; if (it) { ctx.fillStyle = "#fff"; dessinLegume(ctx, CULTURES[it.crop], z.x + z.w / 2, z.y + z.h / 2, Math.min(z.w, z.h) * 1.05); }
    });
    ctx.restore();
    // les légumes à ranger
    e.items.forEach((it, i) => {
      if (e.place.includes(it)) return; const d = e.drag && e.drag.it === it ? e.drag : null, h = home(i);
      const x = d ? d.x : h.x, y = d ? d.y - 18 : h.y + Math.sin(t * 3 + i) * 2;
      ctx.save(); ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.ellipse(x, h.y + sz * 0.45, sz * 0.4, sz * 0.12, 0, 0, 7); ctx.fill();
      if (d) { ctx.shadowColor = "rgba(255,240,150,0.9)"; ctx.shadowBlur = 16; }
      dessinLegume(ctx, CULTURES[it.crop], x, y, sz * (d ? 1.25 : 1.1)); ctx.restore();
    });
    // la main d'aide : montre le premier légume qui glisse vers une case libre
    if (this.inactif > DELAI_AIDE && !plein && !e.drag) {
      const i = e.items.findIndex((x) => !e.place.includes(x)), s = e.place.findIndex((v) => !v);
      if (i >= 0 && s >= 0) { const h = home(i), z = slots[s], u = (t * 0.9) % 1, k = u * u * (3 - 2 * u); ctx.save(); ctx.fillStyle = "#fff"; ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 6; emoji(ctx, "👆", h.x + (z.x + z.w / 2 - h.x) * k, h.y + (z.y + z.h / 2 - h.y) * k + 14, 32); ctx.restore(); }
    }
    const rz = { x: cx - 70, y: P.y + P.h - 44, w: 140, h: 34 }; e.retour = rz;
    bouton(ctx, rz, "↩ Jardin", { fond: "#f4ead0", taille: 15, appui: 0 });
  }

  /** L'établi du tri : un légume à la fois, ses feuilles abîmées sont jaunes et tachées ; les saines restent vertes. */
  dessinTri(ctx: CanvasRenderingContext2D) {
    const tr = this.tri!, g = this.triGeo(), { P, S, cx, base } = g, cu = CULTURES[tr.it.crop], t = this.t;
    ctx.save();
    ctx.fillStyle = "rgba(34,22,10,0.97)"; arrondi(ctx, P.x, P.y, P.w, P.h, 18); ctx.fill();
    const pl = ctx.createLinearGradient(0, base.y, 0, P.y + P.h); pl.addColorStop(0, "#c9985a"); pl.addColorStop(1, "#9a6a35");
    ctx.fillStyle = pl; arrondi(ctx, P.x + P.w * 0.08, base.y + S * 0.06, P.w * 0.84, Math.max(30, P.y + P.h - 52 - base.y - S * 0.06), 16); ctx.fill();
    ctx.strokeStyle = "rgba(60,36,12,0.35)"; ctx.lineWidth = 2;
    for (let l = 1; l < 4; l++) { const yy = base.y + S * 0.06 + l * (Math.max(30, P.y + P.h - 52 - base.y - S * 0.06) / 4); ctx.beginPath(); ctx.moveTo(P.x + P.w * 0.1, yy); ctx.lineTo(P.x + P.w * 0.9, yy); ctx.stroke(); }
    // les légumes qui attendent
    const att = this.stock.filter((x) => x.f > 0 || x === tr.it), ic = Math.min(30, (P.w - 40) / Math.max(1, att.length)), x0 = cx - (att.length * ic) / 2;
    att.forEach((x, i) => { ctx.save(); ctx.globalAlpha = x === tr.it ? 1 : 0.55; ctx.fillStyle = "#fff"; dessinLegume(ctx, CULTURES[x.crop], x0 + (i + 0.5) * ic, P.y + 22, ic); ctx.restore(); });
    ctx.font = "800 14px Nunito, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#ffeccf";
    ctx.fillText("Coupe les feuilles abîmées", cx, P.y + 48);
    const fini = tr.pause > 0, pulse = fini ? 1 + 0.08 * Math.sin((0.55 - tr.pause) * 14) : 1;
    // feuilles
    for (const f of tr.feuilles) {
      const c = this.triCentre(f, g), tc = f.coupe >= 0 ? t - f.coupe : -1;
      if (tc > 0.7) continue;
      ctx.save();
      if (tc >= 0) { ctx.globalAlpha = 1 - tc / 0.7; ctx.translate(Math.cos(f.a) * tc * S * 0.25, tc * tc * S * 2.2); ctx.translate(c.x, c.y); ctx.rotate(tc * 2.4 * (Math.cos(f.a) < 0 ? -1 : 1)); ctx.translate(-c.x, -c.y); }
      ctx.strokeStyle = f.mal ? "#8a6a2a" : "#2f6f2e"; ctx.lineWidth = Math.max(2, S * 0.03); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(c.x, c.y); ctx.stroke();
      ctx.translate(c.x, c.y); ctx.rotate(f.a + (f.mal ? 0.2 : 0));
      ctx.fillStyle = f.mal ? "#c8b03c" : "#3e9a38"; ctx.beginPath(); ctx.ellipse(S * 0.1, 0, S * 0.19, S * 0.08, 0, 0, 7); ctx.fill();
      ctx.fillStyle = f.mal ? "rgba(255,255,200,0.15)" : "rgba(190,255,150,0.3)"; ctx.beginPath(); ctx.ellipse(S * 0.1, -S * 0.02, S * 0.15, S * 0.04, 0, 0, 7); ctx.fill();
      if (f.mal) { ctx.fillStyle = "rgba(110,60,20,0.75)"; for (const [dx, dy, r] of [[0.02, 0.02, 0.025], [0.14, -0.02, 0.03], [0.2, 0.03, 0.02]]) { ctx.beginPath(); ctx.arc(S * dx, S * dy, S * r, 0, 7); ctx.fill(); } }
      ctx.restore();
    }
    // le légume
    ctx.save(); ctx.translate(base.x, base.y + S * 0.2); ctx.scale(pulse, pulse);
    if (fini) { ctx.shadowColor = "rgba(255,240,130,0.95)"; ctx.shadowBlur = 24; }
    dessinLegume(ctx, cu, 0, 0, S * 0.62); ctx.restore();
    // la trace de la lame et les ciseaux sous le doigt
    tr.trace = tr.trace.filter((q) => t - q.t < 0.25);
    if (tr.trace.length > 1) { ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineCap = "round"; for (let i = 1; i < tr.trace.length; i++) { ctx.globalAlpha = Math.max(0, 1 - (t - tr.trace[i].t) / 0.25); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(tr.trace[i - 1].x, tr.trace[i - 1].y); ctx.lineTo(tr.trace[i].x, tr.trace[i].y); ctx.stroke(); } ctx.globalAlpha = 1; }
    if (this.glisse && this.doigt) { ctx.fillStyle = "#fff"; emoji(ctx, "✂️", this.doigt.x + 6, this.doigt.y - 24, 30); }
    // la main d'aide
    if (this.inactif > DELAI_AIDE && !fini) { const f = tr.feuilles.find((u) => u.mal && u.coupe < 0); if (f) { const c = this.triCentre(f, g); ctx.fillStyle = "#fff"; ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 6; emoji(ctx, "👆", c.x + Math.sin(t * 5) * S * 0.12, c.y + 14, 32); } }
    ctx.restore();
    // bouton de retour
    const rz = { x: cx - 70, y: P.y + P.h - 44, w: 140, h: 34 }; tr.retour = rz;
    bouton(ctx, rz, "↩ Jardin", { fond: "#f4ead0", taille: 15, appui: 0 });
  }

  coupe(ctx: CanvasRenderingContext2D, t: string, maxW: number) {
    const l: string[] = []; let cur = "";
    for (const m of t.split(" ")) { const e = cur ? cur + " " + m : m; if (cur && ctx.measureText(e).width > maxW) { l.push(cur); cur = m; } else cur = e; }
    if (cur) l.push(cur); return l;
  }
}

const GROUPES = [
  { nom: "Premières graines", emoji: "🌱", debut: 1, fin: 10 },
  { nom: "Le carré qui grandit", emoji: "🥕", debut: 11, fin: 20 },
  { nom: "Le jardin créole", emoji: "🌶️", debut: 21, fin: 30 },
  { nom: "Le grand potager", emoji: "🍍", debut: 31, fin: 45 },
  { nom: "Le marché du samedi", emoji: "🧺", debut: 46, fin: 60 },
  { nom: "Le jardin des gramoun", emoji: "🏡", debut: 61, fin: 80 },
  { nom: "Maître jardinier", emoji: "🏅", debut: 81, fin: 100 },
  { nom: "Les saisons du jardin", emoji: "📅", debut: 101, fin: 125 },
  { nom: "Gardien du jardin péi", emoji: "🌺", debut: 126, fin: 150 },
];

const def: DefJeu = {
  id: "potager-pei",
  bandeau: true,
  titre: "Mon potager péi",
  accroche: "Désherbe, gratte, troue, sème, rebouche, arrose et récolte les légumes de La Réunion.",
  regles: ["Glisse le doigt pour arracher toutes les herbes et gratter toute la terre.", "Tapote pour creuser, sème, glisse la terre pour reboucher, arrose. L'engrais fait pousser plus vite.", "Récolte, coupe les feuilles abîmées, puis vends au marché."],
  modes: {
    trankil: ["Choisis un outil, puis glisse ou tapote sur les cases.", "Un outil brille pour t'aider à trouver la suite.", "Pas de temps limité : prends ton temps."],
    probleme: ["Glisse sur toute la case, tapote pour creuser, sème, arrose.", "Le soleil sèche vite la terre et les herbes reviennent.", "Termine la commande avant la fin du temps."],
  },
  credits: "Montagnes vues de l'Entre-Deux. Relief : Terrain Tiles (Mapzen), données SRTM et GMTED2010 de l'U.S. Geological Survey, ETOPO1 de la NOAA.",
  themeFx: "flore",
  iakwfx: true,
  echoToucher: true,
  niveaux: 150,
  groupes: GROUPES,
  theme: THEMES.jardin,
  images: { letchi: "/visuels/letchi-precieux.webp" },
  creer: (c, n) => new Potager(c, n),
  progression: P.progression,
};
export default def;
