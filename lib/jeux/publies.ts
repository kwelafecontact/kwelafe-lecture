// Les jeux ouverts au public (abonnés compris). Les autres existent dans le code mais sont
// encore en chantier : ils restent cachés et inaccessibles, sauf pour l'éditeur qui les teste.
// Décision du 28/11/2026 : neuf jeux au lancement (d'autres ouverts ensuite, voir les dates ci-dessous).
export const JEUX_PUBLIES = new Set([
  "3d:koup-koup",            // Koup Koup 2 foi
  "3d:pete-petard-v3",       // Nouvel an (offert à tous)
  "3d:bouclier-volcan-v2",   // Bouclier volcan
  "3d:mariaz-la-vanille-v2", // M.Edmond Albius
  "3d:koup-kann-v2",         // Koup Kann (ouvert le 29/11/2026, branché sur les letchis)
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
  "3d:plas-pei",             // Plas Péi (ouvert le 2/12/2026 à sa demande : placer les villes sur la carte inclinée)
  "3d:kar-pei",              // Kar Péi (ouvert le 30/11/2026 : car jaune, météo, tickets et agent de sécurité)
  "3d:bichik-rush-v2",       // Bisik rush (ouvert le 3/12/2026 à sa demande : essai gratuit de 3 minutes pour les non abonnés dans Studio)
  "3d:plas-pei",             // Plas Péi (ouvert le 2/12/2026 : carte inclinée, 18 niveaux, défi du jour, carnet)
  // Ouverts le 1/12/2026 à sa demande : les jeux de mots et de devinettes de l'espace éducatif
  "kosa-in-shoz",            // Kosa in shoz ? (les sirandanes, contre la montre)
  "zarlor",                  // Zarlor, le mot caché
  "let-melanze",             // Lèt mélanzé (remettre les lettres dans l'ordre)
  "expressions-a-recoller",  // Expressions à recoller
  "3d:mot-pei",              // Le mot péi du jour (déjà gratuit, mais encore caché)
  // Ouverts le 4/12/2026 à sa demande (audit des jeux, priorité 1)
  "3d:cascade-pei-v2",       // Kaskad péi
  "3d:kass-koko-v2",         // Kass Koko
  "3d:match3-pei",           // Match-3 Péi
  "3d:zoizodoku",            // Zoizodoku
  "3d:route-littoral",       // Route du Littoral
  "3d:blocs-de-kaz",         // Blocs de kaz (letchis branchés le 4/12/2026)
  "3d:memory-faune-pei",     // Memory faune péi (ouvert le 10/12/2026 à sa demande : 37 bêtes, 150 niveaux, carnet)
  "3d:defrichage-pei",       // Défrichage péi (ouvert le 10/12/2026 à sa demande : fauchage, 10 envahissantes, météo dynamique, 150 niveaux, letchi précieux)
  "coulee-de-lave",          // Coulée de lave (ouvert le 10/12/2026 à sa demande : 150 niveaux, vraies kaz, mer KwFX, letchi précieux)
  "tap-tap-moustik",         // Tap tap moustik (ouvert le 10/12/2026 à sa demande : 150 niveaux, pluie et gîtes larvaires, conseils ARS, letchi précieux)
  "3d:pourquoi-enfants",     // Poukwé ? (ouvert le 11/12/2026 à sa demande : 236 questions, 18 étapes, carnet, letchi précieux)
]);

// Kwélafé Studio : seuls les jeux terminés sont jouables (décision du 1/12/2026).
// Les autres (tous les jeux des catégories de lib/studio.ts qui ne sont pas dans cette liste) sont réunis
// dans la section « Bientôt disponibles » de l'accueil Studio, avec leur visuel, verrouillés.
// POUR PUBLIER UN JEU TERMINÉ : ajouter son identifiant ci-dessous. Il quitte « Bientôt disponibles » et
// rejoint ses catégories. Cette liste ne touche pas l'app Kwélafé.
export const JEUX_STUDIO_OUVERTS = new Set([
  "3d:pete-petard-v3",       // Nouvel an
  "3d:mariaz-la-vanille-v2", // M. Edmond Albius
  "3d:koup-koup",            // Koup Koup 2 foi
  "3d:bouclier-volcan-v2",   // Bouclier volcan
  "fusion-pei",              // Fusion péi
  "3d:koup-kann-v2",         // Koup Kann
  "3d:cascade-pei-v2",       // Cascade péi
  "3d:match3-pei",           // Match-3 Péi (ouvert dans Studio le 2/12/2026 à sa demande)
  "3d:kar-pei",              // Kar Péi (ouvert dans Studio le 3/12/2026 à sa demande : les visiteurs l'essaient trois minutes)
  "3d:kass-koko-v2",         // Kass Koko (casse-coco)
  "3d:bichik-rush-v2",       // Bisik rush
  "3d:route-littoral",       // Route du Littoral
  "puzzle-pei",              // Puzzle péi
  "2048-pei",                // 2048 péi
  "rekolt-la",               // Rékolt la !
  "3d:blocs-de-kaz",         // Blocs de kaz
  "3d:defrichage-pei",       // Défrichage péi (ouvert dans Studio le 11/12/2026 à sa demande)
  "3d:memory-faune-pei",     // Memory faune péi (ouvert le 10/12/2026)
  "coulee-de-lave",          // Coulée de lave (ouvert le 10/12/2026)
  "tap-tap-moustik",         // Tap tap moustik (ouvert le 10/12/2026)
  "3d:pourquoi-enfants",     // Poukwé ? (ouvert dans Studio le 11/12/2026 à sa demande)
  "3d:zoizodoku",            // Zoizodoku
  "memory-pei",              // Memory péi
  "kel-fri-sa",              // Kel fri sa ?
  "let-melanze",             // Lèt mélanzé
]);
// 12 jeux d'action et de gestion péi (maido-run … ti-train-lontan) : créés le 3/12/2026, visibles des seuls administrateurs
// jusqu'à son feu vert (ne pas les remettre ici avant).
// FUSION DU 5 DÉCEMBRE 2026 : dans l'app Kwélafé, les jeux ne sont plus séparés en deux espaces.
// Un jeu ouvert dans Studio est donc ouvert ici aussi (les deux listes sont réunies). Rien de nouveau
// n'est publié au passage : un jeu encore en chantier, absent des deux listes, reste caché et
// visible du seul éditeur. Studio garde sa propre liste, pour sa section « Bientôt disponibles ».
export const jeuPublie = (id: string, troisD = false) => {
  const cle = troisD ? `3d:${id}` : id;
  if (process.env.APP_MODE === "studio") return JEUX_STUDIO_OUVERTS.has(cle);
  // DÉCISION DU 13/12/2026 (KWélafé) : tous les jeux sont fermés au public sur Kwélafé Lecture ; Studio est le seul endroit
  // où jouer. Les listes ci-dessus sont conservées telles quelles. Pour rouvrir Lecture : remettre la ligne suivante.
  // return JEUX_PUBLIES.has(cle) || JEUX_STUDIO_OUVERTS.has(cle);
  return false;
};
