// Fabrique à zistoir péi : l'enfant choisit un héros, un lieu, un compagnon et un objet, puis lit son histoire.
export type Choix = { id: string; nom: string; emoji: string; image?: string };
export const HEROS: (Choix & { il: string; le: string })[] = [
  { id: "lina", nom: "Lina", emoji: "👧🏽", image: "/kwelafe/heros/heros-lina.webp", il: "elle", le: "la" },
  { id: "noa", nom: "Noa", emoji: "👦🏽", image: "/kwelafe/heros/heros-noa.webp", il: "il", le: "le" },
  { id: "timeo", nom: "Timéo", emoji: "🧢", image: "/kwelafe/heros/heros-timeo.webp", il: "il", le: "le" },
];
export const LIEUX: (Choix & { a: string; decor: string; defi: string; fin: string })[] = [
  { id: "volcan", a: "au volcan", nom: "le volcan", emoji: "🌋", image: "/kwelafe/lieux/lieu-volcan.webp", decor: "au pied du Piton de la Fournaise, où la terre est noire et les fougères toutes douces", defi: "un brouillard épais tombe d'un coup sur le sentier", fin: "le cratère s'allume en orange, comme une grande lampe pour leur dire au revoir" },
  { id: "lagon", a: "au lagon", nom: "le lagon", emoji: "🏝️", image: "/kwelafe/lieux/lieu-lagon.webp", decor: "au bord du lagon de L'Hermitage, où l'eau est claire comme une vitre", defi: "la marée monte et cache le chemin de sable", fin: "une tortue verte sort la tête de l'eau pour les saluer" },
  { id: "mafate", a: "à Mafate", nom: "Mafate", emoji: "⛰️", image: "/kwelafe/lieux/lieu-mafate.webp", decor: "dans le cirque de Mafate, où l'on marche à pied entre les îlets", defi: "le sentier se sépare en trois et personne ne sait lequel prendre", fin: "les gramoun de l'îlet leur offrent un bon café et des bonbons piment" },
  { id: "foret", a: "dans la forêt de Bébour", nom: "la forêt de Bébour", emoji: "🌳", image: "/kwelafe/lieux/lieu-foret.webp", decor: "dans la forêt de Bébour-Bélouve, où les grands tamarins des Hauts dansent avec le vent", defi: "la pluie se met à tomber, fariné d'abord, puis très fort", fin: "un arc-en-ciel se pose juste au-dessus de la forêt" },
];
export const COMPAGNONS: (Choix & { aide: string })[] = [
  { id: "pailleenqueue", nom: "un paille-en-queue", emoji: "🐦", image: "/kwelafe/compagnons/compagnon-pailleenqueue.webp", aide: "s'envole très haut, regarde partout, puis revient montrer le bon chemin avec sa longue queue blanche" },
  { id: "tangue", nom: "un petit tang", emoji: "🦔", image: "/kwelafe/compagnons/compagnon-tang.webp", aide: "renifle le sol, trouve une trace et trottine devant en faisant de petits bruits" },
  { id: "tortue", nom: "une tortue", emoji: "🐢", image: "/kwelafe/compagnons/compagnon-tortue.webp", aide: "avance doucement, sans jamais se presser, et rappelle à tout le monde que ti pa, ti pa, on arrive" },
  { id: "gecko", nom: "un gecko vert", emoji: "🦎", image: "/kwelafe/compagnons/compagnon-gecko.webp", aide: "grimpe sur un tronc, voit loin, et fait signe avec sa petite patte" },
];
export const OBJETS: (Choix & { usage: string })[] = [
  { id: "lanterne", nom: "une lanterne", emoji: "🏮", image: "/kwelafe/objets/objet-lanterne.webp", usage: "allume la lanterne, et sa lumière douce chasse la peur" },
  { id: "carte", nom: "une vieille carte", emoji: "🗺️", image: "/kwelafe/objets/objet-carte.webp", usage: "déplie la vieille carte de gramoun, et le chemin apparaît, dessiné à la main" },
  { id: "tambour", nom: "un petit roulèr", emoji: "🥁", image: "/kwelafe/objets/objet-rouler.webp", usage: "joue quelques notes de maloya sur le petit roulèr, et tout le monde reprend courage" },
  { id: "panier", nom: "un panier de goûter", emoji: "🧺", image: "/kwelafe/objets/objet-panier.webp", usage: "ouvre le panier : bouchons, samoussas et letchis donnent des forces à toute l'équipe" },
];

export function histoire(h: (typeof HEROS)[number], l: (typeof LIEUX)[number], c: (typeof COMPAGNONS)[number], o: (typeof OBJETS)[number]) {
  const Il = h.il[0].toUpperCase() + h.il.slice(1);
  return {
    titre: `${h.nom} et ${c.nom} ${l.a}`,
    pages: [
      `Oté ! Ce matin-là, ${h.nom} se réveille avec une grande envie d'aventure. Dans son sac, ${h.il} glisse ${o.nom}. « On ne sait jamais », dit sa gramoun en souriant.`,
      `${Il} part ${l.decor}. En chemin, ${h.il} rencontre ${c.nom}. « Ou vé vien avèk moin ? » demande ${h.nom}. Et voilà nos deux amis qui avancent ensemble.`,
      `Mais soudain, ${l.defi}. ${h.nom} s'arrête. ${Il} a un petit peu peur. « Koman nou va fé ? »`,
      `Alors ${c.nom} ${c.aide}. Et ${h.nom} ${o.usage}.`,
      `Ensemble, ils retrouvent leur chemin. Et au moment de rentrer, ${l.fin}. ${h.nom} sourit : « Lé gayar, la vi ! »`,
      `Le soir, ${h.nom} raconte tout à sa famille. Et toi, avec qui partirais-tu à l'aventure ?`,
    ],
  };
}
