# Les éoliennes de l'île (28 décembre 2026)

Demande de KWélafé : « Crée les éoliennes de l'île dans un labo et ensuite ajoute dans Papang ».

Labo `jeux/eoliennes-labo/` (outil, pas un jeu), puis `jeux/papang-aujourdhui/`. **Non Stable, mesuré dans Chromium (rendu logiciel) seulement, fluidité non mesurée, sons non écoutés, non testé sur iPhone ni iPad.**

## Ce qui existe en 2026

Treize machines du même modèle (V100, 2,2 MW) : neuf à La Perrière, Sainte-Suzanne (elles remplacent 37 éoliennes à deux pales rabattables), quatre à Piton Sainte-Rose, inaugurées le 9 juin 2026 (elles remplacent 23 machines, démantelées en 2023). La page Wikipédia de Sainte-Rose donne encore les 23 anciennes : elle est dépassée.

| Quoi | Source | Résultat |
|---|---|---|
| Place des 13 machines | BD TOPO de l'IGN, mise à jour de mai et juin 2026 (précision 2,5 m) ; accord avec les coordonnées de l'étude d'impact de La Perrière | `donnees/parcs.json` |
| Altitude du pied, relief, arbres | LiDAR HD | de 335 à 570 m et de 138 à 362 m |
| Moyeu 80 m, rotor 100 m, pale 49 m, corde 3,9 m, nacelle 10,4 x 3,5 m, axe à 6°, cône de 2°, teinte RAL 7035, 9,3 à 16,6 tr/min | constructeur | repris tels quels |
| Démarrage 3 m/s, arrêt 22 m/s | fiche du V100-2.2 (20 m/s est la valeur du modèle de 1,8 MW) | repris |
| Pied du mât 4,2 m, haut 2,4 m, moyeu à 5,4 m devant l'axe, refroidisseur, lucarnes, escalier | mesurés sur Panoramax (CINOR, Groupe GDS, 2026) et la BD ORTHO ; l'étude de dangers dit « environ 4,4 m » | à 30 cm près |
| Vent dominant est-sud-est, pales en drapeau et rotor face au vent en cyclone | étude de dangers de La Perrière | repris |

Calculé : la courbe de puissance (454 kW à 6 m/s et 1 107 kW à 8 m/s publiés). Supposé : la mécanique dedans, la porte, le rythme des feux, l'espèce des arbres, la place des brides (nombre d'or). L'arbre rapide est ralenti à l'écran.

**Avant de vendre** : ni logo ni nom de marque sur les machines. La forme d'une éolienne récente peut être protégée par un dessin ou modèle : à faire vérifier. Ce n'est pas un avis juridique.

## Comment c'est fait

- `outils/kwfx-eoliennes/` : `machine.py` et `fabriquer.py` (Blender ; `eolienne.blend` gardé, GLB), `donnees.py` (IGN), `sols.py` (efface de la photo les éoliennes et leurs ombres, relève les plateformes).
- `jeux/eoliennes-labo/kwelafe-fx-eoliennes.js` (`KwFX_EOLIENNES` 1.0) : calcul pur (`puissance`, `tours`, `calage`, `avancer`, `pointe`), puis `creer(...)` pour three.js : détail de près, version légère au loin, jamais plus fine qu'un pixel.
- `node outils/papang-aujourdhui/ranger_eoliennes.cjs` recopie le labo dans Papang (`--verifier`, contrôlé par un test).
- `jeux/papang-aujourdhui/eoliennes.js` : places, plateformes de gravier, collisions à pied et en vol, météo, souffle des pales, « Y aller ». `?eoliennes=0` les retire.

## Règles

- Ne poser que les machines en service : vérifier la BD TOPO, pas une page ancienne.
- Une photo aérienne porte les éoliennes couchées à plat, avec leur ombre : les effacer, ou les couvrir.
- Le laser de l'IGN a été volé avant le chantier : près des machines, ne garder que les arbres que la photo montre encore.
- Deux relevés de l'IGN aux noms voisins ne partagent pas le même fichier de réserve (la hauteur des arbres tombait à zéro).
- Dans Papang, l'alizé vient de l'est-sud-est : `air.cap` de `meteo.js` a été corrigé, la pluie et les éoliennes sont d'accord.
- `proche` rend la machine la plus proche, pas la première trouvée : elles sont à moins de 250 m l'une de l'autre.

## Tests

`tests/kwfx-eoliennes.test.cjs` (calcul, places, modèle, copie), `tests/eoliennes-browser.py` (`--labo`, `--papang`).

Artefact privé de la partie seule : « Les éoliennes de La Réunion » (slug `c1465849-0d66-4627-bad4-9fa34b631f4e`, `node outils/artefact-partie.cjs eoliennes <dossier>`), à refaire après chaque changement du labo. Dans Papang, les arbres en volume du labo ne servent pas : ils viennent de `KwFX_PLANTES_LOIN`, montrés à moins de 520 m, car ils ne reçoivent pas la brume du lointain.
