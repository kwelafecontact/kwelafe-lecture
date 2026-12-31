# KwFX Horizon 1.1 : la vraie ville jusqu'à l'horizon, avec ses ombres

Demande de KWélafé (30 décembre 2026) : une méthode pour embellir le vol de Papang, avec de vraies ombres, sans alourdir la mémoire, et que les bâtiments vus au loin soient ceux que l'on verra de près.

Module `jeux/paille-en-queue/lib/commun/kwelafe-fx-horizon.js` (`KwFX_HORIZON`, option `horizon` du Cœur), copie exacte dans `jeux/papang-aujourdhui/lib/`. Branchement : `jeux/papang-aujourdhui/horizon.js`. Données : `jeux/papang-aujourdhui/donnees/horizon/` (4,5 Mo pour douze villes).

## La méthode

1. **Les mêmes bâtiments.** `outils/papang-aujourdhui/horizon.cjs` lit les données de la version détaillée (`bati.png`, `bati-ign.png`, `toits.png`, `couleurs.json`) et la fonction `decrire` de `ville.js`, et en tire une fiche de 24 octets : place, hauteur, sens, forme du toit, couleur du mur et du toit. Un bâtiment en L devient deux à quatre rectangles. Une seule petite forme de 30 sommets est dessinée pour tous. La fiche s'efface quand le bâtiment détaillé est posé, au même endroit.
2. **L'ombre gardée.** Une carte d'ombres couvre 900 m (téléphone), 1,35 km (tablette) ou 1,75 km (ordinateur) autour d'un point devant l'oiseau. Elle n'est refaite que si l'on a avancé d'un cinquième de sa largeur, si le soleil ou le décor a changé, quelques morceaux par image, dans une seconde carte, puis échangée.
3. **L'ombre imprimée.** Au-delà, chaque bâtiment pose au sol l'hexagone de son ombre (pas sur téléphone).
4. **Les nuages.** Leur ombre glisse sur la ville et sur les pentes, calculée sans image.
5. **La lumière en vol.** Soleil un peu plus franc, ombre plus sombre et légèrement bleutée ; au sol, presque rien ne change.

Au-dessus de 240 m, l'ancienne carte d'ombres fine n'est plus redessinée, et sa mémoire est rendue au-dessus de 300 m.

## Les arbres jusqu'à l'horizon (31 décembre 2026)

Demande de KWélafé : les montrer plus loin, ils s'arrêtaient entre 1 et 2,6 km. Ce sont les mêmes arbres (relevé laser de l'IGN, `arbres.png`), aux mêmes places et avec les mêmes photos (`flore-loin.webp`) que de près. Chacun tient dans 16 octets au lieu de 48 ; ils sont rangés du plus grand au plus petit et ne se dessinent que s'ils font plus d'un point à l'écran environ. Les tuiles se préparent une par une, 1,2 à 2,5 millièmes de seconde par image. Les anciens lots, plus lourds, ne servent plus qu'à moins de 450 à 600 m.

| Même vue, 350 m au-dessus de Saint-Denis | Avant | Après |
|---|---|---|
| Arbres au-delà des plus proches, ordinateur | 26 613 (1,22 Mo) | 6 632 + 105 024 (0,30 + 2,5 Mo) |
| Arbres au-delà des plus proches, téléphone | 7 378 (0,34 Mo) | 2 185 + 20 829 (0,10 + 0,4 Mo) |

Passage d'un lot proche à la version lointaine, au même endroit : 0,02 à 0,23 sur 255 d'écart moyen. Code : `foret`, `semisDe` dans `jeux/papang-aujourdhui/flore.js`, `voirArbres` dans `horizon.js`. `?foret=0` rend les arbres d'avant.

## Le labo « La ville vue du ciel »

`jeux/horizon-labo/` (outil, pas un jeu ; `window.KwHorizonLabo`, `?pause=1`, `?ville=saint-denis|saint-pierre|saint-leu`), section `#horizon` du Directeur, famille « Villes et bâtiments » : on enlève et on remet bâtiments, arbres, ombres et nuages, on règle la hauteur et l'heure, on lit la mémoire. Il se sert des fichiers de Papang sans les copier ; `outils/directeur-paquet.cjs` les emporte dans `directeur-v1/`, sur le site et dans l'extension du PC (cela rend aussi au labo Aéronefs les fichiers qui lui manquaient dans ces copies). Dans l'artefact du Directeur, il est une porte vers l'application Studio.

## Corrigé au passage

- Beaucoup de toits et de murs détaillés ne recevaient jamais le soleil : leurs triangles tournent dans les deux sens et la matière à deux faces retournait la normale. C'est ce qui rendait les toits gris foncé.
- Les ravines à l'ombre, bleu nuit sur la photo aérienne, passaient pour des lacs : elles redeviennent vert sombre.
- La mer de Saint-Denis finissait en triangle d'écume grise vers Sainte-Suzanne : sa carte du fond va plus loin.

## Mesures (Chromium, rendu logiciel, même vue à 350 m)

| | Avant | Après |
|---|---|---|
| Bâtiments détaillés, tablette | 23,4 Mo | 12,2 Mo |
| Fiches de loin, tablette | 0 | 7,5 Mo |
| Toutes les formes, tablette | 434,6 Mo | 438,5 Mo |
| Carte d'ombres gardée | 0 | 5 Mo téléphone, 11 Mo tablette, 20 Mo ordinateur |
| Carte fine rendue au-dessus de 300 m (calculée d'après sa taille, non mesurée) | 0 | au moins 9, 16 et 64 Mo |
| Triangles, tablette | 4,29 millions | 4,60 millions |

Couleur moyenne d'un quartier, détaillé puis en fiches : écart de 0,3 à 1,3 sur 255.

## Règles

- Après un changement de `bati.png`, `toits.png`, `couleurs.json`, `decrire` ou d'une ville nouvelle : `node outils/papang-aujourdhui/horizon.cjs`. Un test échoue sinon.
- Toute matière éclairée de la ville passe par `air()` de `ville.js` : elle reçoit l'ombre toute seule.
- Un décor lointain se tire des mêmes données que le décor proche, jamais d'un dessin à part.
- Pour comparer : `?horizon=0` (image d'avant), `?horizon=ombres`, `?horizon=villes`, `?nuages=0`.

## Limites

- Fluidité non mesurée sur une vraie carte graphique ; non testé sur iPhone, iPad ni sur le PC de KWélafé.
- À basse altitude, l'ancienne carte d'ombres et la nouvelle sont en mémoire ensemble : 5 à 20 Mo de plus.
- Au-delà de 2,8 km (téléphone), 4,6 km (tablette) ou 7 km (ordinateur), et dans une ville pas encore ouverte, la forêt est celle de la photo aérienne. L'ombre des nuages ne suit pas les nuages dessinés dans le ciel et ne tombe pas sur la mer.
- Hors de la ville ouverte, un bâtiment est posé sur le relief de la carte de l'île (un point tous les 100 m). Cilaos garde ses propres modèles.
- Dans une page d'artefact, faute de place, seules les ombres sont présentes.

Tests : `tests/papang-horizon.test.cjs`, `python3 tests/papang-horizon-browser.py pc iphone`, `python3 tests/horizon-labo-browser.py pc iphone ipad`.

## Assise des maisons
Quand `assise.js` remonte une maison enterrée (`b.leve`, `b.pied`), la fiche lointaine prend la même hauteur. Une ville pas encore ouverte garde le sol de la carte de l'île.

## La ville restait vide au début de la partie (31 décembre 2026)
Signalé par KWélafé (« énormément de bâtiments ont disparu, dont la préfecture »). Aucun bâtiment n'était perdu dans les données. Les fiches de la ville se lisaient après le début de la partie, dans la file de `lib/octets.js`, derrière la gare, les stades et les routes, avec une attente d'une image par morceau ; une lecture ratée n'était jamais retentée. Mesuré dans Chromium (rendu logiciel, environ 2 images par seconde) : aucune fiche posée après 3 min 30 ; après correction, Saint-Denis est complète dès le premier relevé.
- `HZ.arrivee(x, z)` : les bâtiments de loin de la ville ouverte se posent pendant le chargement (25 s au plus, sinon la partie commence quand même).
- `paquetVite` (`lib/octets.js`, copie identique dans `jeux/voirie-labo/`) : lecture hors de la file, en un seul morceau.
- Une lecture ratée se retente après 2, 4, 8… 60 secondes.
Reste : depuis la page d'une autre ville, les monuments de Saint-Denis (préfecture, cathédrale…) sont des volumes simples tant qu'on n'a pas touché « Ouvrir Saint-Denis en détail ». Non testé sur iPhone, iPad ni sur le PC de KWélafé.
