// Mo fléshé : les grilles de mots fléchés en créole réunionnais.
// Fabriquées une fois pour toutes à partir des mots de nos livres (les zarlor, les réponses
// des sirandanes, les mots du Coin des enfants), puis vérifiées : toute suite de deux lettres
// ou plus de la grille est bien un mot du lexique, et chaque mot a bien sa case de définition.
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
    lignes: ["..........", "...B......", ".KREVET...", ".A.T.K.G..", ".LARMOIR.D", ".B.A.L.O.A", ".A.V...N.D", ".S..ZANANA", "..B.A..D..", ".KANN.B.J.", "..T.GRENAD", ".DORI.F.K."],
    defs: [
      { r: 0, c: 3, sens: "v", mot: "Bétrav", grille: "BETRAV", sensFr: "la betterave", indice: "Une boule de sang enterrée." },
      { r: 1, c: 1, sens: "v", mot: "Kalbas", grille: "KALBAS", sensFr: "la calebasse", indice: "Fruit séché qui devient récipient." },
      { r: 1, c: 5, sens: "v", mot: "Ékol", grille: "EKOL", sensFr: "École", indice: "Comment on dit « école » ?" },
      { r: 2, c: 0, sens: "h", mot: "Krevèt", grille: "KREVET", sensFr: "la chevrette", indice: "Noire dans l'eau, rouge à la cuisson." },
      { r: 2, c: 7, sens: "v", mot: "Gronad", grille: "GRONAD", sensFr: "la grenade", indice: "Elle porte une couronne." },
      { r: 3, c: 9, sens: "v", mot: "Dada", grille: "DADA", sensFr: "Grand frère", indice: "Comment on dit « grand frère » ?" },
      { r: 4, c: 0, sens: "h", mot: "Larmoir", grille: "LARMOIR", sensFr: "l'armoire", indice: "On la « casse » pour sortir ses beaux habits." },
      { r: 6, c: 4, sens: "v", mot: "Zangi", grille: "ZANGI", sensFr: "l'anguille", indice: "Du bois d'ébène dans l'eau." },
      { r: 7, c: 2, sens: "v", mot: "Bato", grille: "BATO", sensFr: "le bateau", indice: "Il part pêcher au large." },
      { r: 7, c: 3, sens: "h", mot: "Zanana", grille: "ZANANA", sensFr: "l'ananas", indice: "Bonhomme gros ventre, tête en fleur." },
      { r: 8, c: 6, sens: "v", mot: "Bef", grille: "BEF", sensFr: "le bœuf", indice: "Kat brans ver, dé brans sek, en brans fol.  (Quatre branches vertes, deux sèches, une folle.)" },
      { r: 8, c: 8, sens: "v", mot: "Jak", grille: "JAK", sensFr: "le jacque", indice: "La têt mon granpér lé plin la gal.  (La tête de mon grand-père est pleine de gale.)" },
      { r: 9, c: 0, sens: "h", mot: "Kann", grille: "KANN", sensFr: "la canne à sucre", indice: "Elle pousse en champs immenses et part à l'usine." },
      { r: 10, c: 3, sens: "h", mot: "Grénad", grille: "GRENAD", sensFr: "la grenade", indice: "Mwen lé bon pou manzé, mé mwen lé térib dan la men solda.  (Bonne à manger, mais terrible dans la main des soldats.)" },
      { r: 11, c: 0, sens: "h", mot: "Dori", grille: "DORI", sensFr: "le riz", indice: "Le compagnon de tous les caris." },
    ],
  },
  {
    id: "g2", nom: "Dann zardin",
    lignes: ["..........", "..K.Z.T...", ".ZAVOKA...", "..B.I.K.M.", "..R.Z.EKOL", ".PILON..U.", "......S.K.", ".....TOMAT", ".L..D.S.T.", ".A.KARI..J", ".N..D.SEGA", ".PIMAN...K"],
    defs: [
      { r: 0, c: 2, sens: "v", mot: "Kabri", grille: "KABRI", sensFr: "le cabri", indice: "Il broute tout dans le jardin." },
      { r: 0, c: 4, sens: "v", mot: "Zoizo", grille: "ZOIZO", sensFr: "l'oiseau", indice: "Il chante dans les arbres." },
      { r: 0, c: 6, sens: "v", mot: "Také", grille: "TAKE", sensFr: "Fermer", indice: "Comment on dit « fermer » ?" },
      { r: 2, c: 0, sens: "h", mot: "Zavoka", grille: "ZAVOKA", sensFr: "l'avocat", indice: "Un fruit vert au gros noyau." },
      { r: 2, c: 8, sens: "v", mot: "Moukat", grille: "MOUKAT", sensFr: "la moquerie", indice: "Une taquinerie lancée entre amis." },
      { r: 4, c: 5, sens: "h", mot: "Ékol", grille: "EKOL", sensFr: "École", indice: "Comment on dit « école » ?" },
      { r: 5, c: 0, sens: "h", mot: "Pilon", grille: "PILON", sensFr: "le pilon", indice: "Il écrase les épices dans le mortier." },
      { r: 5, c: 6, sens: "v", mot: "Sosis", grille: "SOSIS", sensFr: "la saucisse", indice: "Elle finit en rougail." },
      { r: 7, c: 1, sens: "v", mot: "Lanp", grille: "LANP", sensFr: "la lampe", indice: "Lontan, elle marchait au pétrole." },
      { r: 7, c: 4, sens: "h", mot: "Tomat", grille: "TOMAT", sensFr: "la tomate", indice: "Robe verte, culotte rouge." },
      { r: 7, c: 4, sens: "v", mot: "Dada", grille: "DADA", sensFr: "Grand frère", indice: "Comment on dit « grand frère » ?" },
      { r: 8, c: 9, sens: "v", mot: "Jak", grille: "JAK", sensFr: "le jacque", indice: "La têt mon granpér lé plin la gal.  (La tête de mon grand-père est pleine de gale.)" },
      { r: 9, c: 2, sens: "h", mot: "Kari", grille: "KARI", sensFr: "le cari", indice: "Le plat de tous les jours, servi avec le riz." },
      { r: 10, c: 5, sens: "h", mot: "Séga", grille: "SEGA", sensFr: "le séga", indice: "La danse qu'on danse en tournant." },
      { r: 11, c: 0, sens: "h", mot: "Piman", grille: "PIMAN", sensFr: "le piment", indice: "Petit mais très fort." },
    ],
  },
  {
    id: "g3", nom: "La kour",
    lignes: ["..........", "...BRINGEL", "....O....A", "....D.S..R", "..T.E.E..M", ".WAR..G..O", "..K..KABRI", ".BEF...I.R", ".O..G..S..", ".U..ROSH..", ".GONI..I..", "....N.EKOL"],
    defs: [
      { r: 0, c: 4, sens: "v", mot: "Rodé", grille: "RODE", sensFr: "Chercher", indice: "Comment on dit « chercher » ?" },
      { r: 0, c: 9, sens: "v", mot: "Larmoir", grille: "LARMOIR", sensFr: "l'armoire", indice: "On la « casse » pour sortir ses beaux habits." },
      { r: 1, c: 2, sens: "h", mot: "Bringèl", grille: "BRINGEL", sensFr: "Aubergine", indice: "Comment on dit « aubergine » ?" },
      { r: 2, c: 6, sens: "v", mot: "Séga", grille: "SEGA", sensFr: "le séga", indice: "La danse qu'on danse en tournant." },
      { r: 3, c: 2, sens: "v", mot: "Také", grille: "TAKE", sensFr: "Fermer", indice: "Comment on dit « fermer » ?" },
      { r: 5, c: 0, sens: "h", mot: "War", grille: "WAR", sensFr: "Regarder", indice: "Comment on dit « regarder » ?" },
      { r: 5, c: 7, sens: "v", mot: "Bishik", grille: "BISHIK", sensFr: "le bichique", indice: "Tout petit poisson qui remonte les rivières." },
      { r: 6, c: 1, sens: "v", mot: "Boug", grille: "BOUG", sensFr: "Homme", indice: "Comment on dit « homme » ?" },
      { r: 6, c: 4, sens: "h", mot: "Kabri", grille: "KABRI", sensFr: "le cabri", indice: "Il broute tout dans le jardin." },
      { r: 7, c: 0, sens: "h", mot: "Bef", grille: "BEF", sensFr: "le bœuf", indice: "Kat brans ver, dé brans sek, en brans fol.  (Quatre branches vertes, deux sèches, une folle.)" },
      { r: 7, c: 4, sens: "v", mot: "Grin", grille: "GRIN", sensFr: "Haricots", indice: "Comment on dit « haricots » ?" },
      { r: 9, c: 3, sens: "h", mot: "Rosh", grille: "ROSH", sensFr: "la roche", indice: "Dure comme une pierre de la rivière." },
      { r: 10, c: 0, sens: "h", mot: "Goni", grille: "GONI", sensFr: "le sac de jute", indice: "On y met le riz ou les grains." },
      { r: 11, c: 5, sens: "h", mot: "Ékol", grille: "EKOL", sensFr: "École", indice: "Comment on dit « école » ?" },
    ],
  },
  {
    id: "g4", nom: "Manzé péi",
    lignes: ["..........", "....DORI..", "..Z...O.R.", ".KALBAS.O.", "..V...H.D.", "..O..B.BEF", "..K.KOKO.A", ".JAK.U.R.N", "...A.K.D.A", "...B.A.M.L", "..BRINGEL.", "...I.E.R.."],
    defs: [
      { r: 0, c: 6, sens: "v", mot: "Rosh", grille: "ROSH", sensFr: "la roche", indice: "Dure comme une pierre de la rivière." },
      { r: 1, c: 2, sens: "v", mot: "Zavoka", grille: "ZAVOKA", sensFr: "l'avocat", indice: "Un fruit vert au gros noyau." },
      { r: 1, c: 3, sens: "h", mot: "Dori", grille: "DORI", sensFr: "le riz", indice: "Le compagnon de tous les caris." },
      { r: 1, c: 8, sens: "v", mot: "Rodé", grille: "RODE", sensFr: "Chercher", indice: "Comment on dit « chercher » ?" },
      { r: 3, c: 0, sens: "h", mot: "Kalbas", grille: "KALBAS", sensFr: "la calebasse", indice: "Fruit séché qui devient récipient." },
      { r: 4, c: 5, sens: "v", mot: "Boukané", grille: "BOUKANE", sensFr: "le boucané", indice: "Viande fumée au-dessus du feu." },
      { r: 4, c: 7, sens: "v", mot: "Bordmèr", grille: "BORDMER", sensFr: "Bord de mer", indice: "Comment on dit « bord de mer » ?" },
      { r: 4, c: 9, sens: "v", mot: "Fanal", grille: "FANAL", sensFr: "le fanal", indice: "La lanterne qu'on emporte la nuit." },
      { r: 5, c: 6, sens: "h", mot: "Bef", grille: "BEF", sensFr: "le bœuf", indice: "Kat brans ver, dé brans sek, en brans fol.  (Quatre branches vertes, deux sèches, une folle.)" },
      { r: 6, c: 3, sens: "v", mot: "Kabri", grille: "KABRI", sensFr: "le cabri", indice: "Il broute tout dans le jardin." },
      { r: 6, c: 3, sens: "h", mot: "Koko", grille: "KOKO", sensFr: "la noix de coco", indice: "Son eau se boit fraîche sur la plage." },
      { r: 7, c: 0, sens: "h", mot: "Jak", grille: "JAK", sensFr: "le jacque", indice: "La têt mon granpér lé plin la gal.  (La tête de mon grand-père est pleine de gale.)" },
      { r: 10, c: 1, sens: "h", mot: "Bringèl", grille: "BRINGEL", sensFr: "Aubergine", indice: "Comment on dit « aubergine » ?" },
    ],
  },
  {
    id: "g5", nom: "Lontan",
    lignes: ["..........", ".PAPANG..F", "......O..A", "....BONBON", "....E.I..M", ".SHAT.....", ".H..R.R.F.", ".I.MALOYA.", ".E..V.B.N.", ".N.W.PIMAN", "...A..N.L.", "...RODE..."],
    defs: [
      { r: 0, c: 6, sens: "v", mot: "Goni", grille: "GONI", sensFr: "le sac de jute", indice: "On y met le riz ou les grains." },
      { r: 0, c: 9, sens: "v", mot: "Fanm", grille: "FANM", sensFr: "Femme", indice: "Comment on dit « femme » ?" },
      { r: 1, c: 0, sens: "h", mot: "Papang", grille: "PAPANG", sensFr: "le papangue", indice: "Le seul grand rapace de l'île." },
      { r: 2, c: 4, sens: "v", mot: "Bétrav", grille: "BETRAV", sensFr: "la betterave", indice: "Une boule de sang enterrée." },
      { r: 3, c: 3, sens: "h", mot: "Bonbon", grille: "BONBON", sensFr: "le bonbon, la pastille", indice: "Plus on l'embrasse, plus il maigrit." },
      { r: 4, c: 1, sens: "v", mot: "Shien", grille: "SHIEN", sensFr: "le chien", indice: "Il garde la cour et aboie la nuit." },
      { r: 5, c: 0, sens: "h", mot: "Shat", grille: "SHAT", sensFr: "le chat", indice: "Il ronronne sur la varangue." },
      { r: 5, c: 6, sens: "v", mot: "Robiné", grille: "ROBINE", sensFr: "la fontaine publique", indice: "In pti manmzèl bordaz shemin, toute demoune i passe i anbrasse aèl dessi la boush.  (Une demoiselle au bord du chemin, chaque passant l'embrasse sur la bouche.)" },
      { r: 5, c: 8, sens: "v", mot: "Fanal", grille: "FANAL", sensFr: "le fanal", indice: "La lanterne qu'on emporte la nuit." },
      { r: 7, c: 2, sens: "h", mot: "Maloya", grille: "MALOYA", sensFr: "le maloya", indice: "Musique et chant inscrits au patrimoine de l'humanité." },
      { r: 8, c: 3, sens: "v", mot: "War", grille: "WAR", sensFr: "Regarder", indice: "Comment on dit « regarder » ?" },
      { r: 9, c: 4, sens: "h", mot: "Piman", grille: "PIMAN", sensFr: "le piment", indice: "Petit mais très fort." },
      { r: 11, c: 2, sens: "h", mot: "Rodé", grille: "RODE", sensFr: "Chercher", indice: "Comment on dit « chercher » ?" },
    ],
  },
  {
    id: "g6", nom: "Out koté",
    lignes: ["..........", "......SEGA", "....Z.H...", "...KARANG.", "....V.T.R.", "....O...I.", ".L..K.FANM", ".E.JAK...A", ".T...ACHAR", ".SOMIN...M", ".H...E...A", ".I.SITROUY"],
    defs: [
      { r: 0, c: 6, sens: "v", mot: "Shat", grille: "SHAT", sensFr: "le chat", indice: "Il ronronne sur la varangue." },
      { r: 1, c: 4, sens: "v", mot: "Zavoka", grille: "ZAVOKA", sensFr: "l'avocat", indice: "Un fruit vert au gros noyau." },
      { r: 1, c: 5, sens: "h", mot: "Séga", grille: "SEGA", sensFr: "le séga", indice: "La danse qu'on danse en tournant." },
      { r: 2, c: 8, sens: "v", mot: "Grin", grille: "GRIN", sensFr: "Haricots", indice: "Comment on dit « haricots » ?" },
      { r: 3, c: 2, sens: "h", mot: "Karang", grille: "KARANG", sensFr: "la carangue", indice: "Un poisson du lagon et du large." },
      { r: 5, c: 1, sens: "v", mot: "Lètshi", grille: "LETSHI", sensFr: "le letchi", indice: "Robe rouge, jupon blanc, soulier verni." },
      { r: 5, c: 9, sens: "v", mot: "Marmay", grille: "MARMAY", sensFr: "les enfants", indice: "Ils jouent dans la cour après l'école." },
      { r: 6, c: 5, sens: "v", mot: "Kanèt", grille: "KANET", sensFr: "Billes", indice: "Comment on dit « billes » ?" },
      { r: 6, c: 5, sens: "h", mot: "Fanm", grille: "FANM", sensFr: "Femme", indice: "Comment on dit « femme » ?" },
      { r: 7, c: 2, sens: "h", mot: "Jak", grille: "JAK", sensFr: "le jacque", indice: "La têt mon granpér lé plin la gal.  (La tête de mon grand-père est pleine de gale.)" },
      { r: 8, c: 4, sens: "h", mot: "Achar", grille: "ACHAR", sensFr: "les achards", indice: "Légumes au safran et au vinaigre." },
      { r: 9, c: 0, sens: "h", mot: "Somin", grille: "SOMIN", sensFr: "Chemin", indice: "Comment on dit « chemin » ?" },
      { r: 11, c: 2, sens: "h", mot: "Sitrouy", grille: "SITROUY", sensFr: "la citrouille", indice: "Le bœuf reste en place, la corde marche." },
    ],
  },
  {
    id: "g7", nom: "Nout zarlor",
    lignes: ["..........", ".B..ZANGI.", ".I.....O..", ".S..M..N..", ".H.KABRI..", ".I..L.O..M", ".KOKO.BATO", "....Y.I..U", ".D.KANN..K", ".A.A..E..A", ".DORI....T", ".A.I......"],
    defs: [
      { r: 0, c: 1, sens: "v", mot: "Bishik", grille: "BISHIK", sensFr: "le bichique", indice: "Tout petit poisson qui remonte les rivières." },
      { r: 0, c: 7, sens: "v", mot: "Goni", grille: "GONI", sensFr: "le sac de jute", indice: "On y met le riz ou les grains." },
      { r: 1, c: 3, sens: "h", mot: "Zangi", grille: "ZANGI", sensFr: "l'anguille", indice: "Du bois d'ébène dans l'eau." },
      { r: 2, c: 4, sens: "v", mot: "Maloya", grille: "MALOYA", sensFr: "le maloya", indice: "Musique et chant inscrits au patrimoine de l'humanité." },
      { r: 3, c: 6, sens: "v", mot: "Robiné", grille: "ROBINE", sensFr: "la fontaine publique", indice: "In pti manmzèl bordaz shemin, toute demoune i passe i anbrasse aèl dessi la boush.  (Une demoiselle au bord du chemin, chaque passant l'embrasse sur la bouche.)" },
      { r: 4, c: 2, sens: "h", mot: "Kabri", grille: "KABRI", sensFr: "le cabri", indice: "Il broute tout dans le jardin." },
      { r: 4, c: 9, sens: "v", mot: "Moukat", grille: "MOUKAT", sensFr: "la moquerie", indice: "Une taquinerie lancée entre amis." },
      { r: 6, c: 0, sens: "h", mot: "Koko", grille: "KOKO", sensFr: "la noix de coco", indice: "Son eau se boit fraîche sur la plage." },
      { r: 6, c: 5, sens: "h", mot: "Bato", grille: "BATO", sensFr: "le bateau", indice: "Il part pêcher au large." },
      { r: 7, c: 1, sens: "v", mot: "Dada", grille: "DADA", sensFr: "Grand frère", indice: "Comment on dit « grand frère » ?" },
      { r: 7, c: 3, sens: "v", mot: "Kari", grille: "KARI", sensFr: "le cari", indice: "Le plat de tous les jours, servi avec le riz." },
      { r: 8, c: 2, sens: "h", mot: "Kann", grille: "KANN", sensFr: "la canne à sucre", indice: "Elle pousse en champs immenses et part à l'usine." },
      { r: 10, c: 0, sens: "h", mot: "Dori", grille: "DORI", sensFr: "le riz", indice: "Le compagnon de tous les caris." },
    ],
  },
  {
    id: "g8", nom: "Kosa in shoz",
    lignes: ["..........", ".....SOSIS", "....B..A.H", "...KANAR.A", "....T..D.T", ".K.BOUJI..", ".O.E...N.J", ".KAFE.SEGA", ".O..K....K", "....O.....", "..LALIANSE"],
    defs: [
      { r: 0, c: 7, sens: "v", mot: "Sardine", grille: "SARDINE", sensFr: "les sardines en boîte", indice: "Kat sèr mor noyé dann minm serkèy. Kan i sar rouv zot serkèy, zot i sar mor in dezièm foi.  (Quatre sœurs noyées dans le même cercueil ; à l'ouverture, elles meurent une seconde fois.)" },
      { r: 0, c: 9, sens: "v", mot: "Shat", grille: "SHAT", sensFr: "le chat", indice: "Il ronronne sur la varangue." },
      { r: 1, c: 4, sens: "h", mot: "Sosis", grille: "SOSIS", sensFr: "la saucisse", indice: "Elle finit en rougail." },
      { r: 1, c: 4, sens: "v", mot: "Bato", grille: "BATO", sensFr: "le bateau", indice: "Il part pêcher au large." },
      { r: 3, c: 2, sens: "h", mot: "Kanar", grille: "KANAR", sensFr: "le canard", indice: "Il nage dans la mare et fait coin-coin." },
      { r: 4, c: 1, sens: "v", mot: "Koko", grille: "KOKO", sensFr: "la noix de coco", indice: "Son eau se boit fraîche sur la plage." },
      { r: 4, c: 3, sens: "v", mot: "Bef", grille: "BEF", sensFr: "le bœuf", indice: "Kat brans ver, dé brans sek, en brans fol.  (Quatre branches vertes, deux sèches, une folle.)" },
      { r: 5, c: 2, sens: "h", mot: "Bouji", grille: "BOUJI", sensFr: "la bougie", indice: "On l'allume quand le courant est coupé." },
      { r: 5, c: 9, sens: "v", mot: "Jak", grille: "JAK", sensFr: "le jacque", indice: "La têt mon granpér lé plin la gal.  (La tête de mon grand-père est pleine de gale.)" },
      { r: 6, c: 4, sens: "v", mot: "Ékol", grille: "EKOL", sensFr: "École", indice: "Comment on dit « école » ?" },
      { r: 7, c: 0, sens: "h", mot: "Kafé", grille: "KAFE", sensFr: "le café", indice: "On le boit noir et sucré le matin." },
      { r: 7, c: 5, sens: "h", mot: "Séga", grille: "SEGA", sensFr: "le séga", indice: "La danse qu'on danse en tournant." },
      { r: 10, c: 1, sens: "h", mot: "Lalianse", grille: "LALIANSE", sensFr: "l'alliance", indice: "Tou rond, tou rond, san fon.  (Tout rond, tout rond, sans fond.)" },
    ],
  },
];

export const grilleFlechee = (id?: string | null) => GRILLES.find((g) => g.id === id) || GRILLES[0];
export const grilleSuivante = (id: string) => {
  const i = GRILLES.findIndex((g) => g.id === id);
  return i >= 0 && i < GRILLES.length - 1 ? GRILLES[i + 1].id : undefined;
};
