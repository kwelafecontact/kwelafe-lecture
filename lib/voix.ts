// Les voix du site : catalogue de tout ce qui peut être enregistré, et clés stables.
// Rien n'est inventé ici, tout vient des contenus déjà présents dans l'app, donc des livres
// Kwélafé. Deux voix possibles par ligne : le créole et le français.
import { MOTS_ENFANTS } from "./creole-enfants";
import { unites } from "./apprendre";
import D from "./jeux/serie2/donnees";

export type { Langue } from "./cle-voix";
import { identVoix, type Langue } from "./cle-voix";
export { cleVoix, cleValide, identVoix } from "./cle-voix";
export type LigneVoix = {
  id: string;        // identifiant court et stable dans la série
  kr?: string;       // le texte en créole, s'il y en a un
  fr?: string;       // le texte en français, s'il y en a un
  aide?: string;     // la réponse ou le sens, affiché au lecteur pour qu'il sache de quoi il parle
};
export type GroupeVoix = { id: string; nom: string; lignes: LigneVoix[] };
export type SerieVoix = {
  id: string;
  nom: string;
  pourquoi: string;  // à quoi sert cette série dans l'app, pour savoir par quoi commencer
  ordre: number;     // 1 = à enregistrer en premier
  groupes: GroupeVoix[];
};

/** Un identifiant court, lisible et stable, tiré du texte. */
function ident(texte: string, secours: string) {
  const s = texte.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  return s || secours;
}

function uniques(lignes: LigneVoix[]): LigneVoix[] {
  const vus = new Set<string>();
  return lignes.filter((l) => {
    let id = l.id, n = 2;
    while (vus.has(id)) id = `${l.id}-${n++}`;
    vus.add(id);
    l.id = id;
    return true;
  });
}

export function series(): SerieVoix[] {
  // 1. Le Coin des enfants : les mots que les marmay entendent en premier.
  const enfants: SerieVoix = {
    id: "enfants", nom: "Coin des enfants", ordre: 1,
    pourquoi: "Les premiers mots de « Mon premier créole ». Ce sont les plus écoutés, et ceux qui servent aux plus petits, qui ne lisent pas encore.",
    groupes: [{
      id: "mots", nom: "Mes premiers mots",
      lignes: uniques(MOTS_ENFANTS.map((m) => ({ id: ident(m.kr, "mot"), kr: m.kr, fr: m.fr }))),
    }],
  };

  // 2. Zordi : la sirandane du jour, courte, entendue tous les jours.
  const sir = (D as any).sirandanes as { q: string; fr: string; rep: string; repFr: string }[];
  const sirandanes: SerieVoix = {
    id: "sirandanes", nom: "Sirandanes", ordre: 2,
    pourquoi: "Les devinettes de « Zordi » et du calendrier. Une par jour, donc très entendues, et courtes à enregistrer.",
    groupes: [
      { id: "devinettes", nom: "Les devinettes", lignes: uniques(sir.map((s, i) => ({ id: ident(s.rep || s.q, `s${i}`), kr: s.q, fr: s.fr, aide: `Réponse : ${s.rep || s.repFr}` }))) },
    ],
  };

  // 3. Les mots péi de « OTÉ ! Les zarlor ».
  const zar = (D as any).zarlor as { mot: string; sens: string; indice: string }[];
  const motsPei: SerieVoix = {
    id: "mots-pei", nom: "Mots péi", ordre: 3,
    pourquoi: "Le mot péi du jour et le jeu des zarlor. Un mot seul se lit en deux secondes.",
    groupes: [{ id: "zarlor", nom: "Les zarlor", lignes: uniques(zar.map((z) => ({ id: ident(z.mot, "mot"), kr: z.mot, fr: z.sens, aide: z.indice }))) }],
  };

  // 4. Apprendre le créole, unité par unité.
  const apprendre: SerieVoix = {
    id: "apprendre", nom: "Apprendre le créole", ordre: 4,
    pourquoi: "Les leçons, unité par unité. C'est la plus grosse série : à faire petit à petit, dans l'ordre des unités.",
    groupes: unites().map((u) => ({
      id: `u${u.id}`, nom: `Unité ${u.id} · ${u.titre}`,
      lignes: uniques(u.mots.map((m) => ({ id: ident(m.kr, "mot"), kr: m.kr, fr: m.fr, aide: m.source }))),
    })),
  };

  return [enfants, sirandanes, motsPei, apprendre];
}

/** Toutes les lignes d'une série, à plat, dans l'ordre d'enregistrement. */
export function lignesDe(serieId: string): { groupe: string; ligne: LigneVoix }[] {
  const s = series().find((x) => x.id === serieId);
  if (!s) return [];
  return s.groupes.flatMap((g) => g.lignes.map((l) => ({ groupe: g.nom, ligne: l })));
}

/** Combien de lignes à enregistrer dans chaque langue, pour afficher l'avancement. */
export function compte(s: SerieVoix) {
  let kr = 0, fr = 0;
  for (const g of s.groupes) for (const l of g.lignes) { if (l.kr) kr++; if (l.fr) fr++; }
  return { kr, fr, total: kr + fr };
}
