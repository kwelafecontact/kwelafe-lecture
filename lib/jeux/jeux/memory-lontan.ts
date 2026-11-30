// Memory lontan : retrouver les paires d'objets d'autrefois (photos du livre « Les objets lontan », Kwélafé Production).
// Parcours « Les pièces de la kaz » : 5 pièces de 4 niveaux. Chaque pièce apporte de nouveaux objets, et une règle nouvelle arrive tous les 4 niveaux.
import { type DefJeu, THEMES } from "../commun/moteur2d";
import { Memory, MODES_MEMORY, type OptsMemory } from "./memory-pei";
import D from "../serie2/donnees";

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

type Piece = { nom: string; emoji: string; debut: number; fin: number; objets: string[] };
/** Les objets de chaque pièce. La dernière pièce reprend toute la kaz. */
const PIECES: Piece[] = [
  { nom: "La cuisine", emoji: "🍲", debut: 1, fin: 4, objets: ["obj-kalou", "obj-marmit", "obj-reso", "obj-ferblan", "obj-fer"] },
  { nom: "La chambre", emoji: "🛏️", debut: 5, fin: 8, objets: ["obj-lifer", "obj-larmoir", "obj-lanp", "obj-gerido"] },
  { nom: "La salle", emoji: "🛋️", debut: 9, fin: 12, objets: ["obj-vesel", "obj-fotey", "obj-radio", "obj-tele"] },
  { nom: "La varangue", emoji: "🌿", debut: 13, fin: 16, objets: ["obj-shezgol", "obj-bertel", "obj-tant"] },
  { nom: "Toute la kaz", emoji: "🏡", debut: 17, fin: 20, objets: IDS },
];
const pieceDe = (n: number) => PIECES.find((p) => n >= p.debut && n <= p.fin) || PIECES[PIECES.length - 1];
/** Objets connus au niveau n : ceux de la pièce et ceux des pièces d'avant. */
const poolDe = (n: number) => {
  const p = pieceDe(n);
  const ids = PIECES.filter((q) => q.debut <= p.debut).flatMap((q) => q.objets);
  return IDS.filter((id) => ids.includes(id));
};

/** Nombre de paires par niveau : une montée douce, et un petit répit au début de chaque pièce. */
const PAIRES = [3, 4, 4, 5, 4, 5, 6, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 12, 12];
const pairesDe = (n: number, probleme: boolean) => Math.min(12, PAIRES[Math.min(n, PAIRES.length) - 1] + (probleme ? 1 : 0));

/** Deux objets qui se ressemblent : à partir du niveau 8, un de ces couples est dans la partie. */
const JUMEAUX = [["obj-kalou", "obj-marmit"], ["obj-fer", "obj-ferblan"], ["obj-larmoir", "obj-vesel"], ["obj-fotey", "obj-shezgol"], ["obj-bertel", "obj-tant"], ["obj-radio", "obj-tele"]];

const INTROS: Record<number, string> = {
  1: "La cuisine : retrouve les paires pour meubler ta kaz.",
  4: "Nouveauté : une paire dorée brille. Elle rapporte trois fois plus de points !",
  5: "La chambre : de nouveaux objets arrivent dans la kaz.",
  8: "Nouveauté : deux objets qui se ressemblent sont cachés. Regarde bien les détails.",
  9: "La salle : le buffet, la radio et la télé arrivent.",
  12: "Nouveauté : après 3 paires d'affilée, les cartes se montrent un instant.",
  13: "La varangue : le bertel, le tant et la chaise du Gol.",
  16: "Nouveauté : deux paires dorées brillent dans la partie.",
  17: "Toute la kaz : tous les objets sont là. Bonne chance !",
};

const def: DefJeu = {
  id: "memory-lontan",
  titre: "Memory lontan",
  accroche: "Meuble ta kaz lontan, pièce après pièce : kalou, ferblan, lampe à pétrole…",
  regles: ["Retourne deux cartes à la fois.", "Si ce sont les mêmes objets lontan, la paire reste visible.", "Moins tu fais de coups, plus tu gagnes d'étoiles."],
  niveaux: 20,
  modes: {
    trankil: [...MODES_MEMORY.trankil.slice(0, 2), "Chaque pièce de la kaz apporte de nouveaux objets et une nouveauté."],
    probleme: [...MODES_MEMORY.probleme],
  },
  groupes: PIECES.map((p) => ({ nom: p.nom, emoji: p.emoji, debut: p.debut, fin: p.fin })),
  decor: { lieu: "kaz", heure: "soir" }, themeFx: "lontan",
  nuit: (mode) => (mode === "probleme" ? 0.72 : 0.12),
  theme: THEMES.marche,
  images: { ...Object.fromEntries(IDS.map((id) => [id, `/jeux/lontan/${id}.webp`])), [LETCHI]: "/jeux/fruits/letchi-or.webp" },
  creer: (c, n) => {
    const piece = pieceDe(n), objets = poolDe(n), lt = avecLetchi(n), pool = lt ? [...objets, LETCHI] : objets;
    const couples = n >= 8 && !lt ? JUMEAUX.filter((g) => g.every((id) => pool.includes(id))) : [];
    const opts: OptsMemory = {
      paires: pairesDe(n, c.mode === "probleme"),
      imposes: lt ? [LETCHI] : couples.length ? couples[Math.floor(c.rnd() * couples.length)] : [],
      dos: "volcan", habillage: "lontan", apercu: 1.2,
      gagnante: lt ? LETCHI : undefined,
      etiquette: piece.nom,
      intro: lt ? "Niveau spécial : une paire de letchis dorés se cache. Trouve-la pour gagner !" : INTROS[n],
      dorees: n >= 16 ? 2 : n >= 4 ? 1 : 0,
      eclair: n >= 12,
      info: fiche,
      fin: (ids) => ({
        lignes: lt ? ["Paire de letchis trouvée : niveau gagné !"] : n === piece.fin ? [n === 20 ? "🏡 Ta kaz est entièrement meublée !" : `${piece.emoji} ${piece.nom} : pièce complète !`] : undefined,
        savoir: ids.some((id) => id !== LETCHI) ? { titre: "Dans ta kaz", texte: ids.filter((id) => id !== LETCHI).slice(0, 3).map((id) => `${nom(id)} : ${(fiche(id) || "").toLowerCase()}.`).join(" ") } : undefined,
      }),
    };
    return new Memory(c, n, pool, nom, 12, opts);
  },
};
export default def;
