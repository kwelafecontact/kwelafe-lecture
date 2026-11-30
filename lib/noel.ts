// Kalandriyé Kwélafé : le calendrier de décembre. Une case par jour du 1er au 24, qui s'ouvre
// le jour venu et reste ouverte ensuite, pour que personne ne soit puni d'arriver en retard.
// Tout ce qu'il y a derrière existe déjà dans l'app et est gratuit : rien n'est inventé ici,
// et aucune page de la bibliothèque n'est donnée au-delà de l'extrait déjà prévu.
import D from "./jeux/serie2/donnees";
import { KONE } from "./decouvrir";
import { DESSINS } from "./coloriages";

export type Case = {
  jour: number;
  eyebrow: string;
  titre: string;
  texte: string;
  reponse?: string;
  lien?: { nom: string; href: string };
  couleur: string;
};

const ROUGE = "#c8361d", VERT = "#254b3d", BLEU = "#1f6fb2", OR = "#e8a200", VIOLET = "#7a2e8f", LAGON = "#0f7c99";

const sir = (i: number, couleur: string): Omit<Case, "jour"> => {
  const s = D.sirandanes[i];
  return {
    eyebrow: "Kosa in shoz ?", titre: "Une sirandane", texte: `${s.q}\n${s.fr}`,
    reponse: s.rep ? `${s.rep} (${s.repFr})` : s.repFr,
    lien: { nom: "Jouer aux sirandanes", href: "/jeux" }, couleur,
  };
};
const mot = (i: number, couleur: string): Omit<Case, "jour"> => {
  const z = D.zarlor[i];
  return {
    eyebrow: "Le mot péi", titre: z.mot, texte: z.indice, reponse: z.sens,
    lien: { nom: "Apprendre le créole", href: "/apprendre" }, couleur,
  };
};
const kone = (i: number, couleur: string): Omit<Case, "jour"> => ({
  eyebrow: "Ou té koné ?", titre: KONE[i].titre, texte: KONE[i].texte,
  lien: { nom: "En découvrir d'autres", href: "/decouvrir?r=kone" }, couleur,
});
const colorie = (id: string, couleur: string): Omit<Case, "jour"> => {
  const d = DESSINS.find((x) => x.id === id);
  return {
    eyebrow: "À colorier", titre: d?.titre || "Un coloriage", texte: d?.legende || "Choisis tes couleurs et touche le dessin.",
    lien: { nom: "Ouvrir l'atelier", href: "/enfants/coloriage" }, couleur,
  };
};
const jeu = (titre: string, texte: string, href: string, couleur: string): Omit<Case, "jour"> => ({
  eyebrow: "Un jeu péi", titre, texte, lien: { nom: "Jouer", href }, couleur,
});
const ousuis = (i: number, couleur: string): Omit<Case, "jour"> => {
  const l = D.lieux[i];
  return {
    eyebrow: "Où suis-je ?", titre: "Devine l'endroit", texte: l.indices.join("\n"),
    reponse: `${l.nom}. ${l.info}`, lien: { nom: "Voir la carte", href: "/decouvrir?r=carte" }, couleur,
  };
};

const CONTENU: Omit<Case, "jour">[] = [
  sir(43, ROUGE),                       // 1  le letchi : robe rouge, jupon blanc
  colorie("letchi", VERT),              // 2
  jeu("Koup Koup 2 foi", "Coupe les fruits et légumes péi en vraie 3D, puis recoupe les morceaux.", "/jeux/3d/koup-koup", BLEU), // 3
  mot(55, OR),                          // 4  Lètshi
  kone(11, VIOLET),                     // 5  Noël en plein été
  sir(57, LAGON),                       // 6  l'ananas
  ousuis(4, VERT),                      // 7  Hell-Bourg
  colorie("kaz-creole", ROUGE),         // 8
  mot(71, BLEU),                        // 9  Samousa
  jeu("Rékolt la !", "Ramasse les bons fruits et évite les guêpes.", "/jeux/rekolt-la", OR), // 10
  sir(45, ROUGE),                       // 11 le piment
  kone(6, VERT),                        // 12 la vanille vient du Mexique
  mot(72, VIOLET),                      // 13 Boukané
  colorie("vanille", LAGON),            // 14
  sir(40, BLEU),                        // 15 la noix de coco
  jeu("Memory péi", "Retrouve les paires de fruits et légumes de l'île.", "/jeux/memory-pei", ROUGE), // 16
  mot(44, OR),                          // 17 Marmay
  sir(18, VERT),                        // 18 l'escargot
  colorie("paille-en-queue", BLEU),     // 19
  {                                     // 20 Désanm
    eyebrow: "20 Désanm", titre: "Fèt Kaf", couleur: ROUGE,
    texte: "L'abolition de l'esclavage, proclamée par Sarda Garriga le 20 décembre 1848. Jour férié à La Réunion depuis 1983. On allume les feux, on danse le maloya, on mange ensemble, et on se souvient.",
    reponse: "Maloya : musique, chant et danse. Inscrit au patrimoine culturel immatériel de l'humanité par l'UNESCO depuis 2009.",
    lien: { nom: "Les rendez-vous péi", href: "/decouvrir" },
  },
  sir(32, VIOLET),                      // 21 le riz
  mot(26, LAGON),                       // 22 Kabar
  jeu("Nouvel an", "Le Barachois de nuit : les feux se mirent dans la mer. Attention à la dynamite !", "/jeux/3d/pete-petard-v3", OR), // 23
  {                                     // 24
    eyebrow: "Bon Nwèl", titre: "30 contes de Noël à La Réunion", couleur: ROUGE,
    texte: "Trente histoires de Noël péi, avec Lina, Noa et Timéo. Les premières pages sont offertes à tout le monde, aujourd'hui comme les autres jours.",
    lien: { nom: "Commencer à lire", href: "/livre/30-contes-de-noel-a-la-reunion" },
  },
];

export const CASES: Case[] = CONTENU.map((c, k) => ({ ...c, jour: k + 1 }));

/** Le jour du mois à La Réunion (UTC+4). En dehors de décembre, 0. */
export function jourDecembre(maintenant = Date.now()) {
  const d = new Date(maintenant + 4 * 3600 * 1000);
  return d.getUTCMonth() === 11 ? d.getUTCDate() : 0;
}

/** Le calendrier s'affiche tout décembre, et reste consultable jusqu'au 31. */
export const calendrierOuvert = (maintenant = Date.now()) => jourDecembre(maintenant) > 0;

/** Le bandeau de l'accueil s'affiche dès la veille du lancement (fin novembre) et tout décembre. */
export function bandeauNoelVisible(maintenant = Date.now()) {
  const d = new Date(maintenant + 4 * 3600 * 1000);
  return d.getUTCMonth() === 11 || (d.getUTCMonth() === 10 && d.getUTCDate() >= 25);
}
