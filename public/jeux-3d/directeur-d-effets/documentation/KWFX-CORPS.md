# KwFX Corps et le labo « La kour aux expériences » (22 décembre 2026)

Des objets de La Réunion qui ont un vrai poids. Module `kwelafe-fx-corps.js` (`KwFX_CORPS` 1.0, option `corps` du Cœur, savoir inscrit par le module), labo `jeux/moteur-labo/index.html` (outil, pas un jeu : ni score, ni récompense, ni minuteur, ni voix). L'ancien labo moteur, l'éditeur de scène, est devenu `jeux/moteur-labo/editeur.html` ; un lien de jeu partagé (`#jeu=`) mène toujours à lui.

Non Stable. Mesuré dans Chromium (rendu logiciel) seulement, fluidité non mesurée, non testé sur iPhone ni iPad.

## Ce qui est calculé

- **Le poids** vient de la forme et de la matière : volume, centre et inertie du maillage par le théorème de la divergence, exact pour des triangles.
- **Les contacts** (chocs, piles, roulement, glissement) sont calculés par Rapier (Dimforge, licence Apache 2.0, `jeux/commun/vendor/rapier.mjs`), au pas de 1/120 s, 1/480 s pour les kanèt.
- **Ce que Rapier ne connaît pas** est ajouté par le module : pesanteur de l'île (WGS 84, 9,787 m/s² à Saint-Denis, 9,778 au Piton des Neiges), air selon l'altitude, traînée, vent des bulletins (rafale à dix mètres, plus faible près du sol, souffle irrégulier), aspiration des objets plats, poussée et freinage de l'eau, mok qui se remplit, terre battue qui freine ce qui roule, doigt qui tire avec une vraie force limitée.
- **L'image** (three.js, WebGLRenderer) : objets en instances, poussière levée par les chocs, flèches des forces, trace à éclairs, verre des kanèt traversé par la lumière, bassin d'eau avec réfraction, ondes calculées sur une grille et couleur absorbée selon l'épaisseur.

## Les huit expériences

| Expérience | Ce que le moteur donne | Ce que dit la règle |
|---|---|---|
| La mok | vitesse de la mok touchée par la boule goni | choc mou : m v / (m + M), au plus |
| Kès de letchis | place prise par 213 letchis (5 kg) : 57 % | 56 à 64 % pour des boules en vrac |
| La pente | roue 0,97, billot 1,09, galet 1,18 m/s² à 10° | 1,01, 1,13, 1,21 m/s² sans freinage |
| La pente, blocs | angle où ça glisse | arc tangente du frottement |
| Kanèt | vitesse de la petite bille frappée | 1,9 M / (M + m) fois celle du gro kanèt |
| Coule ou flotte | part sous l'eau : ponce 40 %, cryptoméria 35 %, tamarin 61 % | la densité |
| Vent du cyclone | rafale qui emporte chaque objet | seuils de glissement, bascule, envol |
| De haut | 0,92 s pour 4 m, feuille 2,8 s | 0,91 s ; la feuille plane |

L'écart s'affiche dans le labo, il ne se cache pas. « À toi » : poser n'importe quel objet, l'attraper, l'empiler, le lancer.

## S'en servir dans un jeu

```js
const RAPIER = (await import('../commun/vendor/rapier.mjs')).default; await RAPIER.init();
const M = KwFX_CORPS.monde({ RAPIER, altitude: 30 }); M.sol('terre');
const V = KwFX_CORPS.creer({ THREE, scene, camera, renderer, monde: M, modeles: gltf });   // jeux/moteur-labo/objets.glb
const c = M.poser('coco', [0, 5, 0], { vite: true });
M.maj(dt); V.maj(dt, M.chocs());          // dans la boucle ; maj(dt * 0.1) pour un ralenti
M.vent(120, [1, 0, 0]);                    // rafale en km/h
const h = M.toucher(oeil, direction); if (h && h.c) M.prendre(h.c, h.p); M.tirer(point); M.lacher();
```

`KwFX_CORPS.objets()` et `matieres()` donnent les listes, avec la preuve de chaque chiffre. `M.fixe(forme, place, rotation, matiere, mobile)` pose un décor ; s'il bouge, l'avancer dans `M.chaquePas`, sinon il secoue ce qu'il porte. Avec un bassin : `M.eau(bak); V.bassin(bak);` puis `V.preparer()` juste avant le dessin. `?corps=0` coupe le rendu.

Avec KwFX Chaîne : `sol: false`, `image: { taa: false, reflets: false }`. WebGLRenderer seulement.

## Les modèles

Vingt et un objets, la table, la rampe, le bak et la perche sont faits dans Blender par `outils/moteur-blender/objets.py` (`python3 -I outils/moteur-blender/objets.py`, `.blend` gardé), un seul `objets.glb`. Aucune photo n'est une texture. La kaz vient du labo des kaz (`jeux/kwfx-kaz-labo/blender/kaz-lambrequins.glb`), l'arbre et l'herbe du labo des ombres (`jeux/kwfx-ombres-labo/kour.glb`) : ne pas les déplacer.

## Sources (La Réunion d'abord)

- Basalte plein du Piton de la Fournaise : 2 884 kg/m³ ; ponces dorées 400 et scories opaques 1 600 kg/m³, éruption de juin 2014 (Gurioli et al., 2018 ; Thivet et al., 2020).
- Rebond d'un bloc de basalte : étude trajectographique de la RN5, route de Cilaos, Région Réunion, novembre 2019 (0,48 à 0,58 sur la roche, 0,34 à 0,42 sur sol compacté, 0,25 à 0,31 sur alluvions).
- Bois : tamarin des Hauts 0,606 (fiches de l'ONF, bardeaux) ; cryptoméria 300 à 420 kg/m³ (Cirad, La Réunion).
- Fruits : letchi Kwaï Mi 22 à 25 g, mangue José 250 g, ananas Victoria 600 à 900 g à l'export (Cirad, La Réunion).
- Vent : tableaux et consignes de Météo-France et de la préfecture de La Réunion (un adulte de 1,80 m et 85 kg ne tient plus debout dans une rafale de 120 km/h ; rafale et vent moyen : rapport de 1,41 ; « Rentrez les objets que le vent peut emporter »).
- La mok, kanèt, la roue : dossier « jeux lontan » de l'académie de La Réunion.
- Bibliothèque Rapier : documentation consultée par Context7 le 22 décembre 2026.

## Limites

- Repères à peser ou à faire valider : bois de fer (densité 1,08), coco sec (1,4 kg), roue, chaise, parpaing, kanèt, frottements et freinage au roulement.
- Les vitesses de vent où un objet part sont des ordres de grandeur : **ce n'est pas une consigne de sécurité**. La consigne est celle de la préfecture : ranger avant, rester à l'abri pendant.
- Rien ne casse ni ne se déforme : une mok ne se cabosse pas, un letchi ne s'écrase pas.
- L'eau porte et freine, mais son niveau ne monte pas quand on y met un objet.
- La kour est inventée ; la ligne des montagnes est celle de Salazie, les remparts sont dessinés par le calcul.
- L'éditeur de scène garde ses formes simples et son ancienne lumière ; les objets de la kour n'y sont pas encore.
- Bruits : ils viennent de la sonothèque du Directeur, choisis par leur nom et mesurés, pas écoutés.

Tests : `tests/kwfx-corps.test.cjs` (calcul, sous Node), `tests/moteur-kour-browser.cjs`, `tests/directeur-moteur-kour-browser.py`, `tests/moteur-labo-browser.py` (éditeur).
