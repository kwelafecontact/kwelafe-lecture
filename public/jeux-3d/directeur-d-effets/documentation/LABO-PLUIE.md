# Labo « Pluie » (27 décembre 2026)

Page `jeux/pluie-labo/` (atelier, pas un jeu : ni score, ni récompense, ni voix), module `KwFX_PLUIE` 0.2 (`jeux/paille-en-queue/lib/commun/kwelafe-fx-pluie.js`), option `pluie` du Cœur, onglet « Pluie » du Directeur d'effets. Aucun moteur modifié, aucun jeu branché, Letchi Express non touché.

**Lots 1 et 2 sur 6 faits : la chute et les types de pluie, puis le choc et les éclaboussures.** Suite : 3 eau qui glisse sur les parois et matières mouillées ; 4 flaques et récipients qui se remplissent ; 5 objets qui traversent l'eau ou y tombent, eau poussée ; 6 scènes et sons.

## S'en servir
```js
const M = KwFX_METEO.creer({ heure: 15 });                         // une seule météo par scène : c'est elle qui commande
const P = KwFX_PLUIE.creer({ THREE, scene, camera, qualite: 2 });  // 0, 1 ou 2
P.suivre(M); P.abri({ centre: [0, 1.5, 4], rayon: 17 });           // ce qui est dessous reste sec
P.egouttoirs([{ genre: 'bord', a, b, surface: 34, sol: 0 }]);      // bords de toit et feuillages qui gouttent après l'averse
// à chaque image : M.avancer(dt); P.maj(dt); P.preparer(renderer, scene, camera); puis le dessin
```
`P.ralenti` ralentit le temps, `P.grossir` grossit les gouttes (le dire à l'écran), `P.contraste` règle la force des traits, `?pluie=0` coupe tout. Un objet marqué `userData.kwSansAbri` n'abrite pas. Ne pas empiler avec `fx.averse` ni avec le calque de pluie de `KwFX_METEO`.

```js
objet.userData.kwMatiere = 'terre';                                 // tole, feuille, terre, pierre, bois ou eau ; sinon deviné au nom de la matière
const c = KwFX_PLUIE.choc(4, KwFX_PLUIE.vitesse(4), 'tole');        // régime, galette, couronne, gouttelettes, hauteur, portée, trou dans l'eau, cratère, pli de la feuille
const B = KwFX_PLUIE.banc({ THREE, parent }); B.poser(objet, 'tole'); B.lancer(4); B.maj(dt);   // un seul choc, de tout près
```

## Lot 2 : le choc
- Vue « Où tombe la goutte ? » : une goutte de 0,5 à 5,5 mm sur une tôle, une feuille de songe, une motte de terre rouge, une dalle de basalte, une planche ou une bassine d'eau, à leur vraie taille. Le temps ralentit seul (jusqu'à 600 fois), l'écran dit de combien et depuis combien de millièmes de seconde.
- Dans la kour, chaque choc lit la matière et la pente de ce qu'il touche (une seconde image de la carte d'abri, peinte par matière) : gouttelettes une à une près de l'œil, petit panache au loin, rond sur ce qui est mouillé. L'eau qui tombe du toit et des feuilles éclabousse aussi, au moment où elle arrive.
- L'eau des gouttelettes fait exactement la part annoncée, leur énergie reste sous celle de la goutte (tests).
- Les six morceaux sont faits par `outils/pluie-blender/matieres.py` (`.blend` gardé, un seul `modeles/matieres.glb`) ; la feuille de songe est celle du labo Potager.

| Chose | Preuve |
|---|---|
| Régimes sur l'eau (elle s'enfonce, petit jet, couronne, dôme) | Murphy et coll. (2015), lus dans un article qui les cite |
| Bulle qui fait « ploc » pour les gouttes de 0,8 à 1,1 mm | Pumphrey |
| Terre projetée à un tiers environ de la vitesse de la goutte | Sun et coll., 2021, *Frontiers in Earth Science* 9 |
| Éclatement au-delà de K = 57,7 (Mundo, Sommerfeld et Tropea, 1995) ; largeur de la galette (Clanet et coll., 2004) ; temps de rebond (Richard, Clanet et Quéré, 2002) ; 28 % de l'énergie dans le trou | Formules connues, chiffres cités de tête, articles non rouverts |
| Part d'eau projetée par matière, hauteur des couronnes et de la colonne, souplesse de la feuille, cratère, couleurs mouillées | **Repères** |
| Nombre de chocs dessinés | Une partie seulement des vrais, serrés devant l'œil |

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
- Adresse : `?type=bruine|fine|alize|averse|orage|cyclone|fin`, `?vue=kour|varangue|toit|arbre|arc|course|sol|choc`, `?mat=tole|feuille|terre|pierre|bois|eau`, `?heure=`, `?lent=`, `?qualite=0|1|2`, `?pause=1`, `?chaine=0`.
- Tests : `tests/kwfx-pluie.test.cjs`, `tests/pluie-labo-browser.cjs`, `tests/directeur-pluie-browser.py`.

## Limites
Mesuré dans Chromium (rendu logiciel) seulement, aucun chiffre de fluidité, non testé sur iPhone ni iPad, sons non écoutés, réalisme jugé à l'œil. La vue de tout près dessine la scène deux fois (transparence de l'eau) : à surveiller sur un vieil appareil. Une couronne reste une nappe régulière, elle ne se déchire pas vraiment. Le sol mouillé change d'un bloc, les flaques ne se remplissent pas : ce sont les lots suivants.

# Netteté des labos sur iPad et iPhone (`KwFX_NETTETE`, 27 décembre 2026)
Safari n'annonce que 2 ou 4 cœurs sur iPad et iPhone : 26 labos et les ateliers de l'établi prenaient ces appareils pour de vieux appareils et dessinaient une image floue. `KwFX_NETTETE.coeurs()` reconnaît un appareil Apple, `finesse([...])` part de la belle image, `veiller(renderer, { taille })` mesure la cadence et baisse d'un cran seulement si l'appareil ne suit pas. `KwFX_CHAINE`, `KwFX_VITRE`, `KwFX_METEO` et `KwFX_OMBRES` ont la même correction. Pas changés, parce que tous les jeux s'en servent : `kwelafe-fx.js`, gouverneur, compétences de performance, Unreal, flore3d, insectes3d. Tests : `tests/kwfx-nettete.test.cjs`, `tests/labos-nettete-browser.cjs` (iPad simulé). Cadence réelle non mesurée sur appareil.
