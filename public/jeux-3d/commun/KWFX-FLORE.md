# KwFX Flore péi (bibliothèque de flore) v1.0
`kwelafe-fx-flore-biblio.js` : fiches d'espèces de La Réunion (formations végétales par altitude et côté du vent, avant ou après la colonisation, certitude de la fiche, ce qui reste à vérifier, recette de flore3d à utiliser, fidélité).
- `KwFX_FLORE_BIBLIO.fiche(id)`, `liste()`, `formationA(alt, sousLeVent)`, `especesPour({alt,sousLeVent,avantColonisation})`, `choisir(...)`, `couverture()` (espèces sans recette ou approximatives), `avantDeCreer(id)`, `instancier(...)`.
- Les espèces introduites (letchi, manguier, filao, cocotier, canne à sucre) sont marquées `avantColonisation:false` : elles n'apparaissent pas sur l'île déserte.
- Enregistré dans les savoirs iakwfx. Tests : `node outils/tester-flore-biblio.mjs` (29).
- Limites : plusieurs espèces n'ont pas encore de recette de modèle 3D ou une recette approchée ; voir `couverture()`. Le jeu « Marcher sur l'île » dessine encore ses arbres en formes simples : branchement prévu.
