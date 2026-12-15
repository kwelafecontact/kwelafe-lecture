# KwFX Textures (7 décembre 2026)

Statut : non Stable, non testé sur iPhone/iPad. Aucun moteur modifié : un module opt-in `jeux/paille-en-queue/lib/commun/kwelafe-fx-textures.js` (`KwFX_TEXTURES`, copie locale dans chaque jeu qui l'utilise), un labo `jeux/kwfx-textures-labo/` pour voir et mesurer sur l'appareil, et un savoir `textures : générer, répéter sans répétition, compacter` inscrit dans `KwFX_SAVOIRS` pour iakwfx.

Né d'une recherche sur le web (textures procédurales, hex-tiling de Heitz et Neyret puis Mikkelsen, compression KTX2 Basis, atlas, génération IA de matières sans couture).

## Ce qui est implémenté

| Brique | API | Idée libre dont elle s'inspire |
|---|---|---|
| 67 matières de La Réunion en 9 familles (v1.1), `info(nom)`, `normales(img)` | `lister()`, `biomes()`, `generer(nom, {taille, graine})` | bruit de gradient périodique (Perlin), bruit cellulaire (Worley), déformation de domaine |
| Contrôle du raccord | `controle(img)` | saut du bord comparé au saut ordinaire entre deux colonnes (1 = invisible) |
| Contrôle de répétition | `repetition(img, decalage)` | corrélation de l'image avec elle-même décalée (1 = recopie exacte) |
| Hex-tiling, version processeur | `surfaceHex(img, W, H, opt)`, `reglages(nom)` | trois lectures décalées sur une grille triangulaire, mélange qui garde le contraste |
| Hex-tiling, version shader three.js | `materielHex(THREE, texture, img, opt)`, `sol(THREE, opt)` | même algorithme dans `onBeforeCompile` de `MeshStandardMaterial`, `textureGrad` en WebGL2 |
| Atlas par biome | `atlas({biome, taille, marge})`, `uvAtlas(case, u, v)` | marge qui prolonge la tuile (elle se raccorde, donc elle est exacte) |
| Mémoire graphique | `memoire({largeur, hauteur})`, `planCompression([...])` | 4 octets par pixel + mipmaps en brut, environ 1 octet par pixel compressé |

Matières : volcan (basalte, lave-refroidie, cendres), littoral (sable-noir, sable-clair, galet), foret (ecorce, mousse, feuilles), champs (terre-rouge, herbe, canne, bois-de-kaz). Les couleurs sont des repères, pas des copies de photos.

## Mesures (Node et Chromium en rendu logiciel : elles ne disent RIEN de l'iPhone ou de l'iPad)

Rapport brut : `certification/kwfx-textures-labo-rapport.txt`.

| Mesure | Mosaïque simple | Hex-tiling |
|---|---|---|
| Répétition au décalage d'une tuile, matières naturelles | 1,00 partout | de 0,00 à 0,07 |
| Raccord des tuiles générées | de 0,78 à 1,12 (1 = invisible, seuil de couture : 2) | sans objet |
| Fabrication d'une tuile 128 px | environ 0,15 à 0,25 s par matière | sans objet |

Mémoire graphique (calcul, pas mesure) : une texture 2048 pèse environ 21,3 Mo en brut, environ 5,3 Mo compressée ; une tuile 256 pèse 0,33 Mo brute, donc la compression y apporte peu.

Tests : `tests/kwfx-textures.test.cjs` (7 tests Node : matières reproductibles et variées, raccord invisible, couture repérée, répétition, contraste gardé, atlas et marges, mémoire), `tests/kwfx-textures-labo-browser.py` (labo en paysage et en portrait, aucun chevauchement, contrôle automatique des 13 matières). Captures : `jeux/kwfx-textures-labo/apercu-sol-hex.jpg` et `apercu-sol-simple.jpg` (même herbe, même vue, caméra en pause).

## À lire honnêtement

- Le hex-tiling adoucit un peu la matière (trois lectures mélangées) : c'est visible sur la capture de l'herbe. Le contraste global est gardé, pas la netteté de chaque détail.
- Il ne convient qu'aux matières sans direction forte. Pour l'herbe, la canne, l'écorce et le bois, la rotation des lectures brouille les brins : `reglages(nom).rotation` vaut 0 pour elles et 1 pour les autres. La première version du labo avait la rotation à 1 sur l'herbe et le résultat était mauvais ; c'est corrigé et testé.
- Ce n'est pas la version « histogramme préservé » du papier d'origine mais l'adaptation à mélange simple de Mikkelsen (sans précalcul).
- La compression KTX2 est chiffrée et conseillée (ETC1S pour la couleur, UASTC pour les normales, seulement à partir de 1024 px) mais le fichier `.ktx2` lui-même se fabrique hors du navigateur (KTX-Software ou gltf-transform) : non fait ici. Les recherches signalent que le décodage peut être plus long sur certains mobiles et que les couleurs sont à vérifier après conversion.
- Pas de cartes de normales ni de rugosité générées : seulement la couleur de base. Les matières par IA (texte vers matière PBR) restent un outil externe, à contrôler avec `controle()` et `repetition()`.
- Rendu logiciel seulement : 12 à 50 images par seconde dans le labo ne prouvent rien pour iPhone/iPad. Ouvrir le labo sur l'appareil et lire le compteur en haut à gauche, hex-tiling contre mosaïque simple.
- Aucun jeu n'utilise encore ce module. Premiers candidats : le sol de Paille-en-queue, du Régulateur de trafic et de La ferme des écoles.

## Dans le Directeur d'effets (12 décembre 2026)
Section `#textures` de `KwFX/legacy/kwfx-studio/directeur-d-effets-kwelafe.html` : cadre `texturesCadre` (même origine) sur `jeux/kwfx-textures-labo/`, avec commandes au-dessus (quatre biomes, matières du biome, « Au hasard », mosaïque simple ou hex-tiling, contrôle automatique, atlas du biome). Elles passent par `window.KwTexturesLabo` (`choisir`, `biome`, `mode`, `taille`, `hasard`, `controle`, `atlas`, `etat`), ajouté au labo ; le module `KwFX_TEXTURES` n'est pas modifié. Le cadre est gelé hors écran comme les autres labos. Test : `tests/directeur-textures-browser.py`. Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone/iPad.

## Version 1.1 : 67 matières pour couvrir La Réunion (12 décembre 2026)

Demande de KWélafé : ajouter des textures pour couvrir le plus de choses liées à l'île. Le module passe de 13 à 67 matières, en 9 familles, toujours fabriquées par le code (aucune image copiée) et sans couture.

- **volcan** (8) : basalte, lave-refroidie, cendres, lave-cordee (source), gratons (source), scories (source), pouzzolane, pierre-polie
- **littoral** (9) : sable-noir, sable-clair, galet, sable-etang-sale (source), sable-vert (source), sable-blanc (source), sable-mouille, rocher-marin, sel
- **champs** (9) : terre-rouge, herbe, canne, bois-de-kaz, terre-craquelee, terre-labouree, canne-coupee, chaume-vetiver, feuille-geranium
- **foret** (8) : ecorce, mousse, feuilles, ecorce-filao, litiere, fougere, bambou, vacoa
- **lagon** (7) : eau-turquoise (source), eau-profonde, eau-riviere, eau-de-crue, herbier, corail-vivant, corail-mort
- **hauts** (4) : roche-stratifiee (source), brande, givre, herbe-seche
- **kaz** (9) : tole-rouge, tole-rouillee, tole-verte, bardeau, bois-peint-blanc, bois-peint-vert, enduit-chaux, mur-basalte, bois-vieilli
- **table** (10) : riz, lentilles, curcuma, sucre-roux, toile-goni, vacoa-tresse (source), peau-letchi, peau-ananas (source), miel, ecailles
- **ville** (3) : bitume, beton, pave-basalte
**Nouveautés du moteur** : `info(nom)` (biome, phrase claire, niveau de preuve), `normales(img, force)` (carte de relief sans couture), rugosité et métal par matière (`reglages(nom).rugosite / .metal / .hex`, utilisés par `sol()`), motifs en rangs décalés (tôle, bardeaux, planches, pavés) et tissage (jute, vacoa), éclats brillants (olivine, cristaux de gel).

**Niveau de preuve** : une matière marquée « source » s'appuie sur une description écrite (laves cordées et gratons, sable noir de l'Étang-Salé, sable vert d'olivine du Tremblet, lagon turquoise, parois stratifiées, tresse de vacoa, ananas Victoria). Les autres sont des **repères** de couleur et de motif, pas des copies de photos : à faire relire avant tout usage scolaire. La distillation, le soufre et la vie du récif ne sont pas simulés ici.

**Limites** : tôle, bardeaux, tissage et pavés se répètent exactement (mosaïque simple, pas d'hex-tiling). Contrôle de raccord sous 1,6 pour la graine 7 ; d'autres graines peuvent monter jusqu'à environ 2 sur quelques matières. Mesuré en calcul Node et en rendu logiciel dans Chromium, non testé sur iPhone/iPad.

Tests : `tests/kwfx-textures.test.cjs` (9 tests), `tests/directeur-textures-browser.py`.
