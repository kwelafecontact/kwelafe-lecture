# Paille-en-queue, l'île vue du ciel

Tu es un phaéton à bec jaune, le paille-en-queue de La Réunion. Tu survoles l'île, tu découvres 25 sites réels et tu plonges sur les poissons.

## Lot 1 (6 décembre 2026)
- Plongeon spectaculaire : éclaboussure, gouttes, léger ralenti, bulles et son KwFX.
- Séries (combos x1 à x5) : chaque poisson attrapé en moins de 14 s monte la série ; plumes gagnées, meilleure série dans le carnet. Aucune punition quand elle retombe.
- Courants ascendants le long des falaises et des montagnes : tu planes sans effort et ton élan remonte (fiche pédagogique au premier courant).
- Ombre de l'oiseau sur le sol et la mer, sillage sur l'eau.
- 25 sites (12 nouveaux : Saint-Gilles, Saint-Leu, Étang-Salé, Saint-Louis, Saint-Joseph, Cap Méchant, Saint-Philippe, Sainte-Rose, Saint-André, Plaine-des-Palmistes, Le Tampon, Plaine-des-Cafres).
- Interface éloignée des bords de l'écran (iPhone/iPad) et blocage des touchers sur les zones interactives.

## Flore de La Réunion (7 décembre 2026)
- Les 116 plantes de la bibliothèque « Flore de La Réunion en billboards » (arbres, palmiers, fleurs, cultures, épices, plantes des Hauts) sont posées sur l'île (`flore.js`, `flore-data.js`, atlas `flore-atlas.webp`).
- Placement par bouquets selon l'altitude et le côté : cryptomérias et tamarins des Hauts, filaos et cocotiers du littoral, canne et letchis, ajoncs et branles des sommets, etc.
- Les plantes sont agrandies (x9) pour rester lisibles depuis le ciel. En volant bas, la fiche de la plante survolée (nom et nom latin) s'affiche.
- Un seul maillage et un seul shader (billboards tournés vers la caméra) : léger pour iPhone et iPad. Non testé sur appareils réels (captures SwiftShader en portrait et paysage seulement).

## Faune de La Réunion (7 décembre 2026)
- Les 21 animaux de la bibliothèque « Faune » (oiseaux, reptiles, mammifères, insectes, mer) sont dans le jeu (`faune-bb.js`, `faune-data.js`, atlas `faune-atlas.webp`) : environ 420 individus sur iPhone, 900 sur iPad et ordinateur.
- Placement par habitat : tec-tec et pétrel de Barau dans les Hauts, papangue au-dessus des forêts, paille-en-queue le long des falaises, cardinal et caméléon côté sous le vent, tortues, dauphins et baleines en mer près de la côte.
- Mouvements : vol en cercles, battement d'ailes, papillons et abeilles qui virevoltent, nage lente. Depuis le 7 décembre 2026, les tailles sont les vraies mesures en cm (envergure ou longueur, `faune-data.js`), avec la même échelle que le paille-en-queue du joueur et les oiseaux en 3D (1 cm = KM_CM km, agrandi ×2) : la baleine (14 m) est donc bien 70 fois plus grande que le tec-tec (19 cm). Les insectes sont minuscules : à vérifier en vol bas. Mini-carte (`minicarte.js`) : position et cap de l'oiseau ; un toucher ouvre la grande carte (glisser, molette, pincement, + et −, ⌖, double toucher). Tailles : hauteur réelle de chaque espèce (hibiscus 2,5 m, bougainvillier 4 m, flamboyant 10 m, tirée de `flore-data.js`) et largeur de houppier proche du réel ; feuilles et fleurs en touffes de deux à trois fois la taille réelle, sinon l'arbre paraîtrait vide. Non testé sur iPhone/iPad.
- Éducatif : en volant près d'un animal, sa fiche (nom, nom latin, un fait) s'affiche avec le compte des espèces repérées (x / 21).
- Un seul maillage dynamique et un seul shader. Non testé sur appareils réels. Dessins faits de mémoire à partir des fiches, sans comparaison détaillée aux photos (geckos et ailes des oiseaux en vol à améliorer).

## Cœur KwFX
La logique (courants, plongeon, séries) est dans `lib/commun/kwelafe-fx-vol.js` (KwFX_VOL v1.1), enregistrée dans le savoir de iakwfx.

## Statut
Non Stable, non testé sur iPhone/iPad réels (captures SwiftShader en portrait et paysage seulement). Les bancs de poissons sont placés au hasard. Les sons de la sonothèque ne sont pas tous présents : KwFX retombe sur ses sons de synthèse.

## Lot 2, partie poétique (6 décembre 2026)
- Lumière qui change doucement : aube dorée, plein jour, soir doré (cycle d'environ 8 minutes), halo de soleil, brume colorée.
- Lueurs douces qui flottent autour de l'oiseau.
- Un vers pour chacun des 25 sites, affiché au centre à la découverte, et « Mon poème du vol » dans le carnet. Vers aussi au plongeon, au courant ascendant, à l'aube et au soir.
- Parade : un autre paille-en-queue t'invite (lumière rose) ; vole à ses côtés, même cap et même hauteur, 8 secondes (+30 plumes). Compteur de parades dans le carnet.
- Phaéton refait d'après les fiches Faune-Réunion et Biotope : virgule noire derrière l'œil, barre noire de l'aile aux scapulaires, bout d'aile noir, bec jaune orangé, deux longues plumes de queue.
- Cœur KwFX v1.2 : `ciel`, `phase`, `parade` dans `lib/commun/kwelafe-fx-vol.js`.
- Pas encore fait : les nids sur les falaises.

## Lot 3 : végétation luxuriante (6 déc. 2026)
- Des milliers d'arbres poussent autour de l'oiseau (3 000 environ sur iPhone/iPad, jusqu'à 10 000 sur ordinateur), recalculés quand tu avances, qui se balancent dans le vent.
- Où pousse quoi (règle dans le cœur KwFX 1.3, `VOL.flore`) : palmiers et filaos près de la mer, flamboyants rares sur le littoral, forêt humide jusqu'à 1 300 m, tamarins des Hauts à ombrelle plate de 1 300 à 1 900 m, bruyères au-dessus.
- Les arbres ne poussent que là où l'image satellite est verte : pas sur la lave de l'Enclos, la roche nue ni les pentes très raides.
- En changeant de zone, un court texte explique la végétation survolée.
- Fichiers : `flore.js` (dessin), `monde.js` (`couleurSol`), `vol.js` (branchement). Limites : arbres stylisés, non testés sur un vrai iPhone/iPad.

## Correctif eau (6 déc. 2026)
- Le scintillement de la mer venait des détails très fins (vaguelettes, dentelle, reflets, mousse) trop petits pour un pixel quand ils sont loin. Ils s'effacent maintenant avec la distance (shader de `monde.js`).
- Mesure en simulation logicielle : environ 2,4 fois moins de pixels qui changent quand l'oiseau avance de 3 m. Non testé sur un vrai iPhone/iPad.

## Lot 4 : un vrai ciel (6 déc. 2026)
- Un dôme de ciel remplace le fond uni : dégradé du zénith (bleu profond) à l'horizon (qui rejoint la brume), disque de soleil avec halo, nuages de bruit qui dérivent lentement.
- Les couleurs suivent le cycle du jour du cœur KwFX (`VOL.ciel` fournit maintenant `zenith`) : aube dorée, plein jour bleu, crépuscule rose et orangé. Le cycle dure 480 s ; plein jour vers 91 s.
- Fichier : `ciel.js`, branché dans `vol.js` (`majCiel`). Moins de détail sur iPhone/iPad. Non testé sur un vrai appareil.

## Lot 5 : oiseau d'après nature (6 déc. 2026)
- Le paille-en-queue est refait d'après les proportions réelles du phaéton à bec jaune (Phaethon lepturus) : corps fuselé, tête fine avec trait noir sur l'œil, bec jaune orangé de 4,5 cm, envergure 92 cm, deux plumes caudales fines de 40 cm (environ la moitié de la longueur totale), queue courte, pattes noires repliées.
- Les ailes sont pointues, balayées vers l'arrière, avec la barre noire diagonale sur le dessus de l'aile interne et les grandes primaires noires ; le dessous est blanc avec le bout noir. Le bout d'aile bat avec un léger retard sur l'aile interne.
- Mesures dans le cœur KwFX 1.4 (`VOL.OISEAU`), modèle dans `oiseau.js`. Sources : Wikipédia, USGS, All About Birds, New Zealand Birds Online. L'oiseau est agrandi (×2) pour rester lisible ; non testé sur un vrai iPhone/iPad.

## Lot 6 : se poser et les oiseaux de l'île à l'échelle réelle (6 déc. 2026)
- **Se poser** : près du sol, à terre, un bouton « Se poser » apparaît (au-dessus de « Battre »). L'oiseau replie les ailes, tient sur ses pattes courtes, l'élan remonte vite ; « Décoller » le relance. Sur une falaise, un œuf unique apparaît à côté de lui : le vrai paille-en-queue ne fait pas de nid. On ne perd jamais.
- **Six autres oiseaux** (`especes.js`, `faune-bb.js`) : papangue (envergure 125-140 cm), pétrel de Barau (98 cm), merle pays (22 cm), tec-tec (12,5 cm), oiseau blanc (environ 11 cm), oiseau la vierge (environ 20 cm). 1 cm réel vaut la même longueur dans le jeu pour toutes les espèces : le papangue est plus grand que toi, le tec-tec presque six fois plus petit.
- Les rapaces et pétrels tournent en vol, les petits oiseaux se perchent et font de petits sauts. En s'approchant d'un oiseau, une carte donne son nom, sa taille et la comparaison avec toi (+15 plumes). Le carnet liste les oiseaux rencontrés avec des barres d'envergure.
- Mesures dans le cœur KwFX 1.5 (`VOL.OISEAUX`, `VOL.echelle`, `VOL.pose`). Sources : SEOR, plan national d'actions du papangue, ONF, Wikipédia. Les tailles marquées « environ » (oiseau blanc, oiseau la vierge, envergures des petits oiseaux) sont des ordres de grandeur à vérifier ; les couleurs des petits oiseaux sont simplifiées. Non testé sur un vrai iPhone/iPad.

## Lot 7 : marcher et décor épuré (6 déc. 2026)
- **Marcher** : posé, pousser vers l'avant (glisser vers le haut, flèche haut ou W) fait avancer l'oiseau à petits pas, pattes alternées et léger balancement. Il ne va ni dans l'eau ni sur une pente trop raide (cœur KwFX 1.6, `VOL.pose`, `e.marche`).
- **Moins de bulles** : les nuages blancs flottants et les « lueurs » autour de l'oiseau sont supprimés ; le ciel dessine ses propres nuages.

## Lot 8 : le son (6 déc. 2026)
Module du cœur KwFX `lib/commun/kwelafe-fx-vol-son.js` (aucun fichier audio : tout est fabriqué en direct, donc plus de 404 de sons dans ce jeu).
- **Vent** : suit la vitesse et l'altitude, avec des rafales ; léger posé au sol.
- **Mer** : ressac au rythme des vagues, plus fort bas et près de la côte, écume en aigus.
- **Forêt** : cigales et petits chants (oiseau blanc, merle, tec-tec) quand on survole la végétation le jour ; plus calme la nuit.
- **Cris** : paille-en-queue, papangue, pétrel, merle, tec-tec, oiseau blanc, oiseau la vierge ; chaque oiseau croisé crie de temps en temps, plus fort quand il est près, à gauche ou à droite selon sa position.
- **Plongeon** (éclaboussure), **ailes** qui battent, **petits pas** sur le sol.
- Le son démarre au premier toucher (règle iPhone/iPad). Réglage « Son » dans le carnet, touche M au clavier ; le choix est gardé. Pas de voix, volume plafonné par un compresseur.
- Limites : timbres synthétisés, inspirés des cris réels, pas des enregistrements ; non écouté sur iPhone ou iPad (vérifié seulement par mesure du niveau sonore en navigateur de test).

## Lot 9 : relief, falaises, cascades, coulées de lave (6 déc. 2026)
Données et règles dans le cœur KwFX 1.7 (`VOL.RELIEF`), dessin dans `relief.js` et `monde.js`.
- **Falaises et remparts** : sur les pentes raides, la roche est découpée (bruit en arêtes) et étagée en bancs et corniches ; le sol devient roche sombre striée sur les parois, en gardant le vert des fonds de cirque. Le relief de vol suit le nouveau maillage (on ne traverse pas la roche).
- **Cascades** : Voile de la Mariée (Salazie), Bras de Caverne et ravine Mazerin (Trou de Fer). Rubans d'eau animés qui suivent la pente, brume au pied, carte d'explication au premier passage, grondement qui monte quand on s'en approche. Coordonnées d'après Wikipédia (Voile de la Mariée), Wondermondo et Laurent Michon, Université de La Réunion (Trou de Fer) ; hauteurs de chute (150 m, 300 m, 270 m) arrondies, et la carte est trop fine (71 m par pixel) pour des parois de plusieurs centaines de mètres : la hauteur dessinée est plus faible que la réalité.
- **Coulées de lave noires** : 4 coulées tracées en suivant la plus forte pente depuis l'Enclos jusqu'à la mer, cratère Dolomieu, fines fissures rougeoyantes qui ressortent surtout au crépuscule. Les points de départ sont approximatifs (marqués « ~ ») : le tracé suit le relief de la carte, pas les coulées réelles de 1977 ou 2007.
- Limites : non testé sur iPhone ou iPad ; sur petit écran, mailles plus grossières (le relief y est moins découpé).

## Lot 10 : l'île vivante (6 déc. 2026)
Règles et chiffres dans le nouveau module du cœur KwFX `lib/commun/kwelafe-fx-vol-vivant.js` (saisons, baleines, nuages, villages, tour de l'île, album) ; dessin dans `vivant.js` et `monde.js`.
- **Mer** : récif de l'Ermitage et de Saint-Leu avec lagon turquoise et ligne de vagues qui déferlent au large ; reflets du soleil adoucis (ils s'effacent avec la distance, pour ne pas scintiller) ; sous chaque cercle de plongeon, un banc de poissons sombres se voit sous la surface, plus quelques bancs de lagon.
- **Nuages** : plafond de nuages sur les Hauts (1 900 à 2 500 m, plus épais l'après-midi), nappes de brume dans Mafate, Cilaos et Salazie le matin, brouillard autour du volcan.
- **Lieux** : cases créoles groupées autour des villes (colorées, toits rouges, tôle ou verts), route qui suit le tour de l'île, champs de canne qui ondulent dans le vent entre 15 et 650 m. La flore laisse ces zones libres.
- **Vie** : baleines à bosse de juillet à octobre (4, taille réelle, souffle et sauts), bancs de poissons, deux groupes d'oiseaux de mer, poussières lumineuses qui montent le long des pentes où le vent monte.
- **Défis et album** : « Tour de l'île » sans pression (14 étapes, la boussole guide, le temps n'est qu'un souvenir à battre), bouton « Photo » et album de 12 photos (lieu, moment, saison), choix de la saison dans le carnet (automatique selon la date).
- **Rendu final** : KwFX Cinéma (bloom, brume, étalonnage) testé avec le ciel : il se combine bien. `?cine=0` le coupe.
- Limites : maisons, route et champs sont approximatifs (villes placées d'après leurs coordonnées, maisons tirées au hasard, route non cadastrale) ; les baleines sont placées au hasard au large de la côte ouest ; la brume de volcan est discrète ; non testé sur iPhone ou iPad (coût des champs, maisons et nuages à valider) ; mesuré seulement en rendu logiciel.

## Lot 11 : météo dynamique (7 déc. 2026)
Règles dans le nouveau module du cœur KwFX `lib/commun/kwelafe-fx-vol-meteo.js` ; dessin dans `meteo.js` ; pluie et tonnerre ajoutés à `kwelafe-fx-vol-son.js`.
- **Cinq temps** : dégagé, nuageux, averses, orage, brume. Ils changent d'eux-mêmes toutes les deux minutes de vol environ, tirés selon la saison (été austral plus pluvieux et orageux, hiver plus sec).
- **Pas le même partout** : il pleut plus à l'est (côte au vent, alizés) et sur les pentes de 250 à 2 300 m ; la côte ouest reste plus sèche. Des cellules de pluie se déplacent, donc on peut passer du sec à l'averse en quelques kilomètres.
- **Effets** : ciel plus sombre et plus gris, nuages plus fournis, brume qui raccourcit la vue, mer plus agitée et sans reflets, pluie en traits autour de l'oiseau, éclairs puis tonnerre en retard selon la distance, bruit de pluie. Une puce sous l'altitude indique le temps local.
- **Choix manuel** dans le carnet (automatique, clair, nuageux, averses, orage, brume) pour observer chaque temps. Une carte explique chaque temps la première fois.
- Aucun danger : la météo ne fait jamais perdre.
- Limites : temps tiré au sort, pas la météo du jour ; pas de cyclone (événement à part) ; éclair simple (un seul trait) ; non testé sur iPhone ou iPad ; son de pluie et de tonnerre non écouté.

## KwFX Cinéma (6 décembre 2026)
Bloom, ombres de contact, brume, rayons de soleil, profondeur de champ (mise au point sur l'oiseau) et étalonnage selon l'heure, par `lib/commun/kwelafe-fx-cinema.js`. `?cine=0` pour couper, `?heure=18.5` pour essayer. La qualité baisse toute seule si l'appareil est lent. Non testé sur iPhone/iPad. Détails : `documentation/KWFX-CINEMA.md`.

## KwFX Ciel et Banc (6 décembre 2026)
Le ciel se calcule (aube, midi, couchant, nuit avec étoiles et Croix du Sud) et suit l'heure de La Réunion : lumières, brume et mer changent avec lui. `?ciel=0` pour couper, `?heure=18.4` pour essayer. `?banc=1` affiche un petit encadré de mesure (images par seconde, test par niveau, rapport à copier) à lancer sur ton iPhone ou iPad. Non testé sur iPhone/iPad. Détails : `documentation/KWFX-CIEL-BANC.md`.

## Fusion avec main (7 décembre 2026)
Main contenait entre-temps une flore 3D (`flore-3d.js`, ex-`flore.js`) et des oiseaux 3D (`faune.js`). Rien n'est supprimé : la flore en billboards (`flore.js`) et la faune en billboards (`faune-bb.js`) s'ajoutent, et les deux familles coexistent. Les papangues et tec-tecs peuvent donc apparaître dans les deux. Non testé sur iPhone/iPad.

## Île d'avant la colonisation (7 déc. 2026)
- Plus de cases, de route ni de champs de canne : le drapeau `AVANT_COLONISATION` de `vivant.js` les coupe (mettre `false` pour retrouver l'île d'aujourd'hui).
- Flore : `flore.js` ne sème plus que des plantes indigènes ou endémiques (liste `INDIGENES` : tamarin des Hauts, takamaka, palmiste rouge, fanjan, mahot, ambaville, branle vert, bois de rempart, calumet, bois de couleurs des Hauts, bois d'olive, mazambron marron, latanier rouge, palmiste blanc, bois de nèfles, petit natte, change-écorce, benjoin, bois de pomme, trochète). Manguier, letchi, filao, goyavier, canne, cultures, plantes de jardin, ajonc, eucalyptus sont retirés ; le flamboyant des arbres génériques devient un arbre feuillu.
- Limites : les 25 sites gardent leurs noms actuels comme repères géographiques ; aucune herbe ni fleur de sol nouvelle (le sprite d'herbe n'existe pas dans l'atlas) ; la liste des indigènes demande une relecture botanique.

## Forêt tropicale dense (7 déc. 2026)
Une forêt dense fixe (`KwFX_FORET_DENSE.suiveur`, grille de cases construites autour de l oiseau et gardées, module copié dans `lib/commun/`) couvre l île entre 30 et 1850 m ; les arbres génériques de `flore-3d.js` sont retirés dans la tuile. `?foret=0` la désactive. Qualité faible et tuile réduite sur téléphone. Perf à mesurer sur iPhone/iPad.

## Vol sur place (7 déc. 2026)
Bouton « Sur place » (touche H ou Maj gauche), à maintenir : l'oiseau se redresse, bat vite des ailes, freine en moins de 2 s et tient sa place et son altitude (le doigt monte ou descend doucement). Coût : 15 d'élan par seconde, presque rien dans un courant ascendant ; sans élan il s'arrête tout seul. Capacité du cœur : `KwFX_VOL.pas(e, { surplace:true })` (module v1.8, 7 tests). Réalisme : un vrai phaéton ne fait pas du vrai surplace comme un colibri, il tient sa place face au vent près d'une falaise.

## Forêt dense : falaises intérieures seulement (7 déc. 2026)
La forêt dense ne couvre plus toute l'île (c'était trop et trop lourd) : seulement les parois raides des cirques (Mafate, Salazie, Cilaos), à plus de 5 km de la mer. Le reste de l'île garde les arbres génériques. `?foret=0` coupe tout.

## Rivières et cascades sur toute l'île (7 déc. 2026)
Le réseau hydrographique est calculé par le moteur (`KwFX_VOL.RELIEF.reseau`, v1.9) : l'eau part de la mer, remonte le relief, chaque cellule cumule la pluie qui lui arrive (l'est est plus arrosé), et les cellules très alimentées deviennent des rivières. Les marches du relief donnent des cascades (18 générées en plus des 3 cascades nommées). La zone sèche de l'Enclos n'a pas de rivière. Attention : c'est un réseau plausible calculé à partir du relief, pas la carte réelle des rivières de La Réunion. Les rubans d'eau sont animés et s'assombrissent la nuit.

## Rivières creusées et arbres hors de l'eau (7 déc. 2026)
Les rivières sont maintenant des gorges : parois de roche de chaque côté, rochers de berge, fond sombre, eau qui coule plus vite dans les pentes avec de l'écume (module `KwFX_RIVIERE`, doc `commun/KWFX-RIVIERE.md`). Le terrain est percé le long du tracé. Aucun arbre ne pousse dans la mer, sur la frange de côte ni dans une rivière.

Débit des rivières ralenti (8 déc. 2026) : le temps de l'écoulement avance à 40 % de la vitesse normale (`VIT_RIV` dans `relief.js`) ; `?riv=1` rend l'ancien débit. Les cascades gardent leur vitesse.

## Lieux d'eau réels
Les chutes (Langevin, Niagara, Takamaka, Anse des Cascades) et les bassins (Aigrettes, Malheur, La Paix, La Mer) sont posés à leurs coordonnées réelles par `KwFX_HYDRO` (commun/kwelafe-fx-hydro-reunion.js), ancrés sur le tracé calculé le plus proche. Les écarts mesurés sont dans `KwVol.REL.hydroEcarts`.

## Flore plus variée (8 déc. 2026)
Sept nouvelles silhouettes d'arbres en 3D (takamaka, latanier, fanjan, forêt de montagne type tan rouge/mapou, nuxia, bambou des Hauts, ambaville) et une zonation par étage : littoral, forêt humide, forêt de montagne, tamarins des Hauts, landes. Le côté au vent humide favorise fanjans et tamarins, le côté sec les lataniers. Sprites : tan rouge, mapou, bois de couleurs et gaulette ajoutés aux indigènes ; « trochetia » corrigé en bois de clochette (Trochetia granulata, endémique de La Réunion). Non mesuré sur iPhone/iPad.

## Ombre, sillage, dauphins, étalonnage (8 déc. 2026)
Ombre douce orientée dans le cap, sillage en V d'écume derrière l'oiseau au ras de la mer, deux groupes de dauphins (bonds en arc, toute l'année, côte ouest) en plus des baleines d'hiver, étalonnage par deux voiles en lumière douce (ombres bleu-vert, lumières chaudes, plus chaud à l'aube et au crépuscule) et léger vignettage. Côtes de cultures non faites : elles contredisent l'île d'avant la colonisation. Non mesuré sur iPhone/iPad.

## Fusion papangue + version riche (8 décembre 2026)
Les deux lignes du jeu sont réunies : la version riche (rivières réelles, cascades, mer de nuages, nuit, flore variée, ombre, sillage, dauphins, étalonnage ; PR #660) reçoit le papangue (`papangue*.js`), la chasse (`chasse.js`), les oiseaux libres (`peq-libre.js`) et les arbres 3D Blender (`arbres3d*.js` : manguier, letchi, vacoa, cocotier, tamarin, cryptomeria ; tamarins en parasol et grand natte dans `flore-3d.js`). Retours en arrière : `?oiseau=paille`, `?arbres3d=0`, `?tamarin3d=0`, `?natte3d=0`. Les cimes (`cime(x,z)`) sont de retour dans `flore-3d.js`. Reste du côté du dépôt Studio : hex-tiling du sol, mer sans scintillement (`fwidth`) et Cœur KwFX, pas encore repris ici. Non testé sur iPhone/iPad.

## Sol hex-tiling, mer sans scintillement, Cœur KwFX (8 décembre 2026)
- Sol : `lib/commun/kwelafe-fx-sol.js` (version avec hex-tiling du détail, casse la répétition vue de loin), activé dans `monde.js` ; `?hex=0` pour couper. WebGL2 seulement, couche large seule sur téléphone.
- Mer : `fwidth` dans le shader de l'eau de `monde.js` (la mousse s'efface quand les vagues deviennent plus fines qu'un pixel, plus de scintillement au loin).
- Cœur KwFX : `vol.js` charge `lib/commun/kwelafe-fx-coeur.js`, qui charge le socle (Plaisir, Perf, Textures, Boucles, Progression, Effets, Crise, Savoirs) ; `?coeur=0` pour couper. Modules du socle mis à jour depuis le Studio (compétences, plaisir, crise) ou ajoutés (coeur, savoirs, textures, boucles, effets).
- Mesuré dans Chromium en rendu logiciel seulement (paysage 900x560, portrait 420x800), aucune erreur de script, pas de chevauchement. Non testé sur iPhone/iPad. Non Stable.

## Barre de chargement de la carte (8 décembre 2026)
`index.html` affiche une barre (`kwCharge(pourcentage, texte)`), `monde.js` ne retire plus l'écran de chargement, `vol.js` (`prechauffer()`) pose la flore, le décor et la forêt dense autour de l'oiseau, compile les shaders puis ouvre le jeu. `?prechauffe=0` pour couper. Mesuré en rendu logiciel seulement.

## Palmiste 3D et couple de tec-tec (8 décembre 2026)
- Palmiste : modèle Blender allégé (1 682 triangles) à la place des palmes en planches (`palmiste_masse` dans `arbres3d-data.js`, `?palmiste3d=0` pour l'ancien).
- Tec-tec : mâle et femelle (GLB de KWélafé compactés dans `tectec-data.js`, module `tectec.js`). Visites : 25 à 50 s après le départ puis toutes les 90 à 190 s, le couple rejoint le papangue, vole à ses côtés environ 3 minutes (chacun avec son orbite, sa vitesse, sa hauteur et son battement, animation Fly du GLB) puis repart vers l'horizon. Le temps ne compte que pendant le vol (pas en pause). `?tectec=0` pour couper.
- Non testé sur iPhone/iPad (Chromium en rendu logiciel seulement).

## Arbres sensibles à la météo (8 décembre 2026)
`arbres-meteo.js` : le vent (météo `ST.cur.vent`) rend le balancement plus ample et plus rapide, avec rafales et inclinaison sous le vent ; la pluie (`ST.cur.pluie`) assombrit le feuillage mouillé et fait plier les branches. Appliqué à la flore générique (`flore-3d.js`) et aux arbres Blender (`arbres3d.js`). `?meteoarbres=0` pour couper. Non testé sur iPhone/iPad.

## Arbres posés sur le sol (8 décembre 2026)
Les plantes de `flore.js` (billboards et arbres Blender de `arbres3d.js`) prenaient leur hauteur dans la carte d'altitude brute (`land`), alors que le relief affiché est le maillage (`kwGeoGround`) : sur les pentes, les arbres pouvaient flotter. Ils lisent maintenant la hauteur du maillage, comme la flore générique de `flore-3d.js` (enfoncement de 0,6 m environ pour cacher le pied). Mesuré en jeu sur 3 zones : écart constant entre le pied des arbres et le sol.

## Guêpes (8 décembre 2026)
Trois guêpes de La Réunion (orangée, rayée, jaune), modèles Blender allégés à ~2 600 triangles chacun (`guepes-data.js`, couleurs cuites dans les sommets, poils et textures non repris). `guepes.js` : quatre ailes qui battent, vol en 8 devant le papangue, visites de 50 à 90 s à intervalles irréguliers. Taille `.004`, soit environ 57 % d'un tec-tec (`.007`) : toujours plus petites que les oiseaux. `?guepes=0` pour couper. Non testé sur iPhone/iPad.

## Plantes à fleurs colorées en 3D (8 décembre 2026)
Dix plantes en 3D (`fleurs3d-data.js`, modèles allégés générés pour le jeu, 1 000 à 4 500 triangles) : hibiscus, bougainvillier, ixora, laurier-rose, pervenche, flamboyant, jacaranda, ajonc, branle vert, ambaville. Elles remplacent le billboard de près, comme les arbres 3D (`arbres3d.js`, 16 emplacements ; `flore.js` lit maintenant l'emplacement dans l'attribut `aSlot`). Branle vert et ambaville sont indigènes, donc toujours semés. Les 8 autres sont des plantes introduites : l'île reste celle d'avant la colonisation par défaut, et `?jardins=1` les sème en plus. L'hibiscus (grande fleur rouge à cinq pétales, pistil long, arbuste dense), le flamboyant (tronc court, houppier en parasol, masses rouge-orangé, environ 4 000 triangles) et le bougainvillier sont refaits d'après photos ; le bougainvillier l'est d'après six photos (touffe en dôme, branches arquées, bractées magenta autour d'une petite fleur blanche, environ 5 000 triangles) ; les autres modèles ne sont pas encore faits d'après photos, à affiner espèce par espèce. Non testé sur iPhone/iPad.

## Balises de lieux (8 déc. 2026)

Le nom des endroits flotte au-dessus d'eux (`balises.js`, branché dans `vol.js`) : les 25 lieux du jeu (volcan, cirques, villes, Maïdo…), avec leur icône et la distance en km. Étiquettes HTML placées par projection de la caméra, au plus 9 à la fois, plus pâles quand le lieu est loin (portée 16 km), jamais l'une sur l'autre ni sur les boutons de l'écran. Un lieu déjà découvert a sa balise dorée. `?balises=0` les coupe. Testé en paysage et en portrait avec Saint-Paul seulement ; la gestion des chevauchements entre plusieurs balises n'est pas vue à l'écran. Les étiquettes ne sont pas cachées par le relief (ce sont des étiquettes d'écran, pas des objets 3D). Non testé sur iPhone/iPad.

## Pesanteur de l'eau (8 déc. 2026)

L'eau des rivières ne remonte plus jamais la pente. Les tracés vont de la source à l'embouchure, mais le terrain de la carte est bosselé : le fond des gorges et le niveau de l'eau suivaient ces bosses et grimpaient par endroits (le sol remontait sur environ un quart des pas de chaque rivière). Le fond est maintenant le profil qui descend sans jamais remonter et reste le plus proche du sol (régression isotone, `geometrieGorge` dans `lib/commun/kwelafe-fx-riviere.js`, v1.3), et le niveau de l'eau ne dépasse jamais le point précédent. Vérifié par calcul sur les 14 rivières : aucune remontée (avant : de 3 à 90 par rivière). Là où le sol remonte, l'eau tombe en petit palier plutôt que de monter. Les cascades nommées tombent déjà. Seule la copie du module dans ce jeu est changée ; la copie de `public/jeux-3d/commun/` n'a pas été touchée. Non testé sur iPhone/iPad.

## Bassins de l'île (8 déc. 2026)
- 22 bassins (avant : 6) : Aigrettes, Malheur, Cormoran, Bleu de l'Éperon, La Paix, La Mer, Bœuf, Nicole, Grondin, Pilon, Cadet, Marie-Louise, l'Orage, Maniquet, Salazes, Bleu de Cilaos, Bleu de Sainte-Anne, Caverne, Pirogue, Bassin 18, Piscine du Baril, Grand Étang. Données dans `lib/commun/kwelafe-fx-hydro-reunion.js` (copie du jeu, `?v=9`), coordonnées OpenStreetMap (Nominatim).
- Dessin dans `bassins.js` : eau turquoise qui se creuse vers le centre, reflets animés sur le fond, écume au bord, scintillements, plus sombre la nuit, et 220 rochers de basalte instanciés autour. `?bassins=0` pour l'ancienne vasque plate.
- Un bassin proche d'une rivière du jeu (moins de 0,5 km) est posé sur son tracé ; deux bassins voisins ne prennent jamais le même point. Aucun arbre ne pousse dans un bassin (`dansEau`).
- Chaque bassin a sa balise avec son nom (💧), comme les autres lieux. Ils ne comptent pas dans les 25 sites à découvrir.
- Limites : non retenus faute de coordonnées vérifiées (Carrosse, Le Roche, Pigeons, Long, Vital, Pichon, Sassa, La Source, Sardine, Bleu de l'Étang-Salé). Sur une pente raide (Cilaos), le terrain cache une partie de la vasque : le sol n'est pas creusé. Plusieurs positions viennent de points OpenStreetMap qui peuvent être décalés de plusieurs dizaines de mètres. Rendu vérifié en logiciel (SwiftShader), non testé sur iPhone/iPad.

## Mer plate (8 déc. 2026)
La mer animée (vagues, récifs, écume) est remplacée par une surface plane bleue (`monde.js`, constante `seaPlate`). Le shader de l'océan est intact : `?mer=1` remet la mer animée pour la réintroduire plus tard.

## Son : reprise après interruption (8 déc. 2026)
`kwelafe-fx-vol-son.js?v=3` : le contexte audio ne reprenait que dans l'état « suspended » ; sur iPhone/iPad il passe en « interrupted » (appel, changement d'onglet, verrouillage) et le jeu restait muet. Il reprend désormais dans tout état autre que « running » : à chaque geste (toucher, clic, touche), au retour sur la page, et toutes les 1,5 s en jeu. Volume maître par défaut 0,55 → 0,75. Vérifié dans Chromium (contexte « running », signal mesuré) ; la panne elle-même n'a pas pu être reproduite ici, non testé sur iPhone/iPad.
## Chutes dans les bassins, mer reculée (8 déc. 2026)
- 17 bassins reçoivent une cascade (hauteurs réelles approximatives en m, table `CHUTES` de `bassins.js`, exagérées pour être vues du ciel mais limitées à 2,1 fois le rayon du bassin) : paroi de basalte moussue du côté du terrain le plus haut, rideau d'eau animé (filets blancs qui tombent), écume et rides à l'impact dans le bassin, embruns qui montent, gros rochers sur la paroi. Les bassins de mer n'en ont pas. `?chutes=0` pour les couper.
- Mer plate abaissée de 8 m à 30 m sous le niveau zéro (jeu) : elle ne touche plus la terre ferme. `?mer=1` remet la mer animée à son ancien niveau.
- Limites : la paroi est un bloc qui se pose à côté du relief, elle ne creuse pas le sol ; les hauteurs de chute sont approximatives ; non testé sur iPhone/iPad.

## Missions et album (8 déc. 2026)
`missions.js` (moteur) et `missions-data.js` (les 150 niveaux). `?missions=0` pour tout couper.
- **150 niveaux** en 10 chapitres. Chaque niveau a un objectif de vol puis une question à trois réponses et une fiche qui explique la réponse. 150 questions distinctes, vérifiées par un test (150 niveaux, formes valides, aucune question en double).
- **Objectifs** : survoler un lieu (25 sites) ou un bassin (22), rencontrer un oiseau (papangue, pétrel, merle, tec-tec, oiseau blanc, oiseau la vierge), réussir des chasses, pêcher, monter à une altitude, voler bas, parcourir des kilomètres, prendre des photos, réussir une parade, planer dans un courant ascendant, se poser.
- **Ordre** : les lieux et les bassins sont rangés par proximité en partant de Saint-Paul (là où le jeu commence), pour éviter de longs trajets à chaque niveau. Le trajet total des 87 missions de lieu fait environ 1 100 km, le plus long saut environ 42 km.
- **Sans pression** : aucun chrono. +20 plumes pour l'objectif, +10 pour une bonne réponse (+5 si on réessaie après une erreur), c'est écrit à l'écran. Une mauvaise réponse montre la bonne réponse et reste à retenter dans l'album. « Répondre plus tard » et « Passer ce niveau » existent toujours. Aucun achat, aucune publicité, aucune voix.
- **Interface** : le bouton 🎯 (à côté de Photo et Carnet) ouvre le niveau en cours (objectif, progression, indice) ; la boussole en bas à gauche pointe vers l'objectif quand c'est un lieu ou un bassin ; l'album 📚 range les fiches par chapitre.
- **Sauvegarde** : `localStorage`, clé `kwPailleMis` (niveau, objectifs, réponses, progression en cours).
- **Limites** : les questions sont écrites à partir des textes du jeu et de connaissances générales, relues une fois ; elles méritent une relecture par une personne qui connaît bien l'île (dates, chiffres). Pas de test sur iPhone ni iPad. Les objectifs de rencontre d'oiseau dépendent de l'apparition aléatoire de la faune : « Passer ce niveau » évite de rester bloqué. Le trajet entre deux lieux peut durer une à trois minutes.

## Rivières et plantes à repérer (8 déc. 2026)
`decouvertes.js`, `plantes-data.js`, branchés dans `missions.js` (boutons 🌊 Rivières et 🌿 Plantes du panneau 🎯, deux sections de l'album). Clé de sauvegarde `kwPailleDec`.
- Parcours de rivières : 5 cascades nommées du jeu qui ont une rivière tracée à moins de 1,2 km. Étape 1 : un point du vrai tracé, environ 3 km en amont ; étape 2 : la cascade. La boussole suit l'étape. +20 plumes, fiche dans l'album, abandon possible.
- Plantes : 25 plantes de `flore-data.js`. Vole à moins de 90 m du sol, dans la bande d'altitude de la plante (la même que celle du décor), 4 secondes cumulées. +10 plumes. Repérage par altitude, pas par arbre précis : limite à connaître.
- Pas de chrono. `?missions=0` coupe tout. Non testé sur iPhone/iPad.

## Référence d'altitude unique (8 déc. 2026)
- **Unité et origine** : mètres réels au-dessus du niveau de la mer. `land(px,py)` (monde.js) donne des mètres ; `solKm(x,z)` donne des km en repère exagéré (`km = m x EX / 1000`, EX = 1,35). Tout objet posé sur le sol (cascades, rivières, maisons, plantes, balises) se pose avec `solKm` (le maillage visible), jamais avec `land` seul, plus un petit décalage (+2 à +7 m) contre l'enfouissement.
- **Défaut corrigé** : `lib/kwworld-marcheur/rel.png` code l'altitude sur 16 bits et sature à 2 153,5 m : le Piton des Neiges, la Fournaise et le Maïdo étaient aplatis à la même hauteur. `rel-haut.png` (même grille, tirée des tuiles Terrarium/SRTM, zoom 11) ajoute le surplus ; monde.js l'additionne. Résultat : Piton des Neiges 3 055 m sur la grille (réel 3 069 m), Fournaise 2 608 m (réel 2 632 m), Maïdo environ 2 360 m sur la grille. `rel.png` n'est pas modifié (les autres jeux le partagent).
- **Limites** : la grille fait environ 90 m de côté, donc les sommets sont un peu arrondis ; le maillage s'écarte de la carte de 14 m en moyenne quadratique (95 % sous 31 m) en relief raide. Les cascades prennent leur chute dans la carte, pas dans la hauteur nominale de la fiche (écarts à revoir un à un). Les rivières suivent le maillage (recentrage dans `kwelafe-fx-riviere.js`).
- **Contrôle** : `tests/paille-altitudes-browser.py` (sommets, villes, écart maillage/carte, cascades, bassins).

### Cascades : pose à la position publiée (8 déc. 2026)
- Défaut corrigé : les chutes nommées étaient accrochées au tracé calculé jusqu'à 2,5 km de leur position, puis « remontées » de 5 pixels vers l'amont. Le Trou Noir se retrouvait à 570 m au lieu de 295 à 321 m (relevé de randonnée). Elles sont maintenant posées à leurs coordonnées (ancrage limité à 0,35 km, sans remontée) : Trou Noir 308 m dans le jeu.
- Hauteurs sourcées : Niagara 25 m (Wikipédia, Routard, Cascades de France ; une ancienne fiche disait 55 m) ; Bras de Caverne 300 m pour la plus grande marche, 725 m cumulés ; Mazerin 270 m (Wondermondo) ; Biberon environ 250 m (Routard).
- Non tranché : Voile de la Mariée (sources entre 1 000 et 1 100 m d'après Michon, base de la cascade vers 500 à 540 m d'après Wikipédia et Visorando) ; Bassin Bleu de Cilaos (coordonnée OSM à 1 373 m, sentier de la boucle entre 926 et 1 251 m : position à confirmer). La grille de 90 m ne rend pas les falaises verticales : Caverne ne descend que de 56 m dans le jeu.

### Bassins : état du contrôle (8 déc. 2026)
- Bassin Bleu de Cilaos : la coordonnée OSM tombe à 1 373 m sur la grille. La randonnée courte depuis l'hôtel des Thermes (randopitons.re, fiche 1835) indique 1 371 m en haut et 1 233 m en bas, et le bassin est en contrebas de la ravine : la position est cohérente, plutôt dans le haut de la fourchette. Pas de correction.
- Les 21 autres bassins viennent de coordonnées OpenStreetMap ou Around Us et leur altitude est celle de la grille à cet endroit. Aucune altitude publiée n'a été trouvée pour les confirmer un à un : ils restent « positions publiées, altitude non confirmée ».

## Époque du jeu : 1950 (8 déc. 2026)
Par défaut le jeu montre l'île en 1950 (`?epoque=1850` pour l'ancienne version, `?epoque=2026` pour aujourd'hui).
- **Pourquoi 1950** : département depuis 1946 ; environ 250 000 habitants (INSEE/Population Pyramid : 249 214 en 1950, 289 135 en 1954) ; route de ceinture complète ; route de Cilaos ouverte en décembre 1931 (route carrossable, Région Réunion) ; petit train sur toute la ligne Saint-Benoît à Saint-Pierre (branche sud fermée en 1956, branche nord en 1963, Archives départementales) ; pas encore de route du Littoral (inaugurée le 1er juin 1963, choix du tracé en 1954-1955) ; cases en bois, paille et tôle.
- **Ce qui est posé** : kaz créoles par bourgs (444 maisons) ; routes : ceinture, Montagne entre Saint-Paul et Saint-Denis, route des Plaines (Saint-Pierre, Le Tampon, Plaine-des-Cafres, Plaine-des-Palmistes, Saint-Benoît), route de Cilaos, route de Salazie jusqu'à Hell-Bourg ; voie ferrée en bande sombre entre la route et la mer ; huit usines à sucre qui fument (Bois-Rouge, Beaufonds, Savanna, Vue-Belle, Stella, Le Gol, Grands-Bois, Pierrefonds, selon les communes) ; champs de canne.
- **Limites** : aucune carte d'archive numérisée. Les maisons, les routes et les usines suivent les bourgs et les communes du jeu, donc leurs positions sont approximatives (pas de cadastre). La liste des usines vers 1950 est celle des usines citées dans les sources consultées, sans garantie qu'elles fonctionnaient toutes cette année-là. Les noms de sites du jeu (aéroport, Le Port) restent ceux d'aujourd'hui.

## Flore en 3D à base du nombre d'or (8 déc. 2026)
Les 100 plantes qui n'avaient qu'un billboard reçoivent un volume 3D généré en JavaScript (`flore-phi.js`), en plus des 16 modèles Blender déjà là.
- **Règles tirées de φ = 1,618** : tronc = 1/φ² de la hauteur, rayon du houppier = hauteur du houppier / φ, branches réduites de 1/φ à chaque niveau, feuilles, pétales et fleurons posés à l'angle d'or (137,508°), nombres de feuilles et de pétales pris dans la suite de Fibonacci (5, 8, 13, 21, 34).
- **13 familles** : arbre, conifère, palmier (pinné ou en éventail), fougère arborescente, bananier, touffe, bambou, buisson, plante à rosette et hampe, rampante, liane, ananas, orchidée. Une fiche par espèce (`FICHES`) donne couleurs, largeur du houppier, fleurs et fruits.
- **Branchement** : `arbres3d.js` crée une instance par espèce autour de l'oiseau, `flore.js` masque le billboard correspondant (le tableau `uNear` suit le nombre d'espèces). `?phi=0` coupe tout et rend les billboards.
- **Contrôle** : `galerie-phi.html?p=0..4` montre les plantes côte à côte ; 100 espèces générées, 0 erreur de géométrie, 110 838 triangles au total, 4 964 au maximum pour une espèce.
- **Limites** : formes simplifiées (faible nombre de faces) faites d'après la morphologie connue de chaque espèce, sans image de référence par espèce ; couleurs à affiner ; mesuré dans Chromium en rendu logiciel seulement, non testé sur iPhone ni iPad. La faune (21 animaux) reste en billboards.

## Époque 1970 (8 déc. 2026, en option : `?epoque=1970`)
Le jeu revient à 1950 par défaut, à l'époque du petit train (9 déc. 2026). `?epoque=1850` et `?epoque=2026` restent disponibles.
- **Population** : environ 450 000 habitants ; recensements de 1967 (416 525) et de 1974 (476 675). Les sources se contredisent (392 900 en 1967 pour une autre, 469 087 en 1970 pour populationpyramid) : le jeu ne garde que l'ordre de grandeur.
- **Ce qui change depuis 1950** : 1,6 fois plus de maisons autour des mêmes bourgs, routes goudronnées plus larges et plus sombres, plus de petit train (voie ferrée retirée), route du Littoral en service depuis 1963, aéroport de Gillot ouvert aux avions à réaction.
- **Limites** : la liste des 8 usines à sucre est celle de 1950, sans vérification année par année pour 1970 (seul fait vérifié : Beaufonds a fermé en 1996, donc tournait encore) ; positions des maisons et des routes approximatives, aucune carte d'archive numérisée ; non testé sur iPhone ni iPad.

## Arbres fabriqués par Plantes 3D du Directeur d'effets (11 déc. 2026)
Filao, badamier, bananier, eucalyptus, jacquier et bambou sont maintenant dessinés par `KwFX_FLORE3D` (`lib/commun/kwelafe-fx-flore3d.js`) comme le manguier ou le mapou, à la place des plantes générées de `flore-phi.js` : branchement dans `SPECS` de `arbres3d.js`, `?flore3d=0` pour revenir en arrière. Eucalyptus, jacquier et bambou sont de nouvelles espèces du module (copie de ce jeu ; la copie du Studio n'est pas touchée) ; filao et bambou ont reçu des feuilles plus sombres. Les trois tailles ont été vérifiées sur une page de test et en jeu (aucune erreur de shader ni de script). Reste à faire : les mêmes pour nèfles, tan rouge, benjoin, avocatier, papayer. Non testé sur iPhone/iPad.
