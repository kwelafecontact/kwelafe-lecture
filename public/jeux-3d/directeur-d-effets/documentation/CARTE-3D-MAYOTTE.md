# Carte 3D de Mayotte et de son lagon (23 décembre 2026)

Demande de KWélafé : refaire une autre île de l'océan Indien comme celle de La Réunion, à partir d'un vrai relevé laser. Page `jeux/carte-3d-mayotte/` (`index.html`, `carte.js`), **carte, pas un jeu** : ni score, ni minuteur, ni voix. three.js du Studio, aucun moteur modifié, aucune requête vers un autre site.

## Ce qu'on y fait
- Tourner autour de l'île, toucher un point : altitude, végétation, commune, ou profondeur du lagon avec l'origine de la mesure.
- Baisser le niveau de la mer jusqu'à 145 m : le récif sort de l'eau, puis le lagon se vide.
- Choisir l'heure (vrai soleil du jour, ombre des montagnes, villages allumés la nuit) et le temps qu'il fait.
- Aller à douze lieux et aux 17 communes. Cases Routes, Rivières, Bâtiments, Communes, Noms, Vie.

## Sources
Licence Ouverte pour toutes. **À régler avant de vendre la carte** : la fiche du modèle de façade du Shom (milieu du lagon) annonce la Licence Ouverte 2.0 et, plus bas, « ni modification ni redistribution sans l'accord du distributeur ». Demander l'accord écrit du Shom. Voir `documentation/SOURCES-ET-LICENCES.md`.

| Donnée | Source | Finesse |
|---|---|---|
| Relief de la terre | RGE ALTI 2.0 de l'IGN, département 976, édition 2013. La carte des sources livrée avec dit « laser topo » pour toute la terre | mesuré à 1 m, lu à 5 m, maillé à 30 m, détail de lumière à 10 m |
| Récif, passes, petits fonds | Litto3D Mayotte 2012 (Shom, IGN) : laser et sonar | 5 m, maillé à 30 m |
| Milieu du lagon | MNT de façade de Mayotte, projet Homonim (Shom, 2016, doi 10.17183/MNT_MAY100m_HOMONIM_WGS84) | 111 m |
| Pentes du large | Litto3D, maille de 25 m | 25 m |
| Couleurs | BD ORTHO de l'IGN, vols d'octobre et novembre 2023, avant le cyclone Chido | 10 m à terre, 17 m en mer |
| Routes, rivières, bâtiments, communes, végétation, noms | BD TOPO de l'IGN, décembre 2026 | 73 737 bâtiments avec leur hauteur |

**Le laser ne voit pas tout le lagon** : sous 25 à 30 m d'eau, il ne touche plus le fond. 52 % du lagon (fonds de moins de 100 m) vient donc du modèle à 111 m, 48 % du laser et du sonar. Là où les deux existent, l'écart médian est nul et 90 % des points sont à moins de 3,4 m. La fiche le dit quand on touche l'eau.

Le LiDAR HD à 50 cm n'existe pas encore pour Mayotte : aucune dalle le 23 décembre 2026. Quand il paraîtra, remplacer le relief et refaire tourner les scripts.

## Contrôles
- Sommets lus sur le relief : Mlima Bénara 660 m, Mont Choungui 593 m, Mlima Mtsapéré 571 m.
- Mer plus basse, calculé sur ce relief : Petite-Terre rejoint Grande-Terre entre 18 et 20 m, l'îlot Mbouzi vers 28 m, l'îlot Mtsamboro vers 46 m ; lagon vide, l'île fait 4,6 fois sa surface d'aujourd'hui (Mayotte Hebdo, d'après B. Thomassin et le BRGM, écrit « cinq fois »). Ces niveaux passent par le modèle à 111 m : ce sont des repères.
- La mer à 145 m ± 5 m sous le niveau actuel, il y a 18 400 ans : Colonna et al., Quaternary Research, 1996, d'après des coraux de Mayotte. Le relief d'alors n'était pas exactement celui d'aujourd'hui.

## Repères et partis pris
- Hauteurs exactes, jamais exagérées. Couleurs des toits tirées au sort ; bâtiments ramenés à un rectangle de même surface ; 4 430 bâtiments sans hauteur connue sont mis à 3 m.
- L'éclairage des photos est retiré par calcul ; la mangrove est repeinte en vert sombre.
- La mangrove est montrée à marée basse, 40 cm au-dessus de l'eau. La marée n'est pas simulée.
- Barge et arbres faits dans Blender (`outils/carte-mayotte/modeles.py`, `.blend` gardé). La barge et la taille des arbres sont des repères, à comparer à des photos. Les arbres n'apparaissent que de près.
- La barge suit les deux lignes de la BD TOPO, sans horaires réels. Voitures simulées. Paille-en-queue et baleine viennent de la réserve commune ; les baleines ne passent que de juillet à octobre. Aucune tortue ni aucun maki pour l'instant : aucun modèle prêt.
- Population : Insee 2017, la valeur que porte la BD TOPO ; un recensement plus récent est à reporter.
- Noms de l'IGN, écrits tels quels ; à faire relire par une personne de Mayotte.

## Refaire les données
Les téléchargements (environ 500 Mo) ne sont pas dans le dépôt. Dans `outils/carte-mayotte/` : `telecharger-lagon.py`, `telecharger-photos.py`, `telecharger-topo.py`, puis `relief.py`, `images.py`, `donnees.py` (usage en tête de chaque fichier).

## Place
La carte ne tient pas dans l'artefact du Directeur (plafond de 268 Mo) : elle a le sien (`node outils/artefact-partie.cjs mayotte <dossier>`), et l'onglet « Mayotte et son lagon » du Directeur y mène. Dans l'application Studio (`directeur-v1/`), elle est dans l'onglet comme les autres (`AILLEURS` dans `outils/directeur-paquet.cjs`).

Test : `tests/carte-3d-mayotte-browser.cjs`. Non Stable, mesuré dans Chromium (rendu logiciel) seulement, fluidité non mesurée, non testé sur iPhone ni iPad.
