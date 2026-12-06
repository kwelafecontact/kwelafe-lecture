# Écart KwFX / grands moteurs graphiques

Tableau de pilotage : ce que KwFX sait faire, ce qui manque, et quoi construire ensuite.
Règle : une capacité ne passe à « solide » que si elle a un module dans `commun/`, une doc, un test,
un jeu qui l'utilise, une capture et une mesure d'images/s sur mobile.
Budget : 60 images/s iPhone et iPad récents, plancher 30 sur Android d'entrée de gamme. Repli obligatoire.

État vérifié le 7 déc. 2026 en lisant le rendu 3D commun (`commun/kwelafe.js`, `performances.js`) : la première version de ce
tableau (6 déc.) venait d'une simple recherche de mots-clés et se trompait sur plusieurs lignes. Elle est corrigée ici.
« Absent » veut dire « non trouvé dans le code lu », pas « impossible ».

| Capacité | État | Où | Référence visée | Coût mobile | Priorité |
|---|---|---|---|---|---|
| Rendu PBR + ciel physique (Sky) | solide | kwelafe.js | Unreal, Three | faible | fait |
| Éclairage par ciel (PMREM) | solide | kwelafe.js | Unreal, Babylon | moyen | fait |
| Tonemapping ACES | solide | kwelafe.js | tous | faible | fait |
| Ombres directionnelles (PCF, 1024 sur iPhone) | solide | kwelafe.js | Unreal | élevé | cascades à étudier |
| Bloom | solide | kwelafe.js, kwelafe-fx.js | UnrealBloom | moyen | fait |
| Qualité adaptative par paliers (résolution, bloom, ombres, 30 i/s) | solide | performances.js | scalability d'Unreal | faible | fait |
| Perte de contexte WebGL, pause en arrière-plan | solide | kwelafe.js | pratique iOS | faible | fait |
| Instanciation (décor, particules) | solide | decor.js, kwelafe.js | GPU instancing d'Unity | faible | étendre |
| Vagues (Gerstner) | présent | kwelafe-fx-marine.js | Water de Unity | moyen | reflets, écume |
| Anticrénelage MSAA du compositeur | FAIT le 7 déc. 2026 | kwelafe.js | tous | faible (2 éch. iPhone, 4 ailleurs) | fait |
| Niveaux de détail (instances à 2 niveaux + LOD standard) | FAIT le 7 déc. ; branché sur les champs de canne (decor.js, jeu témoin Tang i kour : −16 % de triangles par image en mesure) | kwelafe-fx-monde3d.js, decor.js | Unreal Nanite (idée) | faible | étendre aux arbres et touffes |
| Brouillard exponentiel et de hauteur | FAIT le 7 déc. (rendu vérifié dans Chrome) ; jeux en brouillard linéaire à migrer | kwelafe-fx-monde3d.js | Unreal Exponential Height Fog | faible | migrer les jeux |
| Occlusion ambiante (GTAO/SSAO) | absent | | Unreal, Three | élevé | 3, désactivable |
| Rayons de lumière (Maïdo, volcan) | absent | | Unreal | moyen | 2 |
| Particules sur GPU | absent | | Niagara | moyen | 3 (lave, pluie de cyclone) |
| Profondeur de champ | absent | | Unreal | élevé | 5, haut de gamme |
| Textures compressées KTX2/Basis | absent | | glTF Transform | gain mémoire | 3 |
| Géométrie compressée meshopt/Draco | absent | | glTF Transform | gain mémoire | 3 |
| Backend WebGPU optionnel | absent | | Babylon, Three | à voir | 6, repli WebGL2 |

Preuve du 7 déc. (MSAA) : captures de Kar Péi avant/après, poteaux et feuillage en escalier avant, lisses après ; tests
`tester-jeux.mjs` sur kar-pei, plas-pei, route-littoral, canons-barachois : mêmes erreurs avant et après (aucune nouvelle),
images/s identiques en rendu logiciel. Mesure réelle sur iPhone et iPad : à faire (Chrome sans carte graphique ici).

## Prochaine capacité recommandée
Lot 2 (en cours) : niveaux de détail étendus aux arbres et touffes de `decor.js` ; migrer un jeu vers le brouillard de hauteur (Kar Péi, par exemple) ; puis rayons de lumière (Maïdo, volcan). Mesure sur iPhone et iPad toujours à faire.
Chaque capacité : module dans `commun/`, doc, test, un jeu témoin mesuré avant/après avec `node outils/tester-jeux.mjs`.
