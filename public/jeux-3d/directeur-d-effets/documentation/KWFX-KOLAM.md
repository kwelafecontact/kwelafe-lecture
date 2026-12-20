# KwFX Kolam v1.0 « Lapoud » (16 décembre 2026)

Module `jeux/paille-en-queue/lib/commun/kwelafe-fx-kolam.js` (`KwFX_KOLAM`), option du Cœur (`data-kw-options="kolam"`), inscrit dans la mémoire d'iakwfx.

## Ce que c'est
Du dessin de poudre colorée au sol, à la façon des kolams et des rangolis : pétales pointus en couches (grands pétales bordés de rouge à pois blancs, petits pétales entre eux, couronne arc-en-ciel), feuilles nervurées, fleur centrale, petites lampes. Canvas 2D, aucune image ; le grain de la poudre est un bruit généré une fois.

- `KwFX_KOLAM.creer({ taille, petales, graine, palette })` puis `.dessiner(ctx, croissance)` (0 à 1).
- `KwFX_KOLAM.floraison(canvas, { duree, fin, ... })` : le dessin se pose du centre vers le bord (`demarrer`, `arreter`, `fini`).
- `KwFX_KOLAM.coloriage(canvas, { petales, graine, palette, progres, fin })` : **on verse la poudre**. Les parties du kolam (pétales, feuilles, centre) sont en pointillé avec leur couleur en fantôme ; on choisit une couleur (`choisir(i)`, `couleurs`) puis on glisse le doigt : la poudre se répand depuis le point touché et remplit la partie. Quand toutes les parties ont la bonne couleur, les détails (pois, nervures, lampes) apparaissent et `fin` est appelé. `prochain()` donne la prochaine partie à remplir (pour les robots de test).
- `KwFX_KOLAM.regions(opts)` : les parties remplissables, en données pures.
- `KwFX_KOLAM.plan(opts)` : la liste des couches en données pures (testable sans écran).
- Quatre palettes : `fete`, `soleil`, `lagon`, `letchi`. Même graine, même dessin.

## Où c'est branché
- Labo `jeux/kwfx-kolam-labo/` et section « Kolam » du Directeur d'effets (`directeur-v1/` et `KwFX/legacy/kwfx-studio/`).
- Jeu Kolam péi (`jeux/kolam-pei/`, source `outils/tapis-mendiant-serie/jeux/11.js`) : une fois le kolam tracé, le joueur choisit une couleur et verse la poudre dans chaque partie du dessin (26 à 40 parties selon le niveau) ; le bilan s'ouvre quand tout est rempli. Palette et nombre de pétales dépendent du niveau.

## Limites et niveau de preuve
- L'apparence suit **deux photos de rangoli** fournies par KWélafé. Les proportions sont un repère : ce n'est ni un motif traditionnel précis ni une copie d'une œuvre.
- Le lien du kolam avec la communauté tamoule de La Réunion reste **à faire valider** (texte du jeu).
- Le dessin à remplir est un décor propre à chaque niveau : il ne reprend pas le tracé du joueur. Une couleur différente de la couleur fantôme est acceptée en cours de route mais ne compte pas : la partie reste à refaire. Pas de minuteur ni de pénalité.
- Mesuré dans Chromium (rendu logiciel) seulement. Non testé sur iPhone/iPad. Non Stable, aucun déploiement certifié.

Tests : `tests/kwfx-kolam.test.cjs`, `tests/kwfx-kolam-labo-browser.cjs`, `tests/tapis-mendiant-serie-browser.cjs kolam-pei`.
