# Koup Kann v2 : passe anti-stress (9 décembre 2026)

Source : `public/jeux-3d/koup-kann-v2/index.html`. Aucun moteur modifié.

## Fait
- KwFX Plaisir branché : écho au toucher, fêtes au semis, à la pousse, à la coupe, à la balance (événements KwFX variés).
- Maître de jeu iakwfx (`tests/iakwfx-koup-kann.cjs`) : 100/100 en zen et en classique, paysage et portrait, séries de 75 s, mesurées une par une (rapports `*-f2.txt` dans `certification/`). Lancées à quatre en parallèle, les mesures tombent à 87-91 : la machine ralentit, pas le jeu.
- KwFX Perf branché (`KwFX_PERF.installer`, résolution dynamique 0,6 à 1 ; `?perf=0` pour couper). Pas de KwFX Cinéma ni d'autre échelle de rendu dans ce jeu.
- Banque de 153 questions sur la canne (`commun/kwelafe-quiz-canne.js`, 10 thèmes, sources Agreste/DAAF), jouable depuis les boutons « Quiz canne » (menu) et « Quiz » (fin de saison), facultatif, lettchis à la première réussite, jalons à 50, 100, 150.
- Drapeau Lo Mahavéli dans le menu (déjà présent).
- Écran titre portrait : la consigne est masquée sous 860 px de haut pour ne plus passer sous le lien du site.
- Captures du Studio refaites ; Koup Kann en tête des jeux anti-stress.

## Limites
- Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone/iPad.
- Série de 170 s en classique : 96/100 (rythme plus bas pendant la longue phase de pousse).
- Les questions n'ont pas encore été relues par la filière canne (eRcane, Chambre d'agriculture) ; à faire valider avant usage scolaire.
- Menu portrait resserré pour loger le bouton Quiz sans toucher le lien du site.
- Non Stable, aucun déploiement certifié.
- Quiz relié aux effets KwFX : étoiles et événement « trouve » à chaque première réussite, fête aux jalons 50/100/150, victoire si la série est parfaite.
