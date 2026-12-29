# Labo « Pique-nique du dimanche » (29 décembre 2026)

Page `jeux/pique-nique-labo/` (atelier, pas un jeu : ni score, ni récompense, ni voix, ni minuteur), module `KwFX_PIQUE_NIQUE` 1.0 (`jeux/paille-en-queue/lib/commun/kwelafe-fx-pique-nique.js`), option `pique-nique` du Cœur, onglet « Pique-nique du dimanche » du Directeur d'effets, famille « Créer en 3D ». Aucun jeu branché, aucun moteur modifié.

## Ce qu'on peut faire
Suivre la journée de 6 h 30 à 17 h (au vrai rythme, ou une ou trois minutes par seconde), sauter à un moment, choisir de 4 à 10 personnes et en tirer d'autres, regarder le feu, la marmite, le repas, une assiette, les dominos, les boules, la sieste, changer le vent, verser de l'eau sur les braises avec ou sans remuer, comparer la vaisselle jetable à la vraie, écouter.

## Comment ça marche
- **L'agenda** : `journee({ graine, gens })` donne à chacun une liste (heure, acte, place, cap). L'image ne fait que la suivre, on peut donc sauter à n'importe quelle heure. Un test refuse deux personnes à la même place.
- **La cuisine** : le feu, la marmite et le riz sont ceux de `KwFX_BOUCAN`. Le repas commence quand c'est cuit, jamais à une heure écrite d'avance.
- **Les poses par terre** : `POSES.tailleur`, `cote`, `sieste`, `remuer`, `souffler`, `dominos`, à donner à `p.danser(...)` de `KwFX_PERSONNAGES`.
- **Le feu noyé** : `noyer(braise, litres, remue)` ; **les déchets** : `dechets(gens, { jetable })` ; **la fumée** : `fumeeVers(sens, force)`.
- **L'ombre** vient d'un vrai badamier de `KwFX_PLANTES`, calculé sur dix ans au chargement. On retire ses feuilles tombées (`plante.sol = []`), sinon elles se dressent dans l'herbe.

## S'en servir dans un jeu
```js
const J = KwFX_PIQUE_NIQUE.journee({ graine: 7, gens: 8 });
const a = J.acte(i, h);                    // { acte, lieu, place, cap, nom }
if (a.lieu === 'natte') p.danser(() => KwFX_PIQUE_NIQUE.POSES.tailleur(t, { geste: 'manger' }));
const c = J.cuisine.a(h);                  // flamme, braise, fumee, cari, riz
```
Le kiosque, la table sur ses dés de pierre, la place à feu, la natte et les assiettes garnies sont dans `modeles/aire.glb`, faits dans Blender par `outils/pique-nique-blender/aire.py` (`.blend` gardé), puis `KW_NPM=<node_modules> node outils/marche-blender/alleger.cjs <aire.glb> jeux/pique-nique-labo/modeles/aire.glb`. **Les prendre là** pour toute aire de pique-nique. La marmite et les bûches viennent du boucan, la glacière et le cabas du marché, la table de dominos, les chaises et les boules de Rue péi, les cinq sons de la sonothèque : rien n'a été refait.

## Vrai, supposé, imaginé
- **Dans les textes** : partir tôt garder un kiosque, manger sur une natte tressée, cuisiner sur place, riz, cari et rougail, puis dominos, boules, sieste (office de tourisme, presse, Département 974). Le film « La Réunion, l'art du pique-nique » est cité mais n'a pas été vu.
- **Sur six photos libres** (Panoramax, `outils/pique-nique-blender/references.json`) : la forme du kiosque, de la table et de la place à feu.
- **Supposé** : qui fait quoi et quand, les quantités, le poids des déchets, l'eau pour éteindre, les dimensions.
- **Imaginé** : le lieu, les gens, leurs habits. Il n'y a que des adultes, faute de personnages enfants, et la page le dit.

## Règles
- Du feu seulement dans une place à feu ; montrer qu'on apporte son bois, qu'on noie les braises et qu'on remporte tout.
- Une modification d'un objet dont le centre n'est pas à zéro (place à feu) garde sa place dans le `.glb` : `ranger(aire, 1, true)`.
- Une jupe longue se froisse assise par terre : les gens portent un pantalon ou un short.

## Limites
Non Stable. Mesuré dans Chromium (rendu logiciel) seulement ; fluidité non mesurée, sons non écoutés, non testé sur iPhone ni iPad. Les cartes, le café passé et les plats partagés de main en main ne sont pas montrés. À faire relire par des habitués du pique-nique.

Tests : `tests/kwfx-pique-nique.test.cjs`, `tests/pique-nique-labo-browser.cjs`, `tests/directeur-pique-nique-browser.py`.
