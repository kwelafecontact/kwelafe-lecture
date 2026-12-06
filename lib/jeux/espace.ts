// L'ESPACE JEUX DE L'APP KWÉLAFÉ : un seul endroit pour tous les jeux.
//
// Fusion du 5 décembre 2026 (à sa demande) : les jeux « qui apprennent quelque chose » de l'app
// de lecture et les jeux de Kwélafé Studio ne sont plus séparés. Tout ce qui est ouvert d'un côté
// ou de l'autre se trouve ici, rangé par catégorie, sans renvoi vers une autre application.
//
// Un jeu ajouté au code sans être rangé dans une catégorie n'est jamais perdu : il apparaît
// automatiquement dans « Encore des jeux » (voir encoreDesJeux). C'est ce qui garantit que la
// fusion reste complète quand de nouveaux jeux arrivent.
//
// Les identifiants « 3d:xxx » désignent les jeux 3D (lib/jeux/jeux3d.ts), les autres le
// catalogue 2D (lib/jeux/catalogue.ts).

import { CATALOGUE } from "./catalogue";
import { JEUX_3D } from "./jeux3d";
import { jeuPublie } from "./publies";
import { DERNIERE_FUSION } from "./derniere-fusion";
import { ficheStudio, imageStudio, aCaptures } from "@/lib/studio-fiches";

export type LienJeu = { href: string; titre: string; txt: string; ico: string };

export type CategorieEspace = {
  id: string;
  titre: string;
  sous: string;
  couleur: string;
  ico: string;
  /** Médaillon illustré (public/pictos/jeux), à la place du pictogramme dessiné. */
  illu?: string;
  /** Pages de jeux qui ne sont pas dans le catalogue (quiz, famille, mots fléchés…). */
  liens?: LienJeu[];
  /** Jeux du catalogue, 2D ou 3D. */
  jeux?: string[];
};

/** Les catégories de l'espace Jeux, dans l'ordre d'affichage. */
export const CATEGORIES_ESPACE: CategorieEspace[] = [
  {
    id: "pei", titre: "Jeux péi", sous: "L'île, ses fruits, ses gestes",
    couleur: "linear-gradient(135deg,#ffb08a,#e8283a)", ico: "jouer",
    jeux: [
      "3d:prefecture-pei", "3d:kar-pei-tour-3d", "3d:kar-pei-tour", "3d:kwworld-missions", "apiculteur-pei", "3d:koup-koup", "3d:koup-koup-fruits-pei", "3d:cascade-pei-v2", "3d:match3-pei", "3d:kass-koko-v2", "3d:bichik-rush-v2",
      "3d:marche-des-jus-v2", "3d:koup-kann-v2", "3d:mariaz-la-vanille-v2", "3d:koup-rougail-v2",
      "3d:zardin-pei", "3d:kwworld-marcheur", "3d:paille-en-queue", "3d:ferme-pei", "3d:letchi-express", "3d:pete-petard-v3", "3d:bouclier-volcan-v2",
      "3d:tap-tap-moustik-v2", "3d:apres-cyclone", "3d:peche-riviere", "3d:canons-barachois",
      "3d:tresor-de-la-buse", "3d:tang-i-kour", "3d:pixel-pei",
      "fusion-pei", "bazar-krush", "marche-des-jus", "marchand-du-bazar", "rekolt-la",
      "ramasse-les-letchis", "coulee-de-lave", "cari-parfait", "potager-pei", "miel-pei",
      "jus-de-canne", "bonbons-coco", "ecailler-poisson", "atelier-cuisine-pei", "rougail-master",
      "marche-forain", "vanille-de-bourbon", "peche-au-gros", "maido-run", "paille-en-queue-glide",
      "fournaise-escape", "canyoning-trou-de-fer", "parapente-saint-leu", "moringue-battle",
      "traversee-gr-r2", "safari-endemique", "baleines-de-saint-gilles",
    ],
  },
  {
    id: "quiz", titre: "Quiz et devinettes", sous: "Ce que tu sais de La Réunion",
    couleur: "linear-gradient(135deg,#8fe0ff,#1e6ec8)", ico: "question", illu: "icon-quiz-devinettes",
    liens: [
      { href: "/jeux/quiz", titre: "Quiz Réunion", txt: "Des questions sur l'île, par thème.", ico: "question" },
      { href: "/jeux/devine-vite", titre: "Dévine vite !", txt: "Fais deviner un mot sans le dire.", ico: "bulles" },
    ],
    jeux: ["kosa-in-shoz", "3d:kosa-in-shoz", "kel-fri-sa", "sirandane-duel", "gardiens-de-l-ile", "trie-le-bazar"],
  },
  {
    id: "mots", titre: "Mots et créole", sous: "Jouer avec la langue",
    couleur: "linear-gradient(135deg,#c9a8ff,#6a35b8)", ico: "lettres", illu: "icon-mots-creole",
    liens: [
      { href: "/jeux/mots-fleches", titre: "Mo fléshé", txt: "Les mots fléchés en créole réunionnais.", ico: "grille" },
    ],
    jeux: ["zarlor", "3d:mot-pei", "let-melanze", "expressions-a-recoller", "zistoir-dominos", "mo-du-jour"],
  },
  {
    id: "patrimoine", titre: "Mémoire et patrimoine", sous: "Ce que les gramoun nous ont laissé",
    couleur: "linear-gradient(135deg,#f4c27a,#8a4b1f)", ico: "kaz", illu: "icon-memoire-patrimoine",
    jeux: [
      "nout-leritaz", "memory-pei", "memory-lontan", "puzzle-pei", "3d:blocs-de-kaz", "3d:kaz-gramoun",
      "3d:ma-kaz-liberte", "3d:desanm-1848", "traces-des-libres", "case-bleue", "kabar-marmay",
      "usine-de-canne", "ti-train-lontan",
    ],
  },
  {
    id: "strategie", titre: "Stratégie", sous: "Réfléchir un coup à l'avance",
    couleur: "linear-gradient(135deg,#9aa8ff,#4a4ab0)", ico: "de",
    jeux: ["2048-pei", "3d:zoizodoku", "3d:route-littoral", "3d:kar-pei", "cyclone-alerte", "tisaneur"],
  },
  {
    id: "famille", titre: "En famille", sous: "À plusieurs sur le même écran",
    couleur: "linear-gradient(135deg,#bff0a8,#2f9a4a)", ico: "famille",
    liens: [
      { href: "/jeux/famille", titre: "Jeux de famille", txt: "Quiz et Dévine vite ! à plusieurs, sur le même écran.", ico: "famille" },
    ],
    jeux: ["oussa-i-le", "3d:plas-pei"],
  },
];

/** Tous les jeux rangés dans une catégorie, sans doublon. */
export const REFS_RANGEES: string[] = [...new Set(CATEGORIES_ESPACE.flatMap((c) => c.jeux || []))];

export type CarteJeuEspace = {
  ref: string;
  id: string;
  troisD: boolean;
  titre: string;
  accroche: string;
  href: string;
  image: string | null;
  vignette?: string;
  fond: string;
  /** Jeu encore en chantier : visible seulement de l'éditeur. */
  chantier: boolean;
};

/** Toutes les références du code, 3D puis 2D. */
const TOUTES_REFS: string[] = [...JEUX_3D.map((j) => `3d:${j.id}`), ...CATALOGUE.map((j) => j.id)];

/** La carte d'un jeu à partir de sa référence. Renvoie null si le jeu n'existe pas,
 *  ou s'il est encore en chantier et qu'on n'est pas éditeur. */
export function carteJeu(ref: string, admin = false): CarteJeuEspace | null {
  const troisD = ref.startsWith("3d:");
  const id = troisD ? ref.slice(3) : ref;
  const j = troisD ? JEUX_3D.find((x) => x.id === id) : CATALOGUE.find((x) => x.id === id);
  if (!j) return null;
  const chantier = !jeuPublie(id, troisD);
  if (chantier && !admin) return null;
  const f = ficheStudio(id);
  // Les captures d'écran soignées de la fiche passent devant la vignette du catalogue.
  const capture = f && aCaptures(id) ? imageStudio(id, f.vedette) : null;
  return {
    ref, id, troisD, titre: j.titre, accroche: j.accroche,
    href: troisD ? `/jeux/3d/${id}` : `/jeux/${id}`,
    image: capture || (j as { image?: string }).image || null,
    vignette: troisD ? undefined : (j as { vignette?: string }).vignette || undefined,
    fond: j.fond, chantier,
  };
}

/** Les cartes d'une catégorie, dans l'ordre écrit. */
export function cartesDe(cat: CategorieEspace, admin = false): CarteJeuEspace[] {
  return (cat.jeux || []).map((r) => carteJeu(r, admin)).filter((c): c is CarteJeuEspace => !!c);
}

/** Les jeux ouverts qui ne sont dans aucune catégorie : ils apparaissent quand même,
 *  pour qu'un jeu tout neuf ne reste jamais invisible. */
export function encoreDesJeux(admin = false): CarteJeuEspace[] {
  const rangees = new Set(REFS_RANGEES);
  return TOUTES_REFS.filter((r) => !rangees.has(r))
    .map((r) => carteJeu(r, admin))
    .filter((c): c is CarteJeuEspace => !!c)
    .sort((a, b) => (DERNIERE_FUSION[b.ref]?.date ?? "").localeCompare(DERNIERE_FUSION[a.ref]?.date ?? ""));
}

/** Les jeux ouverts les plus récemment mis en ligne, le plus neuf d'abord. */
export function nouveautes(admin = false, combien = 6): CarteJeuEspace[] {
  return TOUTES_REFS
    .map((r) => carteJeu(r, admin))
    .filter((c): c is CarteJeuEspace => !!c && !c.chantier && !!DERNIERE_FUSION[c.ref])
    .sort((a, b) => (DERNIERE_FUSION[b.ref]?.date ?? "").localeCompare(DERNIERE_FUSION[a.ref]?.date ?? ""))
    .slice(0, combien);
}

/** Les adresses des jeux 2D ouverts, pour le bouton « Jouer sans connexion ». */
export function urlsHorsLigne(): string[] {
  return CATALOGUE.filter((j) => !j.troisD && jeuPublie(j.id)).map((j) => `/jeux/${j.id}`);
}

/** Tous les jeux ouverts, pour la recherche de l'accueil. */
export function jeuxOuverts(): { href: string; titre: string; accroche: string }[] {
  return TOUTES_REFS
    .map((r) => carteJeu(r, false))
    .filter((c): c is CarteJeuEspace => !!c)
    .map((c) => ({ href: c.href, titre: c.titre, accroche: c.accroche }));
}
