# KwFX Interface : le contrôle d'interface (22 décembre 2026)

Statut : **non Stable**. Mesuré dans Chromium seulement. **Non testé sur iPhone ni iPad.** Aucun jeu ne s'en sert encore.

Demande de KWélafé (22 décembre 2026) : ajouter des labos au Directeur d'effets, « dans l'ordre ». Celui-ci est le septième et dernier : Contrôle d'interface.

## Ce que c'est

Module `jeux/paille-en-queue/lib/commun/kwelafe-fx-interface.js` (`KwFX_INTERFACE` 1.0), option `interface` du Cœur, savoir inscrit par le module dans la mémoire d'iakwfx. Labo `jeux/kwfx-interface-labo/` (outil, pas un jeu) et labo « Contrôle d'interface » du Directeur d'effets (famille « Construire un jeu »).

La règle de la maison : aucun élément ne se chevauche, en paysage et en portrait ; les boutons se touchent du doigt et restent loin des bords ; le texte se lit. Ce module le vérifie sur une page réelle, sans rien y changer.

Deux parties, séparées exprès :

1. **Le relevé** (`relever`) : dans un navigateur, il lit ce que la page montre, les cibles tactiles (boutons, liens, champs, `.zone-interactive`) et les textes, avec leur place, leur taille et leurs couleurs. Il fonctionne sur le document d'un cadre de la même origine : un outil peut ouvrir un jeu à la taille d'un iPhone et le contrôler de l'extérieur.
2. **Le contrôle** (`controler`) : du calcul pur sur ce relevé. Il se teste sous Node.

`KwFX_AGENT.observer()`, `KwFX_BOUCLES.auditerInterface` et l'ergonomie d'iakwfx regardent déjà le jeu là où il tourne. Ce module ne les remplace pas : il garde leurs seuils (40 et 44 px, 10 px du bord, 8 px d'écart, un quart de recouvrement), ajoute le texte, les quatre formats et la lecture d'une page qui défile, et il montre les défauts sur l'écran.

## Ce qu'il trouve

| Constat | Gravité | Seuil |
|---|---|---|
| Deux cibles se chevauchent | grave | plus d'un quart de la plus petite |
| Deux cibles se recouvrent un peu | à corriger | entre 3 % et un quart |
| Un bouton flottant posé sur une cible | conseil | plus d'un quart |
| Cible trop petite | grave sous 40 px, conseil sous 44 px | les liens de texte sont dispensés ; une case à cocher se mesure avec son étiquette |
| Curseur trop bas | grave sous 28 px de haut, conseil sous 44 px | |
| Un bouton reste sous un bouton collé à l'écran, page au bout de sa course | à corriger | plus d'un quart |
| Cible coupée par le bord de l'écran | grave | |
| Cible collée au bord | à corriger (web), grave (livre) | 10 px pour le web, 24 px pour un livre |
| Deux boutons collés | conseil | moins de 8 px d'écart |
| Deux textes l'un sur l'autre | grave | plus de 30 % du plus petit, blocs différents |
| Texte trop petit | à corriger sous 12 px, conseil sous 14 px s'il est long | |
| Texte peu lisible sur son fond | grave ou à corriger | contraste de 4,5 (3 pour un grand titre) |
| Texte coupé, texte hors de l'écran | à corriger, grave | |
| Page plus large que l'écran | grave | |
| Pas de balise viewport | grave | |
| La page suit « Réduire les animations » | à corriger | règle de KWélafé : les animations ne le suivent pas |

La note : 100, moins 12 par faute grave, 5 par « à corriger », 1 par conseil. Une note de 100 dit qu'aucun défaut mesurable n'a été trouvé. Elle ne dit pas que l'écran est beau.

## Mode d'emploi

```html
<script src="kwelafe-fx-coeur.js" data-kw-socle data-kw-options="interface"></script>
```

```js
const R = KwFX_INTERFACE.relever(document, window, { tout: true });   // toute la page, écran par écran
const B = KwFX_INTERFACE.controler(R, { support: 'web' });            // 'epub' : rien à moins de 24 px des bords
B.note;                                  // sur 100
B.constats.forEach(c => console.log(c.gravite, c.texte, c.boites));   // chaque constat porte ses boîtes [x, y, largeur, hauteur]
KwFX_INTERFACE.rapport([{ format, bilan: B }], 'Mon jeu');            // le rapport en clair
```

| Appel | Ce qu'il fait |
|---|---|
| `KwFX_INTERFACE.formats()` | iPhone (390 × 844) et iPad (820 × 1180), en portrait et en paysage |
| `KwFX_INTERFACE.seuils()` | les seuils ; chacun peut être changé à l'appel de `controler` |
| `KwFX_INTERFACE.relever(doc, win, { tout })` | le relevé ; `tout: true` lit une page qui défile écran par écran (douze au plus) et chaque panneau ou liste qui défile (dix pas au plus) ; les places sont alors comptées dans la page et dans la zone |
| `KwFX_INTERFACE.controler(R, { support })` | les constats, leur compte, la note |
| `KwFX_INTERFACE.rapport(liste, titre)` | le rapport en clair pour plusieurs formats |
| `KwFX_INTERFACE.contraste(a, b)`, `.couleur(texte)` | le contraste du WCAG |

Depuis un test (Playwright) : ouvrir le jeu dans chaque format, charger le module, appeler `relever` puis `controler`, et faire échouer le test s'il reste une faute grave.

## Le labo

`jeux/kwfx-interface-labo/index.html`. À gauche, un cadre à la taille de l'appareil choisi, réduit pour tenir à l'écran. À droite, la note, les constats et les commandes.

- **Deux écrans d'essai** : « Écran à défauts » (`ecran-defauts.html`), un écran titre où les défauts sont posés exprès, et « Écran corrigé » (`ecran-corrige.html`), le même écran qui tient partout. L'écran à défauts n'est pas un modèle.
- **Les labos du Directeur**, dans une liste : ils sont dans toutes les copies. Ceux qui savent attendre s'ouvrent à l'arrêt (`?pause=1`).
- **Les jeux du Studio**, dans une seconde liste, quand le labo est ouvert depuis l'application Studio : il cherche la liste `jeux/banc-appareil/liste.js` à côté de lui, puis à la racine du Studio (cas de la copie `directeur-v1/`). Dans l'artefact, seuls les labos sont là : la liste manque, le labo le dit. Sur le site Kwélafé Lecture, il n'y a pas de liste : on tape l'adresse du jeu (`../../../<jeu>/index.html`).
- Une adresse libre, pour une autre page du même site.
- **Quatre formats**, et « Les quatre formats » qui les contrôle l'un après l'autre et donne un tableau.
- **Le support** : jeu ou page web, ou livre (EPUB), où rien ne doit être à moins de 24 px des bords.
- « Toute la page » (on lit sous le premier écran), « Montrer les boîtes », « Figer la page », « Copier le rapport ».
- Chaque constat est un bouton : il montre ses boîtes et fait défiler la page jusqu'à elles.

La page contrôlée se fige toute seule quand le labo n'est plus à l'écran.

Pour les tests : `?page=`, `?format=`, `?support=epub`, `?tout=0`, `KwInterfaceLabo.ouvrir(page)`, `.format(id)`, `.quatre()`, `.etat()`, `.rapport()`.

## Règles (inscrites dans la mémoire d'iakwfx)

- Un écran se contrôle dans les quatre formats : iPhone et iPad, en portrait et en paysage.
- Aucune cible tactile ne chevauche une autre : c'est le défaut le plus grave.
- Une cible fait 44 px au moins dans ses deux sens ; sous 40 px, c'est une faute.
- Rien d'utile à moins de 10 px du bord ; 24 px dans un EPUB, où un toucher au bord tourne la page d'Apple Books.
- Deux boutons voisins gardent 8 px d'écart.
- Deux textes ne se posent jamais l'un sur l'autre.
- Une page qui défile se lit en entier.
- Un texte fait 12 px au moins, 14 px s'il est long ; contraste de 4,5 (3 pour un grand titre).
- La page ne déborde jamais en largeur ; elle a une balise viewport.
- La page ne suit pas « Réduire les animations ».
- On contrôle chaque écran du jeu : le titre, le jeu en cours, la pause, le bilan.
- Ce contrôle ne remplace pas les captures d'écran.
- Une note de 100 ne dit pas que l'écran est beau.

## Sources

- Apple, Human Interface Guidelines : cibles tactiles de 44 points.
- W3C, WCAG 2.1 : contraste de 4,5 pour le texte, de 3 pour les grands textes ; formule de la luminance relative.
- Règles de KWélafé : aucun chevauchement en paysage et en portrait, boutons loin des bords dans les EPUB, animations qui ne suivent pas « Réduire les animations ».
- Seuils de l'ergonomie d'iakwfx et de `KwFX_AGENT.observer()`.

## Ce qui est mesuré

Tout est mesuré dans Chromium. Rien sur iPhone ni iPad.

- **Le contrôle, sous Node** (`tests/kwfx-interface.test.cjs`, 21 tests) : chaque constat du tableau sur un relevé fabriqué (seuils, gravités, boîtes), les curseurs, le bouton collé à l'écran, les zones qui défilent, la note, le contraste du WCAG, le rapport.
- **Le labo** (`tests/kwfx-interface-labo-browser.cjs`, 41 contrôles) : sur l'écran à défauts, chaque défaut posé exprès est trouvé là où il existe. iPhone en portrait : 19 sur 100 (page trop large, titre sur le score, badge sur « Jouer », croix de 28 px collée au coin, sous-titre illisible, légende en 10 px, nom du niveau coupé, « Réduire les animations », boutons collés). iPhone en paysage : 49 sur 100, et c'est le seul format où « Quitter » reste sous le bouton d'aide collé à l'écran. iPad : 54 sur 100. L'écran corrigé : 100 sur 100 dans les quatre formats, et 28 sur 100 avec les règles d'un livre (ses boutons sont à 20 px des bords). Les boîtes dessinées tombent sur les éléments, y compris quand la page défile. Le labo passe son propre contrôle sans faute (98 sur 100 en paysage, 99 en portrait : il reste des conseils sur le code affiché en 12 px).
- **Le Directeur** (`tests/directeur-interface-browser.py`) : le labo s'ouvre dans la page du dépôt et dans la copie de Studio, en paysage et en portrait ; les boutons de la section pilotent le labo ; le cadre est gelé hors écran.

### Ce que le contrôle a trouvé dans les labos du Directeur (22 décembre 2026)

Le labo a été passé sur dix labos du Directeur, dans les quatre formats. Fautes graves et « à corriger » trouvées :

| Labo | Ce qui a été trouvé | État |
|---|---|---|
| Volcan et lave | deux cases à cocher sur des lignes de 30 px | corrigé le 22 déc. (44 px) |
| Kaz | huit cases à cocher de 22 px sans étiquette (le texte à côté ne se touche pas) ; contraste de 4,3 sur « Image » | corrigé le 22 déc. : les 18 cases sont dans leur étiquette, toute la ligne se touche (44 px) ; vert du bouton assombri, contraste de 5,7 |
| Pierre | page plus large que l'écran sur iPhone en portrait (681 px pour 390) ; case « Eau » de 19 px de haut | corrigé le 22 déc. : le code à copier passe à la ligne, la page tient dans 390 px ; ligne de la case à 44 px |
| Kolam | deux textes en 11 px | corrigé le 22 déc. (12 px) |
| Météo | quatre textes en 10,8 px | corrigé le 22 déc. (12 px) |
| Caméra, Mer et houle, Nuit péi, Vitre, Ombres | aucune faute ; des conseils (curseurs de 30 à 36 px de haut, boutons de 42 px) | curseurs, listes et boutons portés à 44 px le 22 déc. dans Caméra, Mer et houle, Nuit péi, Vitre et Volcan et lave, 8 px entre deux lignes de réglage ; Ombres non touché |

Après ces corrections, le contrôle rejoué sur les dix labos, dans les quatre formats, ne trouve plus ni faute grave ni « à corriger ». Il reste des conseils (textes longs en 12 ou 13 px, quelques boutons proches) : notes de 93 (Kaz, iPhone en portrait) à 99 (Pierre). Les corrections sont des règles de style et, pour Kaz, des lignes `<div class="chk">` devenues des `<label class="chk">` ; aucun module ni moteur n'est modifié.

Ces constats sont ceux d'un cadre dans Chromium : ils restent à confirmer sur un vrai iPhone.

### Ce qui a été réglé en le construisant

Le premier passage sur les labos donnait de faux constats. Trois réglages les ont retirés, et ils sont dans le module :

- **Les zones qui défilent dans la page** (un panneau, une liste) : le relevé les fait défiler pas à pas et lit tout leur contenu ; leurs bords ne sont pas ceux de l'écran ; une boîte à moitié sortie de sa zone n'est pas jugée.
- **Un texte dans une zone qui coupe ce qui dépasse** (un bloc de code qui défile, un nom tronqué) est mesuré sur ce qui se voit.
- **Un bouton recouvert en son milieu par un autre** est gardé (c'est un chevauchement) : la lecture prend huit points dans la boîte, loin des coins arrondis.

## Limites

- Un texte à moitié recouvert par un bouton ou un panneau n'est pas signalé ; recouvert en son milieu, il est tenu pour caché.
- Les zones qui défilent de côté ne sont pas déroulées, seulement celles qui défilent de haut en bas.
- **Il ne lit pas ce qui est dessiné dans un canvas.** Un jeu entièrement dessiné par le code n'a que ses boutons HTML de contrôlés ; le labo le dit quand il ne trouve rien à mesurer.
- Un texte posé sur une image de fond ou une photo n'a pas de contraste mesurable : il n'est pas jugé.
- Il ne contrôle que l'écran affiché au moment du relevé. Pour le bilan de fin de partie, il faut y aller puis contrôler.
- Un cadre ne reproduit pas tout d'un téléphone : ni l'encoche, ni la barre du navigateur, ni le clavier, ni la taille de texte choisie dans les réglages de l'appareil.
- Il ne lit que les pages de la même origine.
- Les seuils sont ceux de la maison et des guides cités ; ils ne valent pas un essai avec de vraies personnes.
- Mesuré dans Chromium seulement. Non testé sur iPhone ni iPad.
