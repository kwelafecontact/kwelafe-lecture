# Bilan : Koup Koup Fruits péi

## 1. Moteur KwFX : branché (5 déc. 2026)
- **Source lue** : dépôt `kwelafecontact/kwelafe-lecture` (clone en lecture, HEAD 3b4d9b6), `public/jeux-3d/commun/`.
- **Versions** : KwFX Next **6.0.0 « Lot Nivo »** (`kwfx-moteur/extensions/kwelafe-fx-next.js`, API niveau 1, sha256 `161c0cea3630cc3350ffbc9e9818053f33cbb86dd639640cfb44e5006e44ff70`, copié tel quel dans `public/vendor/`, identique à la copie de la démo `match3-pei/vendor/`). Moteur complet KwFX **5.8 « Fizyon »** (`kwelafe-fx.js`) lu mais **non chargé** (sa propre boucle, son DOM et ses sons font double emploi).
- **Symboles réellement appelés** (`public/js/fx-adapter.js`, classe `FxNext`) : `KwFXNext.creer`, `.version`, `.nomVersion`, `.apiNiveau`; `nx.effet`, `nx.regler`, `nx.suspendre`, `nx.reprendre`, `nx.etat`, `nx.detruire`, `nx.L`, `nx.H`, `nx.modeRendu`. Effets : `detruire:organique` (chaque coupe), `match3` / `cascade` / `superCombo` (combos 2, 3 à 4, 5 et plus), signatures `KWFX_TROPICAL_FRUIT_BURST` (début de vague) et `KWFX_ZARLOR_REVEAL` (fin de vague). `MAPPING_KWFX` est rempli. Aucune API inventée.
- **Reste local (FxLocal)** : traînée du doigt, demi-fruits, popups de score. Sons de KwFX coupés (`regler({son:false})`), vibrations coupées : seuls les sons doux du jeu, sans voix.
- **Studio et démo Match-3** : le Studio (`iakwfx/studio.js`, atelier de direction d'effets) et la démo `match3-pei` sont des applications à part. Elles n'ont pas été copiées dans le jeu : seul leur moteur commun (KwFX Next) est utilisé, comme la démo Match-3 le fait (`match3-pei/src/fx.js`). À décider : les lier au menu ou non.
- **Repli automatique** : si les images restent longues (40 images au-delà de 1,7 fois la cible) dans la seconde et demie qui suit un effet KwFX, `FxNext` retire KwFX Next et FxLocal continue. Rapporté dans `stats().moteur`.
- Lien avec la règle « animations sans réglage système » : KwFX Next reçoit `mouvementReduit` seulement si le joueur choisit « Oui » dans nos réglages (le réglage système n'est plus lu par KwFX).

## 2. Illustrations
- 116 sprites WebP RGBA dérivés de 122 PNG utilisés (sur 124). Coins tous transparents ; pixels de bord d'alpha ≤ 5/255 (anti-aliasing, invisibles).
- **Exclus** : `072-goutte-a` (fond opaque gris, `alpha_transparent=non`) et `074-entier-a` (voile résiduel en coin, touche le bord). Les doublons `075` et `073` les remplacent.
- Goyave : `reprise-fru-015` pour entier, demi, rondelle, pulpe, goutte, graine, peau ; la première série complète (tranche, peaux). Passion : `reprise-fru-016` pour entier, demi, pulpe ; première série pour graine, écorces, goutte, fragment de pulpe.
- **Constat important** : les « demi » fournis sont des vues de face d'une moitié, pas deux moitiés orientées gauche et droite. Coupe en `miroir` (même demi inversé, 9 fruits) ; en `clip` (5 fruits : letchi, banane, longani, carambole, tamarin) le sprite « ouvert » ou « entier » est scindé le long du geste. Si un fichier manque : demi-disques colorés (testé).
- Hitbox : cercle inscrit généreux (+ tolérance au doigt). Approximation pour les fruits allongés (banane, tamarin, papaye) : à valider au doigt.

## 3. Tests exécutés (Chromium 158 via Playwright 1.63, émulation iPhone 13 et iPad Pro 11)
Commandes : `node --test tests/core.test.mjs` (7/7) et `node tests/e2e.mjs` (24/24). Détail : `docs/resultats-e2e.json`.

Vérifié : coupe lente ; coupe rapide (segment de 300 px entre deux événements sans échantillon dans le fruit) ; combo ×3 en un geste ; une cible ne marque qu'une fois (deux doigts sur le même fruit) ; `pointercancel` ; redimensionnement portrait/paysage avec coordonnées correctes ; masquage de l'onglet (pause automatique) et reprise ; clavier (flèches, Espace, Échap) ; reprise après rechargement ; sprites en 404 ; `destroy()` (0 écouteur, 0 particule, 0 canvas, 0 appel `requestAnimationFrame` sur 500 ms) ; Rejouer ; résultats ; guide (14 fruits).

## 4. Mesures (12 s de jeu automatisé, vague 1 du Défi) : Chromium sans GPU réel, PAS un appareil
| Configuration | i/s moyennes | p95 (ms) | pire image (ms) | pic de particules |
|---|---|---|---|---|
| iPhone 13 émulé, complets (DPR 2) | 59,8 | 16,7 | 49,9 | 20 |
| iPhone 13 émulé, mode léger 30 i/s | 30,0 | 33,4 | 33,4 | 9 |
| iPhone 13 émulé, mouvement réduit | 60,0 | 16,7 | 16,8 | 9 |
| iPad Pro 11 émulé, complets | 59,7 | 16,7 | 49,9 | 19 |

Ces chiffres valident la logique et l'absence de fuite, pas la fluidité sur Safari iPhone/iPad ni Chrome Android. La charge maximale (vagues 6 à 8, plusieurs coupes simultanées) n'a pas été mesurée. Plafonds de particules : 200 (complets), 80 (léger), 24 (réduit). Pool fixe, aucune allocation en jeu.

## 5. À tester sur appareil réel
Safari iPhone et iPad (barre d'adresse dynamique, zones de sécurité, geste de retour depuis le bord, déblocage audio après le premier toucher) ; Chrome Android ; vagues 6 à 8 avec fps réels ; multi-touch à 3 doigts ; rotation en cours de vague ; mise en veille et retour ; confort des zones de 52 px ; lisibilité en plein soleil ; hitbox des fruits allongés.

## 6. Limites connues
- Le texte « Combo » peut chevaucher brièvement un « +10 » pendant les 100 premières ms d'un triple combo.
- `user-scalable=no` bloque le zoom par pincement dans le jeu : à revoir pour l'accessibilité si l'hôte l'exige.
- Pas de bruitage « mauvais fruit » : volontairement, aucune pénalité.

## 7. Décisions à valider avant publication
1. **Perf KwFX à confirmer sur appareils réels** (voir section mesures) et décider si le Studio / la démo Match-3 doivent être liés depuis le menu.
2. Noms créoles : aucun affiché, champ `creole` à `null`. À fournir et vérifier (graphie de l'Académie).
3. Nom français du fruit « agrume » : affiché **Mandarine** d'après l'image ; « Longani » repris de l'inventaire. À confirmer.
4. Fiches du guide : textes à relire (ton, exactitude).
5. Hébergement : intégration prête mais rien n'a été déployé, à autoriser.


## Mesures après branchement de KwFX Next (Chromium émulé, sans GPU, pas des appareils)
| Configuration | images/s | image la plus longue | note |
|---|---|---|---|
| iPhone 13 émulé, complet | 59,8 | 33 ms | KwFX actif, qualité LOW choisie par le moteur, rendu 2D |
| iPhone 13 émulé, léger 30 i/s | 30,0 | 50 ms | idem |
| iPhone 13 émulé, réduit | 59,8 | 33 ms | idem |
| iPad Pro 11 émulé | 54,3 | 67 ms | repli automatique vers FxLocal déclenché pendant la mesure |
- Avant le repli automatique, KwFX Next faisait chuter l'iPad émulé à 25 fps et l'iPhone à 53 fps (A/B : FxLocal seul 59,5). Le temps JS du moteur est minime (0,08 ms par image) : le coût vient du rendu 2D additif en logiciel. Un vrai iPhone/iPad avec GPU peut très bien se comporter autrement : à mesurer.
- Un premier essai passait une taille d'objet au moteur et produisait un halo jaune géant : corrigé (échelle 0,5 à 0,9), vérifié sur captures portrait et paysage (`docs/captures/kwfx-portrait.png`, `kwfx-paysage.png`).
- Commandes lancées : `node --test tests/core.test.mjs` (7/7), `node tests/e2e.mjs` (24/24), `python3 tools/build_apercu.py`.


---
# Le jeu est maintenant un match-3 (5 déc. 2026, 19 h)
**Changement de cap demandé** : « le jeu doit être un match-3 ». Le jeu principal est désormais un match-3 de fruits péi. L'ancien jeu de coupe reste accessible en secondaire (« Trancher : Découverte / Défi » dans le choix du mode), avec tous ses tests.

## Règles
- Plateau 7 × 7. On **glisse** un fruit vers son voisin (préférence « glisser plutôt que toucher »), ou on touche deux cases voisines, ou clavier (flèches, Espace). Un échange qui ne crée rien revient en place, sans perdre de coup.
- Alignements de 3 ou plus, cascades (score ×1,5 par cascade). Pièces spéciales : 4 alignés = rayon (vide la ligne ou la colonne), T ou L = bombe 3 × 3, 5 alignés = prisme (vide un type de fruit). Mélange automatique si plus aucun coup.
- **Découverte** : sans coups limités ni pénalité ; chaque fruit se découvre à son premier alignement (fiche courte) ; fin quand les 6 fruits sont reconnus.
- **Défi** : 8 niveaux, 20 à 22 coups, réunir 9 à 16 fruits du type demandé ; 1 à 3 étoiles selon les coups restants ; fin douce (« Bravo, tu y étais presque ! »).
- Fruits utilisés : letchi rouge (jamais le doré), ananas, goyave, fruit de la passion, mangue, banane, pitaya, goyavier. Mêmes sprites WebP que le premier jeu.

## KwFX dans le match-3
Alignements via `nx.match` (formes 3, 4h, 4v, 5, T, L, rareté et cascade), pièces spéciales via `detruire:onde`, `detruire:prismatique`, `detruire:directionnelle`, combos via `cascade` / `superCombo`, débuts et fins de niveau via `KWFX_TROPICAL_FRUIT_BURST` et `KWFX_ZARLOR_REVEAL`. `nx.match` est la méthode que la démo Match-3 du dépôt (`match3-pei/src/fx.js`) utilise aussi. Repli automatique vers les effets locaux si les images deviennent longues.

## Tests (commandes lancées)
- `node --test tests/core.test.mjs tests/match3.test.mjs` : 18 / 18 (dont 300 plateaux initiaux sans alignement et jouables, 6 formes, pièces spéciales, chute, mélange, 200 parties simulées de 15 coups).
- `node tests/e2e-m3.mjs` : 28 / 28 (démarrage en 2 gestes, KwFX branché, échange invalide, glisser réel, toucher-toucher, rayon, prisme, niveau suivant, fin douce, Rejouer, découverte, pointercancel, deux doigts, clavier, redimensionnement, arrière-plan, destroy sans fuite, fichiers manquants, plateau sous l'interface sur iPhone et iPad en portrait et paysage).
- `node tests/e2e.mjs` (ancien mode trancher) : 24 / 24.

## Mesures (Chromium émulé, sans GPU : pas des appareils)
| Configuration | images/s | plus longue image | note |
|---|---|---|---|
| iPhone 13 émulé, complet | 59,7 | 33 ms | KwFX Next en WebGL2, profil MEDIUM |
| iPhone 13 émulé, léger 30 i/s | 30,0 | 33 ms | |
| iPad Pro 11 émulé, complet | 42,5 | 83 ms | repli automatique vers les effets locaux déclenché |
Captures : `docs/captures/m3-*.png` (portrait, paysage, iPad, accueil, modes, fin de partie).

## Corrections visuelles
En paysage de téléphone le plateau n'avait que 27 px par case et la bannière de niveau recouvrait l'interface : interface compactée sur une ligne (cases de 36 px), bannière réduite.

## À valider
- **Nom du jeu** : il s'appelle encore « Koup Koup Fruits péi » ; un match-3 ne coupe rien. Un autre nom ?
- Garder ou retirer le mode « Trancher » ?
- Réglages des niveaux (nombre de coups, objectifs) à tester avec de vrais joueurs ; l'équilibrage n'est pas mesuré.
- Les pièces spéciales n'ont pas de combinaison entre elles (deux spéciales échangées se déclenchent chacune).
- Tous les tests sur appareils réels restent à faire : Safari iPhone/iPad, Chrome Android.

---
# Effets KwFX de la démo Match-3 ajoutés (5 déc. 2026, 20 h)
Effets repris du moteur (mêmes noms que la démo Match-3 de `match3-pei/src/fx.js`, tous relevés dans le code de KwFX Next) :
- Rayons : `pouvoir:projectileH` et `pouvoir:projectileV` (tête lumineuse qui traverse la ligne ou la colonne, points de la zone touchée).
- Bombe : `pouvoir:bombeMulticouche` avec une légère secousse.
- Prisme : `pouvoir:boulePrismatique`.
- Série de 3 cascades ou plus : `recompense:serie` au centre du plateau.
- Plateau mélangé : `KWFX_ISLAND_MAGIC` (lucioles, feuilles, cristaux).
- Niveau réussi : `recompense:finNiveau`, puis `recompense:pluieRecompenses` dès 2 étoiles et `recompense:celebration` à 3 étoiles.
- Niveau manqué : `KWFX_FRANGIPANI_RAIN`, sans son d'échec ni secousse.
- Fruit recherché aligné : `collecter`, des pièces s'envolent vers le compteur d'objectif.
Non repris : `fusionPouvoirs` (le jeu ne combine pas encore deux pièces spéciales) et les sons KwFX (coupés, le jeu a ses propres sons doux, sans voix).
Vérifié : 18/18 tests unitaires, 28/28 tests navigateur, chaque effet déclenché sans erreur console (particules en hausse à chaque appel). iPhone émulé 59,3 fps ; iPad émulé 44,7 fps avec repli automatique. Pas de test sur appareil réel.
