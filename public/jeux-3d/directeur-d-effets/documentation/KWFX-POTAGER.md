# KwFX Potager : de la graine à la récolte (22 décembre 2026)

Demande de KWélafé : trouver les fruits et légumes de La Réunion, ceux du potager et de la kour surtout, et en faire un labo du Directeur d'effets où l'on voit toute la pousse. Les plantes serviront ensuite dans des jeux. Une plante qui vit déjà dans un autre labo n'est pas refaite.

C'est un labo, pas un jeu : ni score, ni récompense, ni minuteur, ni voix.

## Ce qu'il y a

| Lot | Plantes |
| --- | --- |
| Treille | chouchou, margoze, pipangaille, calebasse, pois du Cap, grenadelle, citrouille péi |
| Carré | bringelle, ti piment, tomate, lalo, ambrevade (zambrovate), maïs péi |
| Brèdes et racines | brède mafane, brède morelle, brède pariétaire, brède chou de Chine, songe, patate douce |
| Kour | manioc, safran péi, oignon péi, papayer, ananas Victoria |
| Légumes lontan (lot 2) | patole, antaque, voème, cambare, conflore, gingembre |
| Petits arbres de la kour (lot 3) | citron galet, combava, goyavier, goyave, mouroungue, caloupilé |
| Jardin de tous les jours (lot 4) | concombre péi, haricot kilomètre, pois carré, ail péi, thym péi, citronnelle |
| Graines et brèdes (lot 5) | margoze lisse, pois sabre, haricot rouge, lentille, voandzou, arachide, brède lastron, moutarde |
| Lisière et treille (lot 6) | hoffe, chou caraïbe, arrow-root, gingembre mangue, fraise des Hauts, barbadine, pitaya |
| Verger de la kour (lot 7) | mandarine et tangor, zatte, corossol, cœur de bœuf, avocat, jaque, fruit à pain, longani |
| Petits fruitiers (lot 8) | bibasse, tamarin, carambole, bilimbi, cerise à côtes, jamrosat, jamalac, zévi, prune malgache |

Déjà vivantes ailleurs, donc pas refaites : letchi, vanille, géranium rosat, bananier, manguier, cocotier, badamier, palmiste, vacoa, canne, café. L'inventaire complet (`KwFX_POTAGER.INVENTAIRE`, affiché dans le labo) dit pour chaque nom s'il est ici ou ailleurs ; plus aucun n'attend.

## Fichiers

- `jeux/paille-en-queue/lib/commun/kwelafe-fx-potager.js` : le module `KwFX_POTAGER` 1.4 (calcul pur, puis rendu three.js, WebGLRenderer). Option `potager` du Cœur, qui demande `plantes`.
- `jeux/potager-labo/potager-fiches.js` (42 plantes, sources, inventaire) puis `potager-fiches-2.js` (les 32 des lots 5 à 8) : les fiches, à charger dans cet ordre.
- `jeux/potager-labo/modeles/potager-{treille,carre,bredes,kour,lontan,arbres,jardin,semis,lisiere,verger,fruitiers}.glb` : les organes, en deux finesses.
- `jeux/potager-labo/index.html` et `labo.js` : le labo. `vignettes.jpg` : la planche des plantes. `references.json` : les photos regardées.
- `outils/potager-blender/` : les scripts Blender (`base.py`, `treille.py`, `carre.py`, `bredes.py`, `kour.py`, `lontan.py`, `arbres.py`, `jardin.py`, `semis.py`, `lisiere.py`, `verger.py`, `fruitiers.py`, avec leurs aides communes `fruits.py`), les `.blend` gardés, `planche.cjs` (photographie des organes), `vignettes.cjs`.
- Directeur d'effets : labo « Potager péi », famille « Ateliers péi », section `#potager`, cadre `potagerCadre` gelé hors écran, `KwDirecteurPotager`.

## La vie d'une plante

Tout se calcule jour après jour, sans image, et se teste sous Node.

1. **La chaleur.** Chaque fiche donne trois températures : en dessous de laquelle rien ne pousse, celle où elle est à l'aise, celle qui l'arrête. Un jour réel compte pour une part de « journée à la bonne température ». Une durée s'écrit donc toujours avec une altitude et un mois.
2. **L'eau.** La terre garde 140 mm par mètre de racines. La plante boit selon la chaleur et le soleil (formule de Hargreaves). Quand la réserve baisse, elle ralentit, ses feuilles pendent, ses fleurs tombent ; sans eau, elle meurt.
3. **La pousse.** Un nœud après l'autre. Ce qui est né pendant la soif reste petit. La liane choisit à chaque nœud la direction la plus claire de son support et relance un rameau là où il reste de la lumière.
4. **La fleur et le fruit.** La fleur s'ouvre, noue ou tombe selon l'eau et le nombre de fruits déjà portés. Le fruit grossit, puis change de couleur.
5. **Sous la terre.** Graine, bouture, rhizome, rejet ou fruit entier (chouchou), tigelle et cotylédons, pivot ou chevelu, tubercules qui gonflent.
6. **La fin.** La plante sèche sur pied et ses feuilles brunissent.

```js
const pied = KwFX_POTAGER.semer('chouchou', { graine: 3, altitude: 600, mois: 9, arrosage: 'moi' });   // 'juste' : arrosée quand il faut
pied.jour(); pied.avancer(30); pied.arroser(8);          // millimètres
pied.etape(); pied.soif; pied.mort; pied.cause;
pied.plan();                                             // organes, feuilles, fleurs, fruits, murs, haut, large, vue (points à viser)
pied.recolter();                                         // { nombre, grammes, quoi }
const R = KwFX_POTAGER.creer({ THREE, scene, organes: { treille: gltf.scene } });
const lien = R.poser(pied, { x: 0, z: 0, tour: 0 }); R.vent(.2); R.pluie(1); R.maj(dt, camera); R.enlever(lien);
```

Nouveau dans le lot 2 (1.1) : le tipi de gaulettes (`surface: 'tipi'`), plusieurs tiges qui sortent de terre l'une après l'autre (`touffe`), des rameaux qui se couchent (`rampe`), une tige à elle (`tige`, celle du cambare a quatre ailes), des feuilles par deux (`paire`), des boules sur la liane (`noeud`, `boules`), la touffe ou la liane qui jaunit tout entière avant l'arrachage (`jaunit`).

Nouveau dans le lot 3 (1.2), le port `arbuste` et les plantes qui vivent des années (`vivace`) :

- l'arbre pousse par poussées, au mois donné par la fiche (`mois`), et chaque poussée part des bourgeons qui voient le plus de lumière ; l'air est découpé en cases, une case déjà pleine de feuilles fait de l'ombre aux autres et le rameau à l'ombre finit par sécher ;
- le tronc grossit avec tout ce qu'il porte ; les branches du bas tombent (`degage`) ; le mouroungue est taillé chaque année (`taille`) et repart en rameaux serrés ;
- il fleurit sur les jeunes pousses, seulement dans les poussées à fleurs ; ses dates viennent de sa vie calculée (`pied.dates()`, `pied.moments('fleur' | 'fruit')`), pas d'un nombre fixe ;
- il ne meurt pas de vieillesse ici : le labo s'arrête après quelques années. Il peut mourir de soif ou de froid ;
- le citron galet et le combava se cueillent verts (`cueilliVert`) ; du mouroungue et du caloupilé, on cueille quelques feuilles à la fois (`cueille`) ;
- vu de près, seules les feuilles les plus proches prennent leur forme fine (`fins`), pour ne pas alourdir l'image.

Nouveau dans le lot 4 (1.3), le jardin de tous les jours :

- l'ail naît d'un caïeu, la citronnelle d'un éclat de touffe, le thym d'un petit rameau feuillé (`naissance.feuilles`) ;
- la citronnelle remplit sa touffe du centre vers le bord (`rejets.plein`) ; le thym coupé repousse sur les mêmes rameaux et refleurit au bout (`fleur.cycle`) ;
- les gousses pendent plus ou moins droit selon la plante (`grappe.ecart`) ; sur une grappe dressée, la fleur regarde dehors (`fleur.face`) ;
- le pois carré attend les jours courts : semé de novembre à janvier, il fleurit à l'automne. C'est la durée de sa fiche qui le donne, le module ne calcule pas la longueur du jour.

Nouveau dans les lots 5 à 8 (1.4) :

- des graines qui mûrissent sous la terre (arachide, voandzou) et un tubercule mère qui se vide pendant que les autres grossissent (`racine.mere`), des racines qui partent en tous sens (`racine.epars`) ;
- des fleurs et des fruits portés par le tronc et les grosses branches (`fleur.tronc` : jaque, bilimbi), une queue de fruit épaisse ou teintée (`fruit.tq`, `fruit.tc`) ;
- une plante sans feuille, la pitaya : le labo le dit au lieu de chercher une feuille à montrer ;
- chaque plante peut dire son étape avec ses mots (« Dépouillé de ses feuilles », « En régimes »…).

## Dans le labo

Choisir une plante, faire pousser à la vitesse voulue, aller à un jour ou à une étape, ressemer (une autre graine donne une autre plante), récolter, arroser soi-même, pluie, altitude, mois du semis, vent, heure. Vues : la plante, la feuille, la fleur, le fruit (la caméra cherche l'angle où rien ne passe devant ; s'il n'y a pas de fleur ce jour-là, elle va au jour où il y en a une), sous la terre (le sol est coupé, les racines sont ramenées devant la coupe pour qu'on les voie), tout le potager (46 pieds, sans les arbres des lots 7 et 8, chacun à son âge). Pour un arbre, l'âge s'écrit en années et la vitesse compte dix fois plus. Pour le cambare, « La boule » montre les petites ignames qui mûrissent dans l'air : les feuilles s'écartent pour les laisser voir.

Adresses : `?plante=tomate&jour=60`, `?vue=terre`, `?qualite=bas|moyen|haut|cine`, `?kaz=0`, `?chaine=0`, `?pause=1` (tests, avec `KwPotagerLabo.dessiner(dt)`).

## Modèles

Les organes sont modelés dans Blender 5.3 d'après des photos d'iNaturalist regardées une à une (1067 dans `references.json`, dont 317 prises à La Réunion). Aucune photo n'est copiée, ni comme image ni comme texture. Pour la pipangaille, la calebasse, le pois du Cap, la citrouille, le lalo, le chou de Chine et l'oignon, le patole et le gingembre, aucune photo de l'île n'a été trouvée : les modèles viennent de photos d'ailleurs. Les photos rangées sous « chou de Chine » montrent des choux voisins ; ses côtes blanches viennent des descriptions.

## Contacts : rien ne se traverse (version 1.5, 23 décembre 2026)

Demande de KWélafé : les feuilles, les fruits, les tiges et la terre ne se traversent plus.

`KwFX_POTAGER.demeler(liste, forme, sol)` prépare un démêleur (`KwFX_CONTACTS.demeleur`, module à charger avant). Chaque organe reste tenu par son attache. S'il en croise un autre, il tourne un peu autour d'elle, du plus petit angle qui le libère ; un fruit peut aussi pendre un peu plus loin, au plus près de sa place, et son pédoncule s'allonge d'autant. Le réglage trouvé est gardé toute la vie de l'organe (`pied.ecarts`). Aucune feuille ni aucun fruit n'est retiré. Une feuille tombée s'aplatit et suit la terre du labo. L'œil n'entre ni dans une tige, ni dans un fruit, ni dans la terre (`R.oeil`).

Dans un jeu : `R.maj` s'en occupe, 6 millisecondes par image au plus ; après un saut dans le temps, `R.demeler(350, true)` évite de voir les feuilles bouger ; `R.sol = (x, z) => hauteur` donne la terre. `?contacts=0` coupe.

Mesure indépendante, sur les vrais organes, à quatre âges pour chacune des 74 plantes (`node tests/contacts-potager.cjs - avant`, puis `apres`) :

| | Avant | Après |
|---|---|---|
| Feuilles qui en croisent une autre, une tige ou un tuteur (sur 214 077) | 66 617 (31 %) | 10 166 (4,7 %) |
| Fruits dans un autre fruit | 2 008 | 3 |
| Feuilles dans un fruit | 4 552 | 65 |
| Fruits dans une tige | 4 225 | 435 |
| Organes enfoncés dans la terre | 1 128 | 32 |

Limites : le cambare, la hoffe, le longani et le carambole gardent beaucoup de feuilles qui se croisent, leur feuillage est trop serré pour tout écarter (le calcul s'arrête au bout de neuf secondes de travail) ; au vent, une feuille peut en frôler une autre ; des racines qui partent du même point se touchent, c'est voulu ; quelques gousses du voème touchent encore la terre ; les poules ne sont pas concernées, elles restent près de la kaz. Mesuré sous Node et dans Chromium seulement.

## Preuves

Dans chaque fiche, une mesure porte un lien vers sa source ou la mention « à valider ». La valeur utilisée par le labo est écrite à côté quand elle diffère.

Sources de La Réunion : *Les légumes oubliés de l'île de La Réunion* (Chambre d'agriculture et ADAR, 1994, Cirad), Florilège, GAB Réunion, DAAF, prodpei.re, Armeflhor (oignon), Cirad (ananas, tomate, goyavier, combava). Autres : FAO, Purdue, Université de Floride, monographies botaniques lues par GBIF. Flora of China et PROTA n'ont été lues que par extraits.

## Limites

- Non Stable. Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad, fluidité non mesurée. Une plante fait de 10 000 à 140 000 triangles, un arbre de 85 000 à 380 000 et jusqu'à 780 000 de près ; tout le potager environ 1,45 million (38 pieds). Le thym porte à lui seul plus de 4 000 feuilles.
- Ressemblance jugée à l'œil sur captures, contre les photos.
- La durée des étapes, la ramification, le nombre de fruits, la force de la soif et le moment où la plante meurt sont en partie des repères, à faire relire par un maraîcher de l'île.
- Lot 2 : une source dit que le cambare n'est plus cultivé dans l'île, mais on l'y photographie encore ; le « gingembre mangue » des livres péi est un curcuma, une autre plante ; l'altitude et le mois de semis des six légumes lontan sont en partie à valider. Flora of China et PROTA lus par extraits pour ces six plantes.
- Lot 3 : les mois de floraison du combava, de la goyave, du mouroungue et du caloupilé à La Réunion n'ont pas été trouvés ; ils viennent d'ailleurs ou sont des repères, la fiche le dit. Le nombre de fruits par arbre et la hauteur selon l'âge sont des repères. Le goyavier envahit la forêt : la fiche demande de le garder dans la kour.
- Lot 4 : très peu de photos de ces six plantes viennent de l'île, et la forme exacte du concombre, des gousses et des têtes d'ail péi est à faire valider. La fiche du concombre s'appuie sur un semencier suisse qui vend un « concombre de La Réunion ». Les mois de semis du pois carré, du thym et de la citronnelle sont des repères. Plusieurs citronnelles poussent sur l'île ; le modèle montre *Cymbopogon citratus*.
- Lots 5 à 8 : la mandarine et le tangor partagent un seul arbre. Les mois de fleurs et de fruits des arbres sont en partie des repères, comme leur nombre de fruits et leur hauteur selon l'âge : aucune mesure sur l'île n'a été trouvée pour tous. Les arbres sont montrés jeunes, à la taille d'un arbre de kour, pas à celle d'un vieux jaquier ou d'un vieux tamarin. Une partie des modèles vient de photos prises ailleurs ; `references.json` donne le pays de chaque photo.
- Pas de maladie, d'insecte ni d'oiseau. Pas d'engrais au choix (un compost moyen est compté). Le vent ne casse rien.
- Aucun jeu branché. La kaz du fond est celle du labo des kaz, les montagnes au loin sont inventées.

## Tests

`node --test tests/kwfx-potager.test.cjs` (21), `tests/potager-labo-browser.cjs` (74 plantes, toutes les vues, paysage et portrait, puis contrôle d'interface en quatre formats), `tests/directeur-potager-browser.py`.

## Dans un jeu 2D : des images tirées des modèles
`outils/plantes-jeux/` photographie les plantes du labo et les pièces de la réserve sur fond transparent : huit âges par plante et une image de la récolte. `plantes.cjs` dit quoi et sous quel angle, `studio.html` prend les photos, `photographier.cjs <dossier>` écrit les WebP et donne la hauteur du sol dans chaque image. Premier jeu servi : « Mon potager péi » (`kwelafe-lecture`, `lib/jeux/commun/potager-photos.ts`). `fane.py` modèle la fane de carotte, absente des labos. La réserve gagne la fraise.

### Animaux et décor pour les jeux 2D (23 décembre 2026, suite)
`animer.cjs <dossier> [noms] [--planche f.jpg]` photographie, avec la même page `studio.html`, les animaux des deux bestiaires et le décor (liste dans `vivants.cjs`) : merle Maurice (8 images de vol, 2 debout, 4 qui picorent, 1 cri), abeille, coccinelle posée et en vol, trois papillons, cocotier, bananier, letchi en fruits, kaz. Chaque animal est une bande de carrés, tourné vers la droite. Le ver de terre et le puceron manquaient partout : ils sont modelés dans Blender par `petits.py` (`petits.blend`, `petits.glb`). Premier usage : « Mon potager péi » (`public/jeux/potager/vivant/` de kwelafe-lecture). Règle : un jeu 2D prend ses animaux ici et ne les redessine pas ; vérifier aussi que l'animal est la bonne espèce (le jeu montrait un martin triste sous le nom de merle Maurice). Mesuré dans Chromium seulement, non testé sur iPhone/iPad.

### La terre et les mauvaises herbes pour les jeux 2D (23 décembre 2026, suite)
`terre.py <dossier> [terre] [herbes]` modèle et photographie directement dans Blender (Cycles, environ trois minutes) : terre dure craquelée, terre fine en mottes (deux parcelles différentes par image), trou, tas, terre tassée, paille, planches, et quatre herbes avec leurs racines (gros chiendent, oumine, piquant, herbe à bouc ; `terre.blend`, `herbes.blend`). `terre.cjs <PNG> <sortie>` en fait des WebP. Le soleil vient du haut à gauche : ne pas retourner ces images. Couleur de la terre, tailles et ports des herbes : repères. Premier usage : « Mon potager péi ». Non testé sur iPhone/iPad.

### Le paysage de fond pour les jeux 2D (23 décembre 2026, suite)
`paysage.py <dossier> montagnes|kour|nuages|essai` puis `paysage.cjs <PNG> <sortie>`. `montagnes(vue)` photographie le relief réel (`jeux/carte-3d-reunion/h.png`) depuis un lieu de `VUES` ; `essai` rend toutes les vues en petit pour choisir. Règles : le point de vue doit être dégagé (une butte proche cache les pitons) ; l'œil est 60 m au-dessus du sol ; la ligne d'œil est à 78 % de la hauteur de l'image, à poser sur l'horizon du sol. `kour` (herbe, chemin, cannes) est inventée, `nuages` sont des volumes. Neuf minutes en tout. Les scènes ne sont pas gardées en `.blend` (trop lourdes) : le script les refait à l'identique. Premier usage : « Mon potager péi ». Non testé sur iPhone/iPad.

### Les outils du jardin pour les jeux 2D (23 décembre 2026, suite)
`outils.py <dossier> [noms]` (`outils.blend`) modèle et photographie pioche, plantoir, calebasse de graines, pelle à main, arrosoir en zinc, seau de compost, botte de paille, filet sur arceaux, épouvantail, loupe, graines et jeune pousse ; `outils.cjs` les range dans une bande de douze boutons avec une herbe arrachée et le panier de l'atelier de la vanille. Formes et couleurs : repères. Premier usage : « Mon potager péi ». Licence : le relief de `jeux/carte-3d-reunion/h.png` (Terrain Tiles, Mapzen) demande un crédit à l'écran dans tout jeu qui s'en sert. Non testé sur iPhone/iPad.
