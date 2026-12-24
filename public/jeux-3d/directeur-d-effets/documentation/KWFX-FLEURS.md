# KwFX Fleurs : les fleurs péi du labo Plante 3D

Version 1.11, 24 décembre 2026 (lots 1, 2 et 3 le 22, lots 4 à 10 le 23, lot 11 le 24). Non Stable. Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad.

Demande de KWélafé : compléter la flore du labo des plantes à partir de la page https://randopitons.re/flore#foret, en commençant par les plantes à fleurs.

## Ce que contient le lot 1

Huit plantes à fleurs que l'on rencontre en forêt : fleur jaune (*Hypericum lanceolatum*), ambaville (*Hubertia ambavilla*), mahot rouge (*Dombeya reclinata*), petit tamarin des Hauts (*Sophora denudata*), petit bois de rempart (*Agarista buxifolia*), losto café (*Gaertnera vaginata*), calanthe (*Calanthe sylvatica*), longose jaune (*Hedychium gardnerianum*, envahissante).

- `jeux/paille-en-queue/lib/commun/kwelafe-fx-fleurs.js` (`KwFX_FLEURS`), option `fleurs` du Cœur, savoir inscrit par le module.
- `jeux/flore3d-labo/modeles/fleurs-pei.glb` : un seul fichier pour tous les organes (feuille, bouton, fleur, fleur sèche, fruit, écorce, tige, graine, plantule), en deux finesses.
- `jeux/flore3d-labo/fleurs-pei.js` : réglages « Vie, Mois, Faire pousser, La plante, Voir la fleur, Voir la feuille, La fiche et ses sources », en tête du panneau du labo. `?fleurs=0` les retire. `?plante=fp:fleur-jaune` ouvre directement une fleur.
- `outils/fleurs-blender/` : `matiere.py` (nervures, veines et écorce peintes par le calcul, aucune photo), `organes.py` (organes modelés dans Blender 5.3, `.blend` gardé), `alleger.cjs`, `references.json`.

`kwelafe-fx-flore3d.js`, `KwFX_PLANTES` et leurs plantes ne sont pas modifiés. Aucun jeu branché.

**Avec les plantes vivantes.** Le même jour, une autre session a créé `KwFX_PLANTES` (letchi, vacoa, vanille, frangipaniers), qui calcule l'eau et le sucre jour après jour. `KwFX_FLEURS` est plus simple : la forme vient de la lumière et de la sève par étapes, l'âge n'est pas en années, il n'y a ni bilan d'eau ni bilan de sucre, ni oiseau invité. Les deux vivent dans la même page sans se mélanger. Une espèce reprise un jour par `KwFX_PLANTES` pourra quitter ce module ; ses organes Blender restent utilisables.

## Lot 2 : sept arbres et arbustes de la forêt (22 décembre 2026)

Bois de corail (*Chassalia corallioides*), bois de Laurent Martin (*Forgesia racemosa*), quinquina pays (*Mussaenda landia*, appelé aussi *Bremeria landia*), mahot blanc (*Dombeya ciliata*), petit mahot (*Dombeya ficulnea*), joli cœur (*Pittosporum senacia*), change écorce (*Aphloia theiformis*).

- `jeux/flore3d-labo/modeles/fleurs-pei-2.glb` (3,8 Mo) : organes du lot 2, avec leur propre atlas de matières. Le labo ne charge un lot que si on choisit une de ses plantes. `KwFX_FLEURS.fiche(id).lot` dit lequel.
- `outils/fleurs-blender/organes2.py` : `python3 outils/fleurs-blender/organes2.py /tmp/o.glb`, puis `node outils/fleurs-blender/alleger.cjs /tmp/o.glb jeux/flore3d-labo/modeles/fleurs-pei-2.glb`.
- Ce que le module sait faire de plus : feuilles par trois mêlées aux feuilles par deux (bois de corail), feuilles sur deux rangs (change écorce), feuilles serrées au bout des rameaux (bois de Laurent Martin, joli cœur), tronc qui s'arrête et laisse les branches former un dôme, écorce lisse à bandes, écorce qui se soulève en plaques sur le vieux bois (change écorce), dessous de feuille roux (petit mahot), fleurs blanches ou roses selon le pied (petit mahot : changer la graine), fruits du bois de corail à trois âges sur la même grappe.
- De près, la caméra suit la fleur au vent : elle ne sort plus du cadre sur les grands arbres.
- Corrigé dans le lot 1 au passage : les lobes du losto café se recourbent vers le dehors, le dessus et le dessous de la feuille du mahot rouge étaient inversés, les rameaux finissent en pointe et non en tube ouvert.

## Lot 3 : sept fleurs des bords de route et des jardins des Hauts (22 décembre 2026)

Arum (*Zantedeschia aethiopica*), agapanthe (*Agapanthus praecox*), montbrétia (*Crocosmia × crocosmiiflora*), capucine (*Tropaeolum majus*), ti zanneau (*Fuchsia magellanica*), flambeau d'amour (*Fuchsia boliviana*), liane aurore (*Pyrostegia venusta*). Randopitons montre les deux fuchsias : ils y sont tous les deux.

**Ces sept plantes viennent d'ailleurs**, et six sont dites envahissantes à La Réunion ou signalées comme pouvant envahir. La fiche le dit, avec ce qu'il faut éviter. L'arum est toxique, l'agapanthe est soupçonnée de l'être.

- `jeux/flore3d-labo/modeles/fleurs-pei-3.glb` (3 Mo), organes `outils/fleurs-blender/organes3.py` (`.blend` gardé), même commande que le lot 2.
- Quatre façons de pousser de plus : la **touffe** (arum en rosettes sur un rhizome qui se divise ; agapanthe et montbrétia en éventails sur deux rangs, les feuilles de la montbrétia de champ comme chez les Iridacées), la **plante rampante** (capucine : des tiges qui courent, une feuille ronde dressée à chaque nœud), la **liane** (liane aurore : elle monte au poteau, suit les quatre fils d'une clôture, puis lance des rameaux qui retombent, un bouquet au bout), et l'**arbuste à fleurs pendantes** (les deux fuchsias, pour lesquels `axPend` et `termPend` tournent la fleur vers le bas).
- Les trois fichiers `fleurs-pei*.glb` ont été rangés autrement (données séparées, positions au 1/131072 de mètre, couleurs sans alpha) : un quart de moins une fois compressés, mêmes images à l'œil.
- La clôture (trois poteaux gris, quatre fils) est un support choisi pour le labo.
- L'arum et la capucine tournent leurs fleurs vers le côté éclairé. L'agapanthe est bleue ou blanche selon la graine. La capucine porte de l'orange, du rouge et du doré sur le même pied.
- Corrigé pour les trois lots : une longue tige raide se balance moins qu'une petite feuille (la fleur sortait du cadre), l'ombre d'un grand cornet mince part un peu derrière lui (la lumière le traverse au lieu de le rendre gris), et un organe très détaillé est montré en moins d'exemplaires à la fois (la liane et le mahot blanc sont plus légers de près).

## Lot 4 : sept fleurs du littoral (23 décembre 2026)

Patate à Durand (*Ipomoea pes-caprae*), manioc marron bord de mer (*Scaevola taccada*), veloutier (*Heliotropium foertherianum*), saliette (*Psiadia retusa*), lysimaque (*Lysimachia mauritiana*), lavangère (*Delosperma napiforme*), collier pope jaune (*Sophora tomentosa*).

**Quatre sont rares ou protégées** : veloutier (en danger critique à La Réunion), saliette (vulnérable), lysimaque (presque menacée), lavangère (protégée par l'arrêté du 6 février 1987). Leur fiche dit de ne pas y toucher et **ne donne aucun lieu** ; un test le vérifie. Les graines et les feuilles du collier pope sont toxiques.

- `jeux/flore3d-labo/modeles/fleurs-pei-4.glb` (3,5 Mo), organes `outils/fleurs-blender/organes4.py` (`.blend` gardé), même commande que le lot 2. `alleger.cjs` à la suite, comme pour les autres.
- Le **sol suit la plante** (`sol: 'sable-clair'` ou `'basalte'` dans la fiche, `KwFleursLabo.sol(v)`) : sable du lagon pour les plantes de plage, roche noire pour celles des falaises. Les matières viennent de `KwFX_TEXTURES`, éclaircies par `TEINTES` dans la page du labo : sans cela le sable paraît gris et la roche au soleil paraît noire. Les autres plantes gardent le gazon.
- **Branches courbes** (`c.courbe`) : entre ses deux bouts, une pousse suit une courbe au lieu d'un trait droit, et un rameau part de cette courbe. Les coudes des grosses branches sont arrondis par une boule de bois (`c.noeud`), et une branche ne s'amincit qu'après ses rameaux. Seul le lot 4 s'en sert : les trois premiers gardent le même calcul.
- Une grosse branche passe en détail fin avant un rameau proche : elle se voit de plus loin.
- Autres réglages nouveaux : `c.argent` (duvet qui renvoie la lumière avant la feuille : veloutier, collier pope), `c.ras` (une plante rampante se couche sans entrer dans le sol), `c.souche` (la racine en navet du lavangère, dont le sommet dépasse), tiges rampantes qui serpentent (`sinue`, `tas`, `fil`).
- La vue « plante entière » regarde de plus haut les plantes couchées (`vuePlante`).

## Lot 5 : sept fleurs des Hauts et des sommets (23 décembre 2026)

Branle vert (*Erica reunionensis*), branle blanc (*Stoebe passerinoides*), petite ambaville (*Hubertia tomentosa* var. *conyzoides*), velours blanc (*Helichrysum heliotropifolium*), thym marron (*Erica galioides*), ananas marron (*Astelia hemichrysa*), paille sabre (*Machaerina iridifolia*). Les deux dernières vivent surtout dans les forêts mouillées des Hauts.

- `jeux/flore3d-labo/modeles/fleurs-pei-5.glb` (5,7 Mo), organes `outils/fleurs-blender/organes5.py` (`.blend` gardé), même commande que les autres lots.
- **Ramille** (`c.gerbe`) : une bruyère porte des centaines de milliers de feuilles de 2 à 4 mm. L'organe posé est un petit bout de rameau modelé avec toutes ses feuilles, et le compte affiché est celui des vraies feuilles (114, 34 ou 52 par ramille).
- **Jupe** (`c.jupe`) : les feuilles mortes du velours blanc restent pendues au rameau. Elles ne font plus d'ombre et ne comptent plus.
- **Trois rangs** (`c.trio`) pour l'ananas marron, **feu** (`c.feu`) pour le thym marron dont une partie du feuillage vire à l'orange et au rouge en plein soleil, `cadre` pour reculer un peu la vue d'une plante étalée.
- Le sol est une roche noire pour les quatre plantes qui poussent sur la lave.

## Lot 6 : quatre orchidées et trois fougères de la forêt (23 décembre 2026)

Cynorkis pourpre, angrec strié, béclardie (« muguet »), ti carambole ; fougère tam-tam, langue de bœuf, fougère mariée. Organes `modeles/fleurs-pei-6.glb` (`outils/fleurs-blender/organes6.py`, `.blend` gardé), chargés seulement pour ce lot. `KwFX_FLEURS` 1.5.

- Trois façons de pousser de plus (`c.herbe`) : `perchee` (angrec, béclardie : tige courte sur l'écorce, feuilles sur deux rangs en éventail, racines grises à pointe verte, grappe à l'aisselle), `rhizome` (ti carambole : un bulbe et deux feuilles à chaque pas), `sapin` (fougère mariée : arceaux et tiges dressées). La branche moussue (`commun.support`) suit la même courbe dans le module et dans Blender : changer les deux ensemble.
- Une fougère n'a pas de fleur (`fougere: true`) : l'organe « fleur » est la fronde fertile, le bouton du labo devient « Voir les spores », la fiche n'a pas de calendrier et le mois ne change rien. La fougère mariée est un lycopode, la fiche le dit.
- Mesures : flores de Tardieu-Blot (tam-tam, langue de bœuf), révision de Bosser (béclardie), Pailler et Baider (ti carambole), Micheneau et coll. (angrec : floraison de janvier à mars, fécondé par le zoizo blanc).
- Nom corrigé : le ti carambole de La Réunion est *Bulbophyllum mascarenense* depuis 2020 ; Randopitons garde l'ancien nom, *B. nutans*.
- Statuts : aucune des sept n'est dans l'arrêté du 27 octobre 2017 ; la béclardie est quasi menacée (Liste rouge 2023). Aucun lieu dans les fiches des orchidées.
- Pièges rencontrés : une texture d'atlas ne se répète pas (elle déborde sur la voisine) ; un organe teinté par les pigments ne peut pas porter de brun, les frondes fertiles gardent donc leur propre couleur.

## Lot 7 : sept arbres et arbustes de la forêt sèche (23 décembre 2026)

Benjoin, bois de senteur blanc, bois puant, bois de judas, bois d'arnette (bois de reinette), bois d'olive noir, bois rouge. Organes `modeles/fleurs-pei-7.glb` (`outils/fleurs-blender/organes7.py`, `.blend` gardé), chargés seulement pour ce lot. Groupe « Arbres de la forêt sèche ».

- **Une feuille pour la jeunesse, une autre pour l'âge adulte** (`juv` dans la fiche : âge du changement, surface, rouge) : rubans rougeâtres du benjoin, doigts dentés du bois de senteur blanc, longs rubans à nervure rouge du bois puant et du bois rouge, folioles plus nombreuses du bois de judas. Une pousse née jeune garde sa feuille ; pendant le passage, les deux sont sur l'arbre. Le phénomène est décrit pour les Mascareignes par Friedmann et Cadet ; l'âge exact du changement est un repère.
- `avant` : le fruit du bois puant reste plus de six mois sur l'arbre ; sans cette option, le calendrier le prenait pour un bouton.
- Benjoin, bois de senteur blanc et bois puant sont protégés et en danger critique : la fiche demande de ne rien cueillir et ne donne aucun lieu (un test le contrôle).
- Les grands arbres sont montrés encore jeunes (benjoin 8 m, bois puant 5,8 m, bois rouge 5,8 m) et la fiche le dit.
- Une nervure rouge posée sur du vert tournait au noir : elle a une matière trois fois plus claire (`vif`).
- Floraison prouvée pour le benjoin, le bois de senteur blanc, le bois puant et le bois de judas ; « à confirmer » pour les trois autres. Pour le bois puant, deux collèges donnent des mois différents, la fiche garde les deux.
- Simplifié : 15 étamines au lieu de 30 à 40 sur le bois de senteur blanc, qui montre des fleurs mâles puis des fruits (dans la nature ils sont sur un autre pied).

## Méthode : les vraies règles, de vraies données, puis l'image obéit au calcul

1. **Lumière.** L'espace autour de la plante est découpé en cases. La lumière qui reste après une épaisseur de feuilles S vaut exp(-0,5 S) (Beer-Lambert).
2. **Sève.** À chaque pas, un nombre limité de bourgeons pousse, les mieux éclairés d'abord. Une branche qui ne pousse plus depuis deux pas meurt.
3. **Feuilles.** Paires croisées à 90° (fleur jaune, losto café), spirale à l'angle d'or (ambaville, mahot, petit tamarin, petit bois de rempart), deux rangs (longose, change écorce), par trois (une partie du bois de corail), rosette (calanthe).
4. **Bois.** Rayon à la puissance 2,15 à 2,3 = somme de ceux des rameaux (Léonard de Vinci). L'exposant est un repère.
5. **Couleur.** Chlorophylle, caroténoïdes, anthocyanes et brun retiennent chacun une part de la lumière. Les coefficients, sur trois couleurs, sont des repères réglés à l'œil : ce n'est pas le modèle PROSPECT.
6. **Calendrier.** Chaque inflorescence tire son mois dans la saison de l'espèce : bouton, fleur, fleur sèche (fleur jaune), fruit.
7. **Vent et contre-jour.** Le vent est une même fonction de la position pour le bois, les feuilles et les fleurs. La lumière qui traverse une feuille est coupée par l'ombre des autres.

L'âge est une étape de vie de 0 à 1 (graine, plantule, jeune plant, premières fleurs, grande, adulte), pas un nombre d'années : aucune durée de croissance n'a été trouvée dans les sources.

## Lot 8 : sept arbres et arbustes à belles fleurs (23 décembre 2026)

Takamaka (*Calophyllum tacamahaca*), bois jaune (*Ochrosia borbonica*), bois de pomme rouge (*Syzygium cymosum*), bois de sable (*Indigofera ammoxylum*), mahot tantan (*Dombeya acutangula* subsp. *acutangula*), bois de rempart (*Agarista salicifolia*), bois de chenille (*Volkameria heterophylla*). Vérifié avant : aucun ne vivait déjà dans `KwFX_PLANTES`, `flore3d` ou le potager.

**Quatre sont protégées** (bois jaune, bois de sable, mahot tantan, bois de chenille) : leur fiche demande de ne rien cueillir et ne donne aucun lieu. **Le bois de rempart est très toxique**, sa fiche le dit.

- `jeux/flore3d-labo/modeles/fleurs-pei-8.glb` (3,6 Mo), organes `outils/fleurs-blender/organes8.py` (`.blend` gardé), même commande que les autres lots.
- Nouveau, `c.tronc: [rayon, chances]` : l'arbre fleurit aussi sur son vieux bois, à même l'écorce (bois de pomme rouge).
- `c.trois: 1` : toutes les feuilles en couronne de trois (bois jaune).
- Une grappe qui pend a son bout en bas : pour que ses clochettes regardent le sol, elles sont tournées vers le bout de la grappe (bois de rempart).
- Rien ne se traverse (`KwFX_CONTACTS`) : sur quatre âges et sept plantes, 30 781 croisements avant le démêlage, 388 après, surtout sur le mahot tantan.
- Le mahot tantan est blanc ou rose selon la graine. Trois plantes changent de feuille en grandissant : bois de sable, mahot tantan, bois de chenille.

## Lot 11 : six arbres et arbustes fleuris des jardins (24 décembre 2026)

Jacaranda (*Jacaranda mimosifolia*), flamboyant jaune (*Peltophorum pterocarpum*), cassia de Java (*Cassia javanica*), poinsettia (*Euphorbia pulcherrima*), trompette des anges (*Brugmansia × candida*), allamanda (*Allamanda cathartica*). Aucune n'est de l'île : chaque fiche dit d'où elle vient. Vérifié avant : aucune ne vivait dans un autre labo.

**Trois sont toxiques** (poinsettia, trompette des anges, allamanda) : la fiche le dit et demande de ne pas casser les tiges et de se laver les mains.

- `jeux/flore3d-labo/modeles/fleurs-pei-11.glb` (4,3 Mo, tout près du plafond de 4,5 que le test garde), organes `outils/fleurs-blender/organes11.py` (`.blend` gardé), même commande que les autres lots.
- La trompette des anges est blanche ou pêche selon la graine. Sur le poinsettia, les grandes pièces rouges sont des feuilles ; les vraies fleurs sont les petites urnes du milieu.
- Rien ne se traverse, ou presque : sur quatre âges et six plantes, 6 275 croisements avant le démêlage, 218 après (surtout les bouquets du cassia et du jacaranda dans leurs feuilles).
- Le moteur ne change pas : seules des fiches sont ajoutées. Un arbre qui fleurit au bout de tous ses rameaux s'épuise et reste nu (essayé sur le jacaranda, deux graines sur huit) : ne pas monter `pFlo` au-delà de 0,8 avec `term: 1`, et regarder huit graines.
- **À faire valider** : fin de floraison du jacaranda et durée de celle du flamboyant jaune (Randopitons ne cite que leur début), mois de la trompette des anges (aucune source), poinsettia « pendant l'hiver austral » traduit par juin à août, espèce exacte des trompettes des jardins de l'île. Les trois arbres sont montrés encore jeunes, à 6 m environ.

## Lot 10 : bois de clochette et orchidées de terre (23 décembre 2026)

Bois de quivi (*Turraea thouarsiana*), bois de clochette (*Trochetia granulata*), arnottie (*Cynorkis mauritiana*, ancien *Arnottia mauritiana*), cynorkis à écailles (*Cynorkis squamosa*), satyrium rose (*Satyrium amoenum*). Cinq plantes et non sept : deux conversations ont fait un lot 9 le même soir, le bois maigre et le bois de lait en ligne sont ceux de l'autre.

**Le bois de clochette est protégé** : sa fiche demande de ne rien cueillir et ne donne aucun lieu. Les trois orchidées disent aussi de les laisser en place.

- `jeux/flore3d-labo/modeles/fleurs-pei-10.glb` (1,8 Mo), organes `outils/fleurs-blender/organes10.py` (`.blend` gardé), même commande que les autres lots.
- Le bois de quivi change de feuille : jeune, elle est découpée comme celle d'un petit chêne. La cloche du bois de clochette pend, avec sa goutte de nectar orangé.
- `naissance` dans une fiche règle la taille de la plantule (petites orchidées) ; sans elle, rien ne change.
- Rien ne se traverse : sur quatre âges et cinq plantes, 6 350 croisements avant le démêlage, 46 après.
- Mois prouvés pour trois plantes ; ceux du cynorkis à écailles et du satyrium viennent de photos datées, « à confirmer ».
- **À faire valider** : la fleur du bois de clochette est construite d'après les mesures publiées, aucune photo assez grande n'a été trouvée ; aucun nom péi trouvé pour le cynorkis à écailles et le satyrium (nom descriptif, dit dans la fiche).

## Lot 9 : quatre arbres et arbustes de la forêt de bois de couleurs (23 décembre 2026)

Bois maigre (*Nuxia verticillata*), bois de bombarde ou bois de tambour (*Tambourissa elliptica*), bois de raisin (*Bertiera rufa*), bois de lait (*Tabernaemontana mauritiana*). Ils viennent d'un lot préparé en même temps que le lot 8 dans une autre conversation ; les trois plantes en double (takamaka, bois jaune, bois de pomme rouge) sont restées celles du lot 8, sans changement.

- `jeux/flore3d-labo/modeles/fleurs-pei-9.glb` (3,8 Mo), organes `outils/fleurs-blender/organes9.py` (`.blend` gardé), même commande que les autres lots.
- `c.vieux: { n, m, r, bas }` : fleurs et fruits par petits groupes sur l'écorce du tronc et des grosses branches (n groupes par mètre de bois, m fleurs au plus, r les épaisseurs de bois, bas la hauteur où commencer). Un groupe s'ouvre ensemble. `c.tronc` (lot 8) reste pour une fleur de loin en loin. Dans les deux cas, « Voir la fleur » regarde du côté où l'organe sort du bois.
- `mur: [mois]` : un fruit qui grossit fermé (organe `vert`), puis s'ouvre à ces mois-là. Celui du bois de bombarde se fend d'août à octobre sur des noyaux orange vif.
- Bois de bombarde : la feuille de jeunesse est dentée, à queue et nervure rouges. La fleur montrée est la fleur mâle.
- Le bois de lait est quasi menacé et considéré comme toxique : sa fiche le dit, sans aucun lieu.
- Les grands arbres sont montrés encore jeunes (bois maigre et bois de bombarde, un peu plus de 6 m) et la fiche le dit.
- Les plantes des lots 1 à 8 sont calculées exactement comme avant (684 plans comparés, aucune différence).
- Contacts : avant le démêlage, 14 029 feuilles sur 62 592 touchaient autre chose (22 %) ; après, 130 (0,2 %). Quatre âges, graine 1.

## Lot 12 : six arbres et arbustes de la forêt (24 décembre 2026)

Corce blanc, bois de nèfles, bois de senteur bleu, tan Georges, bois de violon, bois d'éponge. Organes `modeles/fleurs-pei-12.glb` (`outils/fleurs-blender/organes12.py`, `.blend` gardé), chargés seulement pour ce lot. Le moteur ne change pas.

- Dimensions : Conservatoire botanique national de Mascarin (2023) et Randopitons ; la forme vient de photos regardées (iNaturalist, Randopitons), jamais copiées.
- Aucun mois de floraison n'est prouvé : les six s'affichent « à confirmer ».
- Les sources se contredisent sur la couleur de la fleur et du fruit du bois de nèfles et sur le niveau de menace du bois d'éponge : écrit dans les fiches.
- Les feuilles de jeunesse du bois de senteur bleu sont très différentes, leur forme n'a pas été trouvée : elles ne sont pas montrées.
- Bois de senteur bleu protégé, bois d'éponge très rare : aucun lieu. Bois de violon médicinal : aucune préparation, renvoi au tisaneur, au pharmacien ou au médecin.

## Usage dans un jeu three.js (WebGLRenderer)

```js
const g = await new GLTFLoader().loadAsync('modeles/fleurs-pei.glb');      // lots 2 à 9 : fleurs-pei-2.glb à fleurs-pei-9.glb
const F = KwFX_FLEURS.creer({ THREE, scene, organes: g.scene });         // ou organes: [lot1.scene, lot2.scene, lot3.scene]
F.planter('fleur-jaune', { graine: 3, age: 1, mois: 12.5 });
F.vent(0.3);                    // dans la boucle : F.maj(dt, camera)
F.regler({ age: 0.4 });         // elle rajeunit
F.objet.position.set(4, 0, 2);
KwFX_FLEURS.plan('calanthe', { age: 1, mois: 2.5 });   // le calcul seul, sans image
```

De 8 000 à 290 000 triangles par plante vue en entier (graine 1) : une ou deux près de la caméra. Pour une forêt, garder `flore3d`.

## Sources et preuves

Chaque valeur de la fiche est « source » (avec son lien) ou placée dans « À faire valider ». Sources principales : Conservatoire botanique national de Mascarin (*Plantes natives de La Réunion*, 2023), Parc national de La Réunion (2024, mois de floraison de la fleur jaune, de l'ambaville et du losto café, lus dans un extrait), base Dombeyoideae, Cirad (Arbres de La Réunion et Pl@ntTreeRun), Mascarine, Département de La Réunion, UICN (GISD), Flora of New Zealand, Randopitons. Lot 3 : fiches du Groupe espèces invasives de La Réunion (Borbonica), Koividi (agapanthe à La Réunion), palynothèque de l'académie de La Réunion, puis des flores d'ailleurs pour les mesures (SANBI en Afrique du Sud, Hawaï, Nouvelle-Zélande, Victoria, Afrique de l'Est, Kew). Ces plantes étant introduites, leurs mesures publiées viennent surtout d'autres pays.

La Flore des Mascareignes en ligne (IRD) était en maintenance le 22 décembre 2026 : à relire dès son retour.

## À faire valider

- Mois de floraison du petit tamarin des Hauts, du petit bois de rempart et du longose jaune : non trouvés, affichés « à confirmer » dans le labo.
- Taille du fruit du mahot rouge : 5 mm selon Mascarin, 9 à 11 mm selon la base Dombeya.
- Randopitons et Mascarin donnent le petit tamarin des Hauts comme endémique de La Réunion ; Kew (POWO) ajoute les îles du canal du Mozambique.
- Écarts entre les feuilles, nombre de fleurs par bouquet et feuilles de la calanthe : relevés sur photo.

- Lot 2. Mois de floraison du quinquina pays : non trouvés, février à mai vient de photos datées. Taille de sa fleur et de sa feuille, et taille du limbe du petit mahot : relevées sur photo.
- Change écorce : octobre et novembre selon le Parc national, avril à juillet selon Pl@ntTreeRun ; le modèle suit le Parc.
- Bois de corail : fruit mûr rouge pourpre selon Mascarin, bleu noir selon le Cirad ; le modèle montre les deux.
- Bois de Laurent Martin : queue des fleurs de 3 mm selon Mascarin, bien plus longue sur les photos ; le modèle suit les photos.
- Mahot blanc : préoccupation mineure selon Mascarin, rare selon la base Dombeya.
- Petit mahot : la page de Randopitons ne porte pas ce nom ; il vient de Pl@ntNet et de la base Dombeya. Une seule couleur de fleur par pied reste à confirmer.
- Trois plantes du lot 2 sont médicinales : la fiche dit de demander l'avis d'un tisaneur, d'un pharmacien ou d'un médecin, et ne donne aucune préparation.

- Lot 3. Mois de floraison à La Réunion : prouvés pour la liane aurore (mai à septembre) et le début de l'agapanthe (novembre) ; non trouvés pour l'arum, la montbrétia, la capucine et le ti zanneau, dont les mois viennent de l'été austral ou d'autres pays ; pour le flambeau d'amour, seul juin est prouvé (Hell-Bourg, 29 juin 2017). Tous sont affichés « à confirmer », sauf les deux premiers.
- Ti zanneau : feuilles de 11 à 35 mm selon la fiche de La Réunion, 20 à 50 mm selon la flore de Victoria ; le modèle suit La Réunion.
- Montbrétia : Randopitons dit qu'elle ne fleurit que quelques jours par an ; la Nouvelle-Zélande donne janvier et février.
- Hauteur du tapis de capucine, nombre de fleurs par grappe et par bouquet, fruits rares de la liane aurore : relevés sur photo ou choisis.

- Lot 4. Mois de floraison à La Réunion : prouvés pour le manioc marron (toute l'année) et la saliette (juillet à septembre) ; non trouvés pour les cinq autres, affichés « à confirmer ».
- Saliette : le Cirad la dit protégée, Mascarine la dit non protégée. Taille de ses feuilles non publiée, relevée sur photo.
- Collier pope jaune : la liste des ligneux de La Réunion (Fontaine et autres, 2016) la dit exotique, cultivée et non envahissante.
- Lavangère : aucune taille de feuille ni de fleur publiée, et beaucoup de plantes vendues sous ce nom sont une autre espèce (*Delosperma bosseranum*). La seule photo sûre trouvée est celle d'une plante cultivée.
- Veloutier : deux séries de tailles de feuille selon les sources, le modèle prend leur zone commune.

- Lot 5. Mois de floraison à La Réunion : prouvé pour le thym marron seulement (mai à juillet ; des photos de septembre et octobre montrent encore des fleurs). Les six autres viennent de photos datées et sont affichés « à confirmer ».
- Paille sabre : hauteur, longueur et largeur des feuilles relevées sur photo. Mascarine la dit endémique de La Réunion et de Maurice avec un point d'interrogation, Kew la cite aussi à Madagascar et aux Seychelles.
- Ananas marron : pieds mâles et femelles séparés dans la nature ; le modèle montre des fleurs puis des baies sur le même pied.
- Velours blanc : 1 à 3 m selon Cadet, 1 m au plus selon Randopitons.
- Branle vert : le vieil arbre couvert de mousse de la forêt n'est pas montré, seulement l'arbuste.

- Lot 8. Mois de floraison à La Réunion : prouvés (Parc national) pour le takamaka, le bois jaune, le bois de pomme rouge, le bois de sable et le bois de rempart ; non trouvés pour le mahot tantan et le bois de chenille, tirés de photos datées et affichés « à confirmer ».
- Takamaka : fruit de 40 sur 20 mm selon Mascarin, plus rond sur les photos ; le modèle est entre les deux (37 sur 25 mm).
- Bois de pomme rouge : Mascarin met un point d'interrogation sur la disposition des feuilles ; le modèle les pose par deux.
- Bois de sable : la forme étroite de la feuille de jeunesse vient d'une photo et d'une étude d'Adansonia lue en extrait, ses tailles sont des repères.
- Mahot tantan : une seule couleur de fleur par pied reste à confirmer ; la sous-espèce de Maurice (*rosea*) n'est pas celle qui est montrée.
- Lot 9. Bois de raisin : aucune source trouvée pour ses mois de floraison ; le Cirad donne novembre à mai pour sa cousine *Bertiera borbonica*, des photos montrent des fleurs de septembre à mai ; affiché « à confirmer ».
- Bois maigre : nombre de fleurs par bouquet relevé sur photos ; la couleur va du blanc au mauve selon les pieds.
- Bois de bombarde : nombre de fleurs sur le tronc et âge où la feuille change en repères ; les fruits viennent des fleurs femelles, petites et fermées, non montrées.
- Bois de lait : la Liste rouge 2023 sépare deux espèces que la Flore des Mascareignes réunit, ses mesures valent pour les deux ; toxicité dite par le Cirad, sans détail.

## Limites

- Ressemblance jugée à l'œil sur captures. Seules les tailles et les nombres sont mesurés (`tests/kwfx-fleurs.test.cjs`).
- Fluidité sur tablette non mesurée. Le petit tamarin, le mahot rouge, l'ambaville, les deux autres mahots et le change écorce sont les plus lourds (jusqu'à 260 000 triangles vus en entier, davantage de près : environ 400 000 sur les mahots, 360 000 sur la liane aurore). Au lot 4, le veloutier, la saliette et le collier pope approchent 290 000 triangles vus en entier et 480 000 de près. Au lot 5, le branle vert et le branle blanc sont les plus lourds (près de 300 000 en entier, 500 000 de près). Au lot 6, la fougère mariée approche 290 000 triangles, les autres restent sous 75 000. Au lot 9, le bois maigre approche 300 000 en entier et 470 000 de près.
- La pluie penche les feuilles et les fait briller ; il n'y a pas encore de gouttes posées, d'insecte ni d'oiseau.
- Les onglets « Copier pour Claude » et « Vérifier » et le mode Paysage ne connaissent pas encore ces soixante-dix-huit plantes.
- La plantule des arbres et des arbustes est un modèle commun, pas celle de chaque espèce. Les feuilles très découpées du jeune change écorce des zones sèches ne sont pas montrées.

## Suite, toujours d'après la page de Randopitons

Les lots 1 à 12 sont faits. Il reste sur la page beaucoup d'arbres de la forêt de bois de couleurs (bois de rongue, bois de balai, bois noir des Hauts, petit et grand natte, bois de merle, figuiers, bois de poivre, bois de fer, bois de pintade, bois de source, bois de perroquet, patte poule, peau gris...), d'autres orchidées (arnottie, petit faham, *Cynorkis squamosa*) et d'autres fougères. Avant de commencer : regarder les branches et les demandes ouvertes (le lot 8 a été fait deux fois le même soir), puis vérifier qu'une plante n'existe pas déjà dans `KwFX_PLANTES`, le potager ou les labos Reverdir, Sous-bois, Envahissantes et Voyages. Écartés : bois de quivi (sources confuses), mahot rempart (règle « pas d'hibiscus »).

## Version 1.7 : contacts (23 décembre 2026)

Demande de KWélafé : ce qui se touche ne se traverse pas. `KwFX_FLEURS` se sert du démêleur de `KwFX_CONTACTS` (à charger avant). Une feuille, une fleur ou un fruit qui traverse un voisin, une tige, un poteau, la branche moussue ou la terre tourne autour de son attache, du plus petit angle qui le libère. Rien n'est retiré, l'attache ne bouge pas, et l'organe garde sa place quand la plante vieillit ou change de mois.

Mesure (`node tests/contacts-fleurs.cjs - avant`, puis `apres`) : cinquante plantes, quatre âges, graine 1, au mois de la floraison.

| | Avant | Après |
|---|---|---|
| Feuilles qui touchent une autre feuille, une fleur, un fruit ou une tige | 127 329 sur 431 797 (29,5 %) | 4 782 (1,1 %) |
| Feuille dans une feuille | 81 587 | 1 235 |
| Feuille dans une tige | 37 286 | 1 706 |
| Fleur ou bouton dans une feuille | 13 448 | 620 |
| Fruit dans une feuille | 3 334 | 183 |
| Organes enfoncés dans la terre de plus de 4 mm | 212 | 31 |

- `F.demeler(ms, presse)` avance le calcul (`F.maj` l'appelle à chaque image), `F.ecartes()` change quand des organes ont bougé, `F.oeil(p, marge)` garde la caméra hors du bois et de la terre. Sans image : `KwFX_FLEURS.demeler(plan, forme, ecarts)`, puis redonner `ecarts` à `plan`. `?contacts=0` coupe.
- Les feuilles tombées sèchent à plat : elles n'entrent plus dans la terre.
- Restent : le manioc marron, le petit mahot, la saliette et le thym marron, très serrés, gardent le plus de croisements ; le vent peut faire frôler deux feuilles ; sur une grande plante, les feuilles se rangent quelques secondes après l'ouverture ou à la fin de la pousse ; une feuille d'orchidée touche l'écorce à sa base, c'est son attache.

## Tests

- `node --test tests/kwfx-fleurs.test.cjs` : 49 contrôles sans image (même graine, angles des feuilles, saisons, tailles prises dans le fichier Blender, fiches).
- `node tests/contacts-fleurs.cjs [plantes|-] [avant|apres]` : ce qui se traverse, mesuré sur les vrais organes.
- `node tests/plante3d-fleurs-browser.cjs` : les soixante-dix-huit plantes (`--lot 12` pour un seul lot), les fruits du lot 2, l'agapanthe blanche, la liane qui grimpe, la croissance, les mois, la fiche, le contrôle d'interface de KwFX dans quatre formats, les replis. Rapport : `certification/plante3d-fleurs-browser.txt`.
