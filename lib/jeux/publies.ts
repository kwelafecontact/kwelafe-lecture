// Les jeux ouverts au public (abonnés compris). Les autres existent dans le code mais sont
// encore en chantier : ils restent cachés et inaccessibles, sauf pour l'éditeur qui les teste.
// Décision du 28/11/2026 : neuf jeux au lancement (d'autres ouverts ensuite, voir les dates ci-dessous).
export const JEUX_PUBLIES = new Set([
  "3d:koup-koup",            // Koup Koup 2 foi
  "3d:pete-petard-v3",       // Nouvel an (offert à tous)
  "3d:bouclier-volcan-v2",   // Bouclier volcan
  "3d:mariaz-la-vanille-v2", // M.Edmond Albius
  "3d:koup-kann-v2",         // Koup Kann (ouvert le 29/11/2026, branché sur les letchis)
  "3d:letchi-express",       // Letchi Express (ouvert le 1/12/2026 : carte 3D, coursier, hélico, météo, letchis)
  "3d:zardin-pei",           // Zardin Péi (ouvert le 29/11/2026, branché sur les letchis)
  "fusion-pei",              // Fusion péi
  "marche-des-jus",          // Le marché des jus
  "2048-pei",                // 2048 péi
  "memory-pei",              // Memory péi
  "rekolt-la",               // Rékolt la !
  "oussa-i-le",              // Oussa i lé ?
  "ramasse-les-letchis",     // Ramasse les letchis ! (ouvert le 30/11/2026, lots 1 et 2)
  "puzzle-pei",              // Puzzle péi (ouvert le 30/11/2026 : image sans déformation, reprise de partie, bac rangé)
  "3d:ferme-pei",           // Fèrm Péi (ouvert le 1/12/2026 : grande carte à six zones, pêche, enclos, cyclone, iakwfx 97/100)
  "3d:kar-pei",              // Kar Péi (ouvert le 30/11/2026 : car jaune, météo, tickets et agent de sécurité)
  // Ouverts le 1/12/2026 à sa demande : les jeux de mots et de devinettes de l'espace éducatif
  "kosa-in-shoz",            // Kosa in shoz ? (les sirandanes, contre la montre)
  "zarlor",                  // Zarlor, le mot caché
  "let-melanze",             // Lèt mélanzé (remettre les lettres dans l'ordre)
  "expressions-a-recoller",  // Expressions à recoller
  "3d:mot-pei",              // Le mot péi du jour (déjà gratuit, mais encore caché)
]);
export const jeuPublie = (id: string, troisD = false) => JEUX_PUBLIES.has(troisD ? `3d:${id}` : id);
