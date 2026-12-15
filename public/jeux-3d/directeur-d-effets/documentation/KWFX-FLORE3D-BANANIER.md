# Studio des plantes 3D (flore3d) : acquis du labo botanique (10 décembre 2026)

Le bananier de `kwelafe-fx-flore3d.js` reprend les acquis de conception du Studio botanique (KwBotany, `musa.mjs` de la PR 237), adaptés à la boîte à outils de flore3d (tube, lame, boule) : aucun moteur modifié, même interface (`flore.creer('bananier', …)`).

Repris : pseudo-tronc évasé au collet, gaines sèches qui se décollent, rejets au pied, couronne de feuilles (jeunes dressées, vieilles retombantes), pétioles épais, nervure centrale pâle, nervures latérales ondulées, fentes de déchirure plus longues, feuilles sèches pendantes, régime à hampe courbée avec mains serrées de doigts anguleux relevés, bourgeon mâle (baba figue) et bractées qui se soulèvent.

Non repris : le générateur KwBotany reste séparé (modules ES, 100 espèces, fiches de savoirs). Les proportions viennent d'une estimation visuelle des photos de KWélafé, sans mesure. Régime simplifié, couleur unie par partie, pas de texture de gaine.
Test : `python3 tests/flore3d-bananier-browser.py` (Chromium, rendu logiciel). Non testé sur iPhone/iPad, FPS non mesuré. Non Stable.

## Performances du labo botanique reprises dans flore3d (10 décembre 2026, lot 2)
Décision de KWélafé : garder flore3d (« Plante 3D ») comme seul outil et y fusionner les performances du labo (`streaming.mjs`, `gpu.mjs`, `quality.mjs`).

Ajouts dans `kwelafe-fx-flore3d.js` (aucun moteur modifié, `foret` et `creer` inchangés) :
- `flore.paysage({ especes, echantillon, graine, profil })` : secteurs chargés autour de la caméra (profils `mobile` 128 m / 150 000 triangles et `bureau` 256 m / 600 000, `charges` par image), cache de secteurs borné, même graine = même paysage, instances regroupées par espèce, variante et niveau de détail, ombres seulement au niveau 0, plantes hors champ écartées. `pays.maj(camera)` renvoie les chiffres (secteurs, plantes, triangles par niveau, appels de dessin). Réglable : `rayon`, `maxSecteurs`, `maxTriangles`, `intervalle`.
- `KwFX_FLORE3D.lodPourDistance(d, precedent)` : 3 niveaux avec hystérésis (seuils 22 et 55 m du labo ; les retours à 18 et 50 m sont de mon choix).
- Plafond de triangles : les plantes les plus lointaines passent d'abord au niveau le plus simple, puis sont retirées si le plafond reste dépassé.
- `flore.audit(ids)` : triangles par niveau et comparaison au budget du labo (9 000 / 3 500 / 900 par plante).
- Niveaux de détail de fabrication (`reglagesLod`) : le niveau 1 limite la ramification et le feuillage, le niveau 2 réduit les arbres à un tronc et quelques branches (letchi 19 752 → 2 046 → 300 triangles).

Chiffres mesurés (Chromium, rendu logiciel, audit `flore.audit`) : letchi et manguier ne tiennent pas le budget du labo au niveau 0 (environ 20 000 triangles contre 9 000), vacoa 10 150 / 4 150 / 1 510 (hors budget), bananier dans le budget. Le niveau 2 est une silhouette très simple. Paysage dense de 702 plantes : 81 appels de dessin.
Non fait : pas de découpe par secteur au niveau GPU, pas de simplification automatique des maillages, FPS non mesuré, non testé sur iPhone/iPad. Le labo botanique n'est pas supprimé (section du Directeur d'effets inchangée). Test : `python3 tests/flore3d-paysage-browser.py`.

## Lot 3 : le flamboyant (10 décembre 2026)
Repris à partir de cinq photos de référence (arbres de La Réunion et d'ailleurs). Structure : pied évasé, tronc court, fourche basse en six branches maîtresses étalées, trois niveaux de ramification (le réseau de branches se voit sous le feuillage). Feuillage : nouvelle texture `finFlam` (feuilles bipennées plus fines, vert plus profond). Fleurs : nouvelle texture en couleurs `fleurFlam` (quatre pétales rouge orangé, un étendard crème et jaune tacheté de rouge, étamines longues, boutons), quatre cartes par ancre pour couvrir le dessus de la couronne. Gousses plus longues, plates et brunes. Capture : `tests/flore3d-flamboyant.png` (page `tests/flore3d-flamboyant.html`).
Limites : environ 83 000 triangles à la qualité maximale (au-dessus des budgets du labo, comme le letchi), les niveaux de détail réduisent ce nombre via `reglagesLod` ; fleurs en cartes et non en volumes ; rendu logiciel Chromium seulement, non testé sur iPhone/iPad ; non Stable.

## Onglet « Copier pour Claude » (10 décembre 2026)
`jeux/flore3d-labo/index.html` a deux onglets : « Voir » (inchangé) et « Copier pour Claude ». Le second fabrique un texte à coller dans Claude pour insérer des plantes dans un jeu : plantes cochées (nom, latin, hauteur, origine), mode (plantes une par une, forêt, paysage), graine, fleurs, fruits, nom du jeu, chemins des fichiers, code d'insertion et consignes Kwélafé. Bouton « Copier le texte » (repli : sélection manuelle si le navigateur refuse). Le cadre du Directeur d'effets reçoit `allow="clipboard-write"`. Aucun moteur modifié. Test : `python3 tests/flore3d-copier-browser.py`. Limites : le texte ne contient pas le code du module (118 Ko), seulement son chemin ; Claude doit avoir le dépôt sous la main. Non testé sur iPhone/iPad. Non Stable, aucun déploiement sur Studio.

## Le flamboyant de Plante 3D dans Paille-en-queue (10 décembre 2026)
`jeux/paille-en-queue/flore-3d.js` remplace les trois boules orange par le flamboyant de flore3d (fourche basse, couronne en parasol, fleurs rouges), toujours en instances (une instance par arbre, un `InstancedMesh` par partie : écorce, feuilles, fleurs). `vol.js` charge `kwelafe-fx-flore3d.js` (copie déjà dans `lib/commun/`), sans le moteur KwFX complet (`KwFX_FLORE3D.creer(null, …)`). Réglage allégé : `{ q: 0, ramification: 2 }`, environ 8 200 triangles par arbre (7 400 sur petit écran avec `finesse 0,8`) ; le niveau de détail 1 (1 900 triangles) laissait la couronne presque nue. Même hauteur que l'ancien flamboyant. Le vent de flore3d est mis à jour à chaque image. Les secteurs de KwFX Perf, la règle « où pousse quoi » et les cimes (collisions) sont inchangés.
Repli : `?flore3d=0`, ou module absent, remet l'ancien flamboyant. Test : `python3 tests/paille-flamboyant-browser.py` (flamboyants présents, source Plante 3D, repli, captures `jeux/paille-en-queue/apercu-flamboyant-*.jpg`).
Limites : un seul arbre (graine 7) répété, tourné et mis à l'échelle ; pas de niveaux de détail par distance (flore3d en a trois, ici un seul réglage) ; rendu logiciel Chromium seulement, FPS non mesuré, non testé sur iPhone/iPad. Les 404 de `kwfx-sons/*.mp3` dans ce test existaient avant. Non Stable, aucun déploiement.

## Lot 4 : le filao (10 décembre 2026)
Repris à partir de sept photos de référence (arbres du littoral de La Réunion et d'Australie). Tronc haut, penché et tordu, écorce sombre, racines de surface (qualité moyenne et haute), branches qui s'arquent puis retombent, assez clairsemées pour laisser voir le bois. Nouvelle texture `filaoPendant` : rameaux articulés très fins avec leurs nœuds, qui retombent en voile gris vert. Cônes bosselés en grappes (vert puis brun) et, avec `fleurs`, petits pompons rouge rose (fleurs femelles). Capture : `tests/flore3d-filao.png` (page `tests/flore3d-filao.html`).
Limites : environ 59 000 triangles à la qualité maximale (au-dessus des budgets du labo), réduits par les niveaux de détail ; rameaux en cartes texturées et non en volumes ; Chromium en rendu logiciel seulement, non testé sur iPhone/iPad ; non Stable.
