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

La base militaire voisine est floutée par l'IGN : elle reste une prairie, ne rien y représenter. Compagnie inventée, « Air Kwélafé » ; aucune vraie compagnie.

**Avant de vendre** : la forme des avions et l'architecture de l'aérogare des arrivées peuvent être protégées, à faire vérifier. Ce n'est pas un avis juridique.

## Comment c'est fait

- `outils/aeroport-blender/` : `avions.py`, `engins.py`, `batiments.py`, `fabriquer.py` (Blender 5.3, `.blend` gardés), `donnees.py` (photo nettoyée de ses avions et de ses marques, masques, relief, bâtiments, arbres).
- `plan.js` (`KwAeroportPlan`) : pistes, postes, axes, marques, feux.
- `kwelafe-fx-aeroport.js` (`KwFX_AEROPORT` 1.1), calcul pur : `Chemin`, `Avion` (la roulette suit l'axe, les trains coupent le virage), `Tour` (une seule machine sur les pistes), `escale(D, T)` fonction pure du temps.
- `labo.js` : dessin. Les engins sont un seul lot par pièce.

## Règles

- Tout ce qui bouge autour de l'avion sort de `escale(D, T)` : on peut aller à n'importe quel instant, et le tester sans dessin.
- Un avion qui doit pouvoir s'arrêter à un point d'arrêt ralentit avant : sinon il le dépasse de 50 m.
- Dernier virage vers le poste : les trains gardent 2,5 m d'écart, on les ramène sur l'axe pendant les 70 derniers mètres.
- Texte peint au sol : il se lit dans le sens où roule le pilote, pas dans celui de la carte.

## Reste à faire

Agents simples à remplacer par les gens du labo Personnages ; pluie et piste mouillée ; vent d'ouest (atterrissages en 30 et 32) ; intérieur de l'aérogare ; voitures du parking ; branchement dans Papang.

## À bord, côté hublot (28 décembre 2026, soir)

Demande de KWélafé : une vue de l'intérieur, par un hublot qui donne sur la Route du Littoral, dans le sens de l'atterrissage. Bouton « À bord » (`?mode=cabine`, `KwAeroportLabo.monter()`) : on part à 13,6 km de la piste 14, on longe à droite le viaduc, la falaise et Saint-Denis, on se pose et on roule jusqu'au poste, en trois minutes environ. L'ancien « Hublot » s'appelle « Aile ». On tourne la tête, on grossit, on change l'heure.

- `a-bord.js`, chargé avec la page ; ses données (environ 25 Mo) ne partent que quand on monte.
- Cabine : `outils/aeroport-blender/cabine.py` (`.blend` gardé) et `lumiere_cabine.py`. Un module de 1,60 m répété, deux cartes de lumière cuites (jour par les hublots, lampes), débruitées par Open Image Denoise. `python3 cabine.py 48` refait tout (vingt minutes) ; `0` garde la lumière déjà cuite.
- Paysage : `approche.py` (IGN, BD ORTHO, RGE ALTI, BD TOPO, Licence Ouverte 2.0), 20 624 bâtiments ; la Route du Littoral est celle de son labo, lue sur place, jamais copiée.

| Quoi | État |
|---|---|
| Pente de 3°, place de la route, relief, photo, bâtiments | publié ou mesuré |
| Forme du hublot, du store et de l'appuie-tête | regardés sur deux photos libres (`references-cabine.json`), jamais copiées |
| Couleurs, sièges, écran, cotes de la cabine | **supposés** |
| Couleur des murs de la ville, voitures, quelles fenêtres sont allumées | **supposés** ; à La Montagne, une lumière se pose là où la photo montre un toit clair |

Règles : `orienter()` tourne chaque pièce vers la cabine avant de cuire, sinon la lumière sort noire ; deux dessins par image (le monde à partir de 2,6 m, puis la cabine), pour garder la précision au loin ; dans un reflet calculé, une distance ne doit jamais être négative (points de couleur autour du hublot) ; quand les postes sont pris, un avion en escale laisse le sien pendant qu'on est à 13 km. Pas fait : passagers, train et volets vus du siège, vibrations réglées à l'oreille.

## Escale sans collision, avions pleins, son à bord (29 décembre 2026)

Demande de KWélafé : jouer depuis l'arrivée jusqu'à la fin du débarquement des bagages, corriger les collisions, les avions transparents, ajouter des détails, le son de la cabine, la voix du pilote puis d'une hôtesse. Compagnie : Air Kwélafé.

- **Collisions.** `outils/aeroport-blender/collisions.py` rejoue toute l'escale image par image (0,1 s) avec les vrais modèles, chaque pièce rentrée de 3 cm, et une liste de contacts permis (une cale touche sa roue, une passerelle touche la porte). Avant : 121 sortes de contacts dans cinq cas. Après : aucun dans les quinze cas (cinq avions, tous leurs postes). Les engins ont maintenant un trajet, une taille et un tour de passage (`planifier`) ; les gens marchent au rythme de leurs pas ; la route de service s'arrête quand un passage est fermé. L'escale dure de trois à cinq minutes et demie.
- **Avions transparents.** De 35 à 65 % des faces du fuselage et des nacelles étaient à l'envers, et three.js ne les dessine pas. Reste au pire 0,6 % (contrôlé dans `tests/aeroport-browser.py`, moins de 2 % exigés).
- **Détails.** Joints de portes et de panneaux, sondes, trappes, essuie-glaces, mèches antistatiques, verrous et joints de capots, redresseurs derrière la soufflante, rainures de pneus, titre et paille-en-queue de la compagnie.
- **Son à bord.** `son-cabine.js` : `Deroule` (calcul pur : quoi, quand, sous-titre) et `Lecteur`. Un seul fichier, `sons/cabine.mp3`, fait par `outils/aeroport-sons/ranger.py`. Le commandant parle à 13 km, un carillon sonne avant de se poser, l'hôtesse parle au roulage, avec l'heure et la température du bouton d'heure. Le son part quand on touche « À bord », sauf si on l'a coupé ; sous-titres même sans son ; rien quand la page est cachée.

| Son | État |
|---|---|
| Force du bruit : 68,7 dB(A) au roulage, 71,3 en croisière, 75,7 au décollage, 72,9 à l'atterrissage | publié, A330, HAW Hambourg (J. Plaumann) |
| Timbre, volets, train, toucher, voix | **fabriqués** (ElevenLabs), carillon et air calculés |
| Distances où sortent volets (10,2 et 6,8 km) et train (8,6 km), textes, températures | **supposés** |

Aucune vidéo n'a pu être regardée ni écoutée : les repères viennent de mesures et de rapports écrits. Règles : une face à l'envers ne se voit pas dans Blender, la compter ; après tout changement d'un engin, d'un avion ou d'un trajet, rejouer `collisions.py` ; une voix ne va jamais dans la sonothèque.

## Tests

`tests/kwfx-aeroport.test.cjs`, `tests/aeroport-browser.py`. Artefact de la partie seule : `node outils/artefact-partie.cjs aeroport <dossier>`.
