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

## Étangs du littoral et embouchures (23 décembre 2026)

Demande de KWélafé : compléter « Eau claire » par les étangs de la côte et les embouchures, sans créer de nouveau labo. Module `kwelafe-fx-embouchure.js` (`KwFX_EMBOUCHURE` 1.0, option `embouchure` du Cœur, demande `eau-vive`), page `jeux/kwfx-eau-labo/etang.html` (`etang.js`, `window.KwEtangLabo`, `?pause=1`, `?sc=ferme|pluie|ouvre|vide|maree|houle`, `?qualite=0|1|2`, `?chaine=0`), onglet « Étangs et embouchures » du Directeur (section `#etang`, cadre `etangCadre` gelé hors écran, `KwDirecteurEtang`).

**Ce qui est calculé.** Le courant de `KwFX_EAU_VIVE` (Saint-Venant) sur 130 m par 160, maille de 1,25 m : l'étang d'un côté, le cordon au milieu, la mer de l'autre. Les galets partent quand le frottement de l'eau dépasse ce qui les retient (Shields) ; le bord trop raide s'écroule, et c'est cela qui élargit la brèche. Le niveau de l'étang baisse selon ce qui sort. La teneur en sel suit le courant. L'eau s'équilibre en quelques secondes et le cordon en heures : l'érosion et le niveau avancent donc jusqu'à 400 fois plus vite que le courant (au-delà, la marée irait plus vite que l'eau et le calcul déraille).

**Face à ce qui est écrit de l'étang de Saint-Paul** (étude Sogreah pour la DEAL, 2010). Le calcul est réglé sur ces valeurs, ce n'est donc pas un contrôle à l'aveugle :

| | Écrit | Calculé (étang à 1,65 m, 12 m³/s) |
|---|---|---|
| Niveau après une dizaine d'heures | environ 0,5 m, souvent 0,3 à 0,4 | 0,49 m à 10 h 30, 0,34 m à 15 h |
| Largeur de la brèche | 50 m, puis environ 100 m | 53 m à 6 h, 64 m à la fin |
| Seuils d'ouverture | 1,55 m (commune), 1,70 m (État) | repris tels quels |
| Crête du cordon | 3,5 à 4,5 m | 3,3 à 4,5 m |

La brèche calculée ne s'élargit donc pas autant que la vraie. **Repères, sans source** : surface noyée selon le niveau (0,7 à 3 km²), taille des galets, amplitude de la marée, vitesse à laquelle la houle referme, débits. L'eau douce et l'eau salée se mélangent sur toute la hauteur : le coin d'eau salée qui glisse au fond n'est pas montré. Le lieu est inventé ; la pelle n'est pas dessinée. Les plantes, les galets et les kaz viennent des modèles Blender d'autres labos (`jeux/bestiaire-reunion/modeles/decor/etang.glb`, `plage.glb`, `eau.glb`, `kaz-bois.glb` : ne pas les déplacer).

Sécurité, écrite dans la page : on ne s'approche jamais d'un cordon qui s'ouvre, on ne se baigne pas dans une embouchure.

Tests : `tests/kwfx-embouchure.test.cjs` (calcul), `tests/kwfx-etang-labo-browser.cjs` (page, paysage et portrait), `tests/directeur-eau-vive-browser.py`.
