// L'espace Jeux de l'app Kwélafé : seulement les jeux qui apprennent quelque chose.
// Les jeux d'arcade (fusion, 2048, marché, letchis, lave, bazar) vivent dans Kwélafé Studio.
// Ici on garde les quiz, les mots, le jardin, le patrimoine et les jeux de l'espace École.
// Un identifiant « 3d:xxx » désigne un jeu 3D (lib/jeux/jeux3d.ts), les autres le catalogue 2D.

export type CategorieJeux = {
  id: string;
  titre: string;
  sous: string;
  couleur: string;
  ico: string;
  /** Médaillon illustré, servi depuis public/pictos/jeux. */
  illu?: string;
  /** Jeux du catalogue, 2D ou 3D. */
  jeux?: string[];
  /** Pages de jeux qui ne sont pas dans le catalogue (quiz, famille, École…). */
  liens?: { href: string; titre: string; txt: string; ico: string }[];
};

export const CATEGORIES_JEUX: CategorieJeux[] = [
  {
    id: "quiz", illu: "icon-quiz-devinettes", titre: "Quiz et devinettes", sous: "Ce que tu sais de La Réunion",
    couleur: "linear-gradient(135deg,#8fe0ff,#1e6ec8)", ico: "question",
    liens: [
      { href: "/jeux/quiz", titre: "Quiz Réunion", txt: "Des questions sur l'île, par thème.", ico: "question" },
      { href: "/jeux/devine-vite", titre: "Dévine vite !", txt: "Fais deviner un mot sans le dire.", ico: "bulles" },
      { href: "/jeux/famille", titre: "En famille", txt: "À plusieurs sur le même écran.", ico: "famille" },
    ],
    jeux: ["kosa-in-shoz", "3d:kosa-in-shoz"],
  },
  {
    id: "mots", illu: "icon-mots-creole", titre: "Mots et créole", sous: "Jouer avec la langue",
    couleur: "linear-gradient(135deg,#c9a8ff,#6a35b8)", ico: "lettres",
    liens: [
      { href: "/jeux/mots-fleches", titre: "Mo fléshé", txt: "Les mots fléchés en créole réunionnais.", ico: "grille" },
    ],
    jeux: ["zarlor", "let-melanze", "3d:mot-pei", "expressions-a-recoller"],
  },
  {
    id: "jardin", illu: "icon-jardin-nature", titre: "Jardin et nature", sous: "Les fruits, les plantes, les animaux",
    couleur: "linear-gradient(135deg,#bff0a8,#2f9a4a)", ico: "feuille",
    jeux: ["3d:zardin-pei", "trie-le-bazar", "kel-fri-sa", "gardiens-de-l-ile", "3d:zoizodoku"],
  },
  {
    id: "patrimoine", illu: "icon-memoire-patrimoine", titre: "Mémoire et patrimoine", sous: "Ce que les gramoun nous ont laissé",
    couleur: "linear-gradient(135deg,#f4c27a,#8a4b1f)", ico: "kaz",
    jeux: ["memory-lontan", "oussa-i-le", "traces-des-libres", "nout-leritaz", "kabar-marmay", "case-bleue", "puzzle-pei", "3d:blocs-de-kaz", "3d:kaz-gramoun", "3d:letchi-express"],
  },
];

/** Tous les jeux du catalogue gardés dans l'app de lecture, sans doublon. */
// Letchi Express n'est pas encore publié : la carte n'apparaît que pour un administrateur (voir publies.ts).
export const JEUX_LECTURE: string[] = [...new Set(CATEGORIES_JEUX.flatMap((c) => c.jeux || []))];

/** Ce jeu du catalogue reste-t-il dans l'app de lecture ? */
export function jeuDeLecture(id: string, troisD = false): boolean {
  return JEUX_LECTURE.includes(troisD ? `3d:${id}` : id);
}
