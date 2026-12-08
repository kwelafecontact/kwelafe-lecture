# Mise à niveau de tous les jeux avec la dernière version de KwFX (8 décembre 2026)

Demande de KWélafé : tous les jeux passent à la dernière version de KwFX, sans exception ; drapeau de La Réunion (Lo Mahavéli) ; au minimum 150 questions ou niveaux ; gameplay riche et addictif ; un système d'achat dans le jeu ; prompts pour les illustrations manquantes.

Statut : plan et premier lot. Rien n'est « Stable ». Mesures faites dans Chrome sans carte graphique, jamais sur iPhone ni iPad.

## 1. Constat chiffré (analyse du code des deux dépôts)

Inventaire complet jeu par jeu : `docs/MISE-A-NIVEAU-KWFX-INVENTAIRE.md`.

| Dépôt | Jeux | Cœur chargé | Perf appelé | Progression appelée | 150 niveaux ou plus |
|---|---|---|---|---|---|
| Studio (jeux/) | 35 | 31 | 3 | 1 (Cyclone alerte) | 1 |
| Lecture, 3D et HTML | 67 | 0 | 2 | 1 | 1 |
| Lecture, 2D (moteur2d) | 54 | 0 | 0 | 0 | 0 |

Ce que ces chiffres disent vraiment :

1. **Charger n'est pas utiliser.** Le Cœur est chargé dans 31 jeux du Studio, mais presque aucun n'appelle Perf, Progression ou Boucles. Selon la règle de `iakwfx/regles.js`, ils restent donc sous 100/100.
2. **Plusieurs versions de KwFX circulent.** Dernière version : 5.8 (`public/jeux-3d/commun/kwelafe-fx.js`). Douze jeux embarquent encore leur propre copie 5.4 (Canyoning Trou de Fer, Cyclone alerte, La ferme des écoles, Frise de l'île, Labos péi, Petit train lontan, Pourquoi des enfants, Reconquête péi, Ti Zan péi, Volcan alerte, plus Match-3 Péi avec une copie à part), deux sont en 5.6 (Letchi Express).
3. **Les mêmes jeux vivent dans les deux dépôts** (Studio et Lecture). Une mise à niveau doit donc être faite dans les deux, sinon les versions divergent.
4. **Drapeau.** Lecture : 64 jeux sur 67 le chargeaient. Ti Zan péi l'a maintenant sur son écran titre (test paysage et portrait réussi). Mon île n'a pas d'écran de menu : son drapeau n'est posé que sur l'écran de chargement, très court, et le test automatique ne peut pas le voir. Pour le rendre visible, il faut créer un vrai écran d'accueil dans Mon île (à faire dans la vague 2). Les 54 jeux 2D l'ont par `CadreJeu` (composant `DrapeauReunion`). Koup pilon est une ancienne version hors catalogue.
5. **150 niveaux.** Seuls Cyclone alerte (150), Ramasse les letchis (100) et Mon potager péi (100) s'en approchent. Les jeux 2D vont de 8 à 30 niveaux. Les 150 niveaux de Cyclone alerte sont 150 variantes d'une même carte (graine et difficulté différentes), pas 150 cartes.

## 2. Le standard « jeu prêt » (une case = une preuve)

Un jeu n'est « passé » que s'il coche tout, vérifié par test et capture, jamais déclaré de mémoire :

1. KwFX 5.8 et le Cœur chargés (une seule copie du moteur, pas de copie locale ancienne).
2. Drapeau Lo Mahavéli visible dans le menu, en paysage et en portrait.
3. Au moins 150 niveaux ou questions réellement jouables, vérifiés par un banc qui lance les niveaux 1, 50, 100 et 150 sans erreur.
4. KwFX Perf réellement appelé (résolution dynamique ou instancing ou pool), sans l'empiler avec Cinéma ou Échelle.
5. Progression : deux modes (« Mi vé zoué trankil », « Mi rode problèm »), record, défi du jour, album, pas de pression.
6. Letchis branchés sur le compteur commun.
7. Extras : `window.KwExtras.possede()` consulté seulement quand un extra existe vraiment.
8. Captures paysage et portrait : aucun chevauchement, texte lisible sur l'écran d'affiche.
9. Zéro régression : comparaison `tester-jeux.mjs` avant / après (erreurs, boutons, canvas, images par seconde).
10. Éducatif ET amusant, décor qui fait sentir La Réunion.

## 3. Gameplay riche et addictif : ce que ça veut dire ici

Ce que KWélafé a déjà décidé, et que les jeux doivent tous avoir : mécaniques saines (pas d'achats cachés, pas de minuteur qui culpabilise), objectifs concrets qui donnent envie de revenir (étoiles, défi du jour, saisons, album, letchis).

Pour chaque jeu, la mise à niveau suit le même ordre :

1. Mesurer (note iakwfx, banc, captures) pour savoir ce qui manque.
2. Étendre les niveaux : saisons de 30 niveaux, une règle nouvelle tous les 10 niveaux, difficulté en courbe douce, pas en mur.
3. Ajouter 2 à 4 mécaniques inspirées de jeux qui marchent (combos, séries sans punition, objectifs secondaires, défis du jour, collections).
4. Brancher Progression, Boucles et Plaisir.
5. Vérifier : tests, captures, avant / après.

Limite honnête : un banc automatique prouve qu'un niveau se lance et ne plante pas, il ne prouve pas qu'il est amusant. Le plaisir réel se juge à la main, sur l'iPad de KWélafé.

## 4. Plan en vagues

- **Vague 0 (ce lot)** : inventaire, standard, drapeau manquant, étude d'achat, prompts d'illustrations.
- **Vague 1** : les jeux publiés (30 environ, plus gros impact sur les joueurs). Dans l'ordre : moteur 2D commun (`moteur2d.ts`, `CadreJeu.tsx`) pour corriger d'un coup tout ce qui est commun, puis les 3D un par un.
- **Vague 2** : les jeux cachés en préparation (administrateurs seulement).
- **Vague 3** : les jeux du Studio qui n'existent pas dans Lecture, et les labos.
- Chaque vague : une pull request par groupe de 3 à 5 jeux, banc avant / après, fusion dans main, déploiement, puis point d'avancement avec date et heure de mise en ligne.

## 5. Système d'achat dans le jeu

### Ce qui existe déjà (décision du 5 décembre 2026, `docs/AUDIT_EXTRAS.md`)

- Tous les jeux sont gratuits, en entier, pour tout le monde.
- On ne vend que des **extras optionnels**, une seule fois, via la boutique Shopify : niveaux en plus, décors, contenus éducatifs, apparences, ateliers.
- Jamais d'avantage de jeu : pas de vies, de score, de temps ni de letchis à acheter.
- Un adulte valide l'achat (question de contrôle parental). Pas de minuteur, pas de « dernière chance ».
- Code en place : `lib/extras-catalogue.ts` (vide), `lib/extras.ts`, `app/api/extras`, webhook Shopify `orders/paid` (SKU « KWX-… »), `components/jeux/BoutiqueExtras.tsx` (pastille « Extras », invisible tant qu'un jeu n'a aucun extra), `window.KwExtras.possede(id)`.

### Ce qui manque pour que ce soit réel

1. **Aucun produit n'existe**, donc l'achat de bout en bout (commande Shopify, webhook, droit visible dans le jeu) n'a jamais été testé.
2. **Aucun contenu payant n'est créé.** Un extra se vend seulement quand son contenu existe.
3. **Le Studio ne peut pas vendre** : c'est un site statique sans compte. L'achat se fait sur Lecture ; le Studio montre les jeux gratuits.
4. Les visiteurs et les élèves de classe ne peuvent pas acheter (un adulte doit se connecter).

### Ce que je propose

Trois familles d'extras, du plus simple au plus ambitieux :

| Famille | Contenu | Exemple | Effort |
|---|---|---|---|
| Décor | une saison ou un lieu de plus, même gameplay | nuit de cyclone passé, plage de l'Hermitage | faible (illustrations + réglages KwFX) |
| Saison 2 | 150 niveaux gratuits, puis 50 niveaux en plus avec une règle nouvelle | « Saison des Hauts » | moyen |
| Contenu éducatif | fiches et quiz vérifiés, tirés des livres Kwélafé | pack « kaz oubliées » | moyen (vérification créole et sources) |

Alternative à décider : inclure tous les extras dans l'abonnement « Bibliothèque créole » existant, au lieu d'achats à l'unité. Cela évite de faire payer un enfant ou un parent deux fois.

À décider par KWélafé avant de créer quoi que ce soit : les 3 premiers extras pilotes et leurs prix. Créer des produits sur la vraie boutique Shopify est une action visible : je ne le ferai pas sans accord.

Aspects juridiques à vérifier avec un professionnel (je ne suis pas juriste) : vente de contenu numérique à des familles en France et dans l'Union européenne (droit de rétractation, prix TTC affiché, information claire avant achat).

## 6. Illustrations

Les prompts à faire sur ChatGPT sont dans `docs/MISE-A-NIVEAU-KWFX-PROMPTS-ILLUSTRATIONS.md`. Ils suivent la charte (`topics/charte-illustrations` : pas d'hibiscus au premier plan, PNG transparent pour les objets, références réelles vérifiées). Les besoins précis de chaque jeu sont listés vague par vague, une fois le jeu audité, pour ne pas faire d'images inutiles.

## Décisions du 8 décembre 2026

- **Achats** : quand ils seront ajoutés, ce sera par extras à l'unité seulement. Pour l'instant le système d'achat n'est pas intégré : on modifie d'abord les jeux, le paiement viendra plus tard. Aucun produit Shopify n'est créé.
- **Vague 1** (3D les plus joués) : Cascade Péi (fait, PR #663), Koup Koup 2 foi et Nouvel an (fait, cette PR), puis Bouclier volcan, Kass Koko, Match-3 Péi.

### Vague 1, état au 8 décembre 2026

| Jeu | 150 niveaux | Progression | Perf | Drapeau | Test |
|---|---|---|---|---|---|
| Cascade Péi | oui, 2 modes | oui | résolution dynamique | oui | `outils/tester-niveaux-cascade.mjs` |
| Koup Koup 2 foi | oui, 3 modes (1 niveau = 1 phase) | oui | résolution dynamique sur l'image calculée | oui | `outils/tester-niveaux-koup.mjs` |
| Nouvel an | oui, 2 modes (1 niveau = 1 phase), duel hors parcours | oui | NON branchée, voir ci-dessous | oui | `outils/tester-niveaux-nouvelan.mjs` |
| Bouclier volcan | oui, 2 modes (1 niveau = 1 phase) | oui | NON branchée : son propre gouverneur de résolution règle déjà l'échelle | oui | `outils/tester-niveaux-jeu.mjs --jeu bouclier-volcan-v2` |
| Kass Koko | oui, 2 modes (1 niveau = 1 phase, météo selon le niveau) | oui | résolution dynamique (min 0,6) | oui | `outils/tester-niveaux-jeu.mjs --jeu kass-koko-v2` |

Limites à lire honnêtement :
- Nouvel an utilise déjà `fx.superRes3d`, qui règle l'échelle de rendu. La règle du Cœur interdit d'empiler la résolution dynamique de KwFX Perf avec la super-résolution : Perf n'y est donc pas branché. À réexaminer avec une mesure sur appareil.
- Koup Koup a sa propre super-résolution fixe et son gestionnaire de qualité : l'échelle de KwFX Perf ne s'applique qu'à l'image calculée (min 0,7). À surveiller sur iPhone : deux régulateurs réagissent à la lenteur.
- Dans ces deux jeux (parties sans fin à phases), un niveau est une phase de jeu : les étoiles viennent des cœurs perdus (3, 2 ou 1 étoile ; toujours 3 en mode trankil). La difficulté monte doucement jusqu'au niveau 150 ; au-delà, la partie continue sans suite de niveaux.
- Les letchis du module Progression restent locaux à l'appareil (ceux du site ne sont pas reliés).
- Rendu logiciel seulement, pas de test sur iPhone ni iPad.
- Nouvel an ne démarrait plus depuis les fusions du 7 décembre (#189 et #335 : import et `const lt` en double). Corrigé dans la PR #664, vérifié : aucun autre jeu n'a ce doublon.
- Bouclier volcan et Kass Koko : sur petit écran en paysage, le lien kwelafeproduction.com passe dans le coin (comme sur l'écran de fin) pour ne plus recouvrir les boutons du menu.
- Mesures de fluidité en rendu logiciel (4 à 6 images/s dans ces deux jeux) : trop bruitées pour conclure, seules les erreurs et le comportement sont comparées.
