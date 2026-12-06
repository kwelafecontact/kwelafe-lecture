# Écart KwFX / grands moteurs graphiques

Tableau de pilotage : ce que KwFX sait faire, ce qui manque, et quoi construire ensuite.
Règle : une capacité ne passe à « solide » que si elle a un module dans `commun/`, une doc, un test,
un jeu qui l'utilise, une capture et une mesure d'images/s sur mobile.
Budget : 60 images/s iPhone et iPad récents, plancher 30 sur Android d'entrée de gamme. Repli obligatoire.

Premier état (6 déc. 2026) établi par recherche de mots-clés dans `commun/` hors three/pixi : à confirmer
capacité par capacité avant de s'y fier. « Absent » veut dire « non trouvé », pas « impossible ».

| Capacité | État | Référence visée | Coût mobile | Priorité |
|---|---|---|---|---|
| Bloom (sprites WebGL2) | partiel (existe dans kwelafe-fx.js) | Unreal bloom, UnrealBloomPass | moyen | généraliser à la 3D |
| Qualité adaptative (particules, bloom, résolution) | partiel (kwelafe-fx.js) | scalability d'Unreal | faible | étendre à tout le rendu 3D |
| Perte de contexte WebGL | présent (18 fichiers) | pratique iOS | faible | auditer la reprise |
| Vagues (Gerstner) | présent (5 fichiers) | Water de Unity/Three | moyen | ajouter reflets et écume |
| Élimination hors champ (frustum) | partiel (7 fichiers) | tous | faible | ajouter LOD |
| Tonemapping ACES | absent | Unreal, Three | faible | 1 |
| Éclairage par ciel (IBL/PMREM) | absent | Unreal, Babylon | moyen | 2 |
| Ciel atmosphérique (diffusion) | absent | Preetham, Hosek | faible | 2 |
| Ombres (cascades ou contact) | absent | Unreal | élevé | 3, version bon marché d'abord |
| Occlusion ambiante (SSAO/GTAO) | absent | Unreal, Three | élevé | 4, désactivable |
| Brouillard et rayons de lumière | absent | Unreal | moyen | 3 (Maïdo, volcan) |
| Anticrénelage (FXAA/SMAA/TAA) | absent | tous | faible | 2 |
| Instanciation massive | absent | Unity GPU instancing | faible | 1 (canne, filaos, vacoas) |
| Niveaux de détail (LOD) | absent | Unreal Nanite (idée) | faible | 1 |
| Particules sur GPU | absent | Niagara | moyen | 3 (lave, pluie de cyclone) |
| Profondeur de champ | absent | Unreal | élevé | 5, haut de gamme seulement |
| Résolution dynamique | absent | Unreal TSR (idée) | faible | 1 |
| Textures compressées KTX2/Basis | absent | glTF Transform | gain mémoire | 3 |
| Géométrie compressée meshopt/Draco | absent | glTF Transform | gain mémoire | 3 |
| Backend WebGPU optionnel | absent | Babylon, Three | à voir | 6, repli WebGL2 |

## Prochaine capacité recommandée
Lot 1, faible coût et fort effet : tonemapping ACES + résolution dynamique + instanciation avec LOD.
Premier jeu témoin : un jeu 3D existant (par exemple Kar Péi ou Letchi Express), mesuré avant/après avec
`node outils/tester-jeux.mjs`.
