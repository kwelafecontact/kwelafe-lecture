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


## Mise à jour : besoins, livraisons et calendrier des fêtes

- **Catalogue** (`objets.js`) : environ 485 objets en 14 catégories (alimentation, légumes, fruits, viandes, épices, boissons, outils, semences, bois, matériaux, cuisine, linge, pêche et élevage, santé, fêtes et culte). Le joueur les possède tous.
- **Besoins** (`besoins.js`) : chaque foyer mange, brûle du bois, use ses outils et sa kaz. Il demande ce qui manque ; le joueur livre depuis « Commandes du village » (carnet du village) et est payé avec une marge de 25 %, à crédit si le foyer n'a plus de sous.
- **Conséquences** : sans outil, la tâche est impossible ; sans nourriture, faim puis mort (tombe) ; sans arrosoir, jardin flétri puis abandonné ; sans entretien, la kaz tombe en ruine et sa reconstruction demande des planches. Le Maître d'œuvre ne livre que les urgences.
- **Calendrier** : douze mois de 28 jours ; Pandialé, Nouvel an chinois, Cavadee, Aïd, choca, La Salette, lentilles, Dipavali, 20 désanm, Noël (en plus des fêtes vakoa et chouchou du week-end). Le feu d'artifice demande d'avoir été livré à la place.
- **À valider** : dates en jeu des fêtes, textes créoles, sources des fêtes Aïd, lentilles, choca, Salette (déroulé), 20 désanm et Noël.


## Mise à jour : règle d'espace, horloge et couleurs

- **Règle d'espace** (`placement.js`) : les éléments fixes ont leur place ; l'horloge et les messages passagers (toast, sauvegarde, ouvriers, alerte) prennent la première place libre ; l'aide se pose au-dessus de la barre de graines ; le moins important s'efface en cas de conflit. Test : `fp.audit()` renvoie une liste vide.
- **Règle d'espace du monde** (`jeu.js`, EMPRISES) : le décor et les pépites évitent la place, les lieux de culte, la boutique, les kaz, les bâtiments et les champs ; deux arbres ne se superposent pas.
- **Horloge** : heure, jour, date du mois de jeu, nombre d'habitants et fête du jour ; version compacte sur téléphone.
- **Couleurs** : saturation et contraste augmentés sur la scène. Les messages de patrimoine sont raccourcis (première phrase).

## Centre-bourg : boulangerie péi, mairie, pompiers, police

- Les villageois viennent demander un produit (boulangerie, mairie, boutik shinoi, marché forain) : c'est le joueur qui le leur vend depuis le carnet des commandes. Une commande non servie expire au bout de 8 heures de jeu et le villageois repart déçu.
- Les quatre services ont leurs besoins (`SERVICES` dans `commerces.js`) : le joueur doit les fournir. Sans eux : boulangerie fermée, mairie fermée, feu de cuisine non éteint (kaz détruite), voleur non arrêté.
- Boulangerie : gâteau patate, gâteau ti'son, gâteau manioc, bonbon piment, samoussa, bouchon, macatia... (sources : France.fr, Réunion Tourisme, Wikipédia). Textes de la mairie, des pompiers et de la police : à valider.
- Quartier est, route prolongée de la ferme (x 2200 à 2745, y 925). Emprises déclarées dans `EMPRISES_COMM`.

## Routes, lampadaires, parcs, mer réduite, sucrerie et anti-collision

- Lampadaires le long des routes principales, allumés de 18 h à 6 h (halo de lumière posé après la teinte de nuit). Trois parcs fleuris : fontaine à l'ouest, square à fontaine, grand jardin avec bassin au sud-est (`parcs.js`).
- Routes sinueuses (courbes lissées), sentiers en lacets, collines et montée à escalier.
- La mer est réduite : toute la côte sud-est devient terre (nouveaux champs de canne, fromagerie, pressoir, usine sucrière). Les points de pêche sont recalculés depuis la rive ouest.
- Usine sucrière du village : reçoit les cannes coupées, fait sucre et jus de canne pendant la campagne (juillet à décembre, source : Connaissance des énergies, DAAF) ; hors campagne la canne ne se stocke pas. Le joueur doit fournir le matériel (carnet des commandes). Ne pas confondre avec l'atelier « usine » du joueur (`saga.js`).
- Règle anti-collision : `fp.collisions()` renvoie `[]`. Toutes les maisonnettes sont en kaz créole avec un jardin fleuri devant.

## Règle des lampadaires et usine unique (2 déc. 2026)
- Un lampadaire ne se pose jamais sur un bâtiment, une place, la cascade ou un parc qui n'est pas le sien : `fp.lampesSurObjets()` doit renvoyer `[]`, comme `fp.collisions()`.
- La cascade a maintenant son emprise ; le parc de l'ouest est placé sous elle.
- L'usine du village et l'atelier usine du joueur ne font plus qu'une : la canne coupée est broyée à l'atelier (campagne de juin à décembre) et alimente sa réserve de bagasse.
