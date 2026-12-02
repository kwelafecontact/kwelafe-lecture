# Plas Péi : audit iakwfx et 103 améliorations (2 décembre 2026)

## Audit iakwfx (avant → après, même banc `outils/tester-jeux.mjs --iakwfx`, écran de téléphone en paysage)

| | Avant | Après |
|---|---|---|
| Total | 89/100 PRESQUE | 90/100 À CONFIRMER |
| Ergonomie des boutons | 18/20 | 19/20 |
| Performance, stabilité, letchis | 20, 20, 10 | 20, 20, 10 |
| Effets et sons | 8/15 | 8/15 |
| Conception | 13/15 | 13/15 |

Limites honnêtes : le banc tourne sans carte graphique et avec un joueur automatique qui reste dans le menu. Les notes « effets » et « conception » ne bougent donc pas (« aucun son détecté », « aucun événement envoyé » viennent du joueur automatique, pas du jeu). Les images par seconde ne sont pas fiables : à refaire sur iPad et iPhone.
Ce que le banc a attrapé pendant le travail : le menu débordait en paysage sur téléphone (boutons sous la pastille des letchis), et deux boutons trop proches. Corrigés.
Vérifié à la main (Chrome sans carte graphique, scripts de test) : partie complète, indices, pause et reprise, explorer, mode problème, clavier, double clic, aucune erreur dans la console.

## Les 103 améliorations

**Règles et score**
1. Bonus « Éclair » (moins de 8 s, sans indice)
2. Bonus « sans indice » (+10 %, mode tranquille)
3. Indice écrit facultatif en mode tranquille (la zone reste affichée)
4. Indices progressifs en 3 niveaux (région, cercle plus étroit, altitude et voisin)
5. Coût croissant des indices (problème : ×0,7 / ×0,5 / ×0,35 ; tranquille : ×0,9 / ×0,8 / ×0,7)
6. Bonus « piles de suite »
7. Demi-points pour un « presque » en mode tranquille
8. Une vie regagnée toutes les 3 réussites de suite (mode problème)
9. Titre « Maître cartographe » (tout juste et très précis)
10. Qualité de précision en fin de niveau (Géomètre de précision, Œil de faucon…)
11. Éclairs et vies regagnées dans le récapitulatif
12. Record par niveau
13. Série de jours du défi du jour
14. Défi du jour avec des types de lieux variés
15. Défi du jour : tes lieux les plus ratés y sont ajoutés
16. Bouton « Réviser mes points faibles »
17. Statistiques par lieu (essais, réussites)
18. Carnet : pourcentage de réussite par lieu
19. Carnet : contour en pointillés pour les lieux à revoir
20. Taux de réussite global (menu et carnet)
21. Rangs de cartographe (Moussaillon à Grand cartographe)
22. Annonce d'un nouveau rang
23. Médailles bronze, argent, or annoncées pendant la partie
24. Tour de l'île : de 9 à 14 lieux selon le niveau
25. Vibration de fin de niveau

**Carte et gestes**
26. Boussole
27. Échelle graphique en km
28. Double toucher pour zoomer
29. Inertie du glisser
30. Clavier : flèches pour déplacer la carte
31. Clavier : + et − pour zoomer
32. Clavier : Espace ou Entrée pour valider et continuer
33. Clavier : I pour l'indice
34. Clavier : H pour la main
35. Affiner le repère aux flèches (Maj : pas ×4)
36. Bouton « Retrouver mon repère »
37. Réticule de précision (largeur de la zone de réussite autour du repère)
38. Altitude sous le repère (mode tranquille)
39. Bouton « Retirer le repère »
40. Petite vibration à la pose
41. Son de pose
42. Rebond du repère à la pose
43. Ondulation au sol à la pose
44. Position du repère calculée une seule fois par image (fluidité)
45. Étiquette « Océan Indien » au dézoom
46. Étiquettes hors écran non dessinées
47. Étiquettes sans réécriture inutile
48. Étiquettes des lieux trouvés plus discrètes au dézoom

**Résultat**
49. Ligne qui se dessine du repère au vrai lieu
50. Distance écrite sur la ligne
51. Étincelles au milieu de la ligne
52. Onde de choc au vrai lieu
53. Seconde onde dorée pour un « pile »
54. Altitude réelle du lieu
55. Temps à vol de paille-en-queue
56. Icônes dans les titres (lisible sans les couleurs)
57. Message-bulle du résultat
58. Événement KwFX « presque »
59. Événement KwFX « pépite » pour un pile
60. Bonus détaillés dans la ligne de points
61. Résultat annoncé aux lecteurs d'écran

**Vie de la carte**
62. Lueur pulsante au cratère du Piton de la Fournaise
63. Fumée du volcan
64. Paille-en-queue qui survole l'île
65. Bateaux à voile au large
66. Alizé léger KwFX (quelques pétales)
67. Ambiance sonore qui arrive en fondu
68. Annonce du chapitre au début de chaque chapitre

**Interface**
69. Pause : reprise exacte de la partie
70. Recommencer le niveau depuis la pause
71. Progression « lieu 3/8 »
72. Question adaptée au type de lieu (« Trouve la commune », « Trouve le sommet »…)
73. « Au programme » : aperçu des lieux du niveau dans le menu
74. Message d'aide pendant les deux premières parties
75. Le nom du lieu apparaît avec une animation
76. Le bouton « C'est là ! » respire
77. Bouton plus grand (58 px)
78. Pastille du nombre d'indices utilisés
79. Animation de la vie perdue
80. Boutons de la carte à gauche (option gaucher)
81. Marges de sécurité iPhone à gauche et à droite
82. Menu compact en paysage sur téléphone
83. Outils en deux colonnes en paysage
84. Bouton renommé « Pause et menu »
85. Nom accessible du bouton Son
86. Fenêtres déclarées comme dialogues
87. Noms accessibles des boutons « Valider » et « Retirer »
88. Partage possible après tout niveau réussi
89. Bouton « Carnet des lieux » sur l'écran de fin
90. Le bouton de suite annonce le nom du chapitre
91. Lien vers l'album péi
92. Message « Plus d'indice »

**Contenu**
93. Mode « Explorer l'île » (promenade libre)
94. Noms qui apparaissent selon le zoom dans l'explorateur
95. Fiche, type, région et altitude au toucher dans l'explorateur
96. Nouveau lieu : Voile de la Mariée
97. Nouveau lieu : Col des Bœufs
98. Nouveau lieu : Grand Étang
99. Fiches ajoutées (Bras-Panon, Les Avirons, Trois-Bassins)

**Robustesse**
100. Mémoire graphique libérée quand un objet quitte la carte
101. Message si l'appareil perd l'image (retour d'une autre appli)
102. Bouton « Réessayer » si le chargement échoue
103. Le dernier indice ne donne plus un voisin collé au lieu (il donnait la réponse)

## À savoir
- Les positions des trois nouveaux lieux sont des approximations à 1 à 2 km près (zone de réussite large), comme les autres lieux-dits. À affiner avec une source officielle.
- Jamais de minuteur visible : le bonus « Éclair » est silencieux, sans compte à rebours, conformément à tes règles.
- Pas de nouvelle voix, aucun achat caché.
- L'album péi n'est pas encore alimenté par Plas Péi (un lien seulement) : il faudrait des images de communes côté serveur.
- Fichiers : `public/jeux-3d/plas-pei/` (jeu.js, monde.js, donnees.js, index.html), catalogue iakwfx (collection et maîtrise passés à vrai).
