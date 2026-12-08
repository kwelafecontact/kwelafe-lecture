# KwFX Oiseaux : le tec-tec, mâle et femelle (8 décembre 2026)

Né du jeu « Ramasse les letchis ! ». Le tec-tec (tarier de La Réunion, Saxicola tectes) est modélisé dans Blender, gréé et animé, puis exporté de deux façons.

## Ce qui existe
- Modèle Blender : corps par sections, plumes en rubans, 67 os (cou, tête, bec, queue, par aile humérus, avant-bras, main et une plume par os, pattes avec IK). Script : `outils/blender/tectec/tectec_tout_en_un.py` (Blender 5.x).
- 13 animations : Fly, Hover, Idle_Perch, Sing_Perch, Hop, Takeoff, Land, Walk, Look, Peck, Flick, Sing_Flight, Hop_Small.
- Pour les jeux 2D : planches transparentes `public/jeux/reunion/tectec/male.webp` et `femelle.webp` (cellules de 256 px, une ligne par animation) et `planches.json`. Module : `kwelafe-fx-oiseaux.js` (`KwFX_OISEAUX.dessiner`).
- Pour les futurs jeux 3D : `public/jeux-3d/oiseaux/tectec/tectec_male.glb` et `tectec_femelle.glb` (animations échantillonnées, 1,3 Mo chacun : ré-échantillonner avant usage).

## Ce qu'on a appris (nature)
- Décollage : les pattes donnent la plus grande part de l'élan ; l'aile bat vers le bas pour pousser, et se replie en remontant.
- Le tec-tec chasse depuis un perchoir, plane sur place, chante la queue relevée, agite ailes et queue. Au sol il sautille.
- Mâle : tête noire, dos sombre, poitrine orangée, bavette blanche. Femelle : brune, gorge claire.

## Brancher dans un jeu
Charger `kwelafe-fx-oiseaux.js`, puis chaque image : `KwFX_OISEAUX.dessiner(g, 'tectec', {sexe:'male'|'femelle', anim:'Fly', t:temps, x, y, taille, sens})`. La fonction renvoie `false` tant que les images ne sont pas prêtes : garder un repli dessiné.
Premier usage : « Ramasse les letchis ! » (bonus qui apaise la manche, couple posé sur la tant).

## Sources
oiseaux.net, oiseaux-birds.com, Wikipédia (Réunion stonechat), étude bioRxiv sur le décollage des passereaux, Journal of Experimental Biology (décollage des colibris).

## Reste à faire
Affiner la queue vue de face, le cou un peu long, la bavette un peu large ; ajouter un tec-tec dans Zardin péi et les jeux de faune.
