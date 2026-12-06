# Marcher sur l'île : mode survie (V1)

Statut : non Stable, non testé sur iPhone/iPad (testé seulement dans Chrome sans écran). Pas de jeu éducatif validé par un enseignant.

Principe : l'île avant la colonisation (inhabitée jusqu'en 1663). Le joueur est un naufragé et doit tenir trois nuits. Mode libre (ancienne marche) : `index.html?libre=1`.

Fichiers : `survie.js` (jeu), `lite.js` (monde léger, branche `host.extra`), `kwwalker.js` (inchangé).

Ce qui est implémenté : soif, faim, énergie, santé ; jour et nuit (1 jour = 7 min) ; mares d'eau douce, bois, palmistes, lataniers, graines à planter ; tortues géantes, solitaire (ibis), oiseau bleu ; feu, cuisson, abri, sommeil ; équilibre de l'île (les animaux deviennent rares si on les chasse trop) ; carnet (objectifs, découvertes, histoire) ; flèche vers la mare la plus proche.

Limites : mares, arbres et animaux sont tirés au hasard (pas une carte réelle) ; pas de collision avec les arbres ; la texture du sol montre encore les villes actuelles ; pas de son ; sauvegarde limitée au carnet et aux objectifs ; pas de bâtiments ni de routes (le monde léger n'en charge pas).

Sources : IEDOM (rapport annuel 2020), archeologie.culture.gouv.fr (Océan Indien), HAL Université de La Réunion (Coevoet et Desport), liste rouge France faune de La Réunion, Atlas Obscura (Albert), Wikipédia (tortue géante, ibis de La Réunion, râle).

Prévu (petit à petit) : animaux marins, fruits comestibles, pêche, cyclone, relief et rivières réels, sons, vrai navire, sauvegarde complète.


## KwFX dans la survie (lot 1, 6 déc. 2026)
Pont `kwfx-lien.js` : charge KwFX depuis `../commun/` (rien n'est copié, aucun fichier KwFX modifié). Si un module manque, le jeu continue.
Branché (testé en navigateur sans appareil réel) :
- **Sons et mise en scène** (noyau 5.8) : boire, couper, attraper, feu, abri, carnet, objectifs ; échantillons oiseau, vent, bulles, impact.
- **Météo péi** (`fx.meteo`) : pluie et orage selon un tirage déterministe par bloc de 3 h ; la pluie remplit la soif, assombrit la lumière et rapproche le brouillard. Fiche du carnet « La pluie des tropiques ».
- **Mixage** : le son s'étouffe quand un panneau est ouvert.
- **Gouverneur de qualité** : palier 0 à 5 mesuré sur l'appareil ; en dessous de 0,6 les papillons ne sont pas créés.
- **Papillons 3D** (`insectes3d`) : papillon La Pâture (propre à La Réunion), monarque, citron ; fiche du carnet.
Limites : étalonnage de rendu, flore 3D, lucioles, aventures iakwfx et mer (module marine) non encore branchés ; la pluie 2D de KwFX est dessinée au-dessus de la 3D ; le calque de nuages 2D est masqué. Sons non écoutés sur appareil. Non Stable, non testé sur iPhone/iPad, aucun déploiement.
