# Dans la peau d'un poisson : le lagon de Mayotte

Page `jeux/lagon-mayotte/` (23 décembre 2026). Demande de KWélafé : se concentrer sur le lagon autour de l'île, être un poisson qui se balade, trouver toutes les espèces présentes et les présenter. C'est une promenade : ni score, ni minuteur, ni récompense, ni voix.

## Ce qu'on y fait
- On choisit son poisson (douze à l'accueil, les 206 dans le carnet), on garde le doigt posé et on glisse pour le conduire (flèches ou ZQSD au clavier), « Élan » pour filer.
- Si on lâche, il se promène seul : il passe à côté des espèces pas encore rencontrées. Chaque espèce croisée est entourée et se présente. En cinq minutes de promenade simulée, une cinquantaine.
- Matin, midi, soir, nuit : la nuit, d'autres poissons sortent.
- Le carnet : les poissons, les coraux et bêtes du fond, puis toutes les espèces relevées, enfin les sources. « Aller le voir » et « Devenir ce poisson ».

## Ce qui est fait
| | |
|---|---|
| Poissons qui nagent | 206 : 155 déjà modelés pour La Réunion et relevés aussi à Mayotte, 51 nouveaux faits dans Blender |
| Écartés | 11 poissons du lagon de La Réunion sans donnée libre de droits pour Mayotte |
| Décor nouveau | anémone magnifique et ses poissons-clowns, gorgone éventail, corail cuir, *Thalassia*, *Halophila*, turbinaire refaite, tombant jusqu'à une dizaine de mètres |
| Grands voisins | tortue verte, tortue imbriquée, raie aigle, requin corail (modèles du Bestiaire, non modifiés), sur un parcours fixe |
| Inventaire | 4 061 espèces marines, dont 942 poissons osseux et 43 requins et raies |

## Sources
- **Quelles espèces** : GBIF, observations de Mayotte, 23 décembre 2026. Seulement les données CC0 et CC BY 4.0 (dont ZNIEFF, TAXREF, inventaire des scléractiniaires, collections du MNHN) ; 128 espèces connues seulement par des données « non commercial » sont écartées. Chaque nom est contrôlé dans WoRMS. Fichier : `outils/lagon-blender/inventaire-mayotte.json`.
- **Point de comparaison** : Wickel et al., 2014, 760 poissons marins à Mayotte, 118 familles, dont 596 sur le récif (repris par l'IFRECOR en 2015). Notre liste est plus longue : elle ajoute des observations récentes et des poissons d'embouchure, et peut contenir des erreurs de détermination.
- **Ce qu'ils mangent** : Parravicini et coll., PLoS Biology, 2020 (CC BY 4.0, données MIT), par `regimes.py` et `regimes_mayotte.py` ; seize espèces en repère.
- **Formes et couleurs** : 52 espèces regardées sur des photos CC0 ou CC BY, créditées dans `references.json`, aucune copiée.

## Limites
- Le lagon est inventé et resserré : 65 mètres de l'herbier au tombant. Le vrai fait plusieurs kilomètres de large. Il n'est pas posé sur la carte 3D de Mayotte.
- Le tri « lagon, mangrove, large » vient des familles et des profondeurs notées : c'est un repère.
- Tailles montrées, nombre de poissons, vitesses et une partie des habitudes sont des repères. Robes d'adultes seulement.
- 206 poissons nagent sur 942 relevés. Le dugong n'est pas modelé.
- Aucun nom mahorais : pas de source sûre trouvée. À faire relire par un naturaliste de Mayotte.
- Mesuré dans Chromium (rendu logiciel) seulement. Fluidité non mesurée, non testé sur iPhone ni iPad. Pas de son.

## Refaire
`python3 outils/lagon-blender/poissons_mayotte.py` puis `mayotte_decor.py` (modèles), `alleger.cjs` et `ranger.cjs` avec `KW_D=jeux/lagon-mayotte/modeles`, `fiches_mayotte.py` (fiches et inventaire), `vignettes_mayotte.py` (images du carnet, dans l'ordre des fiches). Après un changement du décor : `node outils/lagon-blender/emboites.cjs --mayotte --ecrire`.

Module : `KwFX_LAGON` 1.2, `creer({ lieu: 'mayotte', modeles: { ..., plus } })`, `L.vie.piloter(i, { cap, pente, allure, elan })`. Sans ces options, le lagon de La Réunion est identique.

Tests : `tests/lagon-mayotte-browser.cjs`, `tests/kwfx-lagon.test.cjs`, `tests/contacts-lagon.cjs`.
