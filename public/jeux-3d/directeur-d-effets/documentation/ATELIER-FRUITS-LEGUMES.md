# Atelier fruits et légumes de La Réunion (10 décembre 2026)

Page `jeux/atelier-fruits-legumes/index.html` (un seul fichier, three.js local `jeux/commun/three.module.js`), intégrée au Directeur d'effets (section « Fruits et légumes »).

## Contenu
- 41 modèles : 29 fruits et 12 légumes. Corps de révolution (profil, creux, lobes, courbure) avec texture de peau fabriquée par le code (alvéoles du letchi, losanges de l'ananas, écailles de la pitaya, grains de la fraise, etc.), relief, brillance, queue, calice, feuilles, couronne.
- Coupe en deux : peau, chair, noyau, graines, quartiers ou couches selon l'espèce.
- Gouttes de jus, rotation au glisser (doigt ou souris), recherche, filtre fruits ou légumes, au hasard.
- Pour 14 fruits, l'illustration de `jeux/koup-koup-fruits-pei/` s'affiche à côté de la fiche pour comparer.

- Bouton « Sur la plante » (letchi, mangue, tamarin, banane, coco) : affiche la vraie plante de `flore3d` (labo Plante 3D, même origine) chargée de fruits, pour voir le fruit à sa place.
- Les fruits de `flore3d` sont de petites boules à l'échelle d'un arbre : les formes détaillées de l'atelier sont donc gardées pour le fruit seul.

## Limites
- Rendu fabriqué par le code : proche des vrais fruits mais pas photographique. Une fidélité photo demande les illustrations de KWélafé en références.
- Textes courts à relire avant publication. Noms créoles volontairement absents (graphie de l'Académie à vérifier).
- Aucune voix, aucune animation coupée par « Réduire les animations ».
- Mesuré dans Chromium en rendu logiciel seulement, non testé sur iPhone/iPad. Non Stable, aucun déploiement certifié.

Test : `tests/atelier-fruits-legumes-browser.py`.

## Lot 3 : plus de détail (10 décembre 2026)
Maillage plus fin (160 x 130), textures de peau 1,5 fois plus grandes, grain fin et micro-relief sur toute la peau, cicatrice de la queue et reste de fleur, cellules du letchi variées, nouvelles couches `bloom` (voile cireux), `lenticels` (pores) et `fuzz` (duvet de la pêche), chair de la coupe avec grain de pulpe, reflets humides et liseré, bruit de forme périodique (plus de couture sur le coco), léger éclat sous la peau. Zoom à la molette ou à deux doigts. Limite : tout reste fabriqué par le code, ce n'est pas une photo ; pour coller davantage à un fruit précis, ses illustrations servent de référence. Test : `tests/atelier-fruits-legumes-browser.py`. Non Stable, mesuré en rendu logiciel dans Chromium, non testé sur iPhone/iPad.
Maillage plus fin (160 x 130), textures de peau 1,5 fois plus grandes, grain fin et micro-relief sur toute la peau, cicatrice de la queue et reste de fleur, cellules du letchi variées, nouvelles couches `bloom` (voile cireux), `lenticels` (pores) et `fuzz` (duvet de la pêche), chair de la coupe avec grain de pulpe, reflets humides et liseré, bruit de forme périodique (plus de couture sur le coco), léger éclat sous la peau. Zoom à la molette ou à deux doigts. Limite : tout reste fabriqué par le code, ce n'est pas une photo ; pour coller davantage à un fruit précis, ses illustrations servent de référence. Test : `tests/atelier-fruits-legumes-browser.py`. Non Stable, mesuré en rendu logiciel dans Chromium, non testé sur iPhone/iPad.

## Lot 4 : couleurs recalées sur le livre de KWélafé (10 décembre 2026)
Références : planches photo du fichier « Visuel pour jeu » (letchi p.110, ananas p.114, mangues p.118 à 121, avocat p.126, pitaya p.129). Letchi rouge corail, mangue rouge-orangé sur fond jaune, ananas plus haut et orangé avec couronne bleu-vert, avocat vert moyen taché de brun, pitaya à écailles plus nombreuses. Les photos ne sont pas copiées dans le dépôt. Restent à recaler sur le livre : papaye, goyave, longani, tamarin, agrumes, légumes. Limite : la mangue reste moins rouge que la photo.

## Lot 5 : mode Photo (10 décembre 2026)
Les modèles fabriqués par le code ne convainquaient pas. Le bouton « Photo » (actif par défaut) affiche les vraies photos détourées du fichier « Visuel pour jeu » de KWélafé (dossier `photos/`, 47 images en WebP, 29 fruits et légumes, entier et coupé quand la photo existe) : 9 plans superposés donnent un léger volume, balancement doux et glisser pour tourner (limité à environ 55 degrés, une photo n'a pas de dos). « Couper en deux » bascule sur la photo coupée. Sans photo (passion, mandarine, carambole, coco, jujube, corossol, jaque, bibasse, fraise, pêche, radis, haricot vert), le modèle 3D reste. Le bouton Photo revient aux modèles 3D, y compris les gouttes. Source : photos du livre, usage interne au Studio. Test : `tests/atelier-fruits-legumes-browser.py`. Non Stable, non testé sur iPhone/iPad.

## Lot 7 : six espèces de plus en mode Photo (10 décembre 2026)
Coco, corossol, bibasse, jujube, pêche et fraise (photos du livre de KWélafé, pages 117, 165, 167, 185, 206 et 214) rejoignent le mode Photo. Jujube, pêche et fraise utilisent la même photo pour l'entier et la coupe. Restent sans photo (modèle fabriqué par le code) : fruit de la passion, mandarine, carambole, jaque, radis, haricot vert. Aucun moteur modifié. Non Stable, mesuré dans Chromium seulement.

## Rendu « Plein air » et « Macro » (21 décembre 2026)
Bouton « Rendu » sur les modèles 3D : le fruit posé sur une natte de vacoa, sous le ciel et le soleil de l'heure (KwFX Chaîne). Le studio reste le rendu de départ et celui du mode Photo. Corrigé au passage : le plan de coupe suit le fruit, et la queue ne flotte plus au-dessus d'un fruit coupé. Détails et limites : `documentation/KWFX-CHAINE.md` (Atelier Fruits et légumes et Atelier d'objets 3D). `?chaine=0` rend l'atelier d'avant. Non Stable, non testé sur iPhone/iPad.

Depuis le Directeur d'effets (finitions du 21 décembre 2026) : la section « Fruits et légumes » a un bouton « Plein air ». Il quitte la photo si elle est affichée, montre le modèle 3D sous le ciel, et un second appui ramène au studio. Contrôlé par `tests/atelier-fruits-legumes-browser.py`.
