// La page « Gratuit chaque jour » (02/12/2026). Rien n'est inventé ici : tout vient de ce qui
// existe déjà dans l'app (les sirandanes, les mots péi, les coloriages, les fiches, la banque
// de quiz tirée des livres). Ce fichier ne fait que choisir, chaque jour et chaque semaine,
// ce qui est mis en avant, pour qu'une personne sans abonnement ait toujours une raison de revenir.
import { DESSINS, type Dessin } from "./coloriages";
import { SAVOIRS, type Savoir } from "./savoirs-enfants";
import { BANQUE, type QuestionLivre } from "./quiz/banque";
import { EXTRAITS } from "./decouverte";

/** Numéro du jour et de la semaine à l'heure de La Réunion (UTC+4). */
export function reperes(maintenant = Date.now()) {
  const d = new Date(maintenant + 4 * 3600e3);
  const n = Math.floor((maintenant + 4 * 3600e3) / 86400000);
  return { jour: d.toISOString().slice(0, 10), n, semaine: Math.floor((n + 4) / 7), jsem: d.getUTCDay() };
}

const tourner = <T,>(liste: readonly T[], rang: number): T => liste[((rang % liste.length) + liste.length) % liste.length];

/** Le coloriage offert cette semaine. */
export function coloriageSemaine(maintenant = Date.now()): Dessin {
  return tourner(DESSINS, reperes(maintenant).semaine);
}

/** La fiche de La Réunion mise en avant cette semaine (volcan, animaux, objets lontan…). */
export function ficheSemaine(maintenant = Date.now()): Savoir {
  return tourner(SAVOIRS, reperes(maintenant).semaine);
}

// L'extrait offert du jour. Attention : seuls les livres listés dans EXTRAITS ont des pages
// ouvertes (neuf livres au 02/12/2026). Promettre un extrait sur un autre livre enverrait le
// lecteur sur une porte fermée, donc on ne choisit que dans cette liste.
export function slugsOuverts(): string[] {
  return Object.keys(EXTRAITS);
}

/** Le rang du jour dans une liste : change chaque jour, revient au début à la fin de la liste. */
export function rangDuJour(longueur: number, maintenant = Date.now()): number {
  if (longueur <= 0) return 0;
  const { n } = reperes(maintenant);
  return ((n % longueur) + longueur) % longueur;
}

// L'activité à faire en famille, une par semaine. Rien à imprimer, rien à acheter : on sort,
// on regarde, on parle. Chacune renvoie vers un endroit de l'app pour aller plus loin.
export type Activite = { titre: string; texte: string; ico: string; lien?: { nom: string; href: string } };

export const ACTIVITES: Activite[] = [
  { titre: "Reconnaître cinq plantes du jardin", ico: "feuille",
    texte: "Faites le tour du jardin ou de la cour et nommez cinq plantes ensemble. Celles que personne ne sait nommer, cherchez-les après.",
    lien: { nom: "Les fiches nature", href: "/enfants/apprendre" } },
  { titre: "Préparer un fruit péi", ico: "mangue",
    texte: "Choisissez un fruit de saison au marché, coupez-le ensemble, et faites deviner son nom en créole avant de le goûter.",
    lien: { nom: "Colorier un fruit", href: "/enfants/coloriage" } },
  { titre: "Apprendre trois mots créoles", ico: "bulles",
    texte: "Trois mots, pas plus. Dites-les toute la journée, à table, dans la voiture. Le soir, l'enfant les redit tout seul.",
    lien: { nom: "Apprendre le créole", href: "/apprendre" } },
  { titre: "Regarder les nuages sur les hauts", ico: "montagne",
    texte: "En fin d'après-midi, regardez les nuages s'accrocher aux montagnes. Demandez à chacun à quoi ils ressemblent.",
    lien: { nom: "Voir la carte de l'île", href: "/decouvrir?r=carte" } },
  { titre: "Se faire raconter une histoire de gramoun", ico: "famille",
    texte: "Demandez à une grand-mère, un grand-père, un voisin âgé de raconter un souvenir d'enfance. Une seule question suffit : « Kosa ou té fé kan ou té marmay ? »",
    lien: { nom: "Les objets lontan", href: "/enfants/apprendre" } },
  { titre: "Chercher une kaz créole dans le quartier", ico: "kaz",
    texte: "Marchez dix minutes et cherchez une case avec un lambrequin, une varangue ou un guétali. Prenez-la en photo.",
    lien: { nom: "Les kaz créoles", href: "/decouvrir" } },
  { titre: "Une sirandane à table", ico: "question",
    texte: "Au repas, chacun pose une devinette. Celui qui trouve pose la suivante. On arrête quand plus personne ne trouve.",
    lien: { nom: "Le livre des sirandanes", href: "/livre/kosa-in-shoz-80-devinettes-de-la-reunion" } },
  { titre: "Écouter les oiseaux cinq minutes", ico: "oiseau",
    texte: "Asseyez-vous dehors et taisez-vous cinq minutes. Comptez combien d'oiseaux différents vous entendez.",
    lien: { nom: "Les animaux de l'île", href: "/enfants/apprendre" } },
  { titre: "Dessiner son coin préféré de l'île", ico: "palette",
    texte: "Chacun dessine l'endroit de La Réunion qu'il aime le plus, puis explique pourquoi. Les dessins vont sur le frigo.",
    lien: { nom: "L'atelier coloriage", href: "/enfants/coloriage" } },
  { titre: "Faire le marché en créole", ico: "ananas",
    texte: "Au marché, c'est l'enfant qui demande les fruits et légumes, en créole. Les adultes n'aident que si ça coince.",
    lien: { nom: "Les mots du marché", href: "/apprendre" } },
  { titre: "Le jeu des odeurs du jardin", ico: "vanille",
    texte: "Les yeux fermés, faites sentir une feuille de géranium, du citron, du curcuma, de la citronnelle. À deviner sans regarder.",
    lien: { nom: "Les tisanes et les plantes", href: "/catalogue" } },
  { titre: "Lire cinq pages à voix haute", ico: "livres",
    texte: "Un livre, cinq pages, et c'est l'enfant qui lit. Les cinq premières pages de tous les livres Kwélafé sont offertes.",
    lien: { nom: "Voir les livres", href: "/catalogue" } },
];

/** L'activité en famille de la semaine. */
export function activiteSemaine(maintenant = Date.now()): Activite {
  return tourner(ACTIVITES, reperes(maintenant).semaine);
}

// --- Le mini-quiz du jour -------------------------------------------------------------------

export type QuestionJour = { q: string; choix: string[]; ok: number; info: string; source: string; theme: string };

/** Mélange toujours de la même façon pour une graine donnée : le serveur et le navigateur
 *  affichent donc exactement les mêmes réponses dans le même ordre. */
function melangeStable<T>(liste: T[], graine: number): T[] {
  const a = [...liste];
  let g = graine * 2654435761 % 4294967296;
  for (let i = a.length - 1; i > 0; i--) {
    g = (g * 1103515245 + 12345) % 2147483648;
    const j = g % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// L'ordre des thèmes du mini-quiz. On commence par une devinette, on finit par la botanique :
// la première question doit donner envie, pas faire peur.
const THEMES_QUIZ = ["devinettes", "creole", "animaux", "tradition", "plantes"];

/** Les cinq questions offertes aujourd'hui, une par thème, dans un ordre qui met en confiance. */
export function quizDuJour(maintenant = Date.now(), combien = 5): QuestionJour[] {
  const { n } = reperes(maintenant);
  // Le Quiz péi ne trie pas par public, et les questions marquées « enfant » (les devinettes et
  // les animaux) sont justement les plus accueillantes : on les garde toutes.
  const ouvertes: QuestionLivre[] = BANQUE.filter((q) => q.r.length >= 3);
  if (ouvertes.length === 0) return [];

  const prises: QuestionLivre[] = [];
  THEMES_QUIZ.forEach((theme, k) => {
    const duTheme = ouvertes.filter((q) => q.theme === theme);
    if (duTheme.length > 0) prises.push(duTheme[(((n + k * 7) % duTheme.length) + duTheme.length) % duTheme.length]);
  });
  // S'il manque un thème dans la banque, on complète avec ce qui reste.
  for (let k = 0; k < ouvertes.length && prises.length < combien; k++) {
    const q = ouvertes[(((n * 13 + k) % ouvertes.length) + ouvertes.length) % ouvertes.length];
    if (!prises.includes(q)) prises.push(q);
  }

  return prises.slice(0, combien).map((q, i) => {
    const bonne = q.r[0];
    const choix = melangeStable(q.r.slice(0, 4), n + i * 31);
    return { q: q.q, choix, ok: choix.indexOf(bonne), info: q.info, source: q.source, theme: q.theme };
  });
}
