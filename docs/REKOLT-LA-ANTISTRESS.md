# Rékolt la !, passe anti-stress (9 décembre 2026)

Fait : 150 niveaux (difficulté rapide jusqu'au 20, puis douce ; chaque 10e niveau est une « grande récolte »), 4 groupes de niveaux, Maître de jeu iakwfx branché, écho KwFX Plaisir au toucher, KwFX Perf chargé. Le drapeau Lo Mahavéli vient du menu commun des jeux 2D.

Limites : compilation TypeScript propre pour le jeu, mais pas lancé en exécution (le site demande une connexion), donc aucun score du Maître mesuré. Non testé sur iPhone/iPad.

## Mesures du Maître iakwfx (banc d'essai `tests/banc-2d`, Chromium, rendu logiciel, robot, 60 s, un essai à la fois)
Avant (événements non envoyés à KwFX) : 62 à 68. Après : niveau 30 problème portrait 99, paysage 99 ; trankil portrait 100, paysage 99 ; niveau 150 problème portrait 99.
Changements : chaque cueillette, trio, merle chassé, letchi doré, frénésie, mi-parcours et victoire sont maintenant des événements KwFX (série, multiplicateur, récompenses) ; le texte d'objectif reste visible après l'objectif (« palier : prochaine étoile »).
Limites : le banc n'a pas l'interface React (le texte d'objectif y est simulé), pas testé sur iPhone/iPad, un seul robot.
