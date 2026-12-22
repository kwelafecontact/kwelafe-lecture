# KwFX Ombres : deux outils

1. **Soleil et ombres de l'île** (22 décembre 2026) : `KwFX_OMBRES_ILE` dit où l'ombre tombe vraiment à La Réunion. C'est la première partie de cette notice.
2. **Régler les ombres d'un jeu** (15 décembre 2026) : `KwFX_OMBRES` règle l'ombre de contact, l'ombre portée et la carte d'ombres d'un jeu qui bouge. C'est la seconde partie ; ce module n'a pas changé.

---

# Soleil et ombres de l'île, KwFX Ombres de l'île v1.0 (22 décembre 2026)

Module `jeux/paille-en-queue/lib/commun/kwelafe-fx-ombres-ile.js` (`KwFX_OMBRES_ILE`), option `ombres-ile` du Cœur, savoir inscrit par le module.
Labo : `jeux/kwfx-ombres-labo/index.html` (outil, pas un jeu). Directeur d'effets : labo « Soleil et ombres », onglet « L'île et la kour » (`#ombresIle`) ; l'ancien labo est l'onglet « Régler un jeu » (`#ombres`, page `reglage.html`).

Statut : **non Stable**. Mesuré dans Chromium en rendu logiciel seulement, beauté jugée à l'œil sur captures, fluidité non mesurée, rien n'est testé sur iPhone ni iPad.

## Ce que montre le labo

| Bouton | Ce qu'on voit |
|---|---|
| Lever sur l'île | À l'équinoxe, l'ombre du Piton des Neiges se pose sur le rempart du Maïdo |
| Cilaos, l'ombre monte | Le 21 juin à 16 h 21, le rempart du couchant fait de l'ombre dans la brume et sur le cirque |
| Midi sans ombre | Le 27 novembre à 12 h 05, le bâton d'un mètre n'a plus d'ombre ; des galets marquent l'heure, trois traits de craie montrent juin, l'équinoxe et décembre |
| Sous la varangue | L'ombre des lambrequins et des barreaux sur le sol rouge ; on choisit de quel côté regarde la varangue |
| Sous le pied de mangue | Les ronds de soleil sous les feuilles |
| Dernière lumière | Mafate dans l'ombre, les crêtes encore au soleil |
| Heures de soleil | La carte de toute l'île : combien d'heures chaque endroit voit le soleil ce jour-là |
| Toute une journée | Le temps avance, l'ombre des remparts tourne |

Toucher l'île donne les heures de soleil du point touché, avec sa ligne des montagnes.

## Le calcul (testé sans image)

- **La place du soleil** : formules de l'Astronomical Almanac en basse précision, avec l'équation du temps et la réfraction, en heure de La Réunion (UTC+4). `soleil({ mois, jour, heure, lat, lon })` rend la hauteur, l'azimut, une direction [est, haut, sud] et la lumière.
- **La lumière d'un ciel clair** : formules de l'IES pour le soleil et le ciel, traversée de l'air de Kasten et Young. L'ombre garde donc la part du ciel : un sixième environ en milieu de journée, plus de la moitié quand le soleil est bas.
- **La ligne des montagnes** de vingt lieux (360 directions, œil à 2 m, rondeur de la Terre comptée), fabriquée d'avance par `outils/kwfx-ombres-ile/fabriquer-lieux.py`. `journee(jour, lieu)` en tire le premier et le dernier rayon et les heures de soleil. `horizon(relief, x, y)` fait le même calcul pour n'importe quel point.
- **L'ombre du relief sur tout le relief** : `ombrage(relief).calculer(soleil)` balaie la grille dans la direction du soleil et garde, pour chaque point, la hauteur de l'ombre pour le bord haut et pour le bord bas du soleil. Entre les deux, c'est la pénombre. Un cirque de près (512 points, un tous les 36 m) est posé dans l'île entière, elle-même posée dans un large de 155 km.
- **Le bâton, l'auvent, la varangue** : `baton`, `trace`, `facade`, `auvent`, `varangue`, `penombre`, `tache`.

## L'image

- Le relief compare la hauteur de chaque point à la hauteur de l'ombre. Le ciel est calculé (diffusion de Rayleigh et de Mie, ozone) et sert aussi au lointain et au reflet de la mer. Le fond des cirques voit moins de ciel, et les pentes éclairées renvoient un peu de lumière dans l'ombre. L'ombre des montagnes se voit dans la brume.
- **La pose longue** (`poseLongue`) : quand l'image est posée, la lampe prend 64 places sur le disque du soleil, une par image, et KwFX Cinéma 1.4 en fait la moyenne exacte. L'ombre devient nette au pied et floue au loin (un centimètre par mètre environ), et le feuillage fait des ronds de soleil sans rien dessiner. Dès que quelque chose bouge, on revient à l'ombre ordinaire.
- La kour : kaz à lambrequins du labo des kaz, pied de mangue, bâton de goyavier, galets et ti banc faits dans Blender (`outils/ombres-blender/kour.py`, `.blend` gardé). Autour, la ligne des montagnes est celle du lieu choisi. L'arbre a été modelé d'après le port général d'un manguier, sans relevé d'un arbre réel : à faire regarder.

## Le calcul face à ce qui est publié pour La Réunion

| Quoi | Publié | Calculé |
|---|---|---|
| Soleil au plus haut à Saint-Denis, 25 novembre 2021 (IREMI) | 12 h 05 min 15 s, 89,913° | 12 h 05 min 12 s, 89,91° |
| Durée du jour à Saint-Denis, juin et décembre | 10 h 51 et 13 h 24 | 10 h 52 et 13 h 24 |
| Mur au sud, auvent à 75°, décembre, heure solaire (Izard) | à l'ombre de 8 h à 16 h | de 8 h 26 à 15 h 34 |
| Varangue au sud entre deux murs, trois quarts d'ombre, décembre (Izard) | 8 h à 16 h | 7 h 54 à 16 h 06 |

Quelques résultats pour le 21 juin, par ciel clair : Grand-Bassin 4 h 45 de soleil, Cilaos 8 h 34, Saint-Denis 10 h 55. **Aucune mesure sur place ne les confirme** : ils viennent du relief.

## Sources (La Réunion seulement)

- C. Declercq, INSPE et IREMI de La Réunion, 2021 : passages du soleil au zénith, dates et heures par commune.
- J.-L. Izard, « Construire avec le climat réunionnais », ENSA de Marseille : hauteurs du soleil, auvents, varangues.
- Magazine de cadrans-solaires.info, n° 5 : l'ombre d'un bâton à La Réunion.
- Météo-France : bulletin climatique annuel 2021 de La Réunion, fiche climatologique de Gillot-Aéroport.
- Relief : tuiles Terrarium, reprises de la carte 3D du Studio. Lieux : OpenStreetMap.

Les formules du soleil et du ciel, elles, sont celles de tout le monde.

## Limites

- Ce sont des heures de soleil **possibles** : ni les nuages, ni les arbres, ni les maisons ne sont comptés. Les cirques ont souvent des nuages l'après-midi.
- Le relief a un point tous les 36 m : une crête fine y est plus basse que la vraie. L'heure du premier et du dernier rayon est à quelques minutes près, davantage au fond d'une gorge (Grand-Bassin, Grand-Place, Salazie : jusqu'à une demi-heure d'écart entre les deux façons de calculer).
- La part de sol à l'ombre d'une varangue ne compte ni les barreaux ni les poteaux.
- La pose longue demande une scène immobile et la chaîne de rendu (profil moyen ou plus). En qualité légère, l'ombre garde un bord ordinaire.
- La matière des remparts et de la végétation est fabriquée ; les lumières des villes sont un repère visuel.
- `?ombresile=0` coupe le rendu du relief ; `?chaine=0`, `?qualite=0|1|2`, `?pause=1`, `?scenario=`, `?lieu=`, `?heure=`, `?vue=` servent aux essais.

Tests : `tests/kwfx-ombres-ile.test.cjs` (10), `tests/kwfx-ombres-ile-labo-browser.cjs`, `tests/directeur-ombres-browser.py`.

---

# Régler les ombres d'un jeu, KwFX Ombres v1.1 « Lonbraz » (15 décembre 2026)

Module `jeux/paille-en-queue/lib/commun/kwelafe-fx-ombres.js` (`KwFX_OMBRES`), option `ombres` du Cœur, inscrit dans la mémoire d'iakwfx.
Labo : `jeux/kwfx-ombres-labo/reglage.html`. Section `#ombres` du Directeur d'effets. Aucun moteur modifié.

## À quoi il sert

Pendant la production d'un jeu, les ombres sont souvent réglées à la main, jeu par jeu : ellipse noire sous le personnage, carte d'ombres tendue sur tout le monde et refaite à chaque image. Le module décide à la place du jeu.

| Besoin | Fonction | Ce qu'elle fait |
|---|---|---|
| Où est le soleil | `soleil({ heure, jour })` | Azimut, élévation, direction et teinte de l'ombre pour La Réunion (latitude 21,1° sud) |
| Couleur de l'ombre | `teinte(elevation)` | Jamais noire : bleu nuit à midi, violet chaud au soir, nulle la nuit |
| Longueur | `longueur(h, elevation)` | h / tan(élévation), plafonnée à 6 fois la hauteur |
| Objet posé au sol (2D) | `contact(ctx, x, y, largeur, { hauteur })` | Ellipse dégradée qui rétrécit et pâlit quand l'objet monte |
| Ombre portée (2D) | `silhouette(dessiner, l, h)` puis `portee(ctx, sil, x, y, soleil)` | Silhouette dessinée une fois, petite (donc douce), couchée à l'opposé du soleil ; une seule image dessinée par objet |
| Qualité | `profil('auto')` | bas (contact seul), moyen (1024), haut (2048), cine (2048 très douce) |
| Carte d'ombres (3D) | `configurer3d(THREE, renderer, lumiere, { qualite, boite, statique })` | Cadre serré, biais réglé sur le texel, centre calé sur la grille, recalcul sur demande |
| Objet posé au sol (3D) | `contact3d(THREE, { taille })` | Disque dégradé ; `userData.suivre(objet, sol)` pour un personnage |
| Conseil | `conseiller({ vue3d, enfants, saute, heure })` | Lignes prêtes à suivre pour le jeu en cours |

## Ce qui est mesuré

Labo, scène d'essai (3 kaz, 6 arbres, zone de 44 m), Chromium en rendu logiciel :

| | Sans gestion | Avec KwFX Ombres, profil moyen |
|---|---|---|
| Finesse au sol | 39,1 cm par point (1024 px tendus sur 400 m) | 4,6 cm par point (1024 px sur la zone jouée) |
| Cartes d'ombres calculées | une par image | une au départ, puis une à chaque changement d'heure |

Ces chiffres viennent du calcul du cadrage et du compteur du labo, pas d'une mesure de fluidité. Aucun chiffre d'images par seconde.

## Limites

- Position du soleil : formules simplifiées (déclinaison, angle horaire), heure solaire, sans équation du temps ni réfraction. C'est un repère, juste à quelques degrés près. Ne pas l'afficher comme une heure exacte de lever ou de coucher.
- En 2D, la couleur de la silhouette est fixe (bleu nuit) ; seule sa force suit le soleil.
- Soleil pile de côté : l'ombre portée 2D garde un peu de corps (`corps`, 0,3 par défaut). Choix d'artiste, pas de la physique. La pénombre est grossie trois fois pour la même raison.
- three.js r187 a retiré `PCFSoftShadowMap` : le module demande `PCFShadowMap` ou `VSMShadowMap`. Plusieurs jeux du Studio demandent encore l'ancien type (three.js retombe seul sur PCF, avec un avertissement dans la console) ; ils ne sont pas modifiés ici.
- Le profil « auto » devine d'après l'appareil. Il ne remplace pas une mesure.
- Pas de cascades (une seule carte) : pour un très grand monde, voir les cascades de `kwelafe-fx-unreal-rendu.js`.
- Non Stable. Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad.

## Premier jeu branché : Kar Péi Tour 2.5D (v1.1)

`jeux/kar-pei-tour-3d/index.html` charge `kwelafe-fx-ombres.js` (copie locale). `?ombres=0` coupe et rend le jeu d'origine ; `?ombres=bas|moyen|haut|cine` force un profil.

- La carte d'ombres couvre un pavé autour du car (30 unités de demi-côté au zoom normal, soit 300 m). Elle n'est refaite que lorsque le car s'approche du bord du pavé, que le zoom ou l'altitude changent, ou que les bâtiments proches sont rechargés.
- Bâtiments et arbres projettent ; le relief et les bâtiments reçoivent. Les routes, peintes sans éclairage, reçoivent l'ombre par une copie de leur géométrie en `ShadowMaterial`.
- Le car ne projette pas dans la carte : il garde une ombre de contact allongée, qui rétrécit en hélicoptère.
- Soleil de 16 h en été austral (34,8° au-dessus de l'horizon) à la place du soleil d'origine (51°), car les bâtiments du jeu sont bas ; intensité portée de 1,5 à 1,85. Sur le profil bas (pas de carte), le soleil d'origine est gardé.
- Ce que le jeu a appris au module : option `recul` du cadrage (boîte mince en hauteur, caméra d'ombre reculée de 70 unités pour les terrains pentus) et trois règles ajoutées au savoir (pavé recadré, véhicule en ombre de contact, routes en `ShadowMaterial`).

Mesuré (`tests/kar-pei-tour-3d-ombres-browser.py`, Chromium en rendu logiciel, profil moyen) : finesse au sol sous 10 cm d'unité de jeu ; 0 carte refaite à l'arrêt ; 15 cartes refaites pour 101 images pendant 9 secondes de conduite ; plus de 60 000 points de l'image assombris par les ombres par rapport à `?ombres=0`.

Limites propres à ce jeu : sur une pente forte, le relief situé loin au-dessus ou au-dessous du car peut sortir de la carte et rester sans ombre ; au zoom le plus large, les ombres s'arrêtent au bord du pavé (70 unités au plus) ; les voitures n'ont pas d'ombre. Sur un écran de téléphone, le profil automatique choisit souvent « bas » : pas de carte d'ombres, seulement l'ombre de contact du car.

## Tests

`tests/kwfx-ombres.test.cjs` (8 tests de calcul), `tests/kar-pei-tour-3d-ombres-browser.py` (premier jeu branché), `tests/directeur-ombres-browser.py` (labo et section du Directeur, paysage et portrait), `tests/kwfx-memoire.test.cjs` (inscription au Cœur et à la mémoire).
