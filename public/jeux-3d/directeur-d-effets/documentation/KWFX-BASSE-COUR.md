# KwFX Basse-cour : les bêtes de la kour (23 décembre 2026)

Demande de KWélafé : un labo du Directeur d'effets avec tous les animaux de la basse-cour réunionnaise, au plus près du réel, avec de vrais mouvements et aucune donnée au hasard : la création obéit au calcul.

C'est un labo, pas un jeu : ni score, ni récompense, ni minuteur, ni voix. Aucun combat de coqs, dans aucun jeu non plus.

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

Le cabri péi et le cochon ne sont pas là : ils vivent dans la kour mais ne sont pas de la basse-cour. Ce sera un autre lot, si KWélafé le veut.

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
