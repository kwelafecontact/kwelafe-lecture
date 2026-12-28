# L'aéroport Roland-Garros (28 décembre 2026)

Demande de KWélafé : « Crée le labo aéroport Roland-Garros avec aérogare, avions, matériel au sol. Les avions atterriront et décolleront de l'aéroport. »

Labo `jeux/aeroport-labo/` (outil, pas un jeu : ni score ni récompense), onglet `#aeroport` du Directeur, famille « Villes et bâtiments ». Aucun jeu branché. **Non Stable, mesuré dans Chromium (rendu logiciel) seulement, fluidité non mesurée, sons non écoutés, non testé sur iPhone ni iPad.**

## Ce qui est vrai, regardé ou supposé

| Quoi | Source | État |
|---|---|---|
| Pistes 12/30 (3 200 m) et 14/32 (2 670 m), 45 m de large, seuils décalés, pente de 3° en 14, zone d'arrêt au bout de la 12 | Service de l'information aéronautique, AD 2 FMEE, 6 août 2026 | publié ; retrouvé à 2 m près dans les coordonnées |
| Relief, toits de l'aérogare et de l'aérogare des arrivées, tour, bâtiments, arbres | IGN, LiDAR HD et BD TOPO | mesuré |
| Marques au sol, postes 1 à 8, 12 et 13, axes, passerelles | IGN, BD ORTHO | lus sur la photo, redessinés |
| Aérogare des arrivées de 2024 : bois lamellé, toit d'aluminium, canyon planté à lames | dossier de presse de l'aéroport, 15 mars 2024 | regardé |
| Façade côté ville, dalle de béton ondulante, tour | Panoramax, photos de 2023 | regardé, rien de collé |
| Façade côté avions | aucune photo libre trouvée | **déduite** |
| Avions : longueur, envergure, hauteur, empattement, voie | constructeurs | repris ; portes, nez et mâts à l'œil |
| Choix des pistes (arrivées en 14, départs en 12), vitesses, ordre et durée de l'escale | usage courant | **supposé, à faire relire par quelqu'un du métier** |

La base militaire voisine est floutée par l'IGN : elle reste une prairie, ne rien y représenter. Livrées inventées, sans nom ni logo.

**Avant de vendre** : la forme des avions et l'architecture de l'aérogare des arrivées peuvent être protégées, à faire vérifier. Ce n'est pas un avis juridique.

## Comment c'est fait

- `outils/aeroport-blender/` : `avions.py`, `engins.py`, `batiments.py`, `fabriquer.py` (Blender 5.3, `.blend` gardés), `donnees.py` (photo nettoyée de ses avions et de ses marques, masques, relief, bâtiments, arbres).
- `plan.js` (`KwAeroportPlan`) : pistes, postes, axes, marques, feux.
- `kwelafe-fx-aeroport.js` (`KwFX_AEROPORT` 1.0), calcul pur : `Chemin`, `Avion` (la roulette suit l'axe, les trains coupent le virage), `Tour` (une seule machine sur les pistes), `escale(D, T)` fonction pure du temps.
- `labo.js` : dessin. Les engins sont un seul lot par pièce.

## Règles

- Tout ce qui bouge autour de l'avion sort de `escale(D, T)` : on peut aller à n'importe quel instant, et le tester sans dessin.
- Un avion qui doit pouvoir s'arrêter à un point d'arrêt ralentit avant : sinon il le dépasse de 50 m.
- Dernier virage vers le poste : les trains gardent 2,5 m d'écart, on les ramène sur l'axe pendant les 70 derniers mètres.
- Texte peint au sol : il se lit dans le sens où roule le pilote, pas dans celui de la carte.

## Reste à faire

Agents simples à remplacer par les gens du labo Personnages ; pluie et piste mouillée ; vent d'ouest (atterrissages en 30 et 32) ; intérieur de l'aérogare ; voitures du parking ; branchement dans Papang.

## Tests

`tests/kwfx-aeroport.test.cjs`, `tests/aeroport-browser.py`. Artefact de la partie seule : `node outils/artefact-partie.cjs aeroport <dossier>`.
