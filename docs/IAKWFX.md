# iakwfx : l'IA spécialiste du jeu vidéo de KwFX

> **v2.0 « Maître de jeu »** (1er déc. 2026) : en plus du Gardien AAA ci-dessous, iakwfx regarde jouer, mesure le plaisir de jeu et **ajoute ou retire des choses** avec KwFX. Voir la section « Le Maître de jeu » plus bas.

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
