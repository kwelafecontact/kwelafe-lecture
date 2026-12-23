# Carte 3D de Madagascar (23 décembre 2026)

Demande de KWélafé : reproduire Madagascar comme La Réunion. L'île entière, puis l'archipel de Nosy Be en détail. Outil de visite, **pas un jeu**. Page `jeux/carte-3d-madagascar/index.html`, labo « Madagascar » du Directeur d'effets (section `#madagascar`, cadre `madagascarCadre`). Aucun moteur modifié, la carte de La Réunion n'est pas touchée. **Non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad.**

## Ce qu'on y fait
Tourner, zoomer, toucher un nom pour lire sa fiche, choisir un lieu dans la liste, changer l'heure (vrai soleil, villes allumées la nuit), afficher routes, fleuves, 24 régions, voies ferrées et repères, poser La Réunion à côté à la même échelle.

## Données
| Quoi | Source | Finesse gardée |
|---|---|---|
| Relief | Copernicus DEM GLO-30 (ESA), lu à 30 m | 690 m pour l'île, 80 m pour Nosy Be |
| Couleur du sol | ESA WorldCover 2021, 10 m | 340 m pour l'île, 31 m pour Nosy Be |
| Fonds marins | tuiles Terrarium (ETOPO1 et autres) | indicatif |
| Routes, voies ferrées, cours d'eau, régions, villes, villages | OpenStreetMap par Overture Maps, version 2026-12-16 (ODbL) | tracés simplifiés |
Projection : Mercator transverse centrée sur Madagascar, en kilomètres ; les longueurs y sont justes à moins de 0,5 %.

Pas de LiDAR national trouvé pour Madagascar (recherche rapide). Le relief satellite compte les arbres et les toits.

## Ce qui est peint, donc à valider
- Les couleurs viennent du type de sol réel, mais les teintes, la limite entre l'Est humide et l'Ouest sec et la terre rouge des hautes terres sont des **repères**, pas une photo.
- Les couleurs de l'eau près des côtes sont un repère : aucun récif n'est relevé.
- Baobabs, ravinala, maisons, pirogues et tsingy sont des modèles Blender agrandis (`outils/carte-madagascar/modeles.py`, `.blend` gardé). Une seule pirogue ou un seul arbre ne marque pas un lieu précis, sauf l'Allée des Baobabs, Bemaraha et Ankarana.
- Les fiches marquées « Repère à relire » n'ont pas été vérifiées sur une source : à faire relire par un Malgache avant tout usage scolaire.
- Lokobe : 450 ou 455 m selon les sources ; la fiche dit « environ 450 mètres ».

## Relief accentué
Madagascar fait 1 580 km de long pour 2 876 m de haut : à l'échelle réelle elle paraîtrait plate. Le relief est accentué 9 fois vu de loin, de moins en moins en approchant, et réel de tout près. La carte l'écrit toujours en bas à droite.

## Mesures
- Surface totale des régions calculée sur les tracés : 592 000 km², contre 587 041 km² publiés (écart 0,9 %).
- Altitudes lues dans la carte, plus basses que les vraies à cause du lissage : Maromokotro 2 721 m (2 876 publiés), Lokobe 416 m (450 à 455), Passot 274 m (329), Antananarivo 1 282 m.
- Neuf fleuves nommés contrôlés contre les tracés du même nom : moins de 0,2 km d'écart.
- De 120 000 à 330 000 triangles selon la vue. Fluidité sur tablette non mesurée ; la netteté baisse seule si l'image traîne.

## Les tsingy de Bemaraha (23 décembre 2026, deuxième zone)
Choix de KWélafé. Un carré de 48 km autour des Grands et des Petits Tsingy, puis une scène à taille réelle où l'on entre (`jeux/carte-3d-madagascar/tsingy.js`, bouton « Entrer dans les tsingy », `?tsingy=haut|pont|fond`, `KwMadagascar.entrer`, `.regard`, `.sortir`).

**Ce qui est réel**
- Relief Copernicus gardé à 40 m ; image du satellite Sentinel-2 (composite ESA WorldCover 2021, CC BY 4.0) gardée à 16 m. Les couleurs sont ajustées : voile retiré, roche violette du composite ramenée au gris, bords fondus dans la teinte de l'île.
- Sentiers « Circuit des Grand Tsingy » et « Circuit des Petit Tsingy », routes, hameaux et bac de Bekopaka : OpenStreetMap par Overture.
- Dans la scène : l'horizon (relief et image satellite jusqu'à 17 km), le soleil, et la direction des fentes, nord-nord-est et ouest-nord-ouest (Veress et al. 2008).

**Ce qui est imaginé**
- La place et la forme de chaque lame, des arbres, des rochers et du pont. Un carré de 660 m, 767 blocs tirés de quatre modèles, 20 à 41 m de haut. Les sources parlent de pics jusqu'à 100 m : ce n'est pas la scène la plus haute du parc.
- L'espèce des arbres n'est pas dite, aucun n'est un relevé. Aucun animal.
- La roche, les feuilles mortes et le feuillage sont peints par le calcul.

**Fabrication** (`outils/carte-madagascar/`) : `tsingy_zone.py`, `tsingy_carte.py`, `tsingy_donnees.py` pour la carte ; `tsingy/volume.py` (blocs sculptés en volume plein), `tsingy/matieres.py`, `tsingy/modeles.py` (Blender, `blend/tsingy.blend` gardé, quatre finesses par bloc), `tsingy/alleger.cjs`. Lancer `python3 tsingy/volume.py <travail>/blocs` avant `modeles.py <travail>`.

**Photos observées, jamais copiées ni mises dans le dépôt** (Wikimedia Commons) : Tsingy de Bemaraha ; Tsingy de Bemaraha, Madagascar ; Relief karstique, Tsingy de Bemaraha ; Grand Tsingy 03, 07, 08, 09, 12 ; Petit Tsingy 03, 05 ; Tsingy - 152 ; Bemaraha Tsingy.

**Mesures** : de 0,7 à 1,04 million de triangles dans la scène, 26 à 31 appels de dessin ; environ 6,5 Mo de plus à charger, seulement si l'on va aux tsingy. Fluidité sur tablette non mesurée : si l'image traîne, la netteté baisse puis les modèles s'allègent. Grands Tsingy à 127 m sur la carte, bac à 40 m : non comparés à une altitude publiée.

**À relire par une personne de la région** : la fiche des Petits Tsingy et celle des tombes attribuées aux Vazimba.

**Sources** : M. Veress et al. 2008, International Journal of Speleology 37 (2), et résumé GSA 2008 (directions des fentes) ; fiche IUGS « Tsingy of Bemaraha » (gorge d'environ 300 m, calcaire du Jurassique moyen) ; UNESCO ; Madagascar National Parks (pirogue et tombes).

Règles retenues : contrôler le sens des triangles sortis de `marching_cubes` avant tout réglage de lumière ; pour un relief fin par le shader, relire la hauteur aux points voisins au lieu d'en prendre la dérivée, sinon l'image scintille ; calculer les ombres à part avec ce qui est hors de l'image ; jouer aussi le test au format téléphone, lui seul replie le panneau au démarrage.

## L'Isalo (23 décembre 2026, troisième zone)
Choix de KWélafé. Un carré de 48 km autour de Ranohira, puis une scène à taille réelle en trois lieux (`jeux/carte-3d-madagascar/isalo.js`, bouton « Entrer dans l'Isalo », `?isalo=haut|canyon|piscine`, `KwMadagascar.entrer(vue, 'isalo')`) : devant la falaise, dans le canyon, à la piscine naturelle.

**Ce qui est réel**
- Relief Copernicus à 40 m et image Sentinel-2 à 16 m sur la carte, comme pour les tsingy. Le grès sort bleu gris du composite : ramené au gris chaud. Routes, 160 bouts de sentier, hameaux : OpenStreetMap par Overture.
- Dans la scène : la falaise de l'est à l'entrée du canyon des Makis, à sa vraie place et à sa vraie hauteur (environ 150 à 280 m de dénivelé entre la plaine et le plateau), l'horizon jusqu'à 17 km, le soleil, et la forêt devant l'entrée : un arbre est posé là où le satellite voit du vert (NDVI).
- La piscine est posée à la mare d'OpenStreetMap, au bout du sentier venu de Ranohira (22,5663° S, 45,3642° E).

**Ce qui est imaginé**
- La forme de chaque rocher, tout l'intérieur du canyon et son ruisseau, la piscine, sa cascade et son surplomb, la place et l'espèce des plantes. La mesure satellite étale une falaise sur une centaine de mètres : elle est redressée par le calcul (`isalo/volume.py`, `relief`), sa pente exacte n'est donc pas connue.
- Aucun animal, aucune tombe. **Les tombes traditionnelles de l'Isalo ne sont ni montrées ni situées** ; la fiche du canyon des Rats demande le respect.

**Fabrication** : `isalo_zone.py`, `isalo_s2.py`, `isalo_carte.py`, `isalo_donnees.py` pour la carte ; `isalo/volume.c` et `volume.py` (canyon et piscine en volume plein), `isalo/matieres.py`, `isalo/modeles.py` (Blender, `blend/isalo.blend` gardé, écrit aussi `isalo-plan.json`, la place de chaque plante), `isalo/alleger.cjs`. Le feuillage des arbres reprend `tsingy-rameau.webp`.

**Photos observées, jamais copiées ni mises dans le dépôt** (Wikimedia Commons) : Isalo - Namaza - piscine naturelle ; IsaloSwimmingPool ; Natural Swiming Pool, Isalo National Park ; Cascade des Nymphes ; Isalo canyons ; Isalo - Massif ; Isalo - rock formations ; Isalo - view from massif ; Canyon des Makis & Canyon des Rats ; Sandstone Cliffs ; Rock 'chimneys' ; Isalo - Pachypodium rosulatum ; Elephants foot plant 1 ; Isalo National Park 2013 05, 14, 25.

**Mesures** : de 0,2 à 1 million de triangles, 21 à 67 appels de dessin ; environ 11,5 Mo de plus à charger, seulement si l'on va à l'Isalo. Fluidité sur tablette non mesurée.

**À relire par une personne de la région** : toutes les fiches de l'Isalo, surtout celle du canyon des Rats.

**Sources** : R. Randrianarimanana et al. 2024, Plant Ecology and Evolution 157 (1), 3-19 (grès du Trias et du début du Jurassique déposé par des rivières, canyons jusqu'à 200 m, ruisseau permanent, pandanus, fougères) ; Wikipédia (création en 1962, *Pachypodium rosulatum*) ; GIA 2013 (saphirs d'Ilakaka, 1998) ; Lonely Planet (tombes du canyon des Rats).

Règles retenues : une seule zone fine est gardée par la carte graphique à la fois, en changer rend la mémoire de l'autre (`chargerZone`) ; un chemin de caméra se calcule dans l'air libre du volume, une hauteur prise d'en haut tombe sur les surplombs ; une nappe d'eau qui sort d'un canyon ne doit pas flotter au-dessus du terrain ; regarder le début et la fin du parcours, pas seulement le milieu.

## Sainte-Marie, Nosy Boraha (23 décembre 2026, quatrième zone)
Choix de KWélafé. Un carré de 60 km (l'île ne tient pas dans 48), puis une scène à taille réelle en trois lieux (`jeux/carte-3d-madagascar/saintemarie.js`, bouton « Entrer dans le lagon de Sainte-Marie », `?saintemarie=plage|pirogue|baleines`, `KwMadagascar.entrer(vue, 'saintemarie')`) : la plage de l'île aux Nattes, la passe en pirogue, le canal avec les baleines à bosse.

**Ce qui est réel**
- Sur la carte : relief Copernicus à 50 m, image Sentinel-2 à 15 m avec le lagon, le récif et l'écume. Le composite n'a pas d'image du grand large (carrés vides ou voilés) : là, c'est la couleur de mer de la carte.
- Dans la passe (2,5 km de côté) : le trait de côte, les plages, le chenal, les taches sombres du fond, la place des arbres (Sentinel-2, 10 m) et 211 maisons à leur place, leur taille et leur sens (Overture : Google Open Buildings, Microsoft, OpenStreetMap). L'horizon et le soleil.

**Ce qui est estimé** : la profondeur, d'après la couleur de l'eau (`saintemarie/lieu.py`). Environ 2 m dans la passe. Aucune mesure ne la confirme : **ce n'est pas une carte marine**. La pente de la plage est un repère.

**Ce qui est imaginé**
- La forme de chaque arbre, case, pirogue et de la vedette ; le fond vu de près ; l'espèce des arbres (cocotier, badamier, takamaka, vacoa sont des repères). Pas de personnage.
- La rencontre avec les baleines. Modèles et gestes de la baleine à bosse et du baleineau du Bestiaire de La Réunion (allégés, l'original n'est pas modifié) ; le trajet, le souffle, la plongée et les sauts sont calculés (`geste` dans `saintemarie.js`), pas relevés. Le bateau tourne lentement avec elles. Elles restent toujours à plus de 100 m, un test le contrôle ; la barre sert de jumelles.

**Ce que disent les sources** : première naissance de baleine à bosse observée dans ce canal ; mères et petits surtout par moins de 20 m de fond et à moins de 6 km de la côte (Trudelle et al. 2018, African Journal of Marine Science 40, 75-86) ; canal d'environ 7 km de large, jusqu'à 60 m de fond (fiche IMMA Madagascar centre-est) ; 100 m au moins et une heure au plus auprès d'une baleine adulte (L'Express de Madagascar, février 2024 : **à vérifier sur l'arrêté lui-même**).

**À relire par une personne de l'île** : toutes les fiches, surtout celles des pirates, de la forêt d'Ikalalao (place lue sur l'image) et de la baie d'Ampanihy.

**Fabrication** (`outils/carte-madagascar/`) : `saintemarie_zone.py`, `saintemarie_s2.py`, `saintemarie_carte.py`, `saintemarie_donnees.py` pour la carte ; `saintemarie/lieu.py` (la vraie passe), `saintemarie/matieres.py`, `saintemarie/modeles.py` et `aides.py` (Blender, `blend/saintemarie.blend` gardé, écrit aussi `saintemarie-plan.json`), `saintemarie/alleger.cjs`.

**Photos observées, jamais copiées ni mises dans le dépôt** (Wikimedia Commons) : Beach Ile Aux Nattes ; Ile aux nattes, Madagascar (26043399856) ; Nosy Natto (4990200369) ; Pirogue Île aux Nattes Madagascar ; Wooden pontoon - Île aux Nattes - 2006 ; Île aux Nattes - 2006 - 3, 10, 14, 18.

**Mesures** : de 0,2 à 1,1 million de triangles, 9 à 121 appels de dessin ; environ 4,5 Mo de plus à charger, seulement si l'on va à Sainte-Marie. Fluidité sur tablette non mesurée. Pas de son.

Règles retenues : l'eau d'un bateau ouvert se découpe à la forme de sa coque ; une réflexion qui part vers le bas se ramène à l'horizon, ne pas prendre sa valeur absolue (plaques bleues) ; pour un saut, le centre du corps part près de la surface avec sa vitesse, l'élan se prend avant ; un sable blanc sous peu d'eau ressemble à de l'écume, ne garder l'écume que loin de la côte.

## Technique réutilisable
Terrain en arbre de carrés (un seul maillage de 32 × 32 répété, plus fin près de l'œil), hauteurs lues dans une texture par la carte graphique, et une **zone détaillée** qui se fond dans la grande : pour ajouter une zone (Antananarivo), l'inscrire dans `ZONES` de `page.html`, et dans `SCENES` si l'on peut y entrer. Quatre zones existent : Nosy Be, les tsingy, l'Isalo et Sainte-Marie (les trois dernières chargées seulement quand on s'en approche).

## Refaire la carte
Dans un dossier de travail avec `src/` et `out/` : `overturemaps download` (division, division_area, water, segment), `relief.py nb`, `relief.py`, fonds marins, `sol.py`, `emballe.py`, `sites.py`, puis `node outils/carte-madagascar/fabriquer.cjs`. On modifie `outils/carte-madagascar/page.html`, jamais `index.html`.

Test : `tests/carte-3d-madagascar-browser.py`.

Crédits : Copernicus DEM © DLR e.V. 2010-2014 et © Airbus Defence and Space GmbH 2014-2018, fourni par l'Union européenne et l'ESA ; ESA WorldCover 2021 (CC BY 4.0) ; © les contributeurs d'OpenStreetMap, Overture Maps Foundation (ODbL).
