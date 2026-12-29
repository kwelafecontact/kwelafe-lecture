# KwFX Véhicules : le parc de La Réunion au nombre d'or (23 décembre 2026)

Demande de KWélafé : un labo qui part de vrais modèles de voitures, les remanie avec le nombre d'or pour avoir des modèles à nous et éviter tout plagiat, et qui sert ensuite à remplir les cartes de véhicules : citadine, camion, poids lourd, fourgon, police, ambulance, secours.

Deuxième demande, le même jour : des 4 × 4, des voitures de sport, des berlines haut de gamme et des motos ; des portières qui s'ouvrent, un conducteur avec ou sans passagers ; prendre n'importe quel véhicule, ses occupants descendent et s'enfuient ; une conduite poussée.

Troisième demande, le même jour : des véhicules plus beaux, avec des courbes, des feux et un dessin de grands créateurs ; et deux véhicules d'autrefois, le car courant d'air et la charrette à bœufs.

Quatrième demande, le 24 décembre 2026 : cinq véhicules typiques de l'île, le Ti train et ses voitures, l'autorail, le pick-up bâché, le tracteur de cannes et la barque de pêche.

- Modules, dans `jeux/paille-en-queue/lib/commun/`, options du Cœur : `kwelafe-fx-vehicules.js` (`KwFX_VEHICULES` 1.7, le parc et la circulation), `kwelafe-fx-conduite.js` (`KwFX_CONDUITE` 1.3, conduire), `kwelafe-fx-occupants.js` (`KwFX_OCCUPANTS` 1.2, les gens).
- Labo : `jeux/vehicules-labo/` (outil, pas un jeu : ni score, ni minuteur, ni voix), section « Véhicules péi » du Directeur d'effets.
- Modèles : `outils/vehicules-blender/` (Python et Blender, `.blend` gardés), vingt et un `.glb` dans `jeux/vehicules-labo/modeles/`.
- Cotes : `jeux/vehicules-labo/cotes.js`, fabriqué par `outils/vehicules-blender/cotes.py`.

## Le parc (les engins du lot 5 et les services de l'île ont leur partie plus bas)

| Famille | Véhicules |
|---|---|
| Voitures | Tek-Tek (citadine), Salangane (berline compacte), Rampar (SUV), Tang (pick-up), taxi |
| Sport | Papang (coupé), Fournaise (supersportive, portes en élytres), Bélouve (grande berline), Mascarin (limousine) |
| Tout-terrain | Takamaka (4 × 4 court), Maïdo (4 × 4 long) |
| Motos | Moustik (roadster), Zirondel (sportive), Kabri (trail) |
| Utilitaires | Bertel (fourgonnette), Goni (fourgon), kamion bar |
| Camions et car | Karyol (porteur), Galé (benne), Gro Karyol (semi-remorque), Kashalo (cachalot, camion de cannes), kar péi |
| Lontan | Payanké (car courant d'air), Bashé (pick-up bâché des années 60), Sarèt bèf (charrette à bœufs) |
| Rail | Ti train (locomotive à vapeur), Kaz roulant (voiture de voyageurs), Vagon kann (wagon de cannes), Otoray péi (autorail) |
| Campagne de cannes | Traktèr (tracteur), Traktèr kann (tracteur et sa remorque chargée) |
| Mer | Kano (barque de pêche) |
| Police et secours | voiture et fourgon de police, ambulance, médecin, secours aux victimes, pick-up des pompiers, fourgon-pompe, camion de feux de forêts |

Les noms sont inventés. Graphie créole à relire.

## D'où on part, ce qu'on refait

1. **La taille, d'après les vrais.** Longueur, largeur, hauteur et empattement de 2 709 véhicules relevés dans Wikidata (CC0) donnent la fourchette de chaque famille. Rien d'autre n'est pris : ni dessin, ni photo, ni plan de constructeur.
2. **La forme, à nous.** Chaque carrosserie est une surface écrite par le calcul (`champ.py`), découpée le long des lignes des vitres, des portes et des feux, puis montée dans Blender. Aucun contour n'est suivi sur une vraie voiture.
3. **Les coupes d'or.** Longueur = empattement × φ. Roue = largeur ÷ φ² (3 cm de plus pour le pick-up et le tracteur, 13 % de plus pour le camion de feux de forêts). Pied du pare-brise = hauteur ÷ φ. Montant central = empattement ÷ φ depuis l'essieu avant. Caisse du porteur = hauteur × φ². Essieux de la remorque = longueur derrière le pivot ÷ φ. Porte-à-faux du kar = longueur ÷ φ³. Le labo montre la règle, la valeur et l'écart (au plus 3 %, sur le pare-brise du pick-up).

## Le dessin (lot 3)

`style.py` est l'atelier de style : les feux, les calandres et les lignes de caisse ne sont plus posés sur la carrosserie, ils sont taillés dedans.

- **La carrosserie** : épaules, hanches et creux de flanc sont des traits tendus sur la surface (`pli`, `creux`), donc la lumière les suit. Montants, bas de caisse, lames avant et arrière, prises d'air en nid d'abeille, sorties d'échappement dans la peau.
- **Les feux** : une cuvette, des lentilles, un guide de lumière, des modules rouges, puis un cristal par-dessus. Chaque famille a sa signature, inventée : la « plume » du paille-en-queue revient d'un modèle à l'autre.
- **Les roues** : dix jantes taillées dans la masse, disques percés, étriers, écrous, pneus avec leurs flancs ; roues de poids lourd à dix trous ; roues de moto à branches en Y.
- **Les matières** : cristal, cristal rouge, lentille et carbone en plus ; la peinture a ses paillettes sous le vernis et fonce quand la surface fuit.
- **Les motos** : réservoir, carénage, écopes, sabot et garde-boue sont des surfaces tendues entre des lignes de points (`nappes.py`), avec un bord ourlé et une arête vive quand on la demande. Une peau mince ne se découpe pas dans un volume : ses bords sortaient en dents de scie.
- **Le labo** : bouton « Studio photo » (grandes boîtes à lumière, sol qui reflète) pour regarder une ligne sans le paysage.
- Aucun de ces dessins n'a été comparé aux dessins déposés : voir plus bas.

## Le car courant d'air et la charrette à bœufs

- **Payanké**, le car courant d'air : long capot, ailes séparées qui coulent dans le marchepied, flancs ouverts, bâches roulées, bancs de bois et de moleskine, casquette au nom du car, galerie chargée de sacs de goni, de malles et de paniers de vacoa, échelle et roue de secours derrière. Ces cars portaient un nom : celui-ci est inventé, ce n'est celui d'aucun vrai car. La frise de losanges est un clin d'œil aux lambrequins, pas un relevé.
- **Sarèt bèf**, la charrette : caisse de tôle sur deux roues à pneus, ranchers de bois, un seul timon, joug droit lié aux cornes, guides de corde, frein à manivelle, cannes couchées et leurs feuilles. C'est la charrette d'après les années 1940 à 1960 ; avant, elle était en bois avec des roues cerclées de fer.
- **Les deux bœufs** sont le bœuf moka du labo de la basse-cour, pas une copie : `boeufs.cjs` relève sa peau à seize moments d'une foulée calculée, `boeufs.py` la range (`attelage.glb`), le module la relit dans une image. Les pattes avancent d'après le chemin fait : pas de pied qui glisse en ligne droite. Le second bœuf a la robe plus foncée et marche en décalé.
- **Conduire** : la charrette n'a ni moteur ni pneu qui glisse. Les bœufs marchent à 4 km/h environ, partent doucement, ralentissent dans la montée, tournent autour de l'essieu. Le klaxon est leur voix (bruitage de la vache du labo de la basse-cour).
- **Circulation** : « La route lontan », les cars d'un côté, les charrettes de l'autre. Aucune charrette dans le trafic d'aujourd'hui.
- **Repères** : aucune cote publiée n'a été trouvée. Toutes les tailles, la puissance du car (66 kW), la charge et la vitesse sont des repères, d'après des photos anciennes et des charrettes encore en service. À faire relire par un ancien charretier ou une association.

## Le Ti train, le bâché, le tracteur et la barque (lot 4)

- **Ti train** : locomotive à trois essieux, 6,20 m de tampon à tampon, 2,05 m de large, 15 tonnes en ordre de marche, sur voie d'un mètre. Ces chiffres sont ceux de la vraie n° 8 (Schneider, 1878), conservée à la Grande Chaloupe et classée monument historique. Roues, empattement, hauteurs et couleurs sont des repères d'après des photos. La plaque « TI TRAIN » et le « 974 » sont inventés.
- **Kaz roulant et Vagon kann** : la voiture de voyageurs et le wagon de cannes sont des dessins de Kwélafé. Le vrai chemin de fer a compté 29 locomotives, 67 voitures et 676 wagons à deux essieux ; aucune cote de voiture n'a été trouvée.
- **Otoray péi** : 13,44 × 2,40 × 2,76 m, 150 chevaux, 55 km/h, la taille des petits autorails à voie métrique venus prendre la place de la vapeur. La caisse est à nous.
- **Bashé** : la taille d'une berline des années 60 (Wikidata), une cabine, une benne, des arceaux et une bâche. Il part d'un usage bien réel, le transport sous bâche, et d'aucun modèle précis.
- **Traktèr** et sa remorque : 90 chevaux, tailles relevées sur des fiches de tracteurs de cette puissance ; remorque de 10 tonnes de charge. Il ne sort en convoi que de juillet à décembre.
- **Kano** : barque de bois de 5,50 m, moteur hors-bord de 15 chevaux, d'après les relevés de l'Ifremer sur la petite pêche de l'île. Forme et couleurs en repères, à faire relire par un pêcheur.
- **Le nombre d'or, honnêtement** : la voie commande la locomotive, le champ commande le tracteur et la mer commande la barque. Le labo le dit et explique d'où viennent les tailles, au lieu d'inventer une coupe d'or. Voitures du train, autorail, remorque et bâché en ont.
- **La voie** : `KwFX_CONDUITE.voieFerree(points, { boucle })`, puis `P.rails(voie, { talus })` pour le ballast, les traverses et les rails ; `P.vapeur()` pour la fumée, les purges et le jet du sifflet ; `P.sillage()` derrière la barque.
- **Conduire le train** : `KwFX_CONDUITE.train({ voie, compo, s })`. La vapeur bat quatre fois par tour de roue, la pression baisse si l'on tire trop fort, il faut 82 m pour s'arrêter depuis 42 km/h. L'aide lève le pied dans les courbes. Le jeu regarde devant : quelqu'un sur la voie, le train s'arrête seul.
- **Conduire la barque** : `KwFX_CONDUITE.bateau({ id: 'kano', monde: { eau: { y, fond }, sol } })`. Elle se cabre puis déjauge, 10,8 nœuds au plus, s'échoue doucement sur le sable. On ne descend qu'au ponton ou au bord.
- **Pas de phares** aux voitures, aux wagons, à la charrette ni à la barque : le module leur en dessinait la lumière par terre, la nuit (corrigé).
- `v.bord` (1 à gauche, -1 à droite) impose le côté où l'on monte et descend : le quai, le ponton.

## Le plagiat : ce qui est vrai et ce qui ne l'est pas

- Les **tailles** ne prouvent rien : dans une même famille, tout le monde a presque les mêmes. Notre berline compacte est à 0,3 % d'un vrai modèle par ses quatre cotes, le coupé et la grande berline à 1 %. Le labo l'affiche.
- La **forme** est originale par la façon dont elle est faite, mais **personne ne l'a comparée avec les dessins déposés par les constructeurs**, et ceci n'est pas un avis juridique. Avant de vendre un jeu : `python3 outils/vehicules-blender/cotes.py --proches` donne les vrais modèles les plus proches de chaque véhicule, à regarder côte à côte.
- Les noms des vrais modèles restent dans `outils/`. Le jeu et le labo n'en citent aucun (un test le contrôle).
- Les livrées sont inventées : pas de blason officiel, pas de croix rouge (emblème protégé par les conventions de Genève), des mots seulement (POLICE, POMPIERS, AMBULANCE, MÉDECIN, TAXI). Les plaques sont vides.

## Le module

```js
// cotes.js puis kwelafe-fx-vehicules.js
const K = KwFX_VEHICULES, M = await K.charger({ THREE, GLTFLoader, base: '../vehicules-labo/modeles/' });
const P = K.creer({ THREE, scene, modeles: M, qualite: 1 });

// un véhicule garé
P.ajouter('fourgonnette', { x: 12, y: 0, z: 4, cap: 1.57, couleur: 'lagon', forme: K.tirage('fourgonnette', 3) });

// une rue pleine
const route = K.voie(points, true), C = K.circulation({ vitesse: 14 });   // points [x, y, z] ou [x, z], true = boucle
C.remplir(route, K.tirer('ville', 20, { mois: 9 })).forEach(P.lier);

// à chaque image
C.pas(dt); P.maj(dt, camera); renderer.render(scene, camera);
```

- `K.tirer(lieu, n, { mois, graine })` : `ville`, `littoral`, `hauts`, `cannes`, `chantier`, `port`, `urgence`. Le cachalot ne sort que de juillet à décembre.
- `K.tirage(id, i)` : une variante par numéro (suite du nombre d'or, jamais `Math.random`), toujours ramenée aux coupes d'or. `K.accorder`, `K.coupes`, `K.note`, `K.cotes`, `K.categorie`, `K.proche`.
- Une voiture : `v.phares`, `v.frein`, `v.cligno` (1 gauche, -1 droite, 2 détresse), `v.gyro`, `v.poussiere`, `v.braquage`, `v.tours`, `v.peindre('letchi')`, `v.remanier({ empattement: .1 })`.
- `P.regler({ nuit, mouille, poussiere, phares: 'auto' })`, `P.toucher(raycaster)`, `P.etat()`, `P.liberer()`.
- Repère : avant = +Z, gauche = +X, origine au sol au milieu de l'empattement. Une unité = un mètre.
- `?vehicules=0` coupe le rendu. Coordonnées de lumière : le jeu garde les siennes, il lui faut un reflet (`scene.environment`) pour la peinture et les vitres.

**Dans une carte qui compte en kilomètres** : `K.creer({ …, echelle: .001, base: [x, y, z] })`, et les mêmes options pour `KwFX_OCCUPANTS`. Les véhicules, les gens et la conduite restent en mètres, comptés depuis `base` (en unités de la carte) ; on passe à `P.maj(dt, camera)` la caméra du jeu telle quelle. L'origine du dessin suit la caméra, sinon les pièces tremblent loin du zéro de la carte. `renderOrder` des deux groupes au-dessus de celui des rues si elles sont transparentes.

La circulation suit le modèle du conducteur intelligent (Treiber, Hennecke et Helbing, 2000) : distance de sécurité, freinage, ralentissement dans les virages, puissance limitée dans les côtes. La remorque suit son pivot. La caisse tangue sur ses ressorts, les roues restent au sol.

Trois niveaux de détail en instances : de près jusqu'à 59 000 triangles (la grande berline, habitacle compris), à distance moyenne environ 4 200 (jusqu'à 8 900), au loin moins de 560.

## Les portières et les gens (`KwFX_OCCUPANTS`)

- Dans Blender, chaque portière est une pièce à part, avec son habitacle : sièges, volant, tableau de bord, pédales. `v.portes = [avant gauche, avant droite, arrière gauche, arrière droite, car]`, de 0 à 1. La Fournaise ouvre vers le haut, le kar a ses portes côté trottoir.
- Cinq adultes modelés dans Blender (`gens.py`), seize os. Le corps est posé par ses appuis : le bassin sur le siège, les mains sur le volant ou le guidon, les pieds sur les pédales ; coudes et genoux se calculent. À pied, la longueur du pas suit la vitesse (Alexander, 1976) et le pied posé ne glisse presque pas.
- `O.remplir(v, passagers, graine)`, `O.sortir(v, { de: [x, z], calme })`, `O.monter(p, v, place, fini)`, `O.descendre(p, fini)`, `O.personne({ x, z })`, `O.marcher(p, dx, dz, vitesse, dt)`.
- **Règle** : quand on prend un véhicule, son conducteur ouvre, descend de lui-même et s'en va en courant avec ses passagers. Personne n'est tiré dehors, frappé ni blessé. `calme: true` pour les 3 à 6 ans : tout le monde s'éloigne tranquillement. Le labo écrit que c'est un jeu et qu'on ne prend jamais le véhicule de quelqu'un.

- **Corrigé le 23 décembre 2026 (1.1)** : en descendant loin du zéro de la scène, une personne se retrouvait à l'autre bout de la carte. La place se calcule maintenant avant que la matrice serve à autre chose ; `tests/vehicules-conduire-browser.cjs` mesure la distance entre le véhicule et celui qui en descend.

## La conduite (`KwFX_CONDUITE`)
- Un mur est une boîte mince `{ x, z, cap, l, L, haut, mur: true }` : on est toujours repoussé du côté où l'on est, on glisse le long sans s'accrocher aux jointures (1.1).

Calcul pur, 400 pas par seconde, testé sous Node, sans hasard : le même départ donne le même trajet.

- **Voitures et camions** : un ressort, un amortisseur et un pneu par roue. Le pneu a une seule réserve d'adhérence, à partager entre tourner et freiner ; sa courbe a la forme publiée par Bakker, Nyborg et Pacejka (1987). Moteur avec sa courbe de couple, boîte automatique, traction, propulsion ou quatre roues motrices, barre anti-roulis, appui de l'air sur les sportives, frein à main.
- **Moto** : elle penche pour tourner, se cabre si on accélère trop, plonge au freinage. Son conducteur ne tombe pas.
- **Semi et cachalot** : la remorque suit et pousse.
- **Aide** de 0 à 1 : anti-patinage, antiblocage, tenue de ligne. À 0, la propulsion part en glisse.
- **Chocs** : on s'arrête ou on pousse l'autre véhicule. Rien ne casse, personne n'est blessé.
- **Caméra** : poursuite, capot, place du conducteur (à moto on voit ses mains sur le guidon).

| Véhicule | 0 à 100 km/h | 100 à 0 km/h | Virage | Pointe |
|---|---|---|---|---|
| Tek-Tek (citadine) | 12,0 s | 39 m | 0,91 g | 175 km/h |
| Papang (coupé) | 4,5 s | 32 m | 1,04 g | 302 km/h |
| Fournaise (supersportive) | 3,3 s | 29 m | 1,15 g | 340 km/h |
| Bélouve (grande berline) | 5,1 s | 34 m | 1,00 g | 267 km/h |
| Maïdo (4 × 4 long) | 10,3 s | 40 m | 0,86 g | 171 km/h |
| Zirondel (moto sportive) | 2,6 s | 43 m | 1,19 g | 297 km/h |
| Karyol (porteur) | 36 s jusqu'à 80 | 31 m depuis 80 | 0,49 g | 98 km/h |

Ces chiffres sortent du calcul (`K.mesurer(id)`), pas d'un essai : adhérences, ressorts et freins sont des repères choisis pour tomber dans l'ordre de grandeur de vrais véhicules du même genre.

```js
const C = KwFX_CONDUITE.voiture({ id: 'coupe', monde: { sol, heurts }, x: 0, z: 0, cap: 0, aide: .7 });
C.commande.gaz = 1; C.commande.volant = .3; C.pas(dt); C.poser(vehicule);   // vehicule : un véhicule de P
const cam = KwFX_CONDUITE.camera(C), o = cam.maj(dt, 'poursuite', camera.aspect);
```

`monde.sol(x, z, o)` doit donner la hauteur **et** la pente, et c'est la même fonction que le sol dessiné, sinon les roues flottent.

## Le labo

- **Atelier** : choisir, tourner autour, voir les coupes d'or tracées sur l'image, remanier avec cinq curseurs, changer la couleur, allumer les feux. Tableau et nuage de points des vrais véhicules. « Faire les images sans fond » donne trois images (dessus, côté, trois quarts) pour une carte en 2D : appui long pour enregistrer.
- **Tout le parc**, **Piste d'essai** (un anneau de deux voies), **Barachois** (la vraie route du labo Voirie péi, 81 vraies places de parking ; le trafic est inventé).
- **Conduire** : une cour où tous les véhicules sont garés, une route de 3,4 km (bord de mer, virages, pente), une voie ferrée en boucle avec sa halte, un ponton sur le lagon (`KwFX_HOULE`), un chemin de terre de 1,4 km avec bosses et deux tremplins, de la circulation dans les deux sens, 48 personnes. On marche, on court, on touche « Monter », on conduit, on descend où l'on veut. Lieu **inventé**. Au doigt : glisser à gauche pour marcher ou tourner, à droite pour regarder, pédales à droite ; au clavier : ZQSD ou flèches, E, Espace, C ; une manette marche aussi. La nuit, les phares et les lampadaires éclairent ; sous la pluie, la route glisse.
- Tests : `?pause=1`, `?qualite=0|1|2`, `?mode=atelier|parc|piste|barachois|conduire`, `?id=`, `?heure=`, `window.KwVehiculesLabo`.

## Refaire les modèles

Le train et l'autorail : `rail.py` ; le tracteur, sa remorque, le bâché et la barque : `pei.py` (`python3 fabriquer.py rail champs bashe mer`). La halte de Papang : `KW_HALTE="BORD DE MER" python3 route.py`.

```
cd outils/vehicules-blender
python3 fabriquer.py                       # .blend dans blend/, .glb bruts dans /tmp/vehicules (KW_TMP) ; demande bpy, numpy, scikit-image, meshoptimizer
python3 fabriquer.py sport motos           # un ou plusieurs groupes seulement ; gens.py (les personnes), route.py (le mobilier), plantes.py (les plantes de la route)
cp /tmp/vehicules/*.glb <dossier> && node alleger.cjs <dossier>    # KW_NPM : @gltf-transform et meshoptimizer
NODE_PATH=<playwright> node boeufs.cjs /tmp/boeufs.json 16 .30 && python3 boeufs.py /tmp/boeufs.json    # l'attelage ; seulement si le bœuf de la basse-cour change ; ne passe pas par alleger.cjs
python3 cotes.py                           # à relancer ensuite
```

La couleur d'un sommet porte la teinte (÷ 1,6) et l'ombre des recoins ; `UV.x` porte le numéro de matière (`CODES`, même ordre dans `champ.py` et dans le module). Les teintes des livrées sont de vraies couleurs, posées sur une matière blanche.

## Limites

- Mesuré dans Chromium (rendu logiciel) seulement. Fluidité non mesurée, **non testé sur iPhone ni iPad**. Non Stable.
- Masse, puissance, parts de trafic, tailles de la remorque à cannes : repères, à faire relire. Aucun relevé assez grand pour les grands fourgons, les semi-remorques et les camions de pompiers.
- Hayons, coffres et capots fermés, pas de vélo ni de scooter, plaques vides. Pas d'enfant dans les véhicules que l'on peut prendre. Les rétroviseurs ne reflètent rien.
- Pas de dégâts ni de tonneau : la voiture se remet droite d'elle-même. Les pneus ne s'usent pas, le moteur ne cale pas.
- Les conducteurs de la circulation s'arrêtent devant une personne ou un véhicule, mais ne les contournent pas.
- Sons mesurés et pas écoutés : tous sont des bruitages ElevenLabs rangés par `outils/vehicules-sons/ranger.py` (le meuglement vient du labo de la basse-cour, ElevenLabs aussi). La hauteur du bruit du moteur suit le régime.
- Aucune taille de moto dans le relevé libre : empattement, roues et selle sont des repères.
- Le trafic ne connaît ni carrefour, ni feu, ni dépassement ; au Barachois, un véhicule qui sort de la zone revient au début.
- Ti train, tracteur et barque : charges, couleurs, frottements et vitesses en partie des repères. Pas d'aiguillage, pas de dételage, pas de chauffe à la pelle ; la barque ne pêche pas encore.
- Premier jeu branché : Papang, l'île d'aujourd'hui (`jeux/papang-aujourdhui/vehicules.js`, notice `documentation/PAPANG-AUJOURDHUI.md`).

## Place dans l'artefact du Directeur

Le Bestiaire ayant maintenant sa propre page, le labo tient entier dans l'artefact du Directeur (457 fichiers, 188,9 Mo avec lui). Il a aussi sa page seule, « Véhicules péi » (`node outils/artefact-partie.cjs vehicules <dossier>`), plus légère à ouvrir.

## Sources

- Locomotive : DAC et service de l'archéologie, archeologie.culture.gouv.fr (« Locomotive à vapeur, Schneider et Cie ») ; patrimoine-ferroviaire.fr (030 Schneider n° 8, Vapeur de la Grande Chaloupe). Parc et ligne : reunionweb.org, « Le chemin de fer de La Réunion ». Photos de Wikimedia Commons (catégorie « 030 T 8 CPR », Ckaid, Patrick Barthet) regardées, aucune copiée.
- Autorail : patrimoine-ferroviaire.fr (autorails métriques de 150 ch) ; passion-metrique.net et internationalsteam.co.uk pour ceux de l'île.
- Tracteur : fiches techniques de terre-net.fr ; remorque : techni-contact.com et agriexpo.online. Tailles seulement.
- Barque : Ifremer, archimer.ifremer.fr (doc 00000/1455, 1992, et 00042/15294) ; navigae.fr (« petites baleinières »).

- Car courant d'air : Département de La Réunion, livret « 20 ans Car Jaune » (« Les cars courant d'air, rois de la route ») ; Région Réunion sur data.gouv.fr (premier car en 1912) ; mémoire d'Eugénie Benoit, « De l'abandon du chemin de fer au tout-automobile à La Réunion : 1953-1976 », Université de La Réunion, 2020. Photos anciennes regardées, aucune copiée.
- Charrette et bœuf moka : Territoire de la Côte Ouest, panneau « Site de quarantaine des bœufs moka » ; site charretteboeufreunion.re ; Fontaine et al. 2010 (taille et poids du moka). Photos regardées, aucune copiée.
- Wikidata, tailles de véhicules, CC0 1.0 (`outils/vehicules-blender/cotes/requete.rq`, 23 décembre 2026).
- Limites de longueur et de largeur : Code de la route, articles R312-10 et R312-11.
- Fiche UGAP du camion de feux de forêts moyen (6,80 × 2,50 × 3,20 m, empattement 3,50 m).
- Treiber, Hennecke, Helbing, « Congested traffic states in empirical observations and microscopic simulations », Physical Review E 62, 2000.
- Le mot « cachalot » : note de conjoncture de la DAAF de La Réunion, janvier 2022.
- Bakker, Nyborg, Pacejka, « Tyre modelling for use in vehicle dynamics studies », SAE 870421, 1987 (forme de la courbe du pneu).
- Alexander, « Estimates of speeds of dinosaurs », Nature 261, 1976 (longueur de la foulée selon la vitesse et la hauteur de hanche).
- Plantes de la route d'essai : labo Plante 3D de Kwélafé (`outils/papang-aujourdhui/flore/`).


## Lot 5 (24 décembre 2026) : six engins de plus (KwFX_VEHICULES 1.5, KwFX_CONDUITE 1.3, KwFX_OCCUPANTS 1.2)

Demande de KWélafé : les six idées encore en attente. Modèles faits dans Blender par `outils/vehicules-blender/pionniers.py` (`blend/pionniers.blend`, `portage.blend`, `air.blend`, `cable.blend`), rangés dans `modeles/{pionniers,portage,air,cable}.glb`. Noms inventés (créole à faire relire), aucune marque, aucun logo, aucune photo copiée.

| Engin | Nom | Ce qu'il fait dans « Conduire » | Ce qui est sourcé | Ce qui est repère |
|---|---|---|---|---|
| Autocar des années 1910 | Prémié kar | roule à 30 km/h au plus | première automobile et ligne Le Port – Saint-Pierre en 1912 (historique Car Jaune, Région Réunion) | formes d'un autocar torpédo de l'époque, cotes, conduite à droite ; aucune photo du car de 1912 trouvée |
| Chaise à porteurs de Cilaos | Sèz portèr | deux porteurs marchent, 4 km/h | chaise restaurée à l'office du tourisme de Cilaos, tamarin et goni ; usage jusqu'aux années 1960 ; relais (detakcilaos.wordpress.com) | cotes ; deux porteurs montrés alors qu'ils se relayaient à une douzaine |
| Fauteuil de sentier à une roue | Fotèy ronn | deux accompagnateurs, 4 km/h | 2,40 × 0,64 × 1,40 m, roue de 20 pouces, frein à disque (documentation wal.autonomia.org) | couleurs, dessin du cadre |
| Hélicoptère de montagne | Timize | monte, avance, pivote, se pose | classe AS350 : rotor 10,69 m, fuselage 10,93 m, hauteur 3,14 m ; ravitaillement de Mafate | livrée inventée ; vol simplifié, ce n'est pas un simulateur ; pas d'élingue |
| Cabine de téléphérique | Niaz | suit une boucle de câble avec pylônes, 5 m/s | téléphérique de Saint-Denis : cabines de 10 places, 5 m/s (POMA) | forme, ligne imaginée dans le labo |
| Triporteur de sorbets | Sorbé koko | roule à la pédale, cloche | aucune source réunionnaise trouvée | tout : forme, cotes, sorbetière de bois à glace et sel |

Règles de ces engins : un passager d'hélicoptère ne descend qu'une fois posé, de cabine qu'à la gare ; un porteur est une personne du labo qui marche au pas de l'engin. Ils sont marqués `atelier: 1` et **ne roulent pas dans Papang, l'île d'aujourd'hui** (`ranger_vehicules.cjs` écarte leurs modèles). Sons `sons/helico.mp3` et `sons/cloche.mp3` repris de la sonothèque du Directeur, non écoutés. Pas fait : élingue de l'hélicoptère, jambes qui pédalent sur le triporteur, vraie ligne de téléphérique, comparaison aux dessins déposés avant une vente. Non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone/iPad.

## Version 1.6 : le bœuf moka et la charrette détaillés (24 décembre 2026)

Le bœuf de la charrette n'est plus la version allégée de celui de la basse-cour. `outils/vehicules-blender/boeufs.py` le modèle dans Blender (`blend/boeuf-moka-hd.blend`) sur le même gabarit et le même squelette : environ 56 000 triangles de près (7 000 avant), muscles, côtes, plis du cou, cornes annelées, yeux avec cils, naseaux, licol de corde, anneau, boucles d'oreille, toupet, touffe de la queue. Le second bœuf a la robe foncée.

`attelage.glb` range la peau une fois, avec ses os et leurs poids ; `boeufs.html` relève la matrice de chaque os à seize moments de la foulée, et le module calcule les positions au chargement. La foulée reste celle de `KwFX_BASSE_COUR`. Le bœuf du labo de la basse-cour n'est pas modifié.

La charrette gagne : boulons et ferrures, frise à lambrequins et losanges, ligatures des ranchers, charnières et chaînes du hayon, nœuds et bouts des cannes, coussin de goni, chapeau de paille, chabouk, bertel, bidon de fer-blanc, fanal, cale, béquille, chevilles du joug.

Photos regardées (jamais copiées) : attelages de La Réunion trouvés sur le net, dont des cartes postales. Formes, teintes et accessoires restent des repères, à faire relire par un charretier. Non Stable, mesuré dans Chromium seulement, non testé sur iPhone/iPad.

## Conduite 1.4 : virages et caméra (24 décembre 2026)
Volant plus progressif à grande vitesse, pouce et manche dosés (doux au milieu), aide qui retient mieux le surplus de rotation, moto un peu plus vive, caméra qui regarde vers l'intérieur du virage, s'incline légèrement et élargit le champ avec la vitesse. Mesuré sous Node à 90 km/h : dépassement de rotation de 1,36 à 1,27 (compacte), de 1,27 à 1,15 (supersportive), de 1,43 à 1,24 (pick-up) ; tenue en virage et freinage inchangés. La sensation au doigt n'est pas mesurée ; non testé sur iPhone ni iPad.

## Conduite 1.4 : le vol en hélicoptère (24 décembre 2026)
L'appareil pique du nez puis prend de la vitesse, se cabre pour freiner et revient en stationnaire quand on lâche ; il pivote sur place et vire incliné quand il est lancé, avec un peu de glisse ; la descente se ralentit près du sol ; plafond à 400 m ; près du sol les obstacles l'arrêtent ; caméra plus haute, qui regarde vers l'avant et s'incline ; au doigt, le manche avance et recule en plus de tourner. Valeurs choisies pour le jeu, pas celles d'un appareil réel. Non testé sur iPhone ni iPad.

## La météo agit sur la conduite (24 décembre 2026)
`monde.vent = { v (m/s), cap }` et `monde.mouille` (0 à 1). Voitures et camions poussés par le flanc selon leur taille, adhérence réduite à vitesse élevée sur le mouillé ; motos déportées et penchées ; charrette, porteurs et pédales ralentis par le vent de face ; train freiné, il lève le pied par très fort vent ; barque poussée et secouée ; hélicoptère déporté et secoué ; téléphérique balancé, arrêté au-delà de 68 km/h. Labo : Réglages, « Temps » (beau, pluie, forte pluie, grand vent, cyclone), pluie dessinée, ciel couvert, circulation ralentie. Valeurs choisies pour le jeu, pas mesurées. Pas fait : Papang (mêmes modules, mais aucun temps réglé), bruit du vent et de la pluie, houle plus forte en mer.

## Le son dans l'atelier et la licence (24 décembre 2026)

- Rubrique « Le son » de l'atelier : démarreur puis moteur, coup d'accélérateur, avertisseur selon l'engin, sirène des secours avec les gyrophares. En conduite : démarreur, bouton « Sirène » (touche G), bruit de la route mouillée. `sons.js` dit quel véhicule fait quel bruit, pour les deux.
- Le klaxon, la sonnette et l'hélicoptère repris d'anciens dossiers, sans preuve d'origine, sont refaits. Prises ElevenLabs du 24 décembre 2026 (abonnement Creator) : police, pompiers, ambulance, klaxon, cloche, hélicoptère, démarreur, route mouillée.
- Les sirènes générées ne tenaient pas les tons français : `ranger.py` garde leur timbre et les rejoue à 435 et 580 Hz (police), 435 et 488 Hz (pompiers), 435 et 651 Hz (ambulance). Hauteurs et rythmes : repères à faire valider.
- Licence : les sons peuvent être dans un jeu vendu, mais pas vendus ni distribués seuls ou en bibliothèque (https://elevenlabs.io/sound-effects-terms). Garder les factures.
- Test : `tests/vehicules-sons-browser.cjs`.
- Pluie et vent en conduite : quatre boucles ElevenLabs de plus (24 décembre 2026, mêmes conditions de licence) : pluie dehors, pluie sur le toit (vue de dedans, véhicule fermé), vent, vent de cyclone. Les niveaux suivent le temps choisi ; ce sont des repères. Pas de tonnerre.
- Moteur en couches (24 décembre 2026, `jeux/vehicules-labo/moteur.js`) : ralenti, mi-régime et haut régime fondus selon le régime, coupure nette au passage de rapport, pétarades au lever de pied. Validé à l'oreille par KWélafé sur le coupé, puis étendu : sportive (V10), motos, diesel (purge d'air au passage de rapport), voitures ordinaires, limousine (V8 sans pétarades), à l'atelier comme en conduite. L'autorail, la barque et l'hélicoptère gardent leur boucle.

## Version 1.7 : les services de l'île (28 décembre 2026)

Demande de KWélafé : à chaque métier du labo Personnages son véhicule, le drapeau de La Réunion sur l'aile avant droite, des véhicules beaux, détaillés, dans l'esprit des grandes berlines allemandes.

Deux dessins neufs, à nous : **Mafat**, un grand break bas, et **Dimitile**, un grand SUV (`outils/vehicules-blender/service.py`) : calandre en losanges reprise des lambrequins, regard mince, barre de lumière sur toute la largeur derrière. Du style demandé on garde l'allure (épaules carrées, pavillon tendu, lignes nettes), jamais un contour, une calandre ni un logo.

| Métier | Véhicule | Ce qui se voit |
|---|---|---|
| Gendarmerie | Mafat, bleu | aile blanche, filet rouge |
| Police | Mafat, blanc | aile bleue, filet rouge ; la compacte et le fourgon d'avant gagnent le drapeau |
| Police municipale | Dimitile, blanc | aile couleur du lagon |
| SAMU | Dimitile, blanc | aile rouge, filet jaune ; l'ambulance et le médecin d'avant gagnent le drapeau |
| Pompiers | fourgon-pompe, feux de forêts, pick-up et secours aux victimes d'avant | le drapeau |
| Secours en montagne | Maïdo, 4 × 4 long | civière, corde et malles sur la galerie |
| Agents des routes | Tang, pick-up | flèche de lumière relevée, six cônes, feux orange |
| Dépanneur | Trapèr | plateau d'aluminium qui bascule, treuil, rampes, cales, fourche de levage |
| Éboueurs | Gran Balé | trémie, pelle, lève-bacs, deux marchepieds, fougère sur la caisse |
| Agents communaux | Ti Galé | benne qui bascule, branches, sacs, bacs, balai et râteau |

- Le drapeau est Lo Mahavéli, relevé dans `kwelafe-fx-drapeau.js` et taillé dans la tôle (`drapeau()`), un seul par véhicule, à droite. Sur les véhicules d'avant c'est une petite tenue de plus (rangée dans `modeles/secours.glb`) : leurs modèles n'ont pas bougé, `tenue` accepte maintenant une liste.
- `ambre: 1` : feux orange, ni sirène ni priorité. `bascule` : angle du plateau, commandé par `v.benne` de 0 à 1 (bouton « Basculer le plateau » de l'atelier).
- Lieu « Un matin de travail » dans `K.LIEUX`.
- Livrées, noms, tailles des trois camions, masses, puissances et réglages de conduite : inventés ou repères. Des camions de ce genre ont été regardés en photo sur le net, rien n'a été copié ; aucun relevé de cotes ni photo de l'île n'a servi : à faire relire par les gens du métier. Aucun insigne officiel, aucune croix, aucune arme. Avant une vente : les mots « Gendarmerie », « Police » et « SAMU » et l'aspect d'un véhicule officiel sont à faire vérifier, comme les formes face aux dessins déposés.
- Ils se conduisent dans Papang depuis le 28 décembre 2026 au soir (`tests/papang-services-browser.py`).
- Non Stable, mesuré dans Chromium (rendu logiciel) seulement, fluidité non mesurée, non testé sur iPhone/iPad.

## Version 1.8 : le rallye, les feux de jour, l'échappement et la pluie (29 décembre 2026)

Demande de KWélafé : des véhicules de rallye au nombre d'or, agressifs et très dessinés, un beau 4 × 4, des feux de jour partout sauf sur les véhicules du passé, des retours de flamme, la fumée du froid, l'eau qui agit sur toute la carrosserie, les feux qui s'allument seuls à la nuit, les antibrouillards et les clignotants.

**Quatre dessins neufs, à nous** (`outils/vehicules-blender/rallye.py`, `rallye.blend` gardé, jantes 12 à 14) :

| Nom | Genre | Ce qui se voit |
|---|---|---|
| Bardzour | compacte de rallye | voies élargies, ailes ouvertes, écopes de capot et de toit, grand aileron, extracteur, lame et bavettes |
| Dolomié | coupé de rallye | capot long, quatre projecteurs ronds devant le pare-brise, double bandeau, aileron et extracteur |
| Kap Nwar | rallye-raid | haut sur roues, dos à persiennes, six projecteurs de toit, sabot, arceau visible par les vitres |
| Gran Bénar | grand 4 × 4 | calandre en losanges de lambrequin, épaules carrées, marchepieds, barres de toit, bandeau de feux arrière |

Longueur, roue et pare-brise suivent les mêmes règles que le reste du parc (empattement × φ, empattement / φ², hauteur / φ) ; la tolérance propre à chaque caisse est dans `PLUS`. Les livrées, les noms et les numéros sont inventés.

- **Feux de jour** : `K.moderne(id)` dit quel véhicule en a. Jamais ceux du passé (bâché, car courant d'air, autocar de 1912, charrette, Ti train, autorail), ni la barque, l'hélicoptère, la cabine ou ce qui se porte et se pédale. Ils baissent quand les phares s'allument. Un véhicule garé (`phares: 0`) reste éteint.
- **Allumage à la nuit** : chaque véhicule allume à son moment pendant que le jour baisse, plus tôt par forte pluie ou brouillard.
- **Antibrouillards** : lampes avant (pièce 25 du modèle) et bloc rouge arrière (pièce 26) sur tous les véhicules à quatre roues d'aujourd'hui, allumés seuls quand `P.regler({ brouillard })` monte, ou à la main par `v.brouillard` (1 avant, 2 arrière, 3 les deux). Sur le rallye, ce sont les projecteurs. Les motos n'en ont pas.
- **Clignotants** : ils suivent le volant à petite vitesse dans le labo et dans Papang ; la lampe s'allume et s'éteint avec un vrai rythme et éclaire la tôle autour.
- **Échappement** : `P.regler({ temperature })` ou `K.temperature(altitude, heure, mois)` (repère : 0,65 °C de moins tous les 100 m). Fumée légère au ralenti, plus épaisse et blanche quand il fait froid, elle disparaît par temps chaud. Retours de flamme réservés à `flamme` : rallyes, coupé, supersportive, moto sportive ; ils partent quand on lâche les gaz dans les tours ou au passage d'un rapport, `P.flamme(v, force, n)` en demande.
- **Pluie** : `P.regler({ pluie })`. Perles qui s'accrochent, filets qui descendent les flancs, ronds et rebonds sur ce qui est à plat, gouttes qui tombent des bas de caisse. La vitesse (`v.conduit.kmh`) couche les filets vers l'arrière et vide le capot, et les roues lèvent un nuage d'eau.
- Le nombre d'attributs du dessin est plein (16) : jour, antibrouillards, phase du clignotant et vitesse de l'air sont rangés dans la partie entière de `iFeux`.
- Labo : curseurs Pluie, Brouillard et Air, boutons « Retour de flamme », « Soufflerie » et « Moteur tournant ».
- Papang : feux, pluie, fumée et clignotants suivent le temps et le lieu. Les quatre véhicules neufs restent au labo (`atelier: 1`) : l'artefact de Papang est presque plein.

Repères réglés à l'œil : intensités des lampes, épaisseur des fumées, moment d'allumage, taille des gouttes. L'eau est un dessin sur la peinture, pas un calcul goutte par goutte comme `KwFX_PLUIE`. Mécanique, masse et puissance des quatre véhicules : repères. Formes jamais comparées aux dessins déposés, à faire avant une vente. Mesuré dans Chromium (rendu logiciel) seulement, fluidité non mesurée, non testé sur iPhone/iPad.

## Version 1.9 : les embarcations et la pêche à bord (29 décembre 2026)
Demande de KWélafé : bateaux de pêche, voiliers, kayaks, et pouvoir pêcher à bord ; « les voiles doivent réagir au vent ».

Sept embarcations de plus (68 véhicules), faites dans Blender (`outils/vehicules-blender/bateaux.py`, `modeles/bateaux.glb`, `.blend` gardé) : barque, vedette, palangrier, voilier, petit catamaran de plage, kayak, kayak de pêche. Elles portent `atelier: 1` : elles ne sont pas dans la liste « Véhicules » de Papang, mais cinq sortes dorment au port de Sainte-Marie (`port-bateaux.js`). `v.ferlee = true` plie les voiles d'un voilier à quai.

- **Voiles** : elles se bordent selon le vent apparent, battent quand on est face au vent, se gonflent du bon côté et font gîter la coque (`KwFX_CONDUITE`). Force et vitesse sont des repères.
- **Pagaie** : la personne plante la pagaie d'un côté puis de l'autre, le kayak avance par à-coups.
- **Pêche** : module `KwFX_PECHE` 1.0 (`kwelafe-fx-peche.js`, calcul pur testé sous Node) et `jeux/vehicules-labo/pecher.js` (canne qui plie, ligne, leurre, poisson, panneau). On lance, on traîne ou on attend, on ferre quand ça mord, on tient la ligne sans la casser, puis on garde ou on relâche. Un poisson sous la taille se relâche toujours. Touche P, bouton « Pêcher », ou manette.
- **Poissons** : thon jaune, thazard bâtard, bonite, dorade coryphène et marlin bleu, modelés dans Blender et entrés d'abord dans le Bestiaire (`fiches-large.js`), avec leur squelette. Un DCP flotte au large.

Vrai : tailles et puissances moyennes des bateaux (Ifremer, SIH 2021), parts des espèces et tailles de maturité (Ifremer, 2024), poids du thon jaune d'après sa longueur (FAO), règles de la pêche de loisir (guide DMSOI 2024, à relire chaque année). Repères : poids des autres espèces, chances de touche, force et durée du combat, place du DCP. Voilier, catamaran et kayaks dessinés **sans photo de l'île** : aucune photo libre utilisable trouvée. Photos regardées, jamais copiées : `outils/vehicules-blender/references-bateaux.json`.

Les bruits de pêche sont repris de la sonothèque, aucun son créé, et n'ont pas été écoutés. Tests : `tests/kwfx-peche.test.cjs`, `tests/vehicules-pecher-browser.cjs`. Dans les artefacts, les poissons partent avec le labo (`PRETES` de `outils/directeur-paquet.cjs`, `animaux` de `outils/artefact-partie.cjs`). Fluidité non mesurée, formes jamais comparées aux dessins déposés, non testé sur iPhone ni iPad.

## Profils de conduite et caméra dynamique (29 décembre 2026)
`sensations()` dans `jeux/vehicules-labo/conduire.js` filtre les commandes avant `c.pas(dt)` et déplace un peu la cible de la caméra de poursuite. Mesuré au clavier sur la compacte à 53 km/h (Chromium) : volant après 0,12 s de 0,60 en Balade, 0,73 en Route, 0,90 en Rallye, 1 en Origine ; arrêt en 2,3 à 2,4 s dans les quatre profils ; marche arrière gardée. « Origine » rend la conduite d'avant, sauf la caméra dynamique, qui est alors coupée. Les profils ne sont pas gardés d'une visite à l'autre et ne sont pas dans Papang. Non testé sur iPhone/iPad.
