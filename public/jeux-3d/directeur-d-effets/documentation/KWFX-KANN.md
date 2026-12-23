# KwFX Kann : un karo de canne, jour après jour

Module `jeux/paille-en-queue/lib/commun/kwelafe-fx-kann.js` (`KwFX_KANN` 1.0, 23 décembre 2026), option `kann` du Cœur, savoir inscrit par le module.
Labo `jeux/kwfx-kann-labo/` (outil, pas un jeu : ni score, ni minuteur, ni voix), premier onglet du labo « Champ » du Directeur d'effets.
Le champ en 2D (`fx.champ`, `documentation/KWFX-CHAMP-V45.md` à `V49.md`) n'est pas modifié : c'est le second onglet.

Non Stable. Mesuré dans Chromium (rendu logiciel) seulement, fluidité non mesurée, réalisme jugé à l'œil sur captures, non testé sur iPhone ni iPad.

## Ce que ça fait

On choisit un endroit de l'île, une variété et une date de départ. Le champ pousse jour après jour :

1. **le temps** : une année fabriquée d'après la fiche de Météo-France de l'endroit (températures, soleil, pluie mois par mois, nombre de jours de pluie). Le total de chaque mois est celui de la fiche ; seul le rang des averses est tiré au sort ;
2. **la terre** : des couches de 10 cm, l'eau entre par le haut, descend quand une couche est pleine, s'évapore, et les racines la prennent ;
3. **la plante** : levée, tallage, feuilles, lumière prise, matière, part des tiges, sucre, soif. On en tire la longueur et le nombre des tiges ;
4. **l'image** : le champ three.js en instances et trois niveaux de détail suit ce calcul (hauteur, feuilles vertes, feuilles sèches accrochées, plumets, vent en vagues, coupe, andains, paille).

Le décor du labo est un karo **inventé** sur une pente et un relief **vrais** : le relief autour est relevé sur l'altitude de l'île depuis chaque endroit (`outils/kwfx-kann/paysages.py`).

## Ce que donne le calcul

R570, repousse coupée le 1er septembre, au bout de 365 jours, avec la terre ordinaire du module. Cannes fraîches en tonnes par hectare, richesse en sucre entre parenthèses.

| Endroit | Altitude | Pluie d'une année | Sans arrosage | 15 mm par semaine au plus |
|---|---|---|---|---|
| La Mare, Sainte-Marie | 68 m | 1 554 mm | 151 (11,7 %) | 169 (12,3 %) |
| Saint-Benoît | 43 m | 3 456 mm | 157 (12,4 %) | 157 (12,4 %) |
| Petite-Île | 155 m | 1 459 mm | 144 (11,7 %) | 159 (12,0 %) |
| Les Avirons | 180 m | 805 mm | 102 (8,6 %) | 134 (11,3 %) |
| Étang Saint-Leu, mi-pente | 429 m | 998 mm | 98 (10,1 %) | 108 (10,8 %) |
| Les Colimaçons | 798 m | 1 069 mm | 62 (8,6 %) | 65 (9,1 %) |

**C'est le tonnage possible** d'un champ sans herbe, sans maladie, sans cyclone et bien nourri. En moyenne l'île coupe environ 76 t par hectare. Un jeu ou une page qui montre ces chiffres doit le dire.

## Face aux essais du Cirad

Vingt et un karos d'essai se posent sur la courbe du labo (menu « Comparer avec un vrai essai »).

| Essais | Calculé / pesé à la dernière mesure |
|---|---|
| La Mare, 2008 et 2009 | de −0 à +16 % |
| L'Étang-Salé, 2008 et 2009 | de +4 à +43 % |
| Vue-Belle, 720 m, météo mesurée jour après jour | de −45 à −61 % |
| La Mare, essai de 2003 | de +68 à +101 % |

* Sur l'ensemble des 130 mesures du Cirad reprises, le rapport moyen calculé sur mesuré est de 1,03 pour les cannes et de 0,96 pour la matière sèche.
* **Ces essais ont servi au Cirad à régler les coefficients** : ce n'est pas un contrôle à l'aveugle.
* À Vue-Belle le calcul donne environ la moitié de ce qui a été pesé, et l'essai de 2003 est très au-dessous du calcul. L'archive ne dit pas pourquoi. Le labo l'écrit à l'écran.
* Pour les essais de la côte, la météo est l'année moyenne de la station la plus proche, pas celle de l'essai.

## Dans un jeu

```js
// kwelafe-fx-kann.js chargé (option « kann » du Cœur) ; modeles : les maillages de kann.glb, par nom
const C = KwFX_KANN.culture({ lieu: 'la-mare', variete: 'R570', debut: KwFX_KANN.jourDe(9, 1), repousse: 1, arrose: 15, jours: 540 });
const jour = C.jours[329];           // jour.frais, jour.richesse, jour.sucre, jour.tiges, jour.eau, jour.reserve
const V = KwFX_KANN.creer({ THREE, scene, modeles, rangs: 36, longueur: 60, ecart: 1.5, origine: [0, 0, 0], pente: [0, 0], qualite: 1 });
V.regler(jour, C, { vent: [1, 0], force: .35, soleil: [0, 1, 0], paille: 0 });
V.couper(.4);                        // la coupe, de 0 à 1
V.maj(dt, camera);                   // à chaque image, avant le rendu
V.liberer();
```

* `lieu` : `la-mare`, `saint-benoit`, `petite-ile`, `les-avirons`, `saint-leu`, `colimacons`, ou un objet à soi avec sa météo (`meteo: [{ pluie, tx, tn, rg, etp }, …]`).
* `variete` : `R570`, `R579`, `R585`. `sol` : `ordinaire`, `caillouteux`, `essai`. `repousse` : 0 plantée, 1 repousse. `paille` : 0 ou 1.
* `KwFX_KANN.tige(jour, variete)` donne la longueur d'une tige, `KwFX_KANN.paille(tonnes)` la paille laissée au champ.
* `qualite` : 0, 1 ou 2. `?kann=0` coupe le rendu.
* Le son n'est pas dans le module : prendre l'ambiance « champ » de `KwFX_AMBIANCE`, avec le même vent.

Le labo : `window.KwKannLabo`, `?pause=1`, `?qualite=0|1|2`, `?lieu=`, `?variete=`, `?jour=`, `?heure=`, `?vue=chemin|rang|tige|fosse|coupe|ciel`, `?essai=`, `?chaine=0`.

## Règles

* La hauteur, le nombre de tiges et le sucre se calculent : on ne les règle jamais au goût.
* La canne ne se sème pas : on couche des boutures, puis la souche repart après chaque coupe, cinq ou six fois.
* Les feuilles sèches restent accrochées : un champ adulte est brun en bas et vert en haut.
* Les feuilles sont sur deux rangs opposés ; l'angle d'or ne sert qu'à tourner les tiges entre elles.
* La campagne va de juillet à décembre. Coupée plus tôt, le labo le dit.
* La paille reste au champ. Elle n'est jamais brûlée dans nos images.
* Avec KwFX Chaîne, `image: { taa: false, fxaa: false }` : ces deux passes mangent la finesse des feuilles.
* Une fiche de variété ne dit que ce qui est écrit dans une source : la R585 n'est pas une canne des zones sèches, c'est le contraire.
* Ce n'est pas un conseil agricole.

## Fabrication

* `python3 -I outils/kann-blender/kann.py` puis `node outils/kann-blender/alleger.cjs` : touffes, plumets, cannes coupées, souche, paille, fosse, racines, bois de chandelle, herbe, galets, sabre (`blend/kann.blend` gardé, `kann.glb` de 2,5 Mo). Regarder le labo après chaque allègement.
* `python3 -I outils/kwfx-kann/paysages.py` : le relief vu de chaque endroit (`paysages.js`).
* `node outils/kwfx-kann/essais.cjs <archive du Cirad dépliée>` : les essais et la météo de Vue-Belle (`essais.js`, données CC BY 4.0). L'archive n'est pas dans le dépôt.
* Dans les shaders du champ, glTF retourne la hauteur des images : lire `1. - uv.y`.

## Sources

* Équations et coefficients des variétés : M. Christina et J.-F. Martiné, MOSICAS 1.2.0, Cirad, [doi 10.5281/zenodo.15210220](https://doi.org/10.5281/zenodo.15210220). Le programme est sous licence GPL 3 : **aucune ligne n'en est copiée**, les équations sont réécrites d'après la description du modèle.
* Mesures des essais et météo de Vue-Belle : [doi 10.5281/zenodo.15594299](https://doi.org/10.5281/zenodo.15594299), licence CC BY 4.0, crédit Cirad.
* Climat : fiches climatologiques de Météo-France, stations 97418123 (La Mare), 97410238 (Saint-Benoît), 97405480 (Petite-Île), 97401540 (Les Avirons), 97413550 (Étang Saint-Leu), 97413520 (Colimaçons).
* Variétés et altitude : Cirad, [agritrop 566464](https://agritrop.cirad.fr/566464/).
* Réserve en eau, racines, moyenne de l'île : thèse de J. Morel (Cirad). Écart de 96 t/ha avec le possible : Christina et al., 2021.
* Paille : 0,162 t sèche par tonne de cannes, Cirad 2003, [agritrop 522352](https://agritrop.cirad.fr/522352/).
* Coupe à la main sur 52 % des surfaces en 2023 : [DAAF La Réunion, Agreste, juin 2025](https://daaf.reunion.agriculture.gouv.fr/IMG/pdf/202506_typo_canne.pdf).
* Photos regardées, jamais copiées : Wikimedia Commons, « Cnne sucre reunionn.JPG » (regulator, 2008) et « Dracaena reflexa field boundary 01.JPG » (B. Navez, 2006).

## Repères et limites

* Repères, donc à faire relire : bilan d'eau simplifié, effet de la paille sur l'évaporation, diamètre des tiges, couleur des tiges et des terres, floraison (mai à août, tige de plus de 1,10 m), direction du vent de chaque endroit.
* Pas de verse, pas de maladie, pas de vers blancs, pas de cyclone, pas d'engrais.
* Le karo, le chemin et la fosse sont inventés ; les champs d'autour aussi.
* La mécanique n'est pas montrée : la « coupeuse péi » gagne du terrain chaque année et manque ici.
* Rendu WebGLRenderer seulement. Coût non mesuré sur tablette.
* À faire relire par un planteur de l'île ou par eRcane.

## Tests

* `tests/kwfx-kann.test.cjs` : le calcul (17 contrôles, dont l'eau et la matière qui tombent juste).
* `tests/kann-labo-browser.cjs` (`--vite` sans la belle qualité), rapport `certification/kann-labo.txt`, captures `tests/captures-kann/`.
* `tests/directeur-kann-browser.py` : l'onglet dans le Directeur, page du dépôt et copie de Studio.
* `tests/artefact-kann-browser.cjs` : l'artefact du labo seul (`node outils/artefact-partie.cjs kann <dossier>`).
