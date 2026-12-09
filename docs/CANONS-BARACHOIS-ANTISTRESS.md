# Canons du Barachois : passe anti-stress (9 décembre 2026)

Jeu : `public/jeux-3d/canons-barachois/index.html`. Aucun moteur modifié.

## Ce qui a été ajouté
- **Maître de jeu iakwfx** démarré au lancement (`fx.iakwfx({ jeu: 'canons-barachois' }).maitre(...)`).
- **KwFX Plaisir** chargé : petite fête sur le coup de 3 étoiles. Le retour au toucher du jeu existait déjà.
- **KwFX Perf** : la résolution est réglée par `KwFX_PERF.resolution` (cible 16,7 ms). L'ancien réglage Premium ne sert que si Perf est coupé (`?perf=0`), jamais les deux ensemble. `?perf=0.8` fixe l'échelle.
- **150 niveaux** : affichage « Niveau N / 150 », sauvegarde plafonnée, victoire finale « Bourbon est sauvée ! » après le niveau 150.
- **Plus de temps mort** : un éclat de soleil sur l'eau toutes les 1 à 2 s, et un petit gain visible « Voile en vue ! +5 » quand un navire ennemi entre dans la zone de tir.
- Un `clic` KwFX à chaque toucher (en plus de l'étincelle), pour que chaque geste reçoive une réponse tout de suite.
- Drapeau Lo Mahavéli : déjà présent dans le menu (`kwelafe-fx-drapeau.js`).

## Preuves
- `node tests/iakwfx-canons-barachois.cjs 75 paysage|portrait trankil|probleme f` : le pilote touche vraiment l'écran (viser, puis Feu). Rapports : `certification/iakwfx-canons-barachois-*-f.txt`.
- `node tests/canons-barachois-150.cjs` : niveaux 1, 10, 30, 60, 100, 149, 150 lancés sans erreur, victoire finale. Rapport : `certification/canons-barachois-150-niveaux.txt`.
- Captures paysage et portrait (menu, jeu, question éclair, renforts) relues : aucun chevauchement.

## Limites
- Mesures faites dans Chromium avec rendu logiciel (SwiftShader), pas sur iPhone ni iPad.
- Les niveaux 31 à 150 sont générés par règle (`planNiveau`) et lancés par le test, pas tous joués à la main.
- Le pilote ne rejoue pas les mini-jeux de réparation et de reconstruction du canon.
- Non Stable, aucun déploiement certifié.
