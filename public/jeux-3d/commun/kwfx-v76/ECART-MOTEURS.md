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
| Niveaux de détail (instances à 2 niveaux + LOD standard) | FAIT le 7 déc., AUTOMATIQUE pour tous les jeux 3D (socle `lodAuto`) : champs de canne (Tang i kour −16 % de triangles par image), flamboyants (Kar Péi −9 %), puis cocotiers (1 624 → 140 triangles de loin), bananiers (180 → 70) et kaz (586 → 258) | kwelafe-fx-monde3d.js, decor.js, kwelafe.js | Unreal Nanite (idée) | faible | mesurer l'effet réel dans les jeux (Chrome sans carte graphique ici) |
| Brouillard exponentiel et de hauteur | FAIT le 7 déc. (rendu vérifié dans Chrome) ; option `brouillard: { densite, base, decroissance }` du socle ; Kar Péi et Kar Péi Tour 3D (three r160 intégré) migrés ; sans effet au bord de mer, il éclaircit l'air en altitude (non vérifié visuellement dans les Hauts) ; ne s'applique que si le texte du brouillard de la version de three est reconnu (sinon aucune modification) ; Préfecture Péi n'initialise pas sa scène 3D, Letchi Express utilise un three plus ancien incompatible | kwelafe-fx-monde3d.js | Unreal Exponential Height Fog | faible | migrer les autres jeux 3D du socle |
| Ciel procédural lié à l'heure de La Réunion | présent (7 déc.) | kwelafe-fx-ciel.js | Sky d'Unreal | faible | à brancher dans d'autres jeux |
| Étalonnage, FXAA, profondeur de champ sans compositeur (jeux three.js directs) | présent (7 déc.) | kwelafe-fx-cinema.js | post-process d'Unity | moyen | ne pas empiler avec le socle |
| Banc d'essai de fluidité sur l'appareil | présent (7 déc.) | kwelafe-fx-banc.js | profileur d'Unreal | faible | mesurer sur iPhone/iPad |
| Forêt tropicale dense (étages, percées, brume, sentier, qualité adaptative) | présent (7 déc.) | kwelafe-fx-foret-dense.js | forêts de Three.js, instancing d'Unity | moyen (11 à 14 appels, 4 500 plantes) | brancher dans un jeu ; mesurer sur iPhone ; arbres plus fidèles, imposteurs |
| Cascades, bassins, rivières (chute en brins sur parabole, impact, ondes, écume, brume, embruns, arc-en-ciel, débit selon la météo, profondeur, courant, creusement du relief) | présent (7 déc.) | kwelafe-fx-cascade.js | Water de Unity, VFX waterfall d'Unreal, exemples d'eau de Three.js | faible à moyen (7 à 9 appels, 4 shaders légers, jusqu'à 560 gouttes) | brancher dans un jeu ; mesurer sur iPhone ; reflets exacts, ombres sur l'eau, éclaboussures sur les rochers |
| Occlusion ambiante (GTAO/SSAO) | absent | | Unreal, Three | élevé | 3, désactivable |
| Rayons de lumière | FAIT le 7 déc. : passe écran (flou radial, sans occlusion) ; option `rayons: { force }` du socle, coupée au palier « sans halo » ; activée sur Tang i kour ; rendu vérifié dans Chrome (soleil bas, stries chaudes) ; version 2D (faisceaux additifs, météo) dans Maïdo Run, vérifiée seulement par typage, pas encore vue à l'écran | kwelafe-fx-monde3d.js, kwelafe.js, maido-run.ts | Unreal Light Shafts | moyen | voir Maïdo Run à l'écran ; Coulée de lave (2D, scène de nuit) et Bouclier volcan (décor en image fixe) n'ont pas de soleil : rien à y brancher |
| Particules sur GPU | absent | | Niagara | moyen | 3 (lave, pluie de cyclone) |
| Profondeur de champ | absent | | Unreal | élevé | 5, haut de gamme |
| Textures compressées KTX2/Basis | absent | | glTF Transform | gain mémoire | 3 |
| Géométrie compressée meshopt/Draco | absent | | glTF Transform | gain mémoire | 3 |
| Backend WebGPU optionnel | absent | | Babylon, Three | à voir | 6, repli WebGL2 |

Preuve du 7 déc. (MSAA) : captures de Kar Péi avant/après, poteaux et feuillage en escalier avant, lisses après ; tests
`tester-jeux.mjs` sur kar-pei, plas-pei, route-littoral, canons-barachois : mêmes erreurs avant et après (aucune nouvelle),
images/s identiques en rendu logiciel. Mesure réelle sur iPhone et iPad : à faire (Chrome sans carte graphique ici).

## Prochaine capacité recommandée
Regarder à l'écran les faisceaux de Maïdo Run et le brouillard de hauteur dans les Hauts ; migrer les jeux 3D restants vers le brouillard de hauteur ; ombres en cascade ; occlusion ambiante désactivable. Mesure sur iPhone et iPad toujours à faire.
