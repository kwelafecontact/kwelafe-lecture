# KwFX Roches : les roches et les sables de l'île (23 décembre 2026)

Demande de KWélafé : compléter le labo Pierre, qui ne parlait que du pilon. Module `jeux/paille-en-queue/lib/commun/kwelafe-fx-roches.js` (`KwFX_ROCHES` 1.0, option `roches` du Cœur), page `jeux/kwfx-pierre-labo/roches.html` (outil, pas un jeu : ni score, ni minuteur, ni voix), onglet « Roches et sables » du labo Pierre dans le Directeur. `KwFX_PIERRE` n'est pas modifié.

**Statut : non Stable.** Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad, fluidité non mesurée, ressemblance jugée à l'œil. Aucun jeu branché.

## Les roches
| Roche | Où | Ce qu'on voit dans la cassure |
|---|---|---|
| Océanite | Piton de la Fournaise | cristaux verts d'olivine, jusqu'à 60 % dans la lave d'avril 2007 |
| Roche bleue | rivières et coulées | pâte fine et serrée |
| Roche pintade | Piton des Neiges | baguettes blanches de feldspath |
| Basalte à zéolites | cirques | bulles remplies de minéraux blancs |
| Gabbro | Salazie | gros cristaux soudés, magma resté au fond |
| Scorie | cônes, Plaine des Sables | trous de gaz, fer rouillé à chaud |

Le dessin des cristaux est calculé dans la masse : les deux moitiés se correspondent quand on referme.

## Les sables et le tri
Quatre sables : noir (L'Étang-Salé), vert (Le Tremblet), blanc (L'Hermitage), mêlé. Chaque grain a une sorte, une taille et une densité ; sa vitesse de chute dans la mer suit Ferguson et Church (2004). À chaque vague, le grain qui retombe lentement repart et un grain neuf prend sa place : la part des grains lourds monte. C'est ainsi que le sable du Tremblet est devenu vert.

`S.vague(force)`, `S.part()` (en volume), `S.compte()`, `S.changes()` ; `V.roche`, `V.ouvrir`, `V.sable`, `V.actualiser`, `V.toucher(rayon)`, `V.regler({ mouille })`, `V.maj`, `V.liberer`. Page : `?id=vert`, `?ouvert=0`, `?qualite=0|1|2`, `?pause=1` ; `window.KwRochesLabo`. `?roches=0` coupe le rendu.

## Ce qui est source, ce qui est repère
- **Source** : 53 % d'olivine dans un échantillon de la lave de 2007, densité 3,3, origine du sable vert (L. Michon 2017, hal-01583212) ; sable noir millimétrique riche en olivine, magnétite et un peu de pyroxène, rares coraux, dunes de grains fins portés par le vent (hal-01588895) ; foraminifères, coraux, piquants d'oursins et basalte dans le sable blanc de Grande Anse (académie de La Réunion) ; gabbro de Salazie, ancienne chambre magmatique (hal-01583150) ; roche pintade (lithothèque de l'ENS de Lyon, REU5).
- **Repère** : la part de chaque grain dans les quatre sables, leurs tailles à l'Hermitage et au Tremblet, la densité du basalte, du verre et des débris de récif, la force des vagues, les teintes. À faire relire par un géologue de l'île.

## Modèles
`python3 outils/roches-blender/roches.py` (Blender 5.3, `.blend` gardé) : deux échantillons cassés en deux et huit grains. Aucune photo n'est une texture.

## Tests
`tests/kwfx-roches.test.cjs`, `tests/kwfx-roches-labo-browser.cjs`, `tests/directeur-pierre-browser.py`.
