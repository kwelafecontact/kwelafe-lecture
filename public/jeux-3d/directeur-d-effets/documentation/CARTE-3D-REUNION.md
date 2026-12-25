# Carte 3D de La Réunion (15 décembre 2026)

Outil de visite, **pas un jeu** : aucune règle de jeu, ni niveaux, ni score. Page `jeux/carte-3d-reunion/index.html`, three.js du Studio (`jeux/commun/three.module.js`, r187), OrbitControls module dans `lib/`, aucun moteur modifié, aucune requête réseau.

## Contenu
- Relief réel fixe (Terrarium, réglage retiré), texture 4K, mer.
- Routes en vrai bitume posées sur le relief, rivières et cascades animées (bouton Animations).
- Infrastructures tirées d'OpenStreetMap : ponts et viaducs (piles), tunnels, aéroports (pistes, taxiways, hélistations), ports, zones industrielles, usines à cheminées, centrales, panneaux solaires, éoliennes animées, pylônes et câbles, barrages, digues, stades, phares, mâts ; 65 noms.
- Cases Routes, Rivières, Cascades, Infrastructures, Noms ; boutons Aéroport, Port, Viaduc du Littoral.

## Communes (lot 2)
Limites des 24 communes tracées sur le relief (case Communes), liste déroulante et toucher sur la carte : fiche avec population (OpenStreetMap, année non précisée, à confirmer), surface et altitudes calculées sur la carte (échantillonnage tous les 400 m, approximatif). Données `communes.json`. Pas encore de texte d'histoire par commune.

## Heure du jour et météo (lot 3)
Curseur Heure (0 à 24 h, bouton Maintenant = heure de La Réunion, UTC+4), liste Beau temps, Nuageux, Pluie. La teinte de la lumière (aube, soir orangé, nuit) est un filtre sur l'image, pas un vrai soleil : pas d'ombres portées, la texture reste celle du plein jour. Heures de lever et coucher approximatives. Nuages en sprites qui dérivent vers l'ouest, pluie en traits autour du point regardé (seulement de près). Les modules KwFX Ombres et KwFX Météo ne sont pas branchés. Coûte de la performance : non mesuré sur iPhone/iPad.

## Circulation et animaux (lot 4)
Case « Vie » : 170 voitures et cars jaunes qui roulent sur les routes principales (classes 1 à 3 d'OSM), 4 avions autour de Roland-Garros et de Pierrefonds, 4 bateaux au départ du Port, 3 baleines à bosse au large de la côte ouest, 10 paille-en-queue le jour et 6 pétrels de Barau la nuit (après 18 h 50 et avant 5 h 50). Tout est simulé : les trajets sont des allers-retours et des boucles, pas des horaires ni des suivis réels, les vitesses sont accélérées et les engins agrandis selon la distance de la caméra pour rester visibles. Les baleines sont affichées toute l'année alors qu'elles ne passent à La Réunion que de juillet à octobre environ. Les zones de vol des oiseaux sont tirées au hasard dans les Hauts, pas relevées sur des observations. Aucun son, aucune voix. Test : `tests/carte-3d-reunion-browser.py`. Non Stable, non testé sur iPhone/iPad, coût en performance non mesuré.

## Données
`base.jpg`, `h.png`, `roads.json`, `rivers.json`, `infra.json` (OpenStreetMap, ODbL ; relief Terrarium). `roads.json` ne contient plus les tronçons de ponts et tunnels (dessinés par `infra.json`).

## Limites
- Hauteurs des ouvrages estimées ; le viaduc de la Nouvelle route du Littoral est plus bas que le réel.
- Deux pistes parallèles à Roland-Garros viennent des données OSM telles quelles.
- Page lourde : non mesurée sur iPhone/iPad.
- Test : `tests/carte-3d-reunion-browser.py` (Chromium, rendu logiciel, paysage et portrait). Non Stable, non testé sur iPhone/iPad, aucun déploiement certifié.

## Cours d'eau : données du TCO (16 décembre 2026)
`jeux/carte-3d-reunion/rivers.json` est refait d'après « Les cours d'eau de l'Île de la Réunion » (SANDRE, publié sur data.tco.re, jeu `cours_d_eau_reu-mif`, Licence Ouverte Etalab, données du 4 août 2023) : 743 tronçons (classes 1 et 2 du jeu = grands cours d'eau, 3 = moyens, 4 = ravines et petits), au lieu des tracés OpenStreetMap (conservés dans l'historique git, `rivers.json` d'avant). Les coordonnées WGS84 sont projetées en Web Mercator (zoom 13) puis calées sur la carte par un décalage ajusté sur les anciens tracés : écart médian d'environ 110 m, premier quartile d'environ 50 m (le calage n'est pas un géoréférencement officiel). Points espacés d'au moins 8 m, tronçons orientés de l'amont vers l'aval d'après le relief de `h.png`. Limites : les cascades (liste à part) n'ont pas changé ; le jeu ne dit pas la largeur réelle, les trois largeurs d'affichage restent des repères ; données de 2023.

Cascades recalées (16 décembre 2026) : sur les 141 cascades et bassins de `M.falls` (dans `jeux/carte-3d-reunion/index.html` et `jeux/simulation-ile/promenade.html`), 103 ont été déplacées sur le tronçon le plus proche des cours d'eau du TCO (grands et moyens, déplacement de 450 m au plus, la plupart sous 200 m) ; 38 gardent leur position d'origine parce qu'aucun tronçon n'est à moins de 450 m (ravines absentes des classes 1 et 2 du jeu ou cascades en bordure). Le recalage suit les rivières du TCO, pas la hauteur réelle de la chute : à vérifier sur le terrain pour les cascades nommées.

## Paysages péi (22 décembre 2026)
L'aspect de l'île vient maintenant de KwFX Paysages (`lib/kwelafe-fx-paysages.js`, copie identique du module) : remparts de basalte plissés et verts, forêts des Hauts, plaine des Sables, Enclos et cratère Dolomieu, Grand Brûlé, savane de l'ouest, champs, quartiers, lits de galets, cascades en plusieurs filets, lagons à l'ouest seulement, ciel et mer jusqu'à l'horizon. Le curseur Heure place le vrai soleil et l'ombre des montagnes ; le filtre de couleur ne porte plus que la moitié de la teinte. Les lignes du lot 3 sur l'heure (« pas un vrai soleil ») ne valent plus que pour `?paysages=0`, qui rend l'ancien aspect. Panneau repliable, noms jamais superposés ni visibles à travers une montagne, netteté qui baisse seule si l'image traîne. `base.jpg` ne sert plus qu'à la mer. Statut, mesures et limites : `documentation/KWFX-PAYSAGES.md`. Non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone/iPad.

## Se balader : La Réunion vue de près (24 décembre 2026)
`jeux/carte-3d-reunion/marche.js` (personnage, herbe) et `pres.js` (données réelles) ; 149 carrés de 4,56 km dans `pres/`, rangés en 46 blocs, fabriqués par `python3 outils/carte-reunion/pres.py <dossier>` (réseau requis, environ une demi-heure).
Relevé (IGN, Licence Ouverte 2.0) : photo aérienne (4,5 m par point), place et hauteur des arbres (LiDAR HD), champs de canne et cultures (RPG), emprise et hauteur des bâtiments (BD TOPO), couleur des toits.
Imaginé : espèce des arbres, façades, forme des toits, grain du sol. Le relief reste celui de la carte (environ 18 m par point). Les carrés ne partent pas dans le paquet du Directeur d'effets (trop lourds).
Tests : `tests/reunion-pres.test.cjs`, `tests/reunion-balade-browser.py`. Vu dans Chromium sur ordinateur seulement, fluidité non mesurée, non testé sur iPhone ou iPad.
