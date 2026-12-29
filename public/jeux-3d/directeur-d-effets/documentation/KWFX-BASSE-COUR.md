# KwFX Basse-cour : les bêtes de la kour (23 décembre 2026)

Demande de KWélafé : un labo du Directeur d'effets avec tous les animaux de la basse-cour réunionnaise, au plus près du réel, avec de vrais mouvements et aucune donnée au hasard : la création obéit au calcul.

C'est un labo, pas un jeu : ni score, ni récompense, ni minuteur, ni voix. La kour ne montre pas de batailles de coqs : elles ont leur labo à part, demandé par KWélafé le 28 décembre 2026 (`documentation/LABO-BATAILLES-COQ.md`).

## Les bêtes

| Espèce | Variantes | Gestes propres |
| --- | --- | --- |
| Poule | rousse, noire | gratter, bain de poussière, couver, abriter ses petits, monter se percher |
| Coq | un | chanter, appeler à manger, danser autour d'une poule |
| Poussin | jaune, rayé | suivre sa mère en file, se glisser dessous le soir |
| Canard de Barbarie | mâle, femelle | saluer et souffler (il ne cancane pas), remuer la queue, barboter |
| Caneton | un | suivre, barboter |
| Oie | blanche, grise | crier, siffler cou tendu devant le visiteur |
| Dindon | dindon, dinde | faire la roue, glouglouter, caroncules qui rougissent |
| Pintade | perlée | crier, courir, se percher |
| Pigeon | biset | roucouler, boire en aspirant, voler sur le toit |
| Lapin | gris, blanc, lapereau | brouter, bondir, se dresser, se laver |

Depuis la version 1.2, le cabri péi (chèvre rouge, bouc pie, ti cabri) et le cochon (noir, rose, ti cochon) sont dans la kour : voir la fin de cette page.

## Ce qui est calculé

- **La marche.** On donne la masse et la hauteur de hanche, `allure()` rend la vitesse relative, la longueur de foulée, la durée du pas, la part du temps au sol et le mouvement vertical, d'après 21 espèces d'oiseaux marcheurs (Bishop et al. 2018). Le balancement de côté est celui d'un pendule inversé. Rien n'est enregistré à l'avance.
- **Le pied posé reste posé.** La jambe a trois segments (fémur, tibia, tarse) et se plie par cinématique inverse. Le pas suivant est posé là où le corps sera, freinage compris.
- **La tête.** Elle reste immobile dans l'espace pendant l'appui, puis avance d'un coup (Necker 2007, Troje et Frost 2000). Canards et oies la tiennent moins.
- **Le bec.** Le corps se penche de l'angle qu'il faut pour que le bec touche le vrai grain ; il attend d'y être avant de le prendre.
- **La chair.** Crête, barbillons et caroncules sont des pendules poussés par les mouvements de la tête.
- **Les ailes.** Leur cadence vient de la masse, de l'envergure et de la corde (Pennycuick 1996).
- **La kour.** Faim, soif, toilette, sommeil et peur montent avec le temps et choisissent le geste. Les choix passent par la suite du nombre d'or, jamais par un tirage au sort : la même kour rejoue la même journée. Deux corps ne se traversent pas, le plus léger cède le plus.
- **Le soir.** Les volailles montent sur les barres, la plus haute d'abord (Olsson et Keeling 2000) ; les poussins vont sous leur mère.

Mesuré par `tests/basse-cour-labo-browser.cjs` (Chromium) : le pied posé glisse de 0 mm sur les quatorze oiseaux, la patte manque le sol visé de 0,9 mm au plus (dindon), le bec arrive entre 0,1 et 1,5 mm du grain.

## Fichiers

- `jeux/paille-en-queue/lib/commun/kwelafe-fx-basse-cour.js` : le module `KwFX_BASSE_COUR` 1.0, option `basse-cour` du Cœur, savoir inscrit par le module.
- `jeux/basse-cour-labo/` : `index.html`, `labo.js` (visionneuse, `window.KwBasseCourLabo`), `kour.js` (décor), `fiches.js` (dix fiches), `anatomie.js` (cotes du squelette, **fabriqué**), `sons.js` et `sons/`, `references.json` (photos regardées), `modeles/*.glb`.
- `outils/basse-cour-blender/` : `volaille.py` (corps, plumes une à une, crête, caroncules), `gestes_volaille.py`, `basse_cour.py` (cotes de chaque espèce), `lapin.py`, `kour.py` (mobilier), `anatomie.py`, `tout.sh` (tout refaire), `.blend` gardés. `outils/bestiaire-blender/mammifere.py` gagne des réglages facultatifs pour le lapin ; sans eux, il fait la même chose.
- `outils/basse-cour-sons/` : les bruitages et `ranger.cjs`.
- Directeur : labo « La basse-cour », famille « Créer en 3D », section `#basseCour`, cadre `basseCourCadre` gelé hors écran, `KwDirecteurBasseCour`.

Adresses utiles : `?bete=coq-pei`, `?kour=1`, `?heure=20`, `?faire=chanter`, `?chaine=0` (sans la chaîne de rendu), `?decor=0`, `?qualite=0|1|2`, `?pause=1`.

## Dans un jeu

```js
const B = KwFX_BASSE_COUR, M = B.monde({ THREE, zone: { x: 0, z: 0, r: 3 } });
const mod = await B.charger({ THREE, GLTFLoader, base: 'modeles/' }, 'poule-rousse');
const poule = B.creer(mod, { monde: M, SkeletonUtils, x: 0, z: 0 }); scene.add(poule.objet);
M.poignee(.5, .4, 30, .3); poule.demander('picorer'); M.maj(dt, camera, hauteurEcran);
```

## D'où viennent les chiffres

- Volailles de village : poules du Ghana (doi 10.1515/opag-2022-0218), coqs d'Indonésie (PMC8304439), canards de Barbarie du Nigeria (Oguntunji et Ayorinde 2014), oies (PMC10909896 et Bangladesh), pintades (PMC9191719). **Ce ne sont pas des bêtes mesurées à La Réunion** : aucune mesure publiée de la volaille péi n'a été trouvée.
- Pigeon : AVONET (Tobias et al. 2022), forme sauvage. Lapin : COMBINE (Soria et al. 2021).
- Marche : Bishop et al. 2018 (doi 10.1371/journal.pone.0192172) ; oie filmée (PMC12162510).
- Comportements (trouvés dans PubMed) : tête, Necker 2007 (10.1007/s00359-007-0281-3) et Troje et Frost 2000 (10.1242/jeb.203.5.935) ; bain de poussière, Vestergaard et al. 1997 (10.1016/s0031-9384(97)00041-3) ; perchoir, Olsson et Keeling 2000 (10.1016/s0168-1591(00)00097-6) ; chant, Shimmura et al. 2015 (10.1038/srep11683) ; appel, Smith et Evans 2008 (10.1242/jeb.017194) ; parade du pigeon, Ware et al. 2017 (10.1093/cz/zow066) ; boire en aspirant, Bout et Zeigler 1994 (10.1007/BF00191710).

Repères à faire valider par un éleveur de l'île : queue de la poule, tarse et grande faucille du coq, masse et longueur du poussin, masse, hanche et bec du caneton, masse de la dinde, oreille et longueur d'un bond du lapin.

## Place dans l'artefact du Directeur

`outils/directeur-paquet.cjs` range les gros fichiers en `.wav`, sans perte, dès 232 Mo (255 avant). Avec ce labo, le lagon et les fleurs du littoral, le paquet pèserait 272 Mo sans ce rangement et en fait 226 avec, pour 434 fichiers.

## Limites

- Non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad ; la fluidité de la kour entière (24 bêtes) n'est pas mesurée.
- La ressemblance est jugée à l'œil contre des photos, pas mesurée. Aucune photo n'est une texture.
- Les cris sont des bruitages ElevenLabs, pas des enregistrements ; leur spectre a été regardé, ils n'ont pas été écoutés.
- La kour, son abri et son nid sont inventés. Les bêtes ne se poussent pas du bec, ne pondent pas à l'écran, et la mue n'est pas faite.

## Version 1.1 : ailes et pattes reprises d'après des mesures (23 décembre 2026)

Demande de KWélafé : chaque animal a un squelette plus précis, et les ailes n'entrent jamais dans le corps. Les dix-sept bêtes ont un squelette (37 os pour un lapin, 97 pour un poussin, de 107 à 132 pour une volaille) ; c'est la façon de le conduire qui était fausse.

- **Constat.** Au repos, jusqu'à 57 % des points des rémiges étaient dans le corps (21 mm chez le coq, 33 mm chez l'oie) ; en battant, jusqu'à 99 mm chez le dindon, et l'aile d'un côté passait de l'autre. La cuisse balayait 85° au lieu d'une trentaine.
- **Aile rangée** (`gestes_volaille.py`, `rangees_`) : chaque rémige est posée par le calcul entre la peau et la coque de l'aile, plus courte quand elle est glissée sous les autres. Plus aucun point dans le corps.
- **Battement** (`degager.py`) : le bras, puis chaque plume, est corrigé du plus petit angle qui le sort de la peau, du cou, de la cuisse et du plan de l'autre aile ; la correction est lissée dans le temps. L'aile s'arrête avant la verticale en haut, avant les cuisses et le sol en bas. La torsion est au poignet, plus à l'épaule.
- **Geste « ouvrir »** : une aile entrouverte (danse, bain de poussière, fuite) est un moment de ce geste, plus un mélange entre l'aile rangée et le battement, qui passait par le milieu du corps.
- **Patte** : la cuisse suit les mesures faites sur la caille (31° sous l'horizontale au poser, 53° au départ, 59° au plus : Stoessel et Fischer, *Journal of Experimental Biology* 215, 4055, 2012) ; en fin d'appui le pied se déroule sur les doigts, dont le bout reste en place. Une volaille n'est pas une caille : c'est un repère. La part du pas au sol est bornée à 74 % (repère).
- **Mesure.** `python3 outils/basse-cour-blender/collisions.py` (sans image) ; `node tests/basse-cour-ailes-browser.cjs` (dans le labo, tous les gestes) : aucune plume n'entre de plus d'un dixième de la largeur du corps, au pire 4 mm affleurants, et l'ancien coq y échoue avec 34 % des points. L'attache de l'épaule, cachée dans le plumage, est écartée ; les couvertures y entrent encore de 8 mm au plus chez le canard, une fois par battement.
- **Limites.** La peau contrôlée est celle du corps, pas chaque petite plume de contour. Les oiseaux du Bestiaire de La Réunion ont leur propre code d'aile et n'ont pas été repris ici.

## Version 1.2 : le cabri péi et le cochon (23 décembre 2026)

Six bêtes de plus, faites dans Blender par `outils/basse-cour-blender/sabots.py` (`.blend` gardés), et un troisième mode de mouvement dans le module, à côté des oiseaux et du lapin : tout est calculé, le modèle ne contient aucune animation.

| Bête | Gestes propres |
| --- | --- |
| Cabri péi (chèvre rouge, bouc pie) | brouter, se dresser vers les feuilles, se coucher et ruminer, bêler |
| Ti cabri (un mois) | téter, cabrioler, suivre sa mère |
| Cochon (noir, rose) | fouir du groin, se vautrer dans la boue, dormir sur le flanc, grogner |
| Ti cochon | fouir, suivre sa mère |

**Ce qui est calculé.**
- Le pas : `allureQ({ h }, v)` donne foulée et temps au sol. La loi est réglée sur le porc filmé à six vitesses (Boakye 2020) : elle redonne les six foulées à 1,5 cm près et le temps au sol à 3,5 points près. Elle est portée à la taille de chaque bête par la vitesse relative (Alexander et Jayes 1983). **Ces six mesures ont servi au réglage, ce n'est pas un contrôle à l'aveugle.** Pour le cabri, c'est une extrapolation.
- L'ordre des pieds : arrière, avant du même côté, puis l'autre côté ; au trot, les pattes vont par deux en diagonale. Quand une patte arrive au bout de sa course, toute la foulée se presse, l'ordre ne change pas. Dans un virage, la cadence suit aussi le chemin que font les pieds.
- Chaque patte est pliée par cinématique inverse (quatre segments) ; l'omoplate glisse sur les côtes ; le sabot roule sur sa pince en fin d'appui.
- Brouter, boire, fouir : l'avant du corps s'abaisse juste assez pour que le cou atteigne le but.
- Le saut du ti cabri : la hauteur donne le temps en l'air.

**Mesuré** par `tests/basse-cour-sabots-browser.cjs` (Chromium) : pied posé qui glisse de 0 mm, patte à 8 mm au plus du point visé (bouc, dans un virage serré), jamais plus de deux pieds en l'air au pas, ordre des pieds juste à 93 % ou plus en ligne droite, bouche à 0,1 mm du but.

**Gabarits.** Chèvre péi : masses de la fiche Capgènes (femelle 25 à 40 kg, mâle 50 kg, 2,3 kg à la naissance, 5,3 kg à trente jours). Hauteur et tour de poitrine : chèvre locale de Maurice (Geerjanand 2010), agrandie selon la masse, faute de mesure publiée à La Réunion. Cochon noir : porcs de pays du Cameroun (notice AGRIS) ; l'élevage dehors à la Plaine des Cafres vient de palm.re.

**À faire valider par un éleveur de l'île.** Aucune photo d'une vraie chèvre péi ni d'un cochon noir péi n'a été vue pour modeler : les photos regardées sont celles d'un bouc alpin, d'une chèvre du Nigeria, de porcs de Bigorre et d'une truie large white. Robes, forme des oreilles, masses du cochon et du ti cochon, trot, repas, sieste, bain de boue et tétée sont des repères.

**La kour** gagne un bouquet de branches de mosa pendu à un poteau et une mare de boue. Les objets de `kour.glb` sont maintenant quantifiés : chacun porte son échelle dans son nœud, ne jamais écraser `scale` d'un objet lu dans ce fichier.

Limites : seul le ti cabri tète à l'écran, le ti cochon non ; les cornes et les oreilles ne sont pas contrôlées contre le corps ; le cabri ne grimpe pas ; les cinq nouveaux sons sont des bruitages ElevenLabs, mesurés et pas écoutés ; coût non mesuré, non testé sur iPhone ni iPad.

## Version 1.3 : ce qui se touche ne se traverse pas (23 décembre 2026)

Suite de la demande de KWélafé sur les collisions (sol, objets, voisines, décor qui réagit).

| Relevé dans la kour entière | Avant (24 bêtes) | Après (27 bêtes, cabris et cochon compris) |
|---|---|---|
| Doigts et pattes sous la terre, au pire | 98 mm | 16 mm le jour, 17 mm la nuit |
| Dans une voisine le jour, au pire | 164 mm | 37 mm |
| Pattes et corps dans le mobilier, au pire | 23 mm | 10 mm |

Mesure : `node tests/contacts-basse-cour-browser.cjs 60`. « Avant » a été relevé sur 40 secondes de jour et 40 de nuit, « après » sur 60 et 60. Entre voisines il reste, après, 9 contacts de plus de 20 mm sur 8 100 bêtes relevées le jour et 2 la nuit (au pire 43 mm) : le temps que l'une s'écarte.

- **Sol.** Le bout des doigts reste à plat pendant que le pied se déroule, et de loin comme de près ; la cheville d'une bête couchée se pose sur la terre et le genou prend la place qui reste. Le dindon et le canard penchent davantage la tête pour que les caroncules ne rentrent pas dans la terre. Ce qui dépasse encore (semelle du lapin, plumes de l'aile du dindon couché, jusqu'à 62 mm) est plié contre la terre au dessin : on ne le voit pas dessous.
- **Voisines.** Corps, cou, tête, queue et ailes ouvertes sont des boules relevées sur la vraie peau, comparées dans l'espace. Une bête bousculée fait quelques pas et regarde qui arrive ; une bête couchée ne glisse pas. Avant de se coucher, de battre des ailes ou de faire la roue, chacune cherche une place libre. Un lapin ne passe pas sous une oie, un poussin passe sous une dinde.
- **Cabri et cochon.** Même traitement : tête et corps contournent, une place assez grande est cherchée avant de se coucher, loin des barres du poulailler, et les sabots de la bête couchée restent sur la terre. Seul le bouquet de branches se laisse traverser : c'est du feuillage.
- **Petits.** Sous leur mère, chacun a sa place le long du flanc, la tête dehors.
- **Objets.** L'abri, l'échelle, les gaulettes, le nid, le billot et les bassines sont lus triangle par triangle (`KwFX_BASSE_COUR.contacts({ THREE, monde, objets })`, demande `KwFX_CONTACTS` chargé avant). En vol, la bête passe à côté. Sur une barre, chaque doigt se referme jusqu'au bois.
- **Décor.** Les grains s'écartent sous la patte, l'eau fait des ronds sous le bec, la poussière se lève à l'atterrissage. La caméra reste hors des bêtes et du mobilier ; les planches se dessinent des deux côtés.
- **Limites.** Contrôlé dans Chromium (rendu logiciel) seulement, coût non mesuré, non testé sur iPhone ni iPad. `?contacts=0` rend le mobilier d'avant (obstacles ronds). Les gestes du lapin viennent de Blender : ses semelles entrent de 16 à 18 mm avant d'être pliées au dessin. Les plumes des ailes peuvent encore s'effleurer.

## Vache, bœuf moka, brebis et chien créole (23 décembre 2026)

Cinq bêtes de plus, modelées pour Fèrm Péi puis ajoutées au labo : 28 bêtes, 18 fiches.

- **Bœuf moka**, la race locale : garrot 116 cm, tour de poitrine 162 cm, mâle 430 kg, femelle 340 kg (Fontaine et al. 2010, 33 bêtes). Le modèle fait 118,8 cm (petite bosse comprise), 400 kg et 182 cm de tour : il est plus fort que la moyenne. Race locale menacée depuis un arrêté de 2016 (panneau du TCO).
- **Vache laitière** : la Prim'Holstein est la race principale des élevages laitiers de l'île (DAAF 2025). Ses cotes sont des repères.
- **Brebis** : la fiche de la DAAF ne nomme aucune race ; tout est repère.
- **Chien créole** (Royal Bourbon) : aucune mesure publiée trouvée ; tout est repère.
- Le volume de chaque corps a été réglé pour donner la bonne masse (densité de 0,99 à 1,04).
- La vache et le bœuf vivent au pré : le mobilier de la kour est retiré quand on les ouvre, puis remis.
- Mesuré : pied posé qui glisse de 0 mm, patte à 8,6 mm au plus du but (vache), ordre des pieds juste.
- Trois cris (meuglement, bêlement, aboiement) faits avec ElevenLabs, mesurés et pas écoutés.
- Limites : la vache et le bœuf ne boivent pas dans le labo ; « Toute la kour » garde ses 27 bêtes d'avant ; coût non mesuré, non testé sur iPhone ni iPad.

## Version 1.4 : des gestes venus d'ailleurs (29 décembre 2026)

`KwFX_BASSE_COUR.gestes({ nom: { debut, tick, fin } })` laisse un autre module apporter ses gestes sans toucher à ceux de la kour. Un vol peut porter ses propres pattes (`vol.pattes`), son inclinaison (`vol.tang`) et ne pas s'écarter des autres (`vol.libre`). Sans ces options, rien ne change.

## Version 1.5 : pelage, laine et duvet (29 décembre 2026)

Demande de KWélafé. Le module `KwFX_FINESSE` 1.1 (à charger avant `kwelafe-fx-basse-cour.js`) habille les 28 bêtes de près : laine de la brebis, fourrure du lapin, poil ras de la vache, du bœuf, du cabri et du chien, duvet des volailles, relief, œil humide, respiration, barbillons, crête et oreilles qui suivent. La peau de la tête du dindon et de la pintade, les cornes et les sabots restent nus, le cochon rose n'a qu'un relief. `?finesse=0` coupe, `1` allège, `2` complet. Sans le module, rien ne change.

- Longueurs de poil (table `KOUR` du module) : repères à faire relire par un éleveur.
- Le module lit la pose et la rend : `avant()` puis la bête calcule, puis `maj(dt)`. La marche, les contacts et les gestes ne changent pas.
- Déjà en échec avant ce lot et toujours : la cuisse du caneton va trop loin en marchant (`tests/basse-cour-ailes-browser.cjs`, -31° à 47°).
- Mesuré dans Chromium (rendu logiciel) seulement, coût non mesuré sur PC ni tablette, non testé sur iPhone/iPad.
