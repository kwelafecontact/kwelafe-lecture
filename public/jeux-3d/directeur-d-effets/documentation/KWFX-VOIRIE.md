# KwFX Voirie : les vraies routes de La Réunion (23 décembre 2026)

Demande de KWélafé : un labo « Voirie péi » qui reproduit les vraies routes de l'île à partir de données mesurées. Un atelier, pas un jeu : ni score, ni niveaux, ni récompenses.
Module `jeux/paille-en-queue/lib/commun/kwelafe-fx-voirie.js` (`KwFX_VOIRIE` 1.0), option `voirie` du Cœur. Labo `jeux/voirie-labo/`. **Non Stable, mesuré dans Chromium (rendu logiciel) seulement, fluidité sur iPhone et iPad non mesurée.**

## Où on en est
| Étape | État |
|---|---|
| 1. Inventaire et sources | fait |
| 2. Zone pilote du Barachois (500 m) | **en ligne, pas encore complète** : voir « Ce qui manque » |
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
| Sens de circulation | 100 % vérifié | boulevard vérifié sur photo ; rues qui débouchent non modélisées | partiel |
| Bordures | mesurer si possible | hauteur médiane 16 cm ; marche mesurée sur 82 % côté mer, 69 % côté ville | tenu |

Le contrôle de l'altitude compare le modèle au même vol laser : il prouve que le modèle suit le LiDAR, pas que le LiDAR est exact. Un écart commun à tout le vol ne se verrait pas. Les bords viennent du laser et l'orthophoto a une lecture de 1 à 2 pixels (20 à 40 cm) : une partie de l'écart vient d'elle.

## Ce qui manque pour dire « zone finie »
- Rues qui débouchent, parkings, piste cyclable du trottoir et trottoirs : habillés par l'orthophoto, pas modélisés (les voitures garées du jour du vol y restent imprimées).
- Fissures, rapiéçages, plaques d'égout relevés un par un ; usure des roues en niveau C.
- Barrières côté ville, abri-bus côté ville, chaînes rouges et blanches, jardinières, canons, bancs.
- Palmiers et arbres : houppiers mesurés, ni troncs ni espèces ; un palmier ressemble à un arbre rond.
- Façades : enveloppes de la BD TOPO seulement.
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

Tests : `tests/kwfx-voirie.test.cjs` (12), `tests/voirie-labo-browser.cjs` (quatre formats, `certification/voirie-labo-browser.txt`). `?voirie=0` coupe le rendu, `?perf=0` la résolution dynamique, `?qualite=0|1|2`, `?s=`, `?heure=`, `?temps=beau|humide|pluie|avalasse`, `?pause=1`.
