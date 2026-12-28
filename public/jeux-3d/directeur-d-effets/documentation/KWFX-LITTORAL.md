# Route du Littoral (24 décembre 2026)

La RN1 entière entre Saint-Denis et La Possession, dans les deux sens : labo `jeux/littoral-labo/` (atelier, pas un jeu) et
`jeux/papang-aujourdhui/` (liste « Lieux », à pied et au volant, `?littoral=0` la retire).

## Refaire

`cd outils/kwfx-littoral && python3 telecharger.py && python3 construire.py && python3 elargir.py && python3 ranger_planches.py && python3 loin.py && python3 falaise/pose.py && python3 falaise/carte.py && python3 falaise/matieres.py && python3 signalisation.py && python3 modeles.py`
(`pose.py` lit `pano.json`, la liste des photos Panoramax du couloir : `falaise/liste.py`)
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
| Couleur de la falaise, de La Grande Chaloupe à Saint-Denis (28 déc. 2026) | 134 photos 360° Panoramax (GDS, janvier et mars 2026, Licence Ouverte), calées sur la crête du relief laser, `outils/kwfx-littoral/falaise/` | relevé, 0,3 m par point ; calage médian d'environ 1° |
| Falaise de La Possession à La Grande Chaloupe | la même matière, prêtée depuis l'est | niveau C : le relief est vrai, la couleur ne l'est pas |
| 56 dalles d'anses en retrait | IGN LiDAR HD (MNT, MNH), BD ORTHO, `elargir.py` | relevé |
| Barrières, piste cyclable, 43 supports de signalisation, mâts | `signalisation.py` : niveau A lu sur les photos libres (± 5 m, portiques ± 15 m), niveau B constaté sur des photos regardées seulement (± 50 m) | relevé |
| Marquage | IISR : T'4 en rive de bande d'arrêt, T1 en axe, T2 côté mer de La Grande Chaloupe à La Possession ; BUS et vélo : places lues sur quelques photos, espacement prolongé | réglementaire |

## Limites

- Les bancs, piliers et fentes ajoutés à la paroi (± 2 m) donnent du volume au relief à 2 m : niveau C.
- Panneaux illisibles : laissés gris ou sans texte (panneaux à messages, un « risque rafale » sans distance).
- Dans Papang, la falaise au-dessus de l'entrée de Saint-Denis appartient au sol de la ville : elle n'a pas la carte de la falaise.
- Fluidité sur iPad et iPhone non mesurée ; environ 2 à 5 millions de triangles au pied de la falaise en qualité haute.
- L'ancienne route au pied de la falaise (fermée) n'est pas dans la BD TOPO : on la voit par la photo aérienne posée sur le relief, sans
  marquages nets ni glissières. On n'y conduit pas comme sur la RN1.
- Entre la Grande Chaloupe et La Possession, aucune photo de rue en Licence Ouverte trouvée : laser et vue aérienne seulement.

## Tests

`node --test tests/kwfx-littoral.test.cjs`, `python3 tests/papang-littoral-browser.py`. Chromium, rendu logiciel.

- Vérification du 24 déc. 2026 : `littoral-labo` déclaré comme atelier (synchroniser-coeur, règle du drapeau).

- 24 déc. 2026 : la Route du Littoral s’ouvre depuis le labo Voirie péi (« Choisir une zone »). Dans son artefact, les `.bin` voyagent en `.bin.wav`. Elle reste hors de l’artefact du Directeur.
