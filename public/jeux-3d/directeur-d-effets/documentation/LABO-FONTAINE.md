# Labo « Fontaines » (27 décembre 2026)

Page `jeux/fontaine-labo/` (atelier, pas un jeu : ni score, ni récompense, ni voix), module `KwFX_FONTAINE` 1.0 (`jeux/paille-en-queue/lib/commun/kwelafe-fx-fontaine.js`), option `fontaine` du Cœur, onglet « Fontaines » du Directeur d'effets. Aucun moteur modifié, aucun jeu branché.

## S'en servir dans un jeu
```js
KwFX_FONTAINE.installer({ THREE, GLTFLoader, scene, base: '../fontaine-labo/modeles/' }).brancher(fx);
const f = fx.fontaine.creer({ type: 'saint-pierre', debit: 3, position: [0, 0, 0] });
// à chaque image : f.maj(dt); puis f.preparer(renderer, scene, camera) juste avant le dessin
f.regler({ debit, hauteur, nombre, angle, vent: [vx, vz], pluie, trouble, usure, lampes });
f.marche(); f.arret(); f.camera(point); // point repoussé hors du sol et de la pierre
```
- Types : `saint-pierre`, `cathedrale`, `wallace`, et `banc` (cuve d'essai du labo, pas une fontaine de l'île).
- Débit en litres par seconde, hauteur en mètres, vent en mètres par seconde, pluie en millimètres par heure.
- Ville : `creer({ leger: true })` puis `f.copier({ position, tour })` pour les suivantes (une seule simulation pour toutes).
- Avec KwFX Chaîne : `sol: false`, `taa: false`. `?fontaine=0` coupe le rendu. La résolution dynamique est celle de la chaîne de rendu : ne pas ajouter celle de KwFX Perf par-dessus.
- Lampes : elles éclairent vers le haut, pour que la lumière ne traverse pas le mur du bassin.

## Ce qui est calculé
Vitesse de sortie √(2gh), parabole avec frottement de l'air, rupture du jet en gouttes, vasques qui se vident par leurs trous puis débordent (eau qui colle, filets, nappe), chute et impact (rond ou couronne), bassin dont le volume est conservé, ondes qui rebondissent, vent, sol et pierre mouillés qui sèchent, mise en marche et arrêt progressifs, angle de l'arc-en-ciel (42 degrés du point opposé au soleil). Ces calculs sont simplifiés : ce n'est pas un outil d'ingénieur fontainier.

## D'où vient chaque chose
| Fontaine | Mesuré ou publié | Estimé |
|---|---|---|
| Hôtel de ville de Saint-Pierre (1861) | Bassin 7,0 m dehors et 5,8 m d'eau, socle 10,7 m (BD ORTHO, à 15 cm près) ; vasques et statue sur une photo de rue (à 10 cm près) ; fonte de 4,60 m, 12 trous, 6 déversoirs (publié) | Débit, diamètre des trous, hauteur des jets, visages, hérons, roseaux |
| Place de la Cathédrale, Saint-Denis (1854) | Hauteurs et largeurs relevées au laser de l'IGN pour Papang | Débit, chemin de l'eau, moulures, enfants |
| Wallace du Jardin de l'État | Modèle de Papang repris, sans ses fleurs à facettes, remplacées par le géranium rosat du labo Plante 3D | Débit, diamètre du filet, espèce plantée |

Quand rien n'est mesuré, les proportions suivent le nombre d'or. Le jardin autour des fontaines est imaginé. Sur les photos libres de Saint-Pierre, la fontaine était arrêtée : **l'eau n'a pas pu être comparée à une photo de la même fontaine en marche**.

Sources des photos : Panoramax, Ville de Saint-Pierre, 28 mars 2022, Licence Ouverte 2.0 ; IGN BD ORTHO, Licence Ouverte 2.0. Regardées, jamais copiées ni collées sur un modèle. Registre : `outils/registre-sources/sources.json`.

## Types écartés
Aucune photo libre d'un exemple réel de l'île n'a été trouvée : jet simple dans un bassin (Mare à Joncs, seulement citée), fontaine murale à goulotte (Pompe de la Geôle, Cilaos, seulement décrite), borne à robinets (Bras-Panon, seulement décrite), jets au sol (Jardin de l'État, 2009). La fontaine de la Vierge à Saint-Paul existe, sans photo libre assez proche. Des photos prises par KWélafé suffiraient pour les faire.

## Fichiers
- Blender : `outils/fontaine-blender/` (`saint_pierre.py`, `cathedrale.py`, `reprendre.py`, `.blend` gardés), puis `alleger.cjs`.
- Sons repris du Directeur (cascade, rivière, goutte), aucun son créé : volume et couleur suivent le débit, la hauteur de chute et la distance.
- Page seule : `node outils/artefact-partie.cjs fontaine <dossier>`. L'artefact du Directeur est à sa limite de 512 fichiers : son onglet y mène à la page du labo ; Studio et le site ont le labo entier.
- Adresse : `?type=`, `?vue=`, `?heure=`, `?meteo=`, `?qualite=0|1|2`, `?pause=1`, `?chaine=0`.
- Tests : `tests/kwfx-fontaine.test.cjs`, `tests/fontaine-labo-browser.cjs`, `tests/directeur-fontaine-browser.py`.

## Limites
Mesuré dans Chromium (rendu logiciel) seulement. Pas mesuré : les 60 images par seconde sur iPad, les 30 minutes sur iPhone. Sons non écoutés. Réalisme jugé à l'œil sur captures. Les arbres du fond sont des images lointaines.

## Netteté sur iPad et iPhone (27 décembre 2026)
Signalé par KWélafé : image dégradée. Safari n'annonce que 2 ou 4 cœurs sur iPad et iPhone, quel que soit l'appareil ; le labo le prenait pour un vieil appareil : image à la moitié de la finesse de l'écran (836 points au lieu de 1 672 sur un iPad simulé), eau sans fond ni reflet, arbres du fond en photos de 104 points. Maintenant la belle image est le départ sur ces appareils, et `cadence()` dans `labo.js` baisse la finesse (2, 1,75, 1,5, 1,25) puis un cran d'effets seulement si l'appareil ne suit pas ; si baisser ne fait rien gagner, la finesse revient. Vraies plantes 3D autour de la place, photos au-delà de 50 m seulement, ombres éclaircies par la lumière de la place. Règle : **ne jamais choisir une qualité d'après `navigator.hardwareConcurrency` sur un appareil Apple** ; tester aussi avec un écran à deux points par pixel et 2 cœurs annoncés. `KwFX_CHAINE.choisir` et d'autres labos ont encore ce défaut, non corrigés. Cadence réelle sur iPad et iPhone non mesurée.
