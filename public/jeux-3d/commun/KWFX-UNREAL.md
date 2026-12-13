# KwFX Unreal : techniques d'Unreal Engine dans le Cœur (13 déc. 2026)

Deux modules du socle du Cœur (version 1.4), chargés par `kwelafe-fx-coeur.js` :

- `kwelafe-fx-unreal.js` (`KwFX_UNREAL`) : le cadre de jeu.
- `kwelafe-fx-unreal-rendu.js` (`KwFX_UNREAL_RENDU`) : le rendu (LOD, ombres, lumière, brouillard, GLSL ES 3.00).

Seuls les principes publiés sont repris. Aucun code ni asset d'Unreal n'est copié. Les références sont citées dans l'en-tête de chaque module.

## Tableau d'écart

| Capacité | Référence Unreal | État | Repli | Coût |
|---|---|---|---|---|
| CVars et échelles de qualité (`?q=0..4`, `?cvar=nom=val`) | Scalability | solide | niveau 2 | nul |
| Profileur « stat unit » (`?stat=1`) | stat unit | solide | absent | négligeable |
| Tags hiérarchiques, monde, acteurs, composants, minuteries, dilatation du temps | Gameplay Tags, World, Actor | solide | n/a | nul |
| Courbes, séquences | FRichCurve, Sequencer | solide | n/a | nul |
| Arbres de comportement, tableau noir, EQS | Behavior Trees, EQS | solide | n/a | faible |
| Machine d'animation, espaces de mélange 1D et 2D | Animation Blueprint | solide | n/a | faible |
| IK à deux os, FABRIK | Two Bone IK | solide | n/a | faible |
| Ressort critique, bras de ressort | SpringArm | solide | n/a | nul |
| Particules à pile de modules (tableaux typés) | Niagara | solide (CPU) | particules simples | faible |
| Entités en tableaux avec LOD de simulation | Mass Entity | solide | n/a | faible |
| LOD par taille à l'écran avec hystérésis, fondu pointillé, HLOD | LOD, HLOD | solide | LOD 0 | faible |
| Cascades d'ombres stables | CSM | partiel (calcul seul, pas de passe d'ombre) | ombre de contact | GPU moyen |
| Jitter de Halton et passe de résolution TAA (écrêtage par voisinage) | TAA | solide en jumeau JS et GLSL (`resoudreTAA`, `kwTaaPasse`), pas de vecteurs de mouvement : à brancher dans un jeu 3D | FXAA du Cœur | GPU faible |
| Lumière ambiante SH9 | Sky Light | solide | ambiant plat | nul |
| Brouillard de hauteur, exposition auto, ACES | Exponential Height Fog | solide | aucun | faible |
| Triplanaire, POM, Fresnel | Matériaux | solide (GLSL, WebGL2) | texture simple | GPU moyen |

## Limites assumées
- Ce n'est pas Unreal : pas de rendu différé, pas de Nanite, pas de Lumen, pas de maillage de Delaunay.
- Testé seulement en Chromium logiciel (SwiftShader). Non testé sur iPhone ni iPad : à vérifier dans l'application Studio.
- Les GLSL exigent WebGL2 ; sans lui, les jumeaux JS prennent le relais.

## Branchement dans un jeu réel
Cerf-volant péi (`jeux/cerf-volant-pei`) : pétales de vent par émetteur Niagara (remous sans divergence, poussée des rafales), éclats dans un tampon réutilisé, densité liée à `sg.effets`, `?stat=1` pour le profil, `?unreal=0` pour couper.

## Labo
`jeux/kwfx-unreal-labo/index.html` (dans le Studio) : arbre de comportement (sélecteur prioritaire) et EQS, IK à deux os et FABRIK, cascades et niveaux de détail, TAA avec et sans écrêtage. Outil, pas un jeu. Test : `tests/kwfx-unreal-labo-browser.py`.

## Tests
- `node --test tests/kwfx-unreal.test.cjs` (28 tests)
- `python3 tests/kwfx-unreal-browser.py` (27 comparaisons GPU contre JS)
