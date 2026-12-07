# KwFX Flore péi (bibliothèque de flore) v1.1
`kwelafe-fx-flore-biblio.js` : fiches d'espèces de La Réunion (formations végétales par altitude et côté du vent, avant ou après la colonisation, certitude de la fiche, ce qui reste à vérifier, recette de flore3d à utiliser, fidélité).
- `KwFX_FLORE_BIBLIO.fiche(id)`, `liste()`, `formationA(alt, sousLeVent)`, `especesPour({alt,sousLeVent,avantColonisation})`, `choisir(...)`, `couverture()` (espèces sans recette ou approximatives), `avantDeCreer(id)`, `instancier(...)`.
- Les espèces introduites (letchi, manguier, filao, cocotier, canne à sucre) sont marquées `avantColonisation:false` : elles n'apparaissent pas sur l'île déserte.
- Enregistré dans les savoirs iakwfx. Tests : `node outils/tester-flore-biblio.mjs` (29).
- v1.1 (7 déc. 2026) : 17 fiches de plus reçoivent une recette 3D (benjoin, grand natte, bois de nèfles, bois blanc, agarista, mahot, scaevola, branle, ambaville, calumet…), fabriquée par `kwelafe-fx-flore3d-etages.js`. Plusieurs recettes servent de forme à des espèces voisines : la fidélité (0,25 à 0,5) et `note3d` le disent.
- Limites : le petit tamarin des Hauts, le vacoa des Hauts (recette de Pandanus utilis) et plusieurs bois n'ont pas de modèle fidèle ; voir `couverture()`. Ce sont des recettes de FORME, jamais comparées côte à côte avec des photos.

## Forêt des étages (`kwelafe-fx-flore-monde.js`, v1.0)
Relie la bibliothèque aux recettes pour garnir toute l'île : `choisir(alt, sousLeVent, r)` (espèce d'avant la colonisation selon la formation), `meta` (forme simple, type de jeu, hauteur, teinte), `hauteur(id, r)`, `densiteArbres`, `sousBois` (herbes, fougères, buissons), `epiphytes`, `sousLeVent(lon)`, `lonLat(px, py)`. Tests : `node outils/tester-flore-monde.mjs` (60).
Limites : le côté du vent est une règle de longitude (ouest abrité), pas une carte des pluies ; le placement est tiré au hasard dans la formation, ce n'est pas une carte des arbres réels.

## Nouvelles plantes (`kwelafe-fx-flore3d-etages.js`, v1.0, nécessite flore3d v1.2)
benjoin, grandnatte, boisdenefles, boisblanc, agarista, mahot, scaevola, branle, ambaville, calumet, fougeresol. `KwFX_FLORE3D.ajouter(id, definition, variantesTextures)` et `KwFX_FLORE3D.outils` (arbreCouronne, palmier, rosette, tube, lame…) permettent d'en ajouter d'autres depuis un fichier à part.
