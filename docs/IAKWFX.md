# iakwfx : l'IA spécialiste du jeu vidéo de KwFX

> **v2.0 « Maître de jeu »** (1er déc. 2026) : en plus du Gardien AAA ci-dessous, iakwfx regarde jouer, mesure le plaisir de jeu et **ajoute ou retire des choses** avec KwFX. Voir la section « Le Maître de jeu » plus bas.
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
