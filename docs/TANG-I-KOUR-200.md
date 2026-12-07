# Tang i kour : les 200 ajustements et améliorations

Lot de décembre 2026. Chaque ligne a été vérifiée dans `public/jeux-3d/tang-i-kour/jeu.js` (la plupart sont repérées par l'étiquette `[A]` dans le code).
Le jeu reste réservé aux administrateurs : il n'est pas dans `JEUX_PUBLIES` ni dans `JEUX_STUDIO_OUVERTS`.


## Départ, modes et équilibrage

1. Détection des appareils tactiles et petits écrans (moins de décor et de gouttes)
2. Départ du mode tranquille adouci (9,5 m/s au lieu de 10)
3. Distance de réaction exprimée en secondes de course (0,7 s minimum entre deux rangées)
4. Distance de réaction minimale entre motifs proportionnelle à la vitesse
5. Zone de choc plus indulgente (0,72 au lieu de 0,8)
6. Rayon de cueillette des letchis élargi
7. Invincibilité de 2 s après un choc
8. Ralentissement après un choc réduit à 18 %
9. Reprise de vitesse plus vive après un choc
10. Aimant de 9 secondes
11. Portée de l'aimant portée à 6
12. Invincibilité de 1,5 s quand le bouclier se brise
13. Plus de letchis dorés en mode problème
14. Série plus longue à tenir en mode tranquille (1,5 s)
15. Premier choc pardonné sur les 80 premiers mètres du mode tranquille
16. Les 45 premiers mètres sont sans obstacle
17. Prime de distance à chaque palier de 250 m
18. Dernière vie du mode tranquille : motifs espacés de 20 %
19. Motif de repos après trois motifs difficiles
20. Message d'avertissement au départ du mode problème

## Parcours et obstacles

21. Slalom : la voie libre se décale d'un cran à chaque rangée
22. Couloir : trois rangées avec une longue ligne de letchis
23. Pont : galets sur les trois voies avec un arc de letchis au-dessus
24. Tunnel de branches (deux branches à la suite)
25. Voiture qui fonce, plus rapide que les autres (mode problème)
26. Escalier de letchis à sauter
27. Phares jaunes sur les voitures
28. Rangées toujours espacées d'au moins 0,7 s, avec une voie libre garantie
29. Plaque de vitesse (turbo) sur une voie libre
30. Chevrons jaunes sur la plaque de vitesse
31. Accélération du tangue pendant 1,6 s sur la plaque
32. Le turbo élargit encore plus le champ de vision
33. Klaxon quand une voiture arrive dans la voie du tangue

## Nouveaux bonus

34. Letchi doré, rare, qui vaut 5 letchis
35. Cœur qui rend une vie
36. Cœur à 50 points quand toutes les vies sont là
37. Ressort : super saut pendant 8 secondes
38. Étoile dorée : points doublés pendant 10 secondes
39. Anneau doré autour du tangue quand les points sont doublés
40. Anneau vert aux pattes quand le ressort est actif
41. Halos lumineux derrière letchis et bonus
42. Les letchis et bonus flottent doucement
43. Le letchi doré tourne deux fois plus vite
44. Halos des letchis plus brillants la nuit
45. Le champ de vision s'élargit un instant à chaque bonus

## Points, scores et combos

46. Frôlement d'obstacle récompensé (+15)
47. Étincelles au frôlement
48. Beau saut par-dessus un obstacle récompensé (+10)
49. Paliers de série à 5, 10, 25, 50 et 100
50. Message quand une série d'au moins 10 est perdue
51. Bonus de fin : 5 points par letchi de la plus longue série
52. Multiplicateur de série affiché sous forme de pastille
53. Multiplicateur du mode affiché sous le score
54. Petit son tous les 500 points
55. Score qui gonfle à chaque gain
56. Score doré quand les points sont doublés
57. Cris variés après un choc (Aïe, Ouille, Bam)
58. Encouragements variés tous les 250 m
59. Message d'encouragement à la dernière vie

## Commandes

60. Saut gardé 0,15 s en mémoire avant l'atterrissage
61. Le navigateur ne fait plus défiler ni zoomer pendant les glissés
62. Seuil de glissé plus court sur écran tactile
63. Glissés enchaînés sans lever le doigt
64. Une touche maintenue ne répète plus l'action
65. Touches Z, Q, A, W en plus des flèches
66. Manette de jeu (croix, stick, A, B, Start)
67. Pause automatique quand la fenêtre perd le focus
68. Pause qui rappelle le moment, le rang, le score et le défi
69. Compte à rebours 3, 2, 1 avant de partir
70. Aide « Glisse vers le haut » affichée une seule fois dans la vie du joueur
71. Aide « Glisse sur le côté » pour les voitures
72. Vibration courte à la cueillette d'un bonus et au choc
73. Petite vibration à chaque palier de distance

## Interface

74. Score en direct en haut au centre
75. Pastilles des bonus actifs avec le temps restant
76. Pastilles qui clignotent dans les deux dernières secondes
77. Barre de progression vers le prochain moment de la journée
78. Barre dont la couleur suit le moment de la journée
79. Bords blancs qui accompagnent la vitesse
80. Bords rouges quand le tangue est touché
81. Cœurs qui battent à la dernière vie
82. Compteur de distance qui s'illumine à chaque palier
83. Interface rafraîchie 10 fois par seconde
84. Titre du jeu masqué pendant la course
85. Score nommé pour les lecteurs d'écran
86. Écran d'affiche : consigne courte
87. Écran d'affiche : rang, numéro de partie, record et défi
88. Meilleur score du jour sur l'écran d'affiche
89. Série de jours de défi sur l'écran d'affiche

## Fin de partie, rangs et succès

90. Statistiques cumulées (parties, distance, letchis, faufilages, vanilles, défis)
91. Lecture des statistiques tolérante aux données abîmées
92. Rang du tangue selon la distance cumulée (6 rangs)
93. Rang et distance restante avant le suivant à la fin
94. Nouveau rang annoncé
95. Succès annoncés à la fin de la partie
96. Fanfare quand on gagne un succès ou un rang
97. Titre de fin qui dépend du score
98. Points manquants pour l'étoile suivante
99. Plus longue course mémorisée et annoncée
100. Partage du score
101. Écran de fin allégé sur les petits écrans (pas de chevauchement)

## Contenu : faits, défis, succès

102. Fait vrai : jusqu'à 32 petits dans une portée, record des mammifères
103. Fait vrai : jusqu'à 39 cm, le plus grand tenrec
104. Fait vrai : ressemble au hérisson mais cousin des éléphants
105. Fait vrai : hérisse sa crête de poils et siffle
106. Fait vrai : vit seul sauf la mère et ses petits
107. Fait vrai : la chasse au tangue est réglementée à La Réunion
108. Fait vrai : introduit à La Réunion, Maurice, Comores, Seychelles
109. Fait vrai : petits rayés noir et blanc
110. Fait vrai : mange surtout des insectes
111. Fait vrai : bouche l'entrée de son terrier d'hibernation
112. Défi : ramasser 80 letchis
113. Défi : courir 2000 m
114. Défi : série de 30
115. Défi : frôler 10 obstacles
116. Défi : 20 sauts réussis
117. Défi : récupérer un cœur
118. Défi : attraper une étoile dorée
119. Défi : 3000 points
120. Défi : frôler 5 obstacles
121. Défi : sauter 10 obstacles
122. Défi : letchi doré
123. Défi : courir 1200 m
124. Défi : attraper un ressort
125. Défi : atteindre la nuit
126. Défi : 1500 points
127. Succès : Premier pas
128. Succès : Petit trot
129. Succès : Grande course
130. Succès : Marathon des cannes
131. Succès : Panier garni
132. Succès : Grande récolte
133. Succès : Série de feu
134. Succès : Faufileur
135. Succès : Frôleur
136. Succès : Gousse de vanille
137. Succès : Défi relevé
138. Succès : Nuit blanche
139. Succès : Beau sauteur
140. Succès : Cœur vaillant
141. Succès : Pépite
142. Succès : Ressort fou
143. Succès : Étoile dorée
144. Succès : Série légendaire
145. Succès : Grand score
146. Succès : Sans faute
147. Succès : Collectionneur
148. Succès : Funambule

## Décor de bord de route

149. Marquage des trois voies
150. Bande lumineuse sous la voie du tangue
151. Poteaux électriques
152. Clôtures de bois
153. Panneaux « attention tangue »
154. Filaos
155. Bougainvillées
156. Lampadaires qui s'allument la nuit
157. Bornes kilométriques
158. Tas de cannes coupées
159. Panneau de direction « Saint-Denis »
160. Abribus
161. Boîtes aux lettres
162. Fanions colorés

## Ciel, météo et lumière

163. Étoiles dans le ciel la nuit
164. Étoiles qui scintillent
165. Lune avec son halo
166. Lune qui monte pendant la nuit
167. Nuages qui dérivent
168. Nuages teintés selon l'heure et la pluie
169. Paille-en-queue qui traverse le ciel
170. Papillons de jour
171. Cerfs-volants dans le ciel de jour
172. Halo du soleil le jour
173. Brouillard plus serré la nuit et sous la pluie
174. Lucioles la nuit grâce à KwFX
175. Lampe frontale du tangue la nuit
176. Lampadaires : ampoule et halo allumés la nuit
177. Chemin mouillé et plus brillant sous la pluie
178. Éclairs pendant l'averse
179. Éclairs et roulis coupés si l'appareil demande moins de mouvement
180. Rafales de vent en mode problème
181. Pluie plus forte pendant une rafale
182. Pétales emportés par les rafales
183. Éclaboussures d'eau sous les pattes sous la pluie

## Le tangue et la caméra

184. Ombre du tangue qui reste au sol et rétrécit au saut
185. Le tangue s'écrase en retombant
186. Le tangue s'étire en montant
187. Plongeon de la caméra à l'atterrissage
188. La caméra suit un peu le tangue sur les côtés
189. Roulis de la caméra dans les virages
190. Bouclier visible autour du tangue et anneau d'aimant

## Performance et robustesse

191. Résolution plafonnée sur mobile
192. Moins de gouttes de pluie sur mobile
193. Moins de nuages sur mobile
194. Moins de papillons sur mobile
195. Papillons invisibles non animés
196. Matériaux et halos partagés en cache
197. Outils de test seulement avec ?debug
198. Vibration seulement si le son est actif
199. Événement KwFX « bonus » préchargé
200. Les erreurs du moteur d'effets n'arrêtent jamais le jeu
