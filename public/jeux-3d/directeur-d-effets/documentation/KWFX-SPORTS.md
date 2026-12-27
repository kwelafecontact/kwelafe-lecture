# Les équipements sportifs de La Réunion (25 décembre 2026)

Demande de KWélafé : « Rajoute tous les équipements sportifs (stade, terrain de foot, tennis, basket et tout le reste que tu trouveras). Ils doivent être exacts et détaillés. »

Labo `jeux/sports-labo/` (outil, pas un jeu), puis `jeux/papang-aujourdhui/`. **Non Stable, mesuré dans Chromium (rendu logiciel) seulement, fluidité non mesurée, non testé sur iPhone/iPad.**

## Ce qui y est

**Lot 2, le même soir : 104 gymnases, 133 boulodromes et 23 aires de glisse, voir plus bas.** Au premier lot, 1 359 terrains et 75 tribunes dans les 24 communes : 301 grands terrains (268 avec un tracé de foot, 2 de rugby), 672 plateaux et petits terrains (city-stades, basket, handball, volley, plage), 169 ensembles de tennis (dont le padel), 113 bassins, 54 pistes (athlétisme, vélo, karting et moto) et 50 carrières équestres.

| Quoi | Source | Méthode |
|---|---|---|
| Place, contour | IGN, BD TOPO | repris tels quels |
| Pente et altitude | IGN, LiDAR HD | un plan ajusté par terrain |
| Couleurs, taches d'usure, lignes | IGN, BD ORTHO à 20 cm | une carte de couleurs par terrain, réduite à une petite palette ; une ligne n'est dessinée que si on la voit sur la photo aérienne |
| Buts, paniers, mâts, grillages, abris | IGN, LiDAR HD | repérés un par un dans le nuage de points ; un panier seul, sans vis-à-vis, est écarté |
| Tribunes : rangs, toits, poteaux | IGN, LiDAR HD et BD TOPO | hauteur et nombre de rangs mesurés, 75 modèles Blender |
| Nom, revêtement, couloirs, année | Data ES, ministère chargé des Sports | rapproché par la place (1 071 terrains ont leur fiche) |
| Forme des buts, paniers, grillages, mâts | photos Panoramax etalab-2.0 | regardées, jamais copiées |

Toutes ces sources sont en Licence Ouverte 2.0 : l'usage commercial est permis avec la mention (écran titre de Papang, `documentation/SOURCES-ET-LICENCES.md`).

## Ce qui est supposé

La place des portillons, les filets, les poteaux de corner, l'escalier devant les tribunes et une partie des allées ; les gradins cachés sous un toit pour 14 tribunes ; les lignes d'eau. Aucun logo, aucune publicité, aucune fresque.

## Lot 2 : gymnases, boulodromes, skateparks (25 décembre 2026, soir)

| Quoi | Source | Méthode |
|---|---|---|
| 104 gymnases où l'on entre | BD TOPO, LiDAR HD, Data ES, Panoramax etalab-2.0 | toit relevé au laser par une grille de 1,50 m (écart médian sous 10 cm pour 98 salles), hauteur, annexes et côtés ouverts mesurés ; façade d'après une photo de rue libre quand il y en a une (`vu`), regardée et jamais copiée |
| 133 boulodromes | Data ES, BD ORTHO, LiDAR HD | contour lu sur la photo aérienne |
| 23 skateparks, pumptracks et bicross | LiDAR HD | relief au pas de 20 ou 40 cm ; les modules posés deviennent des solides droits au profil du laser |

**Supposé** : l'intérieur des salles (la taille des terrains, le sol et les places assises viennent du recensement), les portes, la couleur des murs sans photo, les tubes au bord des bowls, la bordure et le banc des boulodromes.

## Lot 3 : ce qui manquait (26 décembre 2026)

| Quoi | Source | Méthode |
|---|---|---|
| Quatre skateparks bâtis après le laser : Salazie, Bourg-Murat (pumptrack), Les Avirons (deux niveaux et un bassin), Sainte-Marie | BD ORTHO de l'été 2025, Panoramax etalab-2.0 pour Sainte-Marie | formes et couleurs lues sur la photo, **hauteurs estimées d'après les ombres** ou supposées ; modules en solides droits |
| Deux salles récentes : gymnase Axel-Ablancourt, plateau couvert de Montgaillard | BD ORTHO 2025, Panoramax | place sur la photo, hauteur par l'ombre (Ablancourt) ou sur une photo de rue (Montgaillard) |
| 49 autres salles : dojos, boxe, danse, escrime, squash, escalade, musculation, moringue, tennis de table, gymnastique, un boulodrome couvert, un plateau couvert de lycée | BD TOPO, LiDAR HD, Data ES | toit mesuré au laser ; quand le recensement ne donne qu'un point, c'est le bâtiment le plus proche (`rap`), l'écran le dit ; **murs et intérieur supposés** |
| 14 boulodromes de plus | Data ES, BD ORTHO 2025 | seulement ceux dont le sol se voit sur la photo |

En tout : 157 salles, 147 boulodromes, 28 aires de glisse. Deux terrains que l'IGN rangeait ailleurs (Salazie en piste, Sainte-Marie en petit terrain) sont remplacés par leur skatepark.

## Ce qui manque

- Les boulodromes qu'aucune photo ne montre (arbres fermés, sol refait, voitures) : ils demandent une visite sur place.
- Les dojos, salles de danse et de musculation qui sont une pièce dans un bâtiment plus grand (école, mairie, dessous de tribune) : on ne sait pas laquelle.
- Les appareils de musculation dehors et les sentiers sportifs.

## Comment c'est fait

- `outils/sports/` : relevé (`prep`, `laz`, `ortho`, `caler`, `couleurs`, `modele`, `objets`, `trib*`), puis `ranger.py <dossier>` écrit `donnees/`, `lieux.py` les quatorze lieux du labo, `pieces.py` et `tribunes.py` les modèles (`blend/` gardé). Les données téléchargées restent hors du dépôt. Après `tribunes.py`, rejouer `ranger.py`. Lot 2 : relevé dans `releve2/` (`glisse`, `levres`, `modules`, `ranger_glisse` ; `gymnases_laser`, `preparer_gym`), modèles par `gymnases.py` et `glisse_modeles.py`. Lot 3 : `releve3/` (`salles3` écrit `salles.json` ; `poly3` les contours ; `relief3` les quatre skateparks, à jouer sur `glisse.json` et `glisse.bin` d'avant ce lot).
- `jeux/sports-labo/kwelafe-fx-sports.js` (`KwFX_SPORTS` 1.1) : `lire(J)` est du calcul pur (sol, murs, gradins) ; `creer(...)` est le rendu three.js, qui ne charge que les terrains proches.
- `node outils/papang-aujourdhui/ranger_sports.cjs` recopie le labo dans Papang (à relancer après tout changement). La liste des terrains et le relief y partent compressés sans perte : l'artefact de Papang est plein (256 Mo, une centaine de kilo-octets libres le 26 décembre 2026).
- `jeux/papang-aujourdhui/sports.js` : place sur la carte, relief sous les terrains, grillages, tribunes où l'on monte, liste « Stades, terrains et piscines ». `?sports=0` les retire.

Contrôles : `tests/kwfx-sports.test.cjs`, `tests/papang-sports-browser.cjs` (à Saint-Denis : relief à moins de 1 cm sous les terrains, 39 tribunes sur 39 montées jusqu'en haut, 122 portillons sur 125 laissent passer, 125 grillages sur 125 arrêtent, on entre dans tous les gymnases de la ville, leurs murs arrêtent, la caméra reste dans la salle, on ressort de tous les skateparks, aucun arbre sur un terrain).

**Avant de vendre** : quelques tribunes récentes peuvent être des œuvres d'architecte (la liberté de panorama ne couvre pas l'usage commercial). À vérifier pour les grands stades. Ce n'est pas un avis juridique.
