# Le téléphérique de Saint-Denis (25 décembre 2026)

Demande de KWélafé : « Il faut ajouter le téléphérique dans la ville (grâce à de vraies photos) ».

Labo `jeux/telepherique-labo/` (outil, pas un jeu), puis `jeux/papang-aujourdhui/` : on marche dans les cinq gares, on monte dans une cabine qui passe, on descend à la gare que l'on veut. **Non Stable, mesuré dans Chromium (rendu logiciel) seulement, fluidité non mesurée, sons non écoutés, non testé sur iPhone ni iPad.**

## Ce qui est mesuré

| Quoi | Source | Résultat |
|---|---|---|
| Axe de la ligne, place et hauteur des 26 pylônes, câbles | LiDAR HD de l'IGN | le câble dessiné passe à moins de 5 cm de la hauteur relevée sur chaque pylône |
| Niveau des cinq quais, crête des capots, contours des toits | LiDAR HD, BD TOPO, BD ORTHO | quais à 21,2 m (Chaudron), 65,0 (Campus), 128,8 (Moufia), 184,9 (Bancoul) et 292,5 (Bois-de-Nèfles) |
| Formes, matières et couleurs | photos à 360° Panoramax de la CINOR et du Groupe GDS (Licence Ouverte 2.0) | regardées, jamais copiées |

Chiffres publiés et repris : 46 cabines de dix places, une cabine toutes les 30 secondes, 272 m de montée, ouverture en mars 2022. Trajet calculé d'un bout à l'autre : 10,8 minutes (publié : 14 minutes).

## Ce qui est supposé

L'intérieur des gares (sol, portillons, bancs, panneaux, éclairage), toute la façade de Bancoul, le garage des cabines vu de la rue, la mécanique cachée sous les capots, la vitesse exacte en gare (0,38 m/s, réglée pour garder 30 secondes entre deux cabines). Les fresques, les logos et la publicité ne sont pas reproduits : les murs restent unis.

**Avant de vendre** : les cinq gares sont des bâtiments récents d'architectes (2022). En France, la liberté de panorama ne couvre pas l'usage commercial. Demander l'accord de la CINOR et des architectes, ou simplifier les gares. Ce n'est pas un avis juridique.

## Comment c'est fait

- `outils/kwfx-telepherique/` : `ligne.py` (mesures vers `ligne.json`), `gares.py`, `mailles.py`, `cabine.py`, `pylones.py`, `stations.py` (Blender), `fabriquer.py` (GLB et `telepherique.blend` gardé), `alleger.py`, `donnees.py` (paysage du labo).
- `jeux/telepherique-labo/kwelafe-fx-telepherique.js` (`KwFX_TELEPHERIQUE` 1.0) : `lire(J)` est du calcul pur (câbles, cabines, portes, gares), `creer(...)` est le rendu three.js.
- `node outils/papang-aujourdhui/ranger_telepherique.cjs` recopie le labo dans Papang (`--verifier` le contrôle, un test aussi).
- `jeux/papang-aujourdhui/telepherique.js` : place sur la carte (application affine, juste à 7 cm), quais et escaliers où l'on marche, murs, cabine où l'on monte, caméra. `?telepherique=0` le retire.

Repère : mètres, x = Est − 342 200, z = 7 687 700 − Nord (RGR92 / UTM 40 S), y = altitude IGN.

## Règles

- Le relief autour des gares vient du LiDAR HD. Le RGE ALTI date d'avant les travaux : avec lui, les cabines passaient 3 m sous terre à la sortie de Moufia. Avec le laser, elles ne touchent rien sur toute la ligne.
- Le plancher d'une cabine arrive au niveau du quai : le quai est 5,37 m sous la crête du capot, la fosse 43 cm plus bas. Mesurer la fosse à la place du quai décale tout.
- Rien ne se pose à moins de 1,05 m du trajet des cabines, un test le contrôle (un banc et un portillon étaient sur leur passage).
- L'ombre d'une gare vient de sa version de loin, sans le sol ni les poteaux.
- Un arbre sous la ligne ne monte pas dans le passage des cabines (`gabarit`).
- Le relief du jeu passe sous les dalles (`creux`) ; les cinq bâtiments de l'IGN à la place des gares sont retirés.
- Deux boutons qui paraissent au même endroit ont chacun leur classe (`porte` pour la kaz, `portecab` pour la cabine).
- Sons réutilisés de la sonothèque : porte du car de Kar Péi, passage de roues du labo Véhicules.

## Tests

`tests/kwfx-telepherique.test.cjs` (calcul, modèles, copie), `tests/papang-telepherique-browser.py` (`--vite` pour un seul format) : quai, murs, de la rue au quai à pied dans les cinq gares, voyage, descente, quatre formats.
