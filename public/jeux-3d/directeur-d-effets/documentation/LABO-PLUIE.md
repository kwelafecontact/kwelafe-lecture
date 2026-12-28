# Labo « Pluie » (28 décembre 2026)

Page `jeux/pluie-labo/` (atelier, pas un jeu : ni score, ni récompense, ni voix), module `KwFX_PLUIE` 1.0 (`jeux/paille-en-queue/lib/commun/kwelafe-fx-pluie.js`), option `pluie` du Cœur, onglet « Pluie » du Directeur d'effets. Aucun moteur modifié, aucun jeu branché, Letchi Express non touché.

**Les six lots sont faits** : la chute et les types de pluie, le choc et les éclaboussures, l'eau qui glisse et les matières mouillées, les flaques et les récipients, ce qui tombe dans l'eau et l'eau poussée, les scènes et le son.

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

```js
P.mouiller(matiere, { boit: 1, lisse: 0.3, coule: 0 });             // une MeshStandardMaterial de la scène : boit (elle fonce), lisse (elle brille), coule (filets sur une pente)
P.detremper(0); P.temps = 300;                                      // repartir du sec ; accélérer le séchage (le dire à l'écran)
const W = KwFX_PLUIE.paroi({ THREE, parent }); W.poser(objet, 'vitre'); W.pencher(90); W.pluie(45); W.deposer(x, z, 4); // de tout près
// à chaque image : W.maj(dt); W.dessiner(renderer); puis le dessin de la scène. W.retirer() rend l'objet et sa matière d'origine
```

```js
const F = KwFX_PLUIE.flaques({ x, z, l, p, pas: 0.08, sol: (x, z) => hauteur, dedans, dur, couvert });  // calcul pur, sans image
F.pleuvoir(45, dt); F.couler(dt); F.liste(); F.creuser(xa, za, xb, zb, { fond }); F.compte;               // litres reçus, bus, séchés, sortis
const V = KwFX_PLUIE.recipient({ profil: [[0.1087, 0.028], [0.1435, 0.258]] }); V.plein(45); V.niveau();   // du fond au bord, en mètres
const K = KwFX_PLUIE.bassin({ THREE, parent, pluie: P, flaques: F, terre: matiere, qualite, plancher });   // le rendu
K.poser(V, objet, { x, z, y }); K.toit(a, b, egouttoir); K.vite = 60;                                      // à chaque image : K.maj(dt); K.preparer(renderer, scene, camera)
```

```js
const C = KwFX_PLUIE.cuve({ l: 1.54, p: 1, fond: 0.4, bord: 0.08, sol: (x, z) => fond });   // calcul pur ; nx et nz : puissances de deux
const b = C.lacher({ nom, masse, volume, demi: [x, y, z], rugueux: 0.4 }, x, z, hauteur, vitesse); C.pousser({ x, z, angle, large: 0.4, sous: 0.15 }); C.avancer(dt); C.niveau(); C.compte.deborde;
const V = KwFX_PLUIE.remous({ THREE, parent, pluie: P, cuve: C, place: [x, y, z], qualite }); V.lier(b, objet3D); V.immerger(matiere);   // à chaque image : V.maj(dt), puis V.preparer(renderer, scene, camera)
```

## L'eau qui déborde et l'eau renversée (28 décembre 2026)
- Le bassin dit de quel côté il déborde (`debordement().cotes`). L'eau descend en voile sur la pierre, file sur la dalle, puis va dans la terre : elle y fait des flaques, la terre en boit et fonce, même au soleil. La terre battue va maintenant jusqu'au lavoir (contour imaginé, comme le reste de la kour).
- « Renverser le seau » (ou la bandèz, selon la vue) : il bascule sur le bord de son pied. Ce qu'il peut encore tenir est calculé d'après sa forme et son angle ; le reste passe le bord (formule du déversoir), tombe et court sur la terre avec son élan. Puis il se relève, vide. S'il était vide, l'écran dit qu'on l'a rempli au lavoir.
- Le fût ne se renverse pas : plein, il pèse plus de 200 kg.
- « Tout vider » remet la kour à sec d'un coup, sans verser.
- Durée de la bascule (1,5 s), taille des gouttes qui sautent et couleur de la terre mouillée : repères.


## Les gouttes s'arrêtent à la surface (version 1.2, 28 décembre 2026)
Signalé par KWélafé : des gouttes traversaient l'eau et touchaient le fond. Trois causes : le bassin du lavoir manquait dans la carte d'abri, cette carte gardait l'ancien niveau d'un récipient qui se remplit, et la goutte n'était effacée que 6 cm trop bas. Maintenant `P.eaux(cle, [{ x, z, r, y }])` donne la hauteur exacte de chaque eau à chaque image ; le trait de pluie est coupé à la surface, le choc, les gouttelettes et les ronds s'y font. Contrôle : `KwPluieLabo.sousEau()` met l'œil sous l'eau et compte ce qui se voit tomber (bassin 26 634 points avant, 0 après ; seau 45 253 avant, 0 après). Limites : huit eaux au plus à la fois ; pour une flaque, la hauteur vient de la carte d'abri, refaite quand la flaque a grandi.

## Lot 6 : les scènes et le son
```js
const O = KwFX_PLUIE.oreille({ fichier: 'sons/pluie.mp3', table: KwPluieSons });   // rien ne se charge avant demarrer()
bouton.onclick = () => O.demarrer();                                                // toujours depuis un toucher
const S = KwFX_PLUIE.ecoute({ R: 45, genre: 'orage', oeil: [0, 1.7, 4], droite: [1, 0], lieux: [{ matiere: 'tole', centre: [0, 3, 0], rayon: 4 }] });
S.filet = { gain: 0.6, note: KwFX_PLUIE.colonne(videAuDessusDeLEau, rayon) };       // le fût chante
O.maj(S);                                                                           // à chaque image ; plus d'image depuis une seconde : silence
O.jouer('ploc', { hz: KwFX_PLUIE.ploc(4.6), gain: 0.5 });                           // une goutte de 4,6 mm dans l'eau
```
- Quatre scènes (`jeux/pluie-labo/scenes.js`) : une averse d'été, la nuit sous la tôle, le voyage d'une goutte, le lavoir sous la pluie ; 22 plans, une légende par plan. Toucher l'image l'arrête.
- Aucun son créé. Quatorze bruitages de la sonothèque, coupés et mis au même niveau dans un seul fichier par `python3 -I outils/pluie-sons/ranger.py` ; le vent et le tonnerre restent à `KwFX_METEO.ambiance`, dont la pluie est coupée. Ce sont des bruitages, pas des enregistrements faits dans l'île.
- Corrigé : couper le son puis le remettre rendait le labo muet, et le son continuait quand le labo quittait l'écran.

| Ce qu'on entend | Preuve |
| --- | --- |
| Force d'une pluie : somme des chocs, chaque goutte comptant pour le carré de son élan | Calcul à partir des tailles et des vitesses ; écart resserré pour rester audible (**repère**) |
| Voix de la tôle, des feuilles, de la terre, de l'eau l'une par rapport à l'autre | **Repères** |
| Le « ploc » vient d'une bulle d'air | Phillips, Agarwal et Jordan, 2018, *Scientific Reports* 8, 9515 |
| Bulle toujours entre 0,8 et 1,1 mm, jamais entre 1,1 et 2,2 mm, de 2 à 10 kHz pour les grosses gouttes | Medwin et coll., 1992 ; courbe entre 2,2 et 4,6 mm : **repère** |
| Note du fût : quart d'onde de l'air au-dessus de l'eau | Acoustique d'un tuyau fermé en bas, calcul |
| Son au ralenti, moins grave qu'il ne devrait l'être | Choix, dit à l'écran |

## Lot 5 : ce qui tombe dans l'eau, et l'eau qu'on pousse
- Section « Ce qui tombe dans l'eau » : un bassin de lavoir, six objets du Labo moteur avec leur vrai poids (galet, coco sec, mangue, pierre ponce, bois de tamarin, bois de fer), lâchés de 5 centimètres à 2 mètres, d'un bouton ou en touchant l'eau.
- L'objet ouvre un trou, une couronne se lève, l'air se referme derrière lui, une colonne remonte, des gouttes retombent, des bulles montent. Il coule ou il flotte, roule sur la pierre à laver, cogne ses voisins, et l'eau monte de la place qu'il prend.
- « Pousser l'eau » : une planche suit le doigt ; l'eau monte devant, baisse derrière et résiste (la force est écrite). « Pousser en cadence » suit le rythme propre du bassin (1,7 seconde) : rempli à ras bord, il déborde.
- On voit au travers de l'eau (le rayon se brise), le jardin s'y reflète, les vagues rassemblent la lumière au fond. En qualité légère, ni l'un ni l'autre : une eau simplement transparente.
- Bassin, pierre à laver et planche : `outils/pluie-blender/lavoir.py` (`.blend` gardé, `modeles/lavoir.glb`).

| Chose | Preuve |
|---|---|
| Vitesse de chaque vague, rebond sur les bords, ballottement | Théorie linéaire de l'eau de profondeur finie, résolue exactement ; eau conservée (tests) |
| Flotter ou couler, hauteur qui dépasse, montée de l'eau | Archimède, avec les poids de `KwFX_CORPS`, dont coco, mangue et bois de fer sont des **repères** |
| Temps de fermeture de la poche d'air | Duclaux et coll. (2007), lu dans un article qui le cite |
| Un objet lisse ne fait de poche qu'à 7 ou 8 m/s | Duez et coll. (2007), *Nature Physics* |
| Forme de la loi pour la colonne d'eau | Li et Li (2024), arXiv 2412.16508 ; la constante est un **repère** |
| Montée des bulles | Clift, Grace et Weber (1978), cités de tête |
| Hauteur de la couronne, effet d'une surface rugueuse, nombre de gouttes et de bulles, mousse, amortissement | **Repères** |
| Lavoir de Casabona : 1932, 250 m, 120 bassins | Notice PA97400081 du ministère de la Culture |
| Taille d'un bassin (1,62 sur 1 m) et profondeur | **Estimées** |

Le bassin est posé dans la kour imaginée, il n'y est pas à sa vraie place. Le calcul ne sait pas faire un rouleau : une vague trop raide est rabattue et devient de la mousse. L'eau passée par-dessus bord est comptée mais ne mouille pas la terre. Les objets n'éclaboussent pas la caméra.

## Lot 4 : l'eau qui remplit
- Section « Les flaques et les seaux » : la flaque, le seau, le fût sous le bord du toit, la bandèz ; vraie vitesse, 60 fois plus vite (écrit à l'écran), « Passer 30 minutes », « Tout vider », « Creuser une rigole » avec le doigt.
- La kour a de vrais creux. L'eau y descend case par case, la terre en boit, le reste monte jusqu'au passage le plus bas puis s'en va vers l'herbe. Une rigole creusée jusqu'à l'herbe vide la flaque (de 52 à 10 litres dans le test).
- Chaque récipient a sa contenance, calculée sur son modèle ; il prend la pluie de son ouverture et, sous le toit, la part du bord qu'il couvre, puis il déborde dans la kour. À 45 mm/h, le seau met près de quatre heures à se remplir.
- L'eau ne se perd pas : reçue + versée = posée + bue + séchée + sortie (tests). Le remplissage accéléré arrive au même niveau que le vrai, à 4 mm près.
- L'écran rappelle de vider ce qui garde l'eau, à cause des moustiques (ARS La Réunion : au moins une fois par semaine).
- Fût et seau : `outils/pluie-blender/recipients.py` (`.blend` gardé, `modeles/recipients.glb`, photos regardées dans `references.json`). Bandèz et marmite : objets de Villèle du labo Objets 3D, non modifiés.

| Chose | Preuve |
|---|---|
| Eau qui coule d'une case à l'autre | Bates, Horritt et Fewtrell (2010) ; lissage de de Almeida et coll. (2012), sans lui une flaque pleine se met à ballotter toute seule. Méthodes connues, articles non rouverts |
| Niveau de débordement d'un creux | Barnes et coll. (2014) |
| Fût de 216,5 litres | Fût normalisé (ISO 15750-1), chiffre cité de tête ; hauteur calée sur la contenance |
| Seau de 12 litres (11,6 calculés) | Taille **estimée** d'après les proportions d'une photo |
| Bandèz et marmite | Mesurées sur les modèles du labo Objets 3D |
| Creux de la kour, eau que la terre boit (45 puis 8 mm/h), rugosité, terre dans l'eau | **Repères** |

Aucune des deux photos (seau, fût) n'est prise à La Réunion. Il n'y a pas de soucoupe de pot : aucune photo libre trouvée.

## Lot 3 : l'eau qui glisse, la matière qui se mouille
- « Où glisse l'eau ? » : tôle, vitre, feuille de songe, bois, basalte ou terre rouge, à leur vraie taille, sur un support qu'on fait pencher de 0 à 90 degrés. On touche la surface pour y poser une goutte, on fait pleuvoir dessus, on fait sécher.
- Chaque goutte s'accroche, part quand elle est assez grosse, serpente, laisse un film et des perles, ramasse celles qu'elle croise et tombe du bord. L'eau se conserve : reçue = posée + tombée + bue + rejaillie + séchée (tests, à un milliardième près).
- La forme de l'eau est peinte dans une image que la matière du morceau lit : elle bombe, brille, grossit ce qu'elle couvre. Sur la vitre, chaque goutte montre le jardin à l'envers. Sur la feuille, les perles sont de vrais volumes.
- La kour : le sol se couvre de taches rondes, puis fonce, puis un film brille ; l'eau court en filets sur le toit ; le bas des murs reçoit ce qui rejaillit ; ce qui est sous le toit reste sec (même carte d'abri que les gouttes). « Repartir du sec » et « Laisser sécher » (300 fois plus vite, écrit à l'écran).
- La fenêtre et le support viennent de `outils/pluie-blender/parois.py` (`.blend` gardé, `modeles/parois.glb`).

| Chose | Preuve |
|---|---|
| Angles de l'eau sur la feuille de songe (153 et 144 degrés) | Mesurés : Kumar et Bhardwaj, 2020, *Scientific Reports* 10, 935 (CC BY 4.0) |
| Ce qui retient une goutte | Furmidge (1962), facteur 24/pi³ d'ElSherbini et Jacobi (2006) |
| Couleur d'une matière mouillée | Lekner et Dorf (1988), d'après Ångström : calculée couleur par couleur, aucun réglage au goût |
| Nappe mince sur un toit | Nusselt |
| Angles des cinq autres matières, eau qu'elles boivent, épaisseur de la trace, zigzags, temps de séchage, largeur des taches, bas des murs | **Repères** |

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

## La roche à laver (28 décembre 2026)
Demande de KWélafé. Dans la kour, près de la flaque : un massif de moellons au mortier de chaux, une grande pierre plate, une brosse en coton maïs séché et un savon. Vue « La roche à laver » (`?vue=roche`), bouton dans le Directeur.
- **Publié** (Zinfos974 et Passions Réunion, août 2021) : pierre plate de 1 m sur 60 cm, incurvée pour que l'eau s'écoule, sur un bâti de pierres au mortier de chaux ; la laveuse derrière l'arête la plus haute ; brosse en coton maïs. Anaelle (L3 FLE, La Réunion) : savon et coton maïs.
- **Estimé d'après photos** : 80 cm de haut derrière, 74 devant (6 degrés), 9 cm d'épaisseur, 1,6 cm de creux, moellons, brosse, savon. **Aucune photo libre de droits trouvée** : elles ont été regardées, jamais copiées ; toutes les matières sont calculées.
- L'eau reçue (0,6 m²) suit le creux, goutte du milieu du bord bas et va dans la terre, comptée comme celle du toit. Elle n'y arrive qu'après avoir mouillé la pierre (0,5 mm retenu : repère).
- Modèle : `outils/pluie-blender/roche.py` (`.blend` gardé), rangé dans `jeux/objets3d-labo/objets/roche-a-laver/` (détail et version pour les jeux). Dans un jeu : `KwFX_OBJETS.charger(THREE, GLTFLoader, 'roche-a-laver', { niveau: 'jeu' })`. Pas de patine calculée, absente du labo des objets de Villèle (elle ne vient pas du musée).
- Le géranium de la kour est déplacé d'un mètre cinquante, dans ce labo seulement.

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
- Adresse : `?type=bruine|fine|alize|averse|orage|cyclone|fin`, `?vue=kour|varangue|toit|arbre|arc|course|sol|choc|flaque|seau|fut|bandez|lavoir|roche`, `?mat=tole|feuille|terre|pierre|bois|eau`, `?paroi=tole|vitre|feuille|bois|pierre|terre`, `?heure=`, `?lent=`, `?qualite=0|1|2`, `?pause=1`, `?chaine=0`.
- Depuis le Directeur ou un test : `KwPluieLabo.scene('averse')`, `.finir()`, `.ecouter(true)`, `.oreille().etat()`.
- Tests : `tests/kwfx-pluie.test.cjs`, `tests/pluie-labo-browser.cjs`, `tests/directeur-pluie-browser.py`.

## Limites
Mesuré dans Chromium (rendu logiciel) seulement, aucun chiffre de fluidité, non testé sur iPhone ni iPad, sons mesurés à la sortie mais pas écoutés, réalisme jugé à l'œil. Sur un appareil qui met plus d'une seconde par image, le son se coupe. La vue de tout près dessine la scène deux fois (transparence de l'eau) : à surveiller sur un vieil appareil. Une couronne reste une nappe régulière, elle ne se déchire pas vraiment. Le reflet des flaques est celui d'un miroir plat (absent en qualité légère). Sous l'eau versée, la terre ne se creuse pas ; l'herbe ne fonce pas. Les plantes de la kour ne se mouillent pas, sauf la feuille du banc d'essai. La trace d'une goutte ne creuse pas la terre. Coût mesuré en calcul logiciel, qualité légère : la kour environ 20 % plus lourde qu'au lot 2, la tôle ou la vitre de près environ deux fois la kour.

# Netteté des labos sur iPad et iPhone (`KwFX_NETTETE`, 27 décembre 2026)
Safari n'annonce que 2 ou 4 cœurs sur iPad et iPhone : 26 labos et les ateliers de l'établi prenaient ces appareils pour de vieux appareils et dessinaient une image floue. `KwFX_NETTETE.coeurs()` reconnaît un appareil Apple, `finesse([...])` part de la belle image, `veiller(renderer, { taille })` mesure la cadence et baisse d'un cran seulement si l'appareil ne suit pas. `KwFX_CHAINE`, `KwFX_VITRE`, `KwFX_METEO` et `KwFX_OMBRES` ont la même correction. Pas changés, parce que tous les jeux s'en servent : `kwelafe-fx.js`, gouverneur, compétences de performance, Unreal, flore3d, insectes3d. Tests : `tests/kwfx-nettete.test.cjs`, `tests/labos-nettete-browser.cjs` (iPad simulé). Cadence réelle non mesurée sur appareil.
