# Audit général de Fèrm Péi (2 déc. 2026)

## Ce qui perdait le joueur
1. Au départ, un gros message d'accueil recouvrait l'écran, sans lien avec l'état réel de la partie (il restait même après avoir joué).
2. Aucun objectif unique : commandes, étoiles, village, météo, alertes arrivaient en même temps.
3. Le bouton « Commandes » est replié sur téléphone, rien n'indiquait de le toucher.
4. Le salut disait « Bon après-midi » à 6 h du matin (il lisait l'heure du téléphone, pas celle du jeu).
5. Le menu compte 46 boutons sans mode d'emploi.

## Ce qui a été fait
- **Guide d'objectifs** (bandeau en bas, au-dessus des graines) : une seule consigne à la fois, calculée d'après ce que le joueur a réellement fait : récolter, semer, livrer une commande, nourrir les poules, livrer 3 commandes, monter de niveau. Il ne devient jamais faux.
- **Bouton « Aide »** : cinq cartes courtes (cultiver, livrer, soigner, transformer, le village vit seul).
- Salut du jeu aligné sur l'heure du jeu.
- Canne : la charrette à bœufs (en campagne) et une brouette font des allers-retours entre les champs de canne et l'usine ; la canne livrée arrive dans le grenier du joueur et alimente l'atelier usine.
- Règles automatiques (tests) : zéro collision entre bâtiments, aucun bâtiment sur une route (`fp.routesCachees()`), aucun lampadaire sur un décor (`fp.lampesSurObjets()`), ruches sur l'herbe.

## Reste à faire
- Rendre le menu à 46 boutons plus court (regrouper par thèmes, masquer ce qui se débloque plus tard).
- Test sur un vrai iPad / iPhone avec un joueur qui découvre le jeu.
- Mode « problèm » : expliquer la bâche avant le premier coup de vent.
