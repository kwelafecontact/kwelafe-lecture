# KwFX Voirie : les vraies routes de La Réunion (23 décembre 2026)

Demande de KWélafé : un labo « Voirie péi » qui reproduit les vraies routes de l'île à partir de données mesurées. Un atelier, pas un jeu : ni score, ni niveaux, ni récompenses.
Module `jeux/paille-en-queue/lib/commun/kwelafe-fx-voirie.js` (`KwFX_VOIRIE` 1.3), option `voirie` du Cœur. Labo `jeux/voirie-labo/`. **Non Stable, mesuré dans Chromium (rendu logiciel) seulement, fluidité sur iPhone et iPad non mesurée.**

## Où on en est
| Étape | État |
|---|---|
| 1. Inventaire et sources | fait |
| 2. Zone pilote du Barachois (500 m) | boulevard, rues qui débouchent et parkings (lot 2), trottoirs, voie partagée et piste (lot 3), façades et palmiers (lot 4) ; **pas encore complète** : voir « Ce qui manque » |
| 3 à 6 (rond-point, parking, piste cyclable, Tamarins, Cilaos, Hauts, communes) | pas commencées |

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
| OpenStreetMap | oui | 23/12/2026 | ODbL | arrêts, nature des voies |
| Panoramax | oui, 2 062 photos dans l'emprise | 2023 à octobre 2026 | Licence Ouverte 2.0 ou CC BY-SA 4.0 | position des photos décalée d'environ 3 m : ne sert jamais de mesure seule |
| IISR, 7e partie | sans objet | version consolidée du 04/04/2025 | texte officiel | dimensions de norme, niveau C |
| Aménagements cyclables, open data Région, Département et communes | **non consultés** pour cette zone | | | à faire à l'étape 3 |
| Google Street View | jamais utilisé | | | |

## Décisions quand les sources se contredisent
- **Sens de circulation.** La BD TOPO dit « route à 2 chaussées », OpenStreetMap « une voie par sens ». Les photos Panoramax du 26/01/2026 et du 20/05/2026 montrent une seule chaussée, une voie par sens et une bande centrale pavée franchissable, avec des voies de tourne-à-gauche : OpenStreetMap est retenu.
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
| Sens de circulation | 100 % vérifié | boulevard et rues qui débouchent vérifiés sur photo, OpenStreetMap et flèches au sol | tenu dans l'emprise |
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

**Ce qu'on a trouvé.** Le long du boulevard il n'y a pas de piste cyclable : c'est une voie partagée entre piétons et vélos, en béton désactivé, avec des panneaux et sans aucun marquage au sol (photos de 2025 et 2026, OpenStreetMap). La vraie piste, en enrobé avec une ligne blanche, commence rue de Nice.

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

## Ce qui manque pour dire « zone finie »
- Places cachées par les arbres, places en long de la contre-allée et de la rue Juliette Dodu, lignes de l'avenue de la Victoire à l'ombre, sas vélos, mâts des rues, phases des feux ; les rues s'arrêtent au bout du relevé.
- Sols non relevés (terrasses, jardins privés, parc au-delà des bords, avenue de la Victoire à l'ombre) : encore habillés par l'orthophoto, leur fiche dit « Sol non relevé ».
- Potelets, croix de Lorraine, mobilier de la promenade, regards des trottoirs ; suite de la piste rue de Nice.
- Fissures, rapiéçages, plaques d'égout relevés un par un ; usure des roues en niveau C.
- Barrières côté ville, abri-bus côté ville, chaînes rouges et blanches, jardinières, canons, bancs.
- Arbres à feuilles et vacoas : houppiers mesurés, ni troncs ni espèces.
- Façades sur cour, rues de l'arrière et parties cachées par les arbres : murs unis, aucune ouverture dessinée. Clôtures, climatiseurs, enseignes : non placés.
- La liste « à relever sur le terrain » est dans le fichier de zone et dans l'onglet Rapport.

## Niveaux de confiance
A mesuré (LiDAR), B observé (orthophoto, photo, base ouverte), C déduit d'une norme ou à l'œil. Un objet B peut avoir des cotes C : sa fiche le dit. Le bouton « Niveau C » masque l'usure et les barrières.

## Refaire ou ajouter une zone
1. Hors dépôt : lire le nuage avec `laspy.CopcReader` et une emprise (pas besoin de télécharger la dalle), l'orthophoto et le MNT par WMS, OSM et la BD TOPO. Dossier `VOIRIE_DONNEES`.
2. `outils/kwfx-voirie/axe.py` (axe lissé et bande déroulée), `bords.py` (marche des bordures), `barachois_releve.py` (relevé des marquages et du mobilier), `zone.py` (fichier de zone, nuage allégé, contrôle).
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

Tests : `tests/kwfx-voirie.test.cjs` (25), `tests/voirie-labo-browser.cjs` (quatre formats, `certification/voirie-labo-browser.txt`). `?voirie=0` coupe le rendu, `?perf=0` la résolution dynamique, `?qualite=0|1|2`, `?s=`, `?heure=`, `?temps=beau|humide|pluie|avalasse`, `?pause=1`.
