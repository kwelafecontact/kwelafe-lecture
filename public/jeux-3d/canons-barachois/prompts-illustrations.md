# Canons du Barachois : prompts d'illustrations pour ChatGPT

## Comment les utiliser
1. Colle d'abord le BLOC STYLE, puis le prompt de l'objet. Garde la même conversation ChatGPT pour toute la série, afin que le style reste identique.
2. Demande toujours un PNG à fond transparent (sauf le mur). Si le fond n'est pas transparent, redemande : « Même image, fond totalement transparent, sans ombre portée au sol. »
3. Nomme les fichiers exactement comme indiqué et envoie-les moi : je les place dans `assets/` (ou dépose-les toi-même). Le jeu les utilise tout seul. Si un fichier manque, le jeu garde son dessin actuel.
4. Aucun texte, aucune lettre, aucun filigrane dans les images.

## BLOC STYLE (à coller en premier)
Style : illustration de jeu vidéo semi-réaliste, peinture numérique douce façon aquarelle-cartoon premium, contours lisses, couleurs chaudes et lumineuses, lumière de plein soleil tropical venant du haut gauche, ombres douces. Ambiance historique XVIIIe et début XIXe siècle, océan Indien, île Bourbon (La Réunion). Détails nets mais lisibles même en petit sur un écran de téléphone. Aucun texte. Composition centrée, objet entier visible, sans le couper.

## 1. Mur de rempart : `mur.png`
Format 1536x1024, image à répéter en mosaïque (tileable), SANS transparence.
Prompt : « Texture de mur de fortification en grosses pierres de taille de basalte clair et de corail ocre, vue de face, parfaitement à plat, sans perspective. Joints de mortier visibles, quelques pierres plus claires ou plus sombres, légères fissures, un peu de mousse et de sel marin. Les bords gauche/droite et haut/bas doivent se raccorder parfaitement pour être répétés sans couture. Pas de fenêtre, pas d'objet, pas d'ombre dirigée. »

## 2. Canon : `canon.png` (inspiré des canons du Barachois de Saint-Denis)
Format 1024x1536, fond transparent.
Astuce : joins à ChatGPT une de TES photos des canons du Barachois (de face ou de trois-quarts arrière) et ajoute « Prends cette photo comme référence exacte pour la forme et la couleur du canon. » C'est le plus fidèle.
Prompt : « Un vieux canon de fortification en fonte noire, chargé par la bouche, comme ceux alignés face à la mer sur le front de mer du Barachois à Saint-Denis de La Réunion : tube court et épais, anneau de renfort à la culasse, bouche légèrement évasée en tulipe, bouton arrondi (cascabel) à l'arrière, patine noire mate avec de petites traces de rouille et de sel marin. Vu de dos et légèrement de dessus, DROIT et pointé vers le haut de l'image : la bouche est tout en haut, le bouton de culasse en bas. Uniquement le tube : pas d'affût, pas de roues, pas de personnage, pas de fumée. Centré, symétrique, reflets métalliques doux. »

## 3. Navires (10 fichiers dans `navires/`)
Pour tous : format 1536x1024, fond transparent, vue de côté (profil) avec un très léger trois-quarts, PROUE (avant) TOUJOURS TOURNÉE VERS LA DROITE de l'image, voiles gonflées par le vent, navire entier visible, un peu d'écume à la ligne de flottaison et rien d'autre que le navire (pas de mer, pas de ciel). Mâts et haubans bien visibles. Aucun nom écrit sur la coque.

Ajoute à chaque prompt : « Fond transparent, proue vers la droite, sans mer ni ciel. »

- `sloop.png` : « Petit sloop pirate rapide, un seul mât avec grande voile aurique et foc triangulaire, coque sombre bordée de rouge sombre, voiles en toile crème un peu rapiécée, petit pavillon noir à tête de mort au sommet du mât. »
- `brig.png` : « Brigantin pirate à deux mâts, voiles carrées crème et rapiécées, coque brun très sombre avec bande rouge, quelques sabords noirs, pavillon pirate noir à tête de mort en haut. »
- `vict.png` : « Grand navire pirate de 40 canons nommé dans le jeu Le Victorieux : trois mâts, nombreuses voiles carrées, gaillard d'arrière décoré avec fenêtres éclairées, coque noire avec grande bande dorée, sabords ouverts avec canons visibles, gros pavillon noir à tête de mort. Aspect imposant et menaçant. »
- `schoon.png` : « Goélette britannique rapide à deux mâts, voiles auriques blanches très propres, coque noire avec fine bande blanc crème, pavillon britannique (Union Jack) à l'arrière. »
- `otter.png` : « Sloop de guerre britannique à deux mâts à voiles carrées blanches, coque noire avec bande jaune, quelques sabords, pavillon britannique (Union Jack). Style militaire propre et ordonné. »
- `frigate.png` : « Frégate britannique de 38 canons, trois mâts, voiles carrées blanches nombreuses, coque noire avec double bande jaune ocre, sabords en damier, gaillard d'arrière avec fenêtres, pavillon britannique (Union Jack). »
- `transp.png` : « Navire de transport de troupes britannique, coque large et haute en bois brun, deux mâts à voiles carrées blanc crème, pont encombré de caisses et de barques de débarquement posées en travers, quelques silhouettes de soldats en veste rouge très petites, pavillon britannique. »
- `rais.png` : « Vaisseau de ligne britannique de 64 canons nommé dans le jeu HMS Raisonnable : trois mâts très hauts, voiles carrées blanches en grand nombre, coque noire avec trois bandes jaunes, deux rangées de sabords, gaillard d'arrière haut avec fenêtres, pavillon britannique (Union Jack). Impression de puissance. »
- `boad.png` : « Frégate de guerre britannique nommée dans le jeu HMS Boadicea : trois mâts, voiles blanches, coque noire à bande jaune, sabords nets, figure de proue dorée, pavillon britannique (Union Jack). Plus élancée que le vaisseau de ligne. »
- `marchand.png` : « Navire marchand ami français, coque ventrue en bois brun chaud avec bande crème, deux mâts à voiles carrées blanches, tonneaux et caisses sur le pont, pavillon tricolore bleu blanc rouge. Aspect pacifique et accueillant, sans canons visibles. »

## Conseils
- Si un navire est trop grand ou trop petit dans le jeu, je règle sa taille : inutile de refaire l'image.
- Garde une marge vide d'environ 5 % autour de chaque navire.
- Pour un style plus cohérent, demande à ChatGPT : « Garde exactement le même style, les mêmes couleurs et la même lumière que le navire précédent. »
