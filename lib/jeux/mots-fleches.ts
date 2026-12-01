// Mo fléshé : les grilles de mots fléchés en créole réunionnais.
// Fabriquées une fois pour toutes à partir des « zarlor » de nos livres (lib/jeux/serie2),
// puis vérifiées : toute suite de deux lettres ou plus est bien un mot du lexique.
// Les accents ne sont pas écrits dans la grille, comme dans tous les mots fléchés ;
// le mot complet, dans la graphie de l'Académie, s'affiche quand il est trouvé.

export type DefFlechee = {
  /** Case de la définition. Le mot part de la case d'à côté : à droite si sens « h », en dessous si sens « v ». */
  r: number; c: number; sens: "h" | "v";
  /** Le mot dans la graphie de l'Académie, et sa forme sans accents telle qu'elle s'écrit dans la grille. */
  mot: string; grille: string;
  /** Ce que le mot veut dire en français, et la définition à deviner. */
  sensFr: string; indice: string;
};
export type GrilleFlechee = { id: string; nom: string; lignes: string[]; defs: DefFlechee[] };

export const GRILLES: GrilleFlechee[] = [
  {
    id: "g1", nom: "Le bazar",
    lignes: [".........", ".KOKO....", ".A.A..M.S", ".N.BATO.I", ".A.A..U.T", ".R.R..K.R", "..T.SHAPO", ".ROSH.T.U", "..M.I...Y", ".KAFE....", "..T.N...."],
    defs: [
      { r: 0, c: 1, sens: "v", mot: "Kanar", grille: "KANAR", sensFr: "le canard", indice: "Il nage dans la mare et fait coin-coin." },
      { r: 0, c: 3, sens: "v", mot: "Kabar", grille: "KABAR", sensFr: "la fête maloya", indice: "On y chante et on y danse jusqu'au matin." },
      { r: 1, c: 0, sens: "h", mot: "Koko", grille: "KOKO", sensFr: "la noix de coco", indice: "Son eau se boit fraîche sur la plage." },
      { r: 1, c: 6, sens: "v", mot: "Moukat", grille: "MOUKAT", sensFr: "la moquerie", indice: "Une taquinerie lancée entre amis." },
      { r: 1, c: 8, sens: "v", mot: "Sitrouy", grille: "SITROUY", sensFr: "la citrouille", indice: "Le bœuf reste en place, la corde marche." },
      { r: 3, c: 2, sens: "h", mot: "Bato", grille: "BATO", sensFr: "le bateau", indice: "Il part pêcher au large." },
      { r: 5, c: 2, sens: "v", mot: "Tomat", grille: "TOMAT", sensFr: "la tomate", indice: "Robe verte, culotte rouge." },
      { r: 5, c: 4, sens: "v", mot: "Shien", grille: "SHIEN", sensFr: "le chien", indice: "Il garde la cour et aboie la nuit." },
      { r: 6, c: 3, sens: "h", mot: "Shapo", grille: "SHAPO", sensFr: "le chapeau", indice: "En haut il est plein, par terre il est vide." },
      { r: 7, c: 0, sens: "h", mot: "Rosh", grille: "ROSH", sensFr: "la roche", indice: "Dure comme une pierre de la rivière." },
      { r: 9, c: 0, sens: "h", mot: "Kafé", grille: "KAFE", sensFr: "le café", indice: "On le boit noir et sucré le matin." },
    ],
  },
  {
    id: "g2", nom: "La kaz",
    lignes: [".........", ".........", "..DALON..", "..O......", "..ROSH..B", "..I.A.M.O", ".S..M.A.U", ".O.BOURIK", ".S..U.M.A", ".I..SHIEN", ".SEGA.T.E"],
    defs: [
      { r: 1, c: 2, sens: "v", mot: "Dori", grille: "DORI", sensFr: "le riz", indice: "Le compagnon de tous les caris." },
      { r: 2, c: 1, sens: "h", mot: "Dalon", grille: "DALON", sensFr: "l'ami, le copain", indice: "Celui avec qui on fait les quatre cents coups." },
      { r: 3, c: 4, sens: "v", mot: "Samousa", grille: "SAMOUSA", sensFr: "le samoussa", indice: "Un triangle croustillant et pimenté." },
      { r: 3, c: 8, sens: "v", mot: "Boukané", grille: "BOUKANE", sensFr: "le boucané", indice: "Viande fumée au-dessus du feu." },
      { r: 4, c: 1, sens: "h", mot: "Rosh", grille: "ROSH", sensFr: "la roche", indice: "Dure comme une pierre de la rivière." },
      { r: 4, c: 6, sens: "v", mot: "Marmit", grille: "MARMIT", sensFr: "la marmite", indice: "Le cari mijote dedans." },
      { r: 5, c: 1, sens: "v", mot: "Sosis", grille: "SOSIS", sensFr: "la saucisse", indice: "Elle finit en rougail." },
      { r: 7, c: 2, sens: "h", mot: "Bourik", grille: "BOURIK", sensFr: "l'âne", indice: "Têtu, il refuse d'avancer." },
      { r: 9, c: 3, sens: "h", mot: "Shien", grille: "SHIEN", sensFr: "le chien", indice: "Il garde la cour et aboie la nuit." },
      { r: 10, c: 0, sens: "h", mot: "Séga", grille: "SEGA", sensFr: "le séga", indice: "La danse qu'on danse en tournant." },
    ],
  },
  {
    id: "g3", nom: "Dann zardin",
    lignes: [".........", "..ROSH...", "....H....", ".PAPAY.M.", ".I..P..A.", ".S.SOLEY.", ".T.H.A.I.", ".A.A.K...", ".SITROUY.", ".....U...", "...FARINE"],
    defs: [
      { r: 0, c: 4, sens: "v", mot: "Shapo", grille: "SHAPO", sensFr: "le chapeau", indice: "En haut il est plein, par terre il est vide." },
      { r: 1, c: 1, sens: "h", mot: "Rosh", grille: "ROSH", sensFr: "la roche", indice: "Dure comme une pierre de la rivière." },
      { r: 2, c: 1, sens: "v", mot: "Pistas", grille: "PISTAS", sensFr: "l'arachide", indice: "On casse sa coque pour la manger." },
      { r: 2, c: 7, sens: "v", mot: "Mayi", grille: "MAYI", sensFr: "le maïs", indice: "Sa barbe se boit en tisane." },
      { r: 3, c: 0, sens: "h", mot: "Papay", grille: "PAPAY", sensFr: "la papaye", indice: "Ses graines noires sont nombreuses." },
      { r: 4, c: 3, sens: "v", mot: "Shat", grille: "SHAT", sensFr: "le chat", indice: "Il ronronne sur la varangue." },
      { r: 4, c: 5, sens: "v", mot: "Lakour", grille: "LAKOUR", sensFr: "la cour", indice: "La vraie pièce à vivre de la kaz lontan." },
      { r: 5, c: 2, sens: "h", mot: "Solèy", grille: "SOLEY", sensFr: "le soleil", indice: "Il chauffe fort à midi." },
      { r: 8, c: 0, sens: "h", mot: "Sitrouy", grille: "SITROUY", sensFr: "la citrouille", indice: "Le bœuf reste en place, la corde marche." },
      { r: 10, c: 2, sens: "h", mot: "Farine", grille: "FARINE", sensFr: "la farine", indice: "Ce qui est noir deviendra blanc." },
    ],
  },
  {
    id: "g4", nom: "Lontan",
    lignes: [".........", ".K.ZOURIT", ".O.A....O", ".KANN...M", ".O.A.SEGA", "...N.H..T", "..PAPANG.", ".....P.O.", ".GRAMOUN.", ".......I.", "........."],
    defs: [
      { r: 0, c: 1, sens: "v", mot: "Koko", grille: "KOKO", sensFr: "la noix de coco", indice: "Son eau se boit fraîche sur la plage." },
      { r: 0, c: 3, sens: "v", mot: "Zanana", grille: "ZANANA", sensFr: "l'ananas", indice: "Bonhomme gros ventre, tête en fleur." },
      { r: 0, c: 8, sens: "v", mot: "Tomat", grille: "TOMAT", sensFr: "la tomate", indice: "Robe verte, culotte rouge." },
      { r: 1, c: 2, sens: "h", mot: "Zourit", grille: "ZOURIT", sensFr: "le poulpe", indice: "Cinq branches dans l'eau." },
      { r: 3, c: 0, sens: "h", mot: "Kann", grille: "KANN", sensFr: "la canne à sucre", indice: "Elle pousse en champs immenses et part à l'usine." },
      { r: 3, c: 5, sens: "v", mot: "Shapo", grille: "SHAPO", sensFr: "le chapeau", indice: "En haut il est plein, par terre il est vide." },
      { r: 4, c: 4, sens: "h", mot: "Séga", grille: "SEGA", sensFr: "le séga", indice: "La danse qu'on danse en tournant." },
      { r: 5, c: 7, sens: "v", mot: "Goni", grille: "GONI", sensFr: "le sac de jute", indice: "On y met le riz ou les grains." },
      { r: 6, c: 1, sens: "h", mot: "Papang", grille: "PAPANG", sensFr: "le papangue", indice: "Le seul grand rapace de l'île." },
      { r: 8, c: 0, sens: "h", mot: "Gramoun", grille: "GRAMOUN", sensFr: "l'ancien, la personne âgée", indice: "Il raconte les histoires de lontan." },
    ],
  },
  {
    id: "g5", nom: "Out koté",
    lignes: [".........", ".KOKO...P", "...A.KARI", ".KANAR..S", ".O.N.E..T", ".N...V..A", ".BERTEL.S", ".A.O.T...", ".V.S.....", ".ACHAR...", "........."],
    defs: [
      { r: 0, c: 3, sens: "v", mot: "Kann", grille: "KANN", sensFr: "la canne à sucre", indice: "Elle pousse en champs immenses et part à l'usine." },
      { r: 0, c: 8, sens: "v", mot: "Pistas", grille: "PISTAS", sensFr: "l'arachide", indice: "On casse sa coque pour la manger." },
      { r: 1, c: 0, sens: "h", mot: "Koko", grille: "KOKO", sensFr: "la noix de coco", indice: "Son eau se boit fraîche sur la plage." },
      { r: 1, c: 5, sens: "v", mot: "Krevèt", grille: "KREVET", sensFr: "la chevrette", indice: "Noire dans l'eau, rouge à la cuisson." },
      { r: 2, c: 1, sens: "v", mot: "Konbava", grille: "KONBAVA", sensFr: "le combava", indice: "On mange sa peau, on jette le dedans." },
      { r: 2, c: 4, sens: "h", mot: "Kari", grille: "KARI", sensFr: "le cari", indice: "Le plat de tous les jours, servi avec le riz." },
      { r: 3, c: 0, sens: "h", mot: "Kanar", grille: "KANAR", sensFr: "le canard", indice: "Il nage dans la mare et fait coin-coin." },
      { r: 5, c: 3, sens: "v", mot: "Rosh", grille: "ROSH", sensFr: "la roche", indice: "Dure comme une pierre de la rivière." },
      { r: 6, c: 0, sens: "h", mot: "Bertel", grille: "BERTEL", sensFr: "la bertelle", indice: "Le sac à dos tressé en vacoa." },
      { r: 9, c: 0, sens: "h", mot: "Achar", grille: "ACHAR", sensFr: "les achards", indice: "Légumes au safran et au vinaigre." },
    ],
  },
  {
    id: "g6", nom: "Manzé péi",
    lignes: [".........", "....B....", ".KARANG..", ".O..T..T.", ".K.KOSHON", ".O.A.I.M.", "...BETRAV", "...R.R.T.", "..PILON..", ".....U...", "...MAYI.."],
    defs: [
      { r: 0, c: 4, sens: "v", mot: "Bato", grille: "BATO", sensFr: "le bateau", indice: "Il part pêcher au large." },
      { r: 1, c: 1, sens: "v", mot: "Koko", grille: "KOKO", sensFr: "la noix de coco", indice: "Son eau se boit fraîche sur la plage." },
      { r: 2, c: 0, sens: "h", mot: "Karang", grille: "KARANG", sensFr: "la carangue", indice: "Un poisson du lagon et du large." },
      { r: 2, c: 7, sens: "v", mot: "Tomat", grille: "TOMAT", sensFr: "la tomate", indice: "Robe verte, culotte rouge." },
      { r: 3, c: 3, sens: "v", mot: "Kabri", grille: "KABRI", sensFr: "le cabri", indice: "Il broute tout dans le jardin." },
      { r: 3, c: 5, sens: "v", mot: "Sitrouy", grille: "SITROUY", sensFr: "la citrouille", indice: "Le bœuf reste en place, la corde marche." },
      { r: 4, c: 2, sens: "h", mot: "Koshon", grille: "KOSHON", sensFr: "le cochon", indice: "Petite barrique au tire-bouchon." },
      { r: 6, c: 2, sens: "h", mot: "Bétrav", grille: "BETRAV", sensFr: "la betterave", indice: "Une boule de sang enterrée." },
      { r: 8, c: 1, sens: "h", mot: "Pilon", grille: "PILON", sensFr: "le pilon", indice: "Il écrase les épices dans le mortier." },
      { r: 10, c: 2, sens: "h", mot: "Mayi", grille: "MAYI", sensFr: "le maïs", indice: "Sa barbe se boit en tisane." },
    ],
  },
  {
    id: "g7", nom: "La kour",
    lignes: [".........", "....ROSH.", "...S..H.B", "..KONBAVA", "...L..P.T", "...E.KOKO", "...Y...O.", "....S..S.", "...LETSHI", "....G..O.", "...FARINE"],
    defs: [
      { r: 0, c: 6, sens: "v", mot: "Shapo", grille: "SHAPO", sensFr: "le chapeau", indice: "En haut il est plein, par terre il est vide." },
      { r: 1, c: 3, sens: "v", mot: "Solèy", grille: "SOLEY", sensFr: "le soleil", indice: "Il chauffe fort à midi." },
      { r: 1, c: 3, sens: "h", mot: "Rosh", grille: "ROSH", sensFr: "la roche", indice: "Dure comme une pierre de la rivière." },
      { r: 1, c: 8, sens: "v", mot: "Bato", grille: "BATO", sensFr: "le bateau", indice: "Il part pêcher au large." },
      { r: 3, c: 1, sens: "h", mot: "Konbava", grille: "KONBAVA", sensFr: "le combava", indice: "On mange sa peau, on jette le dedans." },
      { r: 4, c: 7, sens: "v", mot: "Koshon", grille: "KOSHON", sensFr: "le cochon", indice: "Petite barrique au tire-bouchon." },
      { r: 5, c: 4, sens: "h", mot: "Koko", grille: "KOKO", sensFr: "la noix de coco", indice: "Son eau se boit fraîche sur la plage." },
      { r: 6, c: 4, sens: "v", mot: "Séga", grille: "SEGA", sensFr: "le séga", indice: "La danse qu'on danse en tournant." },
      { r: 8, c: 2, sens: "h", mot: "Lètshi", grille: "LETSHI", sensFr: "le letchi", indice: "Robe rouge, jupon blanc, soulier verni." },
      { r: 10, c: 2, sens: "h", mot: "Farine", grille: "FARINE", sensFr: "la farine", indice: "Ce qui est noir deviendra blanc." },
    ],
  },
  {
    id: "g8", nom: "Nout zarlor",
    lignes: [".........", "..S...K..", ".FERBLAN.", "..G...F..", ".FARINE..", "...O...M.", ".POUL..A.", "...G.R.R.", "..BATO.M.", "...Y.S.I.", "....SHAT."],
    defs: [
      { r: 0, c: 2, sens: "v", mot: "Séga", grille: "SEGA", sensFr: "le séga", indice: "La danse qu'on danse en tournant." },
      { r: 0, c: 6, sens: "v", mot: "Kafé", grille: "KAFE", sensFr: "le café", indice: "On le boit noir et sucré le matin." },
      { r: 2, c: 0, sens: "h", mot: "Ferblan", grille: "FERBLAN", sensFr: "le ferblanc", indice: "Le seau du porteur d'eau." },
      { r: 3, c: 3, sens: "v", mot: "Rougay", grille: "ROUGAY", sensFr: "le rougail", indice: "Saucisses, tomates, oignons : un plat péi." },
      { r: 4, c: 0, sens: "h", mot: "Farine", grille: "FARINE", sensFr: "la farine", indice: "Ce qui est noir deviendra blanc." },
      { r: 4, c: 7, sens: "v", mot: "Marmit", grille: "MARMIT", sensFr: "la marmite", indice: "Le cari mijote dedans." },
      { r: 6, c: 0, sens: "h", mot: "Poul", grille: "POUL", sensFr: "la poule", indice: "Elle caquette dans la basse-cour." },
      { r: 6, c: 5, sens: "v", mot: "Rosh", grille: "ROSH", sensFr: "la roche", indice: "Dure comme une pierre de la rivière." },
      { r: 8, c: 1, sens: "h", mot: "Bato", grille: "BATO", sensFr: "le bateau", indice: "Il part pêcher au large." },
      { r: 10, c: 3, sens: "h", mot: "Shat", grille: "SHAT", sensFr: "le chat", indice: "Il ronronne sur la varangue." },
    ],
  },
];

export const grilleFlechee = (id?: string | null) => GRILLES.find((g) => g.id === id) || GRILLES[0];
export const grilleSuivante = (id: string) => {
  const i = GRILLES.findIndex((g) => g.id === id);
  return i >= 0 && i < GRILLES.length - 1 ? GRILLES[i + 1].id : undefined;
};
