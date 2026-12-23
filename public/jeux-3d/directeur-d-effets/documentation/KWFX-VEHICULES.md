# KwFX Véhicules : le parc de La Réunion au nombre d'or (23 décembre 2026)

Demande de KWélafé : un labo qui part de vrais modèles de voitures, les remanie avec le nombre d'or pour avoir des modèles à nous et éviter tout plagiat, et qui sert ensuite à remplir les cartes de véhicules : citadine, camion, poids lourd, fourgon, police, ambulance, secours.

Deuxième demande, le même jour : des 4 × 4, des voitures de sport, des berlines haut de gamme et des motos ; des portières qui s'ouvrent, un conducteur avec ou sans passagers ; prendre n'importe quel véhicule, ses occupants descendent et s'enfuient ; une conduite poussée.

- Modules, dans `jeux/paille-en-queue/lib/commun/`, options du Cœur : `kwelafe-fx-vehicules.js` (`KwFX_VEHICULES` 1.2, le parc et la circulation), `kwelafe-fx-conduite.js` (`KwFX_CONDUITE` 1.1, conduire), `kwelafe-fx-occupants.js` (`KwFX_OCCUPANTS` 1.1, les gens).
- Labo : `jeux/vehicules-labo/` (outil, pas un jeu : ni score, ni minuteur, ni voix), section « Véhicules péi » du Directeur d'effets.
- Modèles : `outils/vehicules-blender/` (Python et Blender, `.blend` gardés), neuf `.glb` dans `jeux/vehicules-labo/modeles/`.
- Cotes : `jeux/vehicules-labo/cotes.js`, fabriqué par `outils/vehicules-blender/cotes.py`.

## Les trente véhicules

| Famille | Véhicules |
|---|---|
| Voitures | Tek-Tek (citadine), Salangane (berline compacte), Rampar (SUV), Tang (pick-up), taxi |
| Sport | Papang (coupé), Fournaise (supersportive, portes en élytres), Bélouve (grande berline), Mascarin (limousine) |
| Tout-terrain | Takamaka (4 × 4 court), Maïdo (4 × 4 long) |
| Motos | Moustik (roadster), Zirondel (sportive), Kabri (trail) |
| Utilitaires | Bertel (fourgonnette), Goni (fourgon), kamion bar |
| Camions et car | Karyol (porteur), Galé (benne), Gro Karyol (semi-remorque), Kashalo (cachalot, camion de cannes), kar péi |
| Police et secours | voiture et fourgon de police, ambulance, médecin, secours aux victimes, pick-up des pompiers, fourgon-pompe, camion de feux de forêts |

Les noms sont inventés. Graphie créole à relire.

## D'où on part, ce qu'on refait

1. **La taille, d'après les vrais.** Longueur, largeur, hauteur et empattement de 2 709 véhicules relevés dans Wikidata (CC0) donnent la fourchette de chaque famille. Rien d'autre n'est pris : ni dessin, ni photo, ni plan de constructeur.
2. **La forme, à nous.** Chaque carrosserie est une surface écrite par le calcul (`champ.py`), découpée le long des lignes des vitres, des portes et des feux, puis montée dans Blender. Aucun contour n'est suivi sur une vraie voiture.
3. **Les coupes d'or.** Longueur = empattement × φ. Roue = largeur ÷ φ² (3 cm de plus pour le pick-up et le tracteur, 13 % de plus pour le camion de feux de forêts). Pied du pare-brise = hauteur ÷ φ. Montant central = empattement ÷ φ depuis l'essieu avant. Caisse du porteur = hauteur × φ². Essieux de la remorque = longueur derrière le pivot ÷ φ. Porte-à-faux du kar = longueur ÷ φ³. Le labo montre la règle, la valeur et l'écart (au plus 3 %, sur le pare-brise du pick-up).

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
- **Conduire** : une cour où les trente véhicules sont garés, une route de 3,4 km (bord de mer, virages, pente), un chemin de terre de 1,4 km avec bosses et deux tremplins, de la circulation dans les deux sens, 48 personnes. On marche, on court, on touche « Monter », on conduit, on descend où l'on veut. Lieu **inventé**. Au doigt : glisser à gauche pour marcher ou tourner, à droite pour regarder, pédales à droite ; au clavier : ZQSD ou flèches, E, Espace, C ; une manette marche aussi. La nuit, les phares et les lampadaires éclairent ; sous la pluie, la route glisse.
- Tests : `?pause=1`, `?qualite=0|1|2`, `?mode=atelier|parc|piste|barachois|conduire`, `?id=`, `?heure=`, `window.KwVehiculesLabo`.

## Refaire les modèles

```
cd outils/vehicules-blender
python3 fabriquer.py                       # .blend dans blend/, .glb bruts dans /tmp/vehicules (KW_TMP) ; demande bpy, numpy, scikit-image, meshoptimizer
python3 fabriquer.py sport motos           # un ou plusieurs groupes seulement ; gens.py (les personnes), route.py (le mobilier), plantes.py (les plantes de la route)
cp /tmp/vehicules/*.glb <dossier> && node alleger.cjs <dossier>    # KW_NPM : @gltf-transform et meshoptimizer
python3 cotes.py                           # à relancer ensuite
```

La couleur d'un sommet porte la teinte (÷ 1,6) et l'ombre des recoins ; `UV.x` porte le numéro de matière (`CODES`, même ordre dans `champ.py` et dans le module). Les teintes des livrées sont de vraies couleurs, posées sur une matière blanche.

## Limites

- Mesuré dans Chromium (rendu logiciel) seulement. Fluidité non mesurée, **non testé sur iPhone ni iPad**. Non Stable.
- Masse, puissance, parts de trafic, tailles de la remorque à cannes : repères, à faire relire. Aucun relevé assez grand pour les grands fourgons, les semi-remorques et les camions de pompiers.
- Hayons, coffres et capots fermés, pas de vélo ni de scooter, plaques vides. Pas d'enfant dans les véhicules que l'on peut prendre. Les rétroviseurs ne reflètent rien.
- Pas de dégâts ni de tonneau : la voiture se remet droite d'elle-même. Les pneus ne s'usent pas, le moteur ne cale pas.
- Les conducteurs de la circulation s'arrêtent devant une personne ou un véhicule, mais ne les contournent pas.
- Sons mesurés et pas écoutés : dix bruitages ElevenLabs rangés par `outils/vehicules-sons/ranger.py`, le klaxon vient de Kar Péi. La hauteur du bruit suit le régime.
- Aucune taille de moto dans le relevé libre : empattement, roues et selle sont des repères.
- Le trafic ne connaît ni carrefour, ni feu, ni dépassement ; au Barachois, un véhicule qui sort de la zone revient au début.
- Premier jeu branché : Papang, l'île d'aujourd'hui (`jeux/papang-aujourdhui/vehicules.js`, notice `documentation/PAPANG-AUJOURDHUI.md`).

## Place dans l'artefact du Directeur

Le Bestiaire ayant maintenant sa propre page, le labo tient entier dans l'artefact du Directeur (457 fichiers, 188,9 Mo avec lui). Il a aussi sa page seule, « Véhicules péi » (`node outils/artefact-partie.cjs vehicules <dossier>`), plus légère à ouvrir.

## Sources

- Wikidata, tailles de véhicules, CC0 1.0 (`outils/vehicules-blender/cotes/requete.rq`, 23 décembre 2026).
- Limites de longueur et de largeur : Code de la route, articles R312-10 et R312-11.
- Fiche UGAP du camion de feux de forêts moyen (6,80 × 2,50 × 3,20 m, empattement 3,50 m).
- Treiber, Hennecke, Helbing, « Congested traffic states in empirical observations and microscopic simulations », Physical Review E 62, 2000.
- Le mot « cachalot » : note de conjoncture de la DAAF de La Réunion, janvier 2022.
- Bakker, Nyborg, Pacejka, « Tyre modelling for use in vehicle dynamics studies », SAE 870421, 1987 (forme de la courbe du pneu).
- Alexander, « Estimates of speeds of dinosaurs », Nature 261, 1976 (longueur de la foulée selon la vitesse et la hauteur de hanche).
- Plantes de la route d'essai : labo Plante 3D de Kwélafé (`outils/papang-aujourdhui/flore/`).
