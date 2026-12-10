# Paille-en-queue, l'île vue du ciel

Jeu d'exploration à part (6 décembre 2026) : le joueur est un phaéton à bec jaune, le paille-en-queue de La Réunion. Il survole la même carte 3D que « Marcher sur l'île » (relief, mer, textures lus dans `../kwworld-marcheur/`, jamais copiés).

**Statut : non Stable, non testé sur iPhone ni iPad (SwiftShader seulement), aucun déploiement sans « go ».**

## Fichiers
- `index.html`, `vol.js` (affichage, gestes, carnet), `monde.js` (monde léger dérivé de `kwworld-marcheur/lite.js`, sans le marcheur).
- Logique de vol : `commun/kwelafe-fx-vol.js` (KwFX_VOL v1.0, savoir enregistré dans iakwfx). Tests : `node outils/tester-vol.mjs` (22 tests).

## Jeu
- Glisser : haut = monter, bas = descendre (plus vite), côtés = tourner. Bouton Battre = s'élever (fatigue l'élan). Clavier : flèches/ZQSD, espace, C.
- 13 sites réels à survoler (colonnes jaunes, flèche de direction) : volcan, trois cirques, Maïdo, villes, aéroport. Chaque site donne une fiche courte dans le carnet (sauvegarde locale).
- 70 bancs de poissons au hasard près des côtes : plonger sous 6 m au-dessus d'un banc redonne faim et élan.
- Aucune défaite : la faim et la fatigue ralentissent, aucun mur invisible (retour doux vers l'île).

## Sources (oiseau)
- Fiche Phaéton à bec jaune, lycée Vue Belle (ac-reunion.fr) : colonies sur falaises, un seul œuf, parades en vol.
- Faune-Réunion, oiseau du mois : pêche à 15 à 20 m, observé jusqu'à 1 400 m.
- Réunion Tourisme : oiseau emblématique, espèce protégée.

## Limites connues
- Vitesse volontairement très supérieure au vol réel. Bancs de poissons aléatoires. Pas de nids ni de parades encore (prévu : sites de falaises, vols synchronisés). Modèle de l'oiseau simple (boîtes et sphères). Réglages (durées, rayons) à valider au doigt sur appareil.

## Le filao de Plante 3D dans Papang (10 décembre 2026)
Papang est la dernière version de la carte : on y travaille, plus dans le dépôt Studio. Le décor vivant (`decor.js`) plante maintenant des **filaos** (Casuarina equisetifolia, introduit en 1738) sur le sable et le bord de mer, à côté des cocotiers (`decor-regles.js` : un coin de littoral sur trois à six reçoit un filao). L'arbre vient de Plante 3D (module `lib/commun/kwelafe-fx-flore3d.js`, chargé par `index.html`, filao refait d'après photos : tronc penché, racines de surface, rameaux articulés qui pendent). Même mécanique que les autres arbres du décor : une instance par arbre, un `InstancedMesh` par partie (écorce, rameaux), vent de Plante 3D mis à jour à chaque image, réglage allégé (`q 1`, `ramification 2`, finesse 0,8 sur petit écran), teinte tirée vers le vert-jaune sous la lumière du jeu.
- Repli : `?filao3d=0` (ou module absent) remet un petit filao simple (tronc et panache fait de boules). `?decor=0` coupe tout le décor.
- Le fichier `kwelafe-fx-flore3d.js` de ce dossier est la version du Studio (flamboyant, bananier et filao refaits), qui remplace l'ancienne copie locale.
- Test : `python3 tests/papang-filao-browser.py` (filaos présents, source Plante 3D, repli, aucune erreur de chargement, captures `tests/papang-filao*.png`). Règles du décor : `node outils/tester-decor.mjs`.
- Limites : fluidité non mesurée (rendu logiciel seulement), non testé sur iPhone/iPad ; le filao de Plante 3D reste plus lourd que les autres arbres du décor. Non Stable.
- Taille (10 déc. 2026, 10 h) : le filao paraissait petit ; `HAUT.filao` passe de 0,032 à 0,048 (environ 1,5 fois le cocotier, filao réel de 15 à 25 m).
