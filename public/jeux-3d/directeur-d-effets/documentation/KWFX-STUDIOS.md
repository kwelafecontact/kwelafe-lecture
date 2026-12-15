# KwFX Studios : 100 techniques de grands studios (12 décembre 2026)

Demande de KWélafé : améliorer KwFX avec 100 améliorations inspirées des plus grands studios de production, et ajouter ces nouvelles expériences au Directeur d'effets.

## Ce qui est livré

- Module `jeux/paille-en-queue/lib/commun/kwelafe-fx-studios.js` (`KwFX_STUDIOS`, copie dans `jeux/kwfx-studios-labo/`) : 100 fiches en 10 familles, un rendu de démonstration, un conseiller, un générateur de fiche à copier et des petites fonctions réutilisables (`KwFX_STUDIOS.maths`).
- Labo `jeux/kwfx-studios-labo/index.html` : chaque technique rejouée sans (à gauche) et avec (à droite), intensité réglable, mélange de techniques, conseiller, copie de la fiche.
- Section « Studios » du Directeur d'effets (`#studios`, carte dans l'espace de production) : boutons « Au hasard » et mélanges par type de jeu (quiz, memory, course, match-3, ferme, atelier, plateforme), public petits ou grands, mode « Mi vé zoué trankil ».
- Module déclaré en option dans le Cœur (`KwFX_COEUR`, `id: studios`, jamais dans le socle : 87 Ko).

## Ce que c'est, et ce que ce n'est pas

- Ce sont des recettes inspirées de pratiques décrites publiquement (conférences, articles, guides d'interface). Aucun code, aucune image, aucun son d'un studio n'est repris. La colonne « Inspiration » dit d'où vient l'idée, pas que le studio utilise exactement ce réglage.
- Ce sont des démonstrations sur une scène d'essai (un letchi qui saute sur un coco), pas des effets déjà branchés dans un jeu. Pour les employer : `KwFX_STUDIOS.conseiller({ type, public, mode })`, puis reprendre le réglage de la fiche et, si utile, `KwFX_STUDIOS.maths`.
- La famille « Contrôle » (coyote, tampon d'appui, saut variable…) est montrée par des schémas animés : ces réglages sont invisibles à l'écran.
- Mesuré dans Chromium seulement. Rien n'a été mesuré sur iPhone ni iPad. Les fiches de récompense n'ajoutent aucune récompense cachée, aucune voix, aucun minuteur culpabilisant.
- Les chiffres des fiches sont des points de départ à régler jeu par jeu avec le Maître de jeu (iakwfx), pas des vérités mesurées sur des joueurs.

## Les 100 techniques

### Impact (Vlambeer, Capcom, Nintendo)

Faire sentir le choc : tremblement, arrêt sur impact, éclats, onomatopées.

| Technique | Inspiration | Réglage | Idée à La Réunion |
|---|---|---|---|
| Tremblement directionnel | Vlambeer (conférence « The Art of Screenshake ») | Durée 0,3 s, amplitude 0,18 u en horizontal et 0,09 u en vertical, décroissance au carré, proportionnel à la force du coup. Jamais en continu. | Coup de machette dans la canne : la caméra secoue court, surtout dans le sens du coup. |
| Arrêt sur impact | Jeux de combat (Capcom) et action | Geler l'image 3 à 5 images (0,09 s) au contact, puis reprendre. Donne de la résistance au coup. | Le coco résiste une fraction de seconde avant de céder. |
| Ralenti de victoire | Cinéma d'action, repris par Naughty Dog et Rocksteady | Ralentir à 35 % pendant 0,5 s après le geste décisif, puis reprendre la vitesse normale. | Le dernier coco qui tombe du cocotier, au ralenti. |
| Coup de zoom | Pratique courante du jeu d'action (champ de vision) | Zoom de 10 % au contact, retour en 0,45 s, centré sur le point d'impact. | Zoom sur le lagon quand la baleine saute. |
| Recul du héros | Nintendo, Capcom | Le héros recule d'environ 1 u puis revient (poussée rapide, retour lent). Le recul dit le poids du choc. | Le letchi rebondit en arrière contre le coco. |
| Flash d'impact | Jeux d'action et de combat | Le coco passe au blanc pendant 0,2 s, le héros pendant 0,12 s : on voit tout de suite que le coup a porté. | Le coco blanchit au moment de la coupe. |
| Étincelles directionnelles | Vlambeer, Capcom | 14 traits jaunes projetés vers le haut, 0,45 s, longueur 0,25 u, sans gravité. | Étincelles dorées sur la lame du coupe-canne. |
| Onde de choc | Jeux d'action (anneau d'impact) | Un anneau qui grandit de 0,2 à 2,8 u en 0,5 s en s'effaçant et en s'amincissant. | Un anneau dans l'eau quand le galet tombe dans la ravine. |
| Débris qui retombent | Jeux de plateforme et d'action | 10 morceaux lancés vers le haut, gravité 14 u/s², durée 0,9 s. | Éclats de coque de coco et morceaux de canne. |
| Onomatopée créole | Manga et jeux d'action (Capcom, Platinum) | Un mot (« POKk ! » dans la graphie choisie par KWélafé) qui apparaît avec un rebond (ressort) et s'efface en 0,7 s, incliné de 7°. | POKk ! à la coupe, FIOUu !!! pour le paille-en-queue. |

### Animation (Disney, Pixar, Nintendo)

Les principes d'animation appliqués au jeu : écrasé-étiré, anticipation, ressort.

| Technique | Inspiration | Réglage | Idée à La Réunion |
|---|---|---|---|
| Écrasé et étiré | Disney (les 12 principes de l'animation), Pixar | En l'air le héros s'étire de 28 % dans le sens du mouvement, à l'atterrissage il s'écrase de 32 % puis rebondit. Le volume reste constant : si x grandit, y rétrécit. | Le letchi qui saute s'étire, puis s'écrase sur le sol. |
| Anticipation | Disney, Pixar, Nintendo | Avant le saut : 0,3 s de flexion (hauteur -30 %, largeur +22 %) et un léger recul. Le joueur lit le geste avant qu'il arrive. | Le tangue se ramasse avant de bondir. |
| Dépassement et ressort | Disney (« overshoot »), interfaces Apple | Le coco est poussé de 0,5 u, dépasse puis revient en 0,8 s (ressort amorti, 3 oscillations par seconde). | Le coco qui oscille puis se pose. |
| Suite du mouvement | Disney (« follow through ») | La feuille du letchi traîne derrière le corps : elle s'incline selon la vitesse puis oscille 0,7 s après l'arrêt. | La feuille de letchi vit à son rythme. |
| Chevauchement | Disney (« overlapping action ») | Trois pétales de hibiscus suivent le héros avec 0,05 s, 0,10 s et 0,15 s de retard : chaque partie arrive à son heure. | Pétales de hibiscus qui suivent la fillette. |
| Arcs de trajectoire | Disney (« arcs ») | Les mouvements naturels suivent des courbes : le héros s'incline le long de la tangente (60 % de la pente) et la trajectoire est tracée en pointillés. | Le saut du bichique dans la cascade suit un arc. |
| Ralenti à l'entrée et à la sortie | Disney (« slow in, slow out ») | Le mouvement démarre et finit doucement (courbe lissée 3t²-2t³) au lieu d'aller à vitesse constante. | Le car jaune démarre et s'arrête en douceur. |
| Exagération | Disney (« exaggeration ») | À l'instant fort : héros +35 % pendant 0,5 s et coco incliné de 0,5 rad. Un mouvement exagéré se lit mieux sur un petit écran. | Le coco qui valse quand on le frappe. |
| Mise en scène | Disney (« staging »), cinéma | Assombrir le décor de 55 % autour du point d'action pendant 0,9 s : l'œil ne regarde que ce qui compte. | Projecteur sur la bonne réponse du quiz. |
| Respiration au repos | Nintendo, jeux de personnages | Au repos, le personnage gonfle de 4 % en 1 s : un personnage immobile paraît vivant, jamais figé. | Le paille-en-queue perché respire doucement. |

### Contrôle (Maddy Makes Games (Celeste), Nintendo, Team Cherry)

Les réglages invisibles qui rendent un jeu juste et généreux (montrés en schémas animés).

| Technique | Inspiration | Réglage | Idée à La Réunion |
|---|---|---|---|
| Temps de coyote (schéma) | Celeste (Maddy Makes Games), jeux de plateforme | Accepter le saut jusqu'à 0,1 s après avoir quitté le bord. Le joueur n'a jamais l'impression que le jeu a triché. | Sauter du bord d'une ravine, même une fraction trop tard. |
| Tampon d'appui (schéma) | Celeste, Hollow Knight (Team Cherry) | Garder en mémoire un appui fait 0,12 s avant l'atterrissage et sauter dès le contact avec le sol. | Le joueur appuie un peu tôt : le coup part quand même. |
| Saut à hauteur variable (schéma) | Super Mario (Nintendo), Celeste | Appui court (moins de 0,15 s) = saut bas, appui long = saut haut. Couper la vitesse de montée de 50 % au relâchement. | Sauter pardessus un galet ou un tronc. |
| Accélération douce (schéma) | Nintendo, Celeste | Atteindre la vitesse max en 0,2 s et s'arrêter en 0,1 s : on sent l'inertie sans perdre le contrôle. | Le car péi qui prend de la vitesse. |
| Aide à la visée (schéma) | Jeux sur écran tactile (Supercell, Rovio) | Dans un rayon de 1,2 u autour de la cible, le doigt est attiré de 60 % : le joueur réussit quand il a bien visé, même un peu à côté. | Viser le bon fruit au doigt sans frustration. |
| Collision généreuse (schéma) | Nintendo, Supercell | La zone qui compte est 20 % plus petite que le dessin pour les dangers, 20 % plus grande pour les objets à ramasser. | Frôler une guêpe sans être piqué. |
| Caméra qui anticipe | Jeux de plateforme (Nintendo, Moon Studios) | La caméra se décale de 0,8 u vers l'avant du déplacement, pour voir ce qui arrive. | Voir la route avant le car. |
| Caméra amortie | Jeux de plateforme et d'action | La caméra rattrape le héros avec 0,15 s de retard (lissage exponentiel) : moins de saccades, plus de profondeur. | Suivre le paille-en-queue sans à-coups. |
| Correction de coin (schéma) | Celeste, Super Mario | Si le héros accroche un coin de moins de 0,3 u, le jeu le décale au lieu de le bloquer. | Passer entre deux rochers sans rester coincé. |
| Glisser plutôt que toucher (schéma) | Jeux tactiles (Supercell, Nintendo, Rovio) | Le doigt traîne le héros avec un ressort (raideur 14, amortissement 0,8) : le glissé donne du contrôle continu, le toucher seul est ressenti comme saccadé. | Glisser le car péi le long de la route de la côte. |

### Récompense (Supercell, Rovio, King)

Faire fêter une réussite sans pression : coffres, étoiles, séries, collection.

| Technique | Inspiration | Réglage | Idée à La Réunion |
|---|---|---|---|
| Coffre qui s'ouvre | Supercell (Clash Royale, Brawl Stars) | Le coffre tremble 0,5 s (anticipation), puis le couvercle s'ouvre à 70° dans un éclat de lumière et le letchi précieux jaillit. Pas d'achat, pas de hasard caché. | Le coffre du trésor de la Buse. |
| Compteur qui roule | Jeux mobiles (Supercell, King) | Le nombre monte de 0 à la valeur finale en 1,2 s avec une courbe lissée, et le chiffre pulse à chaque saut. | Les letchis gagnés qui s'additionnent. |
| Combo qui monte | Jeux d'arcade (Capcom), King (Candy Crush) | À chaque réussite enchaînée le badge grossit avec un rebond et passe du jaune à l'orange puis au rouge. L'échec ne punit pas : le combo repart de 1. | Trois fruits coupés d'affilée. |
| Étoiles une par une | Rovio (Angry Birds) | Trois étoiles apparaissent à 0,3 s d'écart, chacune avec un rebond, plus grosse que la précédente. | Trois étoiles à la fin d'un niveau. |
| Pluie de letchis | Jeux mobiles (King, Supercell) | 24 letchis tombent du haut, rebondissent une fois à 40 % de leur chute et disparaissent après 1,6 s. | La récolte des letchis en décembre. |
| Série et flamme | Duolingo, Supercell | Un compteur de jours avec une flamme qui vacille (amplitude 6 %, 3 Hz). La série se fête, son absence n'est jamais reprochée. | Sept jours de suite avec Kwélafé. |
| Feu d'artifice | Jeux de fête (Nintendo, King) | Trois bouquets à 0,5 s d'écart, 28 étincelles chacun, gravité douce, couleurs différentes. | Fête du 20 décembre (Fèt kaf). |
| Bannière qui glisse | Supercell, Nintendo | Le bandeau « Bravo ! » entre de la gauche en 0,5 s avec un petit dépassement, reste 1 s, puis ressort. | Bravo, gardien de l'île ! |
| Score flottant | Jeux d'arcade et de plateforme | « +50 » monte de 1,2 u en 0,8 s en s'effaçant, à l'endroit exact de la réussite. | +50 au-dessus du coco coupé. |
| Carte de collection | Pokémon, Supercell, jeux de cartes | La carte se retourne en 0,6 s (largeur = cosinus de l'angle) et révèle l'illustration avec un éclat. | La carte du tec-tec dans l'album. |

### Lumière (Pixar, Epic Games, Nintendo)

Post-traitement et lumière : bloom, vignette, étalonnage, contours.

| Technique | Inspiration | Réglage | Idée à La Réunion |
|---|---|---|---|
| Bloom (halo lumineux) | Epic Games (Unreal), Pixar | Flouter une copie réduite de l'image (1/8) et l'ajouter par addition à 55 % : les zones claires débordent doucement. | Le soleil sur le lagon. |
| Vignette | Cinéma, Nintendo | Assombrir les bords de 55 % avec un dégradé radial : le regard reste au centre. | La nuit dans la forêt de Bélouve. |
| Aberration chromatique à l'impact | Jeux d'action modernes | Décaler le rouge et le bleu de 0,12 u pendant 0,35 s au moment du choc. Très court, jamais en continu. | Coup de tonnerre pendant l'orage. |
| Étalonnage chaud | Cinéma, Pixar | Teinte chaude (255, 170, 90) à 18 % : l'ambiance change sans toucher aux dessins. | Le coucher de soleil sur Saint-Gilles. |
| Rayons de lumière | Unreal, Ori (Moon Studios) | 7 faisceaux triangulaires additifs partant du soleil, rotation lente, opacité 12 %. | Lumière dans la brume du Maïdo. |
| Profondeur de champ | Cinéma, Epic Games | Flouter le fond (réduction 1/5) pour détacher le héros : le premier plan reste net. | Le tangue net devant une forêt floue. |
| Grain de film | Cinéma, Pixar | Du bruit fin à 12 % renouvelé à 24 images par seconde : la matière de l'image, sans la salir. | Une vieille photo de la kaz lontan. |
| Bandes de cinéma | Naughty Dog, Rockstar | Deux bandes noires de 9 % glissent du haut et du bas à l'instant fort, puis se retirent. | Le moment où le volcan s'éveille. |
| Contour dessiné | Nintendo (The Legend of Zelda : Breath of the Wild) | Un trait sombre de 0,07 u autour des personnages et des objets importants : lisibilité et look dessin animé. | Tous les personnages au trait épais. |
| Lumière de bord | Pixar, Epic Games | Un liseré clair de 0,08 u du côté du soleil détache le héros du fond. | Le letchi éclairé par le soleil du matin. |

### Monde vivant (Nintendo (Animal Crossing), Studio Ghibli, Moon Studios (Ori))

Un décor qui respire : parallaxe, vent, jour et nuit, brume, faune.

| Technique | Inspiration | Réglage | Idée à La Réunion |
|---|---|---|---|
| Parallaxe | Jeux de plateforme (Nintendo, Moon Studios) | Chaque plan se déplace à une vitesse différente (montagne 40 %, collines 70 %) : de la profondeur sans 3D. | Le Piton qui défile derrière la route. |
| Vent dans les herbes | Nintendo (Zelda), Studio Ghibli | 60 brins qui plient de 0,4 rad avec une rafale qui traverse l'écran à 0,5 u par seconde. | Les herbes de la plaine des Cafres. |
| Jour et nuit | Nintendo (Animal Crossing), Moon Studios | La lumière suit l'heure : voile bleu nuit jusqu'à 55 %, étoiles qui apparaissent au-delà de 30 %. | Le jeu suit vraiment l'heure de La Réunion. |
| Brume de montagne | Studio Ghibli, Moon Studios | Trois bandes blanches translucides (opacité 25 %) qui dérivent à des vitesses différentes devant les collines. | La brume du Maïdo au petit matin. |
| Reflets dans l'eau | Jeux de plateforme (Nintendo), Unreal | Le héros est retourné sous la ligne d'eau à 30 % d'opacité avec des ondes qui le déforment. | Le héron dans la ravine Saint-Gilles. |
| Lucioles | Moon Studios (Ori), Nintendo | 18 points lumineux additifs qui dérivent sur des courbes lentes, pulsation 1 Hz. | Lucioles dans le jardin au crépuscule. |
| Ombres de nuages | Nintendo (Zelda), Epic Games | De grandes ombres douces (opacité 18 %) glissent sur le sol à 0,15 largeur d'écran par seconde. | Les nuages qui passent sur la Plaine des Palmistes. |
| Oiseau qui passe | Nintendo, Moon Studios | Une silhouette qui traverse le ciel en 3,2 s, ailes à 2 Hz, deux brins de queue qui ondulent : la vie en arrière-plan. | Le paille-en-queue qui glisse devant la falaise. |
| Pluie et éclaboussures | Nintendo, Epic Games | 40 gouttes obliques (18°) et, au sol, de petits anneaux qui s'ouvrent en 0,25 s. | L'averse de l'après-midi sur Saint-Pierre. |
| Feuilles qui tombent | Nintendo, Studio Ghibli | 14 feuilles qui descendent en se balançant (amplitude 0,6 u) et tournent lentement. | Les feuilles de tamarin des Hauts. |

### Particules (Epic Games (Niagara), Riot Games, Blizzard)

Rubans, fumées, étincelles, pétales, confettis.

| Technique | Inspiration | Réglage | Idée à La Réunion |
|---|---|---|---|
| Traînée en ruban | Epic Games (Niagara), Riot Games | 15 points échantillonnés toutes les 0,02 s, largeur qui diminue vers la queue, couleur qui s'efface. | La traînée du car jaune. |
| Fumée qui monte | Epic Games, Blizzard | 12 volutes qui montent de 2 u en 1,4 s en s'élargissant (0,15 à 0,6 u) et en s'effaçant. | La fumée de la boucane. |
| Étincelles avec gravité | Blizzard, Riot Games | 22 étincelles additives, vitesse 2 à 5 u/s, gravité 9 u/s², durée 1,1 s. | Étincelles de la forge. |
| Particules attirées | Epic Games, jeux mobiles | 10 petits letchis partent de points au hasard et accélèrent vers le héros (courbe en t²), 0,6 s chacun. | Les letchis qui volent vers le compteur. |
| Pétales en tourbillon | Nintendo, Moon Studios | 16 pétales de hibiscus qui tournent en spirale et montent, rayon de 0,3 à 2,5 u en 1,6 s. | Pétales de hibiscus pour une fête. |
| Bulles qui montent | Nintendo, Supercell | 14 bulles qui montent en oscillant (0,25 u), contour clair et reflet. | Le lagon de l'Hermitage. |
| Poussière d'atterrissage | Nintendo, Supercell | 8 nuages qui s'écartent le long du sol en 0,5 s, de 0,1 à 0,5 u, beige à 40 %. | La poussière de la route de Cilaos. |
| Éclaboussure | Nintendo, Epic Games | 18 gouttes bleutées lancées vers le haut, gravité 12 u/s², durée 0,8 s. | L'eau de coco qui gicle. |
| Lueur additive | Epic Games, Riot Games | 7 grandes taches de lumière (rayon 0,9 u) mélangées en addition, qui dérivent lentement. | Lumière dorée dans le sous-bois. |
| Confettis | King, Supercell | 40 rectangles de 4 couleurs qui tombent en tournant (retournement 3 Hz), durée 2 s. | Confettis aux couleurs de La Réunion. |

### Interface (Apple, Supercell, Nintendo)

Boutons, menus et nombres qui répondent avec douceur.

| Technique | Inspiration | Réglage | Idée à La Réunion |
|---|---|---|---|
| Bouton à trois états | Apple (Human Interface Guidelines) | Repos, survol, enfoncé : le bouton descend de 8 % de sa hauteur quand on appuie. Sans retour visuel, le joueur doute. | Le bouton « Jouer » du menu. |
| Apparition avec rebond | Apple, Supercell | Un bouton apparaît de 0 à 100 % avec un ressort (0,5 s) au lieu de surgir d'un coup. | Le bouton « Rejouer » à la fin d'un niveau. |
| Apparition en cascade | Apple, Supercell | Quatre éléments apparaissent à 0,12 s d'écart : l'œil lit dans l'ordre, le menu paraît vivant. | Les quatre entrées du menu des jeux. |
| Barre de progression avec éclat | Supercell, Nintendo | La barre se remplit avec une courbe lissée et un reflet clair la traverse toutes les secondes. | La progression d'un livre ou d'un défi. |
| Transition en iris | Cinéma, Nintendo | Un cercle qui s'ouvre ou se ferme sur le héros en 0,6 s : le changement d'écran garde un point d'ancrage. | Passer d'un niveau à l'autre. |
| Menu qui monte avec ressort | Apple, Supercell | Le panneau monte du bas en 0,4 s avec un dépassement de 8 % puis se pose. | Le menu de pause. |
| Nombre qui saute | Supercell, King | À chaque gain, le chiffre grossit de 35 % et revient en 0,3 s. | Le score d'une partie de Cascade péi. |
| Icône qui respire | Nintendo, Apple | Une icône qui gonfle de 6 % toutes les 2 s attire le regard sans le presser : jamais de compte à rebours ni de rouge urgent. | Le défi du jour, toujours disponible. |
| Message qui glisse doucement | Apple, Nintendo | Un message de 1,2 s qui monte de 0,5 u et se fond, ton chaleureux, jamais culpabilisant. | « Bien joué, continue à ton rythme. » |
| Zones tactiles loin des bords | Apple (Human Interface Guidelines), retour d'expérience Apple Books | Les boutons restent à plus de 1,2 u des bords : sur iPhone et iPad, un toucher près du bord peut tourner la page ou ouvrir un geste du système. | Tous les boutons des EPUB interactifs. |

### Guidage (Nintendo, Naughty Dog, Valve)

Apprendre en jouant : introduction progressive, indices doux, essais sans risque.

| Technique | Inspiration | Réglage | Idée à La Réunion |
|---|---|---|---|
| Explication au moment du besoin | Naughty Dog (Uncharted), Nintendo | Le geste est expliqué la première fois qu'il sert, et la bulle disparaît dès qu'il est fait. Pas de long tutoriel avant de jouer. | « Glisse vers le coco » juste avant le premier saut. |
| Main fantôme | Jeux mobiles (Supercell, King) | Un doigt translucide (50 %) montre le geste en boucle, puis disparaît dès que le joueur le fait. | Montrer comment glisser un fruit. |
| Introduction progressive | Nintendo (Super Mario Bros., monde 1-1) | Une seule idée à la fois : se déplacer, puis sauter (1 s), puis couper (2 s). Les suivantes restent grisées « bientôt ». | Les niveaux 1 à 3 de chaque jeu. |
| Espace pour essayer | Nintendo, Valve | Une zone d'essai délimitée où rien ne se perd : le joueur apprend sans peur de l'échec. | La première manche de chaque jeu. |
| Indice temporisé | Nintendo, Valve | Après 1,7 s sans action, une bulle propose un indice. Elle ne presse pas, ne clignote pas, ne compte pas à rebours. | Un coup de pouce discret pour le quiz. |
| Objectif surligné | Naughty Dog, Nintendo | Le décor s'assombrit à 50 % autour de l'objectif et un anneau le met en valeur : un seul point de regard. | La bonne maison à protéger pendant le cyclone. |
| Flèche qui flotte | Nintendo | Une flèche qui monte et descend de 0,25 u (0,6 Hz) au-dessus de l'objectif : indication constante mais calme. | La destination d'une livraison. |
| Répétition variée | Nintendo (design de niveaux) | Le même geste trois fois avec des variations (fruit, couleur, vitesse) : on apprend sans s'ennuyer. | Couper trois fruits différents. |
| Rater sans conséquence | Celeste, Nintendo | Le héros retombe à côté, un mot doux apparaît, il revient au point de départ en 0,6 s : aucune perte. | « Pas grave, on réessaie ! » |
| Fin de partie douce | Supercell, Nintendo | Un gros bouton « Rejouer », un petit « Plus tard », aucun compte à rebours : la décision appartient au joueur. | L'écran de fin de niveau. |

### Confort (Naughty Dog (The Last of Us), Microsoft, Apple)

Accessibilité et confort : intensité réglable, lisibilité, qualité adaptative, mode calme.

| Technique | Inspiration | Réglage | Idée à La Réunion |
|---|---|---|---|
| Intensité réglable | Naughty Dog (The Last of Us Part II), Microsoft | Un curseur de 0 à 100 % pour chaque effet fort (secousse, flash). Le joueur sensible au mouvement garde le contrôle. | Réglage de la secousse dans chaque jeu. |
| Mouvement réduit au choix | Apple, Microsoft (accessibilité) | Un interrupteur dans les réglages réduit les secousses à 15 % et garde l'essentiel : à la main du joueur, jamais imposé. | Option « Mouvement réduit » dans le menu. |
| Lisible sans les couleurs (schéma) | Microsoft, Naughty Dog | Forme, motif et couleur disent la même chose : jamais la couleur seule. Environ 1 garçon sur 12 confond le rouge et le vert. | Fruits mûrs et verts reconnaissables sans la couleur. |
| Gros boutons | Apple (44 points minimum), Microsoft | Une cible tactile d'au moins 44 points de côté, avec un espace de 8 points entre deux boutons. | Boutons des livres pour les enfants. |
| Texte lisible sur l'image (schéma) | Naughty Dog, jeux mobiles | Contour sombre de 16 % de la taille du texte et voile à 35 % derrière : lisible sur n'importe quelle photo. | L'écran titre sur une photo du lagon. |
| Retour visuel d'appui | Apple (retour haptique), jeux mobiles | À chaque toucher : le bouton s'enfonce de 6 % et un anneau s'élargit en 0,4 s. Une vibration n'existe pas sur tous les appareils : l'image la remplace toujours. | Tous les boutons des jeux. |
| Pause qui laisse respirer | Nintendo, Apple | Le jeu se fige, le décor se floute à 60 % et un cercle respire lentement (1,8 s) : on reprend quand on veut. | La pause d'un quiz. |
| Contraste renforcé | Microsoft, Apple (accessibilité) | Un mode qui assombrit le décor de 30 %, épaissit les contours (0,1 u) et grossit les textes : pour la basse vision. | Option « Contraste renforcé ». |
| Qualité adaptative (schéma) | Epic Games, Nintendo | Si la fluidité passe sous 45 images par seconde, la résolution baisse de 25 % puis remonte quand tout va bien : jamais de saccades. | Garder les jeux fluides sur un vieil iPhone. |
| Mode calme | Nintendo (Animal Crossing), charte Kwélafé « Mi vé zoué trankil » | Vitesse à 60 %, couleurs adoucies, aucune secousse, aucun flash : le jeu garde son sens sans bousculer. | Le mode « Mi vé zoué trankil » de tous les jeux. |

## Sources consultées (pratiques décrites publiquement)

- Vlambeer, « The Art of Screenshake » : cité dans https://gamedeveloper.com/design/squeezing-more-juice-out-of-your-game-design-
- Arrêt sur impact, tremblement court, écrasé et étiré : https://hackread.com/the-juice-factor-designing-game-feel/ et https://itch.io/blog/1059831/making-a-game-feel-juicy-with-simple-effects
- Game feel et juice, cadre général : https://arxiv.org/pdf/2011.09201
- Explication des contrôles au premier combat (Uncharted 3) : https://evilmartians.com/chronicles/level-up-for-ux-design-lessons-from-videogames
- Trois états visuels des boutons : WWDC 2017, session 811 (Apple), https://developer.apple.com/videos/play/wwdc2017/811/
- Principes d'animation de Disney (écrasé et étiré, anticipation, dépassement, recouvrement, arcs, exagération, mise en scène) : pratique classique de l'animation, reprise dans la plupart des cours de game feel.

## À faire ensuite

- Brancher les techniques une par une dans de vrais jeux, avec le Maître de jeu pour régler les intensités (à faire jeu par jeu, comme KwFX Perf).
- Mesurer sur iPhone et iPad (fluidité du bloom, de la profondeur de champ et de l'aberration chromatique, qui copient l'image).
- Valider avec des joueurs, notamment des enfants, les intensités par défaut et le mode calme.

Tests : `tests/kwfx-studios.test.cjs`, `tests/kwfx-studios-labo-browser.py`, `tests/directeur-studios-browser.py`. Non Stable, non testé sur iPhone/iPad, aucun déploiement certifié.
