# Registre des 50 tâches M3-V1-001 à 050

Statuts honnêtes. « Partiel » = fait mais pas entièrement prouvé ; rien n'est marqué validé sans preuve dans Results/.

| ID | Tâche | Statut | Preuve |
|---|---|---|---|
| M3-V1-001 | Inventorier tous les fichiers du Match-3. | Fait (livrable) | Documentation/gen/INVENTAIRE.json (205 fichiers, octets, catégories) |
| M3-V1-002 | Identifier les véritables versions de KwFX utilisées. | Fait (livrable) | AUDIT.json : KwFX Next 6.0 (vendor, KwFXNext) + KwFX 5.4 (vendor, KwFX) ; copie commune du site = 5.6, différente |
| M3-V1-003 | Identifier les modules de KwRender disponibles. | Fait (livrable) | AUDIT.json : aucun module KwRender dans le dossier du jeu |
| M3-V1-004 | Cartographier les dépendances du jeu. | Fait (livrable) | AUDIT.json : ordre de chargement et arêtes de dépendance |
| M3-V1-005 | Identifier les moteurs concurrents ou dupliqués. | Fait (livrable) | AUDIT.json : deux moteurs KwFX coexistent (5.4 utilisé par ia.js, Next 6.0 par fx.js/plateau.js) ; signalé, non fusionné |
| M3-V1-006 | Identifier le moteur logique du plateau. | Fait (livrable) | src/rules.js (KwM3.Rules), pur et déterministe ; test unit A02 |
| M3-V1-007 | Séparer clairement logique, rendu et audio. | Partiel | Séparation logique/rendu/audio vérifiée (rules.js indépendant, test A02) ; app.js reste un orchestrateur mixte, non refactoré |
| M3-V1-008 | Documenter les événements disponibles. | Fait (livrable) | Documentation/EVENEMENTS.md + src/kw/events.js (17 événements, statut couvert/partiel par événement) |
| M3-V1-009 | Inventorier les ressources graphiques et sonores. | Partiel | Inventaire des fichiers par catégorie (INVENTAIRE.json) ; pas de revue artistique ni de contrôle des droits |
| M3-V1-010 | Créer une sauvegarde de référence vérifiable. | Fait (livrable) | Reference/ + Reference-SHA256.txt (205 fichiers) + Reference-COMMIT.txt (7751f71) |
| M3-V1-011 | Vérifier toutes les dimensions de grille. | Validé (test automatisé) | Tests/levels.js + Tests/grilles.js : dimensions 7 à 8 sur les 100 niveaux |
| M3-V1-012 | Vérifier les échanges autorisés. | Validé (test automatisé) | Tests/sim.js : 10 036 échanges valides, 51 637 tentatives invalides, 0 invalide accepté |
| M3-V1-013 | Annuler proprement les échanges invalides. | Validé (navigateur headless) | Tests/sim.js (51 637 refus) + navigateur B04 |
| M3-V1-014 | Empêcher les doubles manipulations. | Validé (navigateur headless) | Navigateur B05 (deux gestes simultanés : un seul coup) |
| M3-V1-015 | Empêcher les interactions pendant les résolutions incompatibles. | Validé (navigateur headless) | Navigateur B17 (geste pointeur pendant animation ignoré), B06 |
| M3-V1-016 | Détecter tous les alignements valides. | Validé (test automatisé) | Tests/unit.js + sim (0 violation d'invariant) |
| M3-V1-017 | Empêcher les destructions multiples d'une même pièce. | Validé (test automatisé) | Tests/sim.js : invariants du plateau sur 14 932 vagues |
| M3-V1-018 | Vérifier la résolution des correspondances simultanées. | Validé (test automatisé) | Tests/unit.js (correspondances simultanées, fusions P12 à P16) |
| M3-V1-019 | Détecter les grilles sans mouvement possible. | Validé (test automatisé) | Tests/sim.js : 0 impasse non traitée, 0 grille insoluble au départ ; Tests/grilles.js |
| M3-V1-020 | Garantir un mélange valide ou une récupération contrôlée. | Validé (test automatisé) | Tests/sim.js : 13 mélanges, tous valides ; 0 impasse |
| M3-V1-021 | Vérifier la gravité des pièces. | Validé (test automatisé) | Tests/sim.js : invariants après chaque vague |
| M3-V1-022 | Empêcher les cases vides après résolution. | Validé (test automatisé) | Tests/sim.js : aucune case vide après résolution (hors obstacles) |
| M3-V1-023 | Vérifier le remplissage des colonnes. | Validé (test automatisé) | Tests/sim.js : remplissage vérifié à chaque vague |
| M3-V1-024 | Vérifier les cascades multiples. | Validé (test automatisé) | Tests/sim.js : cascades jusqu'à 9 vagues |
| M3-V1-025 | Détecter les boucles infinies. | Partiel | Drapeau garde_resolution/garde_chaine ajouté (rules.js) ; non déclenchable par les parties simulées (garde200 = 0), donc jamais exercé |
| M3-V1-026 | Introduire une limite de sécurité des résolutions. | Partiel | Limite de sécurité présente (200 itérations) mais non exercée par un test |
| M3-V1-027 | Préserver les objectifs pendant les cascades. | Partiel | Indirect : 306 victoires et 94 défaites simulées cohérentes ; pas de test dédié objectif-pendant-cascade |
| M3-V1-028 | Synchroniser les événements logiques et graphiques. | Validé (navigateur headless) | Navigateur B14 à B14e : ordre piece.swap, match.resolved, piece.land en jeu réel |
| M3-V1-029 | Vérifier les interruptions d'animation. | Validé (navigateur headless) | Navigateur B06, B06b, B17 |
| M3-V1-030 | Restaurer un état cohérent après une erreur. | Validé (navigateur headless) | Correction app.js (restauration d'état) ; navigateur B16, B16b, B09 (B09 échoue sur la Reference) |
| M3-V1-031 | Créer un registre central des profils physiques des fruits. | Validé (test automatisé) | src/kw/fruitphysics.js, Tests/modules.js FP01 à FP* : profil par fruit, champ « sources » (données du pack ou valeurs provisoires) |
| M3-V1-032 | Préparer l'interface publique de KwJuicy. | Validé (test automatisé) | src/kw/juicy.js, tests J01 à J09 ; interface préparée, non branchée au rendu |
| M3-V1-033 | Préparer le système de déformation visuelle. | Validé (test automatisé) | src/kw/juicy.js (déformation) ; préparé, non branché au rendu |
| M3-V1-034 | Préparer le système de signatures de destruction. | Validé (test automatisé) | src/kw/destruction.js, tests DE* ; préparé, non branché au rendu |
| M3-V1-035 | Préparer les événements destinés à KwFX. | Validé (navigateur headless) | src/kw/events.js branché dans app.js ; navigateur B14 ; tests EV* |
| M3-V1-036 | Préparer le système de synchronisation audiovisuelle. | Validé (test automatisé) | src/kw/sync.js, tests SY01 à SY09 ; plan produit, rendu actuel non dépendant |
| M3-V1-037 | Préparer les profils graphiques adaptatifs. | Validé (test automatisé) | src/kw/accessibility.js, tests AC* (budgets de particules 160/100/60/24/0) ; non mesuré sur appareils |
| M3-V1-038 | Préparer la réduction des animations. | Validé (test automatisé) | src/kw/accessibility.js ; « Mouvement réduit » du jeu respecté (B10) ; réglage système ignoré volontairement (décision à confirmer) |
| M3-V1-039 | Préparer le système de réutilisation des particules. | Validé (test automatisé) | src/kw/pool.js, tests dédiés ; non branché aux particules existantes |
| M3-V1-040 | Préparer le système de diagnostic KwGameDoctor. | Validé (navigateur headless) | src/kw/doctor.js ; navigateur B15 (?doctor=1) |
| M3-V1-041 | Vérifier les 100 niveaux existants. | Validé (test automatisé) | Tests/levels.js : 100 niveaux Game vs Reference identiques |
| M3-V1-042 | Vérifier la compatibilité des sauvegardes. | Validé (test automatisé) | Tests/persistence.js (18 tests) + navigateur B07, B08 |
| M3-V1-043 | Tester les pouvoirs existants. | Validé (test automatisé) | Tests/unit.js : pouvoirs existants |
| M3-V1-044 | Tester les combinaisons existantes. | Validé (test automatisé) | Tests/unit.js : combinaisons existantes, fusions P12 à P16 |
| M3-V1-045 | Tester les erreurs de chargement des ressources. | Validé (navigateur headless) | Navigateur B11, B11b, B11c, B11d, B12 |
| M3-V1-046 | Tester les interruptions de partie. | Validé (navigateur headless) | Navigateur B06, B06b, B08 |
| M3-V1-047 | Tester les interactions tactiles. | Validé (navigateur headless) | Navigateur B17, B18, B18b, B18c, B18d (événements tactiles CDP). Pas d'appareil réel ni Safari |
| M3-V1-048 | Mesurer les performances dans les environnements accessibles. | Partiel | Chromium headless, rendu logiciel : 54,7 images/s en moyenne, p95 33,3 ms, mémoire JS 7,6 à 10,3 Mo sur 40 coups ; objectifs 60/30 FPS NON mesurés sur appareil ; fuite longue durée non testée |
| M3-V1-049 | Exécuter tous les tests de non-régression disponibles. | Fait (livrable) | Tests/run-all.js : 7 suites Node + 37 tests navigateur, tous passent |
| M3-V1-050 | Produire le rapport de certification V1.0. | Fait (livrable) | Documentation/CERTIFICATION-V1.0.md : verdict Release Candidate |

Bilan : Fait (livrable) : 10, Partiel : 6, Validé (test automatisé) : 23, Validé (navigateur headless) : 11
