# La kaz habitée (30 décembre 2026)

**Réunie au labo « Kaz créoles » le 30 décembre 2026** (demande de KWélafé). Un seul labo : `jeux/kwfx-kaz-labo/index.html`. On choisit la kaz (dix modèles, couleurs), puis « Qui y habite ? » : personne (kaz à construire), gramoun, famille ou jeune. Le panneau du labo commande ; `jeux/kaz-vecue/index.html?integre=1` joue la kaz habitée dans un cadre, sans horloge à elle (`KV.tic()` appelé par le labo) : une seule scène dessine à la fois.

## Marcher librement (`marche.js`)
Pouce gauche pour avancer, pouce droit pour tourner la caméra, ZQSD, WASD ou flèches et souris sur ordinateur, « Voler » pour passer partout. Murs, cloisons, balustrade et meubles arrêtent ; portes et marches laissent passer. Même code pour la kaz vide (« Regarder », « Marcher librement ») et la kaz habitée. L'exposition et les reflets suivent la pièce où l'on est. L'étage ne se visite pas à pied, l'escalier n'est pas praticable.

## Les dix kaz
`repere(plan)` (`habitants.js`) porte sur le plan de chaque kaz les places réglées sur la case à lambrequins : un meuble garde sa distance au mur, le jardin garde ses vraies mesures. Sans varangue, pas de pots suspendus ; les kaz de une à trois pièces n'ont pas de plantes au salon ; la paillote garde l'intérieur du générateur (natte, foyer). La vie et la lumière ne sont calculées qu'au rez-de-chaussée, le matin ou l'après-midi, pas la nuit (elle reste dans la kaz vide). `KwFX_KAZ.dedans` a gagné les options `meubler` et `fauteuil`, sans effet si on ne les donne pas ; la copie du module est supprimée.

Labo, pas un jeu : ni score, ni niveau, ni récompense. Une kaz créole habitée, vue de la varangue, du jardin, des pièces et de la rue.

## Ce que fait le labo
- **La vie laisse ses traces** (`vie.js`) : trajets quotidiens entre les meubles cumulés sur les années (usure du plancher, mains aux portes), course du soleil à 21° sud par les ouvertures (décoloration), fumée du foyer, humidité au pied des murs, lumière calculée en trois passes. Tout est rangé dans une grille 3D lue par le shader : aucune texture propre à la maison.
- **Les meubles suivent l'âge des habitants** (`habitants.js`, `choisir(age)`) : trois foyers, un gramoun de 82 ans (fauteuils créoles, chaises du Gol, lit créole, armoire en natte, napperons, radio, photos sépia), une famille (46, 44, 12 et 8 ans : canapé, télé, cuisinière, un fauteuil créole hérité), un jeune de 24 ans (peu de meubles, ordinateur).
- **Les plantes sont vivantes** : celles du labo Plante 3D (`KwFX_PLANTES`, organes de `jeux/flore3d-labo/modeles/lot2.glb`, `lot4.glb`, `lot7.glb`) : anthurium, *Angraecum eburneum* sur sa plaque de fanjan, fanjan mâle, langue de belle-mère, fougère de Boston, bégonia aile d'ange (trois boutures par pot). Elles naissent, poussent, perdent leurs feuilles et bougent au vent. Les autres plantes du jardin viennent de la Réserve (`jeux/commun/reserve/`).
- **Le jardin créole** d'après les sources (Maison Folio de Hell-Bourg, étude des jardins de la Ravine des Cabris) : allée centrale dallée, deux côtés en miroir, bordure de galets, du plus bas près de l'allée au plus haut vers la clôture, pots sans soucoupe sous la varangue, plantes dans des cocos secs et des pots de fanjan (idée de KWélafé).
- **Vue de la rue** : la même recette remplit de petites images de chaque pièce, redressées derrière les fenêtres.

- **L'étage** (31 décembre 2026) : la grande case à double varangue et la villa se montent à pied. Trou d'escalier, garde-corps, palier, cloisons percées et porte du balcon faits dans Blender (`outils/kaz-blender/`, `plan.esc` donne la place exacte de l'escalier) ; chambres, bureau et palier meublés selon les habitants, usure et lumière calculées pour chaque étage (les deux volumes se suivent dans la même texture 3D). On ne tombe ni du palier ni du balcon. Disposition de l'étage et de l'escalier imaginée, non relevée.
- **La nuit** : « Nuit, lampes allumées ». Chaque lampe éclaire sa pièce (18 au plus), les murs renvoient sa lumière, une seule porte de vraies ombres, celle de la pièce où l'on est ; clair de lune et étoiles dehors, fenêtres allumées vues du jardin. Force des lampes réglée à l'œil, étoiles non placées comme au vrai ciel.

## Fichiers
- `index.html`, `scene.js`, `vie.js`, `habitants.js`, `marche.js`. Le module est celui du labo Kaz.
- `modeles/meubles.glb`, `pots.glb`, `vase-anthuriums.glb` : faits dans Blender (`outils/kaz-vecue-blender/`, `.blend` gardés, nombre d'or). Les autres modèles sont lus dans leurs labos (Kaz, Objets 3D, Marché, Pêche, Réserve) : aucun n'est copié.
- `labo-mobilier/` : 35 fiches (nom, créole à valider, matières, époque, source) et une visionneuse.

## Adresse
`jeux/kwfx-kaz-labo/index.html?t=<type>&habitants=gramoun|famille|jeune&vue=jardin|varangue|cour|salon|salle|cuisine|chambre|escalier|palier|bureau|chambreHaut|chambreHaut2|balcon|seuil|rue` (vues de l'étage : `etage` et `villa`). Pilotage : `KwKazLabo.habiter(qui, vue)`, `KwKazLabo.habite()`.

## Mesures (Chromium, rendu logiciel, 1100 x 700)
Calcul de la vie 1 à 1,9 s, de la lumière 1,7 à 2,9 s. Jardin du gramoun avec les plantes vivantes : environ 640 000 triangles et 500 appels de dessin. Les plantes vivantes arrivent une à une après l'ouverture (calcul de leur vie, puis rendu). Aucune fluidité mesurée.

## Limites
Non testé sur iPhone, iPad ni PC avec carte graphique. ~500 appels de dessin dans le jardin : à mesurer sur iPad. Réglages d'usure choisis à l'œil. Kaz imaginée, meubles et plan repris des labos. Mots créoles à faire valider (graphie de l'Académie de La Réunion), époques des meubles = repères. L'armoire de la famille ne trouve pas toujours sa place. Fougère de Boston encore raide et pâle de loin, bégonia à une canne par pied, dracaena sans sa canne coupée (pas encore posé dans les kaz). Le bouquet du vase est fait dans Blender mais ne vit pas (fleurs coupées).

Test : `tests/kaz-vecue-browser.py`.
