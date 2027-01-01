# KwFX Lagon : le lagon de La Réunion et ses 166 poissons

Module `kwelafe-fx-lagon.js` (`KwFX_LAGON` 1.1, 23 décembre 2026), option `lagon` du Cœur, avec `eau-vive`.
Labo : `jeux/lagon-labo/` (outil, pas un jeu : ni score, ni récompense, ni minuteur, ni voix). Directeur d'effets : labo « Le lagon de La Réunion », famille « Météo et eau ».

**Statut : non Stable.** Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad, fluidité non mesurée, réalisme jugé à l'œil sur captures. Aucun jeu branché.

## Ce qu'on y trouve

| Lieu | Ce qui y vit |
|---|---|
| L'herbier (0,5 à 1,5 m) | *Syringodium isoetifolium*, la seule herbe marine de l'île, oursins blancs, synaptes, jambonneaux |
| Sable et patates (1,2 à 2 m) | Blocs de *Porites* et micro-atolls, holothuries, capucins qui fouillent suivis des labres |
| Le jardin de corail | Buissons d'*Acropora* serrés, tables, choux-fleurs, cerveaux, demoiselles à chaque étage |
| Le platier (50 cm) | Roche rongée, algues roses et brunes, oursins perforants, bénitiers, ophiures |
| La barrière | La houle casse, corail de feu, oursins crayons, nasons |
| Le grand abri | Soldats, apogons, hachettes et ptérois à l'ombre le jour, dehors la nuit |

166 poissons, 30 formes de corail (28 espèces ou genres), 23 habitants du fond, 5 algues et herbes, veloutiers et filaos sur la plage. Tout est modelé dans Blender (`outils/lagon-blender/`, `.blend` gardés). Les photos ont été regardées et jamais copiées, ni comme image ni comme texture ; elles sont créditées dans `jeux/lagon-labo/references.json`.

## Quels poissons, et pourquoi pas les autres

La liste de l'île entière (Fishipedia, environ 300 espèces) compte aussi les rivières, le large et des poissons d'aquarium : elle n'est pas celle du lagon. Une espèce n'entre ici que si une source la place dans un lagon de l'île :

- 153 par les fiches ZNIEFF de l'INPN : platier de la Saline, La Varangue et Corne de Saint-Leu, herbier de l'Ermitage ;
- 13 autrement : poisson-pierre, ptérois et poisson-chat rayé par les textes sur les piqûres et la faune des lagons, dix autres par des observations photographiées à La Réunion.

Noms remis à jour quand la systématique a changé (*Dascyllus abudafur*, *Ctenochaetus truncatus*, *Chaetodon interruptus*...). Statuts de la Liste rouge de La Réunion 2022 : 132 en préoccupation mineure, 13 quasi menacés, 9 vulnérables, 9 aux données insuffisantes, 3 sans statut trouvé. Noms péi : 36 seulement, ceux de la direction de la mer (2020) ; quand aucun nom n'est attesté, la case reste vide.

Pas dans le labo : *Parupeneus posteli* (dans l'inventaire, mais aucune photo pour le modeler) et le poisson-clown *Amphiprion chrysogaster* (vulnérable, vit surtout sur la pente externe).

## Comment ils nagent

| Façon | Qui | Ce que fait le corps |
|---|---|---|
| Pectorales qui rament | demoiselles, papillons, chirurgiens, labres, cordonniers | la queue n'aide que pour accélérer |
| Pectorales qui volent | girelles, labre-oiseau | de haut en bas, comme des ailes |
| Perroquet | perroquets | pectorales seules jusqu'à 3,2 longueurs par seconde, puis élan de la queue |
| Dorsale et anale qui ondulent | balistes, poissons-limes | la queue s'y joint à partir de 1,5 longueur par seconde, fait tout au-delà de 3,5 |
| Dorsale et anale qui battent ensemble | ballons, canthigasters, coffres | corps raide |
| Queue, par à-coups | mérous, capucins, soldats, gobies, blennies | quelques battements, puis glisse |
| Queue, sans arrêt | carangues, mulets, prêtres, orphie | l'onde grandit de la tête à la queue |
| Corps entier | murènes, serpentine | deux courbes à la fois |
| Baguette | trompette, flûtes, syngnathe | dorsale et anale très vite, corps raide |
| Voiles | ptérois | plane, nageoires ouvertes |

Le battement suit la vitesse et la taille : V = L (3f - 4) / 4 (Bainbridge, 1958). Le poisson se plie et se penche dans les virages, pique du nez pour brouter, déplie ses barbillons, ouvre la bouche et les ouïes. Une peur fait partir en flèche, le corps en C, et gagne les voisins.

Seuls le baliste *Rhinecanthus aculeatus* (qui vit dans ce lagon) et un perroquet ont des seuils mesurés (Korsmeyer et coll., 2002). Pour les autres, ce sont des repères.

## Ce qu'ils font

Bandes qui broutent, demoiselles au-dessus de leur corail, *Stegastes* qui chasse l'intrus de son carré d'algues, capucins qui fouillent et labres qui suivent, perroquets qui raclent, boule de poissons-chats, carangues en maraude, murènes à leur trou, mérous à l'affût, station de nettoyage (le client s'arrête et ouvre la bouche), changement d'équipe le soir. La houle balance ensemble les herbes et les poissons en pleine eau.

## Ce qu'ils mangent (23 décembre 2026)

Demande de KWélafé : les poissons doivent se nourrir pour de vrai. Avant, ils ouvraient la bouche dans l'eau vide. Maintenant chaque bouchée vise quelque chose.

| Repas | Qui | Ce qu'on voit |
|---|---|---|
| Plancton de jour | demoiselles, prêtres, quelques labres et papillons | copépodes, larves de crabe et œufs dérivent de la barrière vers la plage ; le poisson fait face au courant, choisit une bête devant lui, s'élance, ouvre la bouche, l'aspire ; environ une fois sur cinq elle saute et s'échappe |
| Plancton de nuit | soldats, écureuils, apogons, hachettes | des mysis montent du fond |
| Bêtes du sable | capucins, labres, balistes, papillons à long bec | vers, crevettes et petits crabes ; les capucins les font sortir, les labres qui suivent en profitent |
| Affût | mérous, éperviers, rascasses, lézards | un bond sur une crevette ; contre un petit poisson, le coup est toujours manqué, exprès |
| Algues, corail, coquilles | chirurgiens, perroquets, papillons, balistes, ballons | miettes vertes, claires ou brunes ; le perroquet rejette du sable blanc |

Page : lieu « Le repas de plancton », boutons « Le courant apporte du plancton » et « Suivre un poisson qui mange », ligne « Il mange… » dans la fiche, avec sa preuve. Dans un jeu : `L.nourrir(x, y, z)`, `L.mangeur(x, z)`, `L.vie.repas`, événement `gobe`.

Régimes : `outils/lagon-blender/regimes.py` (101 mesurés dans des estomacs, hors de La Réunion ; 4 d'après une espèce sœur ; 57 d'après le genre ; 4 repères). Modèles : `nourriture.py`, puis `alleger.cjs nourriture.glb` et `joindre.cjs`, qui les range dans `habitants.glb`. Le plancton est dessiné environ deux fois plus gros que nature. Aucun relevé du plancton de ce lagon n'a été trouvé : sortes, quantités et rythmes sont des repères.

Les proportions des silhouettes ont été refaites le même jour sur des photos libres : voir « Les proportions, mesurées par nous ».

## Dans un jeu

```js
const L = KwFX_LAGON.creer({ THREE, scene, camera, renderer, fiches: KwLagonPoissons,
  modeles: { coraux, fond, habitants, cote }, qualite: 1, vent: 4, heure: 10.5 });   // des ArrayBuffer
L.grains(image);                                    // grains.webp
L.poissons(await (await fetch('modeles/poissons-chirurgiens.glb')).arrayBuffer());    // une famille à la fois
L.lumiere({ direction, couleur, ciel, direct });
// dans la boucle, juste avant le dessin
L.maj(dt); L.preparer(); renderer.render(scene, camera);
```

- `L.reconnaitre(origine, direction)` : poisson, corail ou habitant sous le doigt, avec sa fiche. `L.individu(id)`, `L.position(i)` pour suivre. `L.effrayer(x, y, z, rayon)`, `L.heure(20)`, `L.vent(6)`, `L.etat()`, `L.liberer()`.
- `L.vie` : le calcul (positions, cap, battements). `L.vie.rassembler(x, z, 'j')` fait venir les bancs d'une zone, `L.vie.inviter()` appelle un client à la station.
- Sous Node, sans image : `relief`, `decor`, `allure`, `amplitude`, `vie`.
- Ne charger que les familles utiles : les quinze fichiers pèsent 24 Mo en tout.
- Une seule eau par scène. Avec KwFX Chaîne : `sol: false`, ni reflets d'écran ni anti-crénelage temporel.

Adresses utiles : `?sc=abri`, `?poisson=rhinecanthus-aculeatus`, `?qualite=0|1|2`, `?pause=1`, `?chaine=0`, `?lagon=0`. Pilotage : `window.KwLagonLabo`.

## Refaire un modèle

`robes_a.py`, `robes_b.py`, `robes_c.py` : les robes ; `gabarit.py` : les silhouettes par famille, d'après `mesures.json` (nos relevés sur photos libres) ; `poissons.py [lot]` ; `coraux.py`, `fond.py`, `habitants.py`, `cote.py`, `grains.py`. Puis, avec `KW_NPM=<node_modules>` : `node alleger.cjs`, `node lointain.cjs` (troisième niveau de détail des coraux) et `node ranger.cjs` (ordre des triangles, sans perte, 15 % de moins dans l'artefact). `fiches.txt` et `fiches.py` donnent `poissons.js`.

Règle apprise : contrôler que les faces regardent vers le dehors avant de calculer l'ombre des creux. Les roches étaient retournées, on ne le voyait pas dans Blender (il montre les deux côtés), seulement dans le navigateur. Le test le vérifie maintenant.

Après `lointain.cjs`, passer `detaches.cjs` avant `ranger.cjs` : la réduction des modèles vus de loin coupe parfois une branche de son tronc. `--voir` montre sans rien changer.

## Coût

Triangles dessinés par image, toutes passes comprises, dans la scène la plus lourde (le jardin) : 1,3 million en légère, 1,8 en moyenne, 3,2 en belle ; 105 à 146 appels de dessin. 546, 784 ou 968 poissons selon la qualité. Chaque planche de poisson est ouverte en 256 pixels ; la grande (1024) seulement pour les quatre à quatorze espèces les plus proches. Aucune cadence n'a été mesurée sur un iPhone ou un iPad.

## Inventaire des coraux (23 décembre 2026)

Environ 150 espèces de coraux durs sont recensées dans l'île (Faure 1982 ; Bigot et coll. 2014 ; liste de la Réserve marine), pentes du large comprises. L'étude du platier de La Saline (Naim, Tourrand, Faure et coll., 2013) compte 74 espèces dans les années 1970 et 71 en 2009. Le labo montre les formes qui font le paysage, pas toutes les espèces.

| État | Coraux |
| --- | --- |
| Déjà là | *Acropora muricata*, *digitifera*, *humilis*, *hyacinthus* ; *Pocillopora verrucosa*, *damicornis* ; *Porites lutea*, *lobata*, *rus*, micro-atolls ; *Platygyra daedalea*, *Favites*, *Galaxea fascicularis*, *Millepora platyphylla* |
| Corrigé | Les lames de rose s'appellent *Montipora aequituberculata* et se font rares ; elles tenaient la place de *Montipora circumvallata* |
| Modelé mais jamais posé, corrigé | *Fungia fungites* |
| Ajouté | *Montipora circumvallata*, *Pavona divaricata*, *Pavona decussata*, *Pavona varians*, *Acropora tenuis*, *Acropora abrotanoides*, *Porites nigrescens*, *Psammocora contigua*, *Leptoria phrygia*, *Goniastrea retiformis*, *Cyphastrea*, *Millepora exaesa*, *Sinularia* (corail mou) |
| Ajouté le 24 décembre | *Acropora austera*, *cytherea*, *robusta*, *gemmifera*, *hemprichii*, *Pavona frondifera*, *cactus*, *venosa*, *Goniastrea pectinata*, *Montipora edwardsi*, *Millepora tenera*, *Dipsastraea* (ancien *Favia*) |
| Dans l'île, place dans le lagon non trouvée | *Goniopora*, *Astreopora*, *Hydnophora*, *Echinopora*, *Turbinaria*, *Lobophyllia*, *Tubastraea*, *Sarcophyton*, *Lobophytum*, gorgones, corail noir |
| Disparu du platier de La Saline en 2009 | *Stylophora* : pas ajouté, exprès |

Parts de chacun : au plus près des relevés (*Montipora circumvallata* 58 % et *Porites rus* 19 % du corail vivant à Planch'Alizés, *Acropora muricata* 52 % au Toboggan, 1993-2002), sans les reproduire. Repères : tailles, couleurs. *Pavona divaricata*, *Montipora circumvallata* et *Goniastrea retiformis* sont modelés d'après une seule photo libre, prise ailleurs. Liste rouge (UICN France, 2020) : *Acropora abrotanoides* et *hyacinthus* en danger ; *A. muricata*, *A. tenuis* et *Pavona decussata* quasi menacés.

Les douze du 24 décembre viennent des mêmes relevés du platier. Formes et couleurs sont des repères, à faire relire par la Réserve marine. Photos libres regardées pour onze d'entre eux (beaucoup prises hors de l'île). Pour *Montipora edwardsi* aucune photo n'a été trouvée : forme d'après une description écrite (colonnettes basses, serrées et soudées). *Dipsastraea* est montré au genre, sans espèce. Leur Liste rouge n'a pas été relue : la fiche n'en affiche pas.

Après `coraux.py`, `lointain.cjs` et `ranger.cjs` réécrivent aussi les autres modèles : remettre ceux qu'on n'a pas refaits (`git checkout`).

## Des coraux qui tiennent (23 décembre 2026)
KWélafé a vu des coraux flotter. Mesuré sur les triangles, avant correction :
- environ 650 petites pièces (débris de branches, algues, oursins, vers sapins) étaient en l'air, jusqu'à 60 cm : elles se posaient sur une demi-boule imaginaire et non sur le vrai corail ;
- des bourgeons ou des branches étaient détachés de leur corail dans douze modèles, surtout à moyenne distance (27 % des triangles de *Pocillopora damicornis*), et un bloc de roche avait un morceau à part ;
- le pied du corail table ne touchait son plateau que d'un coin (corrigé dans Blender) ;
- les coraux à branches sortaient du sable nu, sans support ni ombre : plantés, mais l'œil les voyait flotter.

Maintenant `D.asseoir(mailles, sol)` pose chaque pièce sur le modèle dessiné, `detaches.cjs` ramène les morceaux au contact (ou les retire au-delà de 2 cm), chaque corail, hors gros massifs et coraux champignons, a un socle de roche morte (`D.socles()`), et `D.contact(pas)` donne au sable l'ombre des pieds. Le bas des branches est brun. La forme des socles et leur teinte sont un choix d'image, pas un relevé.

## Rien ne se traverse (version 1.1, 23 décembre 2026)

Demande de KWélafé : plus de poisson dans le corail ni dans le sable. Avant, les poissons évitaient un dôme imaginaire posé sur chaque corail. Maintenant :

- **le corail est le vrai modèle** : à l'ouverture, `champ(maille)` fabrique pour chaque forme une petite carte des distances (positive dehors, négative dedans), sur le modèle le plus fin, une par image pour ne pas bloquer ;
- **le corps est relevé sur la peau** du poisson en boules, du museau à la queue, nageoires non comprises ;
- le poisson s'écarte avant de toucher, se glisse entre les branches, et ne se pose que là où il tient sur toute sa longueur ; la nuit il dort contre le corail ;
- contre le corail, la houle ne le balance plus ;
- deux poissons s'écartent selon leur vraie épaisseur ;
- l'herbe et les algues s'écartent au passage, les vers sapins rentrent dans leur tube quand on les approche ;
- la caméra n'entre ni dans un corail, ni dans le sable, ni dans un poisson (`L.oeil`) et cherche une vue dégagée quand on choisit un poisson (`L.voir`) ;
- 121 coraux sur 1 602 et 32 oursins, plantés à travers un voisin, sont ôtés (`outils/lagon-blender/emboites.cjs`, à rejouer si le décor change). Les dalles de beachrock se recouvrent exprès.

Mesure indépendante du module, sur les modèles, à la place où le poisson est dessiné (`node tests/contacts-lagon.cjs 40 10.5`), en part des relevés :

| Entré de plus de 3 mm | Avant, jour | Après, jour | Avant, nuit | Après, nuit |
| --- | --- | --- | --- | --- |
| Au cœur d'un corail | 2,3 % (pire 365 mm) | 0,02 % (13 mm) | 5,0 % (400 mm) | 0,3 % (16 mm) |
| Une branche dans le corps | 1,3 % (54 mm) | 0,6 % (17 mm) | 6,0 % (43 mm) | 1,4 % (22 mm) |
| Le sable | 3,7 % (95 mm) | 0,1 % (7 mm) | 3,3 % (37 mm) | 0 % (3 mm) |
| Un autre poisson | 0,4 % (15 mm) | 0,1 % (23 mm) | 1,7 % (21 mm) | 0,04 % (8 mm) |

Le calcul ne coûte pas plus qu'avant sous Node (5,3 ms par pas contre 5,0 pour 784 poissons), mais préparer les cartes prend environ trois secondes de calcul en tout au chargement ; rien n'est mesuré sur iPhone ni iPad. Restent : des contacts courts entre les branches, les nageoires, qui peuvent toucher, les capucins qui fouillent le sable et les murènes dans leur trou, exprès. `?contacts=0` revient à l'ancien évitement.

## Les proportions, mesurées par nous (23 décembre 2026)

Accord de KWélafé. Avant, la hauteur, la tête, l'œil et la place des nageoires venaient de FishBase, dont la licence interdit la vente. Chaque espèce est maintenant mesurée sur une photo de profil d'un vrai spécimen, publiée par GBIF : 165 photos en CC BY 4.0 et une en CC0, dont 143 du SAIAB (Afrique du Sud) et 16 du Muséum national d'histoire naturelle ; 60 poissons photographiés à Maurice, 27 aux Seychelles, 26 en Afrique du Sud. La page, l'auteur et la licence sont dans `outils/lagon-blender/mesures.json` et dans `references.json` (`photosMesurees`). Les photos ne sont pas copiées.

- Écart médian avec les anciennes mesures, en part de la longueur du corps : hauteur 3 %, tête 2,5 %, œil 1 %, départ de la dorsale 2,6 %, de l'anale 3,1 %.
- La silhouette de chaque modèle a été posée sur sa photo et comparée à l'œil ; les fronts et gorges des papillons, du cocher, de l'idole des Maures, des chirurgiens à voile et des coffres ont été suivis point par point.
- Un seul poisson mesuré par espèce : un autre individu peut être un peu plus haut ou plus long. Les mesures sont prises à la main.
- *Dascyllus abudafur* est mesuré sur sa sœur *D. aruanus* : aucune bonne photo libre de profil trouvée. *Canthigaster petersii*, *Stegastes punctatus*, *Stegastes nigricans* et *Plectroglyphidodon randalli* sont mesurés sur des photos prises sous l'eau, moins précises.
- Repères : départ des nageoires des murènes et du porc-épic, seconde dorsale de l'athérine, longueur et forme des nageoires (par famille).

Un test refuse toute photo mesurée dont la licence ne permet pas la vente.

## Sources

- Proportions : photos de spécimens du SAIAB, du MNHN et d'autres collections, par GBIF, CC BY 4.0 et CC0.
- Présence : INPN, ZNIEFF 04M000059, 04M000061, 04M000060, 04M000058 ; Letourneur et coll., *Cybium*, 2004 ; Liste rouge des poissons de La Réunion, 2022 ; iNaturalist.
- Coraux : Naim, Tourrand, Faure et coll., *Atoll Research Bulletin* 596, 2013 ; Parc marin, cartographie des récifs (Office de l'eau, étude 1091) ; fiches habitats de la DEAL ; liste de la Réserve naturelle marine ; UICN France, Liste rouge des coraux, 2020 ; iNaturalist (photos regardées).
- Milieu : Bouchon, 1978 (lumière) ; fiches ZNIEFF (profondeurs, herbier) ; CRPMEM de La Réunion ; Réserve naturelle marine.
- Repas : Parravicini et coll., 2020, https://doi.org/10.1371/journal.pbio.3000702 (CC BY 4.0) ; Genin et coll., 2024, https://doi.org/10.3389/fmars.2024.1330477 (coup de bouche, autres espèces).
- Nage : Korsmeyer, Steffensen et Herskin, 2002, https://doi.org/10.1242/jeb.205.9.1253 ; Walker et Westneat, 2002, https://doi.org/10.1093/icb/42.5.1032 ; Domenici et Blake, 1997, https://doi.org/10.1242/jeb.200.8.1165 ; Tytell et Lauder, 2004, https://doi.org/10.1242/jeb.00968 ; Bainbridge, 1958 ; Videler et Hess, 1984 (forme de l'onde, citée d'après des articles plus récents, article d'origine non rouvert).

## Limites

- Le lagon est inventé et resserré : une soixantaine de mètres de la plage à la barrière, contre 100 à 500 en vrai, avec tous les poissons réunis le même jour. Ce n'est pas un lieu, et la répartition par milieu est simplifiée.
- Une seule robe pour 138 espèces sur 166. Fidélité jugée à l'œil sur des photos.
- Territoires, distances, rythmes et vitesses de croisière : repères.
- La houle ne déferle pas vraiment sur la barrière : une crête et de l'écume dessinées.
- Sons fabriqués, mesurés et pas écoutés ; les voix des soldats sont si graves que le haut-parleur d'un iPhone ou d'un iPad les rendra faiblement.
- Coraux nommés au genre ou à une espèce type : ce n'est pas un guide d'identification des coraux.

## Tests

`tests/kwfx-lagon.test.cjs` (calcul et modèles), `tests/contacts-lagon.cjs` (mesure des contacts), `tests/kwfx-lagon-labo-browser.cjs` (labo, paysage et portrait), `tests/directeur-lagon-browser.py`. Captures : `tests/captures-lagon/`.

## Version 1.4 : un vrai fond (23 décembre 2026)
`KwFX_LAGON.site({ H, dur, n, pas, mer, cap, x, z, coraux, couvre, halimede, habitants, anemones })` donne un relief mesuré à `creer({ site, eauDe })`. Le peuplement suit la profondeur ; sur une pente, la colonie se penche avec la roche (`c.inc`). Nouvelle conduite `banc` (pleine eau), fiche `anemone: true`, habitant `anemone0`. `KwFX_EAU_VIVE` accepte `eau: { absorbe, couleur }`. Sans ces options, le lagon de La Réunion est le même. Premier usage : la plongée aux îles Éparses.

## Jeunes, femelles et mâles (version 1.6, 23 décembre 2026)

Demande de KWélafé. 34 robes de plus pour 28 espèces : 18 jeunes, 15 femelles et un mâle. Une seconde robe n'a été faite que là où elle change vraiment et où des photos libres la montrent. La fiche d'un poisson porte des boutons « Mâle », « Femelle », « Jeune » ; un bouton en montre un au hasard.

- **Données** : `jeux/lagon-labo/formes.js` (`KwLagonFormes`), fabriqué par `outils/lagon-blender/fiches_formes.py` depuis `formes.txt`. Robes dans `robes_e.py`, modèles par `poissons_formes.py` (`poissons-formes-jeunes.glb`, `poissons-formes-adultes.glb`, `.blend` gardés), puis `alleger.cjs` et `ranger.cjs`.
- **Dans un jeu** : `creer({ fiches: KwLagonPoissons.concat(KwLagonFormes) })`, puis `L.poissons()` avec les deux lots. Sans eux, le lagon est celui d'avant. `L.etat()` compte à part `formes` et `formesPretes`.
- **Vie** : une fiche avec `avec` suit le groupe de l'adulte (mêmes haltes, même route). Les jeunes vivent de leur côté.
- **Photos regardées** : iNaturalist, CC0 et CC BY seulement, auteurs et pages dans `references.json` (`formes`). Aucune n'est copiée.
- **Sources** : chez les labres et les perroquets, des femelles deviennent mâles (Hodge, Santini et Wainwright, 2020, https://doi.org/10.1086/708764). Le labre-oiseau a été suivi sur un récif de La Réunion : tantôt un mâle et ses femelles sur un territoire, tantôt des mâles qui paradent côte à côte (Desvignes, Bourjon et Chanet, 2018, https://doi.org/10.1016/j.crvi.2017.11.004). Résumés lus sur PubMed, articles entiers non lus.
- **Repères** : tailles, nombre par groupe, place dans le lagon, proportions des jeunes (œil plus gros, tête plus longue) relevées à l'œil. Le groupe autour d'un mâle est appliqué à toutes les femelles du labo, alors qu'il n'est lu que pour le labre-oiseau.
- **À savoir** : la robe « femelle » est aussi portée par de petits mâles. Chez l'épibule, toutes les femelles ne sont pas jaunes. La femelle de la girelle-paon hublot se confond avec celle de la girelle-paon à échelles, qui n'est pas faite. Les jeunes rayés de plusieurs perroquets se ressemblent : celui du labo est rangé avec le perroquet marguerite.
- **Pas fait, faute de photo sûre** : femelle du perroquet à tête ronde, mâle du coffre jaune.

## Le son (23 décembre 2026)
Dans la page du labo (`SON` dans `labo.js`), le module n'en a pas. Rien avant un toucher, aucune voix humaine, bouton « Son », `?son=0` coupe. Hors de l'écran, le son s'arrête avec les images.

- Sous l'eau le récif crépite, plus fort près du corail et la nuit ; au-dessus, la plage et la houle, selon le vent et la barrière.
- Chaque bouchée s'entend là où elle est (`V.evenements`) : le perroquet râpe, les autres broutent. Happer du plancton ne s'entend pas.
- Voix, à moins de 2,60 m : les demoiselles le jour (*Dascyllus*, *Abudefduf*, *Stegastes* : claquements et trilles, Parmentier et coll., 2010), les soldats et écureuils surtout la nuit (80 à 130 Hz, 4 à 11 battements, Parmentier et coll., 2011, Frontiers in Zoology 8:12, espèces d'ailleurs). Pour les autres demoiselles du labo (*Chromis*, *Plectroglyphidodon*, poissons-clowns), et pour le rythme des appels partout : repère.
- Quatre sons repris (récif et broutage de Mayotte, plage et nage du Bestiaire), trois prises ElevenLabs découpées en huit (`outils/lagon-sons/`). `python3 outils/lagon-sons/ranger.py` refait `sons/lagon.mp3` et la ligne `const SONS` de `labo.js`.
- Aucun enregistrement de ce lagon : ces sons ne servent pas à apprendre la voix d'un poisson. Test : `tests/lagon-son-browser.cjs`.

## La houle qui casse sur la barrière (version 1.7, 24 décembre 2026)
Demande de KWélafé. `creer({ lames: { hauteur, periode } })` remplace la bande d'écume par de vraies vagues (lieu « réunion » ; sans l'option, rien ne change). Labo : scènes « La vague qui casse », « Sous la vague », « La houle australe », curseurs « Houle au large » et « Une vague toutes les », `?lames=0` coupe.

- **Calcul moyen** : `KwFX_LAGON.barriere({ hauteur, periode, maree })`, sur le profil du récif de La Saline (pente 1/15, crête à 30 cm, capteur du platier 280 m derrière). Indice de déferlement 0,55 et frottement 0,2, les valeurs de l'article, sans autre réglage. Ce n'est pas une prévision.

| Houle | Reste sur le platier : calcul / mesure | Montée de l'eau : calcul / mesure |
|---|---|---|
| 1,4 m, 10,9 s (moyenne) | 8 cm / 4 cm | 20 cm / 25 cm |
| 2 m, 13,9 s | 10 cm / moins de 10 cm | 29 cm / 35 cm (droite de l'article) |
| 4,2 m, 13,6 s | 14 cm / jusqu'à 20 cm | 56 cm / 76 cm (droite de l'article) |
| 4,7 m, 11,7 s, marée basse | 9 cm / 20 cm au plus | 61 cm / 86 cm |

La montée calculée est trop basse d'un cinquième à un tiers.

- **Vague par vague** : `KwFX_LAGON.lames()` : la vague gonfle, casse à 0,78 fois la profondeur, sa lèvre tombe comme une pierre, le rouleau s'use. Les grosses arrivent par séries. Sur la coupe resserrée du labo elle s'use plus vite par mètre, sinon elle entrerait dans le lagon.
- **Dessin** : une nappe par vague, qui suit sa crête et peut se retourner ; mousse gardée en mémoire sur l'eau ; embruns et bulles. `KwFX_EAU_VIVE` 1.2 : `A.lames()` et `A.peau()`, sans effet si on ne s'en sert pas.
- **Son** : une prise ElevenLabs (`outils/lagon-sons/vague-origine.mp3`), jouée quand la lèvre touche l'eau.
- **Repères** : forme du tube, vitesse d'usure dans le labo, séries, irrégularité des crêtes, mousse, embruns. Pas de marée, de courant de sortie, ni d'eau qui monte à l'image ; les poissons ne changent pas de conduite quand la houle grossit.
- **Source** : Bruch, Cordier, Floc'h et Pearson, « Water Level Modulation of Wave Transformation, Setup and Runup Over La Saline Fringing Reef », JGR Oceans 127, 2022, https://doi.org/10.1029/2022JC018570 (chiffres repris, aucune figure ni donnée copiée).
- Non Stable, mesuré dans Chromium (rendu logiciel) seulement, fluidité non mesurée, son non écouté, non testé sur iPhone/iPad.

## Le lagon tel qu'on le filme (version 1.8, 31 décembre 2026)
Demande de KWélafé : regarder des vidéos du lagon de La Réunion pour améliorer l'aspect de « Grandir dans le lagon ». Option `creer({ nature: { fourres, debris, holothuries, brun, gravats }, filets, eauDe })` ; **sans elle, rien ne change** pour le labo, Mayotte, les Éparses et le récif vivant.
- `fourres` : cornes de cerf serrées en fourrés ; `brun` (0 à 1) : corail brun d'algues, bouts clairs, creux sombres.
- `debris` : morceaux de corail en volume ; `gravats` (0 à 1) : petits bâtons de corail cassé dans la matière du sable ; `holothuries` : concombres de mer noirs en plus.
- `filets` (0 à 1, `KwFX_EAU_VIVE` 1.3) : les reflets du soleil au fond deviennent des fils fins.

Vu, image par image, jamais copié : [lagon de l'Hermitage, avril 2016, Reef Check France](https://www.grida.no/resources/8746) (pendant un blanchissement) ; [« Korallenriff Réunion », Fabian Ebi, L'Ermitage-les-Bains, 2012](https://vimeo.com/54431370) ; [vue à 360° sous l'eau à L'Étang-Salé, Jean-Jacques Giordan](https://www.giordan.fr/vv/lieux/sous-l-eau/). YouTube n'a pas pu être ouvert. Une caméra corrige les couleurs toute seule : les teintes et les quantités sont des repères réglés à l'œil, à faire relire par la Réserve marine. Coût non mesuré sur iPhone et iPad.

## Version 1.9 : emmener des compagnons (31 décembre 2026)
`L.vie.accompagner(i, { x, y, z, v, cap, fond })`, à redonner à chaque image : le poisson `i` rejoint cette place (vitesse `v` au plus, en m/s), suit la vitesse `fond` du groupe dans le sens `cap`, et garde ses virages, l'évitement du corail et des voisins. `accompagner(i, null)` lui rend sa vie. Sans appel, rien ne change. Premier usage : « ton banc » de Grandir dans le lagon.

## Version 1.10 : la marée et la houle qu'on règle (1er janvier 2027)
`L.maree(h)` déplace le niveau de la mer de h mètres (garder h entre -0,18 et 0,30), `L.maree()` le rend ; `L.houler(k)` grossit le clapot. Surface, poissons, herbes, plancton et caméra suivent (`KwFX_EAU_VIVE` 1.4 : `A.maree`, `A.houler`). Sans ces appels, rien ne change pour les autres labos. Ce n'est pas un calcul de marée. Premier usage : Grandir dans le lagon.
