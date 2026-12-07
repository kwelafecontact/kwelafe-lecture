# Inventaire « 150 questions ou niveaux minimum » (7 décembre 2026)

Règle posée le 7 déc. 2026 : tous les jeux Kwélafé comptent au moins 150 questions ou niveaux. Inventaire du dépôt Studio (`jeux/`), compté dans le code et les LISEZ-MOI. « Unités » = questions de quiz ou niveaux/missions réellement jouables. Les jeux du dépôt `kwelafe-lecture` ne sont pas encore comptés.

| Jeu | Unités actuelles | Écart | État |
|---|---|---|---|
| reconquete-pei | 154 questions | 0 | fait (V2.4) |
| letchi-express | 300 niveaux | 0 | fait |
| kwworld-missions | 324 missions + 55 questions | 0 | missions suffisantes |
| peche-riviere | campagne de niveaux calculés (100 000 contrôlés), 4 questions | 0 niveaux | quiz à étoffer |
| regulateur-de-trafic | quiz de 182 questions | 0 | fait (7 déc.) |
| la-grande-parcelle | quiz de 152 questions | 0 | fait (7 déc.) |
| la-grande-reconquete | quiz de 154 questions | 0 | fait (7 déc.) |
| cyclone-alerte | 5 niveaux + quiz de 188 questions | 0 | fait (7 déc.) |
| canyoning-trou-de-fer | 6 faits + quiz eau 220 | 0 | fait (7 déc.) |
| frise-ile | 10 événements, 5 manches | 140 | à faire |
| ferme-des-ecoles | banque de 180 questions | 0 | fait (autre lot, #133) |
| labos-pei | 15 labos | 135 | à faire |
| volcan-alerte | 18 + quiz de 188 questions | 0 | fait (7 déc.) |
| marche-forain | 199 questions (agriculture 152 + marchés 47) | 0 | fait (7 déc. 2026) |
| koup-koup-fruits-pei | 30 niveaux | 120 | à faire |
| prefecture-pei | 150 questions, 12 niveaux (autre lot, #140) | 0 | fait |
| kar-pei-tour, kar-pei-tour-3d | 55 + quiz routes 182 = 237 | 0 | fait (7 déc.) |
| pourquoi-enfants | 152 questions | 0 | fait (autre lot, #135) |
| petit-train-lontan | pas de quiz (fiches de gares, défis du jour) | à compter | à faire |
| paille-en-queue | carnet d'oiseaux (à compter) | à compter | à faire |
| zardin-pei | dossier vide dans ce dépôt | n/a | à clarifier |

Méthode retenue : un module commun de quiz dans le cœur KwFX (`kwelafe-fx-quiz.js`, copie locale par jeu, aucun moteur modifié), des banques thématiques sourcées (nature, volcan et risques, agriculture et marchés, routes et transports, histoire, eau et canyoning, procédés), progression enregistrée, jalons à 50, 100 et 150. Mise à jour après le lot 1 : trois banques (nature 154, routes 182, agriculture 152) testées par `tests/kwfx-quiz-banques.test.cjs`. Les jeux se complètent un par un en commençant par les plus éloignés ; chaque lot est testé en portrait et paysage avant la mise en ligne.
