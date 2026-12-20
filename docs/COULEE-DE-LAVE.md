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

## Mer WebGPU (12 décembre 2026)
Module `lib/jeux/commun/kwmer-webgpu.ts` (`creerMerWebGPU`, WebGPU brut, aucune dépendance) : la mer sous la grille est calculée par la carte graphique. Vagues et reflets du soleil, caustiques, écume de rivage, anneaux à la surface quand la lave tombe à l'eau, lueur orange de la coulée qui monte en une demi-seconde, et 768 particules (bulles, braises, écume chaude) simulées par un compute shader. Même interface que la mer KwFX (`canvas`, `etat`, `goutte`, `arreter`) plus `lave(x, y, force)` ; le jeu l'appelle à chaque image de la mer (`mer()` dans `coulee-de-lave.ts`).
Repli en chaîne : mer WebGPU, puis mer KwFX (`eauClaire`, WebGL), puis mer dessinée. `?webgpu=0` coupe WebGPU ; sans `navigator.gpu`, ou si le périphérique est perdu en cours de partie (`onPerte`), le jeu retombe seul sur l'ancienne mer.
Le module sait aussi relire son image (`instantane()`), car une capture d'écran ne voit pas un canvas WebGPU.
Test : `node tests/banc-coulee/construire.cjs && node tests/coulee-webgpu-browser.cjs [webgpu|coupe|perdu] [paysage|portrait]` (partie jouée par un robot jusqu'à la mer, couleurs de la mer relues dans le GPU, avant et après l'arrivée de la lave, et les deux replis).
Limites : mesuré seulement dans Chromium avec WebGPU logiciel (Vulkan SwiftShader), donc aucun chiffre de fluidité réel ; non testé sur iPhone ni iPad (Safari 26 gère WebGPU, les appareils plus anciens passent par le repli). Les particules restent dans la bande de mer : le panache blanc au-dessus de la mer est toujours celui de KwFX.

## Mer TSL (20 décembre 2026)
Module `lib/jeux/commun/kwmer-tsl.ts` (`creerMerTSL`, `tslActif`) : la mer sous la grille est dessinée avec les matériaux du module `KwFX_TSL` (three.js, WebGPURenderer), copié du Studio dans `public/jeux-3d/commun/kwelafe-fx-tsl.js`. Eau à profondeur réelle (turquoise au rivage, bleu au large), écume, caustiques, reflet du ciel ; quand la lave arrive, une langue de lave craquelée entre dans l'eau, avec vapeur et lueur. Même interface que la mer WebGPU.
Chaîne de repli : mer TSL, puis mer WebGPU brute, puis mer KwFX, puis mer dessinée. `?tsl=0` coupe la mer TSL (three.js n'est alors pas chargé), `?webgpu=0` coupe les deux. three.js (2 Mo) n'est chargé que si WebGPU est présent. Sur un pilote fragile (périphérique perdu, promesses rejetées par three.js, plus de 12 s de montage), le module rend la main et le jeu passe à la mer suivante.
Ce que la mer TSL n'a pas : les 768 particules (bulles, braises) et les anneaux de la mer WebGPU brute.
Test : `node tests/banc-coulee/construire.cjs && node tests/coulee-webgpu-browser.cjs [tsl|webgpu|coupe|perdu] [paysage|portrait]`.
Limites : mesuré seulement dans Chromium avec WebGPU logiciel, aucun chiffre de fluidité réel ; non testé sur iPhone ni iPad. Rendu jugé sur l'image relue dans la carte graphique, pas sur une capture d'écran.
