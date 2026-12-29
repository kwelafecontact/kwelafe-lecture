# Labo « Moringue » (29 décembre 2026)

Page `jeux/moringue-labo/` (atelier, pas un jeu : ni score, ni vainqueur, ni voix, ni minuteur), module `KwFX_MORINGUE` 1.0 (`jeux/paille-en-queue/lib/commun/kwelafe-fx-moringue.js`), option `moringue` du Cœur, onglet « Moringue » du Directeur d'effets, famille « Créer en 3D ». Aucun jeu branché.

Demande de KWélafé : « Tout comme le maloya, crée un labo pour le moringue. »

## Ce qu'on peut faire
Regarder un ron entier (tour du ron, terre caressée, saut du défi, trois reprises de coups et d'esquives, une reprise d'acrobaties) ou une seule figure, régler la vitesse (80 à 132 battues par minute), ralentir, montrer les appuis, voir d'en haut, passer du soir au plein jour, écouter chaque instrument.

## S'en servir dans un jeu
```js
const R = KwFX_MORINGUE.ron({ a, b, graine: 3 });   // deux personnages de KwFX_PERSONNAGES 1.11, prêts ; a.femme, a.echelle = taille / 1,70
R.imposer('zirondel');                               // une figure, 'tour', 'balan', ou null
b_ += dt * tempo / 60; R.maj(dt, b_, tempo); a.maj(dt); b.maj(dt);
KwFX_MALOYA.coups(b0, b1, null, KwFX_MORINGUE.motifs(R.temps));   // 'appel' ou 'combat'
KwFX_MALOYA.jouer(musicien, 'rouler', { motifs });                // les mains suivent les mêmes motifs
```
Une figure est une liste de poses datées en battues, pour qui mène (`a`) et pour qui répond (`b`). Les courbes entre les poses sont monotones : une valeur tenue reste exactement tenue, un pied posé ne glisse pas. Ajouter une figure : l'écrire dans `FIGURES`, commencer et finir en garde, même durée pour les deux, puis rejouer les tests.

`KwFX_PERSONNAGES` 1.11 : une pose de `danser()` peut lever un pied à toute hauteur (`pieds.l.q`, `pieds.l.vers`), mêler plusieurs places pour une main et mettre le corps à l'envers (`renverse`). `KwFX_MALOYA` 1.1 : `coups`, `levee` et `jouer` acceptent d'autres motifs. Sans ces options, rien ne change.

## D'où vient chaque chose
| Élément | Source | À valider |
|---|---|---|
| Rond de trois mètres, main qui balaie la terre, genoux fléchis, pas de coup de poing, tambour lent et sourd puis serré et sec, bidon de tôle | HAL, hal-03412289 | Les motifs exacts |
| Saut le plus haut possible, poitrine contre poitrine ou épaule contre épaule, quatre reprises, acrobaties à la dernière, toucher sans être touché | Imaz Press Réunion | |
| Course le long du cercle, bourrante (chassé de face, talon, trajectoire droite), anparé, torse et pieds nus | Mondes francophones, d'après Fuma et Dreinaza | |
| Talon zirondel | Nom attesté ; Wikipédia le compare au « rabo de arraia » de la capoeira | Le geste |
| Kou d'pié sizo | Nom attesté | Le geste, reconstruit d'après le nom |
| Coup de pied en rond, main au sol | Wikipédia, sans nom créole | Le nom et le geste |
| Tenue blanche, poings, course en file, position basse, équilibre sur les mains | Photos d'une démonstration à Saint-Pierre, avril 2010, ReporterIndpdt, Wikimedia Commons, CC BY 3.0 (regardées, non reprises) | |
| Bobre et kayamb au moring | Poème cité par Hoarau et Souffrin | |
| Forme et taille du bidon, caisse | Aucune photo réunionnaise trouvée | Tout |
| « Balan » pour la garde dansée | Mot à nous | Le mot |

Pas montrés, faute de description sûre : zambek (jambec), talon malgas, talon val val, kas kou san tous, sous-gorge, coup de tête cinq mètres.

Désaccord de sources : un texte dit que l'on frappe du pied et jamais du poing, un autre parle surtout des poings pour d'anciens combats de rue. Le labo suit le moring codifié d'aujourd'hui, sans coup de poing.

## Fichiers
- Blender : `outils/moringue-blender/moringue.py`, `moringue.blend`, `jeux/moringue-labo/modeles/moringue.glb` (fèr blan et caisse) ; les autres instruments viennent de `jeux/maloya-labo/modeles/maloya.glb`.
- Page seule : `node outils/artefact-partie.cjs moringue <dossier>`.
- Adresse : `?graine=`, `?autour=`, `?tempo=`, `?figure=`, `?jour=1`, `?vue=ensemble|lutteurs|dessus|musiciens|ferblan|pieds`, `?qualite=0|1|2`, `?pause=1`.
- Tests : `tests/kwfx-moringue.test.cjs`, `tests/moringue-labo-browser.cjs`, `tests/directeur-moringue-browser.py`.

## Limites
Mesuré dans Chromium (rendu logiciel) seulement : fluidité non mesurée sur un vrai appareil, sons non écoutés, non testé sur iPhone ni iPad. Mouvements calculés, pas capturés. Le fèr blan sonne avec un bruitage de baguette modifié. Au repos la main d'appui peut rester à quelques centimètres du sol. Pas de chanteur (règle : aucune voix). Non Stable.
