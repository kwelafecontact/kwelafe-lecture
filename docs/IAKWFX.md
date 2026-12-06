# iakwfx : l'IA spécialiste du jeu vidéo de KwFX

> **v2.0 « Maître de jeu »** (1er déc. 2026) : en plus du Gardien AAA ci-dessous, iakwfx regarde jouer, mesure le plaisir de jeu et **ajoute ou retire des choses** avec KwFX. Voir la section « Le Maître de jeu » plus bas.
>
> **v5.0 « Maître d'œuvre »** (2 déc. 2026) : l'agent qui mène un jeu **de l'idée à la livraison** : veille mondiale des mécaniques, plan de **100 niveaux au minimum**, catalogue de **plus de 100 expériences**, équilibrage par simulation, cahier des charges « Premium » noté, porte de livraison. Voir la section « Le Maître d'œuvre » tout en bas.
>
> **v4.0 « Atelier »** (2 déc. 2026) : iakwfx a appris à produire des **objets 3D plus détaillés** : il mesure la richesse d'un objet, l'enrichit sans l'alourdir, en fabrique de nouveaux par le code et s'entraîne pour trouver les bons réglages. Voir la section « L'Atelier » tout en bas.
>
> **v3.0 « Mécaniques »** (1er déc. 2026) : le Maître a appris, sur le net, les mécaniques qui font revenir les joueurs ailleurs. Il analyse chaque jeu, repère ce qui manque et **ajoute de vraies mécaniques** (défi de la partie, étoiles, série visible, record à rattraper, maîtrise et médailles péi, partage). Voir la section « Les mécaniques » tout en bas.

Un concepteur de jeux exigeant, intégré au moteur KwFX (v4.9 « Gardien »). Elle est le gendarme de la qualité AAA :
**aucun jeu ne devrait sortir tant que la porte AAA est fermée.**

## Ce qu'elle fait

| Domaine | Ce qu'elle regarde | Points |
|---|---|---|
| Ergonomie des boutons | cibles d'au moins 44 px, 20 px des bords (Apple Books tourne la page près des bords), pas de chevauchement, 8 px entre boutons, bouton « quitter » loin du bouton principal, bouton principal à portée du pouce, rien sous la pastille des letchis, texte d'au moins 14 px, nom accessible | 20 |
| Performance | images par seconde, saccades (images de plus de 33 ms), tâches longues, nombre d'appels de dessin, de triangles et de textures (si on donne le `renderer`), taille du canvas, nombre d'éléments dans la page | 20 |
| Stabilité | erreurs JavaScript, fichiers introuvables, perte du contexte WebGL, fuite de mémoire | 20 |
| Effets et sons | KwFX utilisé, types d'événements réellement joués, sons réellement joués, ambiance vivante | 15 |
| Conception | deux modes, pause, niveaux, record, défi du jour, ambiance, album ; textes à retirer (achats, pression, culpabilité) | 15 |
| Letchis | le letchi est l'objet commun à tous les jeux : pastille, letchi précieux, envoi de la partie | 10 |

**AAA** : 90/100 ou plus **et** aucun point bloquant. Points bloquants : letchi absent, KwFX absent, erreur JavaScript,
moins de 30 images par seconde, contexte WebGL perdu, bouton de moins de 32 px, texte de pression ou d'achat.

Elle connaît tous les autres jeux (catalogue généré) : elle dit ce qui manque au jeu par rapport aux jeux publiés
(« 65 % des jeux publiés ont les deux modes »).

## Utilisation

Dans un jeu (après `kwelafe-fx.js`) :

```html
<script src="../commun/kwelafe-fx-iakwfx-catalogue.js"></script>
<script src="../commun/kwelafe-fx-iakwfx.js"></script>
```
```js
const ia = fx.iakwfx({ jeu: 'koup-kann-v2', renderer });  // observe en silence
const r = await ia.auditer();       // r.total, r.verdict, r.bloquants, r.plan
ia.corrigerBoutons();               // zones de toucher agrandies (invisibles), boutons écartés des bords, noms
ia.appliquer(['brillanceBoutons', 'apparitionHud', 'ambiance']);   // effets KwFX sûrs
const p = await ia.porte();         // p.ok vrai seulement si le jeu peut sortir
```

**Sans rien modifier dans le jeu** : ouvrir n'importe quel jeu avec `?iakwfx=1`. `kwelafe-fx.js` charge alors l'IA toute seule
et une pastille ronde « IA » (note sur 100) apparaît en bas à gauche ; elle ouvre le tableau de bord, entoure en pointillés les
boutons à problème et propose « Corriger les boutons » et « Ajouter des effets ». Le joueur ne voit jamais rien : sans
`?iakwfx=1`, aucun fichier de l'IA n'est chargé. `localStorage.setItem('kwfx-iakwfx','1')` a le même effet.

Sans lancer de jeu : `KwFX.iakwfx.comparer('kar-pei')`, `KwFX.iakwfx.catalogue()`, `KwFX.iakwfx.snippetLetchis('mon-jeu')`.

## Le banc de test

```
node outils/tester-jeux.mjs koup-koup kar-pei --iakwfx
```
Chaque jeu passe devant l'IA ; la note et les points bloquants s'affichent. Les images par seconde viennent d'un Chrome sans carte
graphique : elles servent à comparer, pas à prédire un iPad. Tant que la mesure est courte (moins de 60 images ou 3 secondes), le
verdict reste « À CONFIRMER » au lieu de « AAA ».

## Le catalogue des jeux

```
node scripts/iakwfx-catalogue.mjs            # met à jour public/jeux-3d/commun/kwelafe-fx-iakwfx-catalogue.js
node scripts/iakwfx-catalogue.mjs --verifie  # code de sortie 1 si un jeu PUBLIÉ n'a pas de letchis
```
Le catalogue est établi en lisant le code des jeux (expressions régulières) : c'est une aide, pas une preuve. Sur la page, l'IA
préfère toujours ce qu'elle voit (la pastille des letchis à l'écran, l'envoi au serveur, les textes affichés).
À relancer après chaque nouveau jeu ou chaque refonte.

## Règles de bon sens

- Un bouton caché sous une fenêtre ouverte (voile plein écran) n'est pas mesuré : on ne peut pas le toucher.
- Un bouton dans une liste qui défile peut dépasser de l'écran sans que ce soit un défaut.
- Un clavier ou une grille (au moins 8 boutons dans le même parent) est jugé à part : touches d'au moins 24 × 36 px.
- Sur un Chrome sans carte graphique (SwiftShader), les images par seconde ne sont pas jugées : verdict « À CONFIRMER ».

## Limites connues

- Elle ne joue pas à la place du joueur : les événements (niveau, victoire, record…) ne comptent que s'ils sont arrivés pendant l'observation.
- Elle ne voit pas ce qui est dessiné dans un canvas (texte, boutons dessinés) : seuls les éléments HTML sont mesurés.
- `letchi-express` embarque sa propre copie de `kwelafe-fx.js` : `?iakwfx=1` n'y charge l'IA qu'après y avoir copié le bloc v4.9.


---

# Le Maître de jeu (iakwfx v2.0)

Le Gardien dit « ce jeu a un problème ». Le **Maître de jeu** regarde la vraie partie, comprend ce qui manque pour que le jeu soit **jouissif et addictif (sainement)**,
puis **agit** avec KwFX. Fichier : `public/jeux-3d/commun/kwelafe-fx-iakwfx-maitre.js` (à charger après `kwelafe-fx-iakwfx.js`).

## Utilisation

```js
const ia = fx.iakwfx({ jeu: 'koup-kann-v2', renderer });
const m  = ia.maitre({ auto: true, score: () => etat.score });  // auto:true = il applique seul les remèdes utiles ; sans auto il observe et rapporte
const r  = m.rapport();       // r.plaisir (avec le Maître), r.plaisirNaturel (le jeu seul), r.faiblesses, r.journal
const p  = await m.porte();   // « prêt à sortir » : porte AAA ouverte ET plaisir de jeu ≥ 80
m.retirer('barreObjectif');   // tout se retire ; m.arreter() retire tout
m.sur('flux', (f) => { /* f.etat : 'frustration' | 'flow' | 'ennui' : le jeu peut aider doucement ou monter la difficulté */ });
```

**Sans toucher au jeu** : ouvrir n'importe quel jeu avec `?maitre=1` (ou `localStorage.setItem('kwfx-maitre','1')`). Le moteur charge tout seul le Gardien et le Maître,
le Maître applique ses remèdes, et le bouton rond « IA » affiche aussi le plaisir de jeu. Sans ce réglage, rien n'est chargé : **les jeux publiés ne changent pas tant
qu'on n'ajoute pas le Maître dans leur page** (décision prudente : chaque jeu a été réglé à la main).

## Ce qu'il mesure : l'indice de plaisir de jeu (100 points)

| Composante | Pts | Ce qu'il regarde | Remède |
|---|---|---|---|
| Chaque action répond | 20 | part des touchers suivis d'une réponse visible/sonore en 250 ms | `echoTouche` |
| Réponse rapide | 5 | latence médiane (100 ms bien, 300 ms mauvais) | `echoTouche` |
| Rythme des récompenses | 15 | récompenses par minute | `etincelleSurprise` |
| Une part d'imprévu | 5 | régularité des intervalles entre récompenses | `etincelleSurprise` |
| Pas de temps mort | 10 | plus long silence pendant que le joueur joue | `relanceCreux` |
| Séries et montée en intensité | 10 | meilleure série | conseil (KwFX gère déjà série et multiplicateur) |
| But visible et paliers | 10 | barre, jauge ou objectif à l'écran | `barreObjectif` |
| Variété des effets | 10 | nombre de sortes d'effets joués | conseil (`fx.varier`, nouveaux effets) |
| Décor vivant | 5 | mouvement du décor (canvas 2D seulement) | `vie` |
| Douceur de l'échec | 5 | mots durs à l'écran, erreurs enchaînées | `soutienFrustration` |
| Démarrage rapide | 5 | temps jusqu'à la première récompense | `echoTouche` |

Deux notes sont données : **le jeu seul** (sans les ajouts du Maître) et **avec le Maître**. Une composante non mesurable (par exemple le mouvement d'une scène WebGL,
qu'une page ne peut pas lire sans coût) est écartée du total au lieu d'être inventée. Verdicts : JOUISSIF (85 et plus), BON (70), À RENFORCER, À CONFIRMER (mesure trop courte :
moins de 15 s de jeu ou 8 touchers).

## Ce qu'il ajoute ou retire (tout est réversible)

| Remède | Effet | Ajoute / retire |
|---|---|---|
| `echoTouche` | une étincelle et un clic répondent aux touchers qui n'ont rien déclenché | ajoute |
| `relanceCreux` | petite lumière douce si rien ne répond pendant 5 s alors que le joueur joue | ajoute |
| `etincelleSurprise` | étincelle dorée après un nombre **variable** de réussites (4 à 9) : purement visuelle, rien ne se gagne | ajoute |
| `barreObjectif` | barre de progression et paliers (le premier est très proche), placée seule dans un endroit libre, loin des bords, jamais sur le lien kwelafeproduction.com | ajoute |
| `plafondFlash` | trois flashs plein écran par seconde au plus, très doux pour les petits | **retire** |
| `budgetParticules` | si le jeu passe sous 40 images/s, le décoratif s'allège tout seul | **retire** |
| `finEnBeaute` | petite célébration à la fin de partie ; « Presque le record ! » seulement si le score atteint au moins 85 % du record | ajoute |
| `soutienFrustration` | « Pa grav, ressaye ! » après des erreurs enchaînées ; événement `kwfx:flux` pour que le jeu aide vraiment | ajoute |
| `retraitPression` | cache les textes de pression ou de culpabilité (sur demande : `retirerPression: true`) | **retire** |
| `vie` | alizé léger si le décor est immobile | ajoute |

**Règles que le Maître ne casse jamais** : aucun achat caché, aucun minuteur qui culpabilise, aucun message de pression, aucune voix. Les surprises sont visuelles et n'accordent rien.
Les choses interdites dans un jeu par KWélafé sont respectées (`PROFILS` : « Nouvel an » n'a ni confettis ni pièces dorées, donc le Maître n'en met jamais ; option `interdits: [...]` pour les autres jeux).
Option `sans: ['barreObjectif']` pour refuser un remède dans un jeu précis.

## Ce qu'il a appris (le savoir de l'industrie)

`KwFX.iakwfx.maitre.savoir` : 21 principes avec leurs sources, chacun relié à une mesure et à un remède : game feel et « juice » (Vlambeer, Jonasson et Purho, Swink), échelles de récompense et
rétention (Google Play), récompenses variables (Skinner), gradient du but (Hull, Kivetz), avance offerte (Nunes et Drèze), flux (Csikszentmihalyi, Koster, Chen), choix de difficulté (CHI 2016),
premières minutes et accueil (Google Play, Roblox, Apple, Unity), règle du pic et de la fin (Kahneman), quasi-réussite (Reid, usage honnête), douceur de l'échec, temps morts,
sécurité photosensible (WCAG 2.3.1), fluidité, éthique. Pour enrichir : ajouter une entrée dans `SAVOIR` et, si possible, un remède et une composante de mesure.

## Le banc de test avec joueur automatique

```
node outils/tester-jeux.mjs koup-koup zoizodoku --maitre --duree 25
node outils/tester-jeux.mjs koup-koup --maitre --sans-maitre   # observation seule, pour comparer
```
Un joueur automatique (touchers et glissés au hasard) joue ; le banc affiche la note du jeu seul, la note avec le Maître, les faiblesses et les ajouts.
**Limite importante** : un joueur au hasard dans un Chrome sans carte graphique ne joue pas « bien » : les notes servent à repérer les silences et les touchers muets, pas à remplacer un vrai joueur sur iPad.
Le Maître est fait pour s'affiner avec les vraies parties : la mesure se fait en direct dans le jeu.

## Limites connues

- Il ne voit pas les pixels d'une scène WebGL (coût GPU) : le mouvement du décor n'est mesuré que sur les canvas 2D.
- Les paliers de la barre se calculent à partir des points envoyés à KwFX (`points`), d'une fonction `score` donnée par le jeu, ou du nombre de réussites ; sans aucune de ces trois informations la barre compte les réussites.
- `letchi-express` embarque sa propre copie de `kwelafe-fx.js` : le chargement par `?maitre=1` n'y fonctionne qu'après y avoir copié le bloc v5.0 du chargeur.


---

# Les mécaniques (iakwfx v3.0)

Le Maître v2 règle le « feeling » du jeu. Le Maître v3 ajoute des **mécaniques de jeu**, choisies parmi ce qui fonctionne dans les jeux et applications qui retiennent leurs joueurs.
Fichier : `public/jeux-3d/commun/kwelafe-fx-iakwfx-mecaniques.js` (chargé après le Maître ; avec `?maitre=1` tout se charge seul).

## Ce qu'il a appris (bibliothèque de 12 principes, sources nommées)

`KwFX.iakwfx.maitre.mecaniques.savoir` : chaque principe a sa source, ce que les autres jeux en font, son gain (1 à 3), et la mécanique qui l'applique quand elle existe.

| Principe | Vu chez | Mécanique ajoutée |
|---|---|---|
| Voir sa série grandir | Candy Crush, Wordle, Duolingo | `serieVisible` |
| Un petit défi à portée de main | missions du jour des puzzles, objectif de Duolingo | `defiDePartie` |
| Une à trois étoiles par partie | Angry Birds | `etoilesDeFin` |
| Une collection à compléter (7 à 12 pièces, moitié = élan) | cartes à collectionner des puzzles, Octalysis | `maitriseDuJeu` (12 médailles péi) |
| Une progression sur la durée | progression linéaire des puzzles qui retiennent | `maitriseDuJeu` (6 titres) |
| Un record à rattraper, en vue | classements bâtis sur ce que le joueur fait déjà | `recordFantome` |
| Partager sans rien révéler | Wordle | `partageSansSpoiler` |
| Un rendez-vous par jour | Wordle, Spelling Bee | conseil (défi du jour via `fx.finPartie`) |
| Une série de jours qui pardonne | gel de série de Duolingo | conseil (jour de grâce côté serveur des letchis) |
| Le joueur choisit son défi | paliers de difficulté | conseil (les deux modes) |
| Du neuf qui suit le calendrier | événements et saisons | conseil (météo KwFX) |
| Rejouer en un toucher | jeux casual | conseil (bouton Rejouer) |

## Ce qu'il fait

```js
const m = fx.iakwfx({ jeu }).maitre({ auto: true, score: () => etat.score });
m.mecaniques();            // analyse : mécaniques présentes, manquantes, à ajouter, à concevoir ; part des autres jeux qui l'ont
console.log(m.texteMecaniques());
m.appliquer('defiDePartie');   // à la main ; m.retirer('defiDePartie') pour l'enlever
```
En mode `auto`, quand plus aucune faiblesse de « feeling » n'est à traiter, le Maître ajoute **une mécanique manquante à la fois** (au moins 25 s de jeu, 12 touchers, 25 s entre deux ajouts, jamais si le jeu rame). `{ mecaniques: false }` les coupe, `{ sans: ['partageSansSpoiler'] }` en refuse une.

| Mécanique | Ce qu'elle montre | Où |
|---|---|---|
| `serieVisible` | « Série ×N » dès 3, qui chauffe en couleur ; disparaît doucement à la rupture | pastille |
| `defiDePartie` | « Défi : 8 réussites · 3/8 », puis un défi plus haut à chaque réussite (réussites, série, réussites…) ; s'efface s'il n'est pas atteint | pastille |
| `recordFantome` | « Record 140 · plus que 11 », seulement si le score est vrai et proche (60 % du record) ; « Record battu ! » | pastille |
| `etoilesDeFin` | 1 étoile (partie jouée), 2 (au moins la médiane des 8 dernières), 3 (au moins 90 % du record ou nouveau record) | carte de fin |
| `maitriseDuJeu` | titre (Ti zoizo → Maître du péi), XP, 12 médailles péi (une tous les 3 étoiles), « plus que 1 étoile » | carte de fin |
| `partageSansSpoiler` | bouton « Partager mon score » (texte court avec kwelafeproduction.com) ; jamais pour les petits | carte de fin |

La **carte de fin** est une seule petite carte, posée à un endroit libre, qui s'efface au premier événement de la partie suivante (ou après 14 s). Tout est gardé **sur l'appareil**
(`kwfx-meca:global` pour la maîtrise partagée entre les jeux, `kwfx-meca:<jeu>` pour le record et l'historique) : rien n'est envoyé.

## Règles qu'il ne casse jamais
Aucun achat, aucune perte de série, aucun minuteur, aucun message de pression, aucune voix. Les mécaniques **ne changent jamais le score ni les règles** du jeu : elles s'ajoutent par-dessus
(le record n'est affiché que s'il est connu et que son échelle correspond au score du jeu, donc `score: () => ...` est utile). Les effets respectent les interdits du jeu (`PROFILS`).

## Lui enseigner autre chose

```js
KwFX.iakwfx.maitre.mecaniques.apprendre({
  id: 'ma-mecanique', titre: 'Titre court', source: 'où je l\'ai lu', vuChez: 'dans quels jeux',
  principe: 'ce que ça apporte', gain: 2, detecte: 'mot|autre mot',   // texte qui prouve que le jeu l'a déjà
  remede: 'defiDePartie',                                              // facultatif : une mécanique existante qui l'applique
  conseil: 'ce qu\'il faut concevoir dans le jeu si aucune mécanique ne peut l\'ajouter' });
KwFX.iakwfx.maitre.mecaniques.oublier('ma-mecanique');
```
Le principe est gardé sur l'appareil et apparaît dans `m.mecaniques()`. Pour qu'il devienne permanent, l'ajouter dans `SAVOIR_MECA` du fichier ; pour qu'il **ajoute** quelque chose, écrire sa mécanique avec `mecanique(id, nom, pourquoi, fn)`.

## Le catalogue
`scripts/iakwfx-catalogue.mjs` repère aussi, pour chaque jeu : étoiles, série affichée, objectifs, collection, maîtrise, partage. Le Maître s'en sert pour dire « 45 % des jeux ont les étoiles ».
La détection se fait par expressions régulières : c'est une aide, pas une preuve ; sur la page, il préfère toujours ce qu'il voit à l'écran.

## Limites connues
- Il ne joue pas : sur un jeu où rien n'est envoyé à KwFX (pas d'événements), il ne peut ni compter les réussites ni noter les étoiles.
- Le « record à rattraper » exige un score fiable (`score: () => ...` donné au Maître, ou points envoyés à KwFX qui correspondent au score final).
- Le banc de test (`--maitre`) jouent au hasard sur un Chrome sans carte graphique : les jeux lents désactivent volontairement les ajouts.


---

# L'Atelier (iakwfx v4.0)

Le Gardien juge les boutons et la stabilité, le Maître règle le plaisir de jeu, les Mécaniques ajoutent des mécaniques. L'**Atelier** s'occupe des **objets 3D** :
il sait mesurer la richesse d'un objet, l'enrichir sans l'alourdir, en fabriquer de très détaillés par le code (aucune image à charger) et s'entraîner.
Fichier : `public/jeux-3d/commun/kwelafe-fx-iakwfx-atelier.js` (marche aussi seul, sous `KwFX.atelier`). Réglages appris : `kwelafe-fx-iakwfx-atelier-appris.js` (généré).

## Utilisation

```js
const at = fx.iakwfx({ jeu }).atelier({ THREE, renderer });     // ou KwFX.atelier.creer({ THREE }) ; sans THREE : at.pret donne THREE du plan d'import de la page
const r0 = at.inspecter(objet, { role: 'principal' });          // 'principal' (30 000 triangles), 'decor' (8 000), 'fond' (2 000) ; budgets ×0,6 sur mobile
const r  = at.enrichir(objet, { role: 'principal' });           // r.avant.score, r.apres.score, r.fait, r.notes ; r.defaire() remet tout comme avant
const letchi = at.fabriquer('letchi', { graine: 3, qualite: 2 });   // 'letchi', 'caillou', 'jarre' ; même graine, même objet ; déjà enrichi
at.porte(objet);                                                // prêt pour le jeu : note d'au moins 75 et aucun point bloquant
at.auditerScene(scene);                                         // tous les objets, les plus lourds et les plus pauvres d'abord, et le total par rapport au budget de la scène
```
**Sans toucher au jeu** : ouvrir n'importe quel jeu avec `?atelier=1` (ou `localStorage.setItem('kwfx-atelier','1')`) : `window.kwatelier` est prêt. Sans ce réglage rien n'est chargé et **aucun jeu publié ne change**.

## La note de richesse (100 points)

| Partie | Pts | Ce qu'elle mesure |
|---|---|---|
| Budget | 25 | triangles, appels de dessin, mémoire des textures, par rapport au budget du rôle (au-delà de 3 fois : point bloquant) |
| Hygiène | 15 | positions valides (NaN : bloquant), triangles dégénérés, normales, UV quand il y a une texture |
| Détail à trois échelles | 30 | relief mesuré à D/3 (forme), D/10 (relief moyen), D/32 (grain) : écart des sommets à leur cellule, le long de la normale |
| Relief des surfaces | 10 | variété des angles entre faces voisines ; un maillage tout en facettes ou tout plat vaut moins |
| Matière | 10 | variation de couleur, occlusion cuite, micro-relief ou texture, variété de rugosité |
| Silhouette | 10 | irrégularité du contour (périmètre sur racine de l'aire, vu de trois côtés) |

Verdicts : RICHE (85 et plus), CORRECT (65), PAUVRE, ou À RÉPARER (point bloquant). Un objet de **fond** n'est jugé que sur le budget et l'hygiène.
Chaque faiblesse donne une ligne de plan avec la technique à appliquer et sa source.

## Ce que fait `enrichir` (tout est réversible, dans cet ordre, dans le budget)

| Étape | Effet | Coût |
|---|---|---|
| `lisserNormales` | normales à angle de pli : courbes lisses, arêtes vives gardées | maillage éclaté (3 sommets par triangle) |
| `subdiviser` | subdivision de Phong (Boubekeur et Alexa 2008) : formes plus rondes, arêtes vives droites ; seulement si le budget permet ×4 | ×4 triangles |
| `varier` | taches lentes, léger changement de teinte, grain fin dans les couleurs des sommets | aucun à l'affichage |
| `occlusion` | occlusion ambiante cuite dans les sommets (grille de voxels, 10 à 16 rayons par sommet) | aucun à l'affichage |
| `usure` | arêtes éclaircies, creux assombris, d'après la courbure | aucun à l'affichage |
| `microRelief` | relief fin calculé dans le shader (normale perturbée par un bruit 3D et les dérivées d'écran, estompé à distance, rugosité modulée) | un peu de calcul par pixel, sans texture |

Les originales ne bougent pas : la géométrie est copiée, les matières sont copiées quand elles doivent recevoir des couleurs de sommets. Autres outils : `lod` (trois niveaux par regroupement de sommets),
`regrouper` (fusion des maillages de même matière, nouvel objet), `instancier` (≥ 3 maillages identiques en un `InstancedMesh`, variation de teinte par instance, réversible), `occlusion`, `varier`, `usure`, `lisserNormales`, `subdiviser`, `microRelief` à la carte.

## Ce qu'il a appris (16 techniques, sources nommées)

`KwFX.atelier.savoir` : budget de triangles pour mobile, appels de dessin, instancing, niveaux de détail, occlusion cuite, usure par courbure, variation de matière, micro-relief,
normales à angle de pli, subdivision de Phong, détail à trois échelles, silhouette d'abord, fabrication par règles (L-systèmes, grammaires, bruit, champs de distance), textures KTX2 et maillages Meshopt ou Draco,
WebGPU et TSL, modélisation dans Blender pour les pièces maîtresses. Pour en enseigner une : `KwFX.atelier.apprendre({ id, titre, source, principe, gain, action, conseil })` (gardée sur l'appareil), `oublier(id)`.

## Les recettes (objets fabriqués par le code)

| Recette | Détails |
|---|---|
| `letchi` | peau en plaques à dessus plat et sillons clairs (bruit cellulaire), pic central, dégradé vert jaune près de la queue, queue courbe, feuille |
| `caillou` | rocher de lave : forme, crêtes, cassure, strates, rouille, mousse sur les faces tournées vers le haut |
| `jarre` | récipient creux au tour, bord arrondi, irrégularité de fabrication, bande crème à l'épaule, fond noirci |

Chaque recette a trois niveaux de qualité (0 léger, 1 moyen, 2 beau, choisi tout seul selon l'appareil) et une grille de réglages.

## L'entraînement

```
node outils/tester-atelier.mjs --entrainer      # écrit public/jeux-3d/commun/kwelafe-fx-iakwfx-atelier-appris.js (environ 20 s)
await at.entrainer()                            // sur l'appareil, réglages gardés dans localStorage (kwfx-atelier-appris) ; at.oublierEntrainement() les efface
```
Pour chaque recette et chaque qualité, il fabrique l'objet avec tous les réglages de la grille sur 3 graines, le fait noter par l'inspecteur et garde le meilleur qui tient dans le budget de triangles
(12 %, 35 % et 100 % du budget du rôle pour les niveaux 0, 1, 2) et dans un temps de fabrication raisonnable. À note égale (0,2 point), il préfère le plus léger.

## Le banc de test

```
node outils/tester-atelier.mjs                      # 39 vérifications dans un vrai Chrome : fabrication, notes, bloquants, defaire, lod, fusion, instancing, subdivision, shader sans erreur WebGL, intégration
node outils/tester-atelier.mjs --image sortie.png   # dessine avant (haut) et après enrichissement (bas)
```

## Limites connues

- La note est un **repère**, pas un juge : elle mesure ce qu'un programme peut mesurer. Le dernier regard reste le vôtre, sur l'iPad. L'entraînement optimise cette note.
- Les temps du banc viennent d'un Chrome sans carte graphique : ils servent à comparer, pas à prédire un iPad.
- Le micro-relief modifie le shader (`onBeforeCompile`) : il ne s'applique pas aux matériaux à nœuds ni au moteur WebGPU (l'Atelier le dit dans `notes`). À réécrire en TSL le jour où KwFX passera à WebGPU.
- L'occlusion cuite est calculée par géométrie : une géométrie partagée par plusieurs instances garde l'occlusion de la première. Elle ne voit pas les autres objets de la scène.
- `lod` simplifie par regroupement de sommets (simple et robuste, moins précis qu'une simplification par erreur quadrique).
- Les textures importées ne sont pas analysées (seule leur taille en mémoire est comptée).
- Les jeux déjà publiés n'utilisent pas encore l'Atelier : il se charge avec `?atelier=1` ou depuis le code d'un jeu.

### Premier jeu branché : Fèrm Péi

`public/jeux-3d/ferme-pei/atelier-sprites.js` fait fabriquer le letchi par l'Atelier, le photographie une fois en vue de trois quarts de dessus (contour brun comme les dessins du jeu) et remplace le dessin du fruit : icône du letchi et fruits des letchiers. Actif seulement avec `?atelier=1` (ou `localStorage kwfx-atelier = 1`) ; sans cela, le jeu est identique. Le jeu étant dessiné en 2D, seuls les objets que l'Atelier sait fabriquer peuvent passer par ce chemin ; les rochers et les jarres n'y sont pas utilisés.

### La flore (iakwfx v4.1) : toute la végétation en 3D

`public/jeux-3d/commun/kwelafe-fx-iakwfx-atelier-flore.js` enseigne trois recettes à l'Atelier : `plante` (les 24 cultures de Fèrm Péi, stades 0 à 3, 3 = mûr), `arbre` (cocotier, manguier, bananier, filao, buisson, tamarin, couleur, eucalyptus, pousse, souche) et `herbe` (herbe de 5 hauteurs et mauvaises herbes). Un seul maillage par objet, couleurs de sommets, puis enrichissement habituel de l'Atelier. Le chargeur de KwFX la charge après l'Atelier (`?atelier=1`).

Dans Fèrm Péi, `atelier-sprites.js` photographie ces objets une fois au démarrage (167 images, environ 8 s sans carte graphique, pendant que le jeu tourne), en vue de trois quarts de dessus, rognées au rectangle utile. `dessin.js` les utilise à la place des dessins ; s'il manque une image, le dessin vectoriel d'origine reste. Sans `?atelier=1`, rien ne change.

#### Rendu réaliste (v4.2)
Les feuilles ont cinq colonnes de sommets (creux et ondulation), des nervures (texture en trois motifs : penné, parallèle, presque perpendiculaire), une teinte propre à chacune ; les arbres ont des centaines de feuilles sur une masse sombre, le cocotier de vraies palmes à folioles, les troncs un écorçage et un évasement. L'éclairage est celui d'un jour de soleil : soleil chaud avec ombres portées sur l'objet lui-même, ciel qui rebondit, lumière de remplissage, tons ACES. Plus de contour dessiné. Sur petit appareil, les images sont 25 % plus petites.


---

# Le Maître d'œuvre (iakwfx v5.0)

Le Gardien juge, le Maître règle le plaisir, les Mécaniques ajoutent, l'Atelier fabrique. Le **Maître d'œuvre** est le chef de projet qui les coordonne et qui mène un jeu **du premier jour à la livraison**.
Priorité numéro 1 : un jeu **irrésistible et sain** (jamais d'achat caché, de minuteur qui culpabilise, de pression, de voix). Fichier : `public/jeux-3d/commun/kwelafe-fx-iakwfx-oeuvre.js` (marche aussi seul, sous `KwFX.oeuvre`).

## Utilisation

```js
const o = fx.iakwfx({ jeu: 'mon-jeu' }).oeuvre({ def: { signature: 'une phrase', theme: 'village', public: 'tous' } });
o.chaine.tout();      // exécute toutes les étapes possibles ; celles qui attendent le jeu ouvert restent « à confirmer »
o.texte();            // rapport complet ; o.cahier() : le cahier noté ; o.rapport() : tout en données
await o.mesurer();    // fait passer le Gardien sur le jeu ouvert (images par seconde, stabilité, ergonomie, letchis)
const p = await o.porte();   // « prêt à sortir ? » : p.ok, p.raisons, p.notesDeVersion, p.ameliorations
o.fiche({ niveauxCrees: 100, experiencesCreees: 120, integreKwFX: true, voix: false });   // la fiche de production que l'agent tient à jour
o.confirmer('mixage', 9, 'écouté sur l\'iPad');   // une ligne qu'on ne peut juger qu'à l'œil ou à l'oreille ; une preuve est obligatoire
```
**Sans toucher au jeu** : ouvrir n'importe quel jeu avec `?oeuvre=1` (ou `localStorage.setItem('kwfx-oeuvre','1')`). Le moteur charge le Gardien, le Maître, les Mécaniques puis le Maître d'œuvre ; `window.kwoeuvre` est prêt et le bouton rond « IA » propose « Maître d'œuvre ».
Sans ce réglage rien n'est chargé : **les jeux publiés ne changent pas**. Sans iakwfx : `KwFX.oeuvre.creer({ jeu, def })` (par exemple dans Node).

## Les 14 étapes

| Étape | Ce qui se fait tout seul | Ce qui reste à confirmer |
|---|---|---|
| 1 Brief | vérifie signature, thème, public | la signature elle-même (une phrase) |
| 2 Veille mondiale | choisit 12 mécaniques parmi la bibliothèque (36 entrées, jeux nommés), de plusieurs familles, en évitant celles du jeu | compléter par une recherche sur le net : `veille.apprendre()` |
| 3 Cahier des charges | génère et note 34 lignes | |
| 4 Game design | plan de 100 niveaux et catalogue de plus de 200 expériences | les niveaux réellement créés (`niveauxCrees`) |
| 5 Direction artistique | palette du logo, décors des 10 chapitres | |
| 6 Production par KwFX | | `integreKwFX` : le jeu doit être monté sur KwFX |
| 7 Effets | paliers d'intensité, 12 moments wahou | |
| 8 Son | plan sonore (5 couches, mixage), liste des sons à produire avec ElevenLabs, aucune voix | le mixage à l'oreille |
| 9 Équilibrage | difficulté recalée par simulation, durée de vie estimée | |
| 10 à 12 Stabilité, ergonomie, gendarme | rien : **mesurés par le Gardien dans le jeu ouvert** (`o.mesurer()`) | la porte AAA doit être ouverte |
| 13 Playtest simulé | cinq joueurs types (débutant, normal, pressé, enfant, expert) | le vrai plaisir, mesuré par le Maître |
| 14 Livraison | `o.livraison()` ouvre ou ferme la porte et donne les notes de version | |

Une étape qui a besoin du jeu ouvert n'est **jamais inventée** : elle reste « à confirmer ».

## Le plan des niveaux (100 au minimum)

`KwFX.oeuvre.planNiveaux({ total, graine, minutesParNiveau })` : dix chapitres de dix niveaux, chacun dans un lieu de l'île (lagon, Saint-Denis, canne, Cilaos, Salazie, Mafate, volcan, plaines, marché, fêtes et cyclone), plus une extension prévue (chapitres de saison).
Une demande de moins de 100 niveaux est portée à 100. Règles vérifiées par `validerPlan` : une nouveauté tous les 3 niveaux, un boss tous les 10, une respiration après chaque boss, jamais deux niveaux de suite avec la même nouveauté et le même objectif,
jamais plus de 3 retours de la même nouveauté (avec une intensité qui monte). Même graine, même plan.

## Le catalogue des expériences (plus de 100)

Une expérience se distingue par sa règle, son décor, son défi, son émotion ou sa surprise. Le catalogue (`o.experiences()`) réunit les niveaux, 80 clins d'œil réunionnais (noms propres réels, une fiche vraie chacun), 12 moments wahou, 10 moments qui touchent, 6 mini-jeux, 12 événements de saison et 5 modes.
Il refuse les doublons et toute expérience répétée plus de 3 fois à l'identique. Les clins d'œil sont à **vérifier** avant publication, comme tout fait culturel du jeu.

## La simulation d'équilibrage

`equilibrer` recale la difficulté de chaque niveau pour viser un taux de réussite au premier essai : environ 80 % au début, 58 % à la fin, 45 % puis 32 % pour les boss, 93 % pour les niveaux de détente.
`simuler` fait jouer 300 parties à cinq profils (hasard fixé : résultat identique à chaque fois) et rend : niveau atteint, part qui termine, heures, niveau où l'on abandonne le plus, niveaux presque impossibles ou trop faciles, courbe début/fin.
**Durée de vie** : l'histoire ne fait qu'un tiers du total ; le reste vient des étoiles, de l'album, des secrets, du défi du jour, du second mode, du mode sans fin et des saisons. Le total est un **modèle** (minutes par niveau et part de joueurs ambitieux supposées) : à recaler sur de vraies parties.

## Le cahier des charges « Premium »

34 lignes, 9 sections (Addictif et Durée de vie comptent double ou triple). Chaque ligne est **mesurée** (Gardien, Maître, plan, simulation), **déclarée** dans la fiche du jeu, ou **confirmée** avec preuve. Une ligne qu'on ne peut pas mesurer reste « à confirmer » et bloque la livraison.
**Seuil de livraison** : moyenne de 9 / 10, aucune ligne sous 8, aucune ligne bloquante en échec (pression, letchi, stabilité, porte AAA, voix). La porte demande en plus : Gardien AAA, plaisir de jeu d'au moins 80, 100 niveaux, plus de 100 expériences.
Ce qui n'est que **prévu dans le plan** (variété, récompenses, clins d'œil, heures…) plafonne à 7 tant que `niveauxCrees` et `experiencesCreees` n'atteignent pas le plan : un plan n'est pas un jeu.

## La veille et l'originalité

`KwFX.oeuvre.bibliotheque()` : 36 mécaniques avec le jeu où on les a vues, pourquoi elles marchent, leur adaptation à La Réunion et la part des jeux Kwélafé qui les ont déjà. `KwFX.oeuvre.eviter` : les pratiques à ne jamais reprendre.
`o.originalite()` compare les mécaniques choisies à celles de chaque jeu de référence : refus si plus de la moitié se retrouve dans un seul jeu. Pour enseigner une mécanique de plus (gardée sur l'appareil) :
`KwFX.oeuvre.veille.apprendre({ id, nom, vuChez, pourquoi, adaptation, gain, famille, jeux: [...] })`.
La base est écrite à partir de jeux et d'analyses publiés ; l'agent qui construit un jeu la complète par une recherche sur le net et la fait entrer avec `apprendre`.

## Le banc de test

```
node outils/tester-oeuvre.mjs                       # 48 vérifications dans Node : plan, expériences, simulation, veille, cahier, porte
node outils/tester-oeuvre.mjs --jeu zardin-pei      # et le rapport complet d'un jeu du catalogue
node outils/tester-jeux.mjs koup-koup --oeuvre --duree 25   # dans un vrai Chrome : le joueur automatique joue, puis le Maître d'œuvre note le jeu avec les vraies mesures
```

## Limites connues

- Il **ne construit pas le jeu à la place du développeur** : il planifie, mesure, note et ferme la porte. Les niveaux et les expériences doivent être réellement créés dans le jeu puis déclarés (`niveauxCrees`, `experiencesCreees`).
- Le plaisir de jeu, les images par seconde et l'ergonomie viennent du Gardien et du Maître dans le jeu ouvert ; un joueur automatique dans un Chrome sans carte graphique donne des notes basses : seul un vrai joueur sur iPad tranche.
- La simulation est un modèle (courbe de réussite logistique, apprentissage du joueur) : elle repère les murs de difficulté et la durée, pas le plaisir.
- Les graphies créoles ne sont pas contrôlées par le module : `creoleVerifie` se confirme après vérification avec l'Académie de La Réunion et Lofis la lang kréol.
- `letchi-express` embarque sa propre copie de `kwelafe-fx.js` : `?oeuvre=1` n'y fonctionne qu'après y avoir copié le bloc v5.2 du chargeur.


## Références : l'Atelier lit la fiche avant de dessiner (6 décembre 2026)
- Modules : `public/jeux-3d/commun/kwelafe-fx-iakwfx-references.js` (recherche Commons et iNaturalist, décision de licence, crédits) et `kwelafe-fx-iakwfx-references-biblio.js` (6 sujets documentés : letchi rouge, paille-en-queue, manguier, vacoa, tamarin des Hauts, tangue). Copies du Studio (`kwelafe-game-studio`, `documentation/IAKWFX-REFERENCES.md`).
- Atelier : `at.reference(sujet)` rend la fiche ; `at.fabriquer('letchi')` la lit avant de construire et la range dans `objet.userData.kwReference` (statut `fiche`, `sans-fiche`, `module-absent` ou `sans-sujet`). `at.porte()` indique le statut de la référence sans fermer la porte. Option `{ sujet: '…' }` pour forcer un sujet.
- Maître d'œuvre : étape « 5b. Références visuelles » (`def.sujetsVisuels`), `o.references()`.
- Règle de licence : copie fidèle seulement pour domaine public, CC0 et CC BY (crédit d'auteur) ; sinon relevé seul.
- Letchi d'après la fiche : la peau prend en partie les couleurs mesurées sur des photos de letchis frais (fiche `letchi-rouge`, `couleursCles` : sombre #7c3034, milieu #ae534e, claire #ce6e61, sillon #e4ae85). Réglage `fidelite` (0 = recette d'origine, 1 = couleurs de la fiche, 0,4 par défaut : reste bien rouge). `at.fabriquer('letchi', { fidelite: 0.7 })`. Sans fiche, la recette d'origine ne change pas. Les photos de fruits passés (plus bruns) sont écartées pour la couleur. Rendu comparatif : `node outils/tester-atelier.mjs --letchi image.png`. Mesure refaisable : `python3 outils/mesurer-couleurs-letchi.py dossier_photos`.
- Limites : seul le letchi dessine d'après la fiche (les arbres lisent la leur, sans changer leur dessin). Les photos de letchis frais sont en CC BY-SA : relevé seul, jamais copiées. Les licences sont celles déclarées par Commons : à contrôler avant de livrer. Non testé sur iPhone/iPad.
- Tests : `node outils/tester-atelier.mjs` (4 vérifications ajoutées), `node outils/tester-oeuvre.mjs`.

### Arbres lus sur leur fiche (manguier, vacoa, tamarin des Hauts)

La recette `arbre` de l'Atelier lit la fiche du sujet (`KwFX.atelier.fiche(sujet)`) avant de dessiner : les verts du feuillage (`couleursCles`, sombre et claire) et le rapport largeur / hauteur (`forme.ratioLargHaut`) mesurés sur les photos de référence prennent la place d'une part `fidelite` des valeurs de la recette (0,3 par défaut ; 0 = recette d'origine ; 1 = mesures). L'élargissement de la couronne est borné (de 0,6 à 1,8 fois). Sans fiche, la recette d'origine est dessinée à l'identique. Le vacoa a sa propre recette (racines-échasses, branches fourchues, touffes de feuilles en lames, fruits ronds). Limites : une seule photo par sujet, feuillage souvent à l'ombre, couleurs des fruits non mesurées, rien testé sur iPhone ni iPad. Comparaison dessinée : `node outils/tester-atelier.mjs --arbres image.png`.
