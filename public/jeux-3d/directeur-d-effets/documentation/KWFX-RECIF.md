# KwFX Récif : le récif vivant (23 décembre 2026)

Dernier des six labos de nature acceptés par KWélafé. « Le lagon de La Réunion » montre les poissons et les coraux ; celui-ci montre comment le récif se construit, blanchit quand l'eau chauffe, puis se répare ou non.

- Module : `jeux/paille-en-queue/lib/commun/kwelafe-fx-recif.js` (`KwFX_RECIF` 1.0, option `recif` du Cœur). Du calcul seul, testé sous Node.
- Labo : `jeux/recif-labo/` (outil, pas un jeu : ni score, ni minuteur, ni voix), `window.KwRecifLabo`, `?scene=polype|chantier|ete|histoire|apres`, `?t=0..1`, `?vue=`, `?pause=1`, `?qualite=0|1|2`, `?poissons=0`.
- Polypes faits dans Blender : `outils/recif-blender/polype.py` (`.blend` gardé), un seul `modeles/polype.glb`, puis `outils/fleurs-blender/alleger.cjs`.
- Chaleur de la mer : `jeux/recif-labo/mer.js`, fabriqué par `outils/kwfx-recif/prendre.sh` et `mer.py`. `node outils/kwfx-recif/caler.cjs 1,2,3` montre le calcul à côté des relevés, année par année.

## Les cinq scènes

1. **Un polype** : coupé net, avec ses algues dorées une par une. Quand l'eau chauffe, il les renvoie par la bouche, sa chair devient transparente et on voit le squelette. Blanc n'est pas mort.
2. **Le chantier** : 8 500 ans en coupe, de la plage au large, couche de 250 ans par couche de 250 ans. La hauteur est étirée huit fois, l'écran le dit.
3. **L'été 2025** : un carré de seize mètres, semaine après semaine, avec la vraie chaleur.
4. **De 1999 à 2026** : le même carré, les relevés publiés à côté du calcul.
5. **Et après ?** : trente ans à partir de 13 % de corail vivant ; on choisit les poissons brouteurs, la boue et la fréquence des étés chauds, on compare avec l'essai d'avant.

On touche une colonie pour savoir son nom, sa taille et son état.

## Le calcul et les relevés (moyenne de cinq tirages, sauf la dernière partie)

| Mesure | Terrain | Calcul | Usage |
| --- | --- | --- | --- |
| Corail vivant, 1999 à 2015 | 44 % | environ 44 % | réglage |
| Corail vivant, 2016 à 2024 | 28 % | environ 29 % | réglage |
| Blanchi en 2025 | 62 % | 57 % | réglage |
| Mort en 2025 | 43 % | 36 % | réglage |
| Blanchi en 2016 | 35 % | 25 % | réglage |
| Montée du récif | 0,9 à 7 mm par an | au plus 4,8 | réglage |
| Blanchi en 2019 | 40 % | 35 % | contrôle |
| Mort en 2019 | 15 % sur les platiers | 12 % | contrôle |
| Blanchi en 2024 | presque rien | rien | contrôle |
| Largeur du platier | environ 500 m | 530 m | contrôle |
| Corail vivant, début 2026 | 13 % | environ 21 % | contrôle, **écart** |
| Blanchi en 2004 | 37 % | 8 % | contrôle, **grand écart** |
| Retour des Acropora à Toboggan, 1993 à 2002 | de 1,9 à 25,8 % | de 1,9 à environ 14 % | contrôle, **écart** : trop lent |

Les relevés de corail vivant sautent de dix points d'une année à l'autre, parce que les stations changent et que la mesure a sa marge. Le calcul ne suit pas ces sauts. Le labo montre un seul tirage : ses chiffres s'écartent un peu de cette moyenne.

## Règles

- La chaleur vient des satellites, elle ne s'invente pas. Ce qui est inventé dans « Et après ? » se dit à l'écran.
- Dire quel relevé a réglé le calcul et lequel le contrôle ; montrer l'écart même quand il est grand.
- Ce n'est pas une prévision : ne pas annoncer la fin du récif, ne pas promettre son retour.
- Un seul corail par scène : `KwFX_LAGON.creer({ site: KwFX_RECIF.fond(C), vif: { types, place } })` puis `L.peupler(KwFX_RECIF.planter(colonies, 16))`.
- On ne marche pas sur le corail, on n'y touche pas, on ne ramasse rien dans la réserve.

**Module modifié** : `KwFX_LAGON` 1.5 (`vif`, `L.peupler`, `L.presents`, `site.roches`). Sans ces options, les labos du lagon, de Mayotte et des îles Éparses sont identiques.

## Repères et limites

- Vitesse de pousse, résistance à la chaleur, durée du jeûne de chaque corail, force des cyclones, de la boue et des marées basses : repères réglés pour retrouver les relevés, à faire relire.
- Pente de basalte sous le récif inconnue ici : l'épaisseur calculée (31 m au bord) en dépend entièrement.
- Le carré de seize mètres est inventé et se répète autour de l'œil : ce n'est aucun lieu du lagon.
- Pas d'acidification, pas d'accoutumance des coraux à la chaleur, pas d'échange avec la pente externe.
- La part de nourriture donnée par les algues (90 %) est un repère courant, pas une mesure faite ici.
- Algues dorées dessinées sept fois trop grosses ; coraux de la coupe beaucoup trop grands ; couleur de l'eau en repère.
- Les relevés de 1999 à 2026 sont lus sur la courbe du rapport, à un ou deux points près.

## Sources

État des récifs de La Réunion, IFRECOR, 2026 (Wickel, Rognard, Kerninon et coll., archimer.ifremer.fr/doc/01111/122214) · NOAA Coral Reef Watch, produit à 5 km, version 3.1 (domaine public) · GCRMN, océan Indien occidental, 2017, et projet BECOMING · Montaggioni et Faure, 1980, repris par la Réserve marine et le rectorat, 2012 · Camoin et coll., 1997, doi 10.1007/s003380050080 · Conand et coll., 1997, Peyrot-Clausade et coll., 2000, Chazottes et coll., 2002 (oursins et poissons qui rongent, La Saline) · Jouval et coll., 2019, doi 10.1371/journal.pone.0214163 (jeunes coraux) · Denis et coll., 2013, doi 10.1371/journal.pone.0072618 (algues dorées, Planch'Alizés) · Tourrand et coll., 2013 (Toboggan). Lus en extraits seulement : Naim et coll., 2013, et le bilan BECOMING de 2019.

## Tests

`tests/kwfx-recif.test.cjs`, `tests/kwfx-recif-labo-browser.cjs`, `tests/directeur-recif-browser.py`, `tests/artefact-recif-browser.cjs`.

Non Stable, mesuré dans Chromium (rendu logiciel) seulement, fluidité non mesurée, ressemblance jugée à l'œil sur captures, non testé sur iPhone/iPad. À faire relire par la Réserve marine ou l'Université de La Réunion.
