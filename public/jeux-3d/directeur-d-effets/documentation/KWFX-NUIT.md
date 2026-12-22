# KwFX Nuit : la nuit de La Réunion, son vrai ciel et ce que les lampes effacent (22 décembre 2026)

Statut : **non Stable**. Mesuré dans Chromium (rendu logiciel) seulement. **Non testé sur iPhone ni iPad.** Aucun chiffre de fluidité. Aucun jeu ne s'en sert encore.

Demande de KWélafé (22 décembre 2026) : ajouter des labos au Directeur d'effets, « dans l'ordre ». Celui-ci est le troisième des sept : Nuit péi.

## Ce que c'est

Module `jeux/paille-en-queue/lib/commun/kwelafe-fx-nuit.js` (`KwFX_NUIT` 1.0), option `nuit` du Cœur, savoir inscrit par le module dans la mémoire d'iakwfx. Labo `jeux/kwfx-nuit-labo/` (outil, pas un jeu) et labo « Nuit péi » du Directeur d'effets (famille « Météo et eau », après Mer et houle).

Deux parties, séparées exprès :

- **Le ciel d'un instant**, en calcul pur. Il se teste sans navigateur et sert même à un jeu sans 3D : où sont les étoiles, la Lune et le Soleil à une date, une heure et un lieu ; la phase de la Lune ; ce qui se voit à l'œil nu selon la lumière des villes et la Lune ; l'éclairage de la nuit pour une scène.
- **Le rendu three.js** (WebGLRenderer) : la voûte et sa lueur, 5 080 étoiles qui scintillent et rougissent en se couchant, les figures de onze constellations, la Voie lactée et ses poussières sombres, les Nuages de Magellan, la Lune avec sa phase et ses mers, le dôme orangé des villes.

Le lieu par défaut est La Réunion (21,115° sud, 55,536° est, UTC+4). Un autre lieu se passe à `ciel({ lat, lon })`.

## Mode d'emploi

```js
// kwelafe-fx-nuit.js chargé (option « nuit » du Cœur : data-kw-options="nuit")
const S = KwFX_NUIT.ciel({ date: KwFX_NUIT.date(2027, 4, 15, 20, 30), pollution: 2 });   // heure de La Réunion
S.moment;            // « jour », « crépuscule civil », « crépuscule nautique », « crépuscule astronomique », « nuit noire »
S.lune;              // hauteur, azimut, phase (« pleine lune »…), fraction éclairée, éclat, levee
S.magLimite;         // l'étoile la plus faible qui se voit à l'œil nu
S.compter();         // combien d'étoiles se voient
S.etoile('Acrux'); S.figure('Croix du Sud'); S.objet('Grand Nuage de Magellan'); S.coeurGalaxie; S.poleSud;
S.eclairage();       // { lune: { direction, couleur, intensite }, ambiant: { couleur, intensite }, etoiles, exposition }

KwFX_NUIT.phase(date);                      // nom, fraction, âge, éclat
KwFX_NUIT.prochaine('pleine', date);        // 'nouvelle', 'premier', 'pleine', 'dernier'
```

`pollution` va de 1 (ciel noir, loin de toute lumière) à 9 (centre-ville) : c'est l'échelle de Bortle.

Dans un jeu three.js :

```js
const V = KwFX_NUIT.creer({ THREE, scene, ciel: S });        // options : rayon, lune (taille, 3,5 par défaut), figures, lineaire
// dans la boucle du jeu, avant le dessin :
V.maj(dt, camera, renderer.domElement.height, renderer.getPixelRatio());
V.changer(KwFX_NUIT.ciel({ date: autreDate, pollution: 6 }));   // un autre instant
V.regler({ figures: true, lune: 3.5, scintillement: 1, taille: 1, gain: 1, ville: [x, 0, z] });
const L = S.eclairage();
lampe.position.fromArray(L.lune.direction); lampe.intensity = L.lune.intensite * 9;   // le facteur dépend des matières du jeu
scene.fog.color.fromArray(V.horizon(270, true));               // la couleur du ciel à l'horizon ouest, en lumière linéaire
```

- Azimut : 0 = nord, 90 = est, 180 = sud. Dans la scène : est = +x, haut = +y, nord = -z.
- La voûte suit la caméra. Les étoiles, les figures et la Lune se dessinent tout au fond : le décor du jeu passe devant.
- Les couleurs sont écrites telles qu'elles s'affichent. Si le jeu passe par un compositeur (KwFX Chaîne, KwFX Cinéma), créer avec `lineaire: true`.
- `V.horizon(azimut, lineaire)` rend la couleur du ciel juste au-dessus de l'horizon : pour la brume du jeu et pour l'eau.
- `?nuit=0` coupe le rendu ; les calculs restent.

## Le labo

`jeux/kwfx-nuit-labo/index.html`. On est dans les Hauts, devant une kaz (le modèle fait dans Blender du labo des kaz, chargé de `jeux/kwfx-kaz-labo/blender/kaz-bois.glb`). La pente descend vers une ville et la mer, à l'ouest ; les remparts montent à l'est. **Ce paysage est inventé.**

- Six scénarios : Ce soir, La Croix du Sud, La Voie lactée, Pleine lune, Ville allumée, Nuits sans lumière.
- Curseurs : jour de l'année, heure (de 17 h 30 à 6 h 30), lumières (1 à 9).
- Vues : sud, est, nord, ouest, au-dessus ; on glisse pour regarder, on pince ou on roule pour zoomer.
- Figures, Noms, « La nuit tourne » (une seconde fait un quart d'heure), « Éteindre les lumières » (les lampes s'éteignent une à une, le ciel s'assombrit, les étoiles reviennent).
- Le panneau dit la date, la Lune, le niveau de lumière, le nombre d'étoiles visibles, la Croix du Sud et le cœur de la Voie lactée.
- Pour les tests et les captures : `?pause=1` (la boucle attend, `KwNuitLabo.dessiner(dt)` dessine une image), `?date=2027-05-15T21:00` (heure de La Réunion), `?sc=croix`, `?kaz=0`.
- Le Directeur le pilote par `window.KwNuitLabo` (`scenario`, `vue`, `regler`, `eteindre`, `tourner`, `figures`, `noms`, `etat`).

Ce n'est pas un jeu : ni score, ni récompense, ni niveaux.

## Règles (inscrites dans la mémoire d'iakwfx)

1. Le ciel de La Réunion est celui du Sud : la Croix du Sud, le Centaure, Canopus, les Nuages de Magellan s'y voient ; l'étoile Polaire ne se lève jamais.
2. Vu de l'île, Orion a la tête en bas et le croissant de Lune est couché comme une barque : laisser le calcul l'orienter.
3. La nuit n'est jamais noire à l'écran : on y voit par la Lune, par le ciel et par les lampes. Prendre `S.eclairage()`.
4. Un quartier de Lune éclaire onze fois moins qu'une pleine lune : suivre l'éclat, pas la fraction éclairée.
5. La lumière des villes efface les étoiles : le montrer plutôt que de le dire (`S.compter()`).
6. Nuits sans lumière : en avril, les jeunes pétrels de Barau quittent leur terrier pour la mer et les éclairages les désorientent. Dans un jeu, éteindre est un geste de protection.
7. Les planètes ne sont pas calculées : ne pas en placer au hasard et ne pas appeler « étoile » un point inventé.
8. La Lune est dessinée plus grosse qu'en vrai : le dire si le jeu enseigne l'astronomie.
9. WebGLRenderer seulement ; `V.horizon()` pour la brume ; `lineaire: true` avec un compositeur ; pas de son dans le module.

## Comment c'est fait

- **Étoiles** : 5 080 étoiles jusqu'à la magnitude 6, six octets chacune (ascension droite, déclinaison, magnitude, couleur), rangées de la plus brillante à la plus faible. Le bloc est fabriqué par `python3 -I outils/kwfx-nuit/donnees.py <bsc5-all.json> <sortie.js>` puis collé dans le module, avec 49 noms français et onze figures.
- **Temps sidéral, Soleil, Lune** : formules à faible précision de l'Astronomical Almanac. La Lune est corrigée de la parallaxe : vue du sol, elle est jusqu'à un degré plus bas.
- **Du ciel à la scène** : une matrice 3 × 3 par instant (`KwFX_NUIT.matrice`). Le rendu ne déplace aucune étoile : il tourne tout le catalogue d'un seul bloc.
- **Une étoile à l'écran** : une tache à cœur fixe d'un pixel environ, qui ne maigrit pas quand l'étoile est faible (sinon elle tombe entre deux pixels et s'éteint), et un halo qui grandit avec son éclat. Cinq magnitudes font cent fois plus de lumière, mais environ cinq fois plus d'éclat à l'écran. La taille suit la densité de l'écran.
- **Près de l'horizon** : l'air éteint (0,2 magnitude par épaisseur d'air, repère) et rougit les étoiles ; elles y scintillent plus.
- **Magnitude limite** : 8,3 moins 0,5 par niveau de Bortle, puis la Lune (selon son éclat et sa hauteur) et le crépuscule l'abaissent.
- **Voie lactée** : une bande calculée en coordonnées de la Galaxie, plus claire vers son cœur et vers la Carène, creusée d'une faille sombre et du Sac à charbon.
- **Lune** : un disque tourné vers l'œil, éclairé du côté où est le Soleil. Quinze mers posées à leurs coordonnées sur la Lune, qui se rejoignent comme sur la Lune, quatre cratères clairs. Son sol renvoie la lumière vers sa source : pleine, elle est un disque plat, sans bord sombre. La part sombre laisse voir le ciel et la lumière cendrée.
- **Profondeur** : les étoiles, les figures et la Lune sont écrites tout au fond de la scène et testées contre le décor.

## Sources

- Étoiles : Bright Star Catalogue, 5e édition révisée (Hoffleit et Warren, 1991), domaine public ; fichier repris du dépôt brettonw/YaleBrightStarCatalog (licence MIT).
- Soleil, Lune, temps sidéral : formules à faible précision de l'Astronomical Almanac.
- Éclat de la Lune selon la phase : formule d'Allen (Astrophysical Quantities).
- Matrice équateur vers Galaxie : valeurs J2000 (Hipparcos).
- Mers de la Lune : centres relevés dans les listes publiées (nomenclature de l'Union astronomique internationale, reprise par Wikipédia « List of maria on the Moon » et par la British Astronomical Association), contrôlés le 22 décembre 2026. Les rayons sont des repères : les sources ne donnent pas toutes le même diamètre (mer des Crises : 418 ou 555 km). L'océan des Tempêtes et la mer du Froid sont découpés en plusieurs ronds. Les quatre cratères clairs (Tycho, Copernic, Kepler, Aristarque) sont placés de mémoire : repères.
- Pollution lumineuse : échelle de Bortle (2001).
- Nuits sans lumière : communiqués de la SEOR (campagnes 2024 et 2025) et du Parc national de La Réunion (« Les Jours de la Nuit »).
- Figures des constellations : tracés simplifiés faits pour ce module à partir des désignations de Bayer.
- three.js r187 : ShaderMaterial, Points (documentation relue avec Context7 le 22 décembre 2026).

## Ce qui est mesuré

Sous Node (`tests/kwfx-nuit.test.cjs`, 12 tests), contre PyEphem 4.2.1 (observateur à La Réunion, sans réfraction), à trois dates de 2026 et 2027 :

- la Lune à moins de 0,1° de la référence, le Soleil à moins de 0,1° ;
- la pleine lune et la nouvelle lune à moins de 15 minutes (six phases essayées) ;
- huit étoiles brillantes à moins de 0,5° (l'écart vient du catalogue, en coordonnées de l'an 2000) ;
- le pôle Sud céleste à 21° au-dessus du sud, la Croix du Sud prolongée qui tombe à moins de 5° du pôle, la Polaire toujours sous l'horizon, Orion la tête en bas, le cœur de la Voie lactée à plus de 78° de haut en juillet ;
- par nuit sans Lune, de plus de 2 000 étoiles dans les Hauts à 150 environ au centre-ville (le catalogue s'arrête à la magnitude 6).

Dans Chromium, rendu logiciel (`tests/kwfx-nuit-labo-browser.cjs`, 45 contrôles, paysage et portrait) : Acrux et la Lune sont à leur place à l'écran, la ville efface les étoiles et les lampes qu'on éteint les rendent, la pleine lune éclaire le sol, la Voie lactée ressort par nuit noire, la nuit tourne, le jour éteint les étoiles, aucun élément ne se chevauche en portrait, `?nuit=0` et `?kaz=0` ne cassent rien. Et dans le Directeur : `tests/directeur-nuit-browser.py`.

La beauté du ciel est jugée à l'œil sur captures (`tests/captures-nuit/`), pas mesurée.

## Limites

- Positions de l'an 2000, sans précession ni mouvement propre : jusqu'à un demi-degré d'écart en 2027. Pas de réfraction de l'air.
- Pas de planètes, pas d'étoiles filantes, pas de satellites, pas d'éclipses.
- La Voie lactée est une bande dessinée par le calcul, pas une photographie. Les mers de la Lune sont des ronds posés à leur vraie place, pas une carte.
- L'axe de la Lune est pris parallèle à celui de la Terre (jusqu'à 25° d'écart), sans libration. La Lune est grossie trois fois et demie.
- Magnitude limite, nombre d'étoiles visibles, extinction près de l'horizon et forces de lumière : repères, à faire relire (un club d'astronomie de l'île, l'Observatoire des Makes).
- Dates des Nuits sans lumière : elles changent chaque année ; le labo ne les calcule pas, il choisit un soir d'avril sans Lune.
- Le paysage du labo est inventé. Les lampes ne sont pas des lumières qui éclairent le sol, sauf le fanal de la kaz.
- Les couleurs sont écrites pour l'écran ; dans une chaîne de rendu, `lineaire: true` les convertit, sans mesure faite dans un jeu.
- Coût non mesuré sur tablette. Mesuré dans Chromium (rendu logiciel) seulement. Non testé sur iPhone ni iPad. Aucun jeu branché.
