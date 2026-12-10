# Volkan la pété (ex Coulée de lave) (10 décembre 2026)

Jeu de tuyaux : faire tourner les cases pour guider la lave du Piton de la Fournaise jusqu'à la mer sans toucher les kaz.
Source : `lib/jeux/jeux/coulee-de-lave.ts` (moteur `moteur2d`, aucun moteur modifié sauf l'option « aucune » d'ambiance dans `commun/pei.ts`).

## Ce qui est fait
- 150 niveaux en 10 chapitres, grilles de 4x4 à 9x10, chaque niveau a une solution (test `tests/coulee-de-lave.test.ts`).
- 18 savoirs sur le volcan, recoupés avec au moins deux sources, un par chapitre.
- KwFX Perf (pas de temps fixe), séries KwFX (chaque case gagnée et une case de lave allumée sur trois), défi du jour sans pression.
- Letchi précieux toutes les 3 à 5 minutes de jeu, crédité une seule fois par partie (liste `JEUX_2D_PRECIEUX` de `app/api/jeux/score/route.ts`).
- Six vraies kaz créoles (planche ChatGPT détourée, `public/jeux/coulee-de-lave/kaz-1..6.webp`, planche d'origine dans `outils/coulee-de-lave/`).
- Mer KwFX (`eauClaire`, type mer) posée sous le dessin, repli sur l'ancienne mer dessinée sans WebGL.
- Grondement du volcan synthétisé (Web Audio), continu, sans boucle audible. Ciel vivant : étoiles, nuages, panache, reflet du cratère.

## Mesures (Chromium, rendu logiciel, 10 déc. 2026)
Maître de jeu iakwfx : 99 (tranquille, paysage et portrait), 100 (problème, paysage et portrait). Rapports : `certification/iakwfx-coulee-de-lave-*.txt`. Aucune erreur de page.
Captures vérifiées en paysage et en portrait (niveaux 1, 100, 150) : aucun chevauchement durable, seuls les messages passagers (chapitre, letchi précieux) passent sur la grille.

## Limites
- Non testé sur iPhone ni iPad ; mesuré en rendu logiciel seulement (l'eau WebGL y est lente).
- Le grondement n'a pas été écouté par un humain ; il ne suit pas la coupure des sons en cours de partie (seulement au lancement d'un niveau).
- Jeu réservé aux administrateurs : non ouvert au public, non déployé.
