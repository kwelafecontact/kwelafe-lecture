# iakwfx : l'IA spécialiste du jeu vidéo de KwFX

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
