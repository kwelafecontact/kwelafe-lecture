# KwFX Véhicules : le parc de La Réunion au nombre d'or (23 décembre 2026)

Demande de KWélafé : un labo qui part de vrais modèles de voitures, les remanie avec le nombre d'or pour avoir des modèles à nous et éviter tout plagiat, et qui sert ensuite à remplir les cartes de véhicules : citadine, camion, poids lourd, fourgon, police, ambulance, secours.

- Module : `jeux/paille-en-queue/lib/commun/kwelafe-fx-vehicules.js` (`KwFX_VEHICULES` 1.0), option `vehicules` du Cœur.
- Labo : `jeux/vehicules-labo/` (outil, pas un jeu : ni score, ni minuteur, ni voix), section « Véhicules péi » du Directeur d'effets.
- Modèles : `outils/vehicules-blender/` (Python et Blender, `.blend` gardés), cinq `.glb` dans `jeux/vehicules-labo/modeles/`.
- Cotes : `jeux/vehicules-labo/cotes.js`, fabriqué par `outils/vehicules-blender/cotes.py`.

## Les vingt et un véhicules

| Famille | Véhicules |
|---|---|
| Voitures | Tek-Tek (citadine), Salangane (berline compacte), Rampar (SUV), Tang (pick-up), taxi |
| Utilitaires | Bertel (fourgonnette), Goni (fourgon), kamion bar |
| Camions et car | Karyol (porteur), Galé (benne), Gro Karyol (semi-remorque), Kashalo (cachalot, camion de cannes), kar péi |
| Police et secours | voiture et fourgon de police, ambulance, médecin, secours aux victimes, pick-up des pompiers, fourgon-pompe, camion de feux de forêts |

Les noms sont inventés. Graphie créole à relire.

## D'où on part, ce qu'on refait

1. **La taille, d'après les vrais.** Longueur, largeur, hauteur et empattement de 2 709 véhicules relevés dans Wikidata (CC0) donnent la fourchette de chaque famille. Rien d'autre n'est pris : ni dessin, ni photo, ni plan de constructeur.
2. **La forme, à nous.** Chaque carrosserie est une surface écrite par le calcul (`champ.py`), découpée le long des lignes des vitres, des portes et des feux, puis montée dans Blender. Aucun contour n'est suivi sur une vraie voiture.
3. **Les coupes d'or.** Longueur = empattement × φ. Roue = largeur ÷ φ² (3 cm de plus pour le pick-up et le tracteur, 13 % de plus pour le camion de feux de forêts). Pied du pare-brise = hauteur ÷ φ. Montant central = empattement ÷ φ depuis l'essieu avant. Caisse du porteur = hauteur × φ². Essieux de la remorque = longueur derrière le pivot ÷ φ. Porte-à-faux du kar = longueur ÷ φ³. Le labo montre la règle, la valeur et l'écart (au plus 3 %, sur le pare-brise du pick-up).

## Le plagiat : ce qui est vrai et ce qui ne l'est pas

- Les **tailles** ne prouvent rien : dans une même famille, tout le monde a presque les mêmes. Notre berline est à 0,4 % d'un vrai modèle par ses quatre cotes. Le labo l'affiche.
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

La circulation suit le modèle du conducteur intelligent (Treiber, Hennecke et Helbing, 2000) : distance de sécurité, freinage, ralentissement dans les virages, puissance limitée dans les côtes. La remorque suit son pivot. La caisse tangue sur ses ressorts, les roues restent au sol.

Trois niveaux de détail en instances : de près 11 000 à 48 000 triangles, à distance moyenne environ 4 200 (6 800 pour la remorque de cannes), au loin 400 à 520.

## Le labo

- **Atelier** : choisir, tourner autour, voir les coupes d'or tracées sur l'image, remanier avec cinq curseurs, changer la couleur, allumer les feux. Tableau et nuage de points des vrais véhicules. « Faire les images sans fond » donne trois images (dessus, côté, trois quarts) pour une carte en 2D : appui long pour enregistrer.
- **Tout le parc**, **Piste d'essai** (un anneau de deux voies), **Barachois** (la vraie route du labo Voirie péi, 81 vraies places de parking ; le trafic est inventé).
- Tests : `?pause=1`, `?qualite=0|1|2`, `?mode=atelier|parc|piste|barachois`, `?id=`, `?heure=`, `window.KwVehiculesLabo`.

## Refaire les modèles

```
cd outils/vehicules-blender
python3 fabriquer.py                       # .blend dans blend/, .glb bruts dans /tmp/vehicules (KW_TMP) ; demande bpy, numpy, scikit-image, meshoptimizer
cp /tmp/vehicules/*.glb <dossier> && node alleger.cjs <dossier>    # KW_NPM : @gltf-transform et meshoptimizer
python3 cotes.py                           # à relancer ensuite
```

La couleur d'un sommet porte la teinte (÷ 1,6) et l'ombre des recoins ; `UV.x` porte le numéro de matière (`CODES`, même ordre dans `champ.py` et dans le module). Les teintes des livrées sont de vraies couleurs, posées sur une matière blanche.

## Limites

- Mesuré dans Chromium (rendu logiciel) seulement. Fluidité non mesurée, **non testé sur iPhone ni iPad**. Non Stable.
- Masse, puissance, parts de trafic, tailles de la remorque à cannes : repères, à faire relire. Aucun relevé assez grand pour les grands fourgons, les semi-remorques et les camions de pompiers.
- Portes et hayons fermés, pas de conducteur, pas de moto ni de vélo, plaques vides, pas de son.
- Le trafic ne connaît ni carrefour, ni feu, ni dépassement ; au Barachois, un véhicule qui sort de la zone revient au début.
- Aucun jeu branché.

## Place dans l'artefact du Directeur

Le labo ajoute 2,8 Mo. Pour le faire tenir sans toucher à une image ni à un modèle : les modèles jumeaux d'un même labo ne portent plus deux fois les mêmes octets (`emballerAvec` dans `outils/modeles-paquet.cjs` : le second emprunte au premier, le relais de la page remet tout en place, chaque modèle est comparé à l'octet près à la fabrication), et quatre images ont été recompressées sans changer un pixel. Une partie seule (`outils/artefact-partie.cjs`) n'emprunte rien.

## Sources

- Wikidata, tailles de véhicules, CC0 1.0 (`outils/vehicules-blender/cotes/requete.rq`, 23 décembre 2026).
- Limites de longueur et de largeur : Code de la route, articles R312-10 et R312-11.
- Fiche UGAP du camion de feux de forêts moyen (6,80 × 2,50 × 3,20 m, empattement 3,50 m).
- Treiber, Hennecke, Helbing, « Congested traffic states in empirical observations and microscopic simulations », Physical Review E 62, 2000.
- Le mot « cachalot » : note de conjoncture de la DAAF de La Réunion, janvier 2022.
