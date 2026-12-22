# KwFX Plantes : la plante est un être vivant

22 décembre 2026. Lot 1 : letchi, vacoa, vanille, frangipanier blanc, rose et rouge. Non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad.

## Où c'est

| Quoi | Fichier |
|---|---|
| La vie, en calcul pur (testée sous Node) | `jeux/paille-en-queue/lib/commun/kwelafe-fx-plantes.js` (`KwFX_PLANTES`) |
| L'image, dans three.js | `jeux/paille-en-queue/lib/commun/kwelafe-fx-plantes-rendu.js` (`KwFX_PLANTES_RENDU`) |
| Les fiches sourcées | `jeux/flore3d-labo/plantes-fiches.js` |
| Le labo | `jeux/flore3d-labo/index.html` et `labo-vivant.js`, onglet Plantes du Directeur d'effets |
| Les organes, faits dans Blender 5.3 | `outils/plantes-blender/` (`kwp.py`, `lot1.py`, `blend/lot1.blend`), sortie `jeux/flore3d-labo/modeles/lot1.glb` (1,3 Mo) |
| Vrai / modèle / écart | `outils/plantes-blender/controle.cjs`, puis `contours_couleurs.py`, qui écrivent `plantes-controle.js` |
| Photos et herbiers observés, avec auteur et licence | `jeux/flore3d-labo/references.json` |

`KwFX_FLORE3D` n'est pas modifié : ses appels et ses copies dans les jeux restent les mêmes. Aucun jeu n'est branché sur les plantes vivantes.

## Ce que fait le calcul

- **Naître.** Letchi : marcotte. Vacoa : graine (une drupe). Frangipanier et vanille : bouture. Les premières racines poussent derrière une vitre pendant quatorze mois.
- **Se nourrir.** Photosynthèse heure par heure et par classe de lumière reçue (loi de Beer-Lambert dans la couronne, cinq directions), température, stomates, eau du sol. La nuit, la plante consomme sans produire. Le sucre se partage selon la demande de chaque organe (principe de GreenLab).
- **Grandir.** Bourgeon par bourgeon, sans agrandissement. Modèles de Hallé et Oldeman : Scarrone (letchi), Leeuwenberg (frangipanier), Stone (vacoa), liane à croissance continue (vanille). Le bois suit la règle de Léonard de Vinci, exposant 2 pour le letchi et 2,8 pour le frangipanier, plus les « tuyaux » laissés par les feuilles. Le vacoa n'épaissit pas : c'est une monocotylédone.
- **La feuille.** Elle s'ouvre, verdit, mûrit, jaunit, brunit, se détache, tombe en glissant, brunit au sol, disparaît. Causes : âge, ombre, sécheresse, vent, froid, saison. Sa couleur sort de ses pigments.
- **Fleurir et fructifier.** Le letchi demande neuf nuits fraîches et des réserves ; un rameau qui a porté doit refaire deux à quatre pousses, d'où les mauvaises années. La vanille ne donne de gousse que mariée à la main.
- **Le temps qu'il fait.** Normales 1991-2020 de Gillot (Météo-France), moins 0,65 °C par 100 m. Pluie, sécheresse, coup de vent, cyclone, puis reprise depuis les bourgeons vivants.
- **Les autres vivants.** La vanille grimpe sur un vacoa calculé et pèse dessus. Un oiseau se pose sur une vraie branche, qui ploie selon son poids ; il mange un vrai fruit du compte et peut semer une graine plus loin.

## L'image

Organes de Blender en instances, squelette de la plante dans une texture. Le vent secoue chaque article à sa fréquence propre, puis chaque branche entraîne celles qu'elle porte. Le contre-jour est la lumière transmise calculée, coupée par la carte d'ombres : aucune lueur n'est ajoutée. Une seule lumière : KwFX Chaîne, avec l'anti-crénelage du moteur.

Triangles mesurés pour un budget donné, à la distance d'ouverture du labo :

| Budget | Letchi | Vacoa | Frangipanier rose |
|---|---|---|---|
| 60 000 | 47 894 | 20 096 | 40 260 |
| 9 000 | 9 022 | 9 064 | 8 872 |
| 3 500 | 3 628 | 3 520 | 3 436 |
| 900 | 1 052 | 920 | 932 |

À 900, l'arbre paraît clairsemé : c'est le travail de l'imposteur octaédrique, qui n'est pas fait.

## Contrôles

- `node --test tests/kwfx-plantes.test.cjs` : 14 tests. Comptes de sucre, d'eau, de feuilles et de fruits justes ; même graine, même vie ; trois individus par espèce ; vingt ans de letchi avec sécheresse et cyclone ; calendrier des fleurs et des fruits ; vanille ; oiseau.
- `node outils/plantes-blender/controle.cjs` : 55 mesures sur 55 dans la fourchette publiée (médiane de trois individus). Certains individus en sortent : la largeur d'une foliole de letchi n'est dans la fourchette que pour 64 % des feuilles.
- Contour de feuille : 0,2 à 0,3 % d'écart avec la planche d'herbier. Le contour a été relevé sur cette planche : ce chiffre mesure la copie, pas la variété de l'espèce.
- Teinte de la feuille adulte, contre 5 à 10 photos : vacoa, vanille et frangipanier dans la fourchette, letchi 3° trop bleu-vert.
- `node tests/plantes-vivantes-browser.cjs` : quatre formats passés à `KwFX_INTERFACE` (90 à 99 sur 100, aucune faute ni « à corriger »), chaque bouton agit. `--etapes` refait une capture par étape de vie.
- Spectres comparés, hors dépôt, au modèle PROSPECT de référence : écart moyen de 0,02 à 0,04 en réflexion.

## Ce qui a été tranché

- **Vacoa** : 6 à 9 m en culture (deux sources), 15 à 20 m au plus dans la nature (deux autres sources). Le modèle vise la première.
- **PROSPECT** : les paquets publiés sont en GPL-3. Aucun code ni aucune table n'en est repris ; les équations de 1990 sont réécrites et les courbes d'absorption sont des repères.
- **Noms** : « Bois de couleurs des Hauts » devient tan rouge, *Weinmannia tinctoria* ; « Jumellea (faham) » devient *Jumellea fragrans* ; *Cyathea glauca* devient *Alsophila glaucifolia*. Corrigés à l'affichage du labo, pas dans `flore3d`. Vérifiés par GBIF, qui reprend TAXREF ; l'index du CBN de Mascarin n'a pas été ouvert.
- **Merle Maurice** : ajouté au Bestiaire (Blender, neuf photos prises à La Réunion, fiche sourcée). Il est dit introduit et envahissant. Il n'a pas de voix. Il ne mange que sur le letchi, où une photo le montre.

## Ce qui manque ou n'est pas sûr

- Imposteur octaédrique, organes fanés, fruit piqué et peau de letchi au sol : non faits.
- Silhouette contre trois photos : non mesurée, faute de photos d'arbres entiers bien séparés.
- La thèse d'Evelyne Costes n'a pas pu être ouverte (page de contrôle de HAL) : seul son résumé a servi. La Flore des Mascareignes n'a pas été lue directement.
- Sel, compétition entre plantes voisines, décomposition fine de la litière : absents ou simplifiés.
- Beaucoup de réglages sont des « repères » : la fiche le dit valeur par valeur.
- Vingt ans de letchi demandent plusieurs secondes de calcul ; le labo calcule par tranches et dit la vitesse tenue. Durée sur iPad inconnue.
- Les lots 2 à 5 restent à faire, sur le même moteur.
