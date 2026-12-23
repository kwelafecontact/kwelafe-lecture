# KwFX Reverdir : la vie revient sur la lave (23 décembre 2026)

Labo `jeux/reverdir-labo/`, module `KwFX_REVERDIR` 1.0 (`jeux/paille-en-queue/lib/commun/kwelafe-fx-reverdir.js`, option `reverdir` du Cœur). C'est un atelier : ni score, ni minuteur, ni voix.

## Ce que ça montre
Un carré de lave de 24 mètres de côté, au bas du Grand Brûlé, pendant cinq cents ans. On fait glisser le temps, on marche dessus, on se baisse, on touche une plante pour la reconnaître. Un bâton de deux mètres donne l'échelle. On change une seule chose à la fois : la lave (gratons ou dalle), la distance de la forêt, les oiseaux, les filaos, et l'arrachage des jeunes filaos.

## Le calcul
Une grille de 25 centimètres, une année à la fois : fentes de la roche, lichen, mousse, humus en millimètres, petite fougère dressée, fougère à fourches, fougère d'ombre, lumière au sol (loi de Beer sur chaque couronne). Les arbres sont suivis un par un : graine apportée par le vent ou par un oiseau, germination si le sol et la lumière conviennent, pousse, ombre des voisins, mort. Le carré se répète tout autour, parce que la coulée est supposée verdir pareil.

```js
const S = KwFX_REVERDIR.simuler({ roche: 'gratons', distance: 100, oiseaux: true, filaos: false });
S.bilan(62); S.a(62);                       // ce qui pousse, 62 ans après
const C = KwFX_REVERDIR.preparer({}); C.avancer(20);   // par petits bouts, jusqu'à 1, puis C.resultat()
```

## Le calcul et les relevés (tirage montré)
| Relevé | terrain | calcul | usage |
|---|---|---|---|
| 3 ans, lichen (coulée de 2002, Blard, thèse) | 0 % à 5 % | 2 % | réglage |
| 7 ans, lichen (coulée de 1998, Blard, thèse) | 5 % à 10 % | 6 % | réglage |
| 29 ans, lichen (coulée de 1976, Blard, thèse) | 80 % à 95 % | 82 % | réglage |
| 125 ans, plus grand arbre (coulées de 100 à 150 ans, Cadet, 1980) | 5,0 m à 8,0 m | 6,5 m | réglage |
| 125 ans, fougère à fourches (coulées de 100 à 150 ans, Cadet, 1980) | 50 % à 100 % | 53 % | réglage |
| 250 ans, plus grand arbre (coulées de 200 à 300 ans, Cadet et Chevènement) | 10,0 m à 15,0 m | 14,7 m | réglage |
| 24 ans, lichen (coulée de 1976, vue en 2000, Meunier et al., 2014) | 61 % à 94 % | 66 % | contrôle |
| 29 ans, plus grand arbre (coulée de 1976, Blard, thèse) | 0,0 m à 2,0 m | 0,9 m | contrôle |
| 62 ans, plus grand arbre (coulée de 1943, Blard, thèse) | 2,0 m à 8,0 m | 2,7 m | contrôle |
| 105 ans, plus grand arbre (coulée de 1900, Blard, thèse) | 7,0 m à 10,0 m | 5,6 m (hors fourchette) | contrôle |
| 105 ans, roche nue (coulée de 1900, Blard, thèse) | 0 % à 5 % | 5 % | contrôle |
| 400 ans, plus grand arbre (Mare Longue, environ 400 ans, Albert et al., 2020 ; Kirman, 2007) | 15,0 m à 25,0 m | 21,2 m | contrôle |

Le seul écart est la hauteur à 105 ans. Les sources ne disent pas la même chose : Blard voit les premiers arbres au-dessus de huit mètres, Cadet parle de cinq à huit mètres entre cent et cent cinquante ans. Le réglage suit Cadet. Pour le lichen à sept ans, Cadet décrit une coulée déjà grise et Blard mesure moins de 10 % : le réglage suit la mesure. Les fourchettes « roche nue » et « hauteur » viennent de descriptions, pas de comptages.

## Sources
- Académie de La Réunion, d'après Thérésien Cadet : ordre et âge des étapes.
- Guide de restauration écologique (Cadet 1980, Chevènement 1990) : âges et hauteurs.
- Blard, thèse : six coulées du Grand Brûlé relevées en 2005.
- Meunier et ses collègues, 2014 : lichen de la coulée de 1976.
- Albert, Flores, Michon et Strasberg, 2020 : âge des bois de rempart, coulées datées.
- Kirman, 2007 : forêt de Mare Longue.
- Potgieter et ses collègues, 2014 : filao et vitesse de la succession.

## Ce qui est un repère
Vitesse de pousse, ombre de chaque arbre, pluie de graines, distance parcourue par les graines, épaisseur d'humus, tapis d'aiguilles du filao, effet de la dalle. « Autres bois de couleurs » réunit plusieurs espèces sous un même modèle. La paille sabre et l'ambaville sont posées en décor entre 35 et 230 ans. Le paysage autour est inventé. À faire relire par un botaniste de l'île.

## Les plantes
Lichen, mousse, trois fougères, bois de rempart, bois de fer bâtard, petit natte, filao, blocs de lave et bâton : Blender, `outils/reverdir-blender/pionnieres.py` (`.blend` gardé). Fanjan, palmiste rouge, change écorce, ambaville et paille sabre viennent du labo Plante 3D, sans être refaits (`cuire.py`). Le filao du labo a peu de rameaux ; vu d'en dessous il faisait des éventails, il a donc un modèle plus fin ici. `assembler.py` fait deux finesses et les photos lointaines. Pages de photos regardées et plantes modelées sans photo : `references.json`.

Refaire : un serveur à la racine (`python3 -m http.server 8123`), puis `cuire.py`, `pionnieres.py`, `assembler.py` avec le même dossier de travail. `cuire.py` numérote les dessins : le relancer en entier, jamais pour une seule plante.

## Dans un jeu
`charger` puis `creer`, `V.montrer(S.a(t))` quand l'année change, `V.maj(dt, camera)` à chaque image. Avec KwFX Chaîne : `sol: false`, `image: { taa: false, fxaa: false, ao: 0 }`. `?reverdir=0` coupe le rendu. Le module n'a pas de son.

## Limites
Non Stable. Mesuré dans Chromium (rendu logiciel) seulement, ressemblance jugée à l'œil sur captures, fluidité non mesurée, non testé sur iPhone ni iPad. Un seul tirage montré. Pas de feu, pas de cyclone, pas d'autre coulée, pas d'autres plantes envahissantes que le filao. Aucun jeu branché.

Tests : `tests/kwfx-reverdir.test.cjs`, `tests/kwfx-reverdir-labo-browser.cjs`, `tests/directeur-reverdir-browser.py`, `tests/artefact-reverdir-browser.cjs`.
