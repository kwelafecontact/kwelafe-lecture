# KwFX TSL : les matériaux en TSL du cœur de KwFX

Version 1.2, 21 décembre 2026 (v1.1 du 20 décembre). Statut : non Stable. Testé dans Chromium seulement (backend WebGL2 de WebGPURenderer, puis WebGPU logiciel SwiftShader). Non testé sur iPhone ni iPad.

## Ce que c'est

TSL (*Three Shading Language*) est le langage de shaders de three.js. On écrit l'effet en JavaScript, en assemblant des « nœuds », et three.js le traduit en WGSL pour WebGPU ou en GLSL pour WebGL2. Le même code sert donc aux deux rendus.

`KwFX_TSL` range dans le cœur les matériaux TSL des jeux Kwélafé, pour que tout jeu three.js les reprenne sans les recopier. La lave et la mer viennent de Volkan la pété 3D (`jeux/volkan-la-pete/lave-tsl.js`).

## Les matériaux

| Fonction | Pour quoi | Ce qu'il fait | Réglages (`regler`) |
|---|---|---|---|
| `eau` | Lagon, mer, bassin | Vagues aux normales exactes, turquoise qui fonce avec la profondeur lue à l'écran, écume au bord et sur les crêtes, caustiques, reflet du ciel | `clarte`, `ecume`, `vagues`, `profondeurMax`, `caustiques`, `surface`, `profond` |
| `lave` | Volcan, tunnels, coulées | Croûte en plaques, fissures qui respirent, relief, refroidissement progressif | `quantite`, `froid` (0 à 1), `force` |
| `lueur` | Letchi précieux, lampes | Peau granuleuse en relief, lueur de bord, pulsation douce. Rouge, jamais doré | `couleur`, `lueur`, `intensite`, `pulsation` |
| `vent`, `feuillage`, `ventSur` | Cocotier, bananier, fanjan, herbe | Rafales qui traversent la scène, folioles découpées par le matériau (`feuille: 'palme'`, `'bananier'`, `'fanjan'`), lumière à travers la feuille | `vent`, `force`, `vitesse`, `translucide`, `couleur` |
| `tissu` | Drapeau, linge | Plis aux normales exactes, reflet de tissu, bord qui retombe sans vent | `amplitude`, `frequence`, `vitesse`, `vent` |
| `cascade` | Cascade, rivière qui tombe | Filets qui accélèrent, bouillons au pied, bords fondus | `debit`, `vitesse`, `couleur` |
| `pluie` | Averse | Rideau de traits qui tombent, couché par le vent | `pluie`, `vitesse`, `penche` |
| `mouille` | Sol sous la pluie | Le sol fonce et brille, flaques dans les creux, ronds des gouttes | `pluie`, `mouille`, `couleur` |
| `brume` | Hauts, embruns, vapeur | Nappes douces qui dérivent ou qui montent (`monte: true`) | `densite`, `vitesse`, `couleur` |
| `feu`, `braise` | Feu de bois, fanal | Flamme sur un plan, bûches aux veines rouges | `force`, `vitesse`, `vent` |
| `tole` | Toit de kaz | Ondes en relief, rouille en coulures, gouttes après la pluie | `rouille`, `gouttes`, `couleur` |
| `verre` | Fanal, vitres | Transmission vraie, suie en haut ; `simple: true` sur appareil lent | `teinte`, `suie` |
| `roche` | Plage, coulées anciennes | `type: 'sable'` : sable noir, rides, paillettes d'olivine, bande mouillée par la vague ; `type: 'basalte'` : vésicules en relief | `humide`, `rivage`, `largeur`, `couleur` |
| `ciel` | Fond de scène | Dégradé, soleil, nuages, étoiles ; sert aussi d'éclairage d'environnement | `nuages` ; l'heure par `lib.heure(h)` |
| `nuages` (v1.2) | Cumulus au large, nuage accroché au rempart | Vrai volume traversé pas à pas dans une boîte, ombre propre vers le soleil, base plate et sommet bourgeonnant ; nappe de brume sous la qualité 2 | `couverture`, `densite`, `vitesse` |

Et pour la scène : `lib.heure(h)` (soleil et ciel de l'île pour une heure, rend direction, couleur, intensité), `lib.soleil(x, y, z)`, `lib.eclat({ scene, camera, renderer, Bloom })` (vrai éclat : la lave, la flamme et le letchi rayonnent), `KwFX_TSL.cielDe(h)` (le même calcul, sans three.js).

## Mode d'emploi

```js
// dans un jeu three.js qui a déjà son rendu par KwFX_WEBGPU.choisirRendu()
const T = await import('../commun/three.tsl.js');
const tsl = KwFX_TSL.creer({ THREE, T, renderer, qualite: 2 });   // null sans WebGPURenderer
const mer = tsl ? tsl.eau({ vagues: 0.05 }).materiau : materiauDOrigine;
// à chaque image :
if (tsl) tsl.maj(tempsDuJeuEnSecondes);
```

- Un seul matériau par famille, partagé par tous les objets de cette famille.
- Les réglages passent par des uniformes (`regler`) : rien n'est recompilé. Changer la qualité refait la bibliothèque.
- Le temps vient du jeu (`maj`), pour que la pause fige tout. `temps: 'auto'` prend le nœud `time` de TSL.
- Le vent et la pluie se règlent depuis la météo du jeu (`KwFX_METEO`) : une seule météo par jeu.
- L'eau lit la profondeur à l'écran : le fond (sable) doit exister sous l'eau. Le plan d'eau est horizontal.
- Les feuilles découpées veulent des UV simples : x en travers, y du pied à la pointe. Une palme est une bande.
- Qualité 0 à 4 : 1, 1, 2, 2 ou 3 octaves de bruit ; sous 2, pas de relief, de caustiques ni de paillettes. Partir de 2 sur iPhone et iPad. Sur le backend WebGL2, la qualité 4 est ramenée à 3 (3 octaves y ont fait perdre le contexte en rendu logiciel ; `lib.etat().note` le dit).
- `KwFX_TSL.conseiller({ theme, mobile, enfants, nbMateriaux })` donne la recette et les précautions.
- `?tsl=0` coupe tout.

## Chaîne de repli

Les nœuds TSL demandent un `WebGPURenderer`. `KwFX_WEBGPU.choisirRendu()` en donne un quand le navigateur a WebGPU, et un `WebGLRenderer` classique sinon (Safari avant iOS 26, `?webgpu=0`). Dans ce cas `creer()` renvoie `null`, `KwFX_TSL.etat().raison` dit pourquoi, et le jeu garde ses matériaux d'origine. Il faut donc toujours les garder.

Les nœuds tournent aussi sur le backend WebGL2 de `WebGPURenderer` (essai : labo avec `?forcegl=1`).

## Le labo

`jeux/kwfx-tsl-labo/` (outil, pas un jeu). Sept scènes, une à la fois : lagon de l'Hermitage, plage de sable noir, coulée de lave, cascade, kaz sous la pluie, brume des Hauts, veillée au feu de bois. Réglages : heure (boutons Jour, Coucher, Nuit), vent, pluie, un réglage propre à la scène, qualité, éclat, pause. La case « Météo vivante » laisse `KwFX_METEO` régler l'heure, le vent et la pluie. Sur la coulée, la pluie refroidit la lave peu à peu et fait monter de la vapeur.

- Décor modelé avec Blender : `outils/tsl-blender/generer_decor.py` (module bpy, sans application) écrit `outils/tsl-blender/blend/decor-tsl.blend` (gardé), `modeles/decor.glb` et `modeles/decor-data.js` (le même GLB en texte, que le labo charge). Palmier, mât, feu de bois, fanal, rochers, falaise, abri à toit de tôle, bananier, fanjan, letchi, coulée. Nombre d'or : palmes, feuilles et frondes à l'angle d'or (137,5°), par 8 ou 13 ; hauteurs en rapports φ.
- Lumière : ciel du module en fond et en éclairage d'environnement (PMREM, refait quand l'heure change), ombres douces, étalonnage ACES (`?ton=agx` pour comparer), éclat (`?bloom=0` le coupe), brouillard de distance.
- Le drapeau est Lo Mahavéli (dessin de `KwFX_DRAPEAU`). Lien kwelafeproduction.com visible.
- `?scene=volcan` ouvre une scène ; `?forcegl=1` force le backend WebGL2 ; `?ombres=0`, `?env=0`.
- Pilotage depuis une autre page : `window.KwTslLabo.regler({ scene, heure, vent, pluie, force, qualite, eclat, pause })` et `.etat()`.

Directeur d'effets : section `#tsl` « Matériaux TSL » (page du dépôt et copie de Studio `directeur-v1/`), cadre sur le labo, sept scènes, trois heures, trois qualités ; cadre gelé hors écran.

Aucun jeu branché pour l'instant. Volkan la pété garde sa propre lave TSL.

## Tests

- `tests/kwfx-tsl.test.cjs` : catalogue, repli, construction de tous les matériaux avec un faux three.js, réglages, qualité, ciel selon l'heure, conseiller, Cœur et mémoire, copies du labo, décor de Blender.
- `tests/kwfx-tsl-browser.cjs` : les sept scènes sur le backend WebGL2 (image relue, mouvement, curseurs, jour et nuit, qualité, météo vivante), le lagon en WebGPU logiciel, les replis `?webgpu=0` et `?tsl=0`, paysage et portrait, lien visible hors du panneau. `--vite` saute le cas WebGPU. Rapport : `certification/kwfx-tsl-browser.txt`.
- `tests/directeur-tsl-browser.py` : la section du Directeur, deux pages, paysage et portrait.

## Limites

- Mesuré dans Chromium en rendu logiciel seulement : le coût réel sur iPhone et iPad n'est pas mesuré. À faire : `jeux/banc-appareil/` sur l'appareil, avec et sans `?tsl=0`.
- En WebGPU, seule la scène du lagon est relue par le test (le rendu logiciel y met plusieurs minutes par image) ; les six autres sont vérifiées sur le backend WebGL2.
- Les couleurs et le trajet du soleil sont des repères d'artiste d'après photos (lagon de l'Hermitage), pas des mesures. Aucune photo n'est copiée.
- L'eau à profondeur d'écran et le verre à transmission redessinent la scène une fois de plus : un seul de chaque par scène.
- Les feuilles découpées ne reçoivent pas d'ombre dans le labo (leur ombre, non découpée, les tacherait) ; leur ombre portée au sol est celle de la bande entière.
- Le relief par dérivées d'écran se voit en petits pavés de près.
- Le rendu est jugé à l'œil sur captures. Aucun son dans le labo.

## Version 1.2 : premier lot « réalisme » (21 décembre 2026)

Demande de KWélafé : rapprocher les labos de la réalité, en regardant ce que font les grands moteurs. Ce lot touche le labo Matériaux TSL seulement. Les autres labos du Directeur restent à faire, un par un.

Ce qui a été lu, et ce qui en est repris (principes seulement, aucun code ni ressource copiés) :

| Source | Idée reprise | Où |
|---|---|---|
| Guide TSL de three.js, nuages volumétriques (Context7, 21 déc. 2026) | Traverser une boîte pas à pas, loi de Beer à deux lobes, second relevé vers le soleil pour l'ombre propre | `lib.nuages()` |
| three.js, brouillard volumétrique | Départ du rayon décalé d'un pixel à l'autre pour éviter les bandes avec peu de pas | `lib.nuages()` |
| Guerrilla Games, nuages de Horizon Zero Dawn (SIGGRAPH 2015) | Base plate, sommet bourgeonnant, couverture pilotée par la météo | `lib.nuages()`, branché sur la pluie et le vent du labo |
| web-ocean (océan WebGPU) | Lueur des crêtes à contre-jour | `lib.eau()` |
| Epic, Lumen (Unreal Engine 5) | Les reflets doivent montrer le ciel même hors écran | `lib.eau()` : reflet du ciel par Fresnel, sans dépendre de l'éclairage d'environnement |

Changements :

- `lib.nuages({ couverture, densite, vitesse, proportions, echelle, opacite, devant, pas })` : à poser sur une `BoxGeometry(1,1,1)` mise à l'échelle. `proportions` = l'échelle de la boîte, pour garder des bourgeons ronds. `devant: true` dessine les faces avant, pour un nuage qui passe devant un relief pris dans la boîte (caméra toujours dehors). Pas : 10, 16 ou 26 selon la qualité 2, 3 ou 4.
- `lib.eau()` : la mer renvoie le ciel au ras de l'horizon (`reflet`, 0,55 par défaut) et la crête d'une vague à contre-jour laisse passer la lumière (`traverse`, 0,45 par défaut ; qualité 2 et plus).
- `lib.ciel()` : les nuages du dôme se font de l'ombre (flanc éclairé, flanc à l'ombre, cœur plus gris ; qualité 2 et plus) et un voile clair marque l'horizon.
- `lib.eclat({ vignette })` : vignette douce d'objectif, 0 par défaut ; le labo la met à 0,16.
- Labo : un cumulus au large dans « lagon » et « plage », un nuage accroché au rempart dans « hauts ». `?nuages=0` les coupe.

Ce qui est vérifié : 14 tests Node ; test navigateur `tests/kwfx-tsl-browser.cjs --vite` (backend WebGL2, rendu logiciel) ; captures regardées en paysage (lagon à midi et au coucher, plage, hauts).

Limites, dites franchement :

- Ce lot améliore l'image, il ne met pas KwFX au niveau d'Unreal Engine ni au-dessus. Lumen, Nanite et l'océan par transformée de Fourier demandent du matériel et des techniques que le web sur iPhone et iPad ne permet pas aujourd'hui.
- Le nuage volumétrique ne lit pas la profondeur de la scène : un objet placé dans la boîte serait recouvert.
- Son coût sur iPhone et iPad n'est pas mesuré. Commencer par une seule boîte et mesurer avec `jeux/banc-appareil/`.
- Le cas WebGPU réel n'a pas été rejoué pour ce lot (seulement le backend WebGL2).
- Aucun jeu n'utilise encore `lib.nuages()`.

Suite proposée, un lot par labo : occlusion ambiante et reflets d'écran (nœuds `ao` et `ssr` de three.js, à rapatrier dans `jeux/commun/`), brouillard volumétrique dans les Hauts, puis Météo, Eau claire, Plante 3D et Ombres.
