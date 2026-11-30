// Les voix du site : catalogue de tout ce qui peut être enregistré, et clés stables.
// Rien n'est inventé ici, tout vient des contenus déjà présents dans l'app, donc des livres
// Kwélafé. Deux voix possibles par ligne, le créole et le français, et pour chacune deux
// prises : le mot seul, et le mot dans une petite phrase, qui lui rend son intonation.
import { MOTS_ENFANTS } from "./creole-enfants";
import { mots, unites } from "./apprendre";
import D from "./jeux/serie2/donnees";
import { identVoix } from "./cle-voix";

export type { Langue } from "./cle-voix";
export { cleVoix, cleValide, identVoix, LANGUES } from "./cle-voix";

export type LigneVoix = {
  id: string;
  kr?: string;
  fr?: string;
  aide?: string;      // la réponse, le sens ou le livre d'origine
  exemple?: string;   // une phrase du corpus Kwélafé qui contient ce mot, à lire pour l'intonation
  phrase?: boolean;   // vrai si la ligne est déjà une petite phrase
};
export type GroupeVoix = { id: string; nom: string; lignes: LigneVoix[] };
export type SerieVoix = { id: string; nom: string; pourquoi: string; ordre: number; groupes: GroupeVoix[] };

// Une phrase, c'est au moins deux vrais mots. « Oté ! » n'en est pas une : en typographie
// française le point d'exclamation se détache du mot, mais il ne compte pas pour un mot.
const estPhrase = (t: string) =>
  t.trim().split(/\s+/).filter((m) => /[a-zA-Zà-öø-ÿ0-9]/.test(m)).length >= 2;

function uniques(lignes: LigneVoix[]): LigneVoix[] {
  const vus = new Set<string>();
  for (const l of lignes) {
    let id = l.id, n = 2;
    while (vus.has(id)) id = `${l.id}-${n++}`;
    vus.add(id);
    l.id = id;
  }
  return lignes;
}

/** Cherche, dans les phrases des livres Kwélafé, une tournure qui contient ce mot.
 *  Sert à proposer une phrase à lire plutôt qu'un mot sec. Rien n'est inventé :
 *  si aucune phrase du corpus ne contient le mot, on ne propose rien. */
let corpus: { kr: string; fr: string }[] | null = null;
function phraseAvec(mot: string): string | undefined {
  if (!corpus) corpus = mots().filter((m) => estPhrase(m.kr)).map((m) => ({ kr: m.kr, fr: m.fr }));
  const net = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const m = net(mot).replace(/[^a-z0-9]/g, "");
  if (m.length < 2) return undefined;
  const trouve = corpus.find((p) => net(p.kr).split(/[^a-z0-9]+/).includes(m));
  return trouve?.kr;
}

export function series(): SerieVoix[] {
  // 1. Les petites phrases : ce qui s'entend vraiment, avec l'intonation.
  const parUnite = unites().map((u) => ({
    id: `u${u.id}`, nom: `Unité ${u.id} · ${u.titre}`,
    lignes: uniques(u.mots.filter((m) => estPhrase(m.kr)).map((m) => ({
      id: identVoix(m.kr), kr: m.kr, fr: m.fr, aide: m.source, phrase: true,
    }))),
  })).filter((g) => g.lignes.length > 0);

  const phrasesEnfants = MOTS_ENFANTS.filter((m) => estPhrase(m.kr) || m.theme === "phrases");

  const phrases: SerieVoix = {
    id: "phrases", nom: "Petites phrases", ordre: 1,
    pourquoi: "Commencez par là. Une phrase porte l'intonation, un mot dit tout seul sonne sec. Ce sont les tournures de tous les jours, tirées de vos livres.",
    groupes: [
      { id: "enfants", nom: "Pour les marmay", lignes: uniques(phrasesEnfants.map((m) => ({ id: identVoix(m.kr), kr: m.kr, fr: m.fr, phrase: true }))) },
      ...parUnite,
    ],
  };

  // 2. Les sirandanes : des phrases entières, dites comme on les pose à quelqu'un.
  const sir = (D as any).sirandanes as { q: string; fr: string; rep: string; repFr: string }[];
  const sirandanes: SerieVoix = {
    id: "sirandanes", nom: "Sirandanes", ordre: 2,
    pourquoi: "Les devinettes de « Zordi » et du calendrier, déjà écrites comme on les dit. Une par jour dans l'app, donc très entendues.",
    groupes: [{
      id: "devinettes", nom: "Les devinettes",
      lignes: uniques(sir.map((s, i) => ({
        id: identVoix(s.rep || s.q, `s${i}`), kr: s.q, fr: s.fr,
        aide: `Réponse : ${s.rep || s.repFr}`, phrase: true,
      }))),
    }],
  };

  // 3. Les mots du Coin des enfants : courts, donc à dire aussi dans une phrase.
  const motsEnfants = MOTS_ENFANTS.filter((m) => !estPhrase(m.kr) && m.theme !== "phrases");
  const enfants: SerieVoix = {
    id: "enfants", nom: "Mots du Coin des enfants", ordre: 3,
    pourquoi: "Les mots de « Mon premier créole ». Dites-les deux fois : seuls pour la prononciation, puis dans une phrase pour le ton.",
    groupes: [{
      id: "mots", nom: "Mes premiers mots",
      lignes: uniques(motsEnfants.map((m) => ({ id: identVoix(m.kr), kr: m.kr, fr: m.fr, exemple: phraseAvec(m.kr) }))),
    }],
  };

  // 4. Les zarlor, mot par mot.
  const zar = (D as any).zarlor as { mot: string; sens: string; indice: string }[];
  const motsPei: SerieVoix = {
    id: "mots-pei", nom: "Mots péi", ordre: 4,
    pourquoi: "Le mot péi du jour et le jeu des zarlor. Un mot se lit en deux secondes, et la phrase d'exemple lui donne vie.",
    groupes: [{
      id: "zarlor", nom: "Les zarlor",
      lignes: uniques(zar.map((z) => ({ id: identVoix(z.mot), kr: z.mot, fr: z.sens, aide: z.indice, exemple: phraseAvec(z.mot) }))),
    }],
  };

  // 5. Le reste des leçons : les mots seuls d'Apprendre.
  const motsApprendre = unites().map((u) => ({
    id: `u${u.id}`, nom: `Unité ${u.id} · ${u.titre}`,
    lignes: uniques(u.mots.filter((m) => !estPhrase(m.kr)).map((m) => ({
      id: identVoix(m.kr), kr: m.kr, fr: m.fr, aide: m.source, exemple: phraseAvec(m.kr),
    }))),
  })).filter((g) => g.lignes.length > 0);

  const apprendre: SerieVoix = {
    id: "apprendre", nom: "Mots des leçons", ordre: 5,
    pourquoi: "Les mots seuls des leçons d'Apprendre, unité par unité. La plus grosse série : à faire petit à petit, sans se presser.",
    groupes: motsApprendre,
  };

  return [phrases, sirandanes, enfants, motsPei, apprendre];
}

export function compte(s: SerieVoix) {
  let n = 0;
  for (const g of s.groupes) for (const l of g.lignes) { if (l.kr) n++; if (l.fr) n++; }
  return n;
}
