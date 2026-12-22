# Labo moteur KwFX (12 décembre 2026)

> Depuis le 22 décembre 2026, cette page décrit l'éditeur de scène, `jeux/moteur-labo/editeur.html`. `jeux/moteur-labo/index.html` est « La kour aux expériences » : voir `documentation/KWFX-CORPS.md`.

Page `jeux/moteur-labo/index.html`, dans le Directeur d'effets (section « Labo moteur »). Aucun moteur modifié : `legacy/` et `baseline/` intacts, three.js du dossier `jeux/commun/`.

## Ce qui existe
- **Éditeur de scène** : sphère, cube, cylindre, cône, tore, lumière ponctuelle. Toucher pour choisir, glisser pour déplacer (bouton « Déplacer ↕ » pour la hauteur), glisser dans le vide pour tourner, deux doigts pour zoomer. Position, rotation, taille, couleur, métal, rugosité. Dupliquer, supprimer. « Garder » (stockage de l'appareil), « Copier le code » et « Charger le code » (JSON).
- **Rendu** : ciel procédural, reflets réels (PMREM) sur les matières, soleil réglable (hauteur, direction, force), ombres douces (PCFSoft, rayon réglable), exposition (ACES), brume.
- **Systèmes** (`kwelafe-moteur-systemes.js`, test `tests/moteur-systemes.test.cjs`) : physique de sphères à pas fixe avec grille de voisinage ; animateur à états avec fondus et courbes ; déplacement par grille, A*, lissage et séparation des agents. Jouer fait tomber les objets cochés « Physique » ; Chemin guide le personnage autour des cubes et cylindres.
- **Mesure** (`kwelafe-moteur-mesure.js`, test `tests/moteur-mesure.test.cjs`) : 15 secondes, images par seconde, temps par image (p50, p95, p99), pire 1 %, dérive sur la durée (signe d'une limitation thermique), mémoire quand le navigateur la donne. Rapport copiable.

## Limites, dites franchement
- Mesuré dans Chromium en rendu logiciel (SwiftShader) seulement. **Aucun chiffre réel sur iPhone ou iPad** : c'est justement le rôle du bouton « Mesurer », à lancer sur l'appareil.
- Physique : sphères seulement (les autres formes comptent comme des sphères), pas de rotation des corps, sol plat.
- Pas d'éclairage global, pas de réflexions d'écran (SSR), pas d'occlusion ambiante : le rendu reste du WebGL classique avec environnement et ombres.
- Pas d'import de modèles (retiré du programme à la demande de KWélafé).
- La mémoire n'est pas fournie par Safari.
- Non Stable, aucun déploiement certifié.

Tests : `tests/moteur-systemes.test.cjs`, `tests/moteur-mesure.test.cjs`, `tests/moteur-labo-browser.py`.


## Lot 2 (12 décembre 2026) : physique rigide, occlusion ambiante et lueur

- `KwMoteur.MondeRigide` (version 1.1 du module systèmes) : boîtes et sphères qui tournent, basculent, s'empilent, frottent et rebondissent (impulsions séquentielles, démarrage à chaud, pas fixe de 1/120 s). Tests : `tests/moteur-systemes.test.cjs` (25 vérifications : boîte posée à plat, pile de 3, rebond, poussée, 40 corps).
- Limites de la physique : contacts boîte contre boîte par sommets seulement (pas arête contre arête, donc un cube très incliné peut se poser de façon un peu surprenante), cylindre traité comme une boîte, cône et tore comme des sphères, pas de mise en veille des corps, pas de murs (seulement le sol).
- `kwelafe-moteur-post.js` : occlusion ambiante (SSAO, 16 échantillons, flou qui respecte la profondeur) et lueur (bloom, seuil, flou à deux échelles), passes maison sans dépendance, tonalité et couleurs appliquées à la fin. Curseurs « Occlusion », « Lueur » et case « Effets image » (pour couper). Antialiasing 4x sur la cible.
- Limites du rendu : mesuré en rendu logiciel dans Chromium seulement ; coût réel sur iPhone et iPad non mesuré (utiliser « Mesurer 15 secondes » avec et sans la case « Effets image »). Pas de réflexions d'écran ni d'éclairage global.
- Non Stable.

## Lot 3 (12 décembre 2026) : faire un jeu entier dans le labo

Section « Faire un jeu » du panneau. Règles dans `kwelafe-moteur-jeu.js` (`KwMoteur.Jeu`, sans dépendance graphique, testé dans `tests/moteur-systemes.test.cjs`).

- **Rôles** (liste « Rôle » de chaque objet, ou boutons « + Départ, + Letchi, + Danger, + Arrivée, + Mur ») : décor, mur (bloque), letchi à ramasser, danger, arrivée, départ.
- **But** au choix : tous les letchis puis l'arrivée, tous les letchis, ou l'arrivée seule. Titre réglable.
- **▶ Jouer le jeu** : plein écran, joystick tactile, flèches du clavier (ZQSD aussi), caméra qui suit et qu'on peut tourner en glissant. Les objets cochés « Physique » se poussent. Letchis qui tournent, éclats à la cueillette, score, message doux à chaque étape.
- **Ton** : aucun minuteur, aucun score perdu. Un danger ramène seulement au départ (« Oups ! Doucement, on repart du début. »). Aucune voix, aucun achat.
- **Partage** : « Copier le lien du jeu » met toute la scène et les règles dans le lien (`index.html#jeu=...`). Ouvert sur iPhone ou iPad, le jeu démarre seul, avec un bouton « Éditer » pour le modifier. « Charger l'exemple » donne un petit jeu complet (Le letchi perdu).
- **Limites de l'outil** : un seul niveau par création (pas encore de suite de scènes), un seul joueur, collisions du joueur en 2D (hauteur ignorée), pas de sons, lien long pour les grosses scènes. Le labo est un outil de création, pas un jeu : les règles des jeux Kwélafé (niveaux, score de satisfaction, drapeau, KwFX Perf) ne s'appliquent pas à lui. Non Stable, mesuré dans Chromium (rendu logiciel), non testé sur iPhone/iPad.
