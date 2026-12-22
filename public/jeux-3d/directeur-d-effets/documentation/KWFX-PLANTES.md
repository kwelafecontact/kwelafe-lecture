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

## Lot 2 : sept plantes de jardin (22 décembre 2026)

Hortensia, oiseau de paradis, rose Édouard, bougainvillier, rose de porcelaine, anthurium, géranium rosat. `KwFX_PLANTES` et `KwFX_PLANTES_RENDU` passent en 1.1. Organes : `modeles/lot2.glb` (1,8 Mo), sources `outils/plantes-blender/lot2.py` et `blend/lot2.blend`.

Deux nouvelles façons de grandir :

- **Buisson** (hortensia, rose Édouard, bougainvillier, géranium rosat). Les tiges poussent nœud par nœud, avec une ou deux feuilles par nœud ; la fleur termine la pousse ou sort à l'aisselle d'une feuille ; les bourgeons du dessous prennent le relais. Plus le chemin de la souche au bourgeon est long, plus la pousse est courte : la vieille tige finit par s'arrêter, et un gourmand parti de la souche la remplace. Le bouton d'hortensia attend la belle saison.
- **Touffe** (oiseau de paradis, rose de porcelaine, anthurium). Un rhizome, des pousses qui sortent l'une après l'autre, des feuilles sur deux rangs ou en spirale, des fleurs à l'aisselle d'une feuille ou au ras du sol.

Disposition des feuilles : opposées, par paires croisées à 90°, pour l'hortensia ; sur deux rangs pour l'oiseau de paradis et la rose de porcelaine. L'angle d'or ne sert plus que là où aucune source ne dit autre chose.

Corrigé au passage, lot 1 compris :

- Un vieux frangipanier s'effondrait vers seize ans et ne refaisait plus de feuilles. Trois causes : une courte sécheresse comptait comme un réveil de printemps, l'arbre dépensait ses réserves les beaux jours sans compter les mauvais, et il ouvrait plus de feuilles qu'il ne pouvait en payer. Il vit maintenant quarante ans dans le calcul, avec de mauvaises années.
- Les fleurs et les fruits étaient dessinés avec le réglage des feuilles : la matière prévue pour eux ne s'activait pas. Les fleurs du frangipanier et les grappes du letchi n'étaient pas alignées sur leur tige.
- Un rameau du calcul qui en représente plusieurs montre maintenant leurs feuilles : le vieux letchi n'est plus clairsemé pour cette raison.

Contours de feuilles : relevés sur planches d'herbier (hortensia GBIF 5101525334, rose 6392815462, bougainvillier 6392821828, anthurium 4079380555, géranium 4030712072). Pour l'oiseau de paradis (3331188144) et la rose de porcelaine (2575941925), les feuilles des planches sont pliées : contour complété d'après photos, donc moins sûr.

La **rose Édouard** n'a pas de description chiffrée trouvée : ses mesures viennent de *Rosa chinensis*, son parent. Le **géranium rosat** de La Réunion est un hybride étudié par Demarne et van der Walt (1989) ; TAXREF ne connaît que *Pelargonium graveolens*.

Retirés : les modèles Blender d'avant de la rose Édouard, de l'hortensia et de l'oiseau de paradis (4,2 Mo). Leurs adresses `bl:` ouvrent les nouvelles plantes. `?flore3d=1` montre encore les modèles du module `flore3d`, que les jeux utilisent.

## Lot 3 : six arbres (22 décembre 2026)

Manguier, flamboyant, badamier, filao, tamarin des Hauts, tan rouge. `KwFX_PLANTES` et `KwFX_PLANTES_RENDU` passent en 1.2. Organes : `modeles/lot3.glb` (2,3 Mo), sources `outils/plantes-blender/lot3.py` et `blend/lot3.blend`.

Le manguier reprend le modèle du letchi (Scarrone). Les cinq autres partagent un nouveau modèle, **arbre** : un tronc et des branches par poussées, réglés espèce par espèce.

- **Badamier** : le tronc fait un étage de branches couchées à chaque vague, les feuilles sont en rosette au bout de chaque rameau. Avant de tomber, elles rougissent (saison fraîche).
- **Flamboyant** : le tronc fourche bas, les branches s'étalent en parasol. Il perd ses feuilles, puis fleurit avec les neuves, d'octobre à janvier.
- **Filao** : tronc droit, port en cône. Ses « feuilles » sont des rameaux verts : une feuille du calcul en vaut 80.
- **Tamarin des Hauts** : ses « feuilles » sont des phyllodes (pétioles élargis) : une feuille du calcul en vaut huit.
- **Tan rouge** : feuilles opposées, à axe ailé et folioles dentées : une feuille du calcul en vaut huit.

Le modèle d'architecture du badamier (Aubréville), du manguier (Scarrone) et du flamboyant (Troll) vient de la mission de KWélafé ; le livre de Hallé, Oldeman et Tomlinson n'a pas été ouvert. Celui du tamarin et du tan rouge est un repère.

L'image, corrigée au passage pour toutes les plantes du labo :

- Des bords blancs entouraient les feuilles quand la chaîne de rendu passait en profil léger : la toile laissait passer le blanc de la page. Elle est maintenant opaque.
- Le halo du ciel posait un voile bleu sur les feuilles du haut : il est presque coupé dans ce labo.
- En profil léger, l'horizon se voilait d'une bande cyan : la brume de `KwFX_PLATEAU` est maintenant étalonnée comme le reste quand on dessine droit à l'écran.
- Au loin, un feuillage en fils garde sa vraie part de vide.

Limites propres au lot : le nombre de bourgeons suivis est plafonné, un arbre de plus de quinze ans paraît donc plus clair qu'en vrai (filao et tamarin surtout) ; la charge en fruits et l'âge de la première fleur sont des repères ; le manguier 'Cogshall' mesuré par le CIRAD à La Réunion (hal-01605996) n'a pas pu être lu en entier.

## Lot 4 : palmiers, fanjans et épiphytes (22 décembre 2026)

Palmiste rouge, latanier rouge, cocotier, fanjan, fanjan mâle, fougère nid d'oiseau, *Angraecum eburneum*, faham. `KwFX_PLANTES` et `KwFX_PLANTES_RENDU` passent en 1.3. Organes : `modeles/lot4.glb` (3,7 Mo), sources `outils/plantes-blender/lot4.py` et `blend/lot4.blend`.

Nouveau modèle, **stipe** : un seul bourgeon, tout en haut, ouvre ses feuilles l'une après l'autre. Pas de bois secondaire : la tige naît à sa grosseur et la garde. Le même modèle sert à l'*Angraecum* (feuilles sur deux rangs) et à la fougère nid d'oiseau (rosette). Le faham, ramifié, reprend le modèle buisson.

- **Palmiste rouge** : le manchon roux et épineux coiffe le stipe, les fleurs sortent dessous, là où une vieille feuille est tombée.
- **Latanier rouge** : jeune, ses pétioles et ses nervures sont rouges ; ils deviennent vert-gris avec l'âge. Pieds mâles et pieds femelles séparés.
- **Cocotier** : les premières feuilles sont entières, puis elles se découpent. Onze mois de la fleur au coco.
- **Fanjan** : fronde trois fois divisée, bas de la fronde nu, manteau de racines qui élargit le pied. **Fanjan mâle** : fronde deux fois divisée, pennes dès la base, pas de manteau. Les jeunes frondes sortent en crosse.
- **Fougère nid d'oiseau, *Angraecum*, faham** : ils vivent posés sur un tronc ou une souche moussue. Ce support est un décor fait dans Blender : le calcul ne le fait pas vivre et ils ne lui prennent rien.

Corrigé au passage, lots 2 et 3 compris : quand deux morceaux de tige se soudaient dans le calcul, les feuilles du second glissaient vers le bas. Elles gardent maintenant leur place.

Espèces menacées ou protégées (palmiste rouge, latanier rouge, *Angraecum*, faham) : la fiche ne donne aucun lieu.

Limites propres au lot : longueur et nombre des frondes de fanjan relevés à l'œil sur photos, faute de description chiffrée ouverte ; vitesse de pousse des palmiers en repères ; aucune photo libre de faham pour la planche ; les cocotiers et palmistes montrés ont onze ans, les très grands ne sont pas calculés.

## Contrôles

- Lots 2 à 4 : `tests/kwfx-plantes-lots.test.cjs`, `tests/kwfx-plantes-arbres.test.cjs`, `tests/kwfx-plantes-arbres-vie.test.cjs` (plus de cinquante tests, contrôles communs dans `tests/plantes-communs.cjs`) : mêmes comptes, trois individus, dix ans avec sécheresse et cyclone, première fleur, architecture des arbres.
- `node --test tests/kwfx-plantes.test.cjs` : 14 tests. Comptes de sucre, d'eau, de feuilles et de fruits justes ; même graine, même vie ; trois individus par espèce ; vingt ans de letchi avec sécheresse et cyclone ; calendrier des fleurs et des fruits ; vanille ; oiseau.
- `node outils/plantes-blender/controle.cjs` : 168 mesures sur 168 dans la fourchette (vingt-sept plantes, médiane de trois individus). Certains individus en sortent : la largeur d'une foliole de letchi n'est dans la fourchette que pour 64 % des feuilles.
- Contour de feuille : 0,2 à 0,3 % d'écart avec la planche d'herbier. Le contour a été relevé sur cette planche : ce chiffre mesure la copie, pas la variété de l'espèce.
- Teinte de la feuille adulte, contre 5 à 10 photos : dix-sept espèces comparées, letchi 3° trop bleu-vert, les autres dans la fourchette. Le filao est plus vif que sur les photos (45 contre 26 à 35), où l'air passe entre les rameaux.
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
- Le lot 5 (bananier, canne à sucre, choca vert) reste à faire, sur le même moteur.
