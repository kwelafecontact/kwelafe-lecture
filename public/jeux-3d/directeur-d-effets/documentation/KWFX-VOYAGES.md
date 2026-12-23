# KwFX Voyages 1.0 : le voyage des graines et du pollen (23 décembre 2026)

Sixième labo de nature accepté par KWélafé. C'est un atelier, pas un jeu : ni score, ni minuteur, ni voix.

- Module : `jeux/paille-en-queue/lib/commun/kwelafe-fx-voyages.js` (`KwFX_VOYAGES`), option `voyages` du Cœur, savoir inscrit par le module. Du calcul seul, testé sous Node.
- Labo : `jeux/voyages-labo/` (`window.KwVoyagesLabo`, `?pause=1`, `?voyage=vent|oiseau|roussette|mer|visite|grillon`, `?graine=`, `?qui=`, `?flotte=`, `?depart=`, `?qualite=0|1|2`). `labo.js` fait la 3D, `cotes.js` porte les côtes de la carte.
- Modèles : `outils/voyages-blender/graines.py` (`.blend` gardé, un seul `graines.glb`, allégé par `outils/fleurs-blender/alleger.cjs`) : spore, graine d'orchidée, capsule ailée, petit natte, baie, patate à Durand, manioc marron, fleur et grappe de l'angrec de Cadet, pollen, grillon, brindille. Le merle, le zoizo blanc et la roussette viennent du Bestiaire, l'angrec strié du labo Plante 3D, le coco et le letchi de la réserve, la forêt de `KwFX_SOUSBOIS`, la mer de `KwFX_HOULE`.
- Directeur d'effets : labo « Le voyage des graines et du pollen » (section `#voyages`, cadre `voyagesCadre`). Dans l'artefact du Directeur, l'onglet mène à la page du labo (`AILLEURS`).

## Ce qu'on y fait
On choisit un voyage et on suit une seule graine de tout près. Le graphique, ou la carte pour la mer, montre ensuite où vont toutes les autres. Un curseur règle le vent, un autre la taille du fruit : on voit alors qui peut le porter aujourd'hui, et qui le portait autrefois.

## Le calcul
1. **Le vent** : profil sous et au-dessus des feuilles, tourbillons suivis pas à pas (marche de Langevin avec la correction de Thomson), vitesse de chute propre à chaque graine, inertie des fruits lourds.
2. **L'oiseau** : la taille du bec décide, puis des sauts de perchoir en perchoir jusqu'à ce que la graine sorte.
3. **La roussette** : les graines de moins de 4,5 mm sont avalées, les autres portées en bouche et souvent lâchées sous l'arbre.
4. **La mer** : courant moyen dessiné, remous, dérive au vent, durée de flottaison de chaque graine.
5. **Le pollen** : une saison de fleurs, jour par jour, et un visiteur qui prend et dépose.

## Calcul et relevés
Douze mesures publiées sont affichées à côté du calcul, toutes dans la fourchette. **Dix ont servi à le régler** ; seules les deux distances les plus longues de la roussette sont des contrôles.

## Preuves
- **La Réunion** : angrec strié et zoizo blanc (Micheneau, Fournel et Pailler, 2006, lu par son résumé) ; angrec de Cadet et grillon (Micheneau et al., 2010) ; bec du merle et forêt sans grands mangeurs de fruits (Albert, Flores et Strasberg, 2020 et 2021, lu par extraits).
- **Ailleurs, sur des cousins** : bulbuls de Hong Kong et de Nouvelle-Calédonie, oiseaux à lunettes d'Australie et d'Hawaï, roussettes de Madagascar et de Maurice, spores d'une fougère arborescente d'Amérique, 45 orchidées.
- **Repères à faire relire** (SEOR, Conservatoire botanique, Université de La Réunion) : poids de la capsule du bois d'arnette et du fruit du petit natte, plus gros fruit du zoizo blanc et des animaux disparus, durée d'une fleur, prise au vent d'une graine qui flotte.

## Limites
Les feuilles n'arrêtent pas les graines : en vrai, beaucoup de spores y restent collées. Le carré de forêt se répète tous les 32 m. Le courant est une moyenne, sans saisons ni cyclones, et une graine qui passe à moins de 45 km est comptée « près de l'île », pas arrivée. L'oiseau se perche sur une brindille devant la fleur, alors que les chercheurs l'ont vu sur la tige des fleurs. Les graines minuscules et le pollen sont agrandis, le temps est accéléré, l'écran le dit. Aucun lieu réel, ni pour une orchidée ni pour le dortoir de la roussette. Mesuré dans Chromium (rendu logiciel) seulement, fluidité non mesurée, non testé sur iPhone ni iPad.

## Règles apprises
- Un objet posé dans la forêt de `KwFX_SOUSBOIS` doit recevoir les ombres (`receiveShadow`), sinon il prend le plein soleil et devient blanc.
- Pour cadrer un animal dans un sous-bois, mesurer la distance au vrai squelette des arbres (`pres`), pas à un cylindre : les troncs penchent.
- Une graine qui part du haut de l'arbre n'est pas « sortie de la forêt » : compter seulement celles qui sont remontées.
- La courbe de la grappe est écrite dans `graines.py` (`GRAPPE`) et dans `labo.js` : changer les deux ensemble.

## Tests
`tests/kwfx-voyages.test.cjs`, `tests/kwfx-voyages-labo-browser.cjs`, `tests/directeur-voyages-browser.py`, `tests/artefact-voyages-browser.cjs`.
