// Memory lontan : retrouver les paires d'objets d'autrefois (photos du livre « Les objets lontan », Kwélafé Production).
// Parcours « Les pièces de la kaz » : 5 pièces de 4 niveaux. Chaque pièce apporte de nouveaux objets, et une règle nouvelle arrive tous les 4 niveaux.
import { type DefJeu, THEMES } from "../commun/moteur2d";
import { Memory, MODES_MEMORY, type OptsMemory } from "./memory-pei";
import D from "../serie2/donnees";
import type { FicheGardiens } from "../commun/kwgardiens";

const IDS = D.objets.map((o) => o.id);
const LETCHI = "letchi";
/** Aux niveaux 5, 10, 15 et 20, une paire de letchis est cachée : la trouver gagne le niveau. */
const avecLetchi = (n: number) => n % 5 === 0;
const nom = (id: string) => (id === LETCHI ? "Le letchi" : D.objets.find((o) => o.id === id)?.nom);
const maj1 = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** Petite phrase affichée sous le nom de l'objet (elle se lit après le nom : « Le réchaud : à pétrole et à gaz »). */
const PRECIS: Record<string, string> = {
  "obj-kalou": "Le mortier et son pilon", "obj-marmit": "La marmite en fonte", "obj-reso": "À pétrole et à gaz", "obj-lifer": "Solide et démontable",
  "obj-vesel": "Meuble de la salle", "obj-larmoir": "L'armoire", "obj-shezgol": "Paillée à la main", "obj-fotey": "Créole, en rotin",
  "obj-gerido": "Petite table, avec la sellette", "obj-radio": "À lampes", "obj-tele": "Arrivé en 1964", "obj-lanp": "À pétrole",
  "obj-ferblan": "Seau du porteur d'eau", "obj-fer": "À repasser, en fonte", "obj-bertel": "Sac tressé en vacoa", "obj-tant": "Panier en vacoa",
  [LETCHI]: "Paire trouvée : niveau gagné !",
};
const fiche = (id: string) => { const f = PRECIS[id] ?? D.objets.find((o) => o.id === id)?.fr; return f ? maj1(f) : undefined; };

const NB_NIVEAUX = 150, PAR_PIECE = 15;
type Piece = { nom: string; court: string; emoji: string; debut: number; fin: number; objets: string[]; intro: string };
/** 10 chapitres de 15 niveaux. Les quatre premiers meublent la kaz pièce par pièce ; les suivants ajoutent une règle chacun. */
const DEF_PIECES: { nom: string; court: string; emoji: string; objets: string[]; intro: string }[] = [
  { nom: "La cuisine", court: "Cuisine", emoji: "🍲", objets: ["obj-kalou", "obj-marmit", "obj-reso", "obj-ferblan", "obj-fer"], intro: "La cuisine : retrouve les paires pour meubler ta kaz." },
  { nom: "La chambre", court: "Chambre", emoji: "🛏️", objets: ["obj-lifer", "obj-larmoir", "obj-lanp", "obj-gerido"], intro: "La chambre : de nouveaux objets arrivent dans la kaz." },
  { nom: "La salle", court: "Salle", emoji: "🛋️", objets: ["obj-vesel", "obj-fotey", "obj-radio", "obj-tele"], intro: "La salle : le buffet, la radio et la télé arrivent." },
  { nom: "La varangue", court: "Varangue", emoji: "🌿", objets: ["obj-shezgol", "obj-bertel", "obj-tant"], intro: "La varangue : le bertel, le tant et la chaise du Gol." },
  { nom: "Toute la kaz", court: "Toute la kaz", emoji: "🏡", objets: IDS, intro: "Toute la kaz : tous les objets sont là. Bonne chance !" },
  { nom: "Le matin dans la cour", court: "Matin", emoji: "🌅", objets: IDS, intro: "Nouveau : le coup d'œil de départ raccourcit." },
  { nom: "L'alizé de la varangue", court: "Alizé", emoji: "🌬️", objets: IDS, intro: "Nouveau : l'alizé échange des cartes cachées." },
  { nom: "Les objets jumeaux", court: "Jumeaux", emoji: "👯", objets: IDS, intro: "Nouveau : des objets qui se ressemblent sont toujours là." },
  { nom: "La grande veillée", court: "Veillée", emoji: "🕯️", objets: IDS, intro: "La veillée : deux paires dorées et un coup d'œil bref." },
  { nom: "Les maîtres de la kaz", court: "Maîtres", emoji: "👑", objets: IDS, intro: "Dernier chapitre : montre ta mémoire !" },
];
const PIECES: Piece[] = DEF_PIECES.map((e, i) => ({ ...e, debut: i * PAR_PIECE + 1, fin: (i + 1) * PAR_PIECE }));
const eDe = (n: number) => Math.min(PIECES.length - 1, Math.floor((n - 1) / PAR_PIECE));
const kDe = (n: number) => (n - 1) % PAR_PIECE;
const pieceDe = (n: number) => PIECES[eDe(n)];
/** Objets connus au niveau n : ceux de la pièce et ceux des pièces d'avant. */
const poolDe = (n: number) => {
  const p = pieceDe(n);
  const ids = PIECES.filter((q) => q.debut <= p.debut).flatMap((q) => q.objets);
  return IDS.filter((id) => ids.includes(id));
};

/** Nombre de paires : une montée douce dans chaque chapitre, qui repart un peu plus haut (12 au maximum). */
const pairesDe = (n: number, probleme: boolean) => Math.min(12, 3 + Math.floor(eDe(n) * 0.9) + Math.floor(kDe(n) / 3) + (probleme ? 1 : 0));
/** Coup d'œil de départ (s) : 1,2 s jusqu'à « Toute la kaz », puis de plus en plus court. */
const apercuDe = (n: number) => { const e = eDe(n); return e < 5 ? 1.2 : Math.max(0.6, 1.4 - (e - 5) * 0.14 - kDe(n) * 0.02); };
/** Alizé en mode tranquille : à partir du chapitre 7, toutes les 4 erreurs, puis toutes les 3 aux derniers chapitres. */
const alizeDe = (n: number) => { const e = eDe(n); return e < 6 ? undefined : e < 8 ? 4 : 3; };
const doreesDe = (n: number) => { const e = eDe(n), k = kDe(n); return (k >= 3 ? 1 : 0) + ((e >= 4 && k >= 8) || e === 8 ? 1 : 0); };

/** Deux objets qui se ressemblent : un de ces couples est dans la partie (toujours au chapitre « Les objets jumeaux »). */
const JUMEAUX = [["obj-kalou", "obj-marmit"], ["obj-fer", "obj-ferblan"], ["obj-larmoir", "obj-vesel"], ["obj-fotey", "obj-shezgol"], ["obj-bertel", "obj-tant"], ["obj-radio", "obj-tele"]];

const introDe = (n: number): string | undefined => {
  const e = eDe(n), k = kDe(n);
  if (k === 0) return PIECES[e].intro;
  if (e === 0 && k === 3) return "Nouveauté : une paire dorée brille. Elle rapporte trois fois plus de points !";
  if (e === 0 && k === 8) return "Nouveauté : après 3 paires d'affilée, les cartes se montrent un instant.";
  if (e === 3 && k === 5) return "Nouveauté : deux objets qui se ressemblent sont cachés. Regarde bien les détails.";
  if (e === 8 && k === 0) return PIECES[e].intro;
  if (n === NB_NIVEAUX) return "Dernier niveau : la kaz entière t'attend !";
  return undefined;
};

/** Fiche « Gardiens de l'île » : les objets d'autrefois, un patrimoine du quotidien à transmettre. */
const FICHE_GARDIENS: FicheGardiens = {
  nom: "Memory lontan", richesse: "Les objets du quotidien d'autrefois à La Réunion : kalou, lampe à pétrole, fer à repasser en fonte, chaise du Gol…",
  menace: "Quand les objets disparaissent des maisons, leurs noms et les gestes qui vont avec s'oublient aussi.",
  action: "Le joueur retrouve chaque objet par paires et lit sa petite fiche, ce qui aide à garder son nom en mémoire.",
  savoir: "Le nom et l'usage des objets de la kaz lontan.",
  responsabilite: "Chacun peut demander aux anciens de la famille comment on se servait de ces objets, et transmettre ce qu'il apprend.",
  sources: ["Livre « Les objets lontan », Kwélafé Production"],
  piliers: { nature: "Le vacoa, le bois et la fonte : des matières de l'île.", patrimoine: "Des objets que l'on voyait dans toutes les kaz.", richesse: "Un savoir-faire d'artisans réunionnais.", histoire: "La vie de la maison avant l'électricité et la télé.", langue: "Les noms créoles : kalou, marmit, lifer, gerido…", gardien: "Le joueur retient ces objets et les raconte autour de lui." },
};

const def: DefJeu = {
  id: "memory-lontan",
  titre: "Memory lontan",
  accroche: "Meuble ta kaz lontan, pièce après pièce : kalou, ferblan, lampe à pétrole…",
  regles: ["Retourne deux cartes à la fois.", "Si ce sont les mêmes objets lontan, la paire reste visible.", "Moins tu fais de coups, plus tu gagnes d'étoiles."],
  niveaux: NB_NIVEAUX,
  modes: {
    trankil: [...MODES_MEMORY.trankil.slice(0, 2), "Chaque chapitre de la kaz apporte de nouveaux objets ou une nouvelle règle."],
    probleme: [...MODES_MEMORY.probleme],
  },
  groupes: PIECES.map((p) => ({ nom: p.nom, emoji: p.emoji, debut: p.debut, fin: p.fin })), iakwfx: true,
  decor: { lieu: "kaz", heure: "soir" }, themeFx: "lontan",
  nuit: (mode) => (mode === "probleme" ? 0.72 : 0.12),
  theme: THEMES.marche,
  images: { ...Object.fromEntries(IDS.map((id) => [id, `/jeux/lontan/${id}.webp`])), [LETCHI]: "/jeux/fruits/letchi-or.webp", precieux: "/visuels/letchi-precieux.webp" },
  creer: (c, n) => {
    const piece = pieceDe(n), e = eDe(n), k = kDe(n), objets = poolDe(n), lt = avecLetchi(n), pool = lt ? [...objets, LETCHI] : objets;
    const couples = !lt && (e === 7 || (e >= 3 && k >= 5)) ? JUMEAUX.filter((g) => g.every((id) => pool.includes(id))) : [];
    const opts: OptsMemory = {
      paires: pairesDe(n, c.mode === "probleme"),
      imposes: lt ? [LETCHI] : couples.length ? couples[Math.floor(c.rnd() * couples.length)] : [],
      dos: "volcan", habillage: "lontan", apercu: apercuDe(n),
      gagnante: lt ? LETCHI : undefined,
      etiquette: piece.court, hudCourt: true,
      intro: lt ? "Niveau spécial : une paire de letchis dorés se cache. Trouve-la pour gagner !" : introDe(n),
      dorees: lt ? 0 : doreesDe(n),
      eclair: e >= 1 || k >= 8,
      alizeTous: alizeDe(n),
      info: fiche,
      gardiens: { fiche: FICHE_GARDIENS, pilier: "patrimoine", libelle: "Un objet lontan retrouvé" },
      fin: (ids) => ({
        lignes: lt ? ["Paire de letchis trouvée : niveau gagné !"] : n === NB_NIVEAUX ? ["👑 Ta kaz lontan est entièrement meublée !"] : n === piece.fin ? [`${piece.emoji} ${piece.nom} : chapitre terminé !`] : undefined,
        savoir: ids.some((id) => id !== LETCHI) ? { titre: "Dans ta kaz", texte: ids.filter((id) => id !== LETCHI).slice(0, 3).map((id) => `${nom(id)} : ${(fiche(id) || "").toLowerCase()}.`).join(" ") } : undefined,
      }),
    };
    return new Memory(c, n, pool, nom, 12, opts);
  },
};
export default def;
