// Les pièces de la Case Bleue : 11 pièces écrites à la main, puis 39 pièces générées avec de vrais faits péi,
// et la pièce mystère du jour (niveau 51). Chaque pièce a un décor, trois indices, un letchi caché,
// et parfois un objet à ramasser (clé, outil) pour ouvrir un objet fermé.
import D from "../serie2/donnees";

export type Objet = { x: number; y: number; t: number; img?: string; emoji?: string; nom: string; indice: string; note?: string; leurre?: boolean };
export type Cle = { nom: string; emoji: string; x: number; y: number; prise: string; ferme: string; ouvre: string; verrou: number };
export type Salle = {
  titre: string; texte: string; question: string; code: string; aide: string; bravo: string;
  decor: string; objets: Objet[]; letchi: [number, number]; cle?: Cle; leurres: Objet[];
  savoir: { titre: string; texte: string }; chapitre: string; defi?: boolean;
};

export const NB_SALLES = 50;
export const NIVEAU_DEFI = 51;

/** Petit mémo écrit sous chaque objet fouillé (il rappelle l'indice sans donner la réponse). */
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
const DECORS_ORIGINE = ["portail", "cour", "varangue", "salle", "cuisine", "chambre", "chambre", "boucan", "salle", "grenier", "nuit"];
const LETCHIS: [number, number][] = [
  [1330, 1010], [110, 1180], [1330, 1280], [110, 1020], [1320, 1180], [1330, 1330], [120, 1330], [1330, 1010], [500, 1010], [1330, 1180], [1330, 1290],
];
/** Objets à ramasser des pièces écrites à la main (le verrou est l'indice de la pièce qui reste fermé). */
const CLES_ORIGINE: Record<number, Cle> = {
  3: { nom: "Une petite clé", emoji: "🗝️", x: 1310, y: 1180, verrou: 2, prise: "Une petite clé en laiton ! Elle va peut-être ouvrir quelque chose.", ferme: "Le guéridon a un petit tiroir fermé à clé. Cherche une clé dans la pièce.", ouvre: "Clic ! Le tiroir du guéridon s'ouvre." },
  5: { nom: "Une clé au clou", emoji: "🗝️", x: 110, y: 1150, verrou: 1, prise: "Une clé accrochée à un clou ! Elle ouvre sûrement l'armoire.", ferme: "L'armoire est fermée à clé. Cherche une clé dans la pièce.", ouvre: "Clic ! L'armoire s'ouvre en grinçant." },
  9: { nom: "Des ciseaux", emoji: "✂️", x: 110, y: 1200, verrou: 1, prise: "Des ciseaux de couturière ! Ils couperont une ficelle.", ferme: "Le ballot est ficelé très serré. Il faut de quoi couper.", ouvre: "Snip ! La ficelle tombe et le ballot s'ouvre." },
};
const fixeLeurres = (lx: number): Objet[] => [
  { x: lx > 700 ? 120 : 1310, y: 1050, t: 150, emoji: "🕸️", nom: "Une toile d'araignée", indice: "Rien ici, juste de la poussière. Continue de chercher.", leurre: true },
  { x: 1000, y: 1330, t: 130, emoji: "🐜", nom: "Une file de fourmis", indice: "Elles vont chercher du sucre. Pas d'indice ici.", leurre: true },
];

function salleOrigine(i: number): Salle {
  const p = D.escape[i];
  const rec = D.recettes[i % D.recettes.length];
  const objets = (p.objets as unknown as Objet[]).map((o, j) => ({ ...o, note: NOTES[i][j] }));
  return {
    titre: p.titre, texte: p.texte, question: p.question, code: p.code, aide: p.aide, bravo: p.bravo,
    decor: DECORS_ORIGINE[i], objets, letchi: LETCHIS[i], cle: CLES_ORIGINE[i], leurres: fixeLeurres(LETCHIS[i][0]),
    savoir: { titre: `Cahier de Gramoun Zélie : ${rec.nom} (${rec.fr})`, texte: `Avec : ${rec.bons.join(", ")}.\n${rec.conseil}` },
    chapitre: "La Case Bleue",
  };
}

// ---------------------------------------------------------------------------------------------
// Pièces générées
// ---------------------------------------------------------------------------------------------
type Piece = { lab: string; q: string; a: string; aide: string; info: string };
type Fait = { lab: string; q: string; a: string; info: string };

/** Faits vérifiés (réponse en chiffres). */
const FAITS: Fait[] = [
  { lab: "cirques de La Réunion", q: "compte les cirques de La Réunion (Cilaos, Salazie, Mafate…)", a: "3", info: "La Réunion compte trois cirques : Cilaos, Salazie et Mafate." },
  { lab: "jours d'une semaine", q: "combien de jours dans une semaine ?", a: "7", info: "Une semaine compte sept jours, du lundi au dimanche." },
  { lab: "pattes d'un cabri", q: "combien de pattes a un cabri ?", a: "4", info: "Le cabri est le nom créole de la chèvre." },
  { lab: "pattes d'une poule", q: "combien de pattes a une poule ?", a: "2", info: "La poule picore dans la cour de toutes les kaz lontan." },
  { lab: "doigts d'une main", q: "combien de doigts sur une main ?", a: "5", info: "Une main compte cinq doigts, pouce compris." },
  { lab: "communes de l'île", q: "combien de communes compte La Réunion ?", a: "24", info: "La Réunion compte 24 communes, de Saint-Denis à Saint-Philippe." },
  { lab: "1946 : 2 derniers chiffres", q: "en quelle année La Réunion est-elle devenue un département français ? Garde les deux derniers chiffres (19..)", a: "46", info: "En 1946, La Réunion est devenue un département français." },
  { lab: "1848 : 2 derniers chiffres", q: "en quelle année l'esclavage a-t-il été aboli à La Réunion ? Garde les deux derniers chiffres (18..)", a: "48", info: "L'esclavage a été aboli à La Réunion le 20 décembre 1848." },
  { lab: "Piton des Neiges : 2 premiers chiffres", q: "le Piton des Neiges mesure 3 070 mètres. Garde les deux premiers chiffres", a: "30", info: "Le Piton des Neiges, à 3 070 mètres, est le point culminant de l'île." },
  { lab: "Piton de la Fournaise : 2 premiers chiffres", q: "le Piton de la Fournaise mesure 2 632 mètres. Garde les deux premiers chiffres", a: "26", info: "Le Piton de la Fournaise, à 2 632 mètres, est l'un des volcans les plus actifs du monde." },
  { lab: "saisons de l'île", q: "combien de saisons à La Réunion : l'été austral et l'hiver austral ?", a: "2", info: "À La Réunion, on parle de deux saisons : l'été austral, chaud et pluvieux, et l'hiver austral, plus frais et sec." },
  { lab: "couleurs de l'arc-en-ciel", q: "combien de couleurs dans l'arc-en-ciel ?", a: "7", info: "L'arc-en-ciel a sept couleurs, comme le collier de la sirandane de Gramoun." },
  { lab: "brins du paille-en-queue", q: "combien de longs brins le paille-en-queue porte-t-il à la queue ?", a: "2", info: "Le paille-en-queue porte deux longs brins à la queue : c'est l'oiseau emblème de l'île." },
  { lab: "lettres de « Kwélafé »", q: "combien de lettres dans le mot « Kwélafé » ?", a: "7", info: "Kwélafé est le nom de l'oiseau mascotte de Kwélafé Production." },
  { lab: "lettres de « Réunion »", q: "combien de lettres dans le mot « Réunion » ?", a: "7", info: "L'île s'est d'abord appelée Bourbon avant de devenir La Réunion." },
  { lab: "mois d'une année", q: "combien de mois dans une année ?", a: "12", info: "Une année compte douze mois, de janvier à décembre." },
  { lab: "heures d'un jour", q: "combien d'heures dans une journée ?", a: "24", info: "Une journée compte 24 heures." },
  { lab: "côtés d'un samoussa", q: "combien de côtés a un samoussa triangulaire ?", a: "3", info: "Le samoussa est un triangle croustillant, souvent farci au poulet ou aux légumes." },
  { lab: "pattes d'une araignée", q: "combien de pattes a une zarényé (araignée) ?", a: "8", info: "Une araignée a huit pattes, comme celle de la sirandane qui fait un pont." },
  { lab: "jours du week-end", q: "combien de jours dans un week-end ?", a: "2", info: "Le week-end compte deux jours : samedi et dimanche." },
  { lab: "points cardinaux", q: "combien de points cardinaux (nord, sud, est, ouest) ?", a: "4", info: "Il y a quatre points cardinaux : nord, sud, est et ouest." },
];
const NOMS = ["assiettes", "verres", "cuillères", "marmites", "bougies", "chaises", "bananes", "letchis", "mangues", "poules", "paniers", "bonbons"];

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const lettresNb = (s: string) => [...s.normalize("NFC").replace(/[^\p{L}]/gu, "")].length;

function genererPieces(rnd: () => number, tier: number): Piece[] {
  const choisir = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const fait = (): Piece => { const f = choisir(FAITS); return { lab: f.lab, q: f.q, a: f.a, aide: `${f.lab} : ${f.a}`, info: f.info }; };
  const lettres = (direct: boolean): Piece => {
    const z = choisir(D.zarlor);
    return direct
      ? { lab: `lettres de « ${z.mot} »`, q: `combien de lettres dans le mot créole « ${z.mot} » ? (${z.sens})`, a: String(lettresNb(z.mot)), aide: `« ${z.mot} » a ${lettresNb(z.mot)} lettres`, info: `« ${z.mot} » veut dire ${z.sens}. ${z.indice}` }
      : { lab: "lettres du mot créole", q: `combien de lettres dans le mot créole qui veut dire « ${z.sens} » ? Indice : ${z.indice.charAt(0).toLowerCase() + z.indice.slice(1)}`, a: String(lettresNb(z.mot)), aide: `le mot est « ${z.mot} », ${lettresNb(z.mot)} lettres`, info: `« ${z.mot} » veut dire ${z.sens}. ${z.indice}` };
  };
  const recette = (): Piece => {
    const r = choisir(D.recettes);
    return rnd() < 0.5
      ? { lab: `ingrédients du ${r.nom}`, q: `combien d'ingrédients dans la recette « ${r.nom} » (${r.fr}) ?`, a: String(r.bons.length), aide: `${r.nom} : ${r.bons.join(", ")}`, info: `${r.nom} (${r.fr}) : ${r.conseil}` }
      : { lab: `étapes du ${r.nom}`, q: `combien d'étapes dans la recette « ${r.nom} » (${r.fr}) ?`, a: String(r.etapes.length), aide: `${r.nom} se fait en ${r.etapes.length} étapes`, info: `${r.nom} (${r.fr}) : ${r.conseil}` };
  };
  const sirandane = (): Piece => {
    const s = choisir(D.sirandanes.filter((x) => x.rep && lettresNb(x.rep) <= 7));
    return { lab: "lettres de la réponse", q: `devine la sirandane « ${s.q} » (${s.fr}), puis compte les lettres de la réponse en créole. Elle commence par « ${s.rep.charAt(0)} »`, a: String(lettresNb(s.rep)), aide: `la réponse est « ${s.rep} » (${s.repFr})`, info: `La sirandane « ${s.q} » a pour réponse « ${s.rep} » (${s.repFr}).` };
  };
  const calcul = (kind: "add" | "sub" | "mul"): Piece => {
    const n1 = choisir(NOMS), n2 = choisir(NOMS.filter((x) => x !== n1));
    if (kind === "add") { const a = 2 + Math.floor(rnd() * 8), b = 2 + Math.floor(rnd() * 8); return { lab: "le calcul", q: `additionne ${a} ${n1} et ${b} ${n2}`, a: String(a + b), aide: `${a} + ${b} = ${a + b}`, info: "Bien compté !" }; }
    if (kind === "sub") { const a = 6 + Math.floor(rnd() * 4), b = 1 + Math.floor(rnd() * 5); return { lab: "le calcul", q: `il y avait ${a} ${n1}, on en retire ${b} : combien en reste-t-il ?`, a: String(a - b), aide: `${a} - ${b} = ${a - b}`, info: "Bien compté !" }; }
    const a = 2 + Math.floor(rnd() * 3), b = 2 + Math.floor(rnd() * 3); return { lab: "le calcul", q: `${a} paniers de ${b} ${n1} : combien en tout ?`, a: String(a * b), aide: `${a} × ${b} = ${a * b}`, info: "Bien compté !" };
  };
  const types: (() => Piece)[] =
    tier <= 1 ? [fait, fait, () => lettres(true)]
    : tier === 2 ? [fait, () => lettres(false), recette, () => calcul(rnd() < 0.5 ? "add" : "sub")]
    : tier === 3 ? [fait, () => lettres(false), recette, sirandane, () => calcul(rnd() < 0.5 ? "sub" : "mul")]
    : [fait, recette, sirandane, () => calcul("mul"), () => lettres(false)];
  // la longueur du code monte avec le niveau : 3 à 4 chiffres, puis 4 à 5, 5 à 6 
  const [mini, maxi] = tier <= 1 ? [3, 4] : tier === 2 ? [4, 5] : tier === 3 ? [5, 6] : [5, 6];
  for (let essai = 0; essai < 400; essai++) {
    const pieces: Piece[] = [];
    while (pieces.length < 3) { const p = choisir(types)(); if (!pieces.some((x) => x.q === p.q)) pieces.push(p); }
    const code = pieces.map((p) => p.a).join("");
    if (code.length >= mini && code.length <= maxi) return pieces;
  }
  return [fait(), fait(), fait()];
}

type Chapitre = { nom: string; decors: string[]; lieux: string[]; intro: string; objets: { emoji: string; nom: string }[] };
const CHAPITRES: Chapitre[] = [
  { nom: "La cour de Gramoun Zélie", decors: ["cour", "portail"], intro: "Dehors, la cour de Gramoun Zélie sent la terre chaude.",
    lieux: ["Le jardin", "Le poulailler", "Le puits", "La bassine", "Le four à pain", "Le potager", "L'étable", "La tonnelle", "Le hangar", "Le portail du fond"],
    objets: [{ emoji: "🐓", nom: "Le coq" }, { emoji: "🪣", nom: "Le seau" }, { emoji: "🌿", nom: "Le massif" }, { emoji: "🪵", nom: "La bûche" }, { emoji: "🧺", nom: "Le panier" }, { emoji: "🐐", nom: "Le cabri" }, { emoji: "🌺", nom: "L'hibiscus" }, { emoji: "🪨", nom: "La roche" }] },
  { nom: "Le marché lontan", decors: ["marche"], intro: "Au marché, tout le monde parle fort et ça sent les épices.",
    lieux: ["L'étal des fruits", "Le stand des épices", "Le coin des légumes", "La balance", "Le stand des jus", "La poissonnerie", "Les sacs de riz", "La buvette", "Le stand de vanille", "La sortie du marché"],
    objets: [{ emoji: "🍍", nom: "L'ananas" }, { emoji: "🥭", nom: "La mangue" }, { emoji: "🌶️", nom: "Le piment" }, { emoji: "🧅", nom: "L'oignon" }, { emoji: "🍋", nom: "Le citron" }, { emoji: "🥥", nom: "Le coco" }, { emoji: "🧺", nom: "Le panier" }, { emoji: "⚖️", nom: "La balance" }] },
  { nom: "L'usine et la canne", decors: ["usine", "boucan"], intro: "Près de l'usine, la canne à sucre a laissé son odeur douce.",
    lieux: ["La cour de l'usine", "Le pont-bascule", "La cannaie", "Le hangar à sacs", "Le bureau du contremaître", "La salle des machines", "Le séchoir", "Le magasin", "La forge", "Le quai"],
    objets: [{ emoji: "🎋", nom: "La canne" }, { emoji: "🚜", nom: "Le tracteur" }, { emoji: "🏭", nom: "L'usine" }, { emoji: "🪓", nom: "Le coupe-coupe" }, { emoji: "🛖", nom: "La kaz" }, { emoji: "🐂", nom: "Le bœuf" }, { emoji: "🧱", nom: "La brique" }, { emoji: "🔔", nom: "La cloche" }] },
  { nom: "Le grenier de Gramoun Zélie", decors: ["grenier", "nuit"], intro: "Là-haut, le grenier garde les secrets de plusieurs générations.",
    lieux: ["L'escalier", "Le palier", "La petite chambre", "Le coin des malles", "Le coffre en bois", "Le cabinet de curiosités", "La lucarne", "Le dernier tiroir", "La grande malle"],
    objets: [{ emoji: "📦", nom: "La malle" }, { emoji: "🕯️", nom: "La bougie" }, { emoji: "📜", nom: "Le parchemin" }, { emoji: "🧳", nom: "La valise" }, { emoji: "🖼️", nom: "Le cadre" }, { emoji: "🪞", nom: "Le miroir" }, { emoji: "📚", nom: "Les livres" }, { emoji: "🧸", nom: "L'ours en tissu" }] },
];
const OUTILS = [
  { nom: "Une clé rouillée", emoji: "🗝️", prise: "Une clé rouillée ! Elle ouvre sûrement un cadenas.", ferme: "est fermé par un cadenas. Cherche une clé dans la pièce.", ouvre: "Clic ! Le cadenas s'ouvre." },
  { nom: "Une pince", emoji: "🔧", prise: "Une pince solide ! Elle sert à desserrer ce qui est coincé.", ferme: "est coincé. Il faut un outil pour le desserrer.", ouvre: "Crac ! Ce qui coinçait lâche enfin." },
  { nom: "Des ciseaux", emoji: "✂️", prise: "Des ciseaux ! Ils couperont une ficelle.", ferme: "est ficelé très serré. Il faut de quoi couper.", ouvre: "Snip ! La ficelle tombe." },
];
const TROIS: [number, number][][] = [
  [[280, 900], [1000, 880], [640, 1320]],
  [[320, 900], [980, 900], [650, 1330]],
  [[250, 880], [1020, 880], [600, 1300]],
];
const LETCHIS_GEN: [number, number][] = [[110, 1000], [110, 1180], [110, 1330]];

function chapitreDe(n: number): { chap: Chapitre; rang: number } {
  if (n <= 21) return { chap: CHAPITRES[0], rang: n - 12 };
  if (n <= 31) return { chap: CHAPITRES[1], rang: n - 22 };
  if (n <= 41) return { chap: CHAPITRES[2], rang: n - 32 };
  return { chap: CHAPITRES[3], rang: n - 42 };
}
const tierDe = (n: number) => (n <= 20 ? 1 : n <= 30 ? 2 : n <= 40 ? 3 : 4);
const RANGS = ["Premier", "Deuxième", "Troisième"];
const phrase = (q: string) => (/[?.!]$/.test(q) ? q : q + ".");

/** Pièce générée : toujours la même pour un même numéro de niveau (ou une même date pour la pièce du jour). */
export function salleGeneree(n: number, graine: number, defi = false): Salle {
  const rnd = mulberry(graine);
  const tier = defi ? 4 : tierDe(n);
  const { chap, rang } = defi ? { chap: CHAPITRES[Math.floor(rnd() * CHAPITRES.length)], rang: Math.floor(rnd() * 9) } : chapitreDe(n);
  const pieces = genererPieces(rnd, tier);
  const code = pieces.map((p) => p.a).join("");
  const decor = chap.decors[Math.floor(rnd() * chap.decors.length)];
  const lieu = chap.lieux[rang % chap.lieux.length];
  const pos = TROIS[Math.floor(rnd() * TROIS.length)].slice().sort(() => rnd() - 0.5);
  const choix = chap.objets.slice().sort(() => rnd() - 0.5).slice(0, 3);
  const aVerrou = defi || n >= 30 || (n >= 14 && n % 2 === 0);
  const verrou = Math.floor(rnd() * 3);
  const outil = OUTILS[Math.floor(rnd() * OUTILS.length)];
  const objets: Objet[] = choix.map((c, i) => ({
    x: pos[i][0], y: pos[i][1], t: 240 + Math.floor(rnd() * 40), emoji: c.emoji, nom: c.nom,
    indice: `Sous ${c.nom.charAt(0).toLowerCase()}${c.nom.slice(1)}, un petit papier plié : « ${RANGS[i]} morceau du code : ${phrase(pieces[i].q)} »`,
    note: `Morceau ${i + 1} : ${pieces[i].lab.length > 24 ? pieces[i].lab.slice(0, 23) + "…" : pieces[i].lab}`,
  }));
  const lt = LETCHIS_GEN[Math.floor(rnd() * 3)];
  const cle: Cle | undefined = aVerrou ? { nom: outil.nom, emoji: outil.emoji, x: 1300, y: 1180, verrou, prise: outil.prise, ferme: `${objets[verrou].nom} ${outil.ferme}`, ouvre: outil.ouvre } : undefined;
  const final = !defi && n === NB_SALLES;
  return {
    titre: defi ? "Pièce mystère du jour" : lieu,
    texte: defi ? `Chaque jour, une nouvelle pièce s'ouvre dans la Case Bleue. Aujourd'hui : ${lieu.toLowerCase()}. Fouille les trois objets, chacun donne un morceau du code.`
      : `${chap.intro} ${lieu} : fouille les trois objets, chacun donne un morceau du code.${aVerrou ? " Un objet est fermé, il faudra trouver de quoi l'ouvrir." : ""}`,
    question: `Code : ${pieces.map((p) => p.lab).join(", puis ")}.`,
    code, aide: `Le premier morceau vaut ${pieces[0].a} (${pieces[0].aide}).`,
    bravo: final ? "BRAVO ! Tu as ouvert les 50 pièces de la Case Bleue. Le cahier de Gramoun Zélie est complet : préserve-le pour le transmettre demain."
      : defi ? "Bravo, tu as réussi la pièce mystère du jour ! Reviens demain pour une nouvelle pièce." : `Clic ! Tu passes à la suite de la Case Bleue.`,
    decor, objets, letchi: lt, cle, leurres: fixeLeurres(lt[0]),
    savoir: { titre: "Le saviez-vous ?", texte: pieces.map((p) => p.info).filter((x) => x !== "Bien compté !").slice(0, 2).join("\n") || "Bien joué, tu as l'œil de Gramoun Zélie !" },
    chapitre: defi ? "Défi du jour" : chap.nom, defi,
  };
}

/** Numéro du jour à La Réunion (UTC+4) : la pièce mystère change chaque matin. */
export const jourReunion = (t = Date.now()) => Math.floor((t + 4 * 3600 * 1000) / 86400000);

const CACHE = new Map<number, Salle>();
export function salleDuNiveau(n: number): Salle {
  const cle = n === NIVEAU_DEFI ? 100000 + jourReunion() : n;
  let s = CACHE.get(cle);
  if (!s) {
    s = n === NIVEAU_DEFI ? salleGeneree(n, jourReunion() * 2654435761, true) : n <= D.escape.length ? salleOrigine(n - 1) : salleGeneree(n, n * 7919);
    CACHE.set(cle, s);
  }
  return s;
}
