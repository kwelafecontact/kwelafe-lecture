# Fèrm Péi : la simulation de village lontan

Fichier : `public/jeux-3d/ferme-pei/vie.js` (une journée = 12 minutes, 1 heure de jeu = 30 s ; l'éclairage jour et nuit suit l'heure du jeu).

- **Phases** : nuit, réveil, travail, déjeuner, visites, soirée ; le samedi soir, bal au marché.
- **Métiers** (un ou deux par villageois) : canne, café, girofle, bois, soins des bêtes, marché, charrette.
- **Chaîne** : la canne coupée s'accumule au champ ; à 3, la charrette à bœufs la porte à la rhumerie. Le café, le girofle et la canne en surplus se vendent au marché lontan.
- **Événements** : arbre tombé sur la route (tout le village attend) ou roue de charrette cassée ; le joueur touche le repère pour débloquer. Le Maître d'œuvre ne les résout pas.
- **Maître d'œuvre** (actif par défaut) : les villageois libres récoltent, collectent et livrent les commandes sans toucher.
- **iakwfx** connaît trois principes : emploi du temps, événement bloquant, chaîne de production (drapeau `simulation` du catalogue).

Sources de conception : Stardew Valley (routines et versions de routine), RimWorld (incidents lisibles), époque : café (1715), canne au XIXe siècle, girofle introduit par Pierre Poivre, charrette à bœufs.
