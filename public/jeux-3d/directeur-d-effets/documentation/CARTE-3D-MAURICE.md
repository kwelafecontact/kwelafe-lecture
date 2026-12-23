# Carte 3D de l'île Maurice (23 décembre 2026)

Outil de visite, **pas un jeu** : ni niveaux, ni score. Page `jeux/carte-3d-maurice/index.html`, reprise de la carte de La Réunion (`jeux/carte-3d-reunion/`, non modifiée). Three.js du Studio, `KwFX_PAYSAGES` pour le relief, l'ombre des montagnes, la mer, le ciel, la brume et les cascades ; le shader du sol est dans `rendu-maurice.js`, car celui du module décrit La Réunion. Aucun moteur ni module modifié, aucune requête hors du Studio.

## Sources, toutes libres et utilisables dans un produit vendu, avec leurs crédits

| Donnée | Source | Droit | Adresse |
|---|---|---|---|
| Relief, un point tous les 30 m | Copernicus WorldDEM-30 | licence gratuite qui permet d'adapter et de diffuser, mention obligatoire ; elle ne parle pas nommément de la vente | `copernicus-dem-30m.s3.amazonaws.com`, tuiles S21 et S20, E057 |
| Couleurs du sol et du lagon, 10 m | ESA WorldCover, composite Sentinel-2 2021 | CC BY 4.0 (écrit dans le fichier) | `esa-worldcover-s2.s3.eu-central-1.amazonaws.com/rgbnir/2021/` |
| Arbres | ESA WorldCover 2021 | CC BY 4.0 | `esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/` |
| Côte, routes, métro, rivières, noms, ouvrages, limites | OpenStreetMap | ODbL | `download.openstreetmap.fr/extracts/africa/mauritius-latest.osm.pbf` |
| Population des districts (2021) | Statistics Mauritius | CC BY-SA 4.0 | `data.govmu.org` |

Les mentions sont dans la page (« Données et crédits »). Ne pas les retirer. L'ODbL demande de proposer sous la même licence une base de données tirée d'OpenStreetMap si on la diffuse : ce sont `roads.json`, `rivers.json`, `infra.json`, `lieux.json` et `districts.json`.

**Pas utilisé, faute d'autorisation claire :** le relief laser à 1 m de la Land Drainage Authority (`lda.govmu.org`, téléchargement public mais aucune licence écrite) et l'Allen Coral Atlas (sa FAQ dit CC BY 4.0, ses conditions générales réservent le site à un usage non commercial).

## Refaire ou améliorer les données
`python3 outils/carte-maurice/fabriquer.py <dossier-des-sources>`. Le jour où le relief laser est autorisé : `--relief MNT_2021.tif`, rien d'autre ne change (augmenter alors `HL` et `HH`).
Cadre : 60 km sur 80 km, UTM 40 sud, coin nord-ouest 528000, 7806000, pour garder le Coin de Mire, l'île Plate et l'île Ronde.

## Limites
- Relief à 30 m, affiché avec une maille de 78 m : les pointes très fines (Pieter Both et son rocher) sont arrondies. C'est un relief de surface, qui compte un peu les arbres et les bâtiments. Sommet mesuré : 819 m, contre 828 m connus.
- L'image du sol fait 20 m par point : elle est juste vue du ciel, floue au ras du sol. Les arbres et les toits vus de près sont une texture, pas un relevé.
- Les chemins de terre ne sont pas dessinés ; OpenStreetMap ne contient pas tous les bâtiments. Les ponts ont une hauteur estimée, le métro est posé sur le sol même là où il passe en viaduc.
- Quelques noms communs anglais sont traduits (« Mount » en « Mont », « Reservoir » en « Réservoir ») ; les noms propres ne le sont pas.
- Le soleil est celui de La Réunion décalé de 8 minutes. Voitures, avions, bateaux, baleines et paille-en-queue sont simulés et agrandis.
- Non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad.

Test : `tests/carte-3d-maurice-browser.py`.
