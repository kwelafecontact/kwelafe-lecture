# KwFX Fleurs : les fleurs péi du labo Plante 3D

Version 1.0, 22 décembre 2026. Non Stable. Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad.

Demande de KWélafé : compléter la flore du labo des plantes à partir de la page https://randopitons.re/flore#foret, en commençant par les plantes à fleurs.

## Ce que contient le lot 1

Huit plantes à fleurs que l'on rencontre en forêt : fleur jaune (*Hypericum lanceolatum*), ambaville (*Hubertia ambavilla*), mahot rouge (*Dombeya reclinata*), petit tamarin des Hauts (*Sophora denudata*), petit bois de rempart (*Agarista buxifolia*), losto café (*Gaertnera vaginata*), calanthe (*Calanthe sylvatica*), longose jaune (*Hedychium gardnerianum*, envahissante).

- `jeux/paille-en-queue/lib/commun/kwelafe-fx-fleurs.js` (`KwFX_FLEURS`), option `fleurs` du Cœur, savoir inscrit par le module.
- `jeux/flore3d-labo/modeles/fleurs-pei.glb` : un seul fichier pour tous les organes (feuille, bouton, fleur, fleur sèche, fruit, écorce, tige, graine, plantule), en deux finesses.
- `jeux/flore3d-labo/fleurs-pei.js` : réglages « Vie, Mois, Faire pousser, La plante, Voir la fleur, Voir la feuille, La fiche et ses sources », en tête du panneau du labo. `?fleurs=0` les retire. `?plante=fp:fleur-jaune` ouvre directement une fleur.
- `outils/fleurs-blender/` : `matiere.py` (nervures, veines et écorce peintes par le calcul, aucune photo), `organes.py` (organes modelés dans Blender 5.3, `.blend` gardé), `alleger.cjs`, `references.json`.

`kwelafe-fx-flore3d.js`, `KwFX_PLANTES` et leurs plantes ne sont pas modifiés. Aucun jeu branché.

**Avec les plantes vivantes.** Le même jour, une autre session a créé `KwFX_PLANTES` (letchi, vacoa, vanille, frangipaniers), qui calcule l'eau et le sucre jour après jour. `KwFX_FLEURS` est plus simple : la forme vient de la lumière et de la sève par étapes, l'âge n'est pas en années, il n'y a ni bilan d'eau ni bilan de sucre, ni oiseau invité. Les deux vivent dans la même page sans se mélanger. Une espèce reprise un jour par `KwFX_PLANTES` pourra quitter ce module ; ses organes Blender restent utilisables.

## Méthode : les vraies règles, de vraies données, puis l'image obéit au calcul

1. **Lumière.** L'espace autour de la plante est découpé en cases. La lumière qui reste après une épaisseur de feuilles S vaut exp(-0,5 S) (Beer-Lambert).
2. **Sève.** À chaque pas, un nombre limité de bourgeons pousse, les mieux éclairés d'abord. Une branche qui ne pousse plus depuis deux pas meurt.
3. **Feuilles.** Paires croisées à 90° (fleur jaune, losto café), spirale à l'angle d'or (ambaville, mahot, petit tamarin, petit bois de rempart), deux rangs (longose), rosette (calanthe).
4. **Bois.** Rayon à la puissance 2,15 à 2,3 = somme de ceux des rameaux (Léonard de Vinci). L'exposant est un repère.
5. **Couleur.** Chlorophylle, caroténoïdes, anthocyanes et brun retiennent chacun une part de la lumière. Les coefficients, sur trois couleurs, sont des repères réglés à l'œil : ce n'est pas le modèle PROSPECT.
6. **Calendrier.** Chaque inflorescence tire son mois dans la saison de l'espèce : bouton, fleur, fleur sèche (fleur jaune), fruit.
7. **Vent et contre-jour.** Le vent est une même fonction de la position pour le bois, les feuilles et les fleurs. La lumière qui traverse une feuille est coupée par l'ombre des autres.

L'âge est une étape de vie de 0 à 1 (graine, plantule, jeune plant, premières fleurs, grande, adulte), pas un nombre d'années : aucune durée de croissance n'a été trouvée dans les sources.

## Usage dans un jeu three.js (WebGLRenderer)

```js
const g = await new GLTFLoader().loadAsync('modeles/fleurs-pei.glb');
const F = KwFX_FLEURS.creer({ THREE, scene, organes: g.scene });
F.planter('fleur-jaune', { graine: 3, age: 1, mois: 12.5 });
F.vent(0.3);                    // dans la boucle : F.maj(dt, camera)
F.regler({ age: 0.4 });         // elle rajeunit
F.objet.position.set(4, 0, 2);
KwFX_FLEURS.plan('calanthe', { age: 1, mois: 2.5 });   // le calcul seul, sans image
```

De 18 000 à 260 000 triangles par plante vue en entier (graine 1) : une ou deux près de la caméra. Pour une forêt, garder `flore3d`.

## Sources et preuves

Chaque valeur de la fiche est « source » (avec son lien) ou placée dans « À faire valider ». Sources principales : Conservatoire botanique national de Mascarin (*Plantes natives de La Réunion*, 2023), Parc national de La Réunion (2024, mois de floraison de la fleur jaune, de l'ambaville et du losto café, lus dans un extrait), base Dombeyoideae, Département de La Réunion, UICN (GISD), Flora of New Zealand, Randopitons.

La Flore des Mascareignes en ligne (IRD) était en maintenance le 22 décembre 2026 : à relire dès son retour.

## À faire valider

- Mois de floraison du petit tamarin des Hauts, du petit bois de rempart et du longose jaune : non trouvés, affichés « à confirmer » dans le labo.
- Taille du fruit du mahot rouge : 5 mm selon Mascarin, 9 à 11 mm selon la base Dombeya.
- Randopitons et Mascarin donnent le petit tamarin des Hauts comme endémique de La Réunion ; Kew (POWO) ajoute les îles du canal du Mozambique.
- Écarts entre les feuilles, nombre de fleurs par bouquet et feuilles de la calanthe : relevés sur photo.

## Limites

- Ressemblance jugée à l'œil sur captures. Seules les tailles et les nombres sont mesurés (`tests/kwfx-fleurs.test.cjs`).
- Fluidité sur tablette non mesurée. Le petit tamarin, le mahot rouge et l'ambaville sont les plus lourds.
- La pluie penche les feuilles et les fait briller ; il n'y a pas encore de gouttes posées, d'insecte, d'oiseau ni de liane.
- Les onglets « Copier pour Claude » et « Vérifier » et le mode Paysage ne connaissent pas encore ces huit plantes.
- La plantule des six arbustes est un modèle commun, pas celle de chaque espèce.

## Suite, toujours d'après la page de Randopitons

Lot 2, forêt : bois de corail, bois de Laurent Martin, quinquina pays, mahot blanc, petit mahot, joli cœur, change écorce. Lot 3, bords de route et jardins des Hauts : arum, agapanthe, montbrétia, capucine, fuchsia, liane aurore. Lot 4, littoral : patate à Durand, manioc marron. L'hibiscus reste exclu (règle de KWélafé).

## Tests

- `node --test tests/kwfx-fleurs.test.cjs` : 14 contrôles sans image (même graine, angles des feuilles, saisons, tailles prises dans le fichier Blender, fiches).
- `node tests/plante3d-fleurs-browser.cjs` : les huit plantes, la croissance, les mois, la fiche, le contrôle d'interface de KwFX dans quatre formats, les replis. Rapport : `certification/plante3d-fleurs-browser.txt`.
