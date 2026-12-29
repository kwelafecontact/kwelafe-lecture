# Labo « Batailles coq » (29 décembre 2026)

Page `jeux/batailles-coq-labo/` (atelier, pas un jeu : ni score, ni pari, ni récompense, ni voix, ni minuteur), module `KwFX_BATAILLES_COQ` 1.0 (`jeux/paille-en-queue/lib/commun/kwelafe-fx-batailles-coq.js`), option `batailles-coq` du Cœur, onglet « Batailles coq » du Directeur d'effets, famille « Créer en 3D ». Aucun jeu branché.

Demande de KWélafé : un labo pour les batailles coq, comme celui du maloya.

## Ce qu'on peut faire
Suivre toute la bataille ou revoir un seul moment (ils se toisent, se tournent autour, le saut, le corps à corps, la pause, la fin), ralentir quatre fois, arrêter l'image, choisir la robe des deux coqs et leur façon de se battre, remplir les gradins, changer de point de vue, écouter.

## Ce que le labo ne montre pas
Ni sang, ni blessure, ni mort, ni argent. Les sources disent que les vrais combats blessent les coqs et que l'on y parie : la page le dit, elle ne le met pas en scène. À ne brancher dans un jeu que si KWélafé le demande, jamais dans un jeu pour enfants.

## La loi
Faire se battre des coqs est puni en France, sauf là où une tradition ininterrompue peut être établie, ce qui est le cas à La Réunion (article 521-1 du code pénal). Créer un nouveau rond est interdit. La page le rappelle, avec les deux avis (éleveurs, défenseurs des animaux).

## S'en servir
```js
KwFX_BATAILLES_COQ.preparer(KwFX_BASSE_COUR);
const plan = KwFX_BATAILLES_COQ.tirer(42, { robes: ['rouge', 'noir'], styles: ['deculeur', 'cogneur'], autour: 14 });
const [a, b] = plan.coqs.map((c, i) => KwFX_BASSE_COUR.creer(modeles[i], { monde, SkeletonUtils, x: c.place[0], z: c.place[1], cap: c.cap, taille: c.taille }));
const D = KwFX_BATAILLES_COQ.conduire(a, b, plan);
[a, b].forEach(s => { s.bat.lever = KwFX_BATAILLES_COQ.camail(s, THREE); });
D.maj(dt); monde.maj(dt);            // à chaque image
D.montrer('assaut');                 // un seul moment ; D.montrer(null) reprend la bataille
```

## D'où vient chaque chose
| Élément | Source | À valider |
|---|---|---|
| Arène carrée entourée de gradins | Carnets de l'océan Indien, 2020 (Le Tampon) | Côté de 4,40 m, bordure de 48 cm |
| Sable noir, stade couvert, gradins en bois | AFP, 9 novembre 2024 (Rivière des Galets) | Peinture, tôle, cages, balance |
| Pesée, moins de 100 g d'écart | Carnets, 2020 | |
| Jockey à un mètre, sans toucher son coq ; pause au bord ; un coq qui sort a perdu | Carnets, 2020 (règles affichées) | Durées |
| Éponge ; « coup de bouton » ; pas de lutte à mort ni d'éperons | AFP, 2024 | |
| Défileur, cogneur, croiseur, déculeur | Carnets, 2020 | Hauteurs et rythmes |
| Coqs hauts, redressés, crête courte | Croisements avec des coqs d'Asie (Carnets, 2020) | Toutes les cotes : aucune mesure publiée trouvée |
| Marche | `documentation/KWFX-BASSE-COUR.md` | |

La photo de presse a été regardée, jamais copiée.

## Ce qui est calculé
- **Le saut** : la hauteur (34 à 50 cm) donne le temps en l'air, `2 × racine(2h / g)`, plus un dixième pour les ailes. S'ils sautent tous les deux, ils se rencontrent au milieu.
- **Le camail** : chaque plume du cou garde sa racine sur la peau et sa pointe s'écarte.
- **Le coup de bec** : la cible est posée à cinq centimètres du cou de l'autre.
- **Le pied posé** ne glisse pas.
- **Le public** : une clameur (0 à 1) monte à chaque saut ; les bras se lèvent. Pas de cris : règle « aucune voix ».

## Fichiers
- Blender : `outils/batailles-coq-blender/` (`coqs.py`, `rond.py`, `anatomie_coqs.py`, `tout.sh`, `blend/`). `coqs.py` se sert de l'atelier de la basse-cour sans le modifier.
- Sons : ceux de `jeux/basse-cour-labo/sons/`. Aucun son nouveau.
- Page seule : `node outils/artefact-partie.cjs batailles <dossier>`.
- Adresse : `?graine=`, `?autour=`, `?moment=toiser|tourner|assaut|bec|pause|fin`, `?vue=rond|coqs|sable|gradins|jockey|entree`, `?qualite=0|1|2`, `?pause=1`.
- Tests : `tests/kwfx-batailles-coq.test.cjs`, `tests/batailles-coq-labo-browser.cjs`, `tests/directeur-batailles-browser.py`.

## Limites
Mesuré dans Chromium (rendu logiciel) seulement : fluidité non mesurée sur un vrai appareil, sons non écoutés, non testé sur iPhone ni iPad. Bataille resserrée à deux minutes environ, contre plus d'une heure parfois. Les jockeys ne portent pas leur coq dans les bras. Les ailes des deux coqs peuvent s'effleurer en l'air. Le lieu et les gens sont inventés. Non Stable.
