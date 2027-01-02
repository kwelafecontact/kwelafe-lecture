# KwFX Plantes : la plante est un être vivant

22 décembre 2026. Trente plantes en cinq lots : letchi, vacoa, vanille et trois frangipaniers (lot 1), plantes de jardin (lot 2), arbres (lot 3), palmiers, fanjans et épiphytes (lot 4), bananier, canne et choca (lot 5). Non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad.

## Où c'est

| Quoi | Fichier |
|---|---|
| La vie, en calcul pur (testée sous Node) | `jeux/paille-en-queue/lib/commun/kwelafe-fx-plantes.js` (`KwFX_PLANTES`) |
| L'image, dans three.js | `jeux/paille-en-queue/lib/commun/kwelafe-fx-plantes-rendu.js` (`KwFX_PLANTES_RENDU`) |
| Les fiches sourcées | `jeux/flore3d-labo/plantes-fiches.js` |
| Le labo | `jeux/flore3d-labo/index.html` et `labo-vivant.js`, onglet Plantes du Directeur d'effets |
| Les organes, faits dans Blender 5.3 | `outils/plantes-blender/` (`kwp.py`, `lot1.py` à `lot5.py`, `blend/lot1.blend` à `lot5.blend`), sortie `jeux/flore3d-labo/modeles/lot1.glb` à `lot5.glb` (1,3 à 3,4 Mo) |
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

À 900, l'arbre paraît clairsemé : au loin, prendre la version légère (« Les arbres vus de loin », plus bas).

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

Palmiste rouge, latanier rouge, cocotier, fanjan, fanjan mâle, fougère nid d'oiseau, *Angraecum eburneum*, faham. `KwFX_PLANTES` et `KwFX_PLANTES_RENDU` passent en 1.3. Organes : `modeles/lot4.glb` (3,4 Mo), sources `outils/plantes-blender/lot4.py` et `blend/lot4.blend`.

Nouveau modèle, **stipe** : un seul bourgeon, tout en haut, ouvre ses feuilles l'une après l'autre. Pas de bois secondaire : la tige naît à sa grosseur et la garde. Le même modèle sert à l'*Angraecum* (feuilles sur deux rangs) et à la fougère nid d'oiseau (rosette). Le faham, ramifié, reprend le modèle buisson.

- **Palmiste rouge** : le manchon roux et épineux coiffe le stipe, les fleurs sortent dessous, là où une vieille feuille est tombée.
- **Latanier rouge** : jeune, ses pétioles et ses nervures sont rouges ; ils deviennent vert-gris avec l'âge. Pieds mâles et pieds femelles séparés.
- **Cocotier** : les premières feuilles sont entières, puis elles se découpent. Onze mois de la fleur au coco.
- **Fanjan** : fronde trois fois divisée, bas de la fronde nu, manteau de racines qui élargit le pied. **Fanjan mâle** : fronde deux fois divisée, pennes dès la base, pas de manteau. Les jeunes frondes sortent en crosse.
- **Fougère nid d'oiseau, *Angraecum*, faham** : ils vivent posés sur un tronc ou une souche moussue. Ce support est un décor fait dans Blender : le calcul ne le fait pas vivre et ils ne lui prennent rien.

Corrigé au passage, lots 2 et 3 compris : quand deux morceaux de tige se soudaient dans le calcul, les feuilles du second glissaient vers le bas. Elles gardent maintenant leur place.

Espèces menacées ou protégées (palmiste rouge, latanier rouge, *Angraecum*, faham) : la fiche ne donne aucun lieu.

Limites propres au lot : longueur et nombre des frondes de fanjan relevés à l'œil sur photos, faute de description chiffrée ouverte ; vitesse de pousse des palmiers en repères ; aucune photo libre de faham pour la planche ; les cocotiers et palmistes montrés ont onze ans, les très grands ne sont pas calculés.

## Lot 5 : bananier, canne à sucre, choca vert (22 décembre 2026)

Trois plantes dont la tige ne fleurit qu'une fois. `KwFX_PLANTES` et `KwFX_PLANTES_RENDU` passent en 1.4. Organes : `modeles/lot5.glb` (1,3 Mo), sources `outils/plantes-blender/lot5.py` et `blend/lot5.blend`.

- **Bananier.** Ce n'est pas un arbre : le faux tronc est fait de gaines de feuilles. Un rejet planté gagne en force, ouvre une trentaine de feuilles, puis fleurit vers onze à douze mois. Le régime se penche avec sa baba figue, mûrit en quatre mois environ, la tige meurt et un rejet la remplace. Le vent déchire les feuilles entre les nervures, et une feuille déchirée le reste : trois formes dans Blender (entière, fendue, en lanières). La jeune feuille sort roulée en cigare.
- **Canne à sucre.** Un tronçon couché dans la terre donne une touffe. Feuilles sur deux rangs, plumets en juin et juillet. En octobre on la coupe au ras du sol : les tiges emportent leur sucre, la souche repart.
- **Choca vert.** Une rosette seule pendant huit ans, puis une hampe de 6,6 m, des fleurs blanc verdâtre, des bulbilles, et la mort. La fiche dit que la plante est envahissante à La Réunion.

Ce que le lot a appris au moteur : une feuille morte qui pend le long de la tige ne respire plus et ne fait plus d'ombre à la couronne (`jupe`) ; sans cela le bananier mourait de faim. Dans une vue de près, ce qui est dans l'image se dessine avant le reste. Un saut dans le temps ne fait plus tomber cinquante feuilles d'un coup. Dans une touffe serrée, le bourgeon qui part est celui qui a de la place le plus près du milieu (`serre`) : sans cela la canne se séparait en deux paquets. Le bac vitré qui montre les racines se retire dès que la plante est trop grande pour lui (90 jours pour le bananier et la canne).

Limites propres au lot : aucune planche d'herbier ne montre une feuille entière de ces trois espèces à plat, leur contour suit donc les largeurs publiées et les photos, sans superposition ; un « fruit » du calcul est une main entière de bananes ; le mois de la coupe est fixé à octobre, alors que la campagne dure plusieurs mois ; bananiers et cannes cultivés sont des hybrides, la fiche donne l'espèce principale ; le bananier est un peu moins vif que sur les photos (39 contre 41 à 60) ; aucune photo libre de canne prise à La Réunion pour la planche, celle qui est montrée vient de Guyane.

## Finitions des cinq lots (23 décembre 2026)

Les captures « une par étape de vie », en paysage et en portrait, ont été refaites pour les vingt-quatre plantes des lots 2 à 5 et le letchi, puis regardées une par une. Elles ont montré des défauts que les mesures ne voyaient pas :

- **Letchi** : l'arbre portait peu de grappes et ses nouvelles feuilles les cachaient. Un arbre chargé retient maintenant ses pousses (`fleur.frein`), et un rameau moins éclairé peut fleurir (`fleur.clarte`) : la mauvaise année reste possible. Les deux réglages sont des repères. Les grappes sortent de la couronne et pendent au dehors.
- **Badamier et filao** : trop clairs. Les pousses portent plus de nœuds et le nombre de bourgeons suivis monte à 900 et à 600.
- **Touffes, palmiers et fougères** : la hauteur annoncée comptait des feuilles adultes ou pas encore sorties (69 cm pour une noix de coco à peine germée) ; elle suit maintenant la taille du moment (`hauteur()`).
- **Anthurium** : la première hampe est à la taille des feuilles du jeune pied.
- **Rose de porcelaine** : une seule touffe serrée, et non des tiges éparses.
- **Branches fines** : gardées à un point d'écran au moins, sinon les feuilles d'un arbre vu de loin semblaient flotter.
- **Coup de vent** : les feuilles qui jaunissent se détachent dès une rafale ordinaire ; avant, à 80 km/h, rien ne tombait si aucune branche ne cassait (seuils en repères).
- **Étapes** : manguier en fleurs en août, hortensia avec ses têtes fanées, puis en saison fraîche. Le bouton de l'étape la plus proche s'allume, et le texte annonce les fleurs même quand l'arbre porte déjà des fruits.

### Suite, le même jour

- **Vieux letchi** : il s'épuisait après quinze ans parce qu'il refaisait des feuilles juste avant de fleurir. Il se repose maintenant au frais, d'avril à juin (`fleur.calme`, mois et part en repères ; sans l'option, rien ne change). Trois graines suivies jusqu'à vingt ans : de bonnes et de mauvaises récoltes, plus d'effondrement. Les étapes « Letchis mûrs » et « Vieil arbre » s'ouvrent à la mi-décembre, quand la plupart des fruits sont rouges.
- **Vieux badamier** : il n'était pas clairsemé, l'étape le montrait peu après sa chute des feuilles. Elle est maintenant en mai.
- **Palmes sur un appareil lent** : quand le budget de triangles baisse, une plante à soixante grandes feuilles au plus les garde toutes, avec leurs folioles (à partir de 3 500 triangles). Avant, sept palmes étaient tirées au sort et agrandies : le cocotier ressemblait à un bananier.
## Des feuilles qui ne se croisent plus (23 décembre 2026)

Quand `KwFX_CONTACTS` est chargé avant le rendu, une feuille qui en traverse une autre tourne un peu autour de son attache et garde ce réglage toute sa vie (`f.ecart`). Le calcul attend que la plante cesse de changer et avance de six millisecondes par image. `V.croisements()` compte les paires, `V.demeler(ms)` force le calcul. Letchi : de 8 085 à 585 ; badamier : de 1 794 à 148 ; plantes à grandes feuilles : de 0 à 2. `V.horsBois(point, marge)` garde la caméra hors du tronc et des branches. En mode Paysage, le sentier reste libre d'arbres. Test : `tests/plantes-feuilles-browser.cjs`.

## Contrôles

- Lots 2 à 5 : `tests/kwfx-plantes-lots.test.cjs`, `tests/kwfx-plantes-tiges.test.cjs`, `tests/kwfx-plantes-arbres.test.cjs`, `tests/kwfx-plantes-arbres-vie.test.cjs`, `tests/kwfx-plantes-arbres-fleurs.test.cjs`, `tests/kwfx-plantes-vieux.test.cjs` (plus de cinquante tests, contrôles communs dans `tests/plantes-communs.cjs`) : mêmes comptes, trois individus, dix ans avec sécheresse et cyclone, première fleur, architecture des arbres.
- `node --test tests/kwfx-plantes.test.cjs` : 14 tests. Comptes de sucre, d'eau, de feuilles et de fruits justes ; même graine, même vie ; trois individus par espèce ; vingt ans de letchi avec sécheresse et cyclone ; calendrier des fleurs et des fruits ; vanille ; oiseau.
- `node outils/plantes-blender/controle.cjs` : 188 mesures sur 188 dans la fourchette (trente plantes, médiane de trois individus). Certains individus en sortent : la largeur d'une foliole de letchi n'est dans la fourchette que pour 64 % des feuilles.
- Contour de feuille : 0,2 à 0,3 % d'écart avec la planche d'herbier. Le contour a été relevé sur cette planche : ce chiffre mesure la copie, pas la variété de l'espèce.
- Teinte de la feuille adulte, contre 5 à 10 photos : vingt-huit espèces comparées ; hors fourchette de peu : letchi (3° trop bleu-vert), fanjan (3°) et faham (3°). La saturation sort de la fourchette pour dix espèces, de 1 à 10 points (palmiste rouge et filao les plus loin). Le filao est plus vif que sur les photos (45 contre 26 à 35), où l'air passe entre les rameaux.
- `node tests/plantes-vivantes-browser.cjs` : quatre formats passés à `KwFX_INTERFACE` (90 à 99 sur 100, aucune faute ni « à corriger »), chaque bouton agit. `--etapes` refait une capture par étape de vie.
- Spectres comparés, hors dépôt, au modèle PROSPECT de référence : écart moyen de 0,02 à 0,04 en réflexion.

## Ce qui a été tranché

- **Vacoa** : 6 à 9 m en culture (deux sources), 15 à 20 m au plus dans la nature (deux autres sources). Le modèle vise la première.
- **PROSPECT** : les paquets publiés sont en GPL-3. Aucun code ni aucune table n'en est repris ; les équations de 1990 sont réécrites et les courbes d'absorption sont des repères.
- **Noms** : « Bois de couleurs des Hauts » devient tan rouge, *Weinmannia tinctoria* ; « Jumellea (faham) » devient *Jumellea fragrans* ; *Cyathea glauca* devient *Alsophila glaucifolia*. Corrigés à l'affichage du labo, pas dans `flore3d`. Vérifiés par GBIF, qui reprend TAXREF ; l'index du CBN de Mascarin n'a pas été ouvert.
- **Merle Maurice** : ajouté au Bestiaire (Blender, neuf photos prises à La Réunion, fiche sourcée). Il est dit introduit et envahissant. Il n'a pas de voix. Il ne mange que sur le letchi, où une photo le montre.

## Ce qui manque ou n'est pas sûr

- Organes fanés et peau de letchi au sol : faits pour sept plantes (voir « Ce qui reste au pied ») ; les autres plantes ne laissent encore que leurs feuilles et leurs fruits.
- Silhouette : mesurée pour quatorze plantes (voir plus bas) ; pour les autres, pas assez de photos de la plante entière, bien séparée.
- La thèse d'Evelyne Costes n'a pas pu être ouverte (page de contrôle de HAL) : seul son résumé a servi. La Flore des Mascareignes n'a pas été lue directement.
- Sel, compétition entre plantes voisines, décomposition fine de la litière : absents ou simplifiés.
- Beaucoup de réglages sont des « repères » : la fiche le dit valeur par valeur.
- Vingt ans de letchi demandent plusieurs secondes de calcul ; le labo calcule par tranches et dit la vitesse tenue. Durée sur iPad inconnue.
- Les plantes vivantes ne sont branchées dans aucun jeu, et le mode Paysage du labo montre encore les modèles de `flore3d`.

## La silhouette contre des photos (23 décembre 2026)

`outils/plantes-blender/silhouettes.cjs <dossier>` dessine le modèle sur fond uni (trois âges, quatre côtés, sans les feuilles tombées), puis `silhouettes.py <dossier>` le compare à 54 photos de plantes entières (GBIF, iNaturalist, Wikimedia Commons ; 17 prises à La Réunion). Adresses, auteurs, licences et contours suivis à la main : `silhouettes.json`. Les photos sont observées et mesurées, jamais copiées ni montrées. La note est celle de `KwFX_OBJETS.comparer` : surface commune divisée par surface totale, à la même taille.

Une plante n'a pas la forme de sa voisine : on mesure donc aussi les vraies plantes entre elles. C'est ce chiffre qui sert de repère, pas 100.

| Plante | Photos | Vraies entre elles | Modèle, trois âges | Modèle, âge le plus proche |
|---|---|---|---|---|
| Letchi | 4 | 58 % | 65 % | 68 % |
| Vacoa | 5 | 57 % | 53 % | 59 % |
| Frangipanier | 3 | 51 % | 60 % | 62 % |
| Manguier | 5 | 66 % | 66 % | 71 % |
| Flamboyant | 4 | 63 % | 55 % | 64 % |
| Badamier | 4 | 68 % | 51 % | 68 % |
| Filao | 4 | 62 % | 68 % | 69 % |
| Tamarin des Hauts | 4 | 54 % | 62 % | 63 % |
| Latanier rouge | 2 | 61 % | 59 % | 61 % |
| Cocotier | 5 | 58 % | 52 % | 63 % |
| Fanjan | 3 | 72 % | 44 % | 65 % |
| Fanjan mâle | 3 | 56 % | 44 % | 53 % |
| Bananier | 3 | 38 % | 37 % | 40 % |
| Choca vert | 5 | 71 % | 69 % | 74 % |

Corrigé grâce à cette mesure :

- **Badamier** : il gardait toute sa vie la forme d'un sapin posé au sol. Sa flèche se divise maintenant entre 9,5 et 12 m et il perd ses branches basses (`releve`). Le vieil arbre passe de 48 à 69 %.
- **Fanjans** : les jeunes frondes restaient droites comme un plumeau. Elles s'arquent dès qu'elles sont ouvertes et font un parasol.
- **Frangipanier** : fourches plus serrées et plus dressées, tronc visible.
- **Letchi** : tronc un peu dégagé en vieillissant.

`releve: { age: [début, fin], part }` est une option de la vie : la couronne remonte, l'arbre se défait des branches qui restent sous cette part de sa hauteur. Sans elle, rien ne change.

Deuxième passe, le même jour :

- **Letchi** : la largeur pour un mètre de haut passe d'environ 1,3 à 1,0 chez l'arbre de huit ans et le vieil arbre (photos : de 0,54 à 0,98). L'arbre de trois ans est resté large (1,4), aucune photo de cet âge.
- **Vieux frangipanier** : de 1,5 à 1,2 (photos : de 0,83 à 0,98) ; ses branches montent et la couronne se dégage du sol.
- **Vacoa** : sa première fourche vient vers six ou sept ans au lieu de neuf, sa tête se remplit, et le vieil arbre garde un tronc visible. À neuf ans : 41 % au lieu de 24 %.
- **Badamier** : la flèche se divise entre 7,5 et 9 m. À neuf ans : 58 % au lieu de 51 %.
- **Fanjan** : frondes plus nombreuses et plus arquées. À treize ans : 65 % au lieu de 54 %.

`cime` (et `cimeAge: [début, fin]`) est une option de la vie : largeur de la couronne pour un mètre de haut, arrondie en dôme. Au bord, une pousse se redresse au lieu de s'écarter encore, et un rameau seul très loin de la couronne tombe. Sans elle, rien ne change.

Reste à voir : badamier de quatre ans en flèche (26 %) et fanjan de deux et six ans étalé (24 et 42 %) : les photos montrent des plantes adultes, ces âges n'ont donc pas de vrai repère. Latanier : deux photos seulement. Le contour suivi à la main est une appréciation ; l'âge des plantes photographiées est inconnu.

## Les arbres vus de loin (23 décembre 2026)

Module `KwFX_PLANTES_LOIN` 1.0 (`kwelafe-fx-plantes-loin.js`, option `plantes-loin` du Cœur). La plante calculée est photographiée sous 64 angles, plus serrés vers l'horizon. On garde sa couleur, son relief, sa profondeur et la part de ciel que reçoit chaque feuille, jamais la lumière du soleil. Au loin, un arbre est fait de deux triangles qui mélangent les trois photos les plus proches de l'œil, corrigées par la profondeur, puis éclairées par le vrai soleil du moment. L'ombre au sol est la photo prise du côté du soleil, couchée par terre (deux triangles de plus, sol plat seulement).

Dans le labo : « Vu de loin », boutons « Beaucoup de pieds » (la vraie plante au centre, 420 autour) et « Comparer ». `?loin=0` coupe. Pas pour la vanille ni pour les plantes perchées.

Pour un jeu : `jeux/commun/arbres-loin/<espèce>` (vingt grandes plantes, 276 à 907 Ko chacune, 13 Mo en tout), fabriquées par `node outils/plantes-loin/cuire.cjs`. **Aucun jeu ne s'en sert encore.** Ces fichiers ne partent pas dans l'artefact du Directeur, où le labo prend ses photos lui-même.

```js
const C = await KwFX_PLANTES_LOIN.charger({ THREE, renderer, url: '../commun/arbres-loin/letchi' });
const F = KwFX_PLANTES_LOIN.foret({ THREE, scene, cliche: C, ombreSol: true, pres: 20, places: [[x, y, z, taille, tour]] });
F.maj(dt, camera, { soleil: [x, y, z], vent: 4 });   // à chaque image
F.proches(camera.position, 3);                          // les plus proches : y montrer la vraie plante
```

Mesuré contre la vraie plante, même œil et même soleil, huit côtés et trois hauteurs de vue (`outils/plantes-blender/loin-mesure.cjs <dossier> --regler=1`, qui écrit aussi les réglages dans le module). « Relais » : distance à partir de laquelle la photo a autant de points que l'écran, avec des photos de 160 points. La netteté est le contraste entre points voisins, rapporté à celui de la vraie (1 = pareil).

| Plante | Forme commune avec la vraie | Surface de feuillage | Netteté | Relais (écran de 900 points) |
|---|---|---|---|---|
| Letchi | 79 % | 99 % | 0,75 | 35 m |
| Vacoa | 80 % | 100 % | 0,66 | 54 m |
| Frangipanier blanc | 86 % | 99 % | 0,99 | 26 m |
| Frangipanier rose | 86 % | 99 % | 1,00 | 26 m |
| Frangipanier rouge | 86 % | 99 % | 0,98 | 26 m |
| Hortensia | 81 % | 100 % | 0,84 | 17 m |
| Oiseau de paradis | 73 % | 100 % | 1,23 | 26 m |
| Rose edouard | 72 % | 100 % | 0,84 | 16 m |
| Bougainvillier | 81 % | 100 % | 0,65 | 26 m |
| Rose de porcelaine | 73 % | 99 % | 0,95 | 38 m |
| Anthurium | 77 % | 99 % | 1,55 | 9 m |
| Geranium rosat | 88 % | 99 % | 0,96 | 11 m |
| Manguier | 88 % | 99 % | 0,86 | 45 m |
| Flamboyant | 69 % | 101 % | 0,76 | 77 m |
| Badamier | 64 % | 100 % | 0,82 | 69 m |
| Filao | 80 % | 99 % | 1,01 | 102 m |
| Tamarin des hauts | 68 % | 99 % | 0,86 | 71 m |
| Tan rouge | 65 % | 100 % | 0,65 | 71 m |
| Palmiste rouge | 62 % | 100 % | 0,73 | 49 m |
| Latanier rouge | 67 % | 100 % | 1,22 | 47 m |
| Cocotier | 60 % | 101 % | 0,68 | 98 m |
| Fanjan | 74 % | 101 % | 1,03 | 38 m |
| Fanjan male | 78 % | 100 % | 1,04 | 23 m |
| Bananier | 83 % | 100 % | 0,90 | 56 m |
| Canne a sucre | 61 % | 100 % | 0,77 | 46 m |
| Choca vert | 72 % | 100 % | 0,95 | 29 m |

- La surface et la couleur moyenne ont servi au réglage : leur bon accord ne prouve rien de plus. La forme commune, elle, n'a pas été réglée. Elle est basse pour les plantes fines (cocotier, canne, palmiste), où un décalage d'un point suffit à la faire tomber.
- Le bleu du feuillage reste un peu en dessous pour les plantes luisantes (bananier, fanjans).
- Corrigé en chemin, dans `KwFX_PLANTES_RENDU` : au-delà de 9 000 feuilles lointaines, les dernières disparaissaient sans prévenir. Le tamarin des Hauts, le tan rouge et le manguier perdaient leur feuillage du fond.
- Coût non mesuré sur iPhone et iPad. Une photo occupe environ 11 Mo de mémoire graphique avec des vues de 128 points, 17 Mo avec 160.
- Pas fait : niveau intermédiaire en triangles pour les moyennes distances, ombre au sol sur un terrain en pente, fondu entre la vraie plante et la photo.

### Papang, l'île d'aujourd'hui : ne pas brancher ces arbres (24 décembre 2026)
Vérifié avant de le faire : le jeu a déjà ses arbres lointains en 2 triangles, avec ses propres photos (`jeux/papang-aujourdhui/flore.js`, 40 plantes, un fichier de 4,7 Mo, environ 59 Mio de mémoire d'image). Les photos de `jeux/commun/arbres-loin/` ne couvrent que 18 de ces 40 plantes, pèsent 12,5 Mo pour 20 plantes et demanderaient environ 427 Mio si toutes étaient chargées (calculé, pas mesuré sur appareil). À garder pour un jeu ou un labo qui n'a pas encore d'arbres lointains et qui ne montre que quelques espèces.


## Les fruits piqués (24 décembre 2026)

Option `piqueurs` de `KwFX_PLANTES.naitre` (le labo la coche d'office, case « Les oiseaux et les insectes piquent les fruits »). Sans elle, rien ne change. Le tirage a sa propre graine : la plante vit la même vie tant qu'aucun fruit n'est atteint.

| Plante | Coup de bec (merle de Maurice) | Mouche des fruits |
| --- | --- | --- |
| Letchi | oui (FDGDON) | oui (entretien Cirad, Parallèle Sud) |
| Manguier | oui (FDGDON) | oui (Cirad, Grechi et al. 2019) |
| Badamier | aucune source, non montré | oui (hôtes relevés à La Réunion en 2018 et 2019) |
| Bananier | oui (LIFE+ Forêt Sèche) | non montrée |

Les autres plantes n'ont pas de piqueur : aucune source ne les montre.

- **Calcul** : la mouche pond sur un fruit à partir de mi-maturité, plus souvent quand il fait chaud ; la tache s'étale et le fruit tombe après 14 jours. L'oiseau perce la peau d'un fruit mûr, qui reste accroché et perd de sa chair ; au troisième coup il n'en reste rien. Guêpe jaune et abeille ne viennent que sur un fruit déjà ouvert, par temps doux et sec ; la mouche dans les trois jours de sa ponte.
- **Dessin** : déchirures (chair, noyau du letchi) et piqûres modelées dans Blender (`outils/plantes-blender/piques.py`, `.blend` gardé, `modeles/piques.glb`, angle d'or et rapport φ), posées sur le fruit ; insectes repris du Bestiaire des insectes. Bouton « Fruit piqué ».
- **Ce qui est mesuré** : sur 8 ans de manguier, environ 8 % des fruits arrivés à mi-maturité sont piqués, la valeur sur laquelle la chance par jour a été réglée (8,3 % pour la mangue Cogshall) : ce n'est pas un contrôle à l'aveugle.
- **Repères à faire valider** : toutes les autres chances par jour, le nombre de coups, la chair prise, les durées. Les guêpes et les abeilles sur fruits ouverts viennent de sources hors de La Réunion (université de l'Iowa et de Virginie).
- **Limites** : un « fruit » de bananier est une main, un seul doigt est montré ; pas de chauve-souris, de rat ni de papillon piqueur ; aucun jeu branché ; non testé sur iPhone ni iPad.

Tests : `node --test tests/kwfx-plantes-piques.test.cjs`, captures `tests/captures-plantes/apres/letchi-pique.jpg` et `manguier-pique.jpg`.

## Ce qui reste au pied (24 décembre 2026)

Option `fanes` de `KwFX_PLANTES.naitre`, que le labo Plante 3D donne d'office (`?fanes=0` la coupe). Bouton « Au pied ».

| Plante | Ce qui tombe | Reste au sol |
| --- | --- | --- |
| Frangipaniers (3) | la fleur entière | 9 jours |
| Rose Édouard | des pétales | 9 jours |
| Bougainvillier | des bractées | 25 jours |
| Flamboyant | des pétales | 14 jours |
| Letchi | la peau et le noyau | 60 jours après le fruit |

- **Calcul** : une liste à part, avec son propre tirage ; la plante vit exactement la même vie avec ou sans l'option. 240 pièces au plus. Un letchi tombé reste entier deux semaines, puis il ne montre plus que sa peau et son noyau ; un oiseau qui finit un fruit laisse aussi la peau.
- **Dessin** : pétales repris des modèles des lots, aplatis et froissés, et coque du fruit ouverte, dans Blender (`outils/plantes-blender/fanes.py`, `.blend` gardé, `modeles/fanes.glb`, angle d'or et rapport φ).
- **Repères à faire valider** : toutes les quantités et toutes les durées. Aucune source ne les donne. La peau laissée par l'oiseau est une supposition.
- **Limites** : le vent ne déplace pas ce qui est posé ; la pluie ne fait pas pourrir plus vite ; aucun jeu branché ; vu dans Chromium seulement, non testé sur iPhone ni iPad.

Test : `node --test tests/kwfx-plantes-pied.test.cjs`.

## Lot 6 : le camphrier (25 décembre 2026)
Demande de KWélafé, pour les allées du Jardin de l'État dans Papang. *Cinnamomum camphora*, introduit, naturalisé et potentiellement envahissant à La Réunion (index du CBN de Mascarin, repris par l'UICN). Fiche `camphrier` (lot 6) dans `jeux/flore3d-labo/plantes-fiches.js`, organes `jeux/flore3d-labo/modeles/lot6.glb` faits par `outils/plantes-blender/lot6.py` (`.blend` gardé).
- **D'après des photos libres** (iNaturalist, CC BY : Augustin Soulard à La Providence, Saint-Denis ; belvedere04, tokue et tbc_watanabe au Japon ; lucaschristo en Australie). Le contour de la feuille est relevé sur la photo de lucaschristo (observation 324965789) ; les photos ont été regardées, aucune n'est copiée.
- **Organes** : feuille ovale à longue pointe, bord ondulé, trois nervures parties de la base (les deux latérales à 1/φ de la demi-largeur), queue de 2,6 cm ; grappe de petites fleurs crème ; baie noire posée sur sa coupe ; écorce gris-brun fissurée en long.
- **Une « feuille » du calcul est un rameau de quatre feuilles** (`gerbe: 4`, à l'angle d'or), comme pour le badamier. De loin, ce rameau devient deux plans croisés qui portent son image (4 triangles), sinon le budget de triangles le faisait disparaître.
- **Mesuré dans le modèle**, trois individus : feuille 8,8 × 3,7 cm (sources : 4 à 12 cm sur 2,5 à 5,5), queue 2,5 cm (2 à 3), grappe 6,6 cm (3,5 à 7), baie 7,4 mm (6 à 9), hauteur à 14 ans 7,8 m (6,3 à 8,6 relevés au laser dans le Jardin de l'État).
- **Repères** : mois de floraison (septembre-octobre, printemps austral), durée des baies, nombre de baies, âge des arbres du Jardin. Les grappes naissent à l'aisselle des feuilles ; le calcul les pose au bout du rameau.
- **Pas vérifié** : le gros plan des baies mûres dans le labo n'a pas cadré de grappe ; rien n'a été essayé sur iPhone ou iPad.


## L'eau, le vent et le sol autour de la plante (29 décembre 2026)

Demande de KWélafé : plus de détails, une meilleure image et une physique accordée avec les labos de l'eau. Module `KwFX_PLANTES_MILIEU` 1.0 (`kwelafe-fx-plantes-milieu.js`, option `plantes-milieu` du Cœur), branché par une option `milieu` dans `KwFX_PLANTES_RENDU` 1.5 et `KwFX_FLEURS` 1.13. Sans cette option, les deux dessinent comme avant. Dans le labo, `jeux/flore3d-labo/labo-temps.js` accorde la pluie (`KwFX_PLUIE`), le vent, la lumière et le sol. `?milieu=0` rend l'ancien labo.

Ce qui est calculé :

- **La goutte et la feuille.** Une feuille est une lame souple tenue par un bout : elle plie sous son eau, donne un coup sous chaque goutte (selon la masse et la vitesse de la goutte) et bat moins vite une fois mouillée.
- **L'eau est comptée.** Ce qui tombe sur la feuille y reste, sèche, part par la tige ou goutte au bout. La somme tombe juste, un test le contrôle. La goutte du bout fait 4 à 5 mm (tension de l'eau sur le bord), elle tombe, et frappe la feuille d'en dessous. Le poids de l'eau fait ployer les branches ; « Secouer » fait tout tomber d'un coup.
- **Le vent.** Une même rafale traverse la scène : l'herbe se couche, puis la plante. Par vent fort, une feuille se couche et s'enroule au lieu de résister.
- **De près.** Des billes d'eau qui font loupe, grossissent, se touchent et glissent selon la peau de la feuille ; écorce mouillée, mousse et lichen ; gazon et cailloux faits dans Blender (`outils/plantes-blender/milieu.py`, `.blend` gardé) ; sol photographié (`KwFX_SOLS`, CC0) ; arbres du fond pris à la réserve.

Sources : Gart, Mates, Megaridis et Jung 2015 (Phys. Rev. Applied 3, 044019) et Bhosale et coll. 2020 (Bioinspir. Biomim. 15, 036007) pour le choc d'une goutte sur une feuille ; Vogel 1989 (J. Exp. Bot. 40, 941) et de Langre, Gutierrez et Cossé 2012 (C. R. Mécanique 340, 35) pour la feuille dans le vent ; loi de Tate pour la goutte pendante. Aucune mesure faite sur une plante de La Réunion n'a été trouvée.

Repères, à faire valider : la peau de chaque feuille (cireuse, veloutée, mouillante), l'eau qu'elle retient, sa masse au mètre carré, la force des rafales, la part de pluie que la couronne arrête. Le séchage va vingt fois plus vite qu'en vrai, l'écran le dit.

Limites : l'eau sur la feuille est un dessin réglé par l'eau calculée, les billes ne sont pas suivies une à une ; les gouttes qui tombent des feuilles sont suivies une à une, mais pas l'eau du tronc ; le mode Paysage garde l'ancien sol et l'ancien vent. L'herbe s'éclaircit d'elle-même si l'appareil ralentit (`?allege=0` l'en empêche). Coût en rendu logiciel, sans pluie : le letchi passe de 1,7 à 1,2 image par seconde. Coût non mesuré sur une vraie carte graphique.

Règles : avec l'anti-crénelage, un brin d'herbe plus fin qu'un point reçoit des valeurs hors de ses bornes (points blancs et noirs) : borner les valeurs interpolées et ne jamais normaliser une normale presque nulle. Charger `plantes-milieu` avant `plantes-rendu` et `fleurs`. Tests : `tests/kwfx-plantes-milieu.test.cjs`, `tests/plantes-milieu-browser.cjs`.


## Lot 7 : plantes en pot des kaz (30 décembre 2026)
Langue de belle-mère (*Dracaena trifasciata* 'Laurentii'), fougère de Boston (*Nephrolepis exaltata* 'Bostoniensis'), bégonia aile d'ange (*Begonia aconitifolia* × *coccinea*), dracaena (*Dracaena fragrans* 'Massangeana'). Demande de KWélafé : de vraies plantes, jamais imaginées ni vectorielles, toujours faites dans Blender. Organes : `modeles/lot7.glb`, sources `outils/plantes-blender/lot7/` (`tex7.py` pour les textures « detail » et « relief », `lot7.py` pour les organes m, a, b, c) et `blend/lot7.blend`. Fiches et sources dans `plantes-fiches.js` (Espace pour la vie, NParks, Truffaut, Wikipedia, UF/IFAS, brevet PP25311, Flowers of India, GardenTags, RHS). Vrai / modèle / écart : 15 mesures sur 15 dans la fourchette (`node outils/plantes-blender/controle.cjs sanseviere fougere-de-boston begonia-aile-d-ange dracaena`).

- **Langue de belle-mère** : modèle touffe, rosettes sur rhizome, bandes transversales dans la clarté de la feuille, liseré jaune par la couleur du bord. Ne fleurit pas en pot (`sansFleur`, `texteSansFleur`).
- **Fougère de Boston** : modèle stipe en rosette, frondes à 28 paires de pennes qui retombent, crosses au centre.
- **Bégonia aile d'ange** : modèle buisson, une canne à nœuds, feuilles alternes pendantes, points argentés par la couleur du bord, grappes rose corail à l'aisselle des feuilles.
- **Dracaena** : modèle stipe, rosette de feuilles arquées à bande centrale jaune (couleur du bord). La canne coupée qui la porte n'est pas faite.

Corrigé dans `kwelafe-fx-plantes-rendu.js` : quand un jeu déplace le groupe d'une plante (`V.groupe.position`), le test « dans l'image » regardait l'ancienne place et ne dessinait presque plus de feuilles ; il suit maintenant le groupe.

Limites : le dessous rouge du bégonia ne se voit pas (les pigments sont les mêmes des deux côtés) ; la fougère est pâle et raide de loin ; une seule canne par pied de bégonia (la kaz en plante trois par pot). Non testé sur iPhone/iPad.


## Feuilles sans paillettes, ombres moins noires (2 janvier 2027)

`KwFX_PLANTES_RENDU` : le grain de la feuille était plus fin qu'un point d'écran et cassait le reflet en paillettes ; il est quatre fois plus faible et la rudesse ne descend plus sous 0,30 à sec. Le feuillage à l'ombre garde 56 % de la lumière du ciel au lieu de 30 %. Les lichens de l'écorce ne sont plus des pois réguliers (deux bruits déformés au lieu d'une grille). Reste : rameaux anguleux vus de tout près, ligne d'arbres répétée au loin. Non testé sur iPhone/iPad.
