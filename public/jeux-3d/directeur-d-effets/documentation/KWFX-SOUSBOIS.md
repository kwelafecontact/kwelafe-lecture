# KwFX Sous-bois 1.0 : la forêt vue de l'intérieur (23 décembre 2026)

Quatrième des six labos de nature proposés à KWélafé, après « La naissance de l'île » et « La vie revient sur la lave ». C'est un atelier, pas un jeu : ni score, ni minuteur, ni voix.

- Module : `jeux/paille-en-queue/lib/commun/kwelafe-fx-sousbois.js` (`KwFX_SOUSBOIS`), option `sousbois` du Cœur, savoir inscrit par le module.
- Labo : `jeux/sousbois-labo/` (`window.KwSousboisLabo`, `?pause=1`, `?foret=bas|nuages|tamarins`, `?vue=marcher|ras|tronc|couronne|toit|perchee`, `?heure=`, `?qualite=0|1|2`).
- Directeur d'effets : labo « La forêt vue de l'intérieur » (section `#sousbois`, cadre `sousboisCadre`). Dans l'artefact du Directeur, presque plein, l'onglet mène à la page du labo (`AILLEURS` dans `outils/directeur-paquet.cjs`) ; Studio et le site l'ouvrent dans l'onglet.
- `?sousbois=0` coupe le rendu.

## Ce qu'on y fait
On choisit une forêt, on regarde autour de soi, on marche, on monte du sol à la cime avec un curseur. Une courbe montre les feuilles et la lumière du ciel à chaque hauteur. L'heure change le soleil, le nuage arrive à son heure, les mousses se remplissent ou sèchent. On touche une plante pour lire sa fiche, et un bouton mène d'une plante perchée à l'autre.

## Le calcul
1. **Planter.** Un carré de 32 m qui se répète, planté couche par couche. Les hauteurs et le feuillage sont réglés sur le laser.
2. **Ranger les feuilles.** Chaque bouquet de l'arbre modelé verse sa surface de feuilles dans son mètre cube. Le nombre de bouquets gardés donne la surface mesurée.
3. **Faire passer la lumière.** Loi de Beer (coefficient 0,5) le long de vingt-deux directions du ciel, puis dans la direction du vrai soleil pour l'heure et le jour, à 21,1° sud.
4. **L'air.** Température et humidité selon la hauteur, l'heure et le nuage. Repères.
5. **Les mousses.** Un réservoir qui se remplit avec le nuage et la pluie, sèche avec le soleil, et goutte quand il est plein.
6. **Percher.** Des milliers d'endroits essayés sur les troncs et les branches ; chaque plante garde ceux qui ont la lumière, l'humidité et la grosseur qu'il lui faut.

## Calcul et terrain (tirage montré par le labo)

| Forêt | Mesure | Terrain | Calcul | Usage |
|---|---|---|---|---|
| Bas | hauteur moyenne du toit | 14,5 à 18 m | 17,3 m | réglage |
| Bas | feuilles par m² de sol | 7,5 à 8,1 | 7,8 | réglage |
| Bas | arbres par hectare | 1 000 à 1 150 | 1 084 | réglage |
| Bas | écart de hauteur du toit | 3 à 4,8 m | 4,1 m | contrôle |
| Bas | lumière au sol | 0,3 à 2 % | 1,5 % | contrôle |
| Bas | lumière perdue à chaque mètre | 19 à 24 % | 24,1 % | contrôle, juste au-dessus |
| Nuages | hauteur moyenne du toit | 10 à 13 m | 11,6 m | réglage |
| Nuages | feuilles par m² | 4,9 à 5,3 | 5,1 | réglage |
| Nuages | écart de hauteur | 2,3 à 3,9 m | 2,8 m | réglage |
| Nuages | eau des mousses | 3,2 à 3,5 mm | 3,46 mm | réglage |
| Nuages | lumière au sol | 0,5 à 8 % | 5,4 % | contrôle |
| Tamarins | hauteur moyenne du toit | 13 à 16 m | 15,1 m | réglage |
| Tamarins | feuilles par m² | 4,6 à 5 | 4,8 | réglage |
| Tamarins | étage clair entre 4 et 8 m | peu de feuilles | 0,05 par m³ | contrôle |
| Tamarins | lumière au sol | 0,5 à 10 % | 5,5 % | contrôle |

Aucune mesure de lumière sous une forêt de La Réunion n'a été trouvée : les fourchettes de contrôle viennent d'autres forêts humides ou de la loi de Beer elle-même. Ce contrôle est donc faible, et le labo le dit.

## Sources
- Shang et al., 2016, *Remote Sensing* 8(1) 43, doi 10.3390/rs8010043, CC BY : hauteur du toit et surface de feuilles à Mare Longue, Bélouve et dans les tamarins.
- Kirman et al., 2007, *Forest Ecology and Management* 252 : 1 079 arbres par hectare, espèces de Mare Longue.
- Ah-Peng et al., 2017, *Journal of Hydrology* 548 : eau retenue par *Bazzania decrescens* et *Mastigophora diclados* à Bébour, nuage au moins une fois par jour.
- Conservatoire botanique national de Mascarin et Parc national : étages, espèces, fanjans de plus de dix mètres, tan rouge qui germe sur les fanjans.
- *American Journal of Botany* 89 (moins de 2 % de lumière au sol) et PMC5731677 (forêt atlantique du Brésil).

Les textes n'ont pas été copiés, aucune photo n'est utilisée. Trois travaux n'ont pas pu être ouverts et ne servent pas : Miguet (hal-03423809), la page de Strasberg 1996, la version complète de Baret.

## Repères, à faire relire par un botaniste
Le nombre d'arbres à l'hectare à Bébour et dans les tamarins, la part de chaque espèce, la forme des arbres et la taille des feuilles, la température, l'humidité, l'heure du nuage, la vitesse à laquelle les mousses sèchent, la lumière et l'humidité préférées de chaque plante perchée. Le pic de 28,5 m relevé à Bélouve et dans les tamarins n'est pas reproduit.

## Modèles
`outils/sousbois-blender/foret.py` (douze arbres et bouquets de huit feuillages, `.blend` gardé dans `blend/`) : les branches poussent vers des points de lumière, leur grosseur porte ce qu'il y a au-dessus, feuilles et rameaux tournent de l'angle d'or, sauf feuilles opposées ou par trois. Les fanjans, le palmiste, les orchidées et les fougères viennent du labo Plante 3D et du labo « La vie revient sur la lave », sans être refaits. Les oiseaux viennent de la réserve.

Refaire : `python3 -m http.server 8123` à la racine, puis `foret.py <travail>`, la cuisson (`outils/reverdir-blender/cuire.py` avec la liste `outils/sousbois-blender/especes.py`), `preparer.py <travail>` une seule fois, `assembler.py <travail> jeux/sousbois-labo/modeles` (`--foret` pour les arbres seuls), et retirer `loin.webp`, qui ne sert pas ici.

## Rendu
La lumière du calcul est lue dans une image en trois dimensions par toutes les matières. Le soleil a une carte d'ombres près de l'œil et le calcul au-delà. La brume est traversée pas à pas, éclairée par les vraies trouées. L'œil s'habitue : l'image est éclaircie dans l'ombre. `V.rendre(cam, dt)` dessine tout : ne pas l'empiler avec KwFX Chaîne ni KwFX Cinéma.

## Limites
Un seul carré de 32 m qui se répète ; pas de pente ni de ravine ; pas de fleurs sur les grands arbres ; le toit de la forêt au loin est une surface simple ; pas de son. Mesuré dans Chromium (rendu logiciel) seulement, réalisme jugé à l'œil sur captures, fluidité non mesurée, non testé sur iPhone ni iPad. Aucun jeu branché.

## Tests
`tests/kwfx-sousbois.test.cjs` (14), `tests/kwfx-sousbois-labo-browser.cjs` (`--vite` sans captures), `tests/directeur-sousbois-browser.py`, `tests/artefact-sousbois-browser.cjs`.
