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

## Mode créateur et articulation (6 déc. 2026)
- **Créateur** (`createur.js`) : actif avec `?createur=1` (retenu sur l'appareil) ou trois touchers rapides sur l'encadré « Jour … » (même geste pour le couper). Boutons « Créer » et « Carte » dans la colonne de droite.
  - **Carte de l'île** : relief coloré, noms de lieux, glisser et pincer pour zoomer, choix d'un point ou d'un lieu, « Y aller » pour se transporter n'importe où (lieu virtuel ajouté à `host.geo`, kwwalker.js intact).
  - **Hauteur de vue** : caméra de 4,8 m à 7 km (limite de KwWalker : 14 km).
  - **Panneau** : heure, vitesse du temps (arrêt à ×40), météo forcée, équilibre, densité des animaux, invincibilité, besoins au maximum, sac, personnage et teinte de peau, poser des animaux, arbres et mares (gardés sur l'appareil), feu et abri, carnet complet.
- **Articulation** (`articulation.js`) : gestes ajoutés après la marche de KwWalker (hanches, genoux, bassin, buste, tête, épaules, coudes, poignets) : couper, boire (accroupi), ramasser, attraper, souffler sur le feu, planter, saluer ; frisson (bras croisés) quand il fait froid, tête basse quand la fatigue ou la soif sont fortes. Le squelette de KwWalker n'est pas exposé : il est retrouvé par l'ombre de contact.
Limites : vue dézoomée sans arbres lointains (rayon de 240 m autour du joueur) ; les mains n'ont pas de doigts ; poser « sur la carte » ne fait que choisir le point ; non testé sur iPhone/iPad.

## Mécaniques de survie étudiées (recherche web du 6 déc. 2026)
Sources : Wikipedia « Survival game », guide de conception de jeux de survie (gamebootcamp), PC Gamer (faim et soif), Kotaku, Game Spot, wiki Abiotic Factor.
| Mécanique | État |
|---|---|
| Besoins : soif, faim, énergie, vie | fait |
| Température et froid d'altitude | fait (froid) ; chaleur, vêtements : prévu |
| Cycle jour/nuit, sommeil, abri | fait |
| Météo qui agit sur le jeu (pluie = eau, brouillard) | fait ; cyclone : prévu |
| Ressources, artisanat simple (feu, abri, cuisson) | fait ; outils (hache, panier, lance), recettes : prévu |
| Faune, chasse et équilibre de l'écosystème | fait ; pêche, prédateurs : prévu |
| Carnet de découvertes et objectifs | fait |
| Agriculture (graine → palmier) | fait ; potager, fruits, saisons : prévu |
| Base : feu et abri uniques | fait ; plusieurs bâtiments, rangement : prévu |
| Sauvegarde du monde | partielle (carnet, créations) ; monde et sac : prévu |
| Santé mentale / moral | prévu |
| Blessures et soins (plantes médicinales péi) | prévu |
| Qualité de l'eau (mare, pluie, ébullition) | prévu |
| Exploration et carte | fait en mode créateur ; carte à découvrir (brouillard de guerre) : prévu |
| Événements aléatoires (cyclone, éruption) | prévu |
| Histoire de fond (1507 à 1665, arrivée des navires) | partielle |
Pièges de conception à éviter (faim trop rapide, corvées sans enjeu) : déclin des besoins lent et pardonnant, pas de minuterie culpabilisante.

## Sol de l'île (KwFX Sol, 6 déc. 2026)
Le sol est recouvert de textures détaillées par le module du cœur de KwFX `commun/kwelafe-fx-sol.js` (basalte, herbe, humus, sol rouge, sable, lapilli selon altitude, pente et couleur). Le savoir est rangé dans `KwFX.iakwfx.savoirs`. Détails, règles et limites : `commun/KWFX-SOL.md`. `?sol=0` le coupe. Non testé sur iPhone ni iPad.

## Mécanique de survie complète (6 décembre 2026)
Logique réutilisable dans le cœur KwFX : `commun/kwelafe-fx-survie.js` (KwFX_SURVIE v1.0, enregistré dans les savoirs iakwfx). Le jeu garde l'affichage et appelle le module.
- **Pierres** ramassables au sol (🪨). **Corde** : 2 feuilles. **Hache** : 2 bois, 1 pierre, 1 corde, 25 coups. **Lance** : mêmes matières, 14 coups. **Panier** : 4 feuilles + 1 corde, sac de 30 à 45 places. **Torche** : 1 bois + 1 feuille, s'allume au feu, dure environ 3 h de jeu, éclaire et réchauffe.
- **Coupe** : avec une hache, on abat les arbres et tamarins (4 bois, 1 feuille, équilibre de l'île en baisse). Les palmistes et lataniers gardent leurs règles.
- **Abri puis hutte** : la hutte (8 bois, 8 feuilles, à faire après l'abri) résiste au cyclone. On peut ranger et reprendre ses affaires dans l'abri.
- **Pêche** : avec une lance, près d'une mare quand on n'a pas soif. Chaque mare contient 6 poissons ; la pêche épuise la mare. Poisson à griller au feu.
- **Chaleur** : soleil de midi au bord de mer (11 h à 16 h) = soif plus rapide, sauf à l'ombre d'un arbre ou sous la pluie.
- **Cyclone** : à partir du jour 3 (réglage actuel : jours 2 et plus, 60 % de chances par jour). Alerte 3 h avant, comme à La Réunion (jaune, orange, rouge), puis 7 h de cyclone. Dehors : vie qui baisse ; sous un abri simple : peu, avec 60 % de chances qu'il s'envole ; sous une hutte : aucun dégât. Objectif « Survivre à un cyclone ».
- Nouveaux objectifs du carnet : hache, torche, pêche, cyclone. Nouvelles découvertes : hache, torche, pêche, hutte, soleil de midi, cyclone.
- Sources : habiter-la-reunion.re (risque cyclonique), vigilance.meteofrance.fr (conseils par niveau), travaux d'élèves du collège des Trois-Mares.
- Tests : `node outils/tester-survie.mjs` (32), régression navigateur paysage et portrait. **Non Stable, non testé sur iPhone/iPad, durées et équilibrage à ajuster avec de vrais joueurs.** Pas encore fait : potager et saisons, moral, blessures et plantes médicinales, qualité de l'eau, carte qui se dévoile, éruption, sauvegarde complète.

## Flore péi branchée (6 décembre 2026)
La bibliothèque de flore KwFX (`kwelafe-fx-flore-biblio.js`) choisit les espèces selon l'altitude (avant la colonisation uniquement) et `kwelafe-fx-flore3d.js` les dessine : palmiste rouge, latanier rouge, tamarin des Hauts, fanjan, bois de couleurs des Hauts, vacoa des Hauts. Dans un rayon d'environ 90 m (60 m si l'appareil peine) les arbres sont détaillés, au-delà ce sont les formes simples d'avant. Le vent suit la météo et le cyclone. Le gameplay ne change pas : on coupe toujours les mêmes arbres.
- Mesuré dans Chrome logiciel (SwiftShader) : environ 87 arbres détaillés et 135 000 triangles à l'écran au plus fort. Non testé sur iPhone/iPad : si c'est lourd, le rayon se réduit tout seul via le gouverneur de KwFX.
- Limites : plusieurs espèces ont une recette approchée (vacoa des Hauts fidélité 0,4) ; au bord de mer la bibliothèque ne propose que le fanjan, ce qui fait une forêt un peu uniforme ; le feuillage du fanjan paraît trop pâle. À corriger avec de vraies photos de référence.

## Île vivante de KwFX branchée (6 décembre 2026)
- `kwfx-lien.js` expose `lien.ile()` : charge `commun/kwfx-moteur/ile/` (KwRuntime, KwReunion, KwClimat, KwJuice), jamais copiés. KwFX 5.8 n'est pas modifié ; KwFX+ s'y branche avec `KwJuice.brancher`.
- **Climat** : la météo, la température et le vent viennent de KwClimat (saison de l'année, altitude du joueur, côte est ou ouest) au lieu du tirage aléatoire. Le cyclone de survie reste géré par `KwFX_SURVIE`. La température s'affiche dans le bandeau (ex. « 29 °C »).
- **Effets** : étincelles, ondes et textes à chaque événement du jeu (objectif, découverte, fabrication).
- `KwFX_SURVIE.chaleur` accepte maintenant `temp` : coup de chaleur à partir de 29 °C sans ombre ni pluie, froid à 8 °C et moins. Sans température, le comportement est inchangé (36 tests).
- Limites : non testé sur iPhone/iPad (SwiftShader seulement) ; la faune 2D de KwVie (vue de profil) n'est pas branchée dans ce monde 3D ; le climat n'est pas encore sauvegardé.

## Toute la végétation de l'île (KwFX Flore des étages, 7 déc. 2026)
Le jeu choisit maintenant les arbres avec `KwFX_FLORE_MONDE` (cœur de KwFX) : l'espèce dépend de la formation végétale (altitude et côté du vent), jamais d'une plante introduite.
- **Littoral** : veloutiers (scaevola), lataniers, benjoins. **Forêt semi-sèche et savane de l'ouest** : lataniers, benjoins, bois de nèfles et petits arbres, herbe haute. **Forêt humide des bas et de moyenne altitude (au vent)** : grand natte, bois blancs, agarista, palmistes rouges, fanjans, fougères au sol, nids d'oiseau, fahams et petites comètes sur les troncs. **Bois de couleurs des Hauts** : bois de couleurs, mahots, palmistes des Hauts, calumets. **Tamarinaie** (ouest, 1 200 à 2 200 m) : tamarins des Hauts. **Lande d'altitude** (dès 1 700 m) : branles, ambavilles, petits tamarins. Plus rien au-dessus de 3 100 m.
- **Près du joueur** (environ 90 m, 150 arbres au plus, 70 sur appareil lent) : modèles 3D détaillés de flore3d, du plus proche au plus lointain. **Au loin** : silhouettes simples teintées par espèce (couronne ronde, parasol, colonne, buisson, touffe, palme), à la même hauteur que le modèle détaillé.
- **Sous-bois** (environ 90 m) : touffes d'herbe (teinte sèche sous le vent, verte au vent), fougères, buissons de veloutier.
- **Carnet** : six nouvelles fiches (veloutier, forêt semi-sèche, forêt humide des bas, bois de couleurs, lande, plantes sur les troncs), débloquées en marchant dans la formation.
- Les interactions du jeu ne changent pas : palmistes (chou), lataniers (feuilles), tamarins (abattre avec une hache), les autres arbres sont des arbres.
Limites : placement tiré au hasard dans la formation (pas une carte des arbres réels) ; le côté du vent suit une règle de longitude ; plusieurs recettes servent de forme à des espèces voisines (fidélité 0,25 à 0,5) ; pas de collision avec les arbres ; testé en navigateur sans appareil réel, pas sur iPhone ni iPad (environ 400 000 triangles affichés à pleine densité en test) ; le vacoa des Hauts est dessiné avec la recette du Pandanus utilis.
