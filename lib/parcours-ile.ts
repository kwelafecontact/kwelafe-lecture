// « Mon île, pas à pas » : le chemin d'apprentissage des enfants, façon Apprendre le créole.
// Chaque étape reprend un thème déjà vérifié (cartes documentaires, petites fiches) ou une
// étape bâtie sur les lieux de la carte (lib/carte-lieux.ts, faits tirés de Wikipédia).
// Chaque étape se joue en trois temps : les cartes, un jeu « quelle est cette photo ? », un petit quiz.
import { DOCS } from "./cartes-docs";
import { SAVOIRS, type Savoir, type Question, type Fiche } from "./savoirs-enfants";
import { LIEUX, CATS, type CatLieu } from "./carte-lieux";

export type Etape = { id: string; savoir: Savoir; ico: string; image?: string };

const fichesLieux = (cat: CatLieu): Fiche[] =>
  LIEUX.filter((l) => l.cat === cat).map((l) => ({ titre: l.nom, texte: l.texte, savais: `Le savais-tu ? ${l.saviez}`, photo: l.photo }));

const q = (qu: string, choix: string[], ok: number): Question => ({ q: qu, choix, ok });

const MUSEES: Savoir = {
  id: "lieux-musees", titre: "Les musées de l'île", emoji: "", couleur: CATS.musee.couleur,
  intro: "Six musées pour comprendre l'histoire, la nature et les arts de La Réunion.",
  fiches: fichesLieux("musee"),
  quiz: [
    q("Quel musée est installé dans une ancienne usine sucrière ?", ["Kélonia", "Stella Matutina", "La Cité du Volcan"], 1),
    q("À quoi est consacré Kélonia ?", ["Aux volcans", "Aux tortues marines", "Aux oiseaux"], 1),
    q("Dans quel parc de Saint-Denis se trouve le Muséum d'histoire naturelle ?", ["Le Barachois", "Le Maïdo", "Le Jardin de l'État"], 2),
    q("De quel volcan parle surtout la Cité du Volcan ?", ["Le Piton de la Fournaise", "Le Piton des Neiges", "Le Maïdo"], 0),
  ],
};

const MONUMENTS: Savoir = {
  id: "lieux-monuments", titre: "Les monuments historiques", emoji: "", couleur: CATS.monument.couleur,
  intro: "Églises, temples, ponts, maisons : des lieux qui gardent la mémoire de l'île.",
  fiches: fichesLieux("monument"),
  quiz: [
    q("Que s'est-il passé à Notre-Dame-des-Laves en 1977 ?", ["Un cyclone l'a détruite", "La lave a entouré l'église sans la brûler", "On l'a repeinte en bleu"], 1),
    q("Quelle était la portée maximale du pont suspendu de la rivière de l'Est ?", ["15 mètres", "152 mètres", "1 520 mètres"], 1),
    q("À quoi servaient les lazarets de la Grande-Chaloupe ?", ["À fabriquer du sucre", "À cultiver la vanille", "À garder en quarantaine les engagés arrivés par bateau"], 2),
    q("Qui dit-on qui repose au cimetière marin de Saint-Paul ?", ["Des pirates, dont La Buse", "Des volcanologues", "Des rois de France"], 0),
  ],
};

const PAYSAGES: Savoir = {
  id: "lieux-paysages", titre: "Les grands paysages", emoji: "", couleur: CATS.lieu.couleur,
  intro: "Volcans, sommets, cascades et côtes sauvages : les paysages qu'on n'oublie pas.",
  fiches: fichesLieux("lieu"),
  quiz: [
    q("Quelle est l'altitude du Piton des Neiges ?", ["1 070 mètres", "3 070 mètres", "5 070 mètres"], 1),
    q("Quel cirque le Maïdo domine-t-il ?", ["Mafate", "Cilaos", "Salazie"], 0),
    q("Quelle hauteur fait la cascade Niagara ?", ["5 mètres", "55 mètres", "555 mètres"], 1),
    q("Quel est le plus grand plan d'eau intérieur de l'île ?", ["Le Souffleur", "Le Cap Méchant", "Le Grand Étang"], 2),
  ],
};

const doc = (id: string) => DOCS.find((d) => d.id === id)!;
const sav = (id: string) => SAVOIRS.find((d) => d.id === id)!;

/** L'ordre du chemin : de l'île entière vers les détails, avec une alternance de thèmes pour ne pas se lasser. */
export const ETAPES: Etape[] = [
  { id: "doc-ile", savoir: doc("doc-ile"), ico: "carte" },
  { id: "volcan", savoir: sav("volcan"), ico: "volcan" },
  { id: "doc-environnement", savoir: doc("doc-environnement"), ico: "feuille" },
  { id: "doc-ocean", savoir: doc("doc-ocean"), ico: "poisson" },
  { id: "biodiversite", savoir: sav("biodiversite"), ico: "gecko" },
  { id: "lieux-paysages", savoir: PAYSAGES, ico: "montagne" },
  { id: "doc-fruits", savoir: doc("doc-fruits"), ico: "mangue" },
  { id: "doc-legumes", savoir: doc("doc-legumes"), ico: "feuille" },
  { id: "doc-villes", savoir: doc("doc-villes"), ico: "bus" },
  { id: "lieux-monuments", savoir: MONUMENTS, ico: "kaz" },
  { id: "lieux-musees", savoir: MUSEES, ico: "palette" },
  { id: "lontan", savoir: sav("lontan"), ico: "lampion" },
  { id: "doc-dangers", savoir: doc("doc-dangers"), ico: "feu" },
  { id: "environnement", savoir: sav("environnement"), ico: "coeur" },
  { id: "doc-sciences", savoir: doc("doc-sciences"), ico: "loupe" },
  { id: "recettes", savoir: sav("recettes"), ico: "marmite" },
].map((e) => ({ ...e, image: e.savoir.fiches[0]?.photo?.src }));

export const melange = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);

/** Jeu « qu'est-ce que c'est ? » : une photo (ou un dessin) et trois titres de cartes de l'étape. */
export type Devinette = { image?: string; emoji?: string; question: string; choix: string[]; ok: number };
export function devinettes(s: Savoir, n = 3): Devinette[] {
  const base = melange(s.fiches.filter((f) => f.photo || f.emoji)).slice(0, n);
  return base.map((f) => {
    const autres = melange(s.fiches.filter((g) => g.titre !== f.titre)).slice(0, 2).map((g) => g.titre);
    const choix = melange([f.titre, ...autres]);
    return { image: f.photo?.src, emoji: f.emoji, question: f.photo ? "Qu'est-ce que c'est ?" : "À quelle carte ça correspond ?", choix, ok: choix.indexOf(f.titre) };
  });
}
