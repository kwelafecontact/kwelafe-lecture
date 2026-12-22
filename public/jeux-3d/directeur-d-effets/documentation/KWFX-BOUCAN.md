# KwFX Boucan : le feu de bois et l'alambic (22 décembre 2026)

Demande de KWélafé : donner au labo « Fabrication et cuisine » la qualité des labos « Mer et houle » et « Volcan et lave », avec des sources de La Réunion seulement.

## Ce que c'est
`KwFX_BOUCAN` 1.0 (`jeux/paille-en-queue/lib/commun/kwelafe-fx-boucan.js`, option `boucan` du Cœur, savoir inscrit par le module) et le labo `jeux/kwfx-boucan-labo/` (outil, pas un jeu : ni score, ni récompense, ni voix). Section `#boucan` du Directeur d'effets, onglet « Feu de bois et alambic » du labo « Cuisine et fabrication ». L'atelier dessiné d'avant reste dans l'onglet « Fabrication 2D » : `fx.atelier` n'est pas modifié.

Pour couper, piler et suivre une recette au doigt, c'est l'onglet « Cuisine » (`KwFX_CUISSON`, `documentation/KWFX-CUISSON.md`), fait le même jour dans une autre conversation. Les deux se complètent : KwFX Cuisson part d'une force de feu réglée au curseur ; ici le feu est calculé bûche par bûche, et le cari se cuit tout seul pour le montrer.

**Le calcul** (sans image, testé sous Node) :
- `foyer()` : une bûche donne 80 % de gaz (la flamme) et 20 % de charbon (la braise). Une bûche seule s'éteint. Le kalumé donne de l'air à la braise.
- `marmite()` : l'eau bout selon l'altitude (100 °C au bord de la mer, 95,4 °C à 1 400 m). Tant qu'il reste de l'eau au fond, rien ne roussit. Les vivres rendent leur eau, brunissent, accrochent si on ne remue pas.
- `cuisinier()` : suit la recette du cari, remet du bois, souffle, remue, écarte la marmite.
- `alambic()` : la cuite du géranium.

**Le rendu** (three.js, WebGLRenderer) : `flamme` (un volume parcouru pas à pas, que la marmite arrête), `braise` (l'incandescence ajoutée à une matière), `fumee`, `rayon` (soleil dans la fumée), `sauce` (bulles, yeux d'huile, sens de la cuillère). `?boucan=0` coupe le rendu, jamais le calcul.

## Contrôle face aux mesures
| Alambic à géranium | Demarne, Cirad, 1991 | Calcul |
|---|---|---|
| Pour bouillir | 1 h 30 à 2 h | 1 h 39 |
| Bois d'une cuite | 60 à 130 kg | 117 kg |
| Essence | 500 à 750 g | 592 g |

Le rendement du feu et la vitesse d'extraction ont été réglés pour tomber dans ces fourchettes : c'est un accord, pas une preuve indépendante. Pour la marmite, aucune mesure réunionnaise n'a été trouvée.

## Ce que montrent les photos (Arnold Jaccoud, Mafate, 2004 à 2006)
Murs et toit de tôle noirs de fumée, charpente de bois ronds, foyer maçonné couvert de cendre, deux barres de fer scellées sur des pierres de lave (on dit « trépié »), marmites droites à couvercle plat, grosses bûches fendues en étoile, bankar au-dessus du feu avec le maïs, z'andouilles et viande pendues, épis en fourche, table à deux étages, pilon de benjoin tourné de 20 cm (Joachim Louise, Les Lataniers) et kalou d'acacia, posés sur la table. Aucune photo n'est reproduite ni prise pour texture : modèles Blender dans `outils/boucan-blender/` (`.blend` gardés), matières calculées.

## Sources
- Arnold Jaccoud, « Ki sa nou lé… Sé nou ki fé ! », Parallèle Sud, 2023 : https://parallelesud.com/mafate-ki-sa-nou-le-se-nou-ki-fe/
- Réunionnais du monde, « La différence entre rougail et carry » (lu en extrait) : ordre du cari, curcuma.
- 974 Attitude, « L'assiette créole », d'après Christian Antou : le rougail chaud n'a pas de curcuma.
- Univile, « Cuisine au feu de bois à La Réunion » : roussir l'oignon, puis ail, gingembre, tomate, curcuma, thym.
- Demarne, « Distiller le géranium rosat à La Réunion », Cirad, 1991.

Les sources ne sont pas toutes d'accord : certaines familles mettent un peu d'ail et de thym dans le rougail, et une source dit que le cari de poulet péi d'autrefois n'avait pas de tomate. La photo de marmite d'un article de Réunion La 1ère vient d'une banque d'images : elle a été écartée.

## Repères et limites
- Repères : quantités du cari, vitesse du feu, du roussi, part de chaleur qui arrive à la marmite, taille de la pièce, bananiers derrière la porte, couleurs.
- Ces durées ne sont pas des consignes de cuisson : une viande se vérifie à cœur.
- Pas de son dans le labo. Le jus de canne, le sucre et le rhum restent en 2D ; le sucre de Bourbon a son atelier dans les labos péi.
- Une image coûte environ deux fois celle du labo Pierre en rendu logiciel. Rien n'est mesuré sur iPhone ni iPad. Non Stable.

Tests : `tests/kwfx-boucan.test.cjs`, `tests/kwfx-boucan-labo-browser.cjs`, `tests/directeur-boucan-browser.py`.
