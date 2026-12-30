# KwFX Lave : la coulée sur le vrai relief du volcan (22 décembre 2026)

Statut : **non Stable**. Mesuré dans Chromium (rendu logiciel) seulement. **Non testé sur iPhone ni iPad.** Aucun chiffre de fluidité. Aucun jeu ne s'en sert encore.

Demande de KWélafé (22 décembre 2026) : ajouter des labos au Directeur d'effets, « dans l'ordre ». Celui-ci est le premier des sept : Volcan et lave.

## Ce que c'est

Module `jeux/paille-en-queue/lib/commun/kwelafe-fx-lave.js` (`KwFX_LAVE` 1.0), option `lave` du Cœur, savoir inscrit par le module dans la mémoire d'iakwfx. Labo `jeux/kwfx-lave-labo/` (outil, pas un jeu) et labo « Volcan et lave » du Directeur d'effets (famille Effets, juste après la Vitre de l'écran).

Deux parties, séparées exprès :

- **La simulation** est du calcul pur. Elle se teste sans navigateur. La lave sort d'une bouche ou d'une fissure, passe vers les points voisins plus bas, refroidit, se couvre d'une croûte quand elle ralentit, fige, et la lave figée devient du sol : c'est elle qui fait les levées, les chenaux et le delta en mer. Elle dit quand la route est coupée, quand la mer est atteinte et quand l'éruption est finie.
- **Le rendu** se pose dans une scène three.js. Le terrain est déplacé par l'épaisseur de lave, la croûte est faite de plaques que le courant emporte, les fentes rougeoient, la roche figée garde un moment un cœur rouge que la nuit laisse voir. Fontaine de lave, panache de gaz et de cendres, vapeur là où la lave entre en mer, lueur de la coulée sur les pentes voisines.

Le relief du labo est le vrai : le Piton de la Fournaise, de l'Enclos jusqu'à la mer (15,7 km sur 10,7 km, un point tous les 35,7 m), découpé dans le relief de la carte 3D de La Réunion du Studio, avec la route nationale d'OpenStreetMap.

## Mode d'emploi

```js
// kwelafe-fx-lave.js chargé (option « lave » du Cœur), jeu three.js
const R = KwFX_LAVE.relief(KW_RELIEF_FOURNAISE);        // ou KwFX_LAVE.cone({ l: 160, h: 120 }) pour un volcan inventé
const S = KwFX_LAVE.simulation({ relief: R });
S.ouvrir({ x: 176, y: 152, debit: 45, fissure: { dx: 0.5, dy: 1, n: 6 } });   // en points du relief
S.sur('route', e => { /* la coulée coupe la route */ });
S.sur('mer',   e => { /* la lave arrive à la mer */ });
S.sur('fin',   e => { /* tout est figé */ });

const V = KwFX_LAVE.creer({ THREE, scene, relief: R, simulation: S, sol: textureDuSol, qualite: 2 });
// dans la boucle du jeu, avant le dessin :
S.pas(2);                                   // 2 pas = 2 minutes d'éruption
V.soleil(direction, couleur, force);        // KwFX_PLATEAU.soleilDe(heure) donne les trois
V.maj(dt);
```

Autres commandes : `S.fermer()` (l'éruption s'arrête, la lave refroidit et fige), `S.debit(q)`, `S.regler({ fluidite, pluie })`, `S.avancer(heures)`, `S.recommencer()`, `S.etat()` (heures, volume émis, surface, longueur, température, route, mer, fin), `V.regler({ gain, lueur, nuit, mouille, panache })`, `V.pointer(origine, direction)` (où le doigt touche le relief), `V.monde(x, y)` (un point du relief dans la scène), `V.liberer()`.

Coupe-circuit : `?lave=0` (le rendu rend `null`, la simulation tourne toujours, le jeu garde son décor).

### Fabriquer un autre relief

`python3 -I outils/kwfx-lave/fabriquer-relief.py` découpe le relief dans `jeux/carte-3d-reunion/h.png`, calcule l'intérieur de l'Enclos, trace d'anciennes coulées le long de la plus grande pente et écrit `relief-fournaise.js` et `sol-fournaise.jpg` dans le labo. Le sol est une image **fabriquée** : les anciennes coulées y sont un repère visuel, pas une carte des coulées réelles.

## Les tunnels de lave (version 1.2, 23 décembre 2026)

**Le calcul.** Option `tunnels` (0 à 1, zéro par défaut : rien ne change pour qui ne demande rien). Quand la croûte tient des heures, elle devient un toit dont l'épaisseur suit la racine du temps (0,078 m par racine d'heure, Hon et al. 1994, Hawaï). Le toit isole, la lave reste fluide, va plus loin et ressort à l'air libre plus bas (`S.resurgences()`). Quand la lave s'en va, il reste un vide (`champs.vide`, 4 m au plus). Le volume est conservé à 1 % près.

**Face à une vraie éruption** (février 2026, bulletins de l'OVPF-IPGP) : route coupée à 670 h, calcul 671 h ; mer à 734 h, calcul 733 h. Sans tunnels : 768 h, et jamais la mer. Le pouvoir isolant du toit est un repère choisi une fois, par quelqu'un qui connaissait l'éruption : ce n'est pas une preuve. En haut du volcan, le front calculé descend trop vite.

**L'intérieur.** `KwFX_LAVE.interieur({ THREE, scene, modele })` : une coupe de tunnel de 26 m faite dans Blender (`outils/kwfx-lave/tunnel.py`, `.blend` gardé, `jeux/kwfx-lave-labo/modeles/tunnel.glb`). `regler({ age: 0 à 1 })` passe du chenal ouvert au toit qui se ferme, à la lave qui passe dessous, aux banquettes, puis au tunnel vide avec ses stalactites et son regard. Vues : en coupe, dedans, sous le regard. Adresse : `?tunnel=0.5`.

Mesures : tunnel du Brûlé des Citrons Galets (L. Michon, Université de La Réunion, hal-01583115) : 1,5 m de haut en moyenne, jusqu'à 4 m de diamètre, banquettes, stalactites, regards. Largeur des marches, longueur des gouttes, épaisseur du toit de la coupe : repères. La maille du relief (36 m) est bien plus large qu'un vrai tunnel : la vue « sous le toit » est un code de couleurs, pas ce que l'œil verrait.

## Le labo

Six scénarios : fissure dans l'Enclos, fontaine de lave, jusqu'à la mer, nuit rouge, sous la pluie (les gouttes se posent sur la vitre de l'écran, KwFX Vitre), après l'éruption (la coulée figée). Cinq réglages : débit, fluidité, pluie, heure, vitesse du temps. Trois vues : le volcan, la bouche, le front de la coulée. Un toucher sur la pente ouvre une bouche (quatre au plus). Le panneau dit en toutes lettres que les chiffres sont des repères et qu'en cas d'éruption seules comptent les consignes de la préfecture et de l'Observatoire volcanologique.

Adresse : `?sc=mer` (scénario de départ), `?qualite=0|1|2|auto`, `?chaine=0` (sans KwFX Chaîne), `?vitre=1`, `?pause=1` (la boucle attend ; un test ou une capture appelle `KwLaveLabo.dessiner()`).

Le Directeur et les tests le pilotent par `window.KwLaveLabo` : `scenario`, `regler`, `vue`, `ouvrir`, `arreter`, `recommencer`, `avancer`, `dessiner`, `pause`, `etat`, `scenarios`.

## Règles (inscrites dans la mémoire d'iakwfx)

1. Tout est repère : débits, vitesses, refroidissement et épaisseurs ne sont calés sur aucune éruption réelle. Le dire à l'écran dès qu'un chiffre s'affiche. Ce n'est pas un outil de prévision.
2. La simulation est pure et rejouable : la tester sous Node avant de toucher au rendu. Le rendu ne change jamais la simulation.
3. La lave figée devient du sol. Ne pas la remettre à plat entre deux coulées.
4. Le jour, une coulée est sombre avec des fentes orange ; c'est la nuit qu'elle éclaire. Régler la lueur avec l'heure, pas à la main.
5. Une coulée vue de loin est un ruban : garder des plaques assez grandes pour être lues, et les fondre en leur moyenne quand elles passent sous le pixel.
6. WebGLRenderer seulement. Avec KwFX Chaîne : `sol: false` et `ombres: false`, le terrain a son propre éclairage. Pour un rendu WebGPU, `KwFX_TSL` a sa matière de lave.
7. Ton doux : pas de maison détruite ni de panique à l'écran. On montre le phénomène, la route coupée et la mer atteinte, et ce que font les gardiens de l'île.
8. Pas de son dans le module : le jeu joue ses bruitages (sonothèque du Directeur ou ElevenLabs, jamais de voix) sur les événements mer, route et fin.

## Comment c'est fait

Simulation : un automate cellulaire sur la grille du relief. Chaque point porte une épaisseur de lave, une température, une épaisseur figée, une croûte et une vitesse. À chaque pas (une minute), la lave au-dessus d'une épaisseur critique passe vers les voisins plus bas, en proportion du carré de la dénivelée ; l'épaisseur critique monte quand la lave refroidit. Le refroidissement est plus fort quand la lave est mince, sous la pluie et dans la mer. Sous une température seuil, la lave fige par tranches et s'ajoute au sol.

Rendu : un maillage du relief (un point sur deux en qualité légère) avec une jupe qui le prolonge jusqu'à la brume, un seul matériau. Deux textures de données refaites quand la simulation avance (épaisseur, température, figé, croûte ; vitesse). Plaques de Voronoï emportées par la vitesse en deux phases fondues, pour que le dessin ne s'étire jamais. Couleur de corps noir pour la lave. Lueur sur les alentours lue dans les niveaux flous de la texture de température. Fontaine, panache et vapeur : des points sans état, tout se calcule dans le shader.

## Sources

Principes seulement, aucun code ni ressource repris.

- Température d'émission du basalte d'environ 1 150 °C ; lave lisse (pāhoehoe) ou en gratons (ʻaʻā) selon le relief et le débit : article de L. Leduc, Futura, 24 décembre 2024.
- 1 130 °C mesurés dans une coulée active, tunnels de lave et « cassé des Grandes Pentes » : communiqués de l'OVPF, mars 2026.
- Arrivée en mer : panaches de vapeur et de gaz acides (NASA Earth Observatory, d'après l'OVPF).
- 95 % des éruptions dans l'Enclos, environ deux par an depuis 1979 (publication de l'IRD) ; sommet à 2 632 m (Global Volcanism Program).
- Principe des automates cellulaires de coulées de lave (épaisseur critique, refroidissement, figeage) : littérature publique.
- Relief : tuiles Terrarium de la carte 3D de La Réunion du Studio. Route nationale : OpenStreetMap, ODbL.

## Ce qui est mesuré

- `tests/kwfx-lave.test.cjs` (11 tests Node) : relief, volcan inventé, volume émis conservé à 1 % près, la lave descend, plus de débit ou de fluidité donne une coulée plus longue, la pluie refroidit, l'arrêt mène à la fin, route coupée puis mer atteinte dans cet ordre, même graine même coulée, repli hors navigateur, ligne du Cœur.
- `tests/kwfx-lave-labo-browser.cjs` (Chromium, rendu logiciel, boucle arrêtée) : paysage 1180 × 720 et portrait 390 × 844, les six scénarios, lave visible à l'image, relief plus sombre la nuit, toucher qui ouvre une bouche, arrêt et fin, `?lave=0` sans erreur, boutons sans chevauchement, un passage avec la chaîne de rendu. `--vite` saute ce dernier passage. Captures dans `tests/captures-lave/`.
- `tests/directeur-lave-browser.py` : le labo dans le Directeur (page du dépôt et copie de Studio, paysage et portrait).
- Sous Node, sur le relief réel : un pas de simulation prend environ 0,05 ms (mesure sur cette machine, pas sur une tablette).

Le réalisme est jugé à l'œil sur captures. Rien ne mesure la ressemblance avec une vraie coulée.

## Limites

- **Repères** : aucun chiffre n'est calé sur une éruption réelle. Ce n'est pas un outil de prévision ni d'alerte.
- Tunnels : voir plus haut ce qui est repère. Pas de gaz ni de retombées de cheveux de Pélé, pas de feu de végétation.
- Le sol est une image fabriquée de 12 m par point : de près, il est flou. Le labo est fait pour être regardé de loin ou à mi-distance.
- La mer est un plan simple : pas de houle ni de delta visible sous l'eau.
- Le clair de lune est un repère (KwFX Plateau n'en donne pas).
- WebGLRenderer seulement ; coût non mesuré sur iPhone ni iPad ; la qualité « belle » avec la chaîne de rendu n'a été vue qu'en rendu logiciel.
- Pas de son dans le module. Aucun jeu branché : Volkan la pété et Garde de l'île sont les premiers candidats.
- À faire relire par l'OVPF avant tout usage scolaire.
