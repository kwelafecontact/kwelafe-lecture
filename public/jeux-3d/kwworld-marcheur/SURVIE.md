# Marcher sur l'île : mode survie (V1)

Statut : non Stable, non testé sur iPhone/iPad (testé seulement dans Chrome sans écran). Pas de jeu éducatif validé par un enseignant.

Principe : l'île avant la colonisation (inhabitée jusqu'en 1663). Le joueur est un naufragé et doit tenir trois nuits. Mode libre (ancienne marche) : `index.html?libre=1`.

Fichiers : `survie.js` (jeu), `lite.js` (monde léger, branche `host.extra`), `kwwalker.js` (inchangé).

Ce qui est implémenté : soif, faim, énergie, santé ; jour et nuit (1 jour = 7 min) ; mares d'eau douce, bois, palmistes, lataniers, graines à planter ; tortues géantes, solitaire (ibis), oiseau bleu ; feu, cuisson, abri, sommeil ; équilibre de l'île (les animaux deviennent rares si on les chasse trop) ; carnet (objectifs, découvertes, histoire) ; flèche vers la mare la plus proche.

Limites : mares, arbres et animaux sont tirés au hasard (pas une carte réelle) ; pas de collision avec les arbres ; la texture du sol montre encore les villes actuelles ; pas de son ; sauvegarde limitée au carnet et aux objectifs ; pas de bâtiments ni de routes (le monde léger n'en charge pas).

Sources : IEDOM (rapport annuel 2020), archeologie.culture.gouv.fr (Océan Indien), HAL Université de La Réunion (Coevoet et Desport), liste rouge France faune de La Réunion, Atlas Obscura (Albert), Wikipédia (tortue géante, ibis de La Réunion, râle).

Prévu (petit à petit) : animaux marins, fruits comestibles, pêche, cyclone, relief et rivières réels, sons, vrai navire, sauvegarde complète.
