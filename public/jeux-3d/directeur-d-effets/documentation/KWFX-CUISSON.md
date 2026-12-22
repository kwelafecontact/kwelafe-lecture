# KwFX Cuisson : couper, piler, cuire à la façon péi (22 décembre 2026)

Module `jeux/paille-en-queue/lib/commun/kwelafe-fx-cuisson.js` (`KwFX_CUISSON` 1.0), option `cuisson` du Cœur, labo `jeux/kwfx-cuisine-labo/`, onglet « Cuisine » du labo « Cuisine et fabrication » du Directeur d'effets (famille Ateliers péi).

C'est un atelier, pas un jeu : ni score, ni niveau, ni minuteur, ni voix.

## Ce qu'on y fait

- **La planche** : on trace un trait, la lame coupe l'aliment. L'aliment est un volume plein : tomate, oignon, carotte et chou montrent leur vrai dedans, même dans une coupe refaite dans une autre coupe.
- **Le pilon** : chaque coup de kalou casse la matière ; le gros sel râpe et aide.
- **La marmite** : le feu chauffe le fond, le fond chauffe l'huile et les aliments, la viande dore dehors puis cuit jusqu'au cœur, la sauce bout et réduit. Si on ne remue pas, ça attache.
- **Trois recettes** : rougail tomat (4 étapes), cari poulé (9 étapes), zachar légim (6 étapes). « Fais-le pour moi » cuisine tout seul ; un toucher rend la main.

## Ce qui est calculé

| Quoi | Comment | Preuve |
|---|---|---|
| Couper | Un plan tranche le solide, les deux morceaux sont refermés. La somme des morceaux redonne l'aliment (écart sous un millième, vérifié sur les vrais modèles) | calcul |
| Marmite | Fonte d'aluminium, 28 cm × 12,5 cm, 5 mm, 6,7 litres | source (Rougail Factory) |
| Chaleur du fond vers l'aliment | 512 W/m²/K avec un film d'huile, 197 sans | source (Viné et al., 2019, INRAE, mesuré sur la pomme de terre) |
| Ordre, quantités et durées du cari | Dorer, oignon 1 min, pilé 2 min, tomate et thym 2 min, safran péi et eau à mi-hauteur, 15 min | source (Île de La Réunion Tourisme) |
| Force du foyer | 2 600 W donnés à la marmite, feu vif | repère |
| Vitesse à laquelle ça roussit | Loi d'Arrhenius réglée pour dorer en 5 à 6 minutes | repère |
| Poulet cuit | 74 °C au cœur | repère |
| Coup de kalou, aide du sel | Part de matière cassée par coup | repère |

Contrôle croisé : la durée de mijotage vient de la recette, elle n'a pas servi au réglage de la chaleur. Avec elle, le cœur du poulet finit à 96 °C dans le calcul : il est bien cuit.

## Les objets

Modelés dans Blender 5.3 par `outils/cuisine-blender/generer.py` (`.blend` gardés dans `outils/cuisine-blender/blend/`), réunis dans `jeux/kwfx-cuisine-labo/blender/cuisine.glb` par `assembler.cjs`. Les aliments n'ont pas d'image : leur peau et leur chair sont calculées. Les bois, le basalte et la terre sont des matières calculées, aucune photo.

Le boucan (planches noircies, tôle, foyer de pierres, jardin) est un **décor inventé**. Il s'appuie sur deux faits : la cuisine était séparée de la maison, et les marmites de fer se posaient au-dessus du foyer (Albert Jauze, *Le repas à Bourbon du temps de la Compagnie des Indes*, 2009). Ce texte cite des trépieds circulaires ; les trois roches qui portent la marmite sont un repère.

## S'en servir dans un jeu

```js
const K = KwFX_CUISSON, s = K.solideDe(tomate.geometry);          // un modèle fermé, sans couture
const { a, b } = K.trancher(s, [1, 0, 0], 0);
scene.add(new THREE.Mesh(K.geometrie(THREE, a), K.matiere(THREE, 'tomate')));
const P = K.pilon(); P.mettre('ail', 12).mettre('sel', 5); P.coup(1); P.etat().pate;
const M = K.marmite(); M.feu(1).huile(40); M.mettre('poulet', { masse: 1200, morceaux: 9 });
M.sur('attache', () => {}); M.pas(dt); M.remuer(); M.etat();
const S = K.sauce(THREE); S.maj(dt, M.etat());
```

Les morceaux tombent et se poussent grâce à Rapier (`jeux/commun/vendor/rapier.mjs`) : le module ne l'appelle pas, c'est le labo. Le labo ne joue aucun son, il les demande par l'événement `son` ; le Directeur les joue depuis la sonothèque (bouton « Son »).

Réglages d'adresse du labo : `?recette=cari|rougail|achard`, `?etape=dorer`, `?vue=marmite`, `?qualite=0|1|2`, `?chaine=0`, `?pause=1`.

## Limites

- Un repère n'est pas une mesure : à faire relire par une cuisinière ou un cuisinier de l'île. La recette du cari est celle de l'office de tourisme ; chaque famille a la sienne, et certaines ne mettent pas de tomate.
- En vrai, un poulet se vérifie au jus clair ou au thermomètre, jamais avec ce labo.
- La chaleur est la même partout au fond ; la viande est traitée comme un rondin ; la fumée ne donne pas de goût.
- La sauce est une surface : elle ne coule pas et ne nappe pas vraiment les morceaux.
- Non Stable, mesuré dans Chromium (rendu logiciel) seulement, fluidité non mesurée, sons non écoutés, non testé sur iPhone/iPad.

## Tests

`tests/kwfx-cuisson.test.cjs` (12, sous Node), `tests/kwfx-cuisine-labo-browser.cjs`, `tests/directeur-cuisine-browser.py`, `tests/directeur-ateliers-browser.py` (l'ancienne version 2D, gardée sous « Version 2D »).
