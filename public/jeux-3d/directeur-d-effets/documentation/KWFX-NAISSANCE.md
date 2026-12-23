# KwFX Naissance : la naissance de l'île et des cirques

Labo du Directeur d'effets (famille « Créer en 3D »), page `jeux/kwfx-naissance-labo/`, module `KwFX_NAISSANCE` 1.0 (`jeux/paille-en-queue/lib/commun/kwelafe-fx-naissance.js`, option `naissance` du Cœur). C'est un atelier : ni score, ni minuteur, ni voix.

## Ce qu'on y fait
- On fait glisser le temps, de 2,6 millions d'années à aujourd'hui, en onze moments.
- On tranche l'île : laves anciennes, brèches tendres au cœur, couvercle de lave, filons.
- On rejoue toute l'histoire en changeant une seule chose : sans les brèches, ou avec moitié moins de pluie.
- On compare avec le relief mesuré, et les volumes creusés avec les volumes publiés.

## Comment c'est calculé
1. `outils/kwfx-naissance/donnees.py` part du vrai relief (`jeux/carte-3d-reunion/h.png`), le réduit à un point tous les 285 m et rebâtit le volcan d'avant les cirques en s'appuyant sur les planèzes, les pentes restées en place.
2. Les deux volcans grandissent par phases datées, des flancs glissent, des brèches restent au cœur.
3. L'eau suit la pente ; l'érosion dépend de l'eau qui passe, de la pente et de la dureté de la roche. Les remparts trop raides s'écroulent.
4. L'histoire entière tient en 112 images, calculées en 7 secondes environ sous Node, un peu à chaque image dans la page. Le même tirage redonne la même île.

## Ce que donne le calcul (km³ creusés)
| Cirque | Calcul | Rebâti d'après le relief | Publié (Salvany et al., 2012) |
|---|---|---|---|
| Mafate | 80 | 103 | 101 ± 44 |
| Cilaos | 110 | 117 | 105 ± 41 |
| Salazie | 88 | 108 | pas trouvé |

Sans les brèches tendres, l'eau creuse 110 km³ au lieu de 278 et les vallées s'élargissent vers la mer. Avec elles, les cirques s'ouvrent en entonnoir, larges au cœur et étroits à la sortie.
Avec d'autres tirages : Mafate de 79 à 81, Cilaos de 110 à 147, Salazie de 54 à 88.

## Ce qu'il faut savoir
- **L'origine des cirques est discutée.** Le labo suit l'idée des brèches tendres (Paquez et al., 2020) et le dit à l'écran.
- Les réglages ont été choisis en regardant les volumes rebâtis et le relief : l'accord n'est pas un contrôle à l'aveugle. La forme en entonnoir, elle, n'a pas servi de cible.
- Écarts connus : le Piton des Neiges calculé finit à 3 460 m (3 071 m mesurés) et son plus haut sommet est à 3 490 m environ, contre 3 800 m dans les études.
- Repères, sans mesure : forme et place des brèches, dureté des roches, pluie d'autrefois, nombre et taille des glissements.
- Le tracé des grandes vallées et la forme de l'Enclos viennent de la carte ; la profondeur des vallées vient du calcul.
- Niveau de la mer fixe, île qui ne s'enfonce pas. Relief montré 1,6 fois plus haut que nature.
- Ce n'est pas un outil de prévision.

## Règles
- Dire à l'écran que c'est un modèle parmi d'autres, et montrer le relief mesuré à côté.
- Rejouer avec plusieurs tirages avant de croire un résultat ; ne pas prendre un seuil d'érosion trop haut, les rivières ne remontent plus.
- Le fond de l'océan au large est une surface à part : sans elle, la brume de la chaîne de rendu efface la mer au-delà de la carte.
- `?naissance=0` coupe le rendu. Dans la page : `?pause=1`, `?qualite=0|1|2`, `?moment=`, `?chaine=0`, `window.KwNaissanceLabo`.

## Sources
- Salvany, Lahitte, Nativel, Gillot, 2012 (hal-00673828) : volumes creusés.
- Paquez, Famin, Villeneuve, Michon, Bénard, EGU2020-13517 : brèches tendres, pas de failles au bord des cirques.
- Michon, 2017, fiche Cirque de Mafate, Université de La Réunion (hal-01583147). La fiche de Salazie n'a pas pu être lue.
- Ifremer, Archimer 53382 : flancs sous-marins, phases datées, 3 % du volume hors de l'eau.
- Oehler, Labazuy, Lénat, 2004 : une quinzaine de grands glissements.
- Michon et al., 2016 (hal-01147341) ; Merle et al., 2010 (hal-00530974) : Piton de la Fournaise.

## Tests
`tests/kwfx-naissance.test.cjs`, `tests/kwfx-naissance-labo-browser.cjs`, `tests/directeur-naissance-browser.py`, `tests/artefact-naissance-browser.cjs`.
Non Stable. Mesuré dans Chromium (rendu logiciel) seulement, ressemblance jugée à l'œil, fluidité non mesurée, non testé sur iPhone/iPad, à faire relire par un géologue de l'île.
