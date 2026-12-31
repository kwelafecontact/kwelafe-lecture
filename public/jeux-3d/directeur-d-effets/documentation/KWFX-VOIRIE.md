# KwFX Voirie : les vraies routes de La Réunion (23 décembre 2026)

Demande de KWélafé : un labo « Voirie péi » qui reproduit les vraies routes de l'île à partir de données mesurées. Un atelier, pas un jeu : ni score, ni niveaux, ni récompenses.
Module `jeux/paille-en-queue/lib/commun/kwelafe-fx-voirie.js` (`KwFX_VOIRIE` 1.6), option `voirie` du Cœur. Labo `jeux/voirie-labo/`. **Non Stable, mesuré dans Chromium (rendu logiciel) seulement, fluidité sur iPhone et iPad non mesurée.**

## Où on en est
| Étape | État |
|---|---|
| 1. Inventaire et sources | fait |
| 2. Zone pilote du Barachois (500 m) | boulevard, rues qui débouchent et parkings (lot 2), trottoirs, voie partagée et piste (lot 3), façades et palmiers (lot 4), arbres et vacoas, sources vendables (lot 5) ; **pas encore complète** : voir « Ce qui manque » |
| 3. Rond-point, parking et piste cyclable : boulevard Jean Jaurès, Saint-Denis | lot 1 fait (sol, marquages, piste, 34 places, murs, mâts, panneaux) ; façades et arbres à faire |
| 4 à 6 (Tamarins, Cilaos, Hauts, communes) | pas commencées |

## Inventaire de l'existant (23 décembre 2026)
| Élément | Où | État avant ce labo |
|---|---|---|
| Tracé des routes | `jeux/carte-3d-reunion/roads.json`, Simulation de l'île, Kar Péi Tour | fait à l'échelle de l'île ; largeur et bords non mesurés |
| Ponts, tunnels | `jeux/carte-3d-reunion/infra.json` (587 ponts, 16 tunnels, OSM) | tracés ; ouvrages non modélisés un par un |
| Lampadaires, ronds-points, feux | KwWorld, Régulateur de trafic | symboliques, à améliorer |
| Bordures, trottoirs, marquages réels, glissières, passages piétons, parkings, pistes cyclables | nulle part | absents |

## Sources vérifiées
| Source | Couvre le Barachois | Date | Licence | Précision retenue |
|---|---|---|---|---|
| IGN LiDAR HD, nuage classé (COPC, dalles 0338_7691 et 0338_7692, RGR92 / UTM 40S, REUN89) | oui | vol du 14/08 au 14/09/2023 | Licence Ouverte 2.0 | contrôlée sur points mis à part, voir plus bas. Le chiffre officiel n'a pas pu être relu : la page de l'IGN renvoie ailleurs |
| IGN MNT LiDAR HD, 0,5 m | oui | même vol | Licence Ouverte 2.0 | terrain lointain seulement |
| IGN BD ORTHO, 20 cm | oui | 24/07 et 03/08/2025 | Licence Ouverte 2.0 | décalage mesuré avec le LiDAR : environ 12 cm vers l'ouest et 12 cm vers le nord, corrigé |
| IGN BD TOPO | oui | 2026 | Licence Ouverte 2.0 | ± 2,5 m annoncés pour les routes ; sert aux bâtiments |
| OpenStreetMap | **retiré le 23/12/2026** | | ODbL, partage à l'identique | plus aucune donnée n'en vient (lot 5) |
| Panoramax | oui, 2 062 photos dans l'emprise | 2023 à octobre 2026 | Licence Ouverte 2.0 seulement ; une série CC BY-SA 4.0 (28/03/2025) écartée au lot 5 | position des photos décalée d'environ 3 m : ne sert jamais de mesure seule |
| IISR, 7e partie | sans objet | version consolidée du 04/04/2025 | texte officiel | dimensions de norme, niveau C |
| Aménagements cyclables, open data Région, Département et communes | **non consultés** pour cette zone | | | à faire à l'étape 3 |
| Google Street View | jamais utilisé | | | |

## Décisions quand les sources se contredisent
- **Sens de circulation.** La BD TOPO dit « route à 2 chaussées ». Les photos Panoramax du 26/01/2026 et du 20/05/2026 montrent une seule chaussée, une voie par sens et une bande centrale pavée franchissable, avec des voies de tourne-à-gauche : ce sont les photos qui sont retenues.
- **Place du Général de Gaulle.** Le labo la disait à sens unique, la BD TOPO à double sens. Une voiture de relevé la remonte vers le boulevard le 16/04/2026, une autre la descend le 02/04/2026, de part et d'autre d'une ligne axiale : double sens retenu, la fiche était fausse jusqu'au lot 5.
- **Bande centrale.** Sur l'orthophoto elle ressemble à du béton ; les photos montrent un pavage irrégulier. Pavage retenu.
- **Mâts ocre.** La triangulation automatique confondait mâts et troncs : écartée. Position prise sur l'écho laser, sinon par lecture d'angles sur deux photos (± 1,5 m).

## Contrôle du Barachois (écarts mesurés)
10 % des points sol ont été mis de côté avant le calcul ; le contrôle se fait sur eux.

| Exigence | Seuil | Mesuré | Verdict |
|---|---|---|---|
| Altitude, écart médian | 10 cm | 2,2 cm | tenu |
| Altitude, 95 % des points | 20 cm | 6,9 cm | tenu |
| Bords de chaussée, face à l'orthophoto | 30 cm | médiane 20 cm, **maximum 78 cm** (25 relevés) | **pas tenu partout** |
| Largeur | 30 cm | médiane 16 cm, **maximum 60 cm** (9 relevés) | **pas tenu partout** |
| Mâts | 1 m | 15 mâts et 1 caméra sur écho laser ; **6 mâts à ± 1,5 m** | **pas tenu pour 6 mâts** |
| Panneaux | 1 m | ± 1,5 m | **pas tenu** |
| Sens de circulation | 100 % vérifié | boulevard et rues qui débouchent vérifiés par la BD TOPO, les photos, le trajet des voitures de relevé et les flèches au sol, deux preuves chacun ; **deux parkings sans preuve suffisante** | **pas tenu pour 2 parkings** |
| Bordures | mesurer si possible | hauteur médiane 16 cm ; marche mesurée sur 82 % côté mer, 69 % côté ville | tenu |

Le contrôle de l'altitude compare le modèle au même vol laser : il prouve que le modèle suit le LiDAR, pas que le LiDAR est exact. Un écart commun à tout le vol ne se verrait pas. Les bords viennent du laser et l'orthophoto a une lecture de 1 à 2 pixels (20 à 40 cm) : une partie de l'écart vient d'elle.

## Lot 2 : les rues qui débouchent et les parkings (23 décembre 2026)
Treize rues et parkings : place Général de Gaulle et son parking, rue du Gouvernement, avenue de la Victoire, son parking et ses places en retrait, place Sarda Garriga, amorce de la rue Doret, parking du front de mer, rue Jean Chatel, contre-allée, suite du boulevard Gabriel Macé, rue Juliette Dodu. Environ 7 020 m² de rues, 2 890 m² de parkings, 81 places lues, 1 160 m de bordures, quatre feux tricolores.

| Exigence | Seuil | Mesuré | Verdict |
|---|---|---|---|
| Altitude, écart médian | 10 cm | 2,0 cm sur 9 907 points gardés à part | tenu |
| Altitude, 95 % des points | 20 cm | 6,2 cm en tout ; 7,7 cm au plus par rue, **sauf l'amorce de la rue Doret : 24,8 cm (43 points)** | **pas tenu rue Doret** |
| Bords, face à l'orthophoto | 30 cm | 11 bords lus à l'aveugle sur 20 tirés au sort : médiane 30 cm, maximum 2,18 m ; ce maximum est une lecture du mauvais bord (autre côté du terre-plein) ; sans elle, médiane 29 cm, maximum 55 cm | **pas tenu** : 5 bords sur 11 |
| Feux et panneaux des rues | 1 m | ± 1,5 m | **pas tenu** |

La marche de la bordure ne se voit franchement au laser que sur 30 % du contour des rues ; ailleurs le bord vient de l'orthophoto.
Fabrication : `outils/kwfx-voirie/barachois_rues.py` (relevé) puis `rues.py` (maillage, contrôle, fiches), qui **repart de la zone du boulevard seul** : remettre d'abord les deux fichiers `zone/` d'avant ce lot (commit `3b7cddaa`), sinon les rues s'ajoutent deux fois.
- **Feux.** L'ancienne fiche disait « aucun feu dans la zone ». C'était faux : quatre feux au carrefour de la place Général de Gaulle et de l'avenue de la Victoire. Ils sont dessinés éteints, leurs phases ne sont pas relevées.
- **Sol du parking.** Pavés à trous sur les places de la place Général de Gaulle, vus sur photo ; l'orthophoto ne le dit pas.
- **Azimut des photos.** Certaines séries Panoramax sont tournées de 180° : vérifier chaque image avec un bâtiment connu.

## Lot 3 : les trottoirs, la voie partagée et la piste cyclable (23 décembre 2026)
Environ 4 130 m² de trottoirs, dont 705 m² de voie partagée côté mer ; 27 m de piste cyclable rue de Nice ; 3 740 m² de pelouses et de massifs ; 1 080 m² de terre rouge ; 222 m du mur du front de mer ; dix dalles podotactiles, dont huit placées.

**Ce qu'on a trouvé.** Le long du boulevard il n'y a pas de piste cyclable : c'est une voie partagée entre piétons et vélos, en béton désactivé, avec des panneaux et sans aucun marquage au sol (photos de 2026). La vraie piste, en enrobé avec une ligne blanche, commence rue de Nice.

| Exigence | Seuil | Mesuré | Verdict |
|---|---|---|---|
| Altitude des trottoirs et de la piste | 10 et 20 cm | médiane 2,1 cm, 95 % sous 8,0 cm, 4 358 points gardés à part | tenu |
| Altitude des sols plantés et de la terre rouge | 10 et 20 cm | médiane 2,4 cm, 95 % sous 10,2 cm, 4 802 points | tenu |
| Bords plantés, face à l'orthophoto | 30 cm | 13 bords lus à l'aveugle sur 20 tirés au sort : médiane 8 cm, maximum 92 cm | **pas tenu partout** : 10 bords sur 13 |
| Panneau de la piste | 1 m | ± 1,5 m (deux photos trop proches pour un croisement) | **pas tenu** |

**La méthode.** L'intensité du laser, sur les points au sol à retour unique, sépare l'enrobé (2 à 5), le béton (7 à 8), la terre rouge (environ 10) et l'herbe (12 et plus), même sous les arbres. Chaque bord planté est posé sur ce saut quand il est franc (50 % de la longueur), sinon lu sur l'orthophoto. Le profil de la piste (bordure, 1,77 m d'enrobé, ligne, bordure) vient de deux coupes de 13 m.
Les trois bords hors du seuil sont vers (-128, 115), (-129, 90) et (-86, 99). Ils ne sont pas retouchés d'après cette lecture : elle doit rester un contrôle.
Niveau C : joints de la voie partagée (tous les 5 m), plots, nervures, grain des sols, hauteur de l'herbe, appareil du mur. Les teintes sont jugées sur photo.
Fabrication : `barachois_trottoirs.py` (relevé) et `trottoirs.py` (ajustement, mur), appelés par `rues.py`.
Le modèle de terrain portait les vagues du jour du vol comme des îlots : hors de la terre ferme, c'est maintenant la mer.

## Lot 4 : les façades et les palmiers (23 décembre 2026)
1 724 volumes de bâtiments (pans de toit et murs), 36 façades sur rue, 93 palmiers.

| Exigence | Seuil | Mesuré | Verdict |
|---|---|---|---|
| Altitude des toits, écart médian | 10 cm | 3,6 cm sur 59 532 points gardés à part | tenu |
| Altitude des toits, 95 % des points | 20 cm | 25,6 cm, bords de toits compris ; 1,2 % des points tombent hors d'un volume | **pas tenu** |
| Place des ouvertures | pas de seuil dans le cahier des charges | ± 0,3 à 1,5 m selon la façade, écrit dans sa fiche | à vérifier sur place |
| Palmiers | 1 m pour les objets | cime ± 0,5 m ; **pied mesuré pour 12 palmiers sur 93**, les autres à ± 2 m | **pas tenu pour 81 pieds** |

**Les bâtiments.** Chaque pan de toit est un plan ajusté sur les points du laser, dans une zone d'un seul tenant. La teinte du toit vient de l'orthophoto. Un mur non relevé reste d'une teinte neutre.
**Les façades.** Les photos 360 de Panoramax sont à 3 m près. Chacune est recalée sur la ligne du ciel calculée depuis le laser, puis la façade est redressée à l'échelle sur le plan de son mur. Les ouvertures sont lues dessus. Menuiseries, profondeurs et matières : niveau C. Trois façades ont un rythme repris (niveau C, masquables). Enseignes, marques et fresques ne sont pas reproduites.
**Le contrôle a servi.** 32 façades ont été projetées sur une photo pour voir si les ouvertures tombent à leur place. Huit étaient fausses de 0,7 à 3 m et ont été relues : le plan avait été posé au bord du toit ou du balcon, et non sur le mur. Ce n'est pas un contrôle à l'aveugle : il se fait sur les photos de la même source, parfois la même photo. Entre deux photos d'une même façade, l'écart le long de la rue atteint encore 1 m.
**Les palmiers.** Cime isolée dans le laser, famille reconnue sur photo (cocotier, éventail, royal, dattier, petit palmier) ; le genre des éventails et des petits palmiers est à confirmer par un botaniste. Un pied n'est dit mesuré que si les échos du tronc s'alignent mieux que vingt tirages au sort. Le laser date de 2023 : sur les photos de 2026 un cocotier du front de mer n'a plus que trois palmes.
Fabrication, dans l'ordre, sur un `nuage.json` d'avant ce lot : `volumes.py`, `batiments.py`, `palmiers.py` (relevés `barachois_facades.py`, `barachois_faces.json`, `barachois_palmiers.py`), puis `outils/voirie-blender/facades.py` et `palmiers.py` (`.blend` gardés, `facades.glb`, `palmiers.glb`). Contrôle : `extraction/controle_toutes.py`, `relire_facade.py`, `comparer_photo.py`.

## Lot 5 : le tri des sources, les arbres et les vacoas (23 décembre 2026)
**Le tri.** Pour pouvoir vendre un jeu avec cette route, il ne reste que des données en Licence Ouverte 2.0 (IGN, photos Panoramax « etalab-2.0 »). Retirés : OpenStreetMap (axe du boulevard, arrêts, sens) et une série de photos CC BY-SA 4.0, qui servait à six façades.
- L'axe est maintenant le milieu des deux bords mesurés au laser. Les relevés ont été reportés point par point : le terrain n'a pas bougé (bords : 2 à 3 cm d'écart médian, 65 cm au plus à un bout), les contrôles d'altitude et de largeur sont les mêmes.
- Les six façades ont été relues sur des photos ouvertes ; l'hôtel y gagne trois travées oubliées.
- Les deux poteaux d'arrêt étaient mal placés, de 2,5 et 11 m : replacés en croisant des photos. Le toit de l'abri-bus est mesuré au laser (3,6 × 2,5 m visibles, 2,4 m de haut).
- Un sens de circulation demande deux preuves. Le parking du front de mer et celui de la place Sarda Garriga n'en ont pas assez : sens « à relever ».

Ceci est un tri de licences, pas un avis juridique ; les crédits IGN et Panoramax restent obligatoires dans un jeu. D'autres labos du dépôt (carte 3D, Simulation, ombres de l'île) se servent encore d'OpenStreetMap.

**Les arbres.** 680 arbres, un par houppier isolé dans le nuage laser (`houppiers.py`), dont 43 vacoas, 45 figuiers, 18 flamboyants ou arbres en plumes et 3 filaos reconnus sur photo ; 530 restent « espèce non relevée ». 29 palmiers oubliés au lot 4 sont ajoutés (122 en tout).

| Exigence | Seuil | Mesuré | Verdict |
|---|---|---|---|
| Cime et largeur du houppier | 1 m pour les objets | ± 0,5 m, laser de 2023 | tenu à la date du vol |
| Pied des arbres | 1 m | **vu par le laser pour 20 arbres sur 680** ; les autres sont dessinés sous le houppier | **pas tenu** |
| Espèce | pas de seuil | famille lue à l'œil sur photo | à confirmer par un botaniste |

Le tronc et les branches sont en niveau C : ils poussent dans Blender (`outils/voirie-blender/arbres.py`) jusqu'à de vrais points de feuillage. Le feuillage est posé sur les points du laser, teinté par l'orthophoto, et complété par-dessous, là où un laser d'avion ne voit presque rien. Neuf pieds tombaient sur une chaussée et ont été ramenés à son bord. Deux houppiers qui se touchent peuvent être un seul arbre. Les mâts de projecteurs et les parasols pris pour des cimes sont écartés.
Fabrication, après `palmiers.py` : `houppiers.py`, `arbres.py` (relevé `barachois_arbres.py`), puis `outils/voirie-blender/palmiers.py` et `arbres.py` (`arbres.glb`, `rameaux.webp`, `.blend` gardés). Planches de reconnaissance : `extraction/planche_arbres.py`.

## Lot 6 : fissures, potelets, mâts, clôtures, sols et façades cachées (23 décembre 2026)
`KwFX_VOIRIE` 1.5 : `Z.hauteur(x, z)` donne le sol mesuré en tout point relevé, calque « Clôtures », `degradations` (fissures et rapiéçages). Relevés : photos Panoramax en Licence Ouverte 2.0 (regardées, jamais copiées), laser et orthophoto IGN.

| Élément | Relevé | Seuil | Précision estimée | Verdict |
|---|---|---|---|---|
| Fissures et joints | 12 tracés, 25,8 m, et 2 rapiéçages | pas de seuil | ± 0,5 m en place | observé |
| Tampons, regards, grilles | 26 | 1 m | ± 0,5 à 1 m | tenu en estimation |
| Potelets | 34 | 1 m | 13 à ± 1 m, **21 à ± 1,5 m** | **pas tenu pour 21** |
| Mâts et lampadaires des rues | 22 | 1 m | 16 à 1 m ou mieux, 5 de 1,5 à 2 m, 1 à 3 m | **pas tenu pour 6** |
| Barrières | 39 | 1 m | ± 1 m | tenu en estimation |
| Clôtures, portails, piliers | 13 pièces, 51,3 m | 1 m | ± 0,7 à 1 m | tenu en estimation |
| Sols | 4 208 m² reconnus | pas de seuil | nature lue sur photo et intensité du laser | **2 214 m² sans nature** |
| Façades cachées | 1 nouvelle (106E), 3 complétées : 37 en tout | 1 m | environ 1 m le long de la rue | en limite |

« Estimation » : ces précisions viennent des écarts entre photos et de quelques points du laser. Aucun relevé de terrain ne les confirme.

**Ce que le contrôle a trouvé.** Les objets ont été projetés sur des photos (`extraction/verif_objets.py`). Deux photos du carrefour de la rue de Nice étaient mal placées de 2 à 5 m, ce qui explique l'incertitude des potelets de cette rue : ils gardent leur place, avec ± 1,5 m écrit dans la fiche. Onze objets tombaient au bord d'une chaussée et ont été ramenés sur le trottoir, de 1,22 m au plus. Le « mât » du lot 1 devant la brasserie est en fait une lanterne double : corrigé.
**Ce qui n'est pas dessiné, exprès.** Aucune fissure n'a été vue sur le boulevard de s = 260 à 625 m. Les avaloirs que le laser laisse deviner, les palissades de chantier et les objets sur lesquels les photos ne s'accordent pas restent dans « à relever ». Profils des grilles, tampons et lanternes : niveau C.
Fabrication, sur la zone du lot 5 : `batiments.py`, `finitions.py` (relevé `barachois_finitions.py`), puis `outils/voirie-blender/facades.py`, `clotures.py` et `mobilier.py` (`.blend` gardés, `clotures.glb`).

## Étape 3, lot 1 : le rond-point du boulevard Jean Jaurès (23 décembre 2026)
Choix : les trois objets demandés (rond-point, parking, piste cyclable) y sont côte à côte, avec un laser dense, une orthophoto à 10 cm et des photos libres de 2026. `?zone=jaures`, bouton « Choisir une zone ».
| Ce qui est mesuré | Résultat | Seuil | Tenu |
|---|---|---|---|
| Anneau (cercle ajusté au laser) | rayon 20,42 m, résidu 5 cm | | |
| Altitude chaussée et parking, 6 294 points gardés à part | médiane 2,1 cm, 95 % sous 6,6 cm | 10 et 20 cm | oui |
| Altitude trottoirs, 1 759 points | médiane 2,3 cm, 95 % sous 9,0 cm, maximum 61 cm | 10 et 20 cm | oui |
| Altitude pelouses, 2 429 points | médiane 1,8 cm, 95 % sous 7,3 cm | 10 et 20 cm | oui |
| Bords relus à l'aveugle sur l'orthophoto | 14 bords lisibles sur 20 tirés : médiane 30 cm, 7 sous 30 cm, maximum 1,62 m | 30 cm | **la moitié seulement** |
| Panneaux | ± 1,5 m | 50 cm | **non** |
Une partie des lectures à l'aveugle a pu suivre une ligne peinte ou l'arrière du trottoir au lieu de la bordure ; les bords n'ont pas été retouchés d'après cette lecture. Confiance : 33 fiches A, 94 B, aucune C seule ; bordures mesurées sur 49 % de leur longueur, le reste est prolongé.
4 369 m² de chaussée, 1 058 m² de parking, 34 places, 189 m² d'enrobé ocre, 85 m² refaits depuis le vol laser (arrêts de bus, altitude prolongée, niveau C).
**Murs** (`jaures_murs.py`, pièces Blender `outils/voirie-blender/murs_jaures.py`) : grand mur de moellons à huit paliers avec sa grille de 1,75 m ; le long du parking, muret de pierre, bande plantée, panneaux de béton à cinq paliers, poteaux tous les 4,4 m, quatre piliers à tête ronde et l'arche du passage piéton ; mur sud-est de panneaux clairs. Laissés de côté : la sculpture, les reliefs, les textes et images peints (œuvres), le bâtiment masqué par l'IGN et son parking.
**Fabriquer** : `jaures_caler.py` (tirets), `jaures.py` (zone), `murs_jaures.py` et `mobilier_jaures.py` (Blender). Données hors dépôt, `VOIRIE_DONNEES`. Bords à l'aveugle : `extraction/aveugle_jaures.py`.
**Place** : cette zone (environ 3,5 Mo) ne part pas dans l'artefact du Directeur, presque plein ; elle est dans l'artefact « Voirie péi », dans Studio et sur le site. Le Directeur le dit quand on la choisit.
Tests : `tests/kwfx-voirie-jaures.test.cjs`, `tests/voirie-jaures-browser.cjs`.

## Étape 3, lot 2 : les façades et les arbres du rond-point (24 décembre 2026)
`KwFX_VOIRIE` 1.7. Mêmes outils que le Barachois, rendus communs aux deux zones (`zones.py`) ; la fabrication du Barachois rejouée avec eux redonne la même géométrie.
| Ce qui est mesuré | Résultat | Seuil | Tenu |
|---|---|---|---|
| Toits et volumes, 11 735 points gardés à part | médiane 3,1 cm, 95 % sous 34,9 cm ; 2,8 % des points hors volume | 20 cm | **non** |
| Façades sur rue | 16 façades, 120 ouvertures ; ligne de mur au laser ou à la BD TOPO, ouvertures lues sur photo | 1 m | comparées à la photo depuis le même point de vue sur cinq photos ; aucun relevé de terrain |
| Mur de pierre du jardin de la résidence universitaire | 55 m ; hauteur côté route jusqu'à 1,85 m ; dessus vu par le laser sur 75 % de la longueur | | |
| Arbres | 410 houppiers et 4 palmiers ; cime et largeur au laser de 2023 | ± 0,5 m | à la date du vol |
| Pied des arbres | **9 troncs vus par le laser sur 410**, les autres dessinés sous le houppier | 1 m | **non** |
| Genre | 32 arbres reconnus en famille sur photo, 187 dans le fourré de l'ouest, **191 non reconnus** | | à confirmer par un botaniste |
Bâtiments : 371 volumes. Fiches hors arbres : 36 A, 114 B, 1 C. Les plans des toits n'ont pas été retouchés pour passer le seuil.
**Laissés de côté** : enseignes, noms et affiches ; sculpture ; bâtiment masqué par l'IGN et son parking ; façades sur jardin sans photo libre (murs unis). La liste complète est dans `a_relever`.
**Fabriquer**, sur la zone du lot 1 : `volumes.py`, `faces.py`, `batiments.py`, `houppiers.py`, `arbres.py` (sur le nuage d'origine, jamais deux fois de suite), `jaures_jardin.py`, puis dans Blender, avec `VOIRIE_ZONE=jaures`, `facades.py`, `arbres.py`, `palmiers.py`, et `murs_jaures.py`. Relevés : `jaures_facades.py`, `jaures_arbres.py` ; calage des photos : `extraction/pose_jaures.py` (outil de travail, demande les données hors dépôt).
**Leçon** : `volumes.json` et `murs[].p` sont en altitude, tout ce qui se dessine est compté depuis `zone.base` (59 m). Un mur oublié en altitude flottait dans le ciel sans erreur ; un test le contrôle.

## Ce qui manque pour dire « zone finie » (Barachois)
Ce qui se relève depuis des sources libres est fait. Le reste demande d'aller sur place ou d'autres photos :
- Potelets et mâts à plus de 1 m près ; un mât gris de la rue Juliette Dodu, devant la longue maison, vu sur photo mais pas encore placé.
- Pieds de 660 arbres et de 81 palmiers, espèces à confirmer par un botaniste.
- Altitude de l'amorce de la rue Doret, bords face à l'orthophoto, bords plantés, 95 % des toits : seuils non tenus, écrits dans chaque lot.
- 2 214 m² de sols : terrains privés, chantier, dessous des grands arbres.
- Fissures sous les voitures garées et dans les rues sans photo libre ; avaloirs ; phases des feux ; sens de deux parkings ; places cachées par les arbres.
- Façades sur cour et façades encore cachées : murs unis, aucune ouverture inventée.
- Mobilier de la promenade : canons, bancs, jardinières.
- La liste complète est dans le fichier de zone et dans l'onglet Rapport.

## Niveaux de confiance
A mesuré (LiDAR), B observé (orthophoto, photo, base ouverte), C déduit d'une norme ou à l'œil. Un objet B peut avoir des cotes C : sa fiche le dit. Le bouton « Niveau C » masque l'usure et les barrières.

## Refaire ou ajouter une zone
1. Hors dépôt : lire le nuage avec `laspy.CopcReader` et une emprise (pas besoin de télécharger la dalle), l'orthophoto et le MNT par WMS, et la BD TOPO. Dossier `VOIRIE_DONNEES`.
2. `outils/kwfx-voirie/axe.py` (axe et bande déroulée ; l'axe est le milieu des bords mesurés, `barachois_axe.json`), `bords.py` (marche des bordures), `barachois_releve.py` (relevé des marquages et du mobilier), `zone.py` (fichier de zone, nuage allégé, contrôle).
3. `outils/voirie-blender/planches.py` (matières, faces de panneaux) et `mobilier.py` (12 modèles, deux niveaux de détail, `.blend` gardé). Les cotes réelles passent avant le nombre d'or.
`outils/kwfx-voirie/extraction/` garde les scripts d'extraction tels qu'ils ont servi (lecture du nuage, calage de l'orthophoto, bande déroulée, panoramas gradués, creux de caniveau). Leurs chemins et l'emprise du Barachois y sont écrits en dur : à paramétrer avant la zone suivante. `ocre.py` et `tri.py` sont l'essai de triangulation écarté.

## Règles apprises
- La marche d'une bordure se voit dans le LiDAR HD de La Réunion (environ 13 points par m²).
- Un mât fin renvoie un à trois points ; une barrière à croix, aucun.
- Une orthophoto ne dit pas la nature d'un revêtement.
- Les marquages vont dans une image en mètres lue par la matière de la route : aucune plaque posée, donc pas de scintillement.
- Contre la bordure, le laser voit des creux de 8 à 23 cm : avaloirs possibles, notés à vérifier, pas dessinés.

- Une lecture à l'aveugle se note avant de dévoiler le décalage et ne se corrige plus ; une lecture ratée reste dans le compte, avec sa raison.
- `KwVoirieLabo.rue(id)` mène à une rue, `Z.lieu(x, z)` dit sur quoi on est.

- Un grain fin calculé loin de l'origine fait des rayures avec le hachage habituel : prendre un hachage qui tient à 200 m.
- `Z.trottoir(x, z)` dit sur quel trottoir ou quel bord planté on est.

Tests : `tests/kwfx-voirie.test.cjs` (33), `tests/voirie-labo-browser.cjs` (quatre formats, `certification/voirie-labo-browser.txt`). `?voirie=0` coupe le rendu, `?perf=0` la résolution dynamique, `?qualite=0|1|2`, `?s=`, `?heure=`, `?temps=beau|humide|pluie|avalasse`, `?pause=1`.
- Ne pas lisser le dessus d'un mur : un filtre a transformé une arche, des paliers et des piliers en une colline de pierre. Tracer d'abord le profil des points, puis regarder une photo.
- Au pied d'un mur, un point de trottoir prend l'altitude du trottoir, pas celle de la paroi ; contrôler l'altitude la plus basse et la plus haute de la zone, un seul point à zéro fausse tout le reste.
- Une ligne de 4 à 5 points par poteau suffit à trouver le pas d'un mur : chercher les surhauteurs de 15 à 35 cm.

## Étape 4, lot 1 : le viaduc des Trois-Bassins (24 décembre 2026)

Page `jeux/voirie-labo/viaduc.html`, module `KwFX_VOIRIE` 1.8 (`lireViaduc`, `creerViaduc`). Des quatre grands ouvrages de la route des Tamarins, celui-ci a été choisi parce que le laser y voit le tablier, les deux mâts, les câbles un par un et le haut des deux grandes piles.

| Contrôle | Résultat |
|---|---|
| Altitude de la chaussée, 22 048 points mis à part | médiane 2,7 cm, 95 % sous 8,3 cm (seuils : 10 et 20 cm) |
| Câbles, 2 283 points mis à part | médiane 3,7 cm, 95 % sous 12,4 cm |
| Largeur du tablier | 22,23 m mesurés, 22 m publiés |
| Pente en long | 3,00 % mesurés, 3 % publiés |
| Entre les piles P1 et P2 | 104,41 m mesurés, 104,4 m publiés |

Mesuré : 34 câbles (7 par côté et par nappe, deux nappes sur P1 ; 3 par côté, une nappe sur P2), ancrés tous les 10,8 m ; mâts à 19,9 et 10,1 m au-dessus de la chaussée (publié : 18 et 9 m, la mesure est gardée) ; piles P1 (7,9 × 6,8 m) et P2 (8,4 × 6,2 m, en long à 1 m près) ; six lignes peintes, pointillé de 3 m tous les 13 m.

Lu dans l'article AFGC / IABSE 2008 (Charlon, Bonnefous, Frappart), parce que le ciel ne le voit pas : caisson de 4 m (7, 5,8 et 5,2 m sur les piles), bracons, hauteur des piles (48, 37, 8 m), portées, contrepoids. Déduit (niveau C, masquable) : espacement des bracons (3,60 m), forme des garde-corps BN4, corniches, gaines d'ancrage, culées.

Photos de rue : celles trouvées autour du viaduc sont toutes en CC BY-SA, aucune n'est utilisée. La forme n'a donc pas été comparée à des photos prises au sol.

Pour refaire : `VOIRIE_DONNEES=<dossier> python3 -I outils/kwfx-voirie/viaduc_releve.py` puis `python3 outils/voirie-blender/viaduc.py`. Tests : `tests/kwfx-voirie-viaduc.test.cjs`, `tests/voirie-viaduc-browser.cjs`.

Limites : végétation d'après les points du laser (place vraie, forme et espèces non relevées) ; photo aérienne effacée sous le pont, avec les ombres d'un autre moment de la journée ; parois raides étirées ; panneaux non relevés ; sens de circulation déduit de la conduite à droite ; fluidité non mesurée sur iPhone et iPad. La zone ne part pas dans l'artefact du Directeur.

Suite : le tunnel de la route de Cilaos.

## Étape 4, lot 2 : le tunnel de Peter Both, route de Cilaos (24 décembre 2026)
`KwFX_VOIRIE` 1.9 (`lireTunnel`, `creerTunnel`), page `jeux/voirie-labo/tunnel.html` (bouton dans « Choisir une zone »), relevé `outils/kwfx-voirie/tunnel_releve.py`, modèle `outils/voirie-blender/tunnel.py` (`tunnel.blend` gardé). La zone ne part pas dans l'artefact du Directeur.

| Donnée | Source | Valeur | Confiance |
|---|---|---|---|
| Nom et axe | IGN BD TOPO | « Tunnel de Peter Both », 175,4 m | A |
| Route à l'air libre | LiDAR HD | médiane 3,2 cm, 95 % sous 9,7 cm (1 934 points à part ; seuils 10 et 20 cm) | A |
| Pente | altitudes mesurées aux deux bouches | 3,87 % vers Cilaos | B |
| Gabarit | photos 360° IGN, panneau « 3 m », largeur BD TOPO (3,5 m) | 3,7 × 4,2 m, ± 0,3 m | B (forme) |
| Béton et roche | photos prises toutes les 2 s | 12 m bétonnés à l'ouest, 22 m à l'est, ± 5 m | B / C |
| Portails, panneaux | photos 13, 14, 50 | contour ± 0,5 m | B |
| Lampes, coffrets, câble, relief de la roche, massif des bouches | | déduits | C |

Ce qui n'est pas tenu ou pas fait : rien sous la roche n'est contrôlable au laser ; le calage complet des caméras sur l'orthophoto a échoué (abandonné), l'échelle du gabarit est donc croisée et non mesurée ; hors des bouches le relief est grossier dans la gorge (falaises vues de dessus) et les versants à l'ombre de la photo aérienne restent ternes ; panneaux et feux côté Saint-Louis non relevés ; non testé sur iPhone/iPad. Le tunnel de Gueule Rouge (122 m) n'est pas fait.

À savoir : sur les images 360° de cette série, l'avant de la voiture est à 90° du centre de l'image (`view:azimuth` est le cap du centre).

Tests : `tests/kwfx-voirie-tunnel.test.cjs`, `tests/voirie-tunnel-browser.cjs`.

## Balade à pied (24 décembre 2026)
`jeux/voirie-labo/balade.js` : « Se balader » dans les cinq zones (Route du Littoral comprise), collisions sur les triangles dessinés, « Noter un défaut ici ». Corrigés : lointain du tunnel sur la route à l’est (v1.10), relief et muret sur des voies du Littoral, bloc pris par le laser sur le boulevard du Barachois, sol de fond à la même hauteur que la chaussée (v1.11). Reste : talus du Littoral aux photos étirées (rayures) près des deux bouts. Non testé sur iPhone/iPad.

## Version 1.12 (25 décembre 2026) : bibliothèque de matières péi

18 matières sans couture (512 px), couleur et relief, dans `jeux/voirie-labo/textures/`, fabriquées par `python3 -I outils/voirie-blender/matieres_pei.py <dossier ambientCG>` (`.blend` gardés). Modelées dans Blender : moellons de basalte maçonnés, muret en pierres sèches, galets, parpaing, tôle ondulée peinte (onde de 77 mm) et rouillée, bac acier, tuiles, bardeaux de tamarin, bardage de planches, pavés autobloquants. Photographiées (ambientCG, CC0) : enduit, béton, enrobé (et sa version rapiécée, composée), béton désactivé, terre rouge, pavés de basalte. Page `textures.html` pour les voir en grand.

Posées dans le Barachois et au rond-point : moellons sur le mur de mer et les murs, tôle sur les toits en pente, bac acier sur les pentes faibles, béton sur les toits plats, tôle rouillée là où la teinte relevée est brune, grain sur les enduits, la chaussée, la terre rouge et les bétons. Les teintes relevées sont gardées. **Le choix d'une matière par surface est déduit de la nature et de la pente (niveau C), ce n'est pas un relevé.** Tuiles, bardeaux, parpaing, galets, pierres sèches, pavés et enrobé rapiécé sont dans la bibliothèque mais posés nulle part (aucun relevé ne le permet). `?matieres=0` rend l'ancien aspect. Le viaduc, le tunnel, la Route du Littoral et Papang ne s'en servent pas encore. Mesuré dans Chromium (rendu logiciel) seulement, fluidité non mesurée, non testé sur iPhone/iPad.

## Version 1.13 (25 décembre 2026) : matières sur le viaduc et le tunnel

La bibliothèque est partagée (`biblio`, `mglDe`) : grain de béton (tablier, piles, mâts, murs et portails du tunnel) et d'enrobé (chaussées), à deux échelles, teintes et coulures relevées gardées. La roche brute, le relief et la Route du Littoral n'ont pas changé : aucune matière de la bibliothèque n'est une roche en place. L'effet est discret de loin. `?matieres=0` compare.

## Sols péi : de la photo aérienne au vrai sol (25 décembre 2026)

Demande de KWélafé : dans Papang, beaucoup de surfaces au sol restaient des prises de vue aériennes floues. Module `KwFX_SOLS` 1.0 (`jeux/paille-en-queue/lib/commun/kwelafe-fx-sols.js`, option `sols` du Cœur, savoir inscrit par le module), page du labo `jeux/voirie-labo/sols.html` (bouton « Sols péi » de la voirie).

- Neuf sols photographiés, libres de tout droit (ambientCG, CC0) : gazon (Grass004), herbe clairsemée (Ground003), terre rouge (Ground053), litière (Ground085), gratons (Gravel024), enrobé (Asphalt031), béton (Concrete034), sable (Ground054), galets de rivière (Gravel035). Fabriqués par `python3 -I outils/voirie-blender/sols_pei.py <dossier ambientCG>` dans `jeux/voirie-labo/textures/sols-couleur.jpg` et `sols.json` : teinte retouchée, grandes taches de lumière aplaties pour que la répétition ne fasse pas de damier.
- Près de l'œil, la photo aérienne garde les couleurs et la place de chaque chose ; elle reçoit le grain des deux sols les plus probables, à deux échelles (quatre lectures de texture). La photo reprend la main au loin (de 70 à 340 m dans le labo, de 120 à 650 m dans Papang).
- **La nature du sol est devinée d'après la couleur de la photo (niveau C)**, ce n'est pas un relevé : vert franc ou sombre, rouge, gris lisse ou rugueux, beige près de la mer (le sable s'arrête à 25 m d'altitude). La « Carte des sols » du labo montre ce qui a été deviné.
- Tous les carreaux ont une taille qui divise 96 m : l'origine du grain se recale sans saut (`S.maj(camera)` à chaque image).
- `?sols=0` rend l'ancien sol, pour comparer.

Limites : une ombre ou un toit vus sur la photo peuvent être pris pour un sol (sous les bâtiments, rien ne se voit) ; une rivière lisse peut passer pour du béton ; le sable des plages de galets noirs n'a pas sa matière ; coût non mesuré sur tablette. Tests : `tests/kwfx-sols.test.cjs`, `tests/voirie-sols-browser.cjs` (captures `tests/captures-voirie/sols-*`). Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone/iPad.
## Les données de l'IGN, toutes au même endroit (26 décembre 2026)

Demande de KWélafé : mettre dans le labo tout ce qu'on peut récupérer de l'IGN. Page `jeux/voirie-labo/ign.html` (bouton « Données IGN » dans « Choisir une zone ») sur le centre de Saint-Denis (EPSG:2975, E 338200 à 339400, N 7690200 à 7691200, 83 cm le point) : comparateur à barre glissée entre douze couches (BD ORTHO 20 cm 2025, infrarouge IRC, photos aériennes 1950 à 1965, 2000 à 2005, 2011 à 2015, MNH, MNS et MNT LiDAR HD en estompage, Plan IGN, Plan IGN LiDAR Terrain, carte au 1:50 000 de 1950, carte des sols calculée), vecteurs BD TOPO par-dessus (matériaux des murs et du toit, époque, usage, nature des rues, vélo, bus et piétons) avec une fiche au toucher, et le tableau de toutes les données de l'IGN avec l'endroit où Kwélafé s'en sert. Outil : `python3 -I outils/kwfx-voirie/ign_couches.py jeux/voirie-labo/ign <dossier de travail>` (le dossier de travail reçoit les images WMS et les deux couches WFS de la BD TOPO).

- **Carte des sols** : toits = emprises BD TOPO, végétation = infrarouge (indice de végétation au-dessus de 0,07), mer = faible infrarouge et grande surface d'un seul tenant, terre = sol rougeâtre hors toits, le reste = sol minéral. Niveau C : un toit planté ou une piscine peuvent être mal classés. Elle sert à poser les bonnes matières au sol (demande du 25 décembre).
- **Couches sans données ici** : photos 1965 à 1980 et 1980 à 1995, carte des classes LiDAR (vides sur cette emprise). Le SCAN 25 n'est pas pris : sa licence pour un jeu vendu reste à vérifier.
- **Matériaux et années** : 399 bâtiments sur 2 347 de cette emprise les ont dans la BD TOPO (fichiers fonciers) ; les autres restent sans couleur, rien n'est deviné.
- Licence Ouverte 2.0, « © IGN » écrit sur l'image. Test : à l'œil, paysage et portrait dans Chromium. Non testé sur iPhone/iPad.

## KwFX Sols 1.2 : la carte relevée (26 décembre 2026)

`S.carte({ donnees: RVBA, l, h, x0, z0, x1, z1 })` : R = végétation mesurée dans l'infrarouge (BD ORTHO IRC), V = 255 là où la carte est connue, B = lit de ravine (BD Topage). Elle corrige les poids tirés de la couleur (`selonCarte` dans le calcul, `kwSolCarte` dans le shader, écrits à l'identique, un test le contrôle) : les sols minéraux reculent là où quelque chose pousse, les galets gagnent dans le lit. Sans carte, rien ne change. Premier usage : Papang (`donnees/sols-carte.png`, outil `outils/papang-aujourdhui/ravines.py`). Test : `tests/kwfx-sols.test.cjs`.

## Sols péi, lot 2 : sable noir et galets de plage (26 décembre 2026)

KwFX Sols 1.3 (faite après la 1.2, carte relevée, et réunie avec elle) ajoute deux sols au bord de mer : **sable noir volcanique** et **galets de plage**. Contrairement aux neuf autres, ils ne sont **pas devinés** d'après la couleur : une route du front de mer est aussi sombre qu'une plage de sable noir. Ils ne sont posés que là où l'IGN relève une **zone d'estran** (BD TOPO, Licence Ouverte, précision annoncée 3 m) : 136 zones à La Réunion (58 graviers ou galets, 43 sable, 35 rocher). Dans une zone de sable, c'est la clarté de la photo aérienne qui dit noir (L'Étang-Salé, Saint-Paul) ou clair (lagons de l'Ouest) ; sur l'eau, rien n'est posé.

- **Carreaux** : deux photos CC0 de Poly Haven (`low_tide_rocks`, Dimitrios Savva ; `dry_river_pebbles`, Amal Kumar), 2 m chacune, couleur retouchée vers le basalte par `outils/voirie-blender/sols_pei.py` (les fichiers Poly Haven se rangent sous `ph_<nom>.jpg` dans le dossier donné). Aucune photo de plage de La Réunion n'est libre en CC0 : le grain vient d'ailleurs, la teinte suit la photo IGN de l'île.
- **Masque** : `outils/voirie-blender/littoral.py` (`--telecharger` relit la BD TOPO ; données gardées dans `estran-reunion.geojson`) dessine les zones à 2 m par point dans de petites tuiles de 256 m (R : galets, V : sable, B : rocher), rangées pour une zone de jeu : `littoral.png` (atlas, bord d'un point) et `littoral.json` (quadrillage, numéro de tuile par case). Le module les lit par `S.littoral(base, nom)` ; tant qu'aucun masque n'est chargé, rien ne change.
- **Labo** : deux lieux de plus dans `sols.html`, « Plage de L'Étang-Salé » et « Galets du Barachois » (photos BD ORTHO de 360 m à 18 cm par point, `zone/plage-*.jpg`), et une vue interne `classe` pour les tests.
- **Papang** : masque du secteur de Saint-Denis (54 tuiles, 34 Ko), chargé par `ville.js` ; les galets du Barachois sont posés.
- **Limites** : la bande de sable mouillé au ras de l'eau n'est pas toujours dans les zones de l'IGN (L'Étang-Salé) ; la campagne de Papang (`pres.js`, autre shader) ne reçoit pas encore le bord de mer ; galets éclairés par la photo, donc clairs au soleil ; couleur des carreaux jugée à l'œil.
- **Tests** : `tests/kwfx-sols.test.cjs` (7), `tests/voirie-sols-browser.cjs` (sable noir sur 97 % et galets sur 81 % du bas de l'image, quatre formats), `tests/papang-sols-browser.py` (lieu `plage-galets`). Non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone/iPad.

## Sols péi, lot 3 : le rocher de basalte (26 décembre 2026)

KwFX Sols 1.4 ajoute un douzième sol, **rocher de basalte**, sans jamais le deviner d'après la couleur. Il vient de deux choses relevées :

- **Les zones d'estran « Rocher » de l'IGN** (le canal B du masque du bord de mer, déjà fabriqué au lot 2 et jusqu'ici inutilisé). Le basalte n'est jamais blanc : là où la photo est très claire (écume des vagues, photo et relevé pas du même jour), le rocher n'est pas posé (`1 - ss(0.56, 0.7, l)`), ni sur l'eau.
- **La pente du relief** : au-delà de 48° le rocher commence, à 63° il est entier (`KwFX_SOLS.falaise`, réglable par `S.falaise(true, [debut, fin])`, coupé par `S.falaise(false)`). La pente se lit dans le shader d'après les dérivées de la position monde (`kwSolNormale`, `kwSolPente`) : rien à changer à l'appel de `kwSol` dans les jeux. Ce qui est vert sur la photo, ou vu comme végétation dans l'infrarouge de la carte relevée (`w[11] *= m` dans `selonCarte`), n'est pas du rocher : un rempart boisé reste boisé.

Ordre des poids, le même dans `classer` et dans le shader : neuf poids de base, puis le bord de mer (sable noir, galets de plage, rocher), puis la carte relevée, puis la normalisation sur 12.

- **Paroi** : sur une pente forte, la photo aérienne est étirée en traînées verticales. Le carreau du rocher y est projeté sur le côté, vu de face (`kwCarreauT`, deux lectures de plus, seulement pour le rocher incliné), la clarté de la photo étirée est adoucie (moyenne géométrique avec celle du carreau, à 70 % sur une paroi) et le carreau donne la teinte. Les traînées restent visibles en partie (voir les limites).
- **Carreau** : `dark_rock_02` de Poly Haven (Amal Kumar, CC0), 3 m, ramené vers le gris du basalte par `outils/voirie-blender/sols_pei.py` (version 1.2 de `sols.json`). Les onze carreaux d'avant ressortent identiques au point près quand on refait la planche depuis les mêmes photos.
- **Labo** : lieu « Côte de lave de Saint-Philippe » (photo BD ORTHO de 360 m à 18 cm par point, `zone/cote-saint-philippe.jpg`, masque `textures/littoral-saint-philippe.json`). Le sol du labo est plat : seule la zone relevée compte. Sur 21 zones de rocher regardées, c'est celle où la plus grande part tombe sur de la roche sèche dans la photo (1 170 m²) ; à Saint-Leu, la zone tombait presque entière sous l'eau ou l'écume de la photo et ne montrait rien.
- **Papang** : falaises du Cap Bernard et gorges de la rivière Saint-Denis en rocher. Captures avant / après : `tests/captures-papang-sols/falaise-*-avant-apres.jpg`.
- **Sources regardées, pas retenues** : l'OCS GE de l'IGN (roche nue relevée) ne couvre pas La Réunion sur le service en ligne ; la couche BD CARTO « Rocher, éboulis » existe mais au 1/50 000, trop grossière pour un sol vu à pied.
- **Limites** : la coulée de lave autour d'une zone d'estran n'est pas relevée et garde son sol deviné (souvent de l'enrobé, la couleur ne distingue pas un basalte noir d'une route) ; la pente suit les triangles du relief (maille de Papang), une falaise fine faite de peu de triangles est adoucie et ses bords marquent les arêtes ; sur une paroi, la photo étirée laisse encore des traînées ; seuils de pente et couleur du carreau en repères, jugés à l'œil.
- **Tests** : `tests/kwfx-sols.test.cjs` (9), `tests/voirie-sols-browser.cjs` (rocher sur 2 à 3 % de la vue de 12 m à Saint-Philippe, quatre formats), `tests/papang-sols-browser.py`. Non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone/iPad.


## Compétences IA de la Voirie : la montagne de Saint-Denis délumée (26 décembre 2026)

Demande de KWélafé : « on reste à Saint-Denis », la montagne doit être réaliste et non une photo satellite, les photos satellite remplacées par des versions améliorées et détaillées, et la Voirie dotée de compétences boostées par l'IA.

**Ce que sont ces compétences.** Des outils hors ligne (`outils/kwfx-voirie/ia/`) qui préparent les données d'une ville avant le jeu : régression, classes de sol apprises, décomposition intrinsèque de la photo. Ce n'est pas un modèle de langage et rien n'est inventé sans le dire. La liste est dans `KwFX_VOIRIE.ia` (version 1.14), avec pour chacune l'outil, ce qu'elle fait et son niveau de confiance.

1. **Le soleil du vol.** La BD ORTHO garde la lumière du jour où l'avion est passé. L'outil cherche la direction du soleil qui explique le mieux la clarté de la forêt par le relief LiDAR HD, ombres portées comprises. Pour Saint-Denis : azimut 36°, hauteur 33° (un matin, soleil au nord-est). La part expliquée est faible (0,16) parce que la forêt n'a pas une couleur uniforme, mais la direction est la même à l'ouest, au centre et à l'est de la ville.
2. **Les classes de sol.** Chaque pixel est rangé par l'infrarouge (BD ORTHO IRC, 6 tranches) et la hauteur de la végétation (MNH du LiDAR HD, plus ou moins de 2 m).
3. **La délumination.** La lumière du vol est le champ lent du rapport entre le pixel et la couleur médiane de sa classe, mesuré à part au soleil et à l'ombre (12 m). On la retire là où le relief agit (37 % de la ville) ; la ville plate garde sa photo. Les pentes trop éclairées ne sont assombries qu'à moitié. Au fond d'une ombre, la photo n'a plus de couleur : la couleur vient des arbres éclairés voisins et le grain vient du MNH (la vraie forme des houppiers, éclairée d'en haut). **Ces ombres reconstituées sont de niveau C.**
4. **Le relief fin.** Les normales du relief à 1,6 m et la part du ciel visible (8 directions, 400 m) sont cuites depuis le LiDAR HD, rangées par blocs de 4 × 2 dalles (`relief-fin/bi_bj.webp`, 12 images, 4,9 Mo : l'artefact ne prend que 512 fichiers). Le soleil du jeu éclaire chaque ravine et chaque crête ; le ciel visible assombrit doucement les fonds de ravine, que l'ombre du jeu (230 m autour du joueur) ne couvre pas.
5. **Les parois** (`KwFX_SOLS` 1.5) : sur une pente de plus de 30°, tous les sols photographiés sont projetés de côté et la clarté étirée de la photo est adoucie.

**Pourquoi pas une super-résolution par réseau de neurones.** Elle invente des détails qui ressemblent à une photo mais qui ne sont pas les vrais, et la règle de KWélafé est de ne rien inventer de la ville. La photo source a 2 fois plus de détails que les dalles du jeu : l'outil en garde le grain fin par un masque flou léger. Monter les dalles à 2048 px aurait coûté 4 fois plus de mémoire, trop pour un iPhone.

**Mode d'emploi.** `python3 -I outils/kwfx-voirie/ia/telecharger.py <travail> jeux/papang-aujourdhui/donnees`, puis `python3 -I outils/kwfx-voirie/ia/delumer.py <travail> jeux/papang-aujourdhui/donnees --ecrire` (environ 4 minutes). L'outil part toujours des téléchargements bruts, jamais des dalles déjà délumées. Dans le jeu, `?relieffin=0` rend l'ancien sol. Test : `tests/papang-relief-fin.test.cjs`.

**Limites.** La photo est une mosaïque de plusieurs vols ; un seul soleil est retiré. Les ombres des bâtiments et des arbres sur la ville restent (seul le relief est retiré). Sur les falaises les plus raides, la photo étirée laisse encore des traînées verticales, plus douces qu'avant. Couleur des ombres profondes reconstituée (niveau C). Fluidité sur iPhone et iPad non mesurée.

## Toits péi : chaque toit relevé, pas inventé (27 décembre 2026)

Demande de KWélafé : les toits de Papang se ressemblaient tous. La Voirie s'occupe maintenant de leur forme, de leurs couleurs et de leurs détails, lus sur les vraies données.

- Sources (Licence Ouverte 2.0) : LiDAR HD de l'IGN (surface du dessus, MNS, 50 cm) et BD ORTHO (20 cm), par carrés de 200 m.
- Calage : la BD ORTHO n'est pas une vraie orthophoto, un toit penche de 1 à 4 m selon sa hauteur. Chaque emprise est recalée sur les bords de la photo (corrélation dans ±4 m), puis un décalage par quartier (proportionnel à la hauteur) départage les cas douteux.
- Forme : plat, un pan, deux pans ou quatre pans, ajustés sur les points du laser dans l'axe de l'emprise ; une forme ne gagne que si elle bat nettement le toit plat, sinon le toit reste plat.
- Couleur : couleur principale et seconde couleur (tôles remplacées), rouille et saleté mesurées sur la photo, matière probable (tôle, bac acier, tuile, béton, terrasse : niveau C, le dire).
- Objets vus : chauffe-eau solaires, panneaux, cuves et climatiseurs, quand la photo les montre.
- Chaîne : `outils/kwfx-voirie/toits/` (`telecharger.py`, `analyser.py`, `ecrire.py`, `echantillons.py`, `planche.py`) ; cache hors du dépôt. `ecrire.py` produit `jeux/papang-aujourdhui/donnees/toits.png` (même ordre que `bati.png`) : **à refaire si `bati.png` change**, puis `alleger.py`.
- Module `KwFX_TOITS` 1.0 (`jeux/paille-en-queue/lib/commun/kwelafe-fx-toits.js`, copies identiques dans Papang et le labo) : `lire` et `GLSL` (`kwToit` : tôles feuille par feuille, ondulations, vis, coulures de rouille, tuiles, terrasses).
- Labo : `jeux/voirie-labo/toits.html` (bouton « Toits péi »), 43 toits de six quartiers à comparer avec leur photo.
- Papang (`ville.js`) : `?toits=0` rend l'ancien dessin. Nouveau toit à un pan, faîtières, gouttières, objets relevés ; le chauffe-eau posé au hasard n'apparaît plus que sur les toits non relevés.
- Limites : maisons du kit et monuments (rue de Paris) inchangés ; une tache blanche peut être un reflet ; matière probable seulement ; quelques hauteurs corrigées changent la façade. Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone/iPad.
- Test : `tests/kwfx-toits.test.cjs`.
## Compétence IA n° 2 : les ombres des bâtiments et des arbres retirées de la photo (27 décembre 2026)

Le jeu dessine lui-même les ombres de ses bâtiments et de ses arbres ; celles de la BD ORTHO, figées à l'heure du vol, faisaient double emploi en ville. `outils/kwfx-voirie/ia/ombres_objets.py` (appelé par `delumer.py`, `--sans-objets` rend l'ancienne photo pour comparer) :

1. le soleil du vol est cherché sur la ville : la direction dont les ombres portées par le LiDAR HD (MNT + MNH, bâtiments et arbres compris) expliquent le mieux les zones sombres et bleutées du sol. Trouvé : azimut 40°, hauteur 31° (corrélation 0,68), proche du soleil retrouvé sur la forêt (36°, 33°) ;
2. l'ombre possible est calculée sur le LiDAR, puis confirmée par la photo (pixel sombre par rapport au sol au soleil voisin) : la BD ORTHO n'est pas une vraie orthophoto, les toits penchent de quelques pixels ;
3. le rapport soleil / ombre est mesuré au bout des ombres, juste avant et juste après leur fin, sur le même sol (environ 65 000 paires par dalle bâtie ; rouge 4,9, vert 3,4, bleu 2,5) ;
4. l'ombre est éclairée par ce rapport, couleur par couleur, et la teinte bleue qui reste au fond est ramenée à celle du sol au soleil voisin.

Les houppiers gardent leurs ombres propres (c'est leur volume) ; seules les ombres posées sur le sol et sur les toits sont retirées. La couleur du sol sous une ombre est reconstituée (niveau B). Restes connus : quelques parkings d'enrobé gardent un gris plus sombre, de légers liserés chauds au bord de certains bâtiments. Relief fin inchangé, 110 dalles refaites (0,9 Mo de moins). **Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad.**

## Sols péi 1.6 : plus de traînées sur les parois (27 décembre 2026)

Sur une falaise, toutes les images vues du dessus n'ont qu'un point pour toute la hauteur de roche : la photo aérienne, mais aussi la normale et le ciel visible du relief fin (compétence IA de la Voirie). C'est ce dernier qui dessinait l'essentiel des traînées : la lumière du jeu suivait des normales qui changent d'un point à l'autre le long de la paroi.

- `kwSolLisse(image, uv, P, lod)` lit une image lissée le long de la courbe de niveau, sur 20 m, sans jamais mélanger le haut et le bas de la falaise (un flou rond le faisait : la paroi devenait grise). Alpha = part de paroi (pente de plus de 55° environ).
- `kwSolDeplie(photo, map, uv, P)`, à appeler avant `kwSol`, applique ce lissage à la photo ; Papang (`ville.js`, `bourg.js`) l'applique aussi au relief fin ; le labo `sols.html` à la photo.
- Sur le rocher d'une paroi, des bancs de coulées empilées (1 à 13 m, légèrement ondulés, lits de scories plus roux), comme les falaises de l'île : aspect général (niveau C), pas un relevé.
- `?paroi=0` rend l'avant ; `S.paroi(false)` le coupe dans un jeu.

Captures : `tests/captures-papang-sols/paroi-cap-bernard-*-avant-apres.jpg` (avant à gauche). Test : `tests/papang-parois-browser.py`.

Limites : les grandes taches de couleur de la photo restent étirées sur la hauteur (la photo ne dit rien de plus) ; une paroi couverte de végétation change peu ; coût : 18 lectures de texture de plus, seulement sur les parois, non mesuré sur iPhone et iPad.

## Sols de l'île, version 2 (31 décembre 2026)

Les carreaux photographiés décrits plus haut (`sols_pei.py`, `sols-couleur.jpg`) sont remplacés par seize matières modelées dans Blender, avec leur relief. Notice : `documentation/KWFX-SOLS.md`.
