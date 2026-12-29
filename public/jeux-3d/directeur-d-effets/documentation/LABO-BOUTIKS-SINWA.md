# Boutiks sinwa : ouvertes le jour, fermées à la nuit

Demande de KWélafé, 29 décembre 2026 : créer toutes les boutiques chinois de l'île, ouvertes le jour et fermées la nuit, dehors et dedans, en qualité supérieure.
Labo `jeux/boutik-labo/` (outil, pas un jeu : ni score, ni voix). Non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad.

## Ce qui est fait
| Boutik | Lieu | Preuve que c'est une boutik sinwa | Dehors |
|---|---|---|---|
| `hasam` | rue Michel Ha-Sam, Saint-Denis | citée par le livret du Département | relevé, côté caché supposé |
| `domenjod` | Domenjod, Sainte-Clotilde | citée par le livret du Département | relevé, arrière supposé |
| `liberia` | Libéria, Bras-Panon | citée par le livret du Département | relevé, angle de la réserve simplifié |
| `sainteanne` | Sainte-Anne, Saint-Benoît | **aucune** : elle en a l'allure, l'écran le dit | relevé, côtés supposés |
| `petitsp` | Petit Saint-Pierre, Sainte-Anne | enseigne vue sur la photo | relevé, hauteur et côtés supposés |
| `annang` | carrefour de Sainte-Anne | livret du Département | relevé, certaines mesures supposées |
| `annern` | route nationale 2, Sainte-Anne | enseigne vue sur la photo | relevé, place de la pièce supposée |
| `bassinb` | chemin Bassin Bleu, Sainte-Anne | enseigne vue sur la photo | relevé, côtés supposés |
| `routiers` | chemin des Routiers, La Bretagne | enseigne vue sur la photo | relevé, côtés supposés |
| `basriv` | Bas de la Rivière, Saint-Denis | livret du Département | relevé, hauteur du toit supposée |
| `sclot` | route de Bois-de-Nèfles, Sainte-Clotilde | livret du Département | relevé, un côté supposé |
| `labour` | rue La Bourdonnais, Saint-Denis | livret du Département | relevé, arrière supposé |
| `rondpt` | La Bretagne, Saint-Denis | livret du Département | relevé, fruits peints redessinés par nous |
| `berive` | Bérive, Le Tampon | enseigne vue sur la photo | relevé sur des photos de 2022, a pu changer |
| `raimb` | chemin du Père-Raimbault, La Montagne | **aucune**, l'écran le dit | relevé, talus non montré |
| `reyd` | route Jules-Reydellet, La Bretagne | **aucune**, l'écran le dit | relevé, côtés supposés |

Les douze dernières ont été trouvées sur le net le 29 décembre 2026 (deuxième lot), sur des photos Panoramax en Licence Ouverte.

**Ce n'est pas toute l'île.** Vingt-sept autres boutiks sont citées par le livret ou par la presse (`KwBoutiks.attente`). Aucune photo libre assez nette n'a été trouvée pour les mesurer. Aucun inventaire complet n'existe : ce nombre n'est pas un total. Avec des photos prises par KWélafé, chacune peut être faite de la même façon.

## Vrai et supposé
- Relevés : place, emprise, hauteurs, couleurs et ouvertures (BD TOPO de l'IGN et photos Panoramax en Licence Ouverte, à une vingtaine de centimètres près). Photos dans `outils/boutik-blender/references.json`.
- Supposés : tous les intérieurs. Aucun n'a été vu. Les objets viennent des récits publiés : comptoir de bois, vitrine aux douceurs, bocaux, balance, boulier, carnet de crédit, sacs, perche au plafond, buvette.
- Supposées : les heures, 6 h et 18 h 30. Les récits disent « tôt le matin » et « la tombée de la nuit ».
- La rue, les plantes et le réverbère sont un décor imaginé.
- Ni marque, ni enseigne, ni étiquette copiée. Les noms de familles ne sont pas affichés.

## Se servir d'une boutik dans un jeu
```js
import { creerBoutik } from '../boutik-labo/boutik3d.js';
const B = await creerBoutik({ THREE, GLTFLoader, id: 'hasam', racine: '../boutik-labo/modeles/' });   // boutiks.js chargé avant
scene.add(B.groupe);                       // mètres, façade vers +z, milieu de façade à l'origine
B.heure(9, true);  B.maj(dt);              // les volets tournent ; B.ouverte, B.part (0 fermée .. 1 ouverte)
B.environnement(texturePMREM, jour);       // jour : 1 plein jour, 0 nuit
```
`dedans: false` ne charge pas les objets. Une boutik garnie compte de 215 000 à 460 000 triangles, dessinés en une centaine de lots : la garnir de près seulement.

## Refaire
`python3 outils/boutik-blender/boutik.py` (bpy 5.3) écrit les modèles, `places.json` et `blend/boutiks.blend`. `boutik2.py` : les douze boutiks du deuxième lot ; `--brouillon <id>` essaie un modèle hors du dépôt. `base.py` : géométrie et matières calculées ; `objets.py` : cinquante objets.
Règles : une matière est claire (moyenne 0,93), la couleur vient du sommet, sinon tout s'assombrit ; un volet a son gond à l'origine et son angle dans `extras.ouvre`, un rideau de fer a `extras.monte` et se relève ; avant de modeler, vérifier sur l'emprise de l'IGN que la photo regarde bien le bon bâtiment et le bon côté (deux erreurs au deuxième lot) ; un réverbère sans ombre traverse les murs, l'éteindre dedans ; une boutik sans source se présente comme non prouvée.

## Reste à faire
Les vingt-sept boutiks en attente (photos libres cherchées à Saint-Paul, Saint-Denis, Sainte-Clotilde, Vincendo, La Saline, Le Port, Bois d'Olives et Les Colimaçons : rien d'utilisable ; Vincendo et Le Port n'existent qu'en CC BY-SA), un marchand derrière son comptoir ; `raimb` (La Montagne) et `berive` (Le Tampon) attendent que leur quartier soit dans Papang.

## Dans Papang

Quatorze boutiks sont à leur vraie place : huit à Saint-Denis (`hasam`, `domenjod`, `labour`, `basriv`, `sclot`, `rondpt`, `routiers`, `reyd`) et six à Saint-Benoît, qui couvre Sainte-Anne et Libéria (`petitsp`, `annang`, `annern`, `bassinb`, `liberia`, `sainteanne`) (`jeux/papang-aujourdhui/boutiks.js`, `?boutiks=0` les retire) : volets ouverts de 6 h à 18 h 30, on entre par le bouton « Entrer dans la boutik », on touche les objets, la nuit elle est fermée. Modèles rangés par `KW_NPM=<node_modules> node outils/papang-aujourdhui/ranger_boutiks.cjs` (à relancer après tout changement du labo ; un test le contrôle). Elles prennent la place du devant du bâtiment de l'IGN, qui garde ce qui est derrière ; l'ancienne façade peinte de la boutik olive (`facades.js`) et la façade fermée de « Vieille boutik » à Sainte-Anne (`rue-anne-losanges`) s'effacent. Une boutik d'une autre ville s'ajoute dans `LIEUX_VILLE` et dans `VILLES` de l'outil. Les marches et le soubassement se calculent sur le relief ; `videBoutik` garde plantes, murs et voitures hors de la boutik et de sa porte. La lumière des ampoules est calculée dans la matière, sans lampe de plus dans la ville. Test : `tests/papang-boutiks-browser.py saint-denis`, puis `saint-benoit`. Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad.
Test : `tests/boutik-labo.test.cjs`, `tests/directeur-villes-browser.py boutiks`.

## Sur le trottoir (29 décembre 2026)
Ardoise, table pliante et coffrets d'eau viennent du labo « Rue péi », places imaginées dans `jeux/boutik-labo/trottoir.js` (`python3 outils/boutik-blender/trottoir.py` après un changement de boutik). Papang ne les a pas : `documentation/RUE-HAUTE-QUALITE.md`.
