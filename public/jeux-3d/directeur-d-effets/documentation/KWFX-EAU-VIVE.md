# KwFX Eau vive : la rivière claire, le lagon et les bichiques

Module `kwelafe-fx-eau-vive.js` (`KwFX_EAU_VIVE` 1.1, 23 décembre 2026), option `eau-vive` du Cœur.
Labo : `jeux/kwfx-eau-labo/` (outil, pas un jeu). Directeur d'effets : labo « Eau claire et alevins », onglet « Rivière et lagon ».

**Statut : non Stable.** Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad, fluidité non mesurée, réalisme jugé à l'œil sur captures. Aucun jeu branché.

## Ce que le module calcule

| Ce qu'on voit | D'où ça vient |
|---|---|
| L'eau qui tombe, contourne les blocs, ralentit dans le bassin | Équations de Saint-Venant sur une grille de 20 cm. Ce qui entre sort ; un lac au repos reste au repos. |
| Le fond qui ondule | Chaque regard est dévié par la pente de l'eau (loi de Snell), puis cherche ce qu'il y a vraiment dessous. |
| Les filets de lumière sur les galets | Les vaguelettes font loupe : chaque rayon de soleil est dévié, la lumière n'est ni créée ni perdue. |
| L'eau verte ou turquoise | Le rouge est absorbé en premier. Lagon réglé sur la mesure de Saint-Gilles : 67 % de la lumière à un mètre. |
| L'eau blanche | Elle naît là où le courant perd son énergie d'un coup, le courant l'emporte, elle meurt en une seconde et demie. |
| La crue brune | La turbidité suit le débit ; à 44 m³/s on ne voit plus à quelques centimètres. |
| Le banc qui remonte | Chaque poisson garde ses distances, s'aligne, et suit la route la moins fatigante : les bords, l'arrière des blocs. Trop de courant : il se colle à la pierre. |
| La grimpe | Vitesse, part du temps en mouvement et durée des efforts mesurées à La Réunion. |

## Les scénarios du labo

Bassin clair (1,83 m³/s, le débit moyen de la rivière Langevin), à fleur d'eau, les bichiques arrivent, ils grimpent la cascade, la rivière en crue (44 m³/s), lagon au-dessus, lagon sous l'eau, autour du corail. Réglages : débit ou vent, heure, nuages, montée accélérée vingt fois, qualité. Toucher l'eau fait des ronds et fait fuir le banc.

Adresses utiles : `?sc=montee`, `?qualite=0|1|2`, `?pause=1`, `?chaine=0`, `?eauvive=0`. Pilotage : `window.KwEauLabo`.

## Dans un jeu

```js
const gltf = await new GLTFLoader().loadAsync('eau.glb');
const A = KwFX_EAU_VIVE.creer({ THREE, scene, camera, renderer, modeles: gltf, lieu: 'riviere', debit: 1.83, etats: window.KwEauEtats });
A.lumiere({ direction, couleur, ciel, direct });
// dans la boucle, juste avant le dessin
A.maj(dt); A.preparer(); renderer.render(scene, camera);
```

- `A.debit(44)` : la crue arrive de l'amont ; `A.debit(44, true)` : elle est déjà là. `A.vent(6)` au lagon.
- `A.toucher(x, z)`, `A.niveau(x, z)` (faire flotter un objet), `A.courant.sonde(x, z)` (hauteur, vitesse, niveau), `A.sousLeau()`, `A.etat()`, `A.liberer()`.
- Sans image, tout se teste sous Node : `extinction`, `reste`, `vagues`, `caustiques`, `lit`, `courant`, `chemin`, `banc`, `grimpeur`.

## Ce qui vient de La Réunion

- **Grimpe** : *Sicyopterus lagocephalus* 0,28 cm/s repos compris, en mouvement 47 % du temps ; *Cotylopus acutipinnis* 0,09 cm/s, 13,5 % du temps. Juvéniles de la rivière Saint-Étienne, avril 2015 (Integrative Organismal Biology, 2019).
- **Tailles à l'arrivée** : 26,5 à 37 mm et 17 à 23 mm ; cours moyen à 30 à 75 cm/s, pente sous 10 % (thèse de Nils Teichert, 2012). **Vie en mer** : 199 et 101 jours en moyenne (Hoareau et al., 2007).
- **Pentes** : 58 % de réussite à 50 degrés, 45 % à 70, 20 % à la verticale, sur des poissons plus grands (étude pour les prises d'eau de Salazie, 2002).
- **Rivière Langevin** : module de 1,83 m³/s ; galets charriés au-delà de 44 m³/s.
- **Lagon** : 67 % de la lumière à un mètre dans l'arrière-récif de Saint-Gilles (Bouchon, 1978) ; moins de 1,50 m d'eau (Faure, 1982) ; *Acropora muricata*, un des grands bâtisseurs des platiers.
- **Capucins nains** : pêche dans la Réserve du 1er février au 30 avril, de 5 h à 9 h, du mercredi au dimanche hors jours fériés, avec une carte (direction de la mer, fiche 2026). À relire chaque année.
- **Demoiselle à trois bandes** : dans l'océan Indien, son nom est *Dascyllus abudafur* ; on lit encore souvent *D. aruanus*.

## Repères à faire valider

Turbidité selon le débit (aucune mesure publique trouvée), vitesses de nage et distances du banc, rugosité du lit, vitesse près du fond, distance de visibilité, écart de nage des poissons du lagon. La rivière et le lagon sont inventés : ce ne sont pas des lieux.

## Les modèles

`outils/eau-blender/eau.py` (Blender 5.3, `.blend` gardé) : galets, blocs, bichique, capucin nain, demoiselle, chirurgien bagnard, Acropora, Pocillopora, Porites en micro-atoll, oursin, holothurie, songe, fougères, herbe, buisson. La fougère arborescente vient du décor de forêt du Bestiaire. Aucune photo n'est une texture ; les robes sont peintes par le calcul d'après la description des espèces, sans comparaison mesurée avec des photos.

`outils/kwfx-eau-vive/etats.cjs` range la rivière déjà remplie pour quatre débits (`etats.js`). **À relancer si le lit ou le calcul du courant changent.**

## Limites

- Le courant est calculé en deux dimensions : une cascade n'est pas une lame d'eau qui se détache ; pas de remous vertical, pas d'embruns.
- L'eau ne montre que ce qui est à l'image (avec une marge de 24 % autour).
- Les adultes (cabots, chevrettes, anguilles) ne sont pas dans la scène : ils sont dans le Bestiaire de La Réunion.
- WebGLRenderer seulement. Une seule eau par scène, à ne pas empiler avec KwFX Houle, KwFX TSL ni `fx.eauClaire`. Avec KwFX Chaîne : `sol: false`, pas de reflets d'écran, pas d'anti-crénelage temporel.
- Pas de son dans le module.

Les effets 2D `fx.eauClaire` et `fx.alevins` ne changent pas : ils restent pour les jeux à plat et les EPUB, dans les onglets « Eau en 2D » et « Alevins en 2D ».

## Tests

`tests/kwfx-eau-vive.test.cjs` (calcul), `tests/kwfx-eau-labo-browser.cjs` (labo, `--vite`), `tests/directeur-eau-vive-browser.py`. Rapport : `certification/kwfx-eau-labo.txt`.

## Version 1.1 (23 décembre 2026) : l'eau d'un autre module

Sans ces options, rien ne change. `terrain: { sol(x, z), fond(x, z) }` pose l'eau du lagon sur le relief d'un autre module, qui dessine lui-même son décor avec `A.baigner(matiere, options)` (lumière filtrée, caustiques, voile). `passe(nom, debut, sousLeau)` prévient ce module des dessins préparatoires (« ciel », « fond ») pour qu'il mette ses objets à l'abri. `miroir` (1 par défaut) règle la force du reflet du ciel. `KwFX_EAU_VIVE.GLSL` donne les fonctions de l'eau aux shaders du module. Premier usage : `KwFX_LAGON` (`documentation/KWFX-LAGON.md`).
