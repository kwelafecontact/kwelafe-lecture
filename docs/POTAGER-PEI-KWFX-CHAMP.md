# Mon potager péi : les nouveautés de KwFX Champ (14 décembre 2026)

Statut : non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad.

## Ce qui est ajouté
- Calendrier réunionnais : saison chaude et humide de novembre à avril, fraîche et sèche de mai à octobre. Hors saison, la plante pousse plus lentement (jamais de punition). Le niveau 1 tombe en juin, puis un mois par niveau.
- Rotation des cultures : même légume deux fois de suite, la terre se fatigue (pousse plus lente, terre plus claire). Une autre famille la repose. Historique de 4 cycles par parcelle.
- Sécheresse certains niveaux de saison sèche : la terre sèche vite, le paillage aide.
- Outil Loupe (dès le niveau 3) : fiche de la plante avec durées et famille, chaque donnée est marquée « source » ou « repère à valider ».
- Question du jardinier (pastille « ? » après la première récolte) : 44 questions tirées de KwFX Champ (rotation, sol, altitude, gel, cyclone, sécheresse, ravine), sans note ni minuteur, jeu en pause pendant la question.
- 150 niveaux : deux chapitres ajoutés, « Les saisons du jardin » et « Gardien du jardin péi ».
- KwFX Gardiens (fiche, gestes comptés, bilan) et KwFX Perf (pas fixe) branchés. Chaque geste juste et chaque récolte envoient un événement à KwFX.

## Sources et limites
DAAF, Cirad, Météo-France, KwFX Champ v4.5 à v4.9 (Studio). Les « repères » sont à faire valider avant usage scolaire.

## Tests
- `tests/potager-reel.test.ts` (7), `tests/captures-potager-pei.cjs` (cartes, paysage et portrait), `tests/potager-pei-robot.cjs` (partie jouée avec de vrais touchers), `tests/iakwfx-potager-pei.cjs` (Maître de jeu).
- Maître de jeu : 100/100 en paysage, 98 à 99/100 en portrait (rapports `certification/iakwfx-potager-pei-*.txt`).

# Les vraies plantes du Directeur d'effets (23 décembre 2026)
- Les dix cultures sont celles du labo « Potager péi » (modèles Blender), photographiées à huit âges, plus une image de chaque légume cueilli : `public/jeux/potager/` (20 images, 1,4 Mo), affichées par `lib/jeux/commun/potager-photos.ts`. Fabriquées par `outils/plantes-jeux/` dans `kwelafe-game-studio`, jamais retouchées à la main. Si une image manque, l'ancien dessin revient.
- La carotte n'est pas une plante du labo : ses fanes ont été modelées pour ce jeu, sa racine vient de la Réserve péi. Le « chou » devient « chou de Chine », la brède du labo.
- La récolte ne tranche plus le légume en deux : il sort de terre entier et saute au panier (plus de jus ni de son de coupe). Les confettis de la vente sont remplacés par quelques étoiles.
- Le ciel monte jusqu'en haut de l'écran en paysage (une bande verte de 64 points restait visible).
- Test : `node tests/banc-coulee/construire.cjs && node tests/captures-potager-plantes.cjs`. Chromium, rendu logiciel seulement, non testé sur iPhone ni iPad.

# Les vrais animaux et le décor (23 décembre 2026)
- Merle Maurice, abeille, coccinelle, trois papillons, ver, pucerons, cocotiers, bananiers, pied de letchi et kaz : images tirées des modèles du Directeur (`public/jeux/potager/vivant/`, 13 fichiers, 0,9 Mo), fabriquées par `outils/plantes-jeux/animer.cjs` dans `kwelafe-game-studio`. Le ver et les pucerons ont été modelés dans Blender pour ce jeu.
- Erreur corrigée : le jeu montrait un martin triste sous le nom de merle de Maurice. Le vrai (bulbul orphée, *Pycnonotus jocosus*) a une huppe noire et une joue rouge ; dessin et fiche du carnet refaits. Source : note de la préfecture de La Réunion, 30 août 2022 (arrivé en 1972).
- Le décor est réduit une fois à sa taille d'écran puis réutilisé ; la nuit le teinte, le vent le penche. Même coût et même note du Maître de jeu avec et sans ces images (95 à 100 d'un essai à l'autre, Chromium).
- Si une image manque, l'ancien dessin revient. Les outils, l'épouvantail et le filet ont suivi (voir plus bas).
- Test : `node tests/captures-potager-vivants.cjs`.

# La vraie terre et les vraies herbes (23 décembre 2026)
- Terre dure et craquelée, terre fine en mottes, trou, tas, terre tassée sur la graine, paille, planches du cadre et quatre mauvaises herbes sont modelés et photographiés dans Blender (`outils/plantes-jeux/terre.py` de `kwelafe-game-studio`, huit images, 0,5 Mo, `public/jeux/potager/terre/`), affichés par `lib/jeux/commun/potager-terre.ts`. Si une image manque, l'ancien dessin revient.
- Herbes : gros chiendent (*Eleusine indica*), oumine (*Cyperus rotundus*), piquant (*Bidens pilosa*), herbe à bouc (*Ageratum conyzoides*). Deux espèces dominent dans chaque parcelle ; arrachée, l'herbe sort entière avec ses racines. *Bidens pilosa* et *Ageratum conyzoides* sont dans la clé des adventices de La Réunion du Cirad (2023) ; les noms péi du chiendent, de l'oumine et du piquant, les tailles et la couleur de la terre sont des repères à faire valider.
- Une parcelle d'herbes est redessinée une image sur cinq, ou tout de suite quand on y touche. Mesuré dans Chromium (rendu logiciel, niveau 60, toutes les herbes) : 40 à 58 ms par image en paysage selon l'essai contre 61 avec l'ancien dessin, 17 à 20 contre 35 en portrait.
- Règles du jeu et gestes inchangés. Test : `node tests/captures-potager-terre.cjs`. Non testé sur iPhone ni iPad.

# Le vrai paysage du fond (23 décembre 2026)
- Montagnes : le relief réel de l'île (carte 3D des labos, maille de 36 m) vu depuis l'Entre-Deux (21,243° S, 55,4745° E) vers le nord-nord-ouest, éclairé et photographié dans Blender. Grain de la forêt et couleurs ajoutés (palettes de KwFX Paysages, repères).
- Kour en herbe, chemin de terre, galets, deux carreaux de cannes et trois nuages : modelés dans Blender, inventés. `outils/plantes-jeux/paysage.py` de `kwelafe-game-studio`, cinq images, 0,5 Mo, `public/jeux/potager/fond/`, affichées par `lib/jeux/commun/potager-fond.ts` (repli sur l'ancien dessin).
- Le ciel et le soleil sont des dégradés calculés selon l'heure, la nuit et les nuages ; les rayons dessinés du soleil sont retirés. Montagnes et kour sont assemblées et teintées une fois, puis réutilisées tant que la lumière ne change pas.
- Le jeu n'affiche pas le nom du lieu. Temps de dessin comparable à l'ancien fond (Chromium, rendu logiciel). Test : `node tests/captures-potager-fond.cjs` (quatre formats, matin, soir, nuit, couvert). Non testé sur iPhone ni iPad.

# Les outils, l'épouvantail, le filet et le crédit (23 décembre 2026)
- Douze outils de bouton, épouvantail, filet sur arceaux de bambou, graines et jeune pousse modelés dans Blender (`outils/plantes-jeux/outils.py` de `kwelafe-game-studio`) ; le panier vient de l'atelier de la vanille, le paille-en-queue du Bestiaire. Six images, 0,2 Mo, `public/jeux/potager/outils/`, affichées par `lib/jeux/commun/potager-outils.ts` (repli sur l'ancien dessin). Formes et couleurs : repères.
- Sur un bouton étroit et haut (téléphone debout), l'image passe au-dessus du nom : « Épouvantail » et « Reboucher » s'écrivent plus grand.
- Crédit du relief affiché en petit sous les règles, avant de jouer (`credits` dans `DefJeu`, rendu par `CadreJeu`, utilisable par tout jeu). Terrain Tiles demande de citer ses fournisseurs ; à relire par un juriste avant une vente. Toutes les autres images du jeu sont fabriquées pour Kwélafé.
- Restent dessinés par le code, à dessein : signes d'interface (main d'aide, jauge d'eau, cœurs des plantes amies, étoiles), gouttes, mottes qui volent, feuilles du tri avant la vente.
- Test : `node tests/captures-potager-outils.cjs`. Non testé sur iPhone ni iPad.
