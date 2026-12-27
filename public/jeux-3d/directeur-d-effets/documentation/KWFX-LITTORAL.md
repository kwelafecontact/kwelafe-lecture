# Route du Littoral (24 décembre 2026)

La RN1 entière entre Saint-Denis et La Possession, dans les deux sens : labo `jeux/littoral-labo/` (atelier, pas un jeu) et
`jeux/papang-aujourdhui/` (liste « Lieux », à pied et au volant, `?littoral=0` la retire).

## Refaire

`cd outils/kwfx-littoral && python3 telecharger.py && python3 construire.py && python3 loin.py && python3 modeles.py`
puis `node outils/papang-aujourdhui/ranger_littoral.cjs`. Les nuages laser (2,7 Go de dalles, hors dépôt) vont dans `LITTORAL_DONNEES`.

## Ce qui est relevé

| Élément | Source | Confiance |
|---|---|---|
| Tracé, voies, ponts, sens | IGN BD TOPO | relevé |
| Altitude des chaussées | IGN LiDAR HD (vol de 2023) : écart aux points gardés à part, médiane 4 cm, 95 % sous 14 cm | relevé |
| Relief et falaise, au pas de 2 m | IGN LiDAR HD | relevé ; les surplombs ne peuvent pas exister dans ce relief |
| Hauteur de la végétation | IGN LiDAR HD, un plant par carré de 4 m | relevé ; l'espèce n'est pas connue |
| Couleur du sol | IGN BD ORTHO, 0,5 m | relevé |
| Viaduc : 5 414 m calculés (5 409 m publiés), caisson, piles | AFGC (cotes publiées) ; positions des piles calculées (portées de 120 m) | cotes publiées, positions calculées |
| Viaduc de la Grande Chaloupe : 239 m, portées 50,5-69-69-50,5 | AFGC | publié |
| Emplacement des cascades (26 chutes) | cours d'eau de la BD TOPO qui descendent la falaise | emplacement relevé, débit imaginé |
| Marquages, glissières, murets, portiques, accropodes | photos Panoramax 360° de 2026 (Licence Ouverte), observées et jamais copiées | repères |
| Couleur du rocher | observée sur les mêmes photos | repère |

## Limites

- L'ancienne route au pied de la falaise (fermée) n'est pas dans la BD TOPO : on la voit par la photo aérienne posée sur le relief, sans
  marquages nets ni glissières. On n'y conduit pas comme sur la RN1.
- Entre la Grande Chaloupe et La Possession, aucune photo de rue en Licence Ouverte trouvée : laser et vue aérienne seulement.
- Filets de falaise, mâts, panneaux et pistes cyclables ne sont pas reproduits ; les portiques sont placés par repère.
- Le marquage est le même partout (rives pleines, tirets 1,5 m / 13 m, « BUS ») : il n'est pas relevé ligne par ligne.
- Non testé sur iPhone ni iPad ; fluidité non mesurée (environ 2 millions de triangles au pied de la falaise).

## Tests

`node --test tests/kwfx-littoral.test.cjs`, `python3 tests/papang-littoral-browser.py`. Chromium, rendu logiciel.

- Vérification du 24 déc. 2026 : `littoral-labo` déclaré comme atelier (synchroniser-coeur, règle du drapeau).

- 24 déc. 2026 : la Route du Littoral s’ouvre depuis le labo Voirie péi (« Choisir une zone »). Dans son artefact, les `.bin` voyagent en `.bin.wav`. Elle reste hors de l’artefact du Directeur.
