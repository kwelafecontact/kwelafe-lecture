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

## Version 2.0 (30 décembre 2026) : le cône, les cheveux de Pelé, l'éruption de 2026

Demande de KWélafé : il manquait les cheveux de Pelé et le cône éruptif qui grandit ; se concentrer sur le volcan réunionnais, avec de vraies données.

**Le cône** (`KwFX_LAVE.edifice`, calcul pur, maille de 2 m ; `monterCone`, rendu). Il n'est jamais agrandi : des paquets de lambeaux retombent, se soudent près de la bouche, glissent plus loin. Rideau de feu le long de la fissure, puis une seule bouche en moins de 36 h, flanc aval ouvert par la lave, puis fermé, lac de lave, débordements, pans qui s'effondrent. Compte exact de la lave projetée (2 % de la lave émise).

| | Mesuré | Calculé |
|---|---|---|
| 24 septembre 2022 | 19 m | 19 m |
| 3 octobre 2022 | près de 40 m, bouche de 75 m | crête la plus haute 37 à 40 m, bouche de 70 m |
| 27 février 2026 | 19 m (bord nord-est) | 18 m |
| 22 mars 2026 | environ 25 m | 28 m |

Ces quatre hauteurs ont servi au réglage : ce n'est pas une preuve. Les débits de 2022 sont supposés, et la part de lave qui reste sur le cône n'est pas la même en 2022 (`tient: 1`) et en 2026 (0,7).

**Les cheveux de Pelé** (`cheveux`, calcul pur ; `loupe`, modèle Blender `outils/kwfx-lave/pele.py`). Ils naissent si le jet passe la crête, partent avec le vent, retombent (carte codée en couleur). En vol ils sont grossis pour être vus, l'écran le dit ; à la loupe, dalle de 34 cm, ils sont à l'échelle. Vitesse de chute et quantités : repères. La consigne de la préfecture et de l'ARS est affichée.

**L'éruption du 13 février au 12 avril 2026**, calculée à l'avance (`node outils/kwfx-lave/eruption2026.cjs`, deux minutes, écrit `eruption-2026.js`), se parcourt dans les deux sens par `S.charger()`. RN2 : 671 h calculées, 670 mesurées. Mer : 733 h, 734 mesurées. Volume : 35,8 millions de m³, 29,9 à 36,7 mesurés. Plateforme : 8,9 ha, environ 8,5 mesurés. Les débits, répartis à la main, ont été retouchés après le 20 mars pour rester dans ces fourchettes ; route et mer ne dépendent pas de cette retouche.

**Aussi** : lave cordée et gratons (`V.regler({ laves: 1 })`), panache bleuté (`gaz`), foyers dans la végétation (`creer({ vegetal })`), blocs qui roulent au front, mer profonde (`fonds`), houle qui ronge la plateforme (`simulation({ houle: 1 })`), soufre, fumerolles et fentes rouges après la fin, sismogramme (`ecoute`, `trace` : dessin, pas un enregistrement), noms des lieux, vues du Piton de Bert et du Pas de Bellecombe, son (trois bruitages de la sonothèque). Sans ces options, rien ne change pour les autres jeux.

Sources de la 2.0 : bulletins mensuels de l'OVPF-IPGP de février et d'avril 2026 ; Futura (2022, et L. Leduc 2024) ; Objectif Volcans, 23 mars 2026 ; Ph. Mairine, académie de La Réunion ; Duffield et al. 1977 (USGS) ; préfecture et ARS de La Réunion ; La 1ère, avril 2020 ; L. Michon (hal-01583061). Forme du cône observée sur la photo de Delphine Smittarello, 18 juillet 2017 (imaggeo.egu.eu, CC BY 3.0) ; aucune photo n'est une texture. Lieux : OpenStreetMap, Wikipédia, PeakVisor.

Limites de la 2.0 : pente sous-marine, érosion, chute des cheveux, forme des touffes et sismogramme sont des repères ; trois cônes au plus ; effondrement de tunnel non montré ; coût mesuré en calcul seulement (10 ms par heure d'éruption, 6 ms par vue relue, sur la machine de travail), jamais sur tablette ; son non écouté ; à faire relire par l'OVPF.

## Version 2.1 (30 décembre 2026) : comprendre le volcan

Demande de KWélafé : compléter le labo avant d'en tirer une expérience éducative. L'interface de ces ajouts est dans `jeux/kwfx-lave-labo/comprendre.js`.

- **Le volcan en coupe** (`KwFX_LAVE.coupe`, `dessous(t, mode)`, `agesCoupe`) : le vrai relief coupé du nord au sud, la poche, les anciennes fissures, le magma qui monte et sort à 2 056 m, ou le piston de 2007. Hauteurs non exagérées, fissures grossies.
- **Avril 2007** (`dolomieu(R)`, scénario `a2007`, `eruption-2007.js` fait par `node outils/kwfx-lave/eruption2026.cjs 2007`) : 48 paliers, à la bonne heure, au-dessus et en coupe. **Le relief des tuiles date d'avant l'effondrement** : le labo creuse le cratère d'aujourd'hui à l'ouverture.
- **Surveiller** (`stations`, `ondes`, `onde`, `localiser`, scénario `surveille`) : vingt stations à leur place, une secousse ralentie cinq fois, les tracés, et la recherche du lieu avec dix heures d'arrivée.
- **Alertes** (`niveaux`, `alerte(h)`) : les six niveaux et leur suite réelle en 2026, sur la frise, avec l'Enclos et la RN2.
- **Cinq roches** (`roches`, `outils/kwfx-lave/roches.py`, `.blend` gardé, `modeles/roches-volcan.glb`) : lave cordée, gratons, scorie, bombe, océanite, avec une règle de 10 cm.

| Avril 2007 | Mesuré | Calculé |
|---|---|---|
| La lave coupe la RN2 | 5,5 h après le début | 5,4 h |
| Elle entre en mer | 11 h | 9,8 h |
| Lave sortie | 210 millions de m³ | 200 |
| Trou du Dolomieu, 30 h après | 90,8 millions de m³ | 83 |
| Trou du Dolomieu, à la fin | 126,6 millions de m³ | 129,6 |
| Plateforme en mer | 45 ha | 115 ha |

L'heure de la route a servi au réglage et la forme du trou est réglée sur ses volumes : ce ne sont pas des contrôles à l'aveugle. La plateforme est deux fois et demie trop grande (fond marin supposé), l'écran le montre. Supposés : forme de la poche, trajet du magma, vitesse des ondes (3,5 km/s), profondeur comptée depuis le bord le plus haut. La scorie est faite d'après un échantillon américain, faute de photo réunionnaise libre. Pas fait : toit de tunnel qui s'effondre, lave sous l'eau.

## Le labo

Dix scénarios : naissance d'un cône, cheveux de Pelé, éruption de 2026, tunnels, fissure dans l'Enclos, fontaine de lave, jusqu'à la mer, nuit rouge, sous la pluie (les gouttes se posent sur la vitre de l'écran, KwFX Vitre), après l'éruption (la coulée figée). Cinq réglages : débit, fluidité, pluie, heure, vitesse du temps. Trois vues : le volcan, la bouche, le front de la coulée. Un toucher sur la pente ouvre une bouche (quatre au plus). Le panneau dit en toutes lettres que les chiffres sont des repères et qu'en cas d'éruption seules comptent les consignes de la préfecture et de l'Observatoire volcanologique.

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

- `tests/kwfx-lave.test.cjs` (23 tests Node) : relief, volcan inventé, volume émis conservé à 1 % près, la lave descend, plus de débit ou de fluidité donne une coulée plus longue, la pluie refroidit, l'arrêt mène à la fin, route coupée puis mer atteinte dans cet ordre, même graine même coulée, repli hors navigateur, ligne du Cœur.
- `tests/kwfx-lave-labo-browser.cjs` (Chromium, rendu logiciel, boucle arrêtée) : paysage 1180 × 720 et portrait 390 × 844, les six scénarios, lave visible à l'image, relief plus sombre la nuit, toucher qui ouvre une bouche, arrêt et fin, `?lave=0` sans erreur, boutons sans chevauchement, un passage avec la chaîne de rendu. `--vite` saute ce dernier passage. Captures dans `tests/captures-lave/`.
- `tests/directeur-lave-browser.py` : le labo dans le Directeur (page du dépôt et copie de Studio, paysage et portrait).
- Sous Node, sur le relief réel : un pas de simulation prend environ 0,05 ms (mesure sur cette machine, pas sur une tablette).

Le réalisme est jugé à l'œil sur captures. Rien ne mesure la ressemblance avec une vraie coulée.

## Limites

- **Repères** : seule la taille du cône est réglée sur des mesures. Ce n'est pas un outil de prévision ni d'alerte.
- Tunnels : voir plus haut ce qui est repère.
- Le sol est une image fabriquée de 12 m par point : de près, il est flou. Le labo est fait pour être regardé de loin ou à mi-distance.
- La mer est un plan simple : pas de vagues dessinées.
- Le clair de lune est un repère (KwFX Plateau n'en donne pas).
- WebGLRenderer seulement ; coût non mesuré sur iPhone ni iPad ; la qualité « belle » avec la chaîne de rendu n'a été vue qu'en rendu logiciel.
- Pas de son dans le module (le labo a le sien). Aucun jeu branché : Volkan la pété et Garde de l'île sont les premiers candidats.
- À faire relire par l'OVPF avant tout usage scolaire.
