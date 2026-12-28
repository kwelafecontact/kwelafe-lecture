# Labo « Marché forain » (28 décembre 2026)

Page `jeux/marche-labo/` (atelier, pas un jeu : ni score, ni récompense, ni voix, ni minuteur), module `KwFX_MARCHE` 1.0 (`jeux/paille-en-queue/lib/commun/kwelafe-fx-marche.js`), option `marche` du Cœur, onglet « Le marché » du Directeur d'effets, famille « Créer en 3D ». Aucun moteur modifié, aucun jeu branché. Ne pas confondre avec le jeu `jeux/marche-forain/`.

## Ce qu'on peut faire
- « Nouveau marché » tire un marché au hasard ; le même numéro (graine) redonne le même marché.
- Nombre d'étals et de clients, mois (les produits suivent la saison), heure, pluie, son.
- Onglet « L'étal » : changer le métier, la toile et la nappe de chaque étal.
- Toucher une personne : sa liste, son budget, ce qu'elle a vu, ce qu'elle pense. Onglet « Les ventes » : le journal.

## Ce que font les personnes
- Vendeur : attend, appelle, sert dans l'ordre d'arrivée, prend le produit, pèse (la balance affiche le vrai poids et le vrai prix), emballe, tend le sac, encaisse, remet du stock.
- Client : une liste, un budget, plus ou moins pressé, plus ou moins économe. Il regarde, compare les prix qu'il a vus, attend son tour, achète, renonce si c'est trop cher ou s'il n'y en a plus, discute et apprend d'un autre où trouver un produit, s'abrite quand il pleut, rentre avec ses sacs.
- Chacun ne sait que ce qu'il a vu ou ce qu'on lui a dit. **Ce sont des règles écrites, pas un modèle de langage.**

## S'en servir dans un jeu
```js
const plan = KwFX_MARCHE.tirer(42, { etals: 10, mois: 12 });
const M = KwFX_MARCHE.creer({ plan, pnj: KwFX_PNJ, sol: (x, z) => 0 });
const V = await KwFX_MARCHE.monter({ THREE, GLTFLoader, scene, marche: M, reserve, base: '../marche-labo/modeles/' });
M.sur = V.recevoir;
M.vendeur(0, personnage); M.client(personnage, { graine: 7 });
// à chaque image : M.maj(dt); V.maj(dt);
```
Le bouton « Copier le code » du labo donne le code du marché composé. Le calcul marche seul, sans image (testé sous Node).

## D'où vient chaque chose
| Élément | Source | Repère ou estimé |
|---|---|---|
| Aspect des étals, parasols, tas, ardoises | Sept photos de Saint-Paul (2004 à 2016) et une vidéo, regardées, jamais copiées : `outils/marche-blender/references.json` | Dimensions, ordre des étals |
| Prix des fruits et légumes | Relevé des marchés forains, DAAF, 9 janvier 2026 | Prix des épices, du miel, de la vannerie, des plats |
| Saisons | prodpei.re | |
| Balance visible, prix affichés, pas de sac plastique | Règlement des marchés de Saint-Pierre | |
| Lieu | | Front de mer imaginé, pas celui de Saint-Paul |
| Marchandage | | Choix du labo : aucune habitude relevée |
| Personnes, prénoms, phrases | | Inventés |

Fruits et légumes : `KwFX_RESERVE`. Personnes : `KwFX_PERSONNAGES` 1.8 (gestes `prendre`, `tendre`, `trancher` ajoutés, calculés et non capturés) et `KwFX_GENERATEUR`. Mouvements : ACCAD (CC BY 3.0) et 100STYLE (CC BY 4.0), à créditer. Sons repris du marché de Mamoudzou (`jeux/carte-3d-mayotte/sons/`, copie identique dans `sons/`), fabriqués, aucun son nouveau.

## Fichiers
- Blender : `outils/marche-blender/marche.py`, `marche.blend`, puis `alleger.cjs` (il garde les UV : ne pas passer par `prune`, les prix disparaîtraient des ardoises).
- Page seule : `node outils/artefact-partie.cjs marche <dossier>`. L'artefact du Directeur est plein : son onglet y mène à cette page.
- Adresse : `?graine=`, `?etals=`, `?clients=`, `?mois=`, `?heure=`, `?pluie=1`, `?vue=ensemble|allee|client|vendeur`, `?qualite=0|1|2`, `?pause=1`, `?chaine=0`.
- Tests : `tests/kwfx-marche.test.cjs`, `tests/marche-labo-browser.cjs` (quatre formats), `tests/directeur-marche-browser.py`.

## Version 1.1 (28 décembre 2026) : les objets haute qualité, de près

- `V.affiner({ base: '../marche-labo/objets/', qualite: 2 })` charge le détail (0 : rien, 1 : tablette, 2 : ordinateur) ; `V.voir(camera)` juste avant le dessin choisit qui est assez près. Sans ces deux appels, le marché reste en formes légères. `?objets=0` dans le labo pour comparer.
- Huit objets : parasol, étal, balance, caisse ajourée, tente en vacoa, ardoise, bassine, botte de brède. Les tables à nappe et les cartons gardent leur forme d'avant.
- La forme de loin est calée sur la taille et la couleur de celle de près (table `FINS`) : caisse de 24 cm au lieu de 30, plateau à 82,7 cm. Changer un modèle, c'est aussi relire cette table.
- La toile, la caisse et la bassine gardent la couleur choisie, l'ardoise le vrai prix, la balance le vrai poids des deux côtés.
- Nouveau produit : la brède chinois, 1 € à 1,50 € la botte (1,23 € au relevé de la DAAF du 9 janvier 2026). Une même graine ne donne donc plus tout à fait le même étal de légumes qu'en 1.0.
- Corrigé dans Blender : une fente entre le toit et le volant du parasol.
- Mesuré : de 250 000 à 1,1 million de triangles de plus en qualité 2 selon l'endroit regardé. Fluidité non mesurée sur une vraie carte graphique ni sur iPad.

## Limites
Mesuré dans Chromium (rendu logiciel) seulement : fluidité non mesurée sur un vrai appareil, sons mesurés et pas écoutés, non testé sur iPhone ni iPad. Pas d'enfants ni de familles qui marchent ensemble. Les gestes de vente sont à comparer à de vraies vidéos. Non Stable.
