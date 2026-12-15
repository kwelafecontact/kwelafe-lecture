# KwFX Ombres v1.1 « Lonbraz » (15 décembre 2026)

Module `jeux/paille-en-queue/lib/commun/kwelafe-fx-ombres.js` (`KwFX_OMBRES`), option `ombres` du Cœur, inscrit dans la mémoire d'iakwfx.
Labo : `jeux/kwfx-ombres-labo/`. Section `#ombres` du Directeur d'effets. Aucun moteur modifié.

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
