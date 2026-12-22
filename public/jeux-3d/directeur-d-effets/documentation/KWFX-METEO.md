# KwFX Météo : le temps de La Réunion (mise à jour du 22 décembre 2026)

Deux modules, une seule météo :

| Module | Ce qu'il fait |
|---|---|
| `kwelafe-fx-meteo.js` (`KwFX_METEO` 1.4, option `meteo`) | choisit le temps : 14 types de temps, saisons, cyclone par phases d'alerte, prévision, son, et accorde les effets 2D |
| `kwelafe-fx-meteo-ile.js` (`KwFX_METEO_ILE` 1.0, option `meteo-ile`) | calcule ce que l'île fait de ce temps, partout sur le vrai relief, et le montre en 3D |

Labo `jeux/kwfx-meteo-labo/`, section « Météo » du Directeur d'effets.

**Statut : non Stable. Mesuré dans Chromium (rendu logiciel) seulement, coût non mesuré, non testé sur iPhone ni iPad. Aucun jeu branché sur `KwFX_METEO_ILE`.**

## La météo de l'île (KwFX_METEO_ILE 1.0)

Demande de KWélafé : la qualité des labos « Mer et houle » et « Volcan et lave » dans le labo Météo, avec des sources de La Réunion seulement. L'ancien labo était une peinture 2D (montagnes, kaz et champ inventés) au-dessus d'une météo sans lieu. Le nouveau part du vrai relief.

### Le calcul (sans image, testé sous Node)

Une grille de 136 x 128 points (570 m) sur le relief de la carte 3D du Studio, par pas d'une minute de l'île :

1. **le vent** : l'air passe mal là où le relief remplit la couche humide, donc il s'écarte (conservation de la masse) : il force à Saint-Pierre et à Sainte-Marie, passe par les cols et tombe derrière l'île ;
2. **l'air qui monte** : vitesse du vent x pente x variation de la vapeur avec l'altitude ; au-dessus du niveau de condensation, cela fait du nuage, puis de la pluie ; ce qui est tombé n'est plus dans l'air de l'autre côté ;
3. **le couvercle** : l'inversion de l'alizé arrête les nuages vers 2 000 m ; les sommets sont souvent au soleil, au-dessus ;
4. **la brise** : elle remonte les pentes environ 110 minutes après le lever du soleil et s'inverse environ 35 minutes après son coucher ; les nuages de l'Ouest montent avec elle et disparaissent la nuit ;
5. **l'instabilité et le large** : cellules d'orage sur les pentes chauffées, bandes de pluie des dépressions et des cyclones.

`KwFX_METEO` reste le chef : `M.forcer('orage')`, `M.cyclone()` ou `M.auto()` changent la situation, et le calcul glisse vers elle en une vingtaine de minutes de l'île.

### Le contrôle face aux mesures

`node outils/kwfx-meteo-ile/annee.cjs` calcule une année et la compare à onze stations. Les réglages du modèle sont calés sur ces mêmes stations : ce tableau montre que l'ordre de grandeur est juste partout, il ne prouve pas que le modèle sait prévoir.

| Station | Altitude | Mesuré (mm par an) | Calculé |
|---|---|---|---|
| Gillot (Sainte-Marie) | 8 m | 1 688 | 1 640 |
| Le Port | 9 m | 636 | 610 |
| Saint-Benoît | 43 m | 3 464 | 1 860 |
| Pierrefonds (Saint-Pierre) | 21 m | 729 | 690 |
| Plaine des Palmistes | 1032 m | 4 634 | 5 370 |
| Plaine des Cafres | 1560 m | 2 147 | 2 670 |
| Cilaos | 1197 m | 1 905 | 2 090 |
| Gros Piton Sainte-Rose | 181 m | 3 773 | 2 750 |
| Bellecombe-Jacob | 2245 m | 4 883 | 9 700 |
| Hauts de Sainte-Rose | 820 m | 10 929 | 9 140 |
| Pointe des Trois-Bassins | 5 m | 436 | 340 |

Écart type du rapport : 1,38 (le calcul se trompe d'un tiers environ). Il met deux fois trop de pluie à Bellecombe et moitié moins qu'il n'en tombe à Saint-Benoît. Le point le plus arrosé du calcul (12 900 mm par an) est sur le versant est de la Fournaise, là où Barcelo et Coudray ont mesuré 12 000 mm.

### L'image (three.js, WebGLRenderer)

Le relief entier de l'île (544 x 512 points), la mer, l'ombre des montagnes et des nuages, les nuages en volume (calculés entre un tiers et la moitié de la taille de l'écran, puis posés avec la profondeur du sol), les rideaux de pluie, l'éclair, les lumières des villes, le vent en fils. L'image ne décide de rien : les nuages sont là où le calcul les met. L'arc-en-ciel n'est pas dessiné : il apparaît là où la pluie est éclairée, à 42 degrés du point opposé au soleil, avec son second arc. La qualité baisse seule si l'appareil peine.

### Mode d'emploi

```js
const M = KwFX_METEO.creer({ heure: 9, jour: 200, cote: 'est', echelle: 600 });      // 1 seconde = 10 minutes de l'île
const R = KwFX_METEO_ILE.relief(KW_RELIEF_ILE);                                        // jeux/kwfx-meteo-labo/relief-ile.js
const I = KwFX_METEO_ILE.simulation({ relief: R, meteo: M });
const V = KwFX_METEO_ILE.creer({ THREE, renderer, scene, camera, simulation: I, sol, fin });   // sol-ile.jpg, fin-ile.jpg
// à chaque image
I.avancer(dt);                 // avance aussi M
V.maj(dt); V.preparer(camera); // puis le rendu de la scène
I.lieu('maido');               // { pluie, vent, ventDir, nuages, brouillard, temperature, auDessus... }
I.lieu({ x, y });              // un point du relief, par exemple celui que rend V.pointer(origine, direction)
KwFX_METEO_ILE.coupe(canvas, I, { de, a, noms, largeur, hauteur });   // l'île tranchée d'une côte à l'autre
```

Sans image (jeu 2D) : `simulation()` suffit, `I.lieu()` donne le temps d'une commune. `?ile=0` coupe le rendu.

### Sources

- Pluie : Météo-France, normales reprises par l'Insee Réunion (TER 2010) pour Gillot, Le Port, Saint-Benoît, Pierrefonds, Plaine des Palmistes, Plaine des Cafres et Cilaos ; normales 1991-2020 pour Gros Piton Sainte-Rose et Bellecombe-Jacob ; Atlas climatique de La Réunion pour les Hauts de Sainte-Rose ; normale citée par Météo-Villes pour la Pointe des Trois-Bassins.
- Inversion et versant est de la Fournaise : A. Barcelo et J. Coudray, Revue des sciences de l'eau, 1996.
- Régimes d'alizé et saisons : A. Réchou et al., Quarterly Journal of the Royal Meteorological Society, 2019.
- Brises de pente du Maïdo : S. El Gdachi et al., 2024 (campagne BIO-MAÏDO).
- Records de pluie : Météo-France (Foc-Foc 1966, Commerson 2007).
- Relief : tuiles Terrarium. Rivières et routes : carte 3D du Studio (SANDRE, OpenStreetMap).

La page des normales de meteofrance.re rendait le 22 décembre les mêmes chiffres pour toutes les stations (1 174 mm partout) : ces valeurs n'ont pas été utilisées.

### Limites

- Ce n'est pas un outil de prévision ; les coefficients sont des repères calés sur onze stations.
- La maille (570 m) est plus large que les ravines et les petits cirques ; les hauteurs sont agrandies 1,4 fois à l'écran.
- Le vent est calculé en une seule couche ; pas de pluie de nuit propre à la côte au vent, d'où le manque à Saint-Benoît.
- Couleur du sol fabriquée par des règles (altitude, pluie calculée, pente), segments de récif et lumières des villes en repères visuels.
- Réalisme jugé à l'œil sur captures. Coût non mesuré, non testé sur iPhone ni iPad.

### Refaire les fichiers

```
python3 -I outils/kwfx-meteo-ile/fabriquer-relief.py      relief, stations, lieux
node outils/kwfx-meteo-ile/annee.cjs --ecrire             pluie d'une année
python3 -I outils/kwfx-meteo-ile/fabriquer-relief.py      reprend l'année dans relief-ile.js
python3 -I outils/kwfx-meteo-ile/fabriquer-sol.py         sol-ile.jpg et fin-ile.jpg
```

Tests : `tests/kwfx-meteo-ile.test.cjs`, `tests/kwfx-meteo-ile-labo-browser.cjs` (`--vite` sans la chaîne de rendu), `tests/directeur-meteo-browser.py`.

---

# KwFX Météo 1.4 « Lo tan » : la météo qui accorde les effets

Module `jeux/paille-en-queue/lib/commun/kwelafe-fx-meteo.js` (`KwFX_METEO`), option `meteo` du Cœur, labo `jeux/kwfx-meteo-labo/` (l'ancienne scène 2D du labo a laissé la place à l'île en 3D), section « Météo » du Directeur d'effets.

**Statut : non Stable. Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad. Pas encore branché dans un jeu.**

## Pourquoi

Avant ce module, KwFX avait huit météos séparées qui ne se parlaient pas :

| Effet | Ce qu'il savait faire | Ce qui manquait |
|---|---|---|
| `fx.meteo(nom)` | 9 ambiances fixes (soleil, pluie, orage...) | aucune évolution, changement d'un coup |
| `fx.paysage().meteo(nom)` | décor qui réagit à 9 ambiances | pas de lien avec la pluie des autres effets |
| `fx.lagonOrage()` | pluie, vent, nuit, éclairs sur l'eau | éclairs tirés par l'effet lui-même |
| `fx.averse()` | pluie en 3 plans sur un décor | force réglée à la main |
| `fx.brouillard()`, `fx.cielVivant()` | brume, ciel et nuages | réglés à part |
| `fx.eauClaire()._meteo` | eau troublée par la pluie | suit seulement `fx.meteo` |
| `fx.champ()` | averses, gel, cyclone, sécheresse | sa propre horloge de pluie |
| `KwClimat` (`ile/climat.js`) | climat de l'Île vivante | réservé à l'atelier `ile.html` |

`KwFX_METEO` ne remplace aucun de ces effets : il les **accorde**. Une seule simulation décide du temps qu'il fait, et `piloter()` envoie à chacun ses réglages. Aucun moteur n'est modifié.

## Ce que fait la simulation

- **14 types de temps** : beau temps, alizé soutenu, ciel nuageux, brouillard des Hauts, pluie fine (farine la pli), averse, pluie continue, fortes pluies (lavalas), grain passager, orage, vent fort, cyclone, œil du cyclone, éclaircie après la pluie.
- **Enchaînements justes** : le ciel se charge avant la pluie et la pluie cesse avant qu'il se dégage ; pas d'éclair sans convection ; tonnerre 3 secondes par kilomètre après l'éclair ; sol qui mouille vite et sèche lentement (plus vite au soleil et au vent) ; flaques seulement au-dessus de 4 mm/h ; arc-en-ciel seulement soleil à moins de 42°, avec pluie et soleil direct.
- **La Réunion** : été austral plus pluvieux et orageux, côte est (au vent) plus arrosée que l'ouest, nuages qui montent sur les pentes l'après-midi, ciel qui se dégage la nuit sous le vent, brouillard fréquent dans les Hauts, 0,6 °C perdu par 100 m, marée barométrique (deux bosses de pression par jour).
- **Mesures** : nuages, pluie en mm/h avec sa classe, cumul, vent et rafales en km/h avec la force Beaufort, direction, brume, visibilité, température, humidité, pression, creux de la mer, sol mouillé, flaques, lumière, éclairs.
- **Prévision** : `M.prevision(n)` donne le programme réel ; ce qui est annoncé arrive.
- **Cyclone** : `M.cyclone({ rafales })` déroule pré-alerte jaune, alerte orange, rouge, violette (au-dessus de 200 km/h), œil, retour en rouge, phase de sauvegarde, levée ; chaque phase porte sa consigne.
- **Même graine, même météo** : utile pour un défi du jour identique pour tous.

## Mode d'emploi

```js
const M = KwFX_METEO.creer({ graine: 974, heure: 9, jour: 20, altitude: 0, cote: 'ouest' });
const lien = KwFX_METEO.piloter(M, { fx, paysage: pa, orage: lo, averse: av, eauClaire: eau, champ });
const pluie = KwFX_METEO.calque(canvas, M, { qualite: 'auto', sol: 0.8, arcX: 0.3 });
// à chaque image
M.avancer(dt); lien.maj(dt); pluie.rendre(dt);
```

- `M.avancer(dt)` : `dt` en secondes réelles ; `echelle` (60 par défaut) dit combien de secondes de l'île passent par seconde réelle.
- `M.forcer(id, { duree, garder, mods })`, `M.programme([...])`, `M.auto()`, `M.stabiliser(minutes)` (pour ouvrir un jeu directement sous la pluie).
- `M.sur(nom, f)` : `changement`, `averse`, `eclaircie`, `eclair`, `tonnerre`, `arcenciel`, `alerte`.
- `KwFX_METEO.calque(canvas, M, o)` : pluie en trois plans (un seul tracé par plan), impacts, flaques, nuages bas, brume, feuilles arrachées, éclairs ramifiés, arc-en-ciel ; profils `bas`, `moyen`, `haut` ; 30 images par seconde ; `public: 'petit'` adoucit la lueur des éclairs.
- `KwFX_METEO.pour3d(etat)` : brouillard, soleil, force des ombres, vent en m/s, sol mouillé pour three.js. `KwFX_METEO.son(etat)` : volumes conseillés (pluie, vent, tonnerre, oiseaux, grillons) ; le module ne joue aucun son lui-même.
- `KwFX_METEO.ambiance(M, { volume, public, fichiers })` (v1.2) : le son de la météo, sans aucune voix. Avec `fichiers: 'kwfx-sons/biblio/meteo/'`, il joue six bruitages enregistrés sur ElevenLabs le 15 décembre 2026 (`pluie-fine`, `pluie-forte`, `vent-alize`, `vent-cyclone`, `tonnerre-proche`, `tonnerre-lointain`, 80 kbit/s, 100 à 150 Ko chacun) : les deux pluies et les deux vents se relaient en fondu selon la force, chaque boucle se fond dans la suivante à puissance égale, le tonnerre proche ou lointain est choisi selon la distance de l'éclair. Sans l'option, ou tant que les fichiers ne sont pas chargés, ou s'il en manque, le module fabrique le son lui-même par Web Audio (v1.1). `amb.demarrer()` doit être appelé dans un clic (règle des navigateurs), puis `amb.maj(dt)` à chaque image ; `amb.couper()`, `amb.volume(v)`, `amb.etat()` (`reel`, `manquants`, `niveau` : le signal réellement émis). Ne pas le faire jouer avec `fx.averse({ son: true })` sur la même scène. Les fichiers sont dans `jeux/kwfx-meteo-labo/kwfx-sons/biblio/meteo/` (à copier dans le jeu qui s'en sert) et dans la sonothèque du Directeur (v1.4, 297 sons).
- Dans le Cœur : `data-kw-options="meteo"`.

- `KwFX_METEO.etats(M, { crochets, contexte, unreal })` (v1.3, 15 décembre 2026) : l'arbre d'états de la météo, bâti sur `KwFX_UNREAL.etats.arbre` (à charger avant, v1.2 ou plus ; sinon une erreur claire). Six familles (`ciel-clair`, `couvert`, `pluvieux`, `orageux`, `venteux`, `cyclone`), un état par temps ; en cyclone, un état par phase d'alerte (`alerte-jaune`, `-orange`, `-rouge`, `-violette`, `alerte-sauvegarde`) et `oeil`. `crochets: { pluvieux: { entrer(ctx, etatMeteo), sortir, tick(ctx, dt, etatMeteo) } }` accroche une réaction du jeu à une famille ou à un état, appelée une seule fois par changement. `out.avancer(dt)` remplace `M.avancer(dt)` (ne pas appeler les deux), puis `out.feuille()`, `out.famille()`, `out.dans(nom)`, `out.tempsDans(nom)`, `out.noms()`, `out.arbre` (l'arbre brut). Aucun jeu ne l'utilise encore.

## Dans le Directeur d'effets

Section `#meteo` : huit scénarios (automatique, matin d'alizé, après-midi dans les Hauts, grain passager, fortes pluies, orage, arc-en-ciel du soir, passage d'un cyclone) qui pilotent le labo, et le bouton « Accorder le lagon, le paysage et l'averse » : une météo créée dans la page prend la main sur `fx.lagonOrage`, `fx.paysage` et `fx.averse` de la page. Le cadre du labo est gelé hors écran comme les autres.

## Sources et niveau de preuve

- **Source** : phases d'alerte cyclonique (préfecture de La Réunion et Météo-France, dispositif ORSEC cyclones, cinq niveaux ; alerte violette au-dessus de 200 km/h selon l'académie de La Réunion) ; classes de pluie (Techniques de l'ingénieur, Mesures en météorologie : faible sous 2,5 mm/h, forte au-dessus de 10) ; températures du littoral et contraste est/ouest (`ile/reunion-data.js`, source « climat ») ; échelle de Beaufort.
- **Repère, à faire valider** : les chiffres de chaque type de temps (mm/h, km/h, durées), les probabilités d'enchaînement, la vitesse de séchage du sol, le creux de la mer, la position du soleil (formule simplifiée, heure solaire). La classe « diluvienne » (au-dessus de 40 mm/h) est un mot du module, pas une classe officielle.
- Ce n'est **pas un modèle de prévision** : les règles sont de la physique simplifiée, faites pour qu'un jeu soit crédible.

## Limites connues

- Non testé sur iPhone ni iPad ; le profil `auto` devine d'après l'appareil et ne remplace pas une mesure.
- Pas encore branché dans un jeu ; `fx.champ()` ne reçoit que le début des averses (ses gels, cyclones et sécheresses gardent leur logique).
- `fx.brouillard()` et `fx.cielVivant()` ne sont pas pilotés directement : ils suivent par `fx.meteo(nom)`.
- Les six bruitages n'ont pas été écoutés par l'assistant : durée, niveau, chargement, relais des boucles et déclenchement du tonnerre sont mesurés, le rendu à l'oreille reste à juger par KWélafé. Une seule prise par son.
- Pas d'oiseaux ni de grillons : `son(etat)` donne leurs volumes conseillés, le module ne les joue pas.
- Le calque ne connaît pas le décor : la pluie ne s'arrête pas sous un toit (utiliser `fx.averse` avec `surfaces` pour cela, sans empiler les deux).
- Letchi Express est gelé à la demande de KWélafé : sa copie du Cœur n'a pas reçu l'option `meteo` (`GELES` dans `outils/synchroniser-coeur.cjs`).

## Tests

`tests/kwfx-meteo.test.cjs` (12 tests de calcul), `tests/directeur-meteo-browser.py` (labo et section du Directeur, paysage et portrait).

## Premier jeu branché sur l'arbre d'états : Cyclone alerte (15 décembre 2026)
`jeux/cyclone-alerte/index.html` charge `kwelafe-fx-meteo.js` (option `meteo` du Cœur) et suit ses phases d'alerte avec `KwFX_METEO.etats` : pré-alerte jaune, orange, rouge, violette, œil (quand l'accalmie passe sur l'île), sauvegarde. Les phases du jeu restent le scénario ; l'arbre les accompagne et accroche des réactions. Réaction ajoutée : à la sortie de l'œil, le jeu annonce que le vent revient, souvent de l'autre côté. `?meteo=0` coupe, et le jeu joue comme avant si un module manque. L'arbre ne pilote pas encore la pluie, le vent ni le son du jeu. Test : `tests/cyclone-alerte-meteo-browser.cjs` (paysage et portrait, Chromium, rendu logiciel).

### Cyclone alerte, lot 2 : l'arbre pilote la pluie, le vent et les sons (16 décembre 2026)
`rainI()` (pluie normalisée de la simulation) et `windI()` (rafales de 18 à 125 km/h ramenées de 0 à 1), lissées sur environ 0,3 s, remplacent `stormI()` pour les gouttes, les éclairs, les rafales, le volume des boucles de pluie et de vent et le vent synthétique. `stormI()` reste le repli (`?meteo=0`, module absent), le fond sombre et la direction du vent. Effet de jeu : en orange le vent monte sans pluie, en rouge la pluie s'installe, dans l'œil la pluie s'arrête en quelques secondes et le vent se calme. Les seuils (vent orange supérieur à 0,4, pluie rouge supérieure à 0,7, œil inférieur à 0,15) sont ceux de la simulation, des repères et pas des mesures de cyclone réel. Test : `tests/cyclone-alerte-meteo-browser.cjs` (16 contrôles, paysage et portrait). Mesuré dans Chromium, sons non écoutés, non testé sur iPhone/iPad.

## Version 1.4 : le ciel de nuages (21 décembre 2026)
Troisième lot de la passe « réalisme » du Directeur d'effets. Jusqu'ici le labo Météo dessinait un ciel uni : la couverture nuageuse n'existait que dans les chiffres. `KwFX_METEO.ciel(M, { profil, graine })` peint maintenant un vrai ciel, piloté par la même simulation.

- Ce qui est fabriqué une seule fois : sept cumulus (bourgeons éclairés d'en haut, base plate), chacun en deux teintes (blanc de beau temps, gris de pluie), et une nappe de stratus qui se raccorde de gauche à droite. Aucun bruit n'est calculé pendant le jeu.
- Ce qui change à chaque dessin (30 fois par seconde au plus, sur une toile à demi-résolution) : le nombre de nuages visibles suit la couverture, ils dérivent avec le vent sur trois rangs de profondeur, leur base s'assombrit quand la pluie approche, la nappe couvre le ciel au-delà de la moitié de couverture, des rideaux de pluie penchés tombent au loin au-delà de 1,5 mm/h, et le soir, la nuit et l'éclair teintent tous les nuages d'un seul aplat.
- Mode d'emploi : `var c = KwFX_METEO.ciel(M, {}); c.peindre(ctx, x, y, largeur, hauteur, dt, { flash })` avant le relief ; `c.etat()` (nuages visibles, `sombre`, `nappe`, `rideaux`, `dessins`, `ms`) ; `c.liberer()`. Profils `bas` (9 nuages, sans rideaux), `moyen` (16), `haut` (24) ; automatique selon la largeur de l'écran. Sans document, l'objet rendu est inerte.
- Dans le labo `jeux/kwfx-meteo-labo/` : ciel de nuages (`?nuages=0` rend l'ancien ciel uni), voile d'air entre les deux plans de montagnes, herbe en brins sur trois bandes de perspective, sol mouillé qui renvoie le ciel, kaz avec mur éclairé, ombre de l'avant-toit et tôle ondulée.

Principes repris (aucun code ni ressource copiés) : nuages préparés en images puis recopiés (la technique des « imposteurs » des moteurs de jeu), bruit en nappes pour la forme, base assombrie selon l'épaisseur traversée par la lumière, perspective aérienne (le lointain pâlit et bleuit).

Mesuré dans Chromium (rendu logiciel) seulement : beau temps 8 nuages sur 24, 16 dessins, 0,3 ms ; ciel nuageux 19 nuages, 44 dessins, 1 ms ; orage 24 nuages, nappe pleine, 4 rideaux, 58 dessins, de 0,6 à 3,9 ms selon les passes ; cyclone 4,5 ms. Captures regardées en paysage (900 px) et en portrait (390 px), sans chevauchement.

Limites : c'est une image 2D, sans volume ni ombre portée des nuages sur le sol (en 3D, prendre `lib.nuages` de `KwFX_TSL` ou le ciel de `KwFX_PLATEAU`) ; les formes sont inventées par le bruit, pas relevées sur des photos du ciel de La Réunion ; le coût sur iPhone et iPad n'est pas mesuré ; aucun jeu ne s'en sert encore (Cyclone alerte, Fèrm Péi et le labo TSL reçoivent la copie du module, sans changement de comportement). Test : `tests/kwfx-meteo.test.cjs` (14 tests, le ciel avec une fausse toile). Non Stable.

## Eau claire v6.4 : herbier et caustiques (21 décembre 2026)
Suite du troisième lot « réalisme ». **Moteur modifié** (`fx.eauClaire`, à l'identique dans `KwFX/legacy/kwfx-studio/kwelafe-fx.js` et dans le script `kwfx-src` de la page du Directeur, puis `directeur-v1/`). Les copies du moteur dans les jeux ne sont pas touchées.

- **Herbier.** La tache verte floue qui débordait sur la plage venait de l'herbier du fond de lagon : un bruit étiré, sans limite de profondeur. L'herbier ne pousse plus que sous l'eau (à partir de 30 cm de fond environ) et ses feuilles sont dessinées une à une : trois feuilles par touffe, effilées, légèrement courbes, couchées dans le sens du courant, plus claires vers la pointe, avec un peu de relief.
- **Caustiques.** Les stries droites venaient de la courbure des trains d'ondes de la houle : les ondes les plus courtes, chacune dans une seule direction, dominaient. Leur courbure pèse moins (0,4 près de la surface), et un clapot fin trace le réseau de mailles : sept petites ondes de longueurs voisines (26 à 56 cm), dans sept directions, chacune avec la même courbure, qui avancent chacune à sa vitesse. Leur pente et leur courbure sont calculées exactement, sans différence finie. Ce clapot s'efface en eau profonde (au-delà de 1,2 m environ) et quand ses ondes deviennent plus petites que quelques points d'écran ; en profondeur, la mise au point des caustiques s'adoucit.

Mesuré dans Chromium (rendu logiciel), lagon, graine fixée, pleine résolution : sur le sable sec, la part de points nettement plus sombres que le sable passe de 22,4 % à 0,5 % (`tests/eau-claire-herbier-caustiques-browser.cjs`, rapport `certification/eau-claire-v64-browser.txt`, captures `tests/captures-eau-claire/`). Les caustiques sont jugées à l'œil sur les captures, pas mesurées. Le coût du clapot fin (sept sinus et cosinus de plus par point, une lecture de texture) n'est pas mesuré sur iPhone ni iPad. Le fond reste calculé : ce n'est pas une photo de lagon, et les espèces d'herbier ne sont pas distinguées. Tests : `tests/directeur-moteur-58.test.cjs`, `tests/eau-claire-herbier-caustiques-browser.cjs`, régression `tests/directeur-eau-claire-browser.py`. Non Stable.
