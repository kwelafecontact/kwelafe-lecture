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
| Teinte de la falaise de La Possession à La Grande Chaloupe | gris mesuré de loin (1 à 1,5 km, ciel couvert) sur les photos 360° de La Possession, GDS, 16 mars 2026, Licence Ouverte | niveau B : une seule teinte pour toute la section |
| Dessin de la roche sur la même section | la matière de l'est, prêtée | niveau C : relief et plantes viennent du laser, le détail de la roche ne vient pas de là |
| 56 dalles d'anses en retrait | IGN LiDAR HD (MNT, MNH), BD ORTHO, `elargir.py` | relevé |
| Barrières, piste cyclable, 43 supports de signalisation, mâts | `signalisation.py` : niveau A lu sur les photos libres (± 5 m, portiques ± 15 m), niveau B constaté sur des photos regardées seulement (± 50 m) | relevé |
| Marquage | IISR : T'4 en rive de bande d'arrêt, T1 en axe, T2 côté mer de La Grande Chaloupe à La Possession ; BUS et vélo : places lues sur quelques photos, espacement prolongé | réglementaire |

## Limites

- Les bancs, piliers et fentes ajoutés à la paroi (± 2 m) donnent du volume au relief à 2 m : niveau C.
- Panneaux illisibles : laissés gris ou sans texte (panneaux à messages, un « risque rafale » sans distance).
- Dans Papang, la falaise au-dessus de l'entrée de Saint-Denis appartient au sol de la ville : elle n'a pas la carte de la falaise.
- Fluidité sur iPad et iPhone non mesurée ; environ 2 à 5 millions de triangles au pied de la falaise en qualité haute.
- L'ancienne route au pied de la falaise n'est pas dans la BD TOPO : son axe est relevé sur la BD ORTHO (`ancienne.py`, voir plus bas). Usure, marquages effacés, herbes et muret côté mer sont dessinés (niveau C).
  marquages nets ni glissières. On n'y conduit pas comme sur la RN1.
- Entre La Grande Chaloupe et La Possession, aucune photo libre prise au pied de la falaise (recherche refaite le 28 déc. 2026 : Panoramax et Wikimedia Commons n'ont là que du CC BY-SA, écarté). Des photos en Licence Ouverte prises à La Possession la montrent de loin : elles donnent la teinte, pas le détail.

## Tests

`node --test tests/kwfx-littoral.test.cjs`, `python3 tests/papang-littoral-browser.py`. Chromium, rendu logiciel.

- Vérification du 24 déc. 2026 : `littoral-labo` déclaré comme atelier (synchroniser-coeur, règle du drapeau).

- 24 déc. 2026 : la Route du Littoral s’ouvre depuis le labo Voirie péi (« Choisir une zone »). Dans son artefact, les `.bin` voyagent en `.bin.wav`. Elle reste hors de l’artefact du Directeur.

## Version 2.1 : l'entrée de Saint-Denis dans Papang (28 décembre 2026)

Dans Papang, la grande falaise de l'entrée (23 hectares) était dessinée par le sol de la ville, au pas de 6 m. Elle vient maintenant du relevé : `jeux/papang-aujourdhui/littoral/entree.json` dit où (`outils/papang-aujourdhui/entree_releve.py`, puis `outils/kwfx-littoral/entree.py`), à l'écart des rues, des maisons et du tunnel du Ti train. Au bord, la hauteur du relevé rejoint celle de la ville sur 12 m (marche mesurée sur 344 passages : 95 % sous 20 cm, 94 cm au plus). La ville ne s'efface que lorsque la route est dessinée (moins de 1,8 km). `?entree=0` rend l'ancienne falaise.

Terre-plein : le sol de la ville s'efface aussi entre les deux chaussées, là où elles se touchent presque (`Z.terrePlein`). Plus à l'est, là où elles s'écartent de plus de 7 m, le sol de la ville reste.

Le module gagne l'option `domaine(x, z)` : un jeu qui a déjà son sol ne prend qu'une partie d'une dalle. Les photos très claires (éboulis, béton) ne deviennent plus blanches au soleil.

À relancer si le relief, les rues ou les bâtiments de cette partie de la ville changent. Mesuré dans Chromium (rendu logiciel) seulement, fluidité non mesurée, non testé sur iPhone/iPad.

## Dans Papang, de loin et en version légère (31 décembre 2026)

Demande de KWélafé : la route n'apparaissait pas dans Papang. Deux causes : au-delà de 1,8 km rien ne la dessinait (et la carte de l'île y a ôté ses propres rubans), et la version légère, que le jeu choisit seul pendant deux jours après une coupure de la carte graphique, la retirait.

`jeux/papang-aujourdhui/littoral-loin.js` en tire un modèle allégé du même `route.json` (chaussées, murets, caisson, piles ; ni photo ni modèle). Il est là dès le départ, à toute distance, et s'efface quand la version détaillée est dessinée. En version légère (`?littoral=loin`), il est la route : on y marche et on y roule, avec les lignes de rive et d'axe ; barrières, panneaux et falaise relevée n'y sont pas. Bouton « Route du Littoral » sur l'écran titre (Saint-Denis et La Possession).

Là où le laser voit la mer, la carte de l'île (un point tous les 100 m) avait de fausses plages sous le viaduc : elles s'en vont. Le relief creusé sous la version détaillée reprend sa forme quand on s'éloigne, la falaise se voit donc aussi de loin.

Règles : tout relevé dessiné de près seulement a sa version de loin ; ce que la version légère retire se remplace, sinon la carte garde un trou ; `mer.js` lit le rivage dans la carte de l'île, la corriger avant. Test : `tests/papang-littoral-loin-browser.py`. Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone/iPad ni sur le PC de KWélafé.

## La falaise et les cascades partout (31 décembre 2026)

Demande de KWélafé : la montagne et ses cascades avaient disparu. Rien n'était effacé : la version légère, que Papang choisit seul pendant deux jours après une coupure de la carte graphique, ne gardait que la route allégée. Et depuis la version 2.0, la paroi redécoupée avançait devant l'eau et cachait une partie des cascades.

- Version légère : `?littoral=sobre` garde la vraie falaise, ses plantes et ses cascades. `KwFX_LITTORAL.creer({ sobre: true })` réduit la finesse et les plantes et ne garde rien derrière soi ; photos du sol en 1024 (environ 45 Mo au lieu de 245, calcul), falaise en 2048 ; à plus de 3 km, tout est rendu puis refait au retour.
- Dernier recours : `?littoral=loin`, seulement si l'appareil a été coupé en version légère (`kw_papang_coupe_legere`, deux jours).
- Marque de coupure renommée `kw_papang_coupe3` : après les gains de mémoire du 31 décembre, chaque appareil réessaie la version complète.
- Cascades : l'eau passe devant la roche (`sortie`), débit de base à 0,5 (`eau`, imaginé), plus fort quand la météo du jeu est à la pluie (`ROUTES.pluie`).

Règle : une version légère réduit, elle ne retire pas un paysage. Test : `tests/papang-littoral-loin-browser.py` (`legere`, `secours`, `complete`). Chromium en rendu logiciel seulement, mémoire réelle non mesurée, non testé sur iPhone/iPad.

## L'ancienne route, les cascades et le chargement à l'arrivée (31 décembre 2026)

Demande de KWélafé : un chargement en arrivant sur la route, avec la mer, la montagne, ses cascades, sa végétation et l'ancienne route.

- `ancienne.py` (après `construire.py`, avant le rangement) : 6,4 km d'axe pointés sur la photo aérienne IGN puis recalés sur le bitume. Largeur de 15 m supposée. Le profil en long est lissé dans `lire()` (`Z.ancienneSol`) ; on y marche et roule.
- Cascades : roche mouillée et mousses, filets, écume, embruns au pied (dessin imaginé, places inchangées).
- Papang : quand on arrive à moins de 220 m de la route avant qu'elle soit prête, un écran de chargement la prépare (20 s au plus). `?arrivee=0` le retire.

Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone/iPad ni sur PC.

### Choca vert sur les parois (31 décembre 2026)

La plante du labo des plantes (Blender, `donnees/flore.*`, finesse légère) est accrochée à une partie des points de végétation en paroi (`o.choca`, Papang seulement). Furcraea foetida est présent sur les remparts ; sa place sur cette falaise est imaginée. Le bois de paille-en-queue, propre à ces falaises mais rare, n'est pas représenté. Non testé sur iPhone/iPad ni PC.

## Les strates de la paroi (31 décembre 2026)

Comparé à des photos 360° en Licence Ouverte prises depuis le viaduc (regardées, non copiées) : la vraie paroi est faite de coulées empilées, avec des taches ocre. Dans `creux()`, les fentes et piliers verticaux calculés sont réduits et chaque couche d'environ 7,5 m avance ou recule à sa façon (niveau C : ni la place ni l'épaisseur des coulées ne sont relevées). La photo de la falaise reste utilisée sur les côtés des reliefs, avec un peu plus de couleur.

Limites : le gain à l'écran est léger. Des traînées verticales claires restent visibles sur certaines parois ; ce n'est pas la photo aérienne du sol (vérifié), leur cause n'est pas trouvée. Mesuré dans Chromium (rendu logiciel) seulement.

### La paroi nette (31 décembre 2026, soir)

- **Carte de la falaise** (`falaise/carte.py`) : une seule photo par portion de paroi (celle prise le plus en face, raccord de quelques mètres) au lieu d'un mélange, un peu de netteté sur la clarté, et la photo n'est plus gardée sur les pentes couchées, où elle s'étirait en traînées. Mêmes photos en Licence Ouverte ; 135 posées.
- **Rendu** : roche plus rousse et verdure plus vive ; fines couches horizontales, cailloux et grain des feuilles ajoutés de près (dessin calculé, niveau C) ; la lumière suit un peu l'orientation d'ensemble de la paroi, ce qui efface presque les rainures noires du relief à 2 m.
- **Références regardées, jamais copiées ni rangées** : vidéos publiques de la route (drone, voiture par temps de pluie).
- Limites : de tout près la paroi reste douce (la photo vaut environ 30 cm par point). Comparé dans le labo seulement, en rendu logiciel ; non testé sur iPhone, iPad ni PC.

## Ce qu'on voit depuis la route (1er janvier 2027)
Jugé dans Papang et non dans le labo seul. Au-delà du bout de la carte des photos, la paroi voisine prête son dessin en miroir (niveau C) ; une paroi de travers à l'axe garde la roche calculée, dont l'image est tassée en hauteur contre les rayures ; arbustes en grande partie retirés des parois raides ; cascades plus larges et plus blanches. Limites : quelques traînées verticales restent sur la paroi proche de l'entrée ; à l'arrivée, la montagne lointaine change peu. Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone, iPad ni PC.

## Un seul aspect sur toute la route (1er janvier 2027, demande de KWélafé)
Dans Papang (option `nature`), la paroi garde l'aspect du départ : couleurs mates, bancs bruns, touffes, sans les photos à 360° étirées ; moins de piliers verticaux dans le relief ; tous les arbustes. Le labo garde les photos. Couleurs et formes calculées (niveau C). L'herbe n'est plus semée sur les chaussées (option `interdit` de KwFX Herbes). Mesuré dans Chromium (rendu logiciel), non testé sur iPhone, iPad ni PC.
