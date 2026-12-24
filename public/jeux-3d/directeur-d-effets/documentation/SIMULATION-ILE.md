# Simulation de l'île

La Simulation a deux pages :
- **Un vrai jour de La Réunion** (`jeux/simulation-ile/index.html`, 22 décembre 2026) : neuf jours rejoués heure par heure et comparés aux mesures ;
- **Se promener sur l'île** (`jeux/simulation-ile/promenade.html`) : l'ancienne page, vue de près (kaz, habitants, marche, faune, secours). Sa notice est plus bas.

Ce sont des outils pour comprendre, pas des jeux : ni score, ni récompense, ni voix. Non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad.

## Un vrai jour de La Réunion

Demande de KWélafé : la qualité des labos « Mer et houle » et « Volcan et lave » dans la Simulation, en branchant la météo, la lave, la houle et les ombres de l'île déjà faites, et en suivant le guide des paysages.

### Ce qu'on peut rejouer

| Jour | Ce qui est donné | Ce qui est calculé |
|---|---|---|
| Cyclones Garance (2025), Belal (2024), Gamède (2007), Dina (2002) | trajectoire, vent et pression officiels | vent et pluie sur le relief, rivières, radiers et éboulis, communes isolées, courant, vagues |
| Éruption d'avril 2007 | lieu, altitude et heure de la fissure, volume | la coulée, la route, la mer |
| Éruption de février 2026 | lieu, dates, débits (fourchette) | la coulée et la route |
| Houle australe de mai 2007 | hauteur, période et direction au large | ce qui arrive sur chaque côte |
| Un jour d'alizé, un après-midi d'été | le type de temps | vent, nuages, pluie, brise, ombre des remparts |

### Comment

- `KwFX_SIMULATION` 1.0 (`kwelafe-fx-simulation.js`, option `simulation` du Cœur) : tout le calcul, testé sous Node. Une seule horloge, on peut reculer.
- Nuages, pluie et relief : `KwFX_METEO_ILE` 1.1. Lave : `KwFX_LAVE` 1.1 (`posee: true`). Soleil et ombre des remparts : `KwFX_OMBRES_ILE`. Lumière : `KwFX_CHAINE`.
- Les couleurs du sol suivent `KwFX_PAYSAGES` : remparts gris plissés et verts, îlets clairs au fond des cirques, cimes serrées, pâturages puis fourrés olive, gravier et rouille de la Plaine des Sables, galets plus larges que l'eau (`outils/kwfx-meteo-ile/fabriquer-sol.py`, image partagée avec le labo Météo).
- La lave est calculée à l'avance (`outils/kwfx-simulation/laves.cjs`, une minute) et rangée dans `laves.js` : la page n'attend pas et l'histoire se parcourt dans les deux sens.
- `outils/kwfx-simulation/caler.cjs` montre l'écart aux mesures et cherche un meilleur réglage. `outils/kwfx-simulation/trajectoires.py` relit les trajectoires officielles.

### Le calcul face aux mesures

| Contrôle | Mesuré | Calculé |
|---|---|---|
| Garance, pluie totale (7 lieux) | | 19 % d'écart moyen |
| Belal, pluie totale (14 lieux) | | 24 % d'écart moyen |
| Garance et Belal, rafales | | 11 % et 7 % d'écart moyen |
| Dina, rafale au Maïdo (à l'aveugle) | 277 km/h | 276 km/h |
| Dina, pluie à la Plaine des Chicots (à l'aveugle) | 2 036 mm | 790 mm, bien trop peu |
| Gamède, rivière Saint-Étienne | pont tombé le 25 février | première pointe de crue le 25 février au matin |
| Belal, vagues au large | 7,3 m | 7,7 m |
| Garance, vagues au large | plus de 9 m | 6,9 m, trop peu |
| Avril 2007, route coupée | 15 h 30 | 15 h 24 |
| Avril 2007, mer atteinte | 21 h 25 | 19 h 48 |
| Avril 2007, largeur au bord de la mer | 1,8 km | 3,6 km, deux fois trop |
| Février 2026, route coupée | 670 h après le début (13 mars) | 671 h avec les tunnels, 768 h sans |
| Février 2026, mer atteinte | 734 h (16 mars) | 733 h avec les tunnels, jamais sans |
| Février 2026, front à 1 070 m | 526 h (7 mars) | nettement plus bas, vers 600 m : trop rapide en haut |

Garance et Belal ont servi au réglage du vent et de la pluie, avril 2007 au réglage de la lave. Gamède : la quantité totale de pluie est multipliée pour tomber sur les mesures (sans cela, trois fois trop peu d'eau), seule la répartition sur l'île est calculée.

### Limites

- Modèle simple, pas une prévision. En cas de danger, seules comptent la vigilance de Météo-France, l'Observatoire volcanologique et la préfecture ; la page le rappelle.
- Repères : seuils des radiers et des éboulis, débit de la lave heure par heure, réparation du courant, heures du début des alertes marquées « à confirmer », hauteurs de la houle de 2007 entre les heures mesurées. Pour Gamède, le calcul isole sans doute trop de communes.
- Pas de carte du fond de la mer : la houle ne tourne pas autour des caps et ne se lève pas sur les hauts-fonds. Le relief des vagues est renforcé cinq fois pour se voir d'avion ; leur longueur et leur direction sont vraies.
- Tunnels de lave (23 décembre 2026) : branchés pour février 2026 seulement (`tunnels: 1` dans `laves.cjs`). L'épaisseur du toit suit une loi mesurée à Hawaï ; son pouvoir isolant est un repère choisi une fois, sans réglage après coup, mais par quelqu'un qui connaissait l'éruption : l'accord sur la route et la mer est encourageant, ce n'est pas une preuve. Avril 2007 est calculé sans tunnels, comme avant.
- Le jour d'alizé et l'après-midi d'été sont des jours types, pas des jours réels.
- Aucun chiffre de fluidité ; le son n'a pas été écouté ; réalisme jugé à l'œil sur captures.

### Sources

Trajectoires : Météo-France La Réunion, data.gouv.fr (Licence Ouverte 2.0). Pluies, rafales, vagues et courant : Météo-France, DEAL Réunion, préfecture, EDF (détail dans la page, jour par jour). Pluie d'un cyclone : Tuleya et al. 2007 ; pluie de relief : Smith et Barstad 2004 ; vagues : Hsu et al. (NOAA). Avril 2007 : Fournaise.info, fiche de L. Michon (Université de La Réunion, HAL), Bachèlery et al. 2010, Rhéty et al. 2017. Février 2026 : bulletins de l'OVPF-IPGP, Imaz Press Réunion. Houle de mai 2007 : fiche de la DEAL Réunion, Agence spatiale européenne, rapport publié sur vie-publique.fr. Relief Terrarium, routes OpenStreetMap, rivières TCO.

### Essais

`node --test tests/kwfx-simulation.test.cjs` ; `node tests/kwfx-simulation-browser.cjs` (neuf jours, trois formats, contrôle d'interface de l'iPhone et de l'iPad) ; `python3 tests/directeur-ile-browser.py <paquet>`. Réglages d'adresse : `?episode=belal&t=60&vue=ile&lumiere=nuit&qualite=0|1|2&chaine=0&pause=1`.

## Se promener sur l'île (ancienne page)

Outil `jeux/simulation-ile/promenade.html` (pas un jeu : aucune règle, ni score, ni niveaux). C'est la carte 3D de La Réunion (`jeux/carte-3d-reunion/`, dont elle relit les données par `../carte-3d-reunion/`) avec un panneau « Simulation » : on coche Cyclone et/ou Éruption, on démarre, on règle la vitesse (1, 6 ou 24 h par seconde) et la date de l'année. Aucun moteur modifié.

## Ce qui est simulé
- **Météo et cyclone** : cinq scénarios au choix (passage proche par l'ouest, frappe directe, frôlement par le sud, passage lointain au nord, tempête lente à frappe directe), chacun avec sa trajectoire, sa durée, son vent maximal et sa pluie. Phases : aucune alerte, pré-alerte cyclonique, alerte orange, rouge, violette, puis sauvegarde. Vent, pluie sur 24 h, rivières qui gonflent, spirale de nuages.
- **Volcan** : la bouche se choisit dans une liste (sommet, flanc est de l'Enclos, flanc sud du Grand Brûlé, positions à partir du sommet : repères) ou par un clic sur la carte (bouton « Choisir sur la carte », la mer est ignorée). Hors des 9 km autour du sommet, la page prévient que le volcan n'y entre pas vraiment en éruption. La lave part de la bouche (sommet : 55,708° E, 21,244° S) et suit le chemin le moins coûteux sur le relief jusqu'à la mer (calcul sur grille de 250 m, la montée est pénalisée, donc la coulée sort de l'Enclos vers l'est). Phases : repos, gonflement, éruption imminente, éruption, fin. Indications : longueur de coulée, mer atteinte, route coupée.
- **Société** : population des 24 communes (OpenStreetMap, année non précisée), trafic selon l'heure et l'alerte (circulation restreinte en rouge et violette, avions arrêtés), consommation électrique, foyers sans courant quand le vent dépasse 90 km/h.
- **Nature** : baleines de juillet à octobre, pétrels de Barau sur l'île d'octobre à avril (la nuit), étage de végétation selon l'altitude du point regardé.
- **Végétation selon l'altitude** (case « Végétation ») : arbres en instances (9 types : cocotier, filao, feuillu, fougère arborescente, tamarin des Hauts, branle, canne, latanier, flamboyant), tirés autour du point regardé (rayon selon le zoom, 8400 arbres au plus, recalcul seulement quand la vue bouge). Étages : littoral (cocotiers, filaos), basses pentes (canne sous 500 m, forêt semi-sèche réduite à des lataniers et feuillus dans l'ouest sec), forêt des Hauts (800 à 1900 m à l'est, 1100 à 2000 m à l'ouest, avec fougères arborescentes), tamarins des Hauts vers 1700 à 2000 m, fourrés éricoïdes (branles) au-dessus, haute altitude clairsemée ; Enclos et coulées presque nus. Flamboyants rouges de décembre à février (repère). Sources : Parc national de La Réunion et documents sur les étages de végétation (recherche web du 16 déc. 2026).
- **Oiseaux de la forêt** : bulbul orphée (sous 900 m), oiseau la vierge (400 à 1800 m, forêt) et tec-tec (au-dessus de 1300 m, tamarins et branles) se posent sur les arbres de la fenêtre et sautent de l'un à l'autre quand on zoome (moins de 14 km). Les plages d'altitude sont des repères à faire valider (SEOR, Parc national).

## Limites
- **Végétation** : formes stylisées, positions tirées par procédé (pas d'inventaire botanique réel), mélange d'espèces et floraison de repère, à faire valider par un botaniste (Conservatoire botanique, Parc national). Les limites d'étage varient selon le versant.
- Tout est un **modèle simplifié** : trajectoire, seuils d'alerte, vitesses, puissances électriques, périodes et étages de végétation sont des repères de conception, pas des prévisions ni des mesures. À faire valider (Météo-France, OVPF, EDF, SEOR/Parc national) avant tout usage scolaire.
- La coulée suit le relief de la carte (résolution limitée), pas les vraies coulées passées. Une seule bouche, un seul scénario de cyclone, aucune interaction entre les deux.
- Les cinq trajectoires de cyclone sont inventées pour comparer des cas, pas tirées d'un vrai cyclone ; le vent et la pluie par scénario sont des repères.
- Les nuages et la pluie sont des sprites et des traits ; la lave est un ruban coloré, sans physique.
- Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone/iPad, coût en performance non mesuré.

Test : `tests/simulation-ile-browser.py`. Non Stable, aucun déploiement certifié.

- Qualité automatique de la végétation (16 déc. 2026) : si la cadence reste sous environ 22 images par seconde pendant 2 s, la fenêtre d'arbres et d'oiseaux se réduit par paliers (jusqu'à 40 %). `?vegq=1` coupe ce réglage ; `__vegq()` donne le palier. Non mesuré sur iPhone/iPad : la baisse automatique n'a pas pu être provoquée en rendu logiciel, seul l'état normal (palier 1, aucune erreur) est vérifié.

- Petite faune (16 déc. 2026) : huit papillons le jour (7 h à 17 h 30, sous 1500 m, pas en cyclone) et quatre tangues la nuit (100 à 1400 m), autour du point regardé, quand la caméra est proche (`__faune()`). Silhouettes simples en formes de base, repères de conception pour les horaires et altitudes, à faire valider. La circulation (voitures, cars, avions, bateaux) et les baleines existaient déjà dans le module « Vie ». Non testé sur iPhone/iPad.

- Kaz créoles (16 déc. 2026) : maisons procédurales en instances (murs pastel, toit de tôle rouge, varangue) posées le long des routes de la carte, sous 1100 m et sur pente douce, visibles de près seulement (case « Kaz », `__kaz()`). Fenêtres et lueur chaude allumées de 18 h 12 à 6 h 12 ; en cyclone, une part des kaz s'éteint avec la coupure de courant de la simulation. Limites : emplacements procéduraux le long des routes (pas les vrais bâtiments, aucune donnée OSM de bâti), horaires d'éclairage et seuils d'altitude à titre de repères. Non Stable, non testé sur iPhone/iPad.
- Éclairage de nuit (16 déc. 2026) : lampadaires (environ un point de route sur cinq, de chaque côté, `__eclairage()`), phares des voitures et des cars (lueur devant, dans le sens de la marche) et phare de Bel-Air à Sainte-Suzanne (tour blanche et rouge, faisceau tournant) allumés de 18 h 12 à 6 h 12 ; les lampadaires suivent aussi les coupures de courant du cyclone. Limites : le phare est placé à la côte au nord du centre de Sainte-Suzanne (position approchée, pas relevée au mètre), portée et rythme du faisceau inventés, lampadaires placés au hasard le long des routes (pas les vrais poteaux). Non Stable, non testé sur iPhone/iPad.
- Feux d'artifice (16 déc. 2026) : bouton « Feux d'artifice » de la barre du haut, tirs depuis le centre des 24 communes (fusée puis gerbe de 150 étincelles, 7 palettes), taille qui suit la distance de la caméra pour rester visible sur toute l'île ; l'heure passe à 21 h à l'activation si c'est le jour (`__feux()`). Limites : simple effet visuel, sans son ni lieux réels de tir, pas d'autorisation ni de calendrier ; la tenue sur iPhone/iPad n'est pas mesurée. Non Stable, non testé sur iPhone/iPad.

- Lumières de nuit vues de loin (16 déc. 2026) : la nuit, en vue large (au-delà de 6 km de la cible, pleine à 16 km), des points lumineux chauds de taille fixe à l'écran marquent les routes habitées (14 000 points) et un halo les 24 communes ; ils s'effacent en s'approchant, quand les kaz, lampadaires et phares prennent le relais, et suivent les coupures de courant (`__nuit()`). Le phare de Bel-Air grossit avec la distance. Limites : points placés le long des routes (pas les vrais bâtiments), halos des communes discrets ; non mesuré sur iPhone/iPad. Non Stable.

- Véhicules, météo dynamique, eau et île autonome (16 déc. 2026) : les voitures et cars suivent maintenant tous les points du tracé des routes (avant : un point sur deux, coins coupés). Section « Météo dynamique » du panneau Simulation : curseur de pluie, boutons Sec, Grain, Forte pluie, case « évolue seule » (enchaînement de beau temps, nuageux, averse, forte pluie, grain, durées de 1 à 7 h de jeu) ; la pluie de la scène suit l'intensité et reste liée à la pluie du cyclone. Les rivières s'élargissent, brunissent et coulent plus vite avec un retard (environ 10 s), les cascades s'élargissent et s'éclaircissent plus vite (`__eau()`). Case « Île autonome » (mode gestion, premier lot) : lance le temps, la météo qui évolue seule et un gestionnaire qui, selon la pluie et le débit, ralentit les véhicules (pluie forte −40 %, crue −65 %), réduit le trafic (crue, nuit) et tient un journal des décisions ; `window.KwIle.etat()` expose l'état, `KwIle.joueur` est le point d'accroche du personnage jouable à venir. Limites : seuils, durées et débits sont des repères de conception, pas de modèle hydrologique ; les véhicules suivent les polylignes des routes mais sans voies ni carrefours ; le personnage n'existe pas encore. Non Stable, non testé sur iPhone/iPad.

- Personnage marcheur (16 déc. 2026) : case « Marcher sur l'île » du panneau Simulation. Un personnage (chapeau de paille, chemise rouge, jambes et bras qui balancent) se pose au point regardé, ou à la terre la plus proche si ce point est en mer. Sol = le relief du maillage (`HS`), la mer est interdite (glissement le long du rivage), les routes (classes 1 à 4, tracé échantillonné tous les 40 m) accélèrent la marche de 60 %. Commandes : ZQSD, WASD ou flèches ; Maj pour courir ; manette tactile ronde en bas à gauche (glisser). Pousser la manette vers le haut avance dans la direction regardée par la caméra. La vitesse suit le zoom (plus on s'éloigne, plus on va vite : 0,03 × distance de la caméra par seconde, 2,5 fois avec Maj) ; la caméra reste en orbite autour du personnage (la végétation, les kaz et les lumières le suivent). Branché sur `window.KwIle.joueur` = `{actif, x, z, altitude, surRoute, vitesseKmh, cap}` (nul quand la case est décochée). Hooks de test : `__perso({on,go:[x,z],pos:[x,z]})`. Limites : pas de saut, pas de collisions avec les kaz ni les arbres, pas d'interaction avec les habitants, la gestion autonome ne réagit pas encore au joueur ; vitesses et seuil de route sont des repères de conception. Test : `tests/simulation-ile-browser.py` (pose sur route, marche, mer interdite, manette sans chevauchement en paysage et portrait). Non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone/iPad.

- Interactions du personnage (16 déc. 2026) : trois actions, au clavier (E agir, R secours, Échap ressortir) ou avec les boutons à côté de la manette. 1) Habitants : jusqu'à 6 silhouettes devant les kaz les plus proches, le jour seulement (5 h 30 à 20 h 30, rentrés sous forte pluie) ; « Parler » donne une réplique qui dépend de la pluie, de l'heure et de l'altitude. 2) Kaz : « Entrer dans la kaz » (quand aucun habitant n'est à portée) ouvre une fiche sur la varangue et la tôle ; le déplacement est gelé jusqu'à « Ressortir ». 3) Secours : un véhicule blanc et rouge à gyrophares part d'environ 1,4 km en arrière sur la route la plus proche (toutes classes de routes, tracé suivi point par point) et rejoint le point de route le plus proche du joueur en environ 25 s (temps accéléré) ; si la route s'arrête loin du joueur, le message donne la distance à parcourir à pied ; une fois le joueur à côté, ou après 40 s, il repart. Les vrais numéros sont rappelés (15 SAMU, 18 pompiers, 112 depuis un mobile). Journal de gestion : chaque action y est notée. Hooks : `KwIle.joueur.interaction` (« parler », « entrer », « dans la kaz »), `KwIle.joueur.habitantsParles`, `KwIle.secours` (`etat`, `distanceRouteM`), `__act({agir,secours,sortir,vite,pos})`. Limites : les répliques et la fiche de la kaz sont des repères à faire relire (graphie de l'Académie de La Réunion), pas de vrais intérieurs 3D, les habitants ne bougent pas, les secours ne dépendent pas de l'état réel des routes, aucun lien avec le gestionnaire autonome (seulement le journal). Non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone/iPad.

## Interactions de base et « rien ne traverse le sol » (16 décembre 2026)

- Personnage : habitants à qui parler (E), entrer dans une kaz (E, déplacement gelé, Échap pour sortir), secours (R) qui suivent les routes (`KwIle.secours`, numéros réels 15, 18, 112 dans le texte).
- Cascades recalées sur les cours d'eau du TCO (103 sur 141, les 38 autres gardées).
- Sol : le ruban des routes et des rivières suit maintenant le terrain sur toute sa largeur (chaque bord prend la hauteur du sol de son côté, le milieu ne passe jamais dessous) ; les kaz sont posées sur le coin le plus bas de leur emprise avec un socle de pierre qui descend sous le terrain. Hook de contrôle : `__sol()`. Mesure (Chromium, rendu logiciel) : routes sous le sol de 39 108 sommets à 0, kaz enfoncées ou en l'air : 0. Les 1 860 sommets de route à plus de 8 m au-dessus du sol sont les ponts et viaducs.
- Reste à contrôler de la même façon : piles de ponts, portails de tunnels, véhicules, habitants, lampadaires. Non Stable, non testé sur iPhone/iPad.

### Audit ponts, tunnels et véhicules (16 décembre 2026)
- Ponts : aucun des 2 569 tronçons de tablier ne passe sous le sol ; la hauteur du tablier est retrouvée sur les 367 tronçons testés (`deckY`, `__ponts()`). Les viaducs montent jusqu'à environ 120 m au-dessus du fond des ravines (tablier relié à ses deux rives).
- Véhicules : les voitures, les secours et le personnage roulent désormais sur le tablier (`surfY`) au lieu de passer dans la vallée sous le pont. Mesure : 0 voiture sous le sol ni sous un tablier.
- Tunnels : seuls les portails sont dessinés (boîtes posées sur le sol) ; la route reste en surface par-dessus la montagne, donc rien ne traverse. Pas de tunnel creusé.
- Reste : habitants et lampadaires pas encore audités. Non Stable, non testé sur iPhone/iPad.

### Audit habitants et lampadaires (16 décembre 2026)
Lampadaires : posés sur le sol, et plus aucun n'est planté dans la vallée sous un pont (ceux dont la route est sur un viaduc sont écartés). Habitants : debout sur le sol devant leur kaz. Mesuré sur 3 zones (littoral, mi-pentes, côte est) : 195 lampadaires et 18 habitants, 0 sous le sol, 0 qui flotte, 0 sous un pont (`__habitants()`). Non Stable, non testé sur iPhone/iPad.

### Audit faune, bateaux et avions (16 décembre 2026)
Mesure par `__vieAudit(S)` et `__fauneAudit()` : bateaux (3 points de coque, 60 positions chacun), baleines (3 points de corps sur un tour complet), avions (centre et 4 points de bout d'aile), oiseaux de jour et de nuit, étincelles des feux d'artifice (260 pas), papillons, tangues, oiseaux de forêt.
- Défauts trouvés et corrigés : 3 % des positions de bateaux étaient sur la terre (le trajet partant du Port est maintenant écarté de la côte, puis resserré si besoin) ; 21 % des positions de baleines aussi (leur cercle est repoussé au large et son rayon réduit tant qu'il touche la terre ; 5 anneaux de rayon contrôlés) ; jusqu'à 5 oiseaux de forêt sous le sol sur les pentes (hauteur plancher au-dessus du sol) ; les étincelles qui retombaient dans la montagne s'éteignent au contact du sol ; les tangues ne s'affichent plus au-dessus de la mer.
- Mesuré après correction : bateaux 0 sur 720, baleines 0 sur 1 350, avions 0 sous le sol sur 1 600 (dégagement minimal 21 m à l'échelle de zoom 1), oiseaux 0 sous le sol sur 804, étincelles 0 sous le sol sur plus de 170 000, papillons et tangues 0 sous le sol ni sur la mer sur 6 zones jour et nuit.
- Seuil de mer : le maillage de terrain a de petits creux au-dessus de zéro au large, la mer est donc `hMesh <= 2 m`.
- Limites : avions et oiseaux volent sans contrôle de collision avec les arbres ; les bateaux ne s'évitent pas entre eux ; la taille des animaux grandit avec le zoom, contrôlée seulement à l'échelle 1 (avions aussi à 3). Non Stable, non testé sur iPhone/iPad.

## Mer et lagon vivants (17 décembre 2026)
Case « Mer et lagon » dans `jeux/simulation-ile/promenade.html`. La mer n'est plus un plan presque transparent : une carte de distance à la côte (calculée au chargement depuis le relief, pas de bathymétrie réelle) donne la teinte (turquoise près du rivage, bleu profond au large), la houle qui avance vers la côte, l'écume du rivage et, sur la côte ouest (Saint-Gilles à Saint-Leu, plus un petit secteur à l'Étang-Salé), un récif frangeant : lagon clair avec reflets de lumière au fond, crête où la houle déferle. La mer se creuse avec la pluie et le cyclone (`rough`). Près du sol (caméra à moins de 5 unités), des coraux (dômes et branches) et des bancs de poissons sont posés autour du point regardé, dans le lagon seulement. `__mer()` donne l'état. Aucun moteur modifié.
Limites : les emprises du récif et la largeur du lagon sont des repères posés à la main, pas des données mesurées ; coraux et poissons sont des formes simples sans espèce identifiée ; mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone/iPad. Non Stable.

## Causes et effets entre les systèmes (17 décembre 2026)
Dans le panneau Simulation, une ligne « Enchaînement » relie ce qui agit vraiment : pluie → rivières → radiers (surveillés à partir de 40 % de débit, fermés au-delà de 70 %, trafic réduit) ; coulée de lave qui atteint la route → trafic réduit ; vent du cyclone → foyers sans courant. Les coupures montent vite (environ 1 h 30) et se rétablissent lentement (environ 9 h simulées, `CE.cut`), et un cumul « foyers×h privés de courant » (`CE.imp`, remis à zéro par « Remise à zéro ») donne l'ampleur de l'épisode. `__ce()` donne l'état. Les seuils et les durées de rétablissement sont des repères posés à la main, pas des données d'EDF ou de la préfecture. Aucun moteur modifié. Non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone/iPad.

## L'enchaînement dans le monde visible : coupures par commune et radiers (17 décembre 2026)
- **Coupures par commune** : la part de foyers privés de courant (`CE.cut`, issue du vent du cyclone) est répartie commune par commune (`CE.com[i]`, facteur de 0,4 à 1,6 fois la moyenne, tiré au sort de façon stable pour chaque commune). Chaque kaz connaît sa commune (test point dans polygone sur les contours du TCO) et s'éteint selon le taux de sa commune. La ligne « Enchaînement » cite les trois communes les plus touchées. Les lampadaires gardent le taux global.
- **Radiers** : aucun radier n'existe dans les données. On repère donc au chargement les croisements entre routes (classes 2 à 5) et rivières (classes 0 et 1) : environ 690 points. Chacun a un seuil de crue propre ; orange quand la rivière approche du seuil (veille), rouge quand il est dépassé (fermé). Case « Radiers fermés », `window.__rad()`.
- **Limites** : le facteur par commune est un repère tiré au sort, pas une mesure du réseau électrique ; les radiers sont des croisements probables, pas la liste officielle de la préfecture. Non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone/iPad.

## Gardiens de l'île (17 décembre 2026)
Bloc « Gardiens de l'île » dans le panneau de la simulation (`window.__gd()`) : deux gestes qui agissent vraiment, un bilan et six repères.
- **Éteindre les lumières de la côte (pétrels)** : lampadaires et lueurs de nuit éteints. Une nuit entière passée ainsi compte pour une « nuit sans lumière côtière ».
- **Renforcer les kaz avant l'alerte** : la part de foyers privés de courant par le cyclone est réduite de 40 %. Le bilan compte les foyers×h épargnés (même calcul simplifié que l'enchaînement).
- **Six piliers** (nature, patrimoine, richesse, histoire, langue, gardien) : textes courts, **repères à valider** (aucune source citée) ; les deux mots créoles (kaz, ravine) sont à relire dans la graphie de l'Académie.
Aucune récompense, aucun minuteur, aucune voix. Les 40 % sont un repère de conception. Non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone/iPad.

## Cultures par altitude (17 décembre 2026)
Ligne « Cultures » du panneau de la simulation (`window.__cul(altitude, vent, rivières)`) : cultures possibles à l'altitude du point regardé, avec les plages de KwFX Champ v4.7 : canne à sucre jusqu'à 850 m, carotte 400 à 1 000 m, haricot grimpant sous 1 000 m, géranium 600 à 1 500 m (sources Cirad et DAAF) ; ananas, vanille (0 à 600 m) et pomme de terre (600 à 1 800 m) sont des **repères à valider** et marqués ainsi. Elle réagit à la simulation : vent fort (cyclone) en dessous de 850 m, crue en dessous de 400 m, gel possible au-dessus de 1 500 m (repère).
Limites : liste courte, pas de carte des parcelles réelles ni de dégâts chiffrés ; seuils de vent et de crue choisis pour le jeu. Non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone/iPad.

## Bassins versants et débit par bassin (17 décembre 2026)
Module `jeux/simulation-ile/hydro.js` (pur, testable sous Node) branché dans la simulation : les rivières ne montent plus toutes ensemble avec un seul niveau, chaque bassin a son débit et son retard.

**Calculé sur le relief réel (`h.png`, cellules de 107 m, environ 150 à 300 ms)** : remplissage des cuvettes (Priority-Flood, Barnes 2014), écoulement D8 par la plus forte pente, surface drainée, 60 bassins de plus de 6 km² (les autres forment les « petits bassins côtiers »), plus long chemin, pente moyenne, temps de concentration (formule de Kirpich), décalage de crue à la mer ≈ 0,6 tc. Surface totale 2 564 km² contre 2 512 km² pour l'île (écart de 2 %).

**Dynamique par bassin** : réservoir de sol (le sol mouillé ruisselle plus, une seconde averse donne un pic plus fort), deux réservoirs en cascade pour le retard, un écoulement lent des versants (K = 10 h) et un débit de base (K = 60 h). L'indice affiché est le débit rapporté à un débit de crue de référence (30 mm/h sur le bassin) et plafonné à 100 %.

**Dans la page** : chaque rivière est colorée et animée selon le débit de son bassin (attribut `bid` et tableau `qB`) ; chaque radier ferme selon le bassin où il se trouve ; la ligne « Rivières x % » reste la moyenne de l'île pondérée par la surface ; section « Bassins versants » du panneau Simulation : petite carte colorée par bassin (brunit quand le débit monte), toucher sur la petite carte ou sur la grande carte pour lire le nom, la surface, le plus long chemin, le retard, la pluie relative et le débit ; `KwIle.etat().bassins`.

**Repères à valider (aucun n'est une mesure de station)** : le champ de pluie (courbe d'altitude avec un maximum vers 900 m, abri derrière un relief au vent, montée sur le versant au vent ; rapport est/ouest de l'ordre de 2,5, plus faible que l'écart des cumuls annuels réels), la pluie maximale de 40 mm/h, le débit de crue de référence, les constantes des réservoirs. Le nom d'un bassin est celui de la commune la plus proche de son embouchure : il peut différer du nom de la rivière. Pas de crue soudaine de ravine à sec ni de laisse de crue observée, pas de calage sur des débits mesurés (à faire avec la banque Hydro et Météo-France).

Tests : `tests/hydro.test.cjs` (relief synthétique : conservation de la surface, cuvette vidée, retard et pic selon K, sol mouillé ; puis relief réel), `tests/simulation-ile-browser.py` (bassins, débits différents, décrue, petite carte). Non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone/iPad.


## Cyclone avec relief (17 décembre 2026)

Module pur `jeux/simulation-ile/cyclone.js` (sans DOM, testable sous Node) : le cyclone n'est plus une pluie et un vent identiques partout, il se pose sur le relief réel et sur les bassins versants de `hydro.js`.

- **Vortex** : rotation horaire (hémisphère sud) avec un appel d'air vers le centre ; même loi de vitesse et de pluie que l'ancien modèle (inchangée au centre de l'île), plus la translation de la tempête (moitié de sa vitesse).
- **Pluie par bassin** : 16 directions de vent précalculées (≈ 90 ms au démarrage) ; le versant au vent reçoit plusieurs fois ce que reçoit le versant abrité, la moyenne de l'île étant conservée. Le tableau de pluie (mm/h par bassin) alimente directement `hydro.js` (`pas` accepte un tableau). Plafond : 1 000 mm sur 24 h en moyenne de bassin (le record ponctuel est de 1 825 mm, Foc-Foc, 1966).
- **Vent avec le relief** : plus fort en altitude et sur la montée au vent, freiné à l'abri ; jamais au-delà de 110 % du vent maximal du cyclone ; rafales = 1,2 × le vent moyen. Les coupures de courant se calculent commune par commune (population) au lieu d'une valeur unique pour l'île ; le texte « Cultures » lit le vent du point regardé.
- **Interface** : la petite carte du panneau Simulation a trois modes (Bassins, Pluie du cyclone, Vent du cyclone), avec l'œil du cyclone ; la fiche d'un bassin affiche pluie en mm/h et sur 24 h, pluie déjà tombée, vent, rafales et direction d'où il vient. Le texte de l'île donne « Avec le relief : rafales jusqu'à… et pluie jusqu'à… ».
- **Limites et repères à valider** : tous les coefficients (exposant de la pluie 1,4, gain d'altitude, abri, rafales, plafonds) sont des repères de conception, sans calage sur des cyclones réels ; pas de bandes spiralées ni de mur de l'œil ; pas de houle ni de surcote ; la direction du vent est calculée au centre de chaque bassin ; un seul cyclone à la fois.
- Tests : `tests/cyclone.test.cjs` (sens de rotation, versants au vent dans les quatre directions, conservation de la pluie, débit plus fort au vent, vitesse de calcul), `tests/simulation-cyclone-browser.py` (Chromium, rendu logiciel). Non Stable, non testé sur iPhone/iPad.


## Volcan avec relief (17 décembre 2026)

Module pur `jeux/simulation-ile/lave.js` (sans DOM, testable sous Node) : la coulée de lave n'avance plus sur un trait à vitesse constante, elle suit le relief réel de `hydro.js`.

- **Chenal** : la lave part de la bouche et suit la plus forte pente (écoulement D8 du relief rempli). Sa largeur dépend de la pente : étroite sur forte pente, plus large sur le plat (de 0,6 à 4 fois 250 m). Elle ne remonte jamais de plus de 2 m.
- **Vitesse** : plus rapide sur forte pente (de 0,12 à 3 km/h, 1,2 km/h à 15 % de pente). Chaque cellule reçoit son heure d'arrivée (plus court chemin).
- **Volume** : le volume émis (petite 1, moyenne 8, grande 60 millions de m³ ; épaisseur 3 m ; débit 40 m³/s) fixe la surface couverte et la durée d'émission (volume ÷ débit). La coulée s'arrête quand le volume est épuisé.
- **Bassins versants** : le module liste les bassins touchés avec l'heure de première arrivée et les cellules de cours d'eau coupées. Le panneau l'écrit (« bassins touchés : … dès … h ») et le sélecteur « Volume émis » refait le calcul. Sur le relief réel, le volume moyen donne environ 10 km et un chenal qui reste dans un bassin puis touche les petits bassins côtiers ; avec le grand volume la coulée atteint la mer et coupe des cours d'eau.
- **Effets** : la route coupée et l'arrivée à la mer viennent maintenant du modèle (heure d'arrivée sur les cellules de route ; mer atteinte si le volume suffit). Le volume moyen n'atteint pas toujours la mer, ce qui est voulu.
- **Dessin** : cellules posées sur le relief (jusqu'à 3 000), du jaune orangé (jeune) au rouge sombre (refroidi). L'ancien ruban reste calculé en repli si l'hydrologie est indisponible.
- **Limites et repères à valider** : vitesses, largeur du chenal, épaisseur, débit et volumes sont des repères de conception, sans calage sur une éruption réelle (aucune comparaison avec les coulées de 2004 ou 2007) ; une seule branche principale (pas de bifurcation) ; pas de tunnels de lave, pas de refroidissement de la croûte en profondeur (la pluie et les rivières ne freinent que le front, voir la section suivante) d'un cours d'eau ; maille de 107 m, donc peu précise pour les petites ravines.
- Tests : `tests/lave.test.cjs` (vitesse, pente forte plus longue et plus étroite, volume, mer, relief réel), `tests/simulation-volcan-browser.py` (Chromium, rendu logiciel). Non Stable, non testé sur iPhone/iPad.

## Volcan : pluie, rivières et vapeur (18 décembre 2026)

La météo et l'hydrologie de la page agissent maintenant sur la coulée (`lave.js` : option `meteo`, `facteur`, `instant`, `vapeurs`).

- **Frein de la pluie** : la vitesse de la lave est multipliée par 1 − 0,25 × (pluie ÷ 40 mm/h, plafonné à 1) sur le bassin où elle coule. Même zone atteinte, heure d'arrivée plus tardive.
- **Frein des rivières** : dans une cellule de cours d'eau (au moins 3 km² de bassin amont) qui coule, la vitesse est encore multipliée par 1 − 0,55 × débit relatif (0 à 1, débit de l'hydrologie de la page). La vitesse ne descend jamais sous 25 % de la vitesse sèche. Sur le relief réel, volume moyen, pluie de 40 mm/h et rivières en crue : front de 9,3 h à 15,7 h (frein moyen 33 %).
- **Vapeur** : un point de vapeur de contact sur la lave encore chaude (moins de 6 h) qui croise un cours d'eau qui coule, un point de vapeur de front (moins de 2 h) sous la pluie. 48 points au plus, 320 grains animés (`ShaderMaterial` en points, fondus, emportés vers l'ouest par l'alizé, orangés la nuit). L'âge se mesure depuis l'heure où la cellule est couverte (arrivée ou tour d'émission), ce qui allume aussi mieux le front de la coulée.
- **Recalcul** : quand la pluie ou le débit change d'une classe (pas de 10 mm/h et de 0,25), le modèle est recalculé (quelques ms). Le front ne recule jamais : il se fige jusqu'à ce que le nouveau calcul le rattrape.
- **Panneau** : ligne « Pluie et rivières » (frein moyen en %, vapeur de contact, vapeur au front).
- **Limites et repères à valider** : les freins (0,25 et 0,55), la pluie de référence (40 mm/h), la durée de vie de la vapeur et la hauteur des panaches sont des repères de conception, sans mesure. Pas d'explosions de vapeur, pas de bouchage d'un cours d'eau par la lave, pas de dérive du panache selon le vent réel (alizé fixe), pas de son. La lave ne consomme pas d'eau : le débit de la rivière n'est pas modifié.
- Tests : `tests/lave.test.cjs` (facteur, freins, vapeur, relief réel), `tests/simulation-volcan-browser.py` (frein, vapeur visible, plus de vapeur quand la lave refroidit, front qui ne recule pas). Non Stable, mesuré dans Chromium (rendu logiciel), non testé sur iPhone/iPad.

## Crues, routes coupées, glissements et isolement (18 décembre 2026)

Module `jeux/simulation-ile/crues.js` (pur, testable sous Node) branché dans la page. Il relie la crue de chaque bassin (`hydro.js`) et la pluie du cyclone (`cyclone.js`) au réseau routier.

- **Graphe des routes** : les routes de classes 1 à 5 de `roads.json` (36 855 sommets, environ 39 000 tronçons) sont fusionnées sommet par sommet, les bouts libres sont raccordés au sommet le plus proche (70 m), puis les tronçons séparés par moins de 350 m sont reliés (263 raccords) : les données OSM simplifiées perdent des jonctions, sans ce raccord le réseau se coupe en 300 morceaux. Construit en environ 150 ms au chargement ; environ 98 % des sommets (36 028 sur 36 855) sont ensuite dans une seule composante.
- **Radiers** : les 610 radiers existants sont rattachés à leur tronçon ; un radier ferme son tronçon quand le débit de son bassin dépasse son seuil (mêmes seuils que les marqueurs rouges).
- **Glissements de terrain** : 93 talus sur des pentes de plus de 25° au bord des routes (un par case de 230 m, 35 % des pentes raides retenues). Chaque bassin a un réservoir de saturation des sols (pluie cumulée, vidange en 60 h). Quand il dépasse le seuil du talus (150 mm sur pente très forte, jusqu'à 350 mm sur pente modérée, ±20 %), le talus glisse et coupe la route. Il est déblayé au bout de 24 h minimum, seulement quand la saturation est retombée sous la moitié du seuil.
- **Isolement** : une commune est dite coupée quand, sans coupure, son point d'ancrage (centre de la commune) rejoignait Saint-Denis ou Saint-Pierre par la route et que ce n'est plus le cas. Avec tous les glissements déclenchés : Salazie, Cilaos, Entre-Deux, Saint-Benoît, Le Port. Avec les 10 talus les plus fragiles : Salazie et Cilaos seulement. La population est celle de la commune entière.
- **Secours** : le véhicule part de la caserne de la commune la plus proche en temps (ancre de commune, repère) et suit le plus court chemin (Dijkstra) en évitant les tronçons coupés. Le panneau donne la commune de départ, les kilomètres, les minutes et le détour dû aux routes coupées. Si aucun itinéraire n'existe, un hélicoptère part de la commune la plus proche en ligne droite, sans délai calculé. `KwIle.secours` gagne `km`, `minutes`, `helico`.
- **Carte et panneau** : marqueurs bruns pour les glissements, poteaux magenta sur les communes coupées (case « Radiers fermés »), ligne « Routes » dans le panneau (radiers fermés, glissements, communes coupées, population, saturation maximale).
- **Limites et repères à valider** : les vitesses par classe de route (90, 80, 60, 45, 35 km/h), les seuils de saturation, le délai de déblaiement, la part de pentes instables et la position des talus sont des repères de conception, sans calage sur un événement réel (ni cyclone, ni glissement documenté). L'ancre d'une commune est un sommet de route proche de son centre : Le Port, par exemple, peut apparaître coupé à cause de son ancre. Les communes sont comptées entières. Le raccord de 350 m est un choix pour réparer les données, pas une mesure. Pas de déblaiement par les équipes, pas de pont qui cède, pas de coupure d'électricité liée.
- Tests : `tests/crues.test.cjs` (20 tests : réseau synthétique, détour, impasse, saturation, déblaiement, radier, réseau réel et relief réel), `tests/simulation-crues-browser.py` (graphe, glissements visibles, Cilaos et Salazie isolés, secours par itinéraire et hélicoptère, captures paysage et portrait). Non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone/iPad.

## Volcan : conséquences humaines (18 décembre 2026)

Module `jeux/simulation-ile/humain.js` (pur, testable sous Node) branché dans la page, avec `lave.js` (coulée) et `crues.js` (routes).

- **Foyers menacés** : les 33 639 kaz de la page (positions le long des routes) à moins de 150 m d'une cellule de la coulée complète, avec le délai avant l'arrivée de la lave (heures depuis le début de l'éruption). 600 m autour : zone d'alerte. Habitants : 3,3 par foyer (chiffre déjà utilisé dans la page). Au cratère avec une grande coulée, un seul foyer est touché, après 53 h : l'enclos est presque vide.
- **Évacuation** : alerte au début de l'éruption, 1 h de préparation, puis trajet jusqu'au plus proche point sûr (centre d'une commune) sur le graphe des routes, à 50 % de la vitesse normale (circulation dense). Un foyer n'a « pas le temps » si l'arrivée de la lave moins la préparation moins le trajet est négative. « Sans route ouverte » : aucune route libre jusqu'à un point sûr. Les routes fermées par les radiers et les glissements comptent, et celles que la lave atteint dans les 1,5 h (préparation + 0,5 h).
- **Routes coupées par la lave** : chaque arête de route touchée par la coulée est coupée à l'heure d'arrivée de la lave ; elles s'ajoutent aux coupures de la section crues (communes coupées, secours qui contournent).
- **Gaz et cendres** : panache gaussien de sol plat (coefficients de Briggs, hauteur effective 100 m pour le gaz, 50 m pour les cendres qui retombent avec une décroissance de 4 km), indice relatif 0 à 1. Trois vents au choix dans le panneau : alizé (de l'est-sud-est, 15 km/h), vent d'ouest (12 km/h), vent faible (3 km/h, sans direction). Seuils : 0,2 forte, 0,02 sensible. Le panache est dessiné comme un ruban au sol et les foyers fortement exposés sont marqués en jaune.
- **Panneau** : lignes « Population », « Évacuation » et « Gaz et cendres ».
- **Limites et repères à valider** : tous les paramètres (rayon, préparation, ralentissement des routes, hauteur du panache, seuils, portée des cendres, vents types) sont des repères de conception, sans calage sur 2004 ni 2007 (aucun chiffre réel fourni). Le terrain et les brises de pente ne sont pas pris en compte pour le panache. L'indice n'est pas une concentration en SO2 et ne dit rien d'un seuil sanitaire. Des tronçons de route isolés dans les données peuvent apparaître « sans route ». Pas de mouvement de foule, pas de centres d'accueil, pas de capacité des routes.
- Tests : `tests/humain.test.cjs` (13 tests : foyers, délais, évacuation, sens et forme du panache), `tests/crues.test.cjs` (22 tests, dont `distances` et les coupures extérieures), `tests/simulation-humain-browser.py` (foyers, évacuation, routes coupées, vents, captures paysage et portrait). Non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone/iPad.

## Kaz sans collision, rivières dans le fond des vallées (18 décembre 2026)

**Kaz** (module `jeux/simulation-ile/kaz.js`, pur, testable sous Node). Contrôle fait sur 1 667 kaz dans les fenêtres de 9 communes : 43 paires qui se chevauchent, 985 qui empiétaient sur une route (la varangue tombait sur la chaussée) et 145 dans une rivière. Le placement refuse maintenant une kaz qui touche une route, une rivière ou une autre kaz (disque de rayon 0,7 × l'échelle, plus 2 m de marge), l'écarte jusqu'à 2,1 fois le décalage habituel ou la pose de l'autre côté, et la supprime sinon (environ 10 % de kaz en moins). Résultat : 0 chevauchement, 0 sur une route, 0 dans une rivière, 0 en mer. Les kaz comptées pour les foyers menacés (`KP`) ne changent pas.

**Rivières** (script `outils/recaler-rivieres.mjs`, `jeux/carte-3d-reunion/rivers.json` refait). Mesure sur le relief réel (`h.png`, écoulement D8 de `hydro.js`) : seuls 44 % des points d'ancienne rivière étaient sur un fond de vallée (canal drainant au moins 5 hectares), 8,2 % des pas remontaient de plus de 3 m, et 10 % des points étaient à plus de 61 m au-dessus du point bas voisin (rivières sur un flanc ou par-dessus un sommet). Chaque tronçon est retracé par un chemin de moindre coût dans un couloir de 10 cellules (≈ 355 m) autour du tracé d'origine : les canaux sont préférés, les montées sont pénalisées (logique de la gravité : l'eau descend), puis lissage et simplification à 5 m. Résultat : 709 tronçons sur 743 retracés (34 gardent leur tracé d'origine), 89,7 % des points sur un canal, 3,7 % de pas qui remontent (2,4 % pour les canaux D8 eux-mêmes), 10 % des points au plus à 33 m au-dessus du point bas voisin (43,7 m pour les canaux D8). Les 141 cascades de `M.falls` (dans `jeux/simulation-ile/promenade.html` et `jeux/carte-3d-reunion/index.html`) sont ramenées sur le tracé le plus proche : 139 déplacées, médiane 48 m, maximum 317 m. Les radiers (481 maintenant, 610 avant) et les bassins sont recalculés au chargement.

**Limites** : le relief de `h.png` a une cellule de 36 m, donc un fond de vallée plus étroit n'est pas résolu ; le retraçage suit le relief, pas un géoréférencement officiel (le calage d'origine avait déjà un écart médian de 110 m) ; 34 tronçons (ravines trop petites ou trop éloignées d'un canal) gardent leur tracé d'origine ; les cascades suivent le tracé le plus proche, pas la hauteur réelle de la chute ; `jeux/papang-news/carte-sim-data.js` (autre jeu, données générées par `outils/papang-carte-sim/build.py`) n'est pas régénéré. L'épaisseur des rubans d'eau n'a pas changé.

Tests : `tests/kaz.test.cjs` (10 : audit, placement, trois communes réelles, ancien placement en défaut), `tests/rivieres.test.cjs` (8 : sur canal, montées, flancs, cascades ; `RIVERS_OLD=<ancien rivers.json>` compare à l'ancien), `tests/simulation-kaz-rivieres-browser.py` (audit dans la page, radiers, captures paysage et portrait). Non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone/iPad.

### Vie sauvage (22 décembre 2026)
Case « Vie sauvage » du panneau Simulation (`vie.js`, `faune-vivante.js`) : 62 vivants par milieu et par saison, chaîne alimentaire de `KwFX_ECOSYSTEME`, effets du cyclone et de la coulée, points « Où il vit » (jamais pour une espèce au lieu sensible), visite de près de 32 animaux du Bestiaire. La réglette « Date » commande la saison. Pourcentages = repères, pas des comptages. Les étangs sont posés près de Saint-Paul, Saint-Louis et Saint-André (repère). Notice : `KWFX-ECOSYSTEME.md` (lot 2). Tests : `tests/vie-ile.test.cjs`, `tests/simulation-vie-browser.py`. Non testé sur iPhone/iPad.

### Les nids sur l'île (22 décembre 2026, 23 h)
Dans la case « Vie sauvage », huit oiseaux montrent leurs nids : tec-tec, zoizo la vierge, merle péi, zoizo blanc, zoizo vert, paille-en-queue, butor et poule d'eau. « Voir les nids » pose un médaillon par nid (l'image est le vrai modèle, à l'étape où il en est : orange pour la construction, bleu pour les œufs, corail pour les petits) ; toucher un médaillon, ou « Aller voir un nid », descend sur place, où le couple reprend là où il en est et va jusqu'à l'envol. Hors saison, « Attendre la saison des nids » avance le temps.
- **Jamais montrés** : papangue, tuit-tuit, pétrel de Barau, timize, hirondelle de Bourbon, salangane. Ils sont vulnérables, en danger ou en danger critique sur la Liste rouge (UICN France, MNHN, faune de La Réunion) : ni point, ni zone, ni nombre, et la page dit pourquoi.
- **Calculé** : `V.nids(id)` (`vie.js`) tire 150 emplacements dans le milieu favorable, choisit l'endroit dans la case (altitude, pente, étang), ne garde que ceux que la population occupe, puis suit les durées de `KwFX_ECOSYSTEME` (`etapeNid`). Un cyclone ou une coulée en fait disparaître. Ce ne sont pas de vrais nids relevés et leur nombre est un repère : c'est écrit à l'écran.
- **Repères** : un œuf par jour pendant la ponte ; une seule nichée par emplacement et par saison ; les étangs sont posés à la main.
- Lien direct : `promenade.html?vie=1&oiseau=merle&nids=1` (boutons « Vie sauvage sur l'île » et « Les nids sur l'île » du Directeur, onglet Simulation de l'île).
- Au passage : le panneau du haut se replie, la carte de texte de la loupe passe en bas de l'écran, et la nuit n'est plus assombrie deux fois.
- Le nid du butor peut être masqué en partie par un roseau : tourner autour avec le doigt. Vitesse non mesurée, non testé sur iPhone/iPad.


## Les nids des insectes sur l'île (23 décembre 2026)

Dans la case « Vie sauvage » de `promenade.html`, une partie « Les nids des insectes » : guêpe jaune, guêpe maçonne, abeille, mouche charbon, chipèque pardon, fourmi de feu, grillon. Un médaillon par nid, avec la photo du vrai modèle à l'étape où il en est ; on touche un nid, on descend le voir, le temps y passe et les insectes travaillent.

- `vie.js` : `NIDS_PETITS` (milieu, saison, durée) et `V.nidsInsecte(id)`, calcul pur. Une place est tirée du milieu favorable et ne bouge plus ; elle est vide si le milieu a trop souffert (cyclone, lave).
- `nids-insectes-ile.js` : médaillons, carte, lumière à l'heure de la Simulation. Le nid est celui du labo « La chaîne de la vie » (`insectes3d.js`, `terre3d.js`), sans copie ; l'île est dessinée derrière.
- `../ecosysteme-labo/insectes-dire.js` : le récit et le rythme des nids, communs au labo et à la Simulation.
- Adresse directe : `promenade.html?vie=1&insecte=fourmi-feu`.

Ce qui vient des sources : la guêpe maçonne sous les varangues, l'abeille dans les remparts, la fourmi de feu au soleil et surtout dans l'Est, la saison de la guêpe jaune. Repères : les altitudes, le nombre de nids, la durée des grandes colonies. Aucun lieu n'est un vrai nid relevé, et l'écran le dit.

Limites : la terre, la roche ou la branche ouverte est un décor posé devant l'île, pas creusé dans le relief de la carte ; le chant du grillon n'est pas joué ici. Test : `tests/simulation-nids-insectes-browser.py`, `tests/vie-ile.test.cjs`. Mesuré dans Chromium (rendu logiciel) seulement, fluidité non mesurée, non testé sur iPhone/iPad.

## Les animaux sur le vrai sol de la carte (23 décembre 2026)

Quand on descend voir un animal ou un nid d'oiseau dans `promenade.html`, le sol n'est plus une colline inventée : c'est celui de la carte à cet endroit, avec sa pente et son altitude, et on voit de là la vraie montagne, la vraie côte et la mer. L'altitude est écrite à côté du nom.

- `../bestiaire-reunion/vrai-sol.js` (calcul pur) : `reliefAutour` lit le relief autour du lieu, `relier` pose le décor dessus (replat de 3 à 13 m sous l'animal, puis la pente), `bord` efface le sol du décor pour laisser voir celui de la carte. Les décors du Bestiaire l'emploient seulement quand on leur donne `relief` : les labos ne changent pas.
- Le fond est peint par `KwFX_PAYSAGES.carte()` (remparts, forêts, lits de galets, mer, ciel) avec le vrai soleil de l'heure et du jour ; l'ombre de l'animal suit ce soleil. La carte vue de haut garde son aspect. `?paysages=0` rend l'ancien fond.
- `foretLoin`, dans le même fichier : la forêt continue jusqu'à 420 m, avec des photos prises dans la page des arbres Blender du Bestiaire (`lieux()` est du calcul pur : pas d'arbre en mer, sur une route ni sur un à-pic).
- `vie.js` : `V.coin` choisit dans la case un endroit qui ressemble au milieu de l'animal, pas trop en pente et loin d'une route ; les animaux dont le décor a des manguiers se visitent sous 700 m.
- Vus d'ici, les cars, bateaux, phares et repères agrandis pour la carte sont cachés : ils ne sont pas à l'échelle.

**Jamais de vrai sol pour une espèce au lieu secret** (tuit-tuit, pétrel de Barau, timize, lézard de Manapany, roussette noire…) : son décor reste inventé et la page le dit. 

Limites : le relief a un point tous les 36 m, l'affichage un tous les 100 m environ, donc un petit ressaut n'y est pas ; les arbres du décor et leur place sont inventés ; l'étang du butor et de la poule d'eau est posé près des vrais étangs, pas dessiné d'après eux ; le grain fin du fond est coupé à moins de 400 m, où il faisait des points. Les nids d'insectes gardent leur socle de terre. Tests : `tests/vrai-sol.test.cjs`, `tests/vie-ile.test.cjs`, `tests/simulation-vie-browser.py`. Mesuré dans Chromium (rendu logiciel) seulement, fluidité non mesurée, non testé sur iPhone/iPad.

## La falaise et la rivière sur le vrai relief (23 décembre 2026, soir)
- **Falaise** (hirondelle de Bourbon, salangane, paille-en-queue) : `falaisesCote()` de `jeux/bestiaire-reunion/vrai-sol.js` cherche sur le relief affiché les endroits où la mer est au pied et où la terre monte d'au moins 24 m en 70 m ; un lieu proche d'une route est écarté. Le décor est tourné vers le large, sa mer est au niveau zéro de la carte, les pans voisins suivent la ligne de la côte. Lieu calculé, pas un lieu de nid relevé.
- **Rivière** (bichique, anguille, chevrette) : `surRiviere()` prend le point le plus proche d'un vrai cours d'eau (moins de 420 m d'altitude, loin d'une route) et tourne le bassin vers l'aval. Hors de l'eau, on voit la vallée et la forêt ; sous l'eau, rien ne change. Le bassin et sa cascade restent un décor : ils n'existent pas à cet endroit.
- **La carte de texte** passe à droite sur un téléphone couché, et l'image se décale : l'animal reste visible.
- `reliefAutour({ cap, base })` : `cap` tourne le décor, `base` donne l'altitude de son zéro ; sans ces options, rien ne change.
- Un nid de paille-en-queue loin de la côte garde une falaise inventée, et la page le dit. La paroi de 17 m est celle de Blender : la vraie falaise du lieu peut être bien plus haute.
- Près de l'animal, l'écume de la carte est effacée : à cette échelle elle faisait des nappes blanches.
- Tests : `tests/vrai-sol.test.cjs`, `tests/simulation-vie-browser.py`. Mesuré dans Chromium (rendu logiciel) seulement, fluidité non mesurée, non testé sur iPhone/iPad.

## En mer, devant la vraie côte (23 décembre 2026, soir)
- **Tortues, dauphins et baleine** : `enMer()` de `jeux/bestiaire-reunion/vrai-sol.js` place l'animal en mer, à une distance de la côte choisie par espèce (tortues 200 à 350 m, grand dauphin 300 à 600 m, dauphin long bec et baleine 900 m à 3 km). Ces distances sont des repères, le lieu est calculé, ce n'est pas une observation.
- **Bouton « Sortir de l'eau »** : l'œil passe juste au-dessus des vagues, tourné vers la côte ; on voit l'île telle qu'elle est de cet endroit, avec le vrai soleil. « Sous l'eau » ramène près de l'animal.
- Le fond, les coraux et l'herbier restent inventés, et le fond est remonté pour qu'on le voie. Au loin, la mer du décor laisse la place à celle de la carte.
- Les lignes électriques, trop marquées vues de si loin, sont cachées dans cette vue.
- La plage de ponte n'est pas montrée sur l'île : jamais de lieu de ponte.
- Tests : `tests/vrai-sol.test.cjs`, `tests/simulation-vie-browser.py`. Mesuré dans Chromium (rendu logiciel) seulement, fluidité non mesurée, non testé sur iPhone/iPad.

## Toute la vie, vue de haut (23 décembre 2026)

La carte entière, avec environ 150 bêtes de trente espèces qui vivent à l'heure de la page.

| Ce qu'on voit | Preuve |
|---|---|
| Le dauphin long bec se repose le matin près de la côte ouest et chasse au large la nuit | source (fiche du Bestiaire) |
| Le petit molosse sort en flux au crépuscule et descend vers la mer | source (fiche) |
| Le paille-en-queue dort dans sa falaise | source (fiche) |
| Rats, tangues, taphiens dorment le jour ; le tangue dort plusieurs mois en saison sèche | source (fiches) |
| Les baleines sont là de juin à septembre | source (fiche) |
| Distances, vitesses, nombres, minute de sortie, jour d'arrivée et chemin de chaque baleine, heures de pêche du paille-en-queue | repères |

- **Lieux.** Ils sont tirés du milieu de chaque espèce (`vie.js`). Ce ne sont pas des animaux suivis ni un comptage. Un cyclone vide des places, comme pour les nids.
- **Ce qu'on ne montre pas.** Tuit-tuit, pétrels, lézard de Manapany et roussette noire ne sont jamais sur cette carte. Le papangue, l'hirondelle et la salangane en disparaissent quand ils rentrent dormir.
- **Taille.** Les animaux sont agrandis pour être vus, l'écran le dit.
- **Temps.** Une heure par seconde (journée), cinq jours par seconde (année). La date et l'heure sont celles de la page : soleil, saisons et nids suivent.
- **Images.** `vie-animaux.webp` : une colonne par espèce, quatre images du geste et une du repos, photographiées depuis les modèles Blender du Bestiaire. Aucun modèle 3D n'est chargé tant qu'on ne descend pas voir un animal.
- **Limites.** Pas de chasse entre animaux sur cette vue, pas d'insectes, fluidité non mesurée sur iPhone et iPad.

## Les insectes et les chasses, vus de haut (23 décembre 2026)

Dans « Toute la vie, vue de haut », deux boutons de plus.

- **Voir les insectes** : quinze insectes du Bestiaire (monarque africain, rhadama, voilier des citronniers, sphinx du liseron, abeille, guêpe jaune, mouche des fleurs, coccinelle, bébête l'argent, hanneton de la canne, anax empereur, pantale, criquet, sauterelle, grillon). Chacun sort à son heure et en sa saison : le hanneton vole au crépuscule d'octobre à décembre, la bébête l'argent de décembre à février. Toucher un insecte le nomme ; pour ceux qui ont un nid sur l'île, un bouton y descend.
- **Voir une chasse** : le temps s'arrête, la carte s'approche d'un chasseur réveillé, et la chasse se joue en sept à dix secondes. Dix-sept chasses, jamais deux fois la même de suite. Si personne ne chasse à cette heure, l'heure avance. Vue de haut, une chasse se joue aussi toute seule de temps en temps.
- **Preuves** : chaque lien « qui mange qui » est sourcé dans `KwFX_ECOSYSTEME`, ou dans la fiche du Bestiaire des insectes pour l'anax. Heures, saisons et milieux des insectes viennent de leurs fiches.
- **Comment ça finit** : pour le papangue contre le rat ou l'agame, `chasseRase` compare le temps du chasseur et celui de la proie, seule la distance à l'abri est tirée au sort. Pour le chat, 70 % à découvert et 17 % sous couvert (McGregor et al. 2015, Australie). Pour tous les autres, une fois sur deux : c'est un repère, l'écran le dit.
- **Ce qu'on ne montre pas** : aucune proie menacée, aucun insecte menacé ou dont le Bestiaire ne donne pas le lieu, aucune blessure. La proie prise disparaît dans quelques brins d'herbe.

Limites : nombres, distances, altitudes et vitesses en repères ; animaux et scènes très agrandis ; un rat en plein jour est une scène possible, pas une habitude ; l'insecte de nuit des chauves-souris est un modèle général, pas une espèce ; le butor pêche sans que l'eau de l'étang se voie à cette échelle.

## Les sons de l'île, vus de haut (24 décembre 2026)

Dans « Toute la vie, vue de haut », le bouton « Écouter l'île » fait entendre l'île. Un second toucher coupe tout.

- **L'ambiance** : jardin en bas, mi-pentes, forêt des Hauts, bord de mer, large ; la nuit prend le relais entre 17 h 54 et 19 h. Elle suit ce que l'on regarde. La pluie et le cyclone de la Simulation s'entendent aussi, et les oiseaux baissent sous la pluie.
- **Les animaux** : un animal visible et réveillé se fait entendre toutes les une à quatre secondes, plus souvent au lever du jour. Rat, souris, chat, endormi, lézard, tortue et sauterelle : seulement si on les touche. Le grillon et la sauterelle demandent que les insectes soient affichés.
- **Toucher un animal** fait entendre son bruit, et l'écran dit ce que c'est. L'agame, le bichique, l'anguille, la chevrette et les insectes silencieux n'en ont pas.
- **Une chasse** : un seul bruit, le geste du chasseur (aile, langue, coup de bec, plongeon). Le sonar des chauves-souris est ralenti, il est inaudible en vrai.
- **De près** : l'ambiance du décor, et ce que l'animal fait, comme dans son labo.

Tous les sons existaient déjà : Bestiaire de La Réunion, chants réglés du Bestiaire des insectes, pluie et vent de KwFX Météo (créés avec ElevenLabs). Ce ne sont pas des enregistrements de l'île : ne pas s'en servir pour apprendre un chant.

Repères : niveaux, pauses, altitudes de passage. Les nappes sont ramenées à la même force moyenne d'après une mesure (ffmpeg). Le signal est mesuré à la sortie dans Chromium, personne ne l'a écouté. Sur iPhone et iPad, la lecture après chargement reste à confirmer ; le bouton silence de l'iPhone peut couper le son.

Tests : `tests/vie-sons.test.cjs`, `tests/simulation-toute-la-vie-browser.py`.

## Les familles, vues de haut (24 décembre 2026)

Dans « Toute la vie, vue de haut », certains parents ont leurs petits avec eux. « Voir une famille » choisit un parent réveillé, s'approche et le suit ; si aucune famille n'est dehors à cette heure, l'heure avance.

| Famille | Mois | Ce qu'on voit | Preuve |
|---|---|---|---|
| Papangue | mai à novembre | un ou deux jeunes volants ; le parent lâche la proie, le jeune la rattrape | nourri au moins deux mois après le nid (Clouet 1978) ; mois calculés depuis la ponte |
| Poule d'eau | novembre à mai | trois à cinq petits autour d'elle | suivi de six à dix semaines (même espèce, hors de l'île) ; mois calculés |
| Tangue | janvier à mars | cinq à sept petits rayés, en file | comportement sourcé ; mois de Madagascar, repère pour l'île |
| Chat haret | toute l'année | deux ou trois chatons derrière leur mère | comportement sourcé ; saison non trouvée, repère |
| Dauphin long bec | toute l'année | un petit contre sa mère | saison non trouvée pour l'île, repère |
| Grand dauphin | toute l'année | un petit contre sa mère | aucune période bien marquée à La Réunion (atlas de l'IRD) |
| Baleine à bosse | juillet à septembre | un baleineau contre sa mère | plan directeur de conservation ; suivi des mères par Globice et la DEAL |

Les autres petits sont au nid (« Voir les nids ») ou vivent seuls dès la naissance : ils n'y sont pas. La part des parents qui ont des petits, leur croissance et les distances sont des repères. Les animaux sont agrandis. Les petits sont les modèles Blender du Bestiaire, photographiés.

Tests : `tests/vie-familles.test.cjs`, `tests/simulation-toute-la-vie-browser.py`.

## Le cyclone et l'éruption, vus de haut (24 décembre 2026)
Deux boutons dans « Toute la vie, vue de haut » : « Voir un cyclone » et « Voir une éruption ». Calcul pur dans `vie-alertes.js`.
- **Cyclone** : les animaux de terre et de l'air rentrent chacun à son moment (environ 4 s), attendent, puis ressortent (environ 7 s). Ceux de la mer restent dans la mer. Voile et traits de pluie sur la carte, vent et pluie dans le son. Hors saison, la scène se joue en février puis la date revient. La case « Cyclone » des réglages fait aussi rentrer les animaux, doucement au lieu d'un coup.
- **Éruption** : coulée calculée par le module de la Simulation (8 millions de m³, bouche placée sur le flanc est), jusqu'à dix témoins choisis parmi les animaux que `vie.js` met dans les cases voisines. Ils s'écartent quand la lave approche ; aucun n'est montré pris. Les réglages du volcan reviennent ensuite et la vie sauvage n'en garde rien.
- **Sources** : Koen et al. 2026 (revue mondiale sur la faune et les cyclones : s'abriter, tenir sur place ou partir) ; La Palma 2021, Scientific Reports 2022 (lézards morts dans leurs abris devant la lave, chauves-souris actives). **Aucune observation de ces espèces pendant un cyclone ou une éruption à La Réunion n'a été trouvée** ; l'écran le dit.
- **Repères** : durées, distances de fuite, moment de chacun, place de la bouche, volume. Une éruption réelle se passe le plus souvent dans l'Enclos.
- Tests : `tests/vie-alertes.test.cjs`, `tests/simulation-toute-la-vie-browser.py`. Non Stable, mesuré dans Chromium (rendu logiciel) seulement, fluidité non mesurée, non testé sur iPhone/iPad.
