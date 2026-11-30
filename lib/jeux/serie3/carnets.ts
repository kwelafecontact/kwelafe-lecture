// Nout Léritaz : les modèles de carnets de recueil (45 carnets, un par souvenir à transmettre).
// Les questions sont posées par l'enfant au gramoun : on écrit sa parole, avec ses mots.
import D from "../serie2/donnees";
import { QUESTIONS_VIE } from "./memoire";

export type Feuillet = { q: string; aide: string };
export type Genre = "objet" | "recette" | "vie" | "tresor";
export type ModeleCarnet = {
  id: string; genre: Genre; titre: string; sous: string;
  image?: string; emoji?: string; note?: string; feuillets: Feuillet[];
};

export const GENRES: { id: Genre; nom: string; sous: string }[] = [
  { id: "objet", nom: "Objets lontan", sous: "Ce qu'il y avait dans la kaz d'autrefois" },
  { id: "recette", nom: "Recettes de famille", sous: "Les plats et les gestes de la table" },
  { id: "vie", nom: "Souvenirs de vie", sous: "L'école, les jeux, les cyclones, les fêtes" },
  { id: "tresor", nom: "Trésors de famille", sous: "Les mots, les histoires, les conseils" },
];

const AIDE = "Écris sa parole avec ses mots. Tu peux écrire en créole.";
const AIDE_PLUS = "Prends ton temps. S'il ou elle s'arrête, pose la question autrement.";
const slug = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const minus = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

function objets(): ModeleCarnet[] {
  return D.objets.map((o: { id: string; nom: string; fr: string }) => {
    const nom = minus(o.nom), pluriel = o.nom.startsWith("Les ");
    return {
      id: o.id, genre: "objet" as const, titre: o.nom, sous: o.fr, image: `/jeux/lontan/${o.id}.webp`,
      feuillets: [
        { q: `Comment appelait-on ${nom} chez toi ? Y avait-il un autre nom, en créole ?`, aide: "Écris le mot comme il ou elle le dit. Chaque famille a ses mots." },
        { q: `À quoi ${pluriel ? "servaient" : "servait"} ${nom} à la maison, et à quel moment de la journée ?`, aide: AIDE },
        { q: "Qui s'en servait chez toi, et comment fallait-il s'en occuper ?", aide: AIDE },
        { q: `Raconte-moi un souvenir avec ${nom}.`, aide: AIDE_PLUS },
        { q: "Qu'est-ce qu'on utilise à la place aujourd'hui ? Est-ce que ça te manque ?", aide: AIDE },
      ],
    };
  });
}

function recettes(): ModeleCarnet[] {
  return D.recettes.map((r: { nom: string; fr: string }) => ({
    id: "rec-" + slug(r.fr), genre: "recette" as const, titre: r.nom, sous: r.fr, emoji: "🍲",
    feuillets: [
      { q: `Qui faisait « ${r.nom} » chez toi, et pour quelle occasion ?`, aide: AIDE },
      { q: "Qu'est-ce qu'on mettait dedans, chez vous ? Dis-moi tout, même ce qui n'est pas dans les livres.", aide: "Écris les ingrédients comme la famille les dit, avec les quantités à l'œil si c'est ainsi." },
      { q: "Quel est le geste ou le secret de la famille pour la réussir ?", aide: AIDE_PLUS },
      { q: "Avec quoi la mangeait-on, et qui était autour de la table ?", aide: AIDE },
      { q: `Raconte-moi un souvenir de table autour de « ${r.nom} ».`, aide: AIDE_PLUS },
    ],
  }));
}

const PLUS_VIE: Record<string, [string, string]> = {
  "L'école lontan": ["Y a-t-il une leçon, une chanson ou une poésie que tu te rappelles encore ?", "Comment s'appelait ton maître ou ta maîtresse ? Que disait-il ou elle ?"],
  "Les jeux lontan": ["Y avait-il une chanson ou une comptine pour jouer ?", "Avec qui jouais-tu, et où ?"],
  "Les cyclones": ["Qu'est-ce que les voisins faisaient ensemble après le cyclone ?", "Quel conseil donnerais-tu aux enfants pour bien se préparer ?"],
  "La langue créole": ["Y a-t-il un mot qu'on utilise seulement chez nous, dans la famille ?", "Qui te parlait créole, et à quel moment ?"],
  "Les fêtes": ["Qui venait à la maison ces jours-là ?", "Y a-t-il une tradition de la famille qu'on devrait garder ?"],
  "Le quartier": ["Qui étaient les voisins, et que faisait-on ensemble ?", "Où se retrouvait-on le soir ?"],
};

function vie(): ModeleCarnet[] {
  return QUESTIONS_VIE.map((v) => ({
    id: "vie-" + slug(v.theme), genre: "vie" as const, titre: v.theme, sous: "Ce que les gramoun ont vécu", emoji: v.emoji,
    feuillets: [...v.qs, ...(PLUS_VIE[v.theme] || [])].map((q, i) => ({ q, aide: i === 2 || i === 3 ? AIDE_PLUS : AIDE })),
  }));
}

const f = (q: string, aide = AIDE): Feuillet => ({ q, aide });

const TRESORS: ModeleCarnet[] = [
  { id: "tr-mots", genre: "tresor", titre: "Les mots de chez nous", sous: "Les mots et les expressions de la famille", emoji: "🗣️", feuillets: [
    f("Y a-t-il un mot qu'on utilise seulement dans la famille ? D'où vient-il ?", "Écris le mot comme tu l'entends, puis ce qu'il veut dire."),
    f("Quel mot créole te venait le plus souvent quand tu étais petit ?"),
    f("Quelle expression répétait ta maman, ton papa ou ta grand-mère à chaque fois ?"),
    f("Y a-t-il un mot qu'on n'entend presque plus aujourd'hui ?"),
    f("Comment as-tu appris à parler créole, et avec qui ?", AIDE_PLUS),
  ] },
  { id: "tr-sirandanes", genre: "tresor", titre: "Sirandanes et proverbes", sous: "Ce qu'on se disait pour jouer et pour apprendre", emoji: "🧩", feuillets: [
    f("Connais-tu une sirandane ? Dis-la-moi, mot pour mot.", "Écris-la comme il ou elle la dit."),
    f("Quelle est la réponse, et qui te l'avait apprise ?"),
    f("Quel proverbe te répétait-on souvent ?"),
    f("Que veut-il dire pour toi aujourd'hui ?", AIDE_PLUS),
    f("Y avait-il un moment pour dire des sirandanes : la veillée, un repas, un voyage ?"),
  ] },
  { id: "tr-chansons", genre: "tresor", titre: "Les chansons de la maison", sous: "Berceuses, séga, maloya et chansons d'autrefois", emoji: "🎶", feuillets: [
    f("Quelle chanson ou quelle berceuse te chantait-on quand tu étais petit ?", "Écris le titre, ou raconte la chanson avec tes mots. Pas besoin de tout recopier."),
    f("Qui la chantait, et à quel moment de la journée ?"),
    f("Y avait-il de la musique à la maison : la radio, le séga, le maloya ? Qui en jouait ?"),
    f("Quelle chanson te fait encore penser à ton enfance ?", AIDE_PLUS),
    f("Peux-tu me chanter ou me dire un petit passage ? Écris ce que tu retiens.", AIDE_PLUS),
  ] },
  { id: "tr-zistoir", genre: "tresor", titre: "Les zistoir du soir", sous: "Les histoires racontées à la veillée", emoji: "📖", feuillets: [
    f("Quelle histoire te racontait-on le soir, à la veillée ?"),
    f("Qui la racontait, et où se rassemblait-on ?"),
    f("Raconte-moi cette histoire avec tes mots.", "Écris le début, le milieu et la fin. Tu peux continuer sur une autre feuille plus tard."),
    f("Y avait-il une histoire pour faire rire, ou une autre pour faire frissonner ?", AIDE_PLUS),
    f("Qu'est-ce qu'on voulait t'apprendre avec cette histoire ?", AIDE_PLUS),
  ] },
  { id: "tr-metier", genre: "tresor", titre: "Le métier de la famille", sous: "Le travail de ceux d'avant", emoji: "🧰", feuillets: [
    f("Quel métier faisaient tes parents ou tes grands-parents ?"),
    f("À quoi ressemblait une journée de travail ?"),
    f("Quels outils ou quels gestes fallait-il connaître ?"),
    f("Qu'est-ce qui était le plus dur, et qu'est-ce qui rendait fier ?", AIDE_PLUS),
    f("Quel métier as-tu fait toi-même, et qui t'a appris ?"),
  ] },
  { id: "tr-tisanes", genre: "tresor", titre: "Les tisanes de la maison", sous: "Les plantes de la kaz et de la cour", emoji: "🌿",
    note: "C'est un carnet de mémoire, pas un conseil de santé. On ne prépare jamais une tisane sans un adulte, et on demande l'avis d'un médecin ou d'un pharmacien.",
    feuillets: [
      f("Quelles plantes y avait-il dans la cour, le jardin ou autour de la maison ?"),
      f("Quelle tisane buvait-on, et pour quelle occasion ?"),
      f("Comment s'appelait la plante en créole ?", "Écris le nom comme il ou elle le dit."),
      f("Qui connaissait bien les plantes, et qui te les a montrées ?"),
      f("Qu'est-ce que tu voudrais qu'on garde de ces connaissances ?", AIDE_PLUS),
    ] },
  { id: "tr-gestes", genre: "tresor", titre: "Les gestes d'autrefois", sous: "Piler, tresser, laver, allumer le feu", emoji: "🧺", feuillets: [
    f("Quel geste d'autrefois sais-tu faire que les enfants ne savent plus ?", "Par exemple piler, tresser, laver au bassin, allumer le feu."),
    f("Qui te l'a appris, et à quel âge ?"),
    f("Explique-moi comment on fait, étape par étape.", "Écris dans l'ordre : d'abord, ensuite, enfin."),
    f("À quoi ça servait dans la vie de tous les jours ?"),
    f("On le fait ensemble un jour ? Quand ?", "Note la date que vous choisissez."),
  ] },
  { id: "tr-nom", genre: "tresor", titre: "L'histoire de notre nom", sous: "Les noms, les prénoms et les surnoms", emoji: "🌳", feuillets: [
    f("D'où vient notre nom de famille, à ce que tu sais ?"),
    f("Y a-t-il un surnom dans la famille ? D'où vient-il ?"),
    f("Pourquoi t'a-t-on donné ton prénom ?"),
    f("Quels prénoms reviennent souvent dans la famille ?"),
    f("Que sais-tu de ceux de la famille qui sont venus avant nous ?", AIDE_PLUS),
  ] },
  { id: "tr-photo", genre: "tresor", titre: "Une photo qui raconte", sous: "Une image ancienne et son histoire", emoji: "📷",
    note: "Choisis une photo de la famille, avec l'accord de la personne qui la garde, et regarde-la ensemble.",
    feuillets: [
      f("Qui est sur cette photo ?"),
      f("Quand et où a-t-elle été prise ?"),
      f("Que se passait-il ce jour-là ?", AIDE_PLUS),
      f("Que portaient-ils ? Que voit-on autour d'eux ?"),
      f("Pourquoi tiens-tu à cette photo ?", AIDE_PLUS),
    ] },
  { id: "tr-conseils", genre: "tresor", titre: "Les conseils de gramoun", sous: "Ce qu'on m'a appris", emoji: "🌱", feuillets: [
    f("Quel est le meilleur conseil qu'on t'ait donné ?"),
    f("Qui te l'a donné, et à quel moment ?"),
    f("Quelle leçon la vie t'a-t-elle apprise toute seule ?", AIDE_PLUS),
    f("Qu'est-ce qui rend une famille unie, selon toi ?", AIDE_PLUS),
    f("Quel conseil aimerais-tu donner aux enfants d'aujourd'hui ?"),
  ] },
];

/** Les 45 modèles, dans l'ordre de l'étagère. */
export function catalogueCarnets(): ModeleCarnet[] {
  return [...objets(), ...recettes(), ...vie(), ...TRESORS];
}

export const QUESTION_MOT = "Pour finir : qu'est-ce que tu voudrais que les enfants n'oublient jamais ?";
export const QUESTION_PROMESSE = "À qui vas-tu raconter tout cela à ton tour ?";
