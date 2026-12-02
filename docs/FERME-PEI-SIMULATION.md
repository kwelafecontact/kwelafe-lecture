# Fèrm Péi : la simulation de village lontan

Fichier : `public/jeux-3d/ferme-pei/vie.js` (une journée = 12 minutes, 1 heure de jeu = 30 s ; l'éclairage jour et nuit suit l'heure du jeu).

- **Phases** : nuit, réveil, travail, déjeuner, visites, soirée ; le samedi soir, bal au marché.
- **Métiers** (un ou deux par villageois) : canne, café, girofle, bois, soins des bêtes, marché, charrette.
- **Chaîne** : la canne coupée s'accumule au champ ; à 3, la charrette à bœufs la porte à la rhumerie. Le café, le girofle et la canne en surplus se vendent au marché lontan.
- **Événements** : arbre tombé sur la route (tout le village attend) ou roue de charrette cassée ; le joueur touche le repère pour débloquer. Le Maître d'œuvre ne les résout pas.
- **Maître d'œuvre** (actif par défaut) : les villageois libres récoltent, collectent et livrent les commandes sans toucher.
- **iakwfx** connaît trois principes : emploi du temps, événement bloquant, chaîne de production (drapeau `simulation` du catalogue).

Sources de conception : Stardew Valley (routines et versions de routine), RimWorld (incidents lisibles), époque : café (1715), canne au XIXe siècle, girofle introduit par Pierre Poivre, charrette à bœufs.


## Mise à jour : place du village, fêtes, barques, champs, âme des villageois

- **Place du village** (autour du marché) : pavés, kiosque à musique, guirlandes lumineuses la nuit. Fêtes du week-end selon la semaine de jeu : fèt vakoa (Saint-Philippe, août) et fèt shoushou (Hell-Bourg, Salazie). Les villageois tressent, mangent, dansent ; le soir, feu d'artifice.
- **Barques de pêche** : environ 5,50 m x 1,30 m, en bois peint, étrave relevée, hors-bord, caisse isotherme, bidon, lignes, bouées, lampe de pêche-cavale. Échouées sur la plage, mises à l'eau par les pêcheurs (source : Ifremer, Biais et Taquet).
- **Vrais champs** : fond de champ par zone, sillons continus d'une parcelle à l'autre, talus d'herbe ; fleurs sauvages qui germent au hasard.
- **Âme des villageois** (`ame.js`) : caractère (courage, sociabilité, ardeur au travail, goût de la fête, piété, gourmandise), besoins (faim, fatigue), sentiments (peur, joie, tristesse, colère), souvenirs. Peur pendant l'orage et le cyclone, joie pendant les fêtes. Les sentiments changent les choix, la vitesse et les paroles. Le Maître d'œuvre ne donne pas de travail à quelqu'un de terrorisé ou épuisé. Tout tourne dans le navigateur, sans réseau.
- **iakwfx** connaît cinq nouveaux principes : âme des villageois, place et fêtes, patrimoine et coutumes, économie locale, vrais champs.
- **À valider** : tous les textes créoles (paroles des sentiments, fêtes, boutique) avec la graphie de l'Académie de La Réunion ; le calendrier de fêtes en jeu est une abstraction (une semaine de jeu), pas les dates réelles.
