# KwFX Kaz : le générateur de kaz créoles (20 décembre 2026)

Module `jeux/paille-en-queue/lib/commun/kwelafe-fx-kaz.js` (`KwFX_KAZ`), option `kaz` du Cœur, labo `jeux/kwfx-kaz-labo/`, section « Kaz créoles » du Directeur d'effets. Repris de l'artefact « Générateur de kaz créoles » (17-18 déc. 2026), sans changer le dessin.

## Mode d'emploi
```js
const K = KwFX_KAZ.creer(THREE, { textures: KwFX_TEXTURES, GLTFLoader, objets: window.KAZ_OBJETS });
const recette = KwFX_KAZ.parametres('lambrequins', { W: 10 });   // objet simple, copiable en JSON
KwFX_KAZ.controler(recette);                                      // { ok, problemes }
scene.add(K.construire(recette));                                 // THREE.Group, animations dans userData.anim (appeler chaque f(t))
```
Dix types : paillote, bois, pavillon, lambrequins, etage, tomi, tapenac, pignon, villa, ecran. `KwFX_KAZ.conseiller(texte)` propose des types.

## Limites (à lire)
- **Dimensions = repères** de l'auteur : les sources (Habiter La Réunion, maisonscreoles.net, CAUE) donnent la typologie, presque aucune mesure. À faire valider par un architecte du patrimoine avant usage scolaire.
- Poules, linge, hamac, cultures : formes simples, pas des modèles détaillés.
- **Les 4 objets de Blender** (brouette, arrosoir, pelle, râteau) ne sont pas dans le dépôt : ils vivent dans l'artefact d'origine (`objets/objets-data.js`, 701 Ko). Sans ce fichier le labo marche sans eux. À rapatrier dans `jeux/kwfx-kaz-labo/objets/`.
- La kaz elle-même est fabriquée par le code, pas par Blender ; l'export « Modèle 3D » (GLB) vient de three.js, pas d'un .blend.
- Le jardin ajoute un disque d'herbe de 16 m ; une PointLight par kaz la nuit.
- Ajouts du Cœur : `three/addons/controls/OrbitControls.js` et `exporters/GLTFExporter.js` (r187) dans `jeux/commun/addons/`.
- Non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone/iPad.

Tests : `tests/kwfx-kaz.test.cjs`, `tests/kwfx-kaz-labo-browser.py`, `tests/directeur-kaz-browser.py`.


## Kaz modelées dans Blender (20 décembre 2026)

Règle de KWélafé : toute création 3D passe par Blender. Les 10 types de kaz et les 4 objets de jardin sont maintenant **modelés dans Blender** (bpy 5.3, sans application) puis exportés en GLB ; le labo `jeux/kwfx-kaz-labo/` les charge par défaut (`?blender=0` ou la case « Modèle fait dans Blender » décochée rend l'ancien modèle fabriqué par le code, seul à régler les dimensions).

- Sources : `outils/kaz-blender/` (`kaz_coeur.py` primitives et matières, `kaz_blender.py` murs, toits, varangue, `kaz_jardin.py` jardin et cour vivante, `objets_jardin.py`, `recettes.json`). Lancer : `python3 outils/kaz-blender/generer_kaz.py [type...]` (10 types par défaut), `--recette fichier.json` pour une recette précise, `python3 outils/kaz-blender/objets_jardin.py` pour les objets. Les fichiers `.blend` sont gardés dans `outils/kaz-blender/blend/` ; les GLB sont dans `jeux/kwfx-kaz-labo/blender/` ; les objets en base64 dans `objets/objets-data.js`.
- Nombre d'or : portes de largeur hauteur/φ, fenêtres, bac de la brouette (1, 1/φ, 1/φ²), feuilles de palmiers, bananiers et cultures à 137,5°.
- Environ 110 formes par kaz (contre 1 660 avant), 12 000 à 28 000 triangles, 1 à 2 Mo.
- Matières nommées recolorées par le labo sans reconstruire : `kw_mur`, `kw_toit`, `kw_boiserie`, `kw_volet`, `kw_croix` ; vitres `kw_vitre`, `kw_vitre_ouvert` (émission pilotée par le moment de la journée). Nœuds `jardin` et `vie` masquables ; nœuds animés par nom : `anim_palm_i`, `anim_chaise`, `anim_hamac`, `anim_oiseau` (+ `aile_g_*`, `aile_d_*`), `anim_poule_i` (+ `cou_i`), `anim_papillon_i`, `anim_fumee_i`, `anim_linge_i`.
- Limites : en mode Blender les dimensions et options de forme (volets, varangue, lambrequins…) sont celles de la recette de départ de chaque type ; pour les changer, utiliser le modèle procédural ou refaire un GLB avec `--recette`. Dimensions = repères à valider. Rendu mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone/iPad. Le module `KwFX_KAZ` lui-même n'est pas modifié.
- Tests : `tests/kaz-blender.test.cjs`, `tests/kwfx-kaz-labo-browser.py`.

## Chaîne de rendu (21 décembre 2026)
Le labo charge `KwFX_CHAINE` (ciel calculé, éclairage par le ciel, sol en matière, occlusion fine, case « Après la pluie ») de jour et en fin d'après-midi ; la nuit garde l'ancien éclairage. `?chaine=0` rend l'ancien rendu. `KwFX_KAZ` non modifié. Voir `documentation/KWFX-CHAINE.md`.

## Version 2 : la kaz creuse, meublée et ouvrante (25 décembre 2026)
Demande de KWélafé : d'après de vraies photos de La Réunion, des kaz détaillées avec intérieur, ampoules, fenêtres ouvertes ou fermées, clôture avec portail, puis guétalis et kiosque remodelés.
- Blender : murs creux, sol, plafond, cloisons à claustra et plan des pièces (`kaz_dedans.py`, extras `plan` du nœud KAZ) ; fenêtres, volets et porte en nœuds `ouv_N_volet|vantail|porte_g|d`, modelés fermés.
- Kit `kit.py` (34 pièces) : meubles, ampoule, applique, escalier, clôtures (piquets, grille, muret), pilier, vantail, kiosque, guétali de Hell-Bourg, guétali de Saint-Denis.
- Module : `KwFX_KAZ.dedans({ THREE, kaz, kit, objets, reserve, graine, cloture, guetali, kiosque, etat, allumees })` renvoie `ouvrir`, `lumieres`, `lumiere(piece)`, `toucher(objet)`, `cloture`, `jardin`, `maj(dt)`, `pieces`, `liberer`. La même graine donne le même intérieur.
- Photos regardées, jamais copiées (Wikimedia Commons) : Guétali-rue-Paris-Réunion.JPG, Guétali-Hell-Bourg.JPG, Guétali-de-la-villa-Lucilly.jpg (CC BY-SA 3.0) ; Maison Folio View at Hell Bourg (CC BY-SA 2.0), Villa Folio 2024 (CC BY-SA 4.0), maisons de l'Entre-Deux et du Bois Court (CC BY-SA 4.0). Pièces d'après les sources de La Réunion (salon, salle à manger, chambres, cuisine).
- Limites : tailles, plan et meubles sont des repères à faire valider ; lumières sans ombres (elles peuvent traverser une cloison) ; au plus 9 lampes éclairent vraiment, les autres brillent seulement ; l'intérieur demande le modèle Blender (pas le modèle réglé à la main) ; la kaz « en bois » (6 m) n'a qu'une pièce. Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad.


## Kaz habitée et marche libre (30 décembre 2026)
Le labo reprend la kaz vécue : « Qui y habite ? » et marche libre dans les dix kaz. `KwFX_KAZ.dedans` : options `meubler(piece, atelier, outils)` (rend vrai si la pièce est meublée) et `fauteuil`. Voir `documentation/KAZ-VECUE.md`. Test : `tests/kaz-vecue-browser.py`.

## L'étage se visite (31 décembre 2026)
`plan.esc` (kaz `etage` et `villa`) : `{ axe, pied, haut, a, b, tremie }`, place de l'escalier et du trou du plancher. `KwFX_KAZ.dedans` y pose l'escalier et garde le passage libre ; pièce `palier` en plus, porte vers le balcon. Un jeu qui veut faire monter quelqu'un reprend `solDe(plan)` de `jeux/kaz-vecue/marche.js` (hauteur du sol selon l'étage où l'on est). Après un changement : `python3 outils/kaz-blender/generer_kaz.py etage villa`, puis `python3 tests/kaz-vecue-browser.py etage villa`.
