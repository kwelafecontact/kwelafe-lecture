# KwFX Sols 2 et KwFX Herbes (31 décembre 2026)

Demande de KWélafé : dans Papang, remplacer les images satellite et les sols sans détail par des textures réalistes, légères pour l'appareil, et faire pousser partout l'herbe, les mauvaises herbes et les friches comme en vrai.

Labo `jeux/sols-labo/` (outil, pas un jeu ; `window.KwSolsLabo`), modules `KwFX_SOLS` 2.0 et `KwFX_HERBES` 1.0 (options `sols` et `herbes` du Cœur), branchés dans `jeux/papang-aujourdhui/` (Saint-Denis, communes, Cilaos). `?sols=0` et `?herbes=0` les coupent.

## Ce qui n'allait pas

La version 1 gardait la clarté de la photo aérienne (80 cm par point) et ne lui empruntait qu'un grain : ses ombres figées, ses flous et ses blancs brûlés restaient au sol. Les matières n'avaient pas de relief. Rien ne poussait en ville.

## Ce qui a changé

- **Seize sols modelés en volume dans Blender** (`outils/kwfx-sols/matieres.py`, module bpy 5.3) : cailloux, brins, feuilles et mottes sont de vraies formes, photographiées du dessus avec leur relief. Chaque carreau se raccorde sur ses quatre bords. Aucune photo n'entre dans une texture : elles ont servi de modèle (`outils/kwfx-sols/references.json`), le résultat appartient à Kwélafé.
- **La photo aérienne ne dit plus que la nature du sol** et de petits écarts avec les 10 m autour, bornés. Au-delà de 250 m elle revient peu à peu, débouchée, entière à 900 m.
- **Douze herbes réelles de l'île** (`outils/kwfx-sols/herbes.py`, `.blend` gardé) : traînasse, kikuyu, petit chiendent, fataque, herbe polisson, herbe rose du Natal, piquant, sensitive, herbe caille, Jean-Robert, brède pariétaire, fougère. Deux finesses chacune, 175 Ko en tout, sans image ni transparence.
- **Le semis automatique** : tous les 4 m parcourus, la scène est regardée du dessus dans une image de 384 points (hauteur du sol dessiné, nature, teinte, obstacles), lue sans attente. Chaque plante est posée selon le sol, l'altitude et la distance aux murs ; jamais sur une rue, un trottoir ou un bâtiment. Le pied prend la teinte du sol.

## Les trois économies

1. Un point de matière = clarté, place sur l'axe de teinte propre à la matière, deux pentes. Une lecture donne la couleur **et** le relief. Écart moyen avec la couleur d'origine : au plus 1,6 sur 255.
2. La répétition est cassée par deux décalages du même carreau, sans image de plus ; au-delà de 62 m, une seule lecture par matière.
3. Trois tailles : 512 points sur ordinateur, 384 sur tablette, 256 sur téléphone.

| | Matières | Relief | Mémoire sur la carte graphique |
|---|---|---|---|
| Version 1 | 12 | non | 16 Mo (4 Mo avec la compression ASTC de Papang) |
| Version 2, ordinateur | 16 | oui | 21,3 Mo |
| Version 2, tablette | 16 | oui | 12 Mo |
| Version 2, téléphone | 16 | oui | 5,3 Mo |

Cette image n'est pas compressée en ASTC : le codeur de Papang range chaque bloc sur une droite de couleurs, il mélangerait quatre nombres sans rapport. Sur iPad et iPhone la version 2 prend donc un peu plus de mémoire que la version 1 compressée (de 1 à 8 Mo).

## Brancher dans un jeu

```js
const S = await KwFX_SOLS.charger({ THREE, base: 'sols/', unite: 1, taille: 512 });
// matériau : S.uniforms, S.glsl ; après <color_fragment> : kwSolM(map, vMapUv, largeurEnMetres, vPw, distance) ; après <normal_fragment_maps> : normal = kwSolBosse(normal);
const H = await KwFX_HERBES.creer({ THREE, renderer, scene, sols: S, base: 'sols/', sol: m => ..., obstacle: m => ... });
// à chaque image : S.maj(camera); H.maj(camera, temps, vitesse, hauteur);  météo : S.mouiller(0..1), H.vent(0..1.6)
```

Après tout changement du labo ou des modules : `node outils/papang-aujourdhui/ranger_sols.cjs`, puis `node outils/directeur-v1-aligner.cjs`.

Temps par image dans Papang, même vue, rendu logiciel, version 1 puis version 2 avec l'herbe : pente 3,11 s et 3,44 s (+11 %, 811 000 triangles d'herbe), quartier vu de 25 m 2,59 s et 2,72 s (+5 %), sol vu de 6 m 2,64 s et 2,39 s (-10 %). Ces durées ne disent rien de la fluidité sur un vrai appareil, seulement l'écart entre les deux versions.

## Relevé ou supposé

- Relevés (IGN, Licence Ouverte 2.0) : végétation dans l'infrarouge, lits de ravine, estran, là où ces cartes existent.
- Déduit de la couleur de la photo, de la pente, de l'altitude et du lieu (niveau C) : tout le reste. Savane seulement sur la côte sous le vent sous 600 m ; mousse à partir de 600 m ; lave seulement dans l'Enclos et le Grand Brûlé ; ni béton ni enrobé en pente ; galets et gratons devinés seulement près d'un lit relevé.
- L'espèce de chaque herbe est supposée d'après le sol et l'altitude.
- Noms créoles et répartition des plantes : à faire relire par un botaniste de l'île.

## Limites

- Mesuré dans Chromium (rendu logiciel) seulement ; fluidité non mesurée sur iPhone, iPad ni sur le PC de KWélafé.
- La campagne hors des villes (`jeux/carte-3d-reunion/pres.js`) reçoit les nouvelles matières en couleur, sans leur relief, et garde sa propre herbe. L'île vue de haut garde sa carte.
- Une ville sans carte des ravines (Cilaos) n'a pas de galets dans ses lits de rivière.
- Neuf autres labos (plage, maloya, marché, fontaine, pluie…) prennent leurs sols dans `jeux/fontaine-labo/sols/` : ils ont reçu les nouvelles matières.

Tests : `tests/kwfx-sols.test.cjs`, `tests/kwfx-herbes.test.cjs`, `tests/sols-labo-browser.py`, `tests/papang-sols-browser.py`.

Sable deviné (31 déc. 2026) : sur la vraie carte de l'île, une couleur claire ne donne du sable de corail qu'au ras de la mer (moins de 5 m à l'Est, 9 m à l'Ouest) ou dans une zone d'estran relevée par l'IGN. Avant, une cour claire de Sainte-Rose devenait une plage.
