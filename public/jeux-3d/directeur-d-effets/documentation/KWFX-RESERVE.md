# KwFX Réserve : les mêmes fruits, légumes et animaux partout (23 décembre 2026)

Demande de KWélafé : retirer des labos les objets dessinés par le code (« vectoriels ») et mettre à leur place ceux du Directeur d'effets, pour que tous les labos, puis les jeux, montrent les mêmes.

## Ce que c'est
- `jeux/commun/reserve/` : un fichier par pièce et `catalogue.js` (nom, taille réelle, couleurs de maturité, labo d'origine). Fabriqué, ne pas modifier à la main.
- `kwelafe-fx-reserve.js` (`KwFX_RESERVE` 1.0, option `reserve` du Cœur) : `creer`, `piece`, `animal`, `habiller`, `disposer`.
- `outils/reserve/pieces.cjs` : la liste. `outils/reserve/fabriquer.cjs` : la recopie depuis les modèles du Directeur (`--verifier` dit si un modèle a changé).
- `outils/reserve/compagnons.py` : ce qui n'existait dans aucun labo, fait dans Blender (`brut/compagnons.blend` gardé) : bibasse, cacao, raisin, coco ouvert, citron tranché, carotte, chou, haricot, lentille, pois, orge, riz, houblon, ylang, thé, feuilles à tisane, liane de chouchou, porc, boucané, zourit coupé, saucisse, petits dés.
- La poule est celle de la Basse-cour (`jeux/basse-cour-labo/modeles/poule-rousse.glb`), la seule du Studio : `outils/reserve/gestes.cjs` joue le calcul de `KwFX_BASSE_COUR` une fois, sans image, et range le résultat en gestes (debout, marche à 0,35 m/s, trotte à 0,65 m/s, picorer, gratter).

## Où c'est branché
| Page | Ce qui a changé |
|---|---|
| Carte 3D, Simulation (`promenade.html`) | paille-en-queue, pétrel, baleine ; en plus dans la Simulation : merle Maurice, zoizo la vierge, tec-tec, papillons, tangue |
| Labos Kaz, Caméra, Vitre, Ombres (réglage), Potager (kaz au fond), visite Kaz et jardin | paille-en-queue, papillons, poules |
| Labos péi, 18 ateliers de l'ancien moteur | fruits, légumes, graines, feuilles, poisson, zourit, viande (`labo3d-vivres.js` dit quoi et où) |
| Atelier Fruits et légumes | les 41 modèles 3D, entiers et coupés en deux |

## Ajouter une pièce
1. La modeler dans Blender pour le Directeur (Potager, Bestiaire) ou dans `compagnons.py`.
2. Une ligne dans `pieces.cjs`, puis `KW_NPM=<node_modules> node outils/reserve/fabriquer.cjs <id>`.
3. `node tests/kwfx-reserve.test.cjs`.

## Ce qui n'est pas fait
- Le théier, la vigne, le cacaoyer et l'ylang ont un seul âge et ne poussent pas : ce sont des plantes de décor (version 1.6).
- L'ancien modèle des kaz (`?blender=0`) et la maquette 2D ne sont pas touchés.
- Les points blancs du labo de performance (600 oiseaux) : c'est une mesure, pas un décor.
- Les plats cuisinés (bouchons, samoussas, bonbons piments, gâteaux) restent des formes calculées.
- Les jeux : aucun n'est branché.

## Limites
Tailles des compagnons en repères ; mesures de la poule : voir `KWFX-BASSE-COUR.md`, à faire relire. Graines montrées un peu plus grosses que nature (écrit dans `labo3d-vivres.js`). Mesuré dans Chromium (rendu logiciel) seulement, fluidité non mesurée, non testé sur iPhone ni iPad.

## Version 1.1 : une seule poule (23 décembre 2026)
La poule faite d'abord pour la réserve est retirée ; `poule-rousse` la remplace partout. `S.marcher(v)` choisit le geste et sa cadence d'après la vitesse : le pied posé ne glisse pas (moins d'un millimètre, mesuré sur les gestes). `habiller(racine, { promener: true })` promène les poules autour de leur place ; `{ reduite: true }` garde l'échelle d'une kaz rapetissée. Dans les gestes sur place, le cou suit un arc de la longueur exacte des os : la courbe du calcul en direct peut changer de forme d'une image à l'autre, ce qui se verrait entre deux images enregistrées. Le bec touche le grain à 0,2 mm près dans le calcul.
Dans la réserve, la poule n'a ni reflet de plumes ni chair translucide.

## Version 1.2 : les 18 derniers fruits et légumes de l'atelier (23 décembre 2026)
Onze viennent du Potager péi (avocat, carambole, concombre péi, corossol, fraise, fruit à pain, jaque, longani, mandarine, pitaya, tamarin). Sept n'existaient nulle part et sont faits dans Blender par `outils/reserve/fruits.py` (`brut/fruits.blend` gardé) : chou, jujube, orange, pamplemousse, pêche, poivron, radis. Leur peau est peinte par le calcul dans une image (couleur et relief) ; les photos de l'atelier ont été regardées, aucune n'est copiée. Tailles et couleurs en repères, à faire relire. Le radis n'avait pas de photo de référence dans l'atelier : modelé d'après sa forme courante.

## Version 1.3 : l'intérieur des 41 fruits et légumes (23 décembre 2026)
`R.coupe('avocat')` (module 1.2) rend le même fruit ouvert en deux : `trancher()` coupe sa vraie peau par un plan, puis on pose sa face, un fichier `<id>-dedans.glb` (chair, graines, noyau et creux en relief). Outils : `outils/reserve/dedans/` (`contours.py` prend le contour sur le vrai modèle, `peindre.py` a une recette par fruit, en millimètres, `blender.py` fabrique les objets et garde `brut/dedans.blend`, `ranger.cjs` écrit `dedans` dans le catalogue). Tout refaire : `KW_NPM=<node_modules> sh outils/reserve/dedans/faire.sh <dossier de travail>` ; `fabriquer.cjs --verifier` dit quand un fruit a changé depuis son intérieur.
Les fruits allongés ou debout s'ouvrent en long, les agrumes, la tomate, l'oignon, l'ail, la carambole, la grenadelle et le songe en travers ; la banane est une seule banane de la main. Les photos de fruits coupés de l'atelier ont été regardées (24), aucune n'est copiée ; les 17 autres sont faits sans photo de leur intérieur. Épaisseurs, taille et nombre des graines sont des repères. La goyave a la chair blanche et le pitaya la chair rose, comme sur les photos : d'autres variétés existent.
Dans l'atelier, le bouton « Gouttes » marche de nouveau sur les vrais modèles. Aucun jeu branché : l'effet « coupe de fruits » reste interdit dans les jeux.

## Version 1.4 : les arbres, les buissons et le jardin des kaz (23 décembre 2026)
Module 1.3. Les plantes du décor sont maintenant celles du labo Plante 3D, des fleurs et du Potager péi, cueillies à un âge donné puis allégées (`outils/reserve/plantes/`, outils de cuisson de `outils/papang-aujourdhui/flore/`) : les modèles des labos ne sont pas modifiés.
- `R.plante(id)` : une plante de près (deux finesses). `.objet({ echelle, loin })` ou `.rang(places)`.
- `R.foret(capacite, { fog })` : des milliers de plantes au loin, en photos de la vraie plante prises sous huit côtés et deux hauteurs. `.poser([[x, y, z, id, taille, tour, teinte]])`.
- `R.jardiner(racine)` : un noeud vide `plante_<id>_<n>` ou `rang_<id>` dans un modèle Blender dit où pousse une plante ; `habiller` l'appelle seul. Les anciennes boules restent dans le modèle, cachées, en secours si la réserve manque.

Où c'est branché : jardin des dix kaz (labos Kaz, Nuit, Caméra, Vitre, Ombres, Potager, visite Kaz et jardin), végétation de `simulation-ile/promenade.html` (les flamboyants ne fleurissent que de décembre à février), fonds et sujets des ateliers tisane, curcuma, jus, goyavier, bibasse, ylang et coupe de l'île (`flore`). La visite Kaz et jardin prend aussi son merle péi dans la réserve ; ses quatre copies d'anciens modèles sont supprimées.

Tout refaire : servir le dépôt (`python3 -m http.server 8123`), puis `lancer.py cuire <travail>`, `alleger_potager.py`, `lancer.py assembler <travail>`, `ranger.cjs`, `photos.py`, `node outils/reserve/catalogue.cjs`. Toujours toutes les plantes ensemble : elles partagent la même image de feuilles.

Limites : l'âge et la taille de chaque plante du décor sont choisis pour l'image ; les photos au loin ne bougent pas au vent ; fluidité non mesurée.

**Place dans l'artefact du Directeur, sans perte** : `outils/scripts-paquet.cjs` compresse les gros scripts ordinaires, qui se rendent eux-mêmes à l'octet près ; les espaces en début de ligne de Three.js partent ; le labo TSL lit `decor.glb` au lieu de son double en texte. Le paquet passe de 262,6 à 259,0 Mo.

## Version 1.5 : la fumée des cheminées et la varangue du soir (23 décembre 2026)
Module 1.4. `R.fumee({ haut, large, n, penche, opacite, duree })` rend une vraie fumée de cuisine à bois : quarante bouffées de bruit qui montent, s'élargissent et penchent avec le vent, en un seul dessin (technique de `KwFX_BOUCAN`). `maj(dt)` accorde sa clarté aux lumières de la scène : claire le jour, chaude au crépuscule, bleue et discrète la nuit. `habiller` la pose seul à la sortie de la cheminée (3,33 m, `kaz_jardin.py`) à la place des boules grises `anim_fumee_0..5`, qui restent invisibles pour répondre au toucher et ne font plus d'ombre ; `{ fumee: false }` la retire (labo Caméra, où elle passerait devant l'objectif).
Branché par `habiller` : labo Kaz, labos Vitre, Ombres (réglage) et Potager, visites Kaz et jardin et Varangue du soir. La Varangue du soir (site seulement, `public/jeux-3d/kaz-varangue`) prend la même kaz que Kaz et jardin et les fleurs de la réserve.
Limites : la fumée ne fait pas d'ombre au sol et ne contourne pas le toit ; vent, hauteur et couleur sont des repères à l'oeil ; fluidité non mesurée.

## Version 1.6 : théier, vigne, cacaoyer et ylang (23 décembre 2026)
Quatre plantes entières qu'aucun labo n'avait, faites dans Blender à leur taille réelle : `R.plante('theier')` (taillé en table, 1 m), `'vigne'` (un pied palissé tous les 1,32 m, piquet et fils compris, les rangs se suivent sans tourner les pieds), `'cacaoyer'` (2,7 m, cabosses sur le tronc et les grosses branches), `'ylang'` (étêté, 3,2 m, branches qui retombent, feuilles sur deux rangs). Le module ne change pas.
Branché au fond des ateliers du thé, du vin, du chocolat et de l'ylang (`FOND` dans `labo3d-atelier.js`) : plus de boules vertes ni de manguiers à la place des ylangs.
Refaire : `python3 outils/reserve/plantes/arbres_ateliers.py <travail>` (garde `blend/arbres-ateliers.blend`), puis `ranger_ateliers.cjs <travail>`. À relancer après `ranger.cjs`, qui refait l'image commune des feuilles.
Limites : formes regardées sur des photos libres (`references_ateliers.json`), jamais copiées ; ressemblance jugée à l'œil ; hauteurs, nombre de fruits et taille de l'ylang en repères, sans photo d'une plantation de l'île ; pas de photo lointaine pour `R.foret` ; fluidité non mesurée.

## Version 1.7 : les bêtes de « Ma fèrm péi » (23 décembre 2026)
Premier jeu branché. La réserve gagne `canard-barbarie`, `chevre` et `vache` (modèles de la Basse-cour, `kanar-male`, `cabri-chevre`, `vache-holstein`). `outils/reserve/gestes.cjs` enregistre maintenant aussi les bêtes à sabots : la durée d'une foulée se lit dans la phase jouée (la formule est trop longue quand une patte presse le pas), puis la boucle est refermée sur la dernière demi-foulée. Raccord mesuré : moins de 0,1 degré.
Dans le jeu (`jeux/ma-ferm-pei/betes.js`) : gabarit de chaque bête mesuré sur le modèle en mouvement, chemin vérifié avant de partir (tout droit ou avec un détour), aucune bête dans une autre, dans la case ou dans la clôture, pied posé qui ne glisse pas. Enclos agrandi de 2,3 unités. Volailles montrées environ deux fois plus grosses que nature pour rester faciles à toucher, vache un peu réduite. Si la réserve ne se charge pas, les anciens dessins servent de repli.
Limites : à huit bêtes, une bête serrée peut rester longtemps au même endroit ; pas de sons ajoutés. Pas fait : les douze cultures et les icônes du jeu, les autres jeux. Test : `tests/ma-ferm-pei-betes-browser.cjs`. Mesuré dans Chromium (rendu logiciel) seulement, fluidité non mesurée, non testé sur iPhone/iPad.

## Version 1.8 : les 12 cultures de Ma fèrm péi (23 décembre 2026)
Module non modifié. Maïs, tomate, chouchou, patate, bringelle, canne, ananas, géranium, vanille, letchi, café et mangue sont les modèles Blender du Potager, des plantes vivantes et de `epices.blend`, photographiés sous l'angle de la caméra du jeu (53 degrés) à trois âges. `jeux/ma-ferm-pei/cultures.js` pose chaque pied à sa place : une image (`img/cultures.webp`, 1 Mo), un seul dessin pour tout le champ, lumière du jour et de la nuit, ombre, vent. `img/recoltes.webp` donne les icônes des graines, du sac et des bulles.
Refaire : `epices.py` (avec `KW_AGES` et `KW_PENTE`), `photographier-ma-ferm.cjs`, puis `ranger-ma-ferm.cjs` (dans `outils/plantes-jeux/`, réglages dans `ma-ferm.cjs`).
Arbres proches (letchi, manguier, vacoa) et étal du marché : réserve commune. Bêtes : le contact est exact sur toute la longueur du corps, et une bête coincée recule au lieu de rester bloquée.
`?photos=0` rend les anciennes plantes, qui servent aussi si une image manque.
Limites : les fruits mûrs ajoutés sur les plantes sont grossis pour se voir ; arbres et tonnelle réduits, jeunes pousses agrandies ; les photos ne valent que pour l'angle de cette caméra (elle ne tourne qu'à l'écran titre) ; une bête qui recule marche les pattes dans le sens de l'avant ; collines, cocotiers, fleurs du décor et produits de l'atelier restent les anciens modèles ; fluidité non mesurée.
Test : `tests/ma-ferm-pei-cultures-browser.cjs`.

## Version 1.9 : les arbres, Papang et les produits de Ma fèrm péi (24 décembre 2026)
Module non modifié. Cocotiers, tamarins, manguiers et vacoas des collines, bougainvilliers : plantes vivantes du labo Plante 3D, photographiées sous l'angle de la caméra du jeu (`ma-ferm-arbres.cjs`, `photographier-ma-ferm-arbres.cjs` ; option `net` de `studio.html` : sans feuilles tombées). Flamboyant en fleur : `arbres.py`. Le jeu les pose avec la classe des cultures (`Champ`, `planter`), un seul dessin pour 77 arbres. Papang, l'assistant, est le paille-en-queue de la réserve (battement, vol plané, freinage), et son portrait est une photo du même modèle. Onze produits faits dans Blender (`produits.py`, `produits.blend`), l'arrosoir vient de `outils.py`.
Refaire : `produits.py <travail>/produits`, `outils.py <travail>/produits arrosoir`, `ranger-ma-ferm.cjs <travail>` ; pour les arbres, `arbres.py <travail>` puis `photographier-ma-ferm-arbres.cjs <travail>`.
`arbres3d-data.js` n'est plus lu que si une image manque ou avec `?photos=0`. Triangles dessinés : 469 000 au lieu de 824 000 (même vue, Chromium).
Limites : produits modelés sans notice ni recette réunionnaise précise (formes en repères) ; Papang est montré plus grand que nature ; restent dessinés par le code : la friche, les hibiscus, ixoras, lauriers-roses, ambavilles et pervenches, l'eau et les bâtiments autres que la kaz. Fluidité non mesurée sur appareil, non testé sur iPhone/iPad.

## Version 1.10 : tout un paysage où rien ne se traverse (24 décembre 2026)
Module 1.5. `R.paysage(o)` plante un pays sans fin autour de la caméra : modèles de la réserve de près (deux finesses), photos des mêmes plantes au loin (`jeux/commun/arbres-loin/reserve/`, `node outils/plantes-loin/cuire-reserve.cjs`, à relancer quand une plante de la réserve change). Branché dans le mode Paysage du labo Plante 3D, à la place des plantes du module `flore3d` (`?flore3d=1` garde l'ancien paysage, que des jeux utilisent encore).
- Place : `carrure()` mesure la largeur de chaque plante tous les 25 cm de haut, en suivant les bords des triangles ; deux plantes ne se touchent jamais à la même hauteur (30 cm de vide). Même graine, même pays, quel que soit le chemin. `libre(x, z)` garde un sentier dégagé ; `N.pieds()` évite l'herbe dans les troncs.
- Corrigé dans `R.plante`, donc aussi dans les jardins des kaz : le manguier commençait 39 cm au-dessus du sol et le letchi 26 cm, des palmes passaient dessous, et la version légère du bananier et du palmiste rouge n'avait plus de feuilles (la belle la remplace).
- Corrigé dans `KwFX_PLANTES_LOIN` : photographier deux plantes de même matière à la suite gardait les réglages de la première.
- `R.clarte(v)` éclaircit le feuillage pour une scène étalonnée plus sombre.

Mesuré sur les vrais triangles (`tests/contacts-paysage-browser.cjs`, trois graines, neuf endroits) : couples de plantes qui se traversent, 38 avant, 0 après ; aucune touffe d'herbe dans un tronc ; la caméra ne traverse aucun arbre. Limites : les feuilles d'une même plante allégée se croisent encore, ce sont des bouquets cuits ; mesuré sans vent ; cinq espèces ; fluidité non mesurée sur appareil, non testé sur iPhone/iPad.

## Version 1.11 : les bâtiments, la mare, les fleurs et la friche de Ma fèrm péi (24 décembre 2026)
Module non modifié. Étable, boutique, étal, atelier et grenier sont les bâtiments du village de Fèrm Péi (`batiments.py`), cette fois en vrai 3D dans un seul fichier, `jeux/ma-ferm-pei/modeles/ferme.glb` (0,8 Mo), avec les galets, les nénuphars et le ponton (`outils/plantes-jeux/ma-ferm-decor.py`, `.blend` gardé). `decor.js` les pose et réunit ce qui partage une texture ; les fruits de l'étal restent ceux de la réserve. La mare et son ruisseau sont une seule eau, plus sombre au fond, qui coule vers la mer.
Hortensias, roses Édouard, oiseaux de paradis, montbrétias, ambavilles, agapanthes, songes, arums et les quatre herbes à défricher (`herbes.blend`) sont photographiés avec les arbres (`ma-ferm-arbres.cjs` ; `studio.html` gagne `Studio.fleur` et l'option `enPlace`). Hibiscus, ixora, laurier-rose et pervenche, que le Directeur n'a pas, sont remplacés.
Mesuré dans Chromium, même vue : 258 000 triangles et 83 dessins, au lieu de 482 000 et 326.
Refaire : `ma-ferm-decor.py <travail>`, puis `photographier-ma-ferm-arbres.cjs <travail>`. `?photos=0`, ou un fichier absent, rend l'ancien décor.
Limites : tailles des bâtiments réduites et couleurs en repères ; plantes montrées à la taille du jeu ; restent dessinés par le code : clôtures, lampadaires, chemins, montagnes, voilier. Le test des bêtes tire ses poses au hasard : une fois sur quatre après la reprise de `main`, un pied de vache est passé à 0,026 sous le sol pour une tolérance de 0,025 (bêtes non modifiées, tolérance laissée). Fluidité non mesurée sur appareil, non testé sur iPhone/iPad. Test : `tests/ma-ferm-pei-cultures-browser.cjs`.

## Version 1.12 : coq, pigeon, chat et chiens (29 décembre 2026)

Cinq animaux de plus pour Papang : `coq`, `pigeon`, `chat`, `chien-fauve`, `chien-noir`. Le pigeon garde son geste de vol (`vole` dans `pieces.cjs`). Attention, le chat a son origine à mi-corps : poser le bas de sa peau sur le sol, mesuré pour chaque geste.
