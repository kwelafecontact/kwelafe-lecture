# Labo « Fabrication » du Directeur d'effets (22 décembre 2026)

Page `jeux/kwfx-fabrication-labo/`, onglet « Fabrication » (`#atelier`) du labo « Cuisine et fabrication ». Un outil, pas un jeu : ni score, ni récompense, ni minuteur, ni voix.

Demande de KWélafé : reprendre le géranium et le sucre de Bourbon déjà faits dans les Labos péi, sans les refaire.

## Ce que fait la page
- Elle ne contient aucun modèle, aucune fiche, aucun son. Elle ouvre l'établi des Labos péi à son adresse (`<base href="../labos-pei/">`), avec `fiches/geranium.js` ou `fiches/canne.js`.
- Un atelier corrigé dans les Labos péi l'est donc aussi ici, sans rien recopier.
- `?atelier=geranium|canne`, plus les réglages de l'établi : `?pause=1`, `?et=`, `?p=`, `?vue=`, `?chaine=0`, `?qualite=0|1|2`.
- Pilotage : `window.KwFabricationLabo` (`pret`, `erreur`, `etat`, `atelier`, `choisir`, `etapes`, `etape`, `suivre`, `marche`, `vue`, `pause`).

Pour ajouter un atelier de l'établi : un bouton `data-atelier` dans la page, une ligne dans `ATELIERS`, un bouton `data-fab` dans la section du Directeur. L'outil du paquet lit les boutons de la page et n'emporte que les fichiers de ces ateliers.

## Sources
Elles sont dans l'onglet « Les sources » de chaque atelier et dans `jeux/labos-pei/LISEZ-MOI.md` :
- géranium : Demarne (Cirad, 1991), Distillerie du Maïdo, Témoignages, Île de La Réunion Tourisme ;
- sucre de Bourbon : musée de Villèle (dossier pédagogique, 2017), J.-F. Géraud (Université de La Réunion), Zinfos974, DAAF de La Réunion ; deux sites sur le patrimoine sucrier de Mayotte et de l'océan Indien pour la batterie Gimart.

Le sucre de Bourbon vient de la demande 724 (Labos péi, lot 4), encore ouverte le 22 décembre : ses quatre fichiers (`etabli.js`, `fiches/canne.js`, `modeles/canne.glb`, `modeles/kann.glb`) sont repris à l'identique, elle pourra être fusionnée ensuite sans conflit sur eux.

## Version 2D
`fx.atelier` (géranium, rhum, sucre roux, jus de canne) reste dans la carte repliée « Version 2D » (`#atelier2d`). Elle démarre quand on la déplie. Moteur non modifié.

## Dans l'artefact
- L'artefact ne sert pas les `.glb`. `outils/directeur-paquet.cjs` met chaque modèle, compressé en gzip, dans `<modèle>.glb.json` ; les kaz partent ensemble dans `blender/lot.glb.json`.
- Un petit relais posé en tête des pages des labos intercepte la demande du `.glb` et rend le modèle décompressé. Aucun labo n'est modifié. Il demande Safari 16.4 ou plus récent.
- Le Bestiaire et les plantes gardent leur propre rangement.

## Limites
- Les réserves des deux ateliers restent les leurs : forme du moulin, taille du fourneau, couleurs du sirop et nombre de jours d'égouttage sont à faire relire (musée de Villèle, musée Stella Matutina).
- Mesuré dans Chromium (rendu logiciel) seulement, coût non mesuré, sons non écoutés, non testé sur iPhone ni iPad. Non Stable.

## Tests
`tests/kwfx-fabrication-labo-browser.cjs`, `tests/directeur-fabrication-browser.py`, `tests/directeur-paquet.test.cjs`.
