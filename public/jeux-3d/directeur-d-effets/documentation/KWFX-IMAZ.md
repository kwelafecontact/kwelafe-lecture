# KwFX Imaz vivan : une image fixe de La Réunion qui vit

Module `jeux/paille-en-queue/lib/commun/kwelafe-fx-imaz.js` (`KwFX_IMAZ` 1.0), option `imaz` du Cœur (il demande `ombres-ile` et `nuit`), savoir inscrit par le module. Labo : `jeux/kwfx-imaz-labo/`. Dans le Directeur d'effets : labo « Illustrations vivantes », onglet « Gravure vivante » (section `#imaz`, cadre `imazCadre`, `KwDirecteurImaz`). Les onglets « Zones à toucher » (`fx.illustration`) et « Pour les livres » ne changent pas, le moteur non plus.

C'est un atelier, pas un jeu : ni score, ni minuteur, ni récompense, ni voix. Non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad. Aucun jeu ne s'en sert encore.

## La gravure

« Piton des Neiges. Vue prise de la Mare à Poule-d'Eau », Album de Salazie, planche 12. Dessin d'Antoine Roussin, lithographie de Charles Merme, imprimée à Saint-Denis, rue Saint-Joseph. La date, 1851, est gravée dans l'image, en bas à gauche ; la notice du catalogue en donne une autre. Exemplaire de la Wellcome Collection, n° 22706i, **domaine public** : https://wellcomecollection.org/works/ahg7zju7

La seconde gravure, « Piton des Neiges et eaux thermales de Salazie » (A. Roussin, Wellcome Collection 22704i, domaine public), sert d'exemple pour l'outil « Ton image à toi ».

## Ce qui est calculé

| Ce qu'on voit | D'où cela vient |
|---|---|
| La place de la montagne | La crête gravée est posée sur la vraie crête du relief de l'île (`outils/kwfx-imaz/decouper.py`). Image large de 48°, tournée vers le sud-ouest (221°). Écart moyen 0,52°, ressemblance 0,87. L'échelle verticale vaut 1,02 : Roussin n'a presque pas exagéré la hauteur, contrairement à l'habitude de l'époque. |
| Le soleil et l'ombre sur le Piton | La place du soleil vient de `KwFX_OMBRES_ILE`, l'éclairement et l'ombre portée du vrai relief, point par point. En juin à 17 h, il reste du soleil sur environ un cinquième de la montagne visible ; à 18 h, plus rien. |
| Les étoiles et la Lune | `KwFX_NUIT`, à leur vraie place au-dessus de la crête. |
| Les vagues de la mare | Une petite mare n'a pas la place de lever des vagues : croissance limitée par la longueur d'eau. |
| Un rond dans l'eau | Pesanteur et peau de l'eau ensemble : aucun rond ne va moins vite que 23 cm par seconde. |
| Un pas de côté | Chaque plan glisse selon sa distance : le buisson bouge, la montagne presque pas. |

## L'image

Six plans : le ciel, la montagne, la colline, l'eau, la végétation proche, les oiseaux. Ce qu'un plan cachait est rebouché avec la couleur des bords et le vrai grain de la pierre. Les feuilles fines gardent leur part de transparence. Au repos, l'image vivante et la gravure d'origine ne diffèrent que de 5,5 sur 255 en moyenne à la taille d'un téléphone (décaler la gravure d'un seul point donnerait déjà 11,7).

L'encre de teinte déborde du dessin noir en bas et à droite de la feuille de 1851 : c'est un décalage d'impression. Il est recadré ici.

Roussin n'a gravé qu'une petite part des ombres que donne le calcul. Loin de l'heure de départ, on n'en retire donc que cette part : sinon une ombre absente du dessin ferait une fausse lueur.

## S'en servir

```js
const V = await KwFX_IMAZ.creer({ canvas, scene: KwImazSalazie, dossier: 'img/', qualite: 1 });
V.regler({ mois: 6, heure: 17, vent: 12, brume: .2, pluie: 0, couleur: 0 });
V.maj(dt); V.rendre();          // dans la boucle
V.toucher(x, y);                // un doigt sur la mare
```

Ton image : `KwFX_IMAZ.sceneDe(image, zones, largeur, hauteur)`, avec une valeur par point (0 le ciel, 1 le loin, 2 l'eau, 3 le proche). Peindre large suffit, le bord s'approche du vrai contour. Il n'y a alors pas de vrai relief derrière : l'heure change la lumière, elle ne porte pas d'ombre sur la montagne.

Pour un livre : `KwFX_IMAZ.page({ images, alt })` rend une page sans JavaScript, avec un bouton de 44 points par moment, loin des bords pour ne pas tourner la page dans Apple Books. Non essayée dans Apple Books.

`?imaz=0` coupe le rendu et laisse la gravure fixe. Labo : `?pause=1`, `?qualite=0|1|2`, `?moment=origine|brume|nuages|averse|soir|nuit`.

## Règles

- N'animer qu'une image dont on a le droit de se servir ; écrire l'auteur, la date et le droit à l'écran.
- Dire ce qui est de 1851 et ce qui est ajouté aujourd'hui (couleurs, pluie, étoiles, mouvement).
- Ne pas présenter la place du dessinateur ni l'heure gravée comme prouvées.
- Après un changement de découpage : relancer `python3 -I outils/kwfx-imaz/decouper.py`, puis regarder les feuilles fines contre le ciel.

## Limites

- La crête ne suffit pas à retrouver la place exacte du dessinateur : quelques centaines de mètres près.
- Les ombres gravées ressemblent un peu plus à celles du matin (0,11 au mieux) : trop peu pour une preuve.
- Distances des arbres, longueur d'eau face au vent, nuages de la journée et couleurs du lavis : repères.
- Les oiseaux glissent et battent des ailes, ils ne sont pas redessinés. L'espèce n'est pas dite, le dessin ne permet pas de trancher.
- Coût sur tablette non mesuré ; son non écouté (il vient de `KwFX_AMBIANCE`, lancé par le Directeur).

## Tests

`tests/kwfx-imaz.test.cjs` (calcul, sans image), `tests/imaz-labo-browser.cjs` (labo, captures dans `tests/captures-imaz/`), `tests/directeur-imaz-browser.py`, `tests/artefact-imaz-browser.cjs`.
