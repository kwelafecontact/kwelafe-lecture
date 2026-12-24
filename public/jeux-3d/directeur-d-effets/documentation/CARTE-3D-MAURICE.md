# Carte 3D de l'île Maurice (23 décembre 2026)

Outil de visite, **pas un jeu** : ni niveaux, ni score. Page `jeux/carte-3d-maurice/index.html`, reprise de la carte de La Réunion (`jeux/carte-3d-reunion/`, non modifiée). Three.js du Studio, `KwFX_PAYSAGES` pour le relief, l'ombre des montagnes, la mer, le ciel, la brume et les cascades ; le shader du sol est dans `rendu-maurice.js`, car celui du module décrit La Réunion. Aucun moteur ni module modifié, aucune requête hors du Studio.

## Sources, toutes libres et utilisables dans un produit vendu, avec leurs crédits

| Donnée | Source | Droit | Adresse |
|---|---|---|---|
| Relief, un point tous les 30 m | Copernicus WorldDEM-30 | licence gratuite qui permet d'adapter et de diffuser, mention obligatoire ; elle ne parle pas nommément de la vente | `copernicus-dem-30m.s3.amazonaws.com`, tuiles S21 et S20, E057 |
| Couleurs du sol et du lagon, 10 m | ESA WorldCover, composite Sentinel-2 2021 | CC BY 4.0 (écrit dans le fichier) | `esa-worldcover-s2.s3.eu-central-1.amazonaws.com/rgbnir/2021/` |
| Arbres | ESA WorldCover 2021 | CC BY 4.0 | `esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/` |
| Côte, routes, métro, rivières, noms, ouvrages, limites | OpenStreetMap | ODbL | `download.openstreetmap.fr/extracts/africa/mauritius-latest.osm.pbf` |
| Contour de 437 288 bâtiments | Overture Maps, version de décembre 2026 (OpenStreetMap, Microsoft, Google Open Buildings) | ODbL | `overturemaps download --bbox=57.25,-20.56,57.85,-19.78 -t building -f geoparquet` |
| Hauteur des bâtiments, 2023 | Google Open Buildings 2.5D Temporal | CC BY 4.0 | `storage.googleapis.com/open-buildings-temporal-data/v1/`, manifestes 21 et 23, EPSG 32740 |
| Place et hauteur des arbres, 1 m | canopée version 2, Meta et World Resources Institute | CC BY 4.0 | `dataforgood-fb-data.s3.amazonaws.com/forests/v2/global/dinov3_global_chm_v2_ml3/chm/3010322*.tif` |
| Rues détaillées, 660 km² de champs de canne, thé, quartiers, plages, parkings | OpenStreetMap | ODbL | le même extrait |
| Population des districts (2021) | Statistics Mauritius | CC BY-SA 4.0 | `data.govmu.org` |

Les mentions sont dans la page (« Données et crédits »). Ne pas les retirer. L'ODbL demande de proposer sous la même licence une base de données tirée d'OpenStreetMap si on la diffuse : ce sont `roads.json`, `rivers.json`, `infra.json`, `lieux.json`, `districts.json` et les carrés de `ville/`.

**Pas utilisé, faute d'autorisation claire :** le relief laser à 1 m de la Land Drainage Authority (`lda.govmu.org`, téléchargement public mais aucune licence écrite) et l'Allen Coral Atlas (sa FAQ dit CC BY 4.0, ses conditions générales réservent le site à un usage non commercial).

## Refaire ou améliorer les données
`python3 outils/carte-maurice/fabriquer.py <dossier-des-sources>`. Le jour où le relief laser est autorisé : `--relief MNT_2021.tif`, rien d'autre ne change (augmenter alors `HL` et `HH`).
Cadre : 60 km sur 80 km, UTM 40 sud, coin nord-ouest 528000, 7806000, pour garder le Coin de Mire, l'île Plate et l'île Ronde.

## La ville : bâtiments, rues, arbres et promenade (23 décembre 2026)
Demande de KWélafé : « comme pour Papang, l'île d'aujourd'hui », les bâtiments et les rues. Toute l'île est couverte, pas une seule ville.
- `python3 outils/carte-maurice/ville.py <dossier-des-sources> [i_j ...]` (environ quatre minutes) écrit `ville/<i>_<j>.png` : 111 fichiers, 26 Mo, un par carré de 5 km, chacun découpé en cent dalles de 500 m. Le format est décrit en tête du script.
- `ville.js` construit autour de l'endroit regardé : boîtes simples jusqu'à 9,5 km, vraies constructions à moins de 1,8 km (0,9 sur téléphone), rues à 1 km, arbres à 1,7 km, cannes à 200 m. Une construction lourde par image au plus. Rien ne se charge tant qu'on regarde l'île entière.
- `marche.js` : bouton « Marcher ici » dès qu'on est à moins de 1,6 km du sol, on glisse le doigt pour avancer ; le nom de la rue s'affiche. Personnage de Papang, non modifié. `circulation.js` et `flore.js` sont des copies adaptées de celles de Papang : à Maurice **on roule à gauche**.
- Repris de Papang : dessin des façades et des rues, voiture, car, lampadaire (`modeles-rue.json`, Blender), quarante plantes du labo. Papang n'est pas modifié ; `flore/` et `lib/humain.js` sont des copies identiques des siens, à recopier s'ils changent (le paquet du Directeur ne suit pas les fichiers d'un autre jeu).
- Réglages : « Descendre dans une ville », cases « Bâtiments et rues » et « Arbres ». `?ville=0` rend la carte d'avant.

**Relevé** : place, contour et hauteur des bâtiments, tracé, nom et sens des rues, place et hauteur des arbres (un par maille de 10 m), champs de canne et de thé, plages, parkings.
**Imaginé, dit à l'écran** : couleur et dessin des façades, balcons, pente des toits, espèce des arbres, plantes de cour, voitures, trottoirs et lampadaires là où OpenStreetMap ne les note pas, hauteur de la canne.

**Hauteurs.** Le relevé de 2023 a une finesse réelle de 4 m. Comparé à 3 636 bâtiments dont OpenStreetMap donne les étages, il était trop haut sur les maisons basses et sur les tours : une courbe le corrige (`CAL`). Écart moyen après correction, sur ces mêmes bâtiments, donc pas un contrôle à l'aveugle : 1,8 m sous 4 m, 2,5 m de 4 à 7 m, 3,4 m de 7 à 12 m, 5,7 m de 12 à 25 m, 10 m au-delà. Une maison d'un étage peut donc en montrer deux. Quand OpenStreetMap donne la hauteur ou les étages, c'est lui qui compte.

Règles : une rue ne passe pas sous une maison, sa largeur tient entre les murs relevés ; le sol affiché reste celui de la carte (maille de 78 m), tout se pose dessus avec la même fonction ; juger une hauteur sur un groupe de maisons, pas sur une seule. Test : `tests/carte-3d-maurice-ville-browser.py` (captures dans `tests/captures-maurice/`).

### Les monuments de Port-Louis (23 décembre 2026)
Citadelle (Fort Adélaïde), cathédrale Saint-Louis et Marché central, modelés dans Blender 5.3 : `python3 outils/carte-maurice/monuments.py <dossier>` puis `ranger_monuments.py <dossier>` (`monuments.png`, 2,6 Mo avec les cinq monuments, `.blend` gardés). `monuments.js` les pose, retire les bâtiments simples de leur place, tient les murs et les paliers où l'on marche. Menu « Descendre dans une ville… », groupe « Monuments ».
- **Relevé** : le plan (OpenStreetMap, ramené à ses axes). **D'après photos** (`outils/carte-maurice/monuments-references.json`, regardées et jamais copiées) : façades, arcs, horloges, pilastres, casemates, porte « VR », grilles au chiffre de Victoria, persiennes vertes.
- **Repère ou simplifié** : hauteurs (photo de face mise à l'échelle du plan : tours de la cathédrale à 17 m), galeries et canons de la Citadelle, côtés et chevet de la cathédrale, halles du marché toutes du même dessin et sans marchandises, halle des fruits et légumes sans son étage refait en 2004, rampe de la Citadelle (le terrain de la carte est trop bas à cet endroit).
- Règles : assembler les pièces à la main dans Blender et ne créer qu'un objet (une seconde au lieu de dix minutes avec un opérateur par pièce) ; le nom d'une matière dit au moteur quoi dessiner (`f_`, `b_`, `l_`, `t_`, `d_`, `o_`) ; changer un mur dans `monuments.py` et dans `MONU` ensemble ; vérifier le lieu d'une photo (une « Citadelle de Port-Louis » de Wikimedia Commons est en Bretagne). Test : `tests/carte-3d-maurice-monuments-browser.py`.

**Théâtre de Port-Louis et mosquée Jummah** (même jour, `monuments.py <dossier> theatre mosquee`).
- Relevé : corps du théâtre (14,7 m sur 43) et porche (15,2 m) sur le plan OpenStreetMap ; pâté de maisons de la mosquée (61 m sur 48,7) d'après l'axe de ses quatre rues ; direction de la salle de prière ; place du grand arbre d'après la canopée à 1 m.
- D'après photos : façade du théâtre (colonnes de basalte, balcon à balustres et statues, volets rouges, fronton, œils-de-bœuf), ses ailes à arcades, la place et son réverbère ; portail de la mosquée (arc festonné, porte sculptée, horloge, croissant, dôme vert), maisons à galerie de la rue Royale, arcade de la rue Mosquée Jummah, cour en zigzag et son badamier.
- Estimé ou imaginé : toutes les hauteurs ; longueur de chaque morceau de façade de la mosquée ; ses côtés rue de la Reine et rue Joseph Rivière, les toits et le dos du théâtre, sans photo. Les marches devant le porche du théâtre rattrapent la pente du terrain de la carte, elles ne sont pas sur les photos. Le théâtre est montré comme sur des photos de 2010 à 2015 : il était en travaux ensuite, son aspect d'aujourd'hui n'a pas été vérifié.
- On marche sous le porche du théâtre et dans la cour de la mosquée ; la salle de prière n'est pas montrée et reste fermée, par respect. Matière `s_` : enduit peint. Option `coule` d'un monument : la pièce `libre` suit le terrain.

**Hippodrome du Champ de Mars** (même jour, `monuments.py <dossier> hippodrome`), avec le tombeau de Malartic et la statue d'Édouard VII.
- **Relevé** : l'anneau de gravier (OpenStreetMap), la place des tribunes, du tombeau et de la statue. La lice calculée fait environ 1 292 m, pour 1 298 m publiés. **D'après photos** : piste d'herbe, lices blanches, poteau d'arrivée au fer à cheval, abris verts, tribunes. **Estimé** : hauteurs (tombeau 15 m), nombre de rangs, places du parking. Les tribunes récentes gardent une forme simple ; aucune enseigne ni marque.
- On entre par les ouvertures des lices, on monte sur les gradins ; lices, murets et grilles arrêtent le marcheur. Ni chevaux ni course.
- Dans `MONU` : `cloture` (hauteur donnée au marcheur, 2 m au moins, sinon il passe au travers), `gradins`, `ancres` (pièce gardée de niveau sur un terrain en pente), `voie` (route de la carte retirée sous la piste), `bati` (bâtiments retirés, arbres gardés). Matières `h_` herbe, `g_` gravier, `p_` peinture au sol : dessinées devant le terrain, sinon elles disparaissent de loin.

**Tour de la Banque de Maurice : pas copiée.** L'île Maurice n'a pas de liberté de panorama pour un usage commercial (page de Wikimedia Commons sur Maurice) et la tour date de 2006. Elle reste un volume simple à la bonne hauteur (98 m au toit). Règle : avant de modeler un bâtiment récent, vérifier la liberté de panorama du pays. Ceci n'est pas un avis juridique.

Pas fait : autres monuments, chevaux sur la piste, murs et clôtures, fils électriques, ponts vus de près, voitures sur les ponts.

## Limites
- Relief à 30 m, affiché avec une maille de 78 m : les pointes très fines (Pieter Both et son rocher) sont arrondies. C'est un relief de surface, qui compte un peu les arbres et les bâtiments. Sommet mesuré : 819 m, contre 828 m connus.
- L'image du sol fait 20 m par point : de près, la page dessine l'herbe, la terre ou le béton d'après l'occupation du sol relevée, pas d'après une photo. Une partie des contours vient d'un relevé automatique sur satellite : quelques maisons manquent, d'autres sont réunies. Les ponts ont une hauteur estimée, le métro est posé sur le sol même là où il passe en viaduc.
- Quelques noms communs anglais sont traduits (« Mount » en « Mont », « Reservoir » en « Réservoir ») ; les noms propres ne le sont pas.
- Le soleil est celui de La Réunion décalé de 8 minutes. Voitures, avions, bateaux, baleines et paille-en-queue sont simulés et agrandis.
- Non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad.

Test : `tests/carte-3d-maurice-browser.py`.

## Les rues des villes, avec le labo de voirie (23 décembre 2026)
Demande de KWélafé : chercher des images des villes et faire venir le labo « Voirie péi » pour les routes, les trottoirs et les façades.
Module `jeux/carte-3d-maurice/rue.js`, pièces `rue.glb` faites dans Blender (`outils/carte-maurice/rue.py`, `blend/rue.blend` gardé), matières `rue-matieres.jpg` : enrobé, pavage et dalle du labo de voirie, réduits. `?rues=0` rend les rues d'avant.

| Quoi | D'où cela vient | Confiance |
|---|---|---|
| Tracé, classe et largeur des rues, contour et hauteur des bâtiments, tracé du métro | OpenStreetMap et Overture, déjà dans la carte | relevé |
| Forme des portes persiennes, balcons et consoles de fer, claustras, bandeaux de fenêtres, rideaux métalliques, garde-corps, poteaux ; doubles lignes jaunes, damiers, places tracées, caniveaux de pierre | quatorze photos libres de Wikimedia Commons (`outils/carte-maurice/rue-references.json`), regardées et jamais copiées | C (forme vue, cotes estimées) |
| Quelle maison a quelle façade, sa couleur, la place exacte des marquages, des poteaux, des fils et des garde-corps ; trottoirs des centres serrés quand les données n'en disent rien | supposé | imaginé, l'écran le dit |

Ce n'est **pas** un relevé de voirie comme au Barachois : le labo de La Réunion s'appuie sur le laser de l'IGN et sur Panoramax, qui ne couvrent pas Maurice. Façades créoles surtout à Port-Louis, Mahébourg et Curepipe. Ni enseigne, ni marque, ni immeuble récent copié.
Le métro était dessiné partout comme un talus de 3,2 m, qui barrait la rue Saint-Jean à Quatre Bornes : de près, la voie est maintenant au ras du sol (`RU.metro`), le ruban ne sert plus que de loin. Les passages en viaduc ne sont pas distingués, la donnée gardée ne le dit pas.
Règles : une façade peinte de loin et les pièces posées de près partagent la même travée (`BAIE`), changer les deux ensemble ; une pièce prend la couleur de la façade seulement si l'alpha de ses sommets vaut 1 ; une avancée d'étage ne descend jamais sous 2,75 m, sinon la caméra du marcheur entre dedans.
Test : `tests/carte-3d-maurice-rues-browser.py`. Construction d'une dalle très dense : 45 ms sur cette machine, pas mesurée sur tablette. Pas fait : murs et portails des maisons, ponts de près, enseignes, maisons de bois à varangue. Le marcheur traverse les garde-corps.

## Une vraie rue, murs, varangues et ponts (24 décembre 2026)
Demande de KWélafé : le personnage ne montait pas sur les trottoirs, des arbres touchaient des bâtiments, et il voulait murs et portails, maisons de bois à varangue, garde-corps qui arrêtent, ponts vus de près, puis une ville reproduite d'après des photos.

- **Trottoirs.** Défaut réel : la pente était jugée sur l'avance d'une seule image, donc à 90 ou 120 images par seconde une bordure de 14 cm passait pour un mur. `lib/humain.js` a une option `marche` (0 par défaut, rien ne change alors) qui juge la pente sur un pas de 35 cm. Mesuré : 60 essais sur 60 à 30, 60, 90 et 120 images par seconde, à Port-Louis, Quatre Bornes et Curepipe. Papang et Mayotte ont le même module, l'option n'y est pas activée.
- **Arbres.** `degager` (`ville.js`) resserre, écarte ou retire un arbre qui touche un mur, une chaussée, une varangue ou un lit de rivière. Trois villes mesurées, 147 654 arbres et plantes : aucun contact restant (avant : 29 troncs dans un mur, 3 sur une chaussée, 7 295 cimes dans une façade).
- **Ce qui arrête le marcheur** (`clotures.js`, `creerObstacles`) : murs, portails, garde-corps, barrières du métro, parapets, poteaux et mâts. Mesuré à 30 et 120 images par seconde : aucun passage à travers.
- **Murs et portails** (`clotures.js`) : enduit, parpaing, basalte ou claustra, un vantail reste ouvert. **Imaginés** : OpenStreetMap n'a que 186 murs pour l'île.
- **Maisons de bois à varangue** (façade 13) : de 5 à 16 % des petites maisons basses qui ont de la place côté rue. **Imaginées**, forme d'après photos.
- **Ponts** (`ponts.js`, données `ponts.json` par `outils/carte-maurice/ponts.py`) : 650 ponts au niveau du sol, dont 429 sur un cours d'eau ; la rue, la circulation et le marcheur traversent, l'eau coule dessous. Place, longueur, voies : relevées. Forme, parapet, profondeur du lit : supposés. Un seul lit est creusé à la fois, autour du marcheur, parce que le relief n'a qu'un point tous les 30 m. **Pas faits de près** : les 128 ponts au-dessus d'une route ou du métro, faute de remblais dans le relief, et les viaducs sur un vrai creux ; ils gardent leur forme de loin.
- **Saint Jean Road, Quatre Bornes** (`releve.js`, `rues-relevees.json`) : 54 bâtiments relevés à l'œil sur 1,1 km, avec étages, couleurs, genre de fenêtres et de rez-de-chaussée, auvents, onze murs, barrières vertes et bacs, mâts, station. Ce n'est pas un relevé au mètre : les travées sont régulières, la place des mâts et des bacs est approchée, le viaduc au-delà du rond-point n'est pas fait. Ni enseigne, ni marque, ni la fresque du mur ; les tours récentes restent des volumes simples.
- **Licence** : ces photos (groupegds, Panoramax) sont en CC BY-SA 4.0, qui permet la vente mais demande le partage à l'identique. Aucune image copiée, aucune mesure prise dessus ; le fichier du relevé est lui-même en CC BY-SA 4.0, le reste du jeu n'est pas concerné. Ce n'est pas un avis juridique.
- **Pour une autre rue** : photos libres situées trouvées seulement pour Quatre Bornes et le front de mer de Mahébourg (546 photos, dont 217 en Licence Ouverte). Rien sur Panoramax pour Port-Louis ni Curepipe.

Test : `tests/carte-3d-maurice-rues-browser.py`. Mesuré dans Chromium (rendu logiciel) seulement, fluidité non mesurée, non testé sur iPhone/iPad.
