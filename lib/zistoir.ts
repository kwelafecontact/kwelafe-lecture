// Fabrique à zistoir péi : l'enfant choisit un héros, un lieu, un compagnon et un objet, puis lit son histoire.
// 29/11/2026 : les histoires passaient trop vite, elles tiennent maintenant en dix pages.
export type Choix = { id: string; nom: string; emoji: string; image?: string };
export const HEROS: (Choix & { il: string; le: string })[] = [
  { id: "lina", nom: "Lina", emoji: "👧🏽", image: "/kwelafe/heros/heros-lina.webp", il: "elle", le: "la" },
  { id: "noa", nom: "Noa", emoji: "👦🏽", image: "/kwelafe/heros/heros-noa.webp", il: "il", le: "le" },
  { id: "timeo", nom: "Timéo", emoji: "🧢", image: "/kwelafe/heros/heros-timeo.webp", il: "il", le: "le" },
];
export const LIEUX: (Choix & { a: string; route: string; decor: string; merveille: string; defi: string; fin: string })[] = [
  {
    id: "volcan", a: "au volcan", nom: "le volcan", emoji: "🌋", image: "/kwelafe/lieux/lieu-volcan.webp",
    route: "La route monte, monte, monte, entre les champs de géranium et les nuages qui traînent.",
    decor: "au pied du Piton de la Fournaise, où la terre est noire et les fougères toutes douces",
    merveille: "Ils marchent sur la lave durcie, toute craquelée, et ça fait crac crac sous les chaussures.",
    defi: "un brouillard épais tombe d'un coup sur le sentier",
    fin: "le cratère s'allume en orange, comme une grande lampe pour leur dire au revoir",
  },
  {
    id: "lagon", a: "au lagon", nom: "le lagon", emoji: "🏝️", image: "/kwelafe/lieux/lieu-lagon.webp",
    route: "Le car jaune longe la mer, et par la fenêtre on voit déjà briller l'eau turquoise.",
    decor: "au bord du lagon de L'Hermitage, où l'eau est claire comme une vitre",
    merveille: "Ils mettent les pieds dans l'eau tiède, et des petits poissons jaunes viennent leur chatouiller les orteils.",
    defi: "la marée monte et cache le chemin de sable",
    fin: "une tortue verte sort la tête de l'eau pour les saluer",
  },
  {
    id: "mafate", a: "à Mafate", nom: "Mafate", emoji: "⛰️", image: "/kwelafe/lieux/lieu-mafate.webp",
    route: "Il faut descendre un long sentier en lacets, avec les remparts tout autour, et personne pour klaxonner.",
    decor: "dans le cirque de Mafate, où l'on marche à pied entre les îlets",
    merveille: "Ils passent un pont de bois au-dessus de la rivière, et en bas l'eau est verte comme du verre.",
    defi: "le sentier se sépare en trois et personne ne sait lequel prendre",
    fin: "les gramoun de l'îlet leur offrent un bon café et des bonbons piment",
  },
  {
    id: "foret", a: "dans la forêt de Bébour", nom: "la forêt de Bébour", emoji: "🌳", image: "/kwelafe/lieux/lieu-foret.webp",
    route: "La route traverse les Hauts, et la brume vient se poser doucement sur les vitres.",
    decor: "dans la forêt de Bébour-Bélouve, où les grands tamarins des Hauts dansent avec le vent",
    merveille: "Ils passent sous les fougères arborescentes, hautes comme des parasols géants, et tout est vert autour d'eux.",
    defi: "la pluie se met à tomber, fariné d'abord, puis très fort",
    fin: "un arc-en-ciel se pose juste au-dessus de la forêt",
  },
];
export const COMPAGNONS: (Choix & { il: string; rencontre: string; aide: string })[] = [
  {
    id: "pailleenqueue", il: "il", nom: "un paille-en-queue", emoji: "🐦", image: "/kwelafe/compagnons/compagnon-pailleenqueue.webp",
    rencontre: "Il tourne deux fois au-dessus de sa tête, puis se pose tout près, sans peur.",
    aide: "s'envole très haut, regarde partout, puis revient montrer le bon chemin avec sa longue queue blanche",
  },
  {
    id: "tangue", il: "il", nom: "un petit tang", emoji: "🦔", image: "/kwelafe/compagnons/compagnon-tang.webp",
    rencontre: "Il sort du bord du chemin en reniflant, les piquants un peu ébouriffés.",
    aide: "renifle le sol, trouve une trace et trottine devant en faisant de petits bruits",
  },
  {
    id: "tortue", il: "elle", nom: "une tortue", emoji: "🐢", image: "/kwelafe/compagnons/compagnon-tortue.webp",
    rencontre: "Elle avance tout doucement et laisse une jolie trace derrière elle.",
    aide: "avance doucement, sans jamais se presser, et rappelle à tout le monde que ti pa, ti pa, on arrive",
  },
  {
    id: "gecko", il: "il", nom: "un gecko vert", emoji: "🦎", image: "/kwelafe/compagnons/compagnon-gecko.webp",
    rencontre: "Il est posé sur une feuille, vert comme un bonbon, et il ne bouge pas d'un poil.",
    aide: "grimpe sur un tronc, voit loin, et fait signe avec sa petite patte",
  },
];
export const OBJETS: (Choix & { usage: string })[] = [
  { id: "lanterne", nom: "une lanterne", emoji: "🏮", image: "/kwelafe/objets/objet-lanterne.webp", usage: "allume la lanterne, dont la lumière douce chasse la peur" },
  { id: "carte", nom: "une vieille carte", emoji: "🗺️", image: "/kwelafe/objets/objet-carte.webp", usage: "déplie la vieille carte de gramoun, où le chemin apparaît, dessiné à la main" },
  { id: "tambour", nom: "un petit roulèr", emoji: "🥁", image: "/kwelafe/objets/objet-rouler.webp", usage: "joue quelques notes de maloya sur le petit roulèr, et tout le monde reprend courage" },
  { id: "panier", nom: "un panier de goûter", emoji: "🧺", image: "/kwelafe/objets/objet-panier.webp", usage: "ouvre le panier : bouchons, samoussas et letchis donnent des forces à toute l'équipe" },
];

export function histoire(h: (typeof HEROS)[number], l: (typeof LIEUX)[number], c: (typeof COMPAGNONS)[number], o: (typeof OBJETS)[number]) {
  const Il = h.il[0].toUpperCase() + h.il.slice(1);
  const Lui = c.il[0].toUpperCase() + c.il.slice(1);
  return {
    titre: `${h.nom} et ${c.nom} ${l.a}`,
    pages: [
      `Oté ! Ce matin-là, ${h.nom} se réveille avant le jour. ${Il} a une grande envie d'aventure. Dans son sac, ${h.il} glisse ${o.nom}. « Pran ali avèk ou », dit sa gramoun en souriant. « On ne sait jamais. »`,
      `${l.route} ${h.nom} chante tout bas, le nez contre la vitre. Le soleil monte doucement et l'air sent bon.`,
      `Et voilà. ${Il} arrive ${l.decor}. ${h.nom} respire un grand coup et ouvre bien les yeux. « Sa lé zoli ! »`,
      `C'est là que ${h.il} rencontre ${c.nom}. ${c.rencontre} « Ou vé vien avèk moin ? » demande ${h.nom}. Et voilà nos deux amis qui partent ensemble.`,
      `${l.merveille} Ils rient tous les deux. On dirait que la journée va être parfaite.`,
      `Mais soudain, ${l.defi}. Tout change d'un coup. Même les oiseaux se taisent.`,
      `${h.nom} s'arrête net. ${Il} a un petit peu peur, et son cœur bat très fort. « Koman nou va fé ? » murmure-t-${h.il}.`,
      `Alors ${c.nom} prend les choses en main. ${Lui} ${c.aide}. ${h.nom} regarde faire, les yeux tout ronds.`,
      `C'est le moment. ${h.nom} ${o.usage}. Petit à petit, le chemin redevient clair. Ti pa, ti pa, les voilà repartis.`,
      `Et au moment de rentrer, ${l.fin}. Le soir, à la maison, ${h.nom} raconte toute l'aventure. « Lé gayar, la vi ! » Et toi, avec qui partirais-tu à l'aventure ?`,
    ],
  };
}
