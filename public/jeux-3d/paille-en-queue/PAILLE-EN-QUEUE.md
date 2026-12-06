# Paille-en-queue, l'île vue du ciel

Jeu d'exploration à part (6 décembre 2026) : le joueur est un phaéton à bec jaune, le paille-en-queue de La Réunion. Il survole la même carte 3D que « Marcher sur l'île » (relief, mer, textures lus dans `../kwworld-marcheur/`, jamais copiés).

**Statut : non Stable, non testé sur iPhone ni iPad (SwiftShader seulement), aucun déploiement sans « go ».**

## Fichiers
- `index.html`, `vol.js` (affichage, gestes, carnet), `monde.js` (monde léger dérivé de `kwworld-marcheur/lite.js`, sans le marcheur).
- Logique de vol : `commun/kwelafe-fx-vol.js` (KwFX_VOL v1.0, savoir enregistré dans iakwfx). Tests : `node outils/tester-vol.mjs` (22 tests).

## Jeu
- Glisser : haut = monter, bas = descendre (plus vite), côtés = tourner. Bouton Battre = s'élever (fatigue l'élan). Clavier : flèches/ZQSD, espace, C.
- 13 sites réels à survoler (colonnes jaunes, flèche de direction) : volcan, trois cirques, Maïdo, villes, aéroport. Chaque site donne une fiche courte dans le carnet (sauvegarde locale).
- 70 bancs de poissons au hasard près des côtes : plonger sous 6 m au-dessus d'un banc redonne faim et élan.
- Aucune défaite : la faim et la fatigue ralentissent, aucun mur invisible (retour doux vers l'île).

## Sources (oiseau)
- Fiche Phaéton à bec jaune, lycée Vue Belle (ac-reunion.fr) : colonies sur falaises, un seul œuf, parades en vol.
- Faune-Réunion, oiseau du mois : pêche à 15 à 20 m, observé jusqu'à 1 400 m.
- Réunion Tourisme : oiseau emblématique, espèce protégée.

## Limites connues
- Vitesse volontairement très supérieure au vol réel. Bancs de poissons aléatoires. Pas de nids ni de parades encore (prévu : sites de falaises, vols synchronisés). Modèle de l'oiseau simple (boîtes et sphères). Réglages (durées, rayons) à valider au doigt sur appareil.

## Forêt péi (bibliothèque de flore KwFX, 6 décembre 2026)
- Les arbres viennent de `KwFX_FLORE_BIBLIO` (espèces selon l'altitude, avant colonisation) et `KwFX_FLORE3D` (arbres détaillés sans image), via `kwfx-lien.js`.
- Ils s'affichent autour de l'oiseau sous 700 m au-dessus du sol (rayon 500 m, 250 m si le gouverneur de qualité baisse), sont répartis par hasard déterministe, et bougent avec le vent.
- Limites : peu d'espèces à basse altitude dans la bibliothèque (surtout des palmiers au littoral), pas de collision avec les arbres (l'oiseau passe à travers, sans pénalité), non testé sur iPhone/iPad.

## Eau stable et végétation lointaine (6 décembre 2026)
- **Eau** (`monde.js`, et `kwworld-marcheur/lite.js` pour le même shader) : les détails fins (rides, dentelle, fond marin, bandes d'écume) s'estompent avec la distance au lieu de scintiller ; l'étincelle du soleil est adoucie au loin.
- **Profondeur** : le plan proche de la caméra suit la hauteur de vol (1,2 m près du sol, jusqu'à 60 m en altitude), ce qui supprime le scintillement des côtes vues de loin.
- **Végétation lointaine** : jusqu'à 1700 touffes de canopée à bas coût (20 triangles chacune, 900 si la qualité baisse) jusqu'à environ 4 km, colorées selon l'altitude, plus grosses avec la distance ; les arbres détaillés restent près de l'oiseau.
- Limites : touffes sans espèces distinctes, pas de fondu entre arbres détaillés et touffes, mesures faites avec rendu logiciel seulement, non testé sur iPhone/iPad.
