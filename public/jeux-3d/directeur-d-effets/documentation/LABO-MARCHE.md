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

Fruits et légumes : `KwFX_RESERVE`. Personnes : `KwFX_PERSONNAGES` 1.12 (gestes `prendre`, `tendre`, `trancher` ajoutés, calculés et non capturés) et `KwFX_GENERATEUR`. Mouvements : ACCAD (CC BY 3.0) et 100STYLE (CC BY 4.0), à créditer. Sons repris du marché de Mamoudzou (`jeux/carte-3d-mayotte/sons/`, copie identique dans `sons/`), fabriqués, aucun son nouveau.

## Version 1.2 : des gestes qui touchent vraiment les choses (28 décembre 2026)
Demande de KWélafé : jouer le labo, corriger les collisions et les mouvements approximatifs, rapprocher les gestes de la réalité.

| Mesuré sur 90 s de marché, graine 7 | Avant | Après |
|---|---|---|
| Main du vendeur au fruit qu'il prend (médiane) | 38 cm | moins de 1 cm |
| Les deux mains quand le sac passe (médiane) | 82 cm | 9 cm |
| Pieds posés qui glissent | 13 % des relevés | 1,6 % |

- La vente se joue en entier : le client montre le vrai produit, le vendeur sort un sac, y met les fruits par poignées, le pose sur la balance, le reprend ; billet, monnaie rendue, puis le sac passe de main en main. Coco ouvert au coutelas, paréo décroché du portant, rosier porté par son pot.
- Plus de mains sous la table ; le client se décale sans se retourner ; le vendeur réassort à deux mains depuis les cagettes, qui restent où elles sont.
- Nouveaux objets Blender : `billet` (aucun dessin officiel) et `pieces`.
- Restent : un vendeur de petite taille n'atteint pas toujours le rang de devant (10 à 20 cm), petits glissements au départ d'une marche. Les ventes sont un peu plus lentes, les gestes étant complets.
- Mesure : `tests/marche-gestes-browser.cjs`. Pour ce lot, gestes comparés à trois photos de marchés d'ailleurs, pas à une vidéo de La Réunion.

## Version 1.3 (29 décembre 2026) : onze stands de plus, tous détaillés

Demande de KWélafé : plus de stands, toujours détaillés. Le marché passe de 10 à 21 métiers, de 14 à 24 étals au plus, et s'ouvre avec 14.

- Nouveaux stands, faits dans Blender (`outils/marche-blender/stands.py`, `stands.blend` gardé) : jus de canne et de fruits (presse), poulet et bouchons grillés, poisson sur la glace, boucané, tisanes et épices, gâteaux et samoussas, grains, savons et géranium, sacs et nattes, volailles vivantes, pistaches bouillies en cornets.
- Étals déjà là affinés : vraies nappes et six toiles cirées (`nappes.py`), chaises, glacières, bocaux, corbeilles, vitrines, billots de vannerie.
- Poissons, poules, canards et coqs viennent de la réserve (`R.vivre`), jamais redessinés ici ; `macabit` et `cardinal` y sont entrés depuis le lagon. Une bête vendue quitte sa cage.
- Deux finesses par stand (`detail.glb`, `jeu.glb`), choisies par `V.affiner` ; de près en qualité 2, jusqu'à environ 1,2 million de triangles. Fluidité non mesurée sur un vrai appareil.
- Corrigé : un flâneur pouvait rester collé à 20 cm d'un client qui attendait, coincé contre une table. Il renonce à une place prise, et celui qui attend fait un pas si l'autre n'a pas d'issue.
- Tous les prix de ces stands sont des repères. Tisanes et géranium : aucun effet de santé annoncé. Aucune marque.
- Pour regarder un métier : `tests/marche-gestes-browser.cjs 90 7 jus,poulet` impose la liste des étals.
- Photos regardées, jamais copiées : `outils/marche-blender/references.json`. La presse à canne vient d'une photo prise hors de l'île.

## Fichiers
- Blender : `outils/marche-blender/marche.py`, `marche.blend`, puis `alleger.cjs` (il garde les UV : ne pas passer par `prune`, les prix disparaîtraient des ardoises).
- Page seule : `node outils/artefact-partie.cjs marche <dossier>`. L'artefact du Directeur est plein : son onglet y mène à cette page.
- Adresse : `?graine=`, `?etals=`, `?clients=`, `?mois=`, `?heure=`, `?pluie=1`, `?vue=ensemble|allee|client|vendeur`, `?qualite=0|1|2`, `?pause=1`, `?chaine=0`.
- Tests : `tests/kwfx-marche.test.cjs`, `tests/marche-gestes-browser.cjs`, `tests/marche-labo-browser.cjs` (quatre formats), `tests/directeur-marche-browser.py`.

## Version 1.1 (28 décembre 2026) : les objets haute qualité, de près

- `V.affiner({ base: '../marche-labo/objets/', qualite: 2 })` charge le détail (0 : rien, 1 : tablette, 2 : ordinateur) ; `V.voir(camera)` juste avant le dessin choisit qui est assez près. Sans ces deux appels, le marché reste en formes légères. `?objets=0` dans le labo pour comparer.
- Huit objets : parasol, étal, balance, caisse ajourée, tente en vacoa, ardoise, bassine, botte de brède. Les tables à nappe et les cartons gardent leur forme d'avant.
- La forme de loin est calée sur la taille et la couleur de celle de près (table `FINS`) : caisse de 24 cm au lieu de 30, plateau à 82,7 cm. Changer un modèle, c'est aussi relire cette table.
- La toile, la caisse et la bassine gardent la couleur choisie, l'ardoise le vrai prix, la balance le vrai poids des deux côtés.
- Nouveau produit : la brède chinois, 1 € à 1,50 € la botte (1,23 € au relevé de la DAAF du 9 janvier 2026). Une même graine ne donne donc plus tout à fait le même étal de légumes qu'en 1.0.
- Corrigé dans Blender : une fente entre le toit et le volant du parasol.
- Mesuré : de 250 000 à 1,1 million de triangles de plus en qualité 2 selon l'endroit regardé. Fluidité non mesurée sur une vraie carte graphique ni sur iPad.

## Limites
Mesuré dans Chromium (rendu logiciel) seulement : fluidité non mesurée sur un vrai appareil, sons mesurés et pas écoutés, non testé sur iPhone ni iPad. Pas d'enfants ni de familles qui marchent ensemble. Les gestes de vente restent à comparer à de vraies vidéos de l'île. Non Stable.

## Mobilier de rue (29 décembre 2026)
Ardoise, corbeilles et tables pliantes viennent du labo « Rue péi » : `documentation/RUE-HAUTE-QUALITE.md`.
