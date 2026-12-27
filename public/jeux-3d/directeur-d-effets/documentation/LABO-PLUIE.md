# Labo « Pluie » (27 décembre 2026)

Page `jeux/pluie-labo/` (atelier, pas un jeu : ni score, ni récompense, ni voix), module `KwFX_PLUIE` 0.1 (`jeux/paille-en-queue/lib/commun/kwelafe-fx-pluie.js`), option `pluie` du Cœur, onglet « Pluie » du Directeur d'effets. Aucun moteur modifié, aucun jeu branché, Letchi Express non touché.

**Lot 1 sur 6 : la chute et les types de pluie.** Suite : 2 impacts et éclaboussures ; 3 eau qui glisse sur les parois et matières mouillées ; 4 flaques et récipients qui se remplissent ; 5 objets qui traversent l'eau ou y tombent, eau poussée ; 6 scènes et sons.

## S'en servir
```js
const M = KwFX_METEO.creer({ heure: 15 });                         // une seule météo par scène : c'est elle qui commande
const P = KwFX_PLUIE.creer({ THREE, scene, camera, qualite: 2 });  // 0, 1 ou 2
P.suivre(M); P.abri({ centre: [0, 1.5, 4], rayon: 17 });           // ce qui est dessous reste sec
P.egouttoirs([{ genre: 'bord', a, b, surface: 34, sol: 0 }]);      // bords de toit et feuillages qui gouttent après l'averse
// à chaque image : M.avancer(dt); P.maj(dt); P.preparer(renderer, scene, camera); puis le dessin
```
`P.ralenti` ralentit le temps, `P.grossir` grossit les gouttes (le dire à l'écran), `P.contraste` règle la force des traits, `?pluie=0` coupe tout. Un objet marqué `userData.kwSansAbri` n'abrite pas. Ne pas empiler avec `fx.averse` ni avec le calque de pluie de `KwFX_METEO`.

## Ce qui est calculé
- Taille des gouttes selon l'intensité, ramenée à la quantité d'eau exacte demandée ; nombre par mètre cube, coups au sol.
- Vitesse de chute selon la taille et l'altitude ; départ arrêté et accélération pour une goutte qui se détache.
- Forme : ronde sous 1 mm, aplatie au-dessus, qui oscille.
- Vent ramené près du sol : la pluie penche (70 degrés dans le cyclone du labo).
- Abri : une carte de ce que la pluie touche en premier, vue depuis la direction d'où elle vient.
- Traits : longueur parcourue pendant un soixante-dixième de seconde ; au ralenti ils redeviennent des gouttes où le paysage est à l'envers.
- Au loin des rideaux, dont l'opacité vient du nombre de gouttes ; arc-en-ciel à 42 degrés du point opposé au soleil, second arc à 51.

## D'où vient chaque chose
| Chose | Preuve |
|---|---|
| Vitesses | Formule d'Atlas (1973) contrôlée contre les mesures de Gunn et Kinzer (1949), à moins de 4 % |
| Forme | Beard et Chuang (1987) |
| Tailles | Marshall et Palmer (1948), Joss (1968) : relevées hors de La Réunion, coefficients de Joss cités de tête, non retrouvés : **repère** |
| Intensités de l'alizé et de la saison humide | Réchou et al., 2014, *Atmospheric Measurement Techniques* 7, 409-422 (Université de La Réunion, Gillot, CC BY 3.0) |
| Le Baril, 14 avril 2014, 94 mm en une heure ; Foc-Foc, 7 et 8 janvier 1966, 1 825 mm en 24 h | Publiés |
| Force des traits à l'écran | Réglée à l'œil : vingt fois ce que donnerait l'optique seule |

Aucune mesure publiée de tailles de gouttes **au sol** à La Réunion n'a été trouvée. Ce n'est pas un outil de prévision. La kour est imaginée ; la kaz « Tomi » vient du labo Kaz créole, les plantes du labo Plante 3D, les sols de `KwFX_SOLS`, les sons de la sonothèque (aucun son créé).

## Fichiers et contrôles
- Page seule : `node outils/artefact-partie.cjs pluie <dossier>` ; dans l'artefact du Directeur, l'onglet y mène.
- Adresse : `?type=bruine|fine|alize|averse|orage|cyclone|fin`, `?vue=kour|varangue|toit|arbre|arc|course`, `?heure=`, `?lent=`, `?qualite=0|1|2`, `?pause=1`, `?chaine=0`.
- Tests : `tests/kwfx-pluie.test.cjs`, `tests/pluie-labo-browser.cjs`, `tests/directeur-pluie-browser.py`.

## Limites
Mesuré dans Chromium (rendu logiciel) seulement, aucun chiffre de fluidité, non testé sur iPhone ni iPad, sons non écoutés, réalisme jugé à l'œil. Les éclaboussures sont une version simple, le sol mouillé change d'un bloc, les flaques ne se remplissent pas : ce sont les lots suivants.

# Netteté des labos sur iPad et iPhone (`KwFX_NETTETE`, 27 décembre 2026)
Safari n'annonce que 2 ou 4 cœurs sur iPad et iPhone : 26 labos et les ateliers de l'établi prenaient ces appareils pour de vieux appareils et dessinaient une image floue. `KwFX_NETTETE.coeurs()` reconnaît un appareil Apple, `finesse([...])` part de la belle image, `veiller(renderer, { taille })` mesure la cadence et baisse d'un cran seulement si l'appareil ne suit pas. `KwFX_CHAINE`, `KwFX_VITRE`, `KwFX_METEO` et `KwFX_OMBRES` ont la même correction. Pas changés, parce que tous les jeux s'en servent : `kwelafe-fx.js`, gouverneur, compétences de performance, Unreal, flore3d, insectes3d. Tests : `tests/kwfx-nettete.test.cjs`, `tests/labos-nettete-browser.cjs` (iPad simulé). Cadence réelle non mesurée sur appareil.
