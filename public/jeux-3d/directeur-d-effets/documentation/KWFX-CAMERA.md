# KwFX Caméra : le chef opérateur, la caméra et la mise en scène (22 décembre 2026)

Statut : **non Stable**. Mesuré dans Chromium (rendu logiciel) seulement. **Non testé sur iPhone ni iPad.** Aucun chiffre de fluidité. Aucun jeu ne s'en sert encore.

Demande de KWélafé (22 décembre 2026) : ajouter des labos au Directeur d'effets, « dans l'ordre ». Celui-ci est le sixième des sept : Caméra et mise en scène.

## Ce que c'est

Module `jeux/paille-en-queue/lib/commun/kwelafe-fx-camera.js` (`KwFX_CAMERA` 1.0), option `camera` du Cœur, savoir inscrit par le module dans la mémoire d'iakwfx. Labo `jeux/kwfx-camera-labo/` (outil, pas un jeu) et labo « Caméra et mise en scène » du Directeur d'effets (famille « Construire un jeu »).

L'idée : un jeu ne pose pas sa caméra n'importe où, il choisit un **plan**, comme au cinéma. Le module calcule où se met la caméra et ce qu'elle regarde pour que le sujet soit à la bonne taille et au bon endroit de l'image, en paysage comme en portrait.

Deux parties, séparées exprès :

1. **Le calcul** : pur, sans navigateur. Optique, cadrage, douze plans, coupe et fondu, garde au sol, secousse, suite de plans. Il se teste sous Node.
2. **La pose** : `C.appliquer(camera)` met le résultat sur une caméra three.js (position, visée, champ).

`KwFX_UNREAL` a déjà un bras de ressort (`camera.brasRessort`) et le ressort critique : ce module s'en sert quand il est chargé et ne les refait pas. Il ajoute ce qui manquait : le choix du plan et le cadrage.

## Les douze plans

| Plan | Ce qu'il raconte |
|---|---|
| `ensemble` Plan d'ensemble | On montre le lieu, le sujet est petit dans son décor. Pour ouvrir une scène. |
| `moyen` Plan moyen | Le sujet en entier, avec un peu d'air. Le plan de tous les jours. |
| `gros` Gros plan | Le sujet remplit l'image, le fond devient flou. Un détail, une récompense. |
| `plongee` Plongée | La caméra regarde d'en haut : on lit le terrain. Gestion, labyrinthe. |
| `contre` Contre-plongée | La caméra près du sol regarde vers le haut : le sujet paraît grand. |
| `suivi` Suivi | Derrière le sujet, avec un petit retard, en regardant devant lui. |
| `orbite` Tour du sujet | La caméra tourne doucement autour. Présenter un objet, une kaz. |
| `travelling` Travelling | La caméra glisse sur un rail, à côté du sujet. |
| `grue` Grue | La caméra part du sol et s'élève : le décor se découvre. |
| `compense` Travelling compensé | La caméra recule pendant que la focale s'allonge : le sujet garde sa taille, le fond se rapproche. |
| `epaule` Caméra à l'épaule | Un plan moyen qui respire et tremble un peu. |
| `deux` Deux sujets | Les deux restent dans l'image, la caméra garde le même côté. |

Chaque plan a ses réglages : `focale` (en millimètres, comme sur un appareil 24 x 36), `taille` (la part du petit côté de l'image que prend le sujet), `place` (où il tombe dans l'image, de -1 à 1 ; les tiers sont à -1/3 et 1/3), `azimut` (d'où on le regarde : 0 de face, 180 de dos, compté depuis son cap), `elevation`, `souple` (demi-vie du suivi), `flou`. Tout réglage peut être remplacé à l'appel : `C.plan('moyen', { azimut: 60, taille: 0.3 })`.

## Mode d'emploi

```html
<script src="kwelafe-fx-coeur.js" data-kw-socle data-kw-options="camera"></script>
```

```js
const C = KwFX_CAMERA.creer({
  sujet: () => ({ p: [x, y, z], r: 0.4, cap: angle, v: [vx, vy, vz] }),   // le centre du sujet, son rayon, son cap (0 = il regarde vers +Z), sa vitesse
  sol: (x, z) => hauteurDuSol(x, z),                                      // la caméra ne passe jamais dessous
  aspect: largeur / hauteur
});
C.plan('suivi');

// dans la boucle du jeu, après le déplacement du sujet, avant le rendu
C.maj(dt, camera.aspect); C.appliquer(camera);

C.plan('gros', { vers: 'fondu', fondu: 1.2 });   // un autre plan, en 1,2 seconde ; sans « vers », c'est une coupe
C.secousse(0.5);                                 // un choc dans le jeu
C.sequence([{ plan: 'ensemble', duree: 4 }, { plan: 'grue', duree: 5, vers: 'fondu' }, { plan: 'suivi', duree: 6, vers: 'fondu' }]);
```

| Appel | Ce qu'il fait |
|---|---|
| `KwFX_CAMERA.plans()` | les douze plans et leurs réglages |
| `KwFX_CAMERA.optique.champ(focale, aspect)` | le champ vertical, en degrés (convention de three.js : le grand côté de l'image vaut 35 mm) |
| `KwFX_CAMERA.optique.distance(rayon, taille, champ, aspect)` | à quelle distance se mettre |
| `KwFX_CAMERA.cadrer({ sujet, focale, aspect, taille, place, azimut, elevation })` | un cadre fixe : position, cible, champ |
| `KwFX_CAMERA.projeter(pose, point, aspect)` | où tombe un point dans l'image |
| `KwFX_CAMERA.rail(points, u, ferme)` | un rail qui passe par ses points |
| `C.plan(nom, réglages)` | choisit un plan |
| `C.autre(fn)` | le second sujet du plan `deux` |
| `C.regler({ aspect, sol, tiers, focale, main, secousseMax, vitesse })` | `focale` remplace celle du plan ; `tiers: false` remet le sujet au centre ; `secousseMax: 0.3` pour les petits |
| `C.secousse(force)` | ajoute du trauma (0 à 1) |
| `C.sequence(liste, { boucle })` | une suite de plans ; `C.sequence(null)` rend la main |
| `C.maj(dt, aspect)`, `C.appliquer(camera)` | à chaque image |
| `C.pose()` | position, cible, champ, focale, `mise` (distance de mise au point), `flou` |
| `C.cadre(point)`, `C.etat()`, `C.code()` | où tombe un point ; l'état ; le code à copier |

La profondeur de champ n'est pas faite ici. Avec KwFX Chaîne en profil Ciné : `R.mise(C.pose().mise)` à chaque image, et `R.regler({ image: { flou } })` selon `C.pose().flou`.

## Le labo

`jeux/kwfx-camera-labo/index.html`. La scène est la kaz en bois du labo des kaz, faite dans Blender, avec son jardin (`../kwfx-kaz-labo/blender/kaz-bois.glb`, relu depuis son `.glb.json` dans l'artefact), sous la chaîne de rendu commune (KwFX Chaîne : ciel, soleil, ombres).

- **Douze plans**, en coupe ou en fondu.
- **Trois sujets** : la poule, qui fait le tour de la kaz suivie d'une seconde poule ; le paille-en-queue, qui tourne au-dessus du toit ; la kaz. Ce sont des pièces du modèle Blender, déplacées par le labo.
- **Quatre formats** : écran, paysage, portrait, carré. Le cadre change de forme et le plan se recale tout seul.
- La focale, la secousse, la règle des tiers, les repères (lignes des tiers et place du sujet), une pause.
- **« Petite scène »** : cinq plans qui s'enchaînent (ensemble, grue, suivi, gros plan, travelling).
- Le choix du rendu (Léger, Moyen, Beau, Ciné). Le fond flou du gros plan demande le profil Ciné.
- Le code à copier.
- En portrait, l'image reste collée en haut de l'écran pendant qu'on fait défiler les commandes.
- Une tache d'ombre douce est posée sous chaque poule : leurs pattes sont trop fines pour la carte d'ombres, et sans elle les poules avaient l'air de flotter. Le sol de la chaîne de rendu prend la place de la pelouse du modèle.

Pour les tests : `?pause=1`, `?chaine=0` (rendu simple), `?plan=`, `?sujet=`, `?format=`, `KwCameraLabo.dessiner(dt)`, `KwCameraLabo.etat()`.

Le trajet de la poule, celui du paille-en-queue et le rail du travelling sont inventés pour le labo.

## Règles (inscrites dans la mémoire d'iakwfx)

- On choisit un plan pour ce qu'il raconte. Ne pas changer de plan sans raison.
- Le sujet se place sur un tiers de l'image, avec de l'air devant lui ; sauf en plongée et en suivi.
- La taille du sujet se règle sur le petit côté de l'image : le même plan tient en paysage et en portrait.
- L'horizon reste droit. Pas de roulis voulu, pas de rotation rapide.
- Une coupe pour changer de lieu ou de moment, un fondu pour rester dans la même action.
- La secousse répond à un choc du jeu. Elle vaut le carré du trauma. 0,3 au plus chez les 3 à 6 ans.
- Avec deux sujets, la caméra garde le même côté (la règle des 180 degrés).
- La caméra ne passe jamais sous le sol : donner `sol(x, z)`. Elle ne voit pas les murs : choisir des plans dégagés.
- Le travelling compensé et la caméra à l'épaule sont des effets forts : une fois, à un moment qui compte. Pas chez les 3 à 6 ans.
- La mise au point suit le sujet.
- `C.maj(dt)` puis `C.appliquer(camera)` juste avant le rendu, une seule fois par image.

## Comment c'est fait

- **L'optique** : la focale se compte comme dans three.js (`setFocalLength`, pellicule de 35 mm sur le grand côté de l'image). Une focale de 35 mm donne 31,4 degrés de champ vertical en 16/9 et 53,1 degrés en portrait.
- **La distance** : le sujet doit prendre une part donnée du petit côté de l'image ; la distance s'en déduit. C'est ce qui fait tenir un plan en portrait.
- **La visée** : la caméra est placée autour du sujet (azimut, élévation), puis on cherche la direction du regard qui fait tomber le sujet à la place voulue. Le calcul se corrige en huit tours ; l'écart final est inférieur à deux dix-millièmes de l'image.
- **Le suivi** : une ancre colle au sujet (ressort critique très court) ; autour d'elle, la place de la caméra et son point de visée changent en douceur (ressort critique, demi-vie du plan). La caméra accompagne donc le sujet sans traîner, et tourne autour de lui sans à-coup.
- **Le fondu** : pendant sa durée, l'image est un mélange de la pose de départ et du nouveau plan, qui est déjà en place.
- **La secousse** : le jeu ajoute du trauma (0 à 1) ; la secousse vaut son carré et retombe seule. Les écarts viennent d'un bruit doux, pas d'un tirage au hasard, et se comptent en parts de l'image : la secousse a la même force en paysage, en portrait, au grand angle et au téléobjectif.
- **Deux sujets** : la caméra se met perpendiculaire à la ligne qui les joint, du côté où elle était déjà.
- **Le travelling** : la caméra est au point du rail le plus proche du sujet. Sans rail donné, le rail est droit, à côté du sujet, dans le sens de sa marche.

## Sources

- Squirrel Eiserloh, « Math for Game Programmers: Juicing Your Cameras With Math », GDC 2016 : le trauma, la secousse au carré, le bruit doux à la place du hasard.
- John Nesky, « 50 Game Camera Mistakes », GDC 2014 (la caméra du jeu Journey) : une caméra se remarque surtout quand elle rate.
- Unity Cinemachine (documentation) : caméras virtuelles, coupe ou fondu entre deux caméras, cadrage d'un groupe. Principes seulement, aucun code repris.
- Daniel Holden, « Spring-It-On », 2021 : le ressort critique exact (déjà dans KwFX Unreal).
- three.js (documentation, lue par Context7) : `PerspectiveCamera`, `setFocalLength`, `filmGauge`, `lookAt`.
- Grammaire du cinéma : échelle des plans, règle des tiers, règle des 180 degrés, travelling compensé.
- Tailles, focales, angles et vitesses des plans : repères de mise en scène.

## Ce qui est mesuré

Tout est mesuré dans Chromium, en rendu logiciel. Rien sur iPhone ni iPad, aucun chiffre de fluidité.

- **Le calcul, sous Node** (`tests/kwfx-camera.test.cjs`, 15 tests) : le sujet tombe à la place demandée à moins de deux dix-millièmes de l'image ; les douze plans tiennent en paysage et en portrait ; le suivi reste derrière le sujet ; le tour du sujet avance de 18 degrés par seconde ; le travelling compensé garde la taille du sujet pendant que la focale change ; deux sujets restent du même côté ; la coupe est franche et le fondu progressif ; la secousse vaut le carré du trauma et s'éteint.
- **Le labo** (`tests/kwfx-camera-labo-browser.cjs`, 64 contrôles) : les douze plans cadrent la poule (elle est dans l'image, à la taille prévue, la caméra au-dessus du sol) ; sous le repère, l'image est bien brune comme la poule, avec et sans la chaîne de rendu ; règle des tiers (0,28 de la demi-largeur pour un tiers à 0,33, la poule marche) ; le format portrait garde la taille du sujet (47 % puis 47 %) ; une focale imposée de 85 mm recule la caméra de 2,1 à 5,1 m sans changer la taille ; le travelling roule à 0,62 m du sol ; le travelling compensé passe de 28 à 90 mm et la poule garde sa taille (53 à 50 %) ; la petite scène enchaîne ses cinq plans ; le paille-en-queue et la kaz se cadrent ; en portrait sur téléphone, 29 commandes d'au moins 44 px, aucune ne se chevauche, la page ne déborde pas et l'image reste en haut.
- **Le Directeur** (`tests/directeur-camera-browser.py`) : le labo s'ouvre dans la page du dépôt et dans la copie de Studio, en paysage et en portrait ; les boutons de la section pilotent le labo ; le cadre est gelé hors écran.

Ce qui est jugé à l'œil seulement, sur captures (`tests/captures-camera/`) : la beauté des cadres. Ce qui n'est pas mesuré : le confort (mal de mer), le coût sur tablette.

## Limites

- **La caméra ne voit pas les murs ni les arbres.** Aucun test d'obstacle entre elle et le sujet, seulement la garde au sol. Le bras de ressort de `KwFX_UNREAL` sait reculer devant un obstacle : il n'est pas branché ici.
- Un seul sujet, ou deux : pas de groupe.
- Le fondu mélange deux positions en ligne droite : entre deux plans opposés, la caméra peut passer près du sujet.
- La profondeur de champ est faite par la chaîne de rendu, pas par ce module.
- Les tailles, les focales et les vitesses sont des repères, pas des mesures.
- Le mal de mer n'est pas mesuré : il faut le demander aux personnes qui essaient le jeu.
- Mesuré dans Chromium (rendu logiciel) seulement. Non testé sur iPhone ni iPad. Aucun jeu branché.

## Version 1.1 : l'atelier de scène, en 3D et en 2,5D (29 décembre 2026)

Demande de KWélafé : intégrer au Directeur l'« Atelier 2.5D et 3D » qu'il a fourni (archive du 29 décembre), avec les vrais modèles Blender à la place des cubes. Deuxième onglet du labo « Caméra et mise en scène », page `jeux/kwfx-camera-labo/scene.html` (un seul fichier). Outil, pas un jeu.

- **Repris de l'archive** : perspective ou projection parallèle, météo, positions de caméra gardées et leur lecture, annuler et rétablir, image PNG, export et import, conseils par règles écrites. **Remplacé** : tout le dessin (terrain, arbres et kaz en boîtes). Le décor « Route sous la pluie » n'est pas repris : la pluie se met sur les trois décors.
- **Trois décors déjà dans le Directeur** : la kaz en bois et ses bêtes (Blender), le lagon (`KwFX_HOULE`, côte inventée du labo « La mer », cocotiers, vacoas et lataniers de la réserve), le volcan (`KwFX_LAVE`, vrai relief du Piton de la Fournaise). Aucun de ces modules n'est modifié.
- **Dans le cœur** : `KwFX_CAMERA.trajet(positions, { duree, boucle, sol })` et `KwFX_CAMERA.parallele(o, aspect)`, `poserParallele(camera, o, aspect)`. Une position : `{ cible, azimut, elevation, distance, focale }`, degrés et mètres.

```js
const J = KwFX_CAMERA.trajet([{ cible: [0, 2, 0], azimut: 30, elevation: 10, distance: 25, focale: 28 }, { cible: [0, 2, 0], azimut: 90, elevation: 30, distance: 15, focale: 40 }], { duree: 4, sol: (x, z) => 0 });
J.appliquer(camera, t);                                    // à chaque image ; J.duree : la durée totale
KwFX_CAMERA.poserParallele(cam25, { cible: [0, 2, 0], azimut: 45, elevation: 30, hauteur: 25 }, aspect);   // cam25 : THREE.OrthographicCamera
```

Limites : en vue 2,5D la chaîne de rendu est en pause (ses effets de profondeur sont écrits pour une perspective), l'image y est donc plus simple et sans brume ; au volcan une unité vaut cinquante mètres, la pluie y mouille la roche sans traits de pluie ; la caméra ne voit ni les murs ni les arbres ; pas d'export vidéo. Tests : `tests/kwfx-camera.test.cjs`, `tests/camera-scene.test.cjs`, `tests/camera-scene-browser.cjs`. Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad.
