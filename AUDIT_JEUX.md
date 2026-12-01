# AUDIT_JEUX : audit des jeux Kwélafé Lecture (30 novembre 2026)

Branche `audit-jeux-kwfx`. Ce document dit ce qui a été vérifié, ce qui a été changé dans ce lot, et ce qui reste à faire. Rien n'est noté sans preuve : les cases « non évalué » sont à faire.

## 1. Inventaire

48 jeux trouvés dans le dépôt (23 + 24 + Koup Koup 2 foi en React), plus deux dossiers sans jeu :

- **23 jeux HTML/3D** dans `public/jeux-3d/` (un dossier par jeu) : apres-cyclone, bichik-rush-v2, blocs-de-kaz, bouclier-volcan-v2, cascade-pei-v2, kar-pei, kass-koko-v2, kaz-gramoun, kosa-in-shoz, koup-kann-v2, koup-koup, koup-rougail-v2, marche-des-jus-v2, mariaz-la-vanille-v2, mot-pei, pete-petard-v3, pixel-pei, route-littoral, tang-i-kour, tap-tap-moustik-v2, volcan-cycle3, zardin-pei, zoizodoku.
- **24 jeux 2D** sur le moteur commun (`lib/jeux/jeux/*.ts`, `lib/jeux/commun/moteur2d.ts`, cadre `components/jeux/CadreJeu.tsx`) : bazar-krush, cari-parfait, case-bleue, coulee-de-lave, deux-mille (2048 péi), expressions-a-recoller, fusion-pei, gardiens-de-l-ile, kabar-marmay, kel-fri-sa, kosa-in-shoz (2D), let-melanze, marchand-du-bazar, marche-des-jus (2D), memory-lontan, memory-pei, nout-leritaz, oussa-i-le, puzzle-pei, ramasse-les-letchis, rekolt-la, traces-des-libres, trie-le-bazar, zarlor.
- **Koup Koup 2 foi en React** (`components/jeux/KoupKoup.tsx`, `lib/jeux/koupkoup/`) et les pages `app/jeux/` : quiz, devine-vite, tour-ile, ma-kaz, famille, album.
- **Dossiers sans jeu** : `public/jeux-3d/koup-koup-3/` et `public/jeux-3d/koup-rougail/` (11 Mo chacun, pas d'index.html, absents du catalogue). Anciennes ressources probablement inutiles : à supprimer après ton accord.

## 2. KwFX : les fonctions et les versions

Historique : v2.1 (lame, compteur, étoiles de fin), 2.2 (météo, musique), 2.4 à 2.5 (ombres, lumières, reflets), 2.6 à 2.9 (eau, éclaboussures, fumées, verre), 3.0 à 3.1 (personnages), 3.2 (feu, étincelles), 3.3 (ciel vivant), 3.4 (brouillard), 3.5 (sable, rayons), 3.6 (atelier de procédés), 3.8 (cuisine), 4.0 Lumyèr (méga-lumières, transparence stable, `executer`), 4.1 (un moteur pour le studio et le site), 4.2 Lamèr (mer et ciel three.js), 4.3 Sonotèk (sonothèque ElevenLabs), 4.4 Nèt (super-résolution), 4.4.1 (rivière de rochers, effets d'eau de Bichik Rush).

**Avant ce lot** : 4 copies différentes (3.2 dans Volcan cycle 3, 4.1 dans commun, 4.4 dans Pété Pétard v3, 4.4.1 dans `kwelafe-fx-441.js`), et 9 jeux HTML sans KwFX.
**Après** : un seul fichier `public/jeux-3d/commun/kwelafe-fx.js`, version **4.5 « Letchi »**, utilisé par tous les jeux 3D, les 24 jeux 2D (via `lib/jeux/commun/pei.ts`) et le pont `lib/kwfx.ts`.

Ajouts de la 4.5 (dans KwFX, pas dans les jeux) : événements `letchi` (éclats rouges, « +n », pop du compteur), `objectif` (`avance`, `presque`, `atteint`), `bonus`, `pause`, `menu`, avec sons synthétisés (aucun fichier à charger).

Événements KwFX existants : bonne, coupe, trouve, erreur, rate, combo, presque, clic, niveau, record, pepite, victoire, defaite, debut. Les 5 nouveaux s'y ajoutent.

## 3. Ce qui a été fait dans ce lot

| Lot | Changement | Jeux concernés | Vérifié |
|---|---|---|---|
| KwFX | Fichier unique 4.5, copies supprimées, références avec `?v=45` | tous | Chrome headless : 23 jeux chargés sans erreur ; les 5 nouveaux événements répondent |
| Pont KwFX commun | `kwelafe.js` section 9 : charge KwFX si la page ne l'a pas, relie succès, erreur, victoire, combo, pièce | Kar péi, Mot péi, Pixel péi, Kaz gramoun, Route du Littoral, Tang i kour, Après le cyclone | Chrome headless, aucune erreur |
| Pont KwFX sur mesure | `commun/kw-pont-fx.js` | Tap Tap Moustik v2, Le marché des jus v2 | Chrome headless |
| Letchis | `kwelafe.js` section 10 + serveur (`lib/letchis.ts`, `lib/objectifs.ts`) : compteur, gains de fin, objectifs à étoiles, tour de l'île | 8 jeux : Kar péi, Mot péi, Pixel péi, Kaz gramoun, Route du Littoral, Tang i kour, Après le cyclone, Blocs de kaz | Chrome headless avec **fausse** réponse serveur (envoi, compteur, gains affichés) ; compilation TypeScript propre. **Pas testé avec le vrai serveur.** |
| Jeux 2D | `CadreJeu.tsx` : effet KwFX `letchi` quand des letchis sont gagnés en fin de partie | 24 jeux 2D | Compilation seule (voir limites) |
| Zones tactiles | `commun/zones-interactives.js` : ton code `touchend` appliqué, avec rendu du click pour que les boutons marchent | Cascade Péi v2, Marché des jus v2, Volcan cycle 3, Zardin Péi | Test : un toucher donne exactement un clic, classe posée |
| Arrière-plan | `commun/arriere-plan.js` : sons suspendus quand l'onglet se cache, relancés au retour | Kass Koko v2, Koup Kann v2, Volcan cycle 3 | Test : running, suspended, running |
| Divers | Icône vide ajoutée à Volcan cycle 3 (404 supprimé) | Volcan cycle 3 | Chrome headless |
| Outils | `outils/audit-jeux.mjs` (audit statique), `outils/tester-jeux.mjs` (banc Chrome), mesures dans `outils/mesures/` | | |

## 4. Tableau récapitulatif des jeux HTML/3D (état après le lot)

Légende : KwFX = version (natif) ou « pont » ; Letchis = lien serveur (avant → après) ; Zones = règle `touchend` ; Arrière-plan = pause/suspension du son ; Safe-area = marges iPhone dans le code du jeu.

| Jeu | KwFX avant → après | Letchis avant → après | Zones tactiles | Arrière-plan | Safe-area | Lignes |
|---|---|---|---|---|---|---|
| apres-cyclone | aucun → 4.5 pont | non → oui | oui | oui | non | 268 |
| bichik-rush-v2 | 4.4.1 → 4.5 natif | oui → oui | oui | oui | oui | 1281 |
| blocs-de-kaz | 4.4.1 → 4.5 natif | non → oui | oui | oui | non | 540 |
| bouclier-volcan-v2 | 4.1 → 4.5 natif | non → oui | oui | oui | oui | 1252 |
| cascade-pei-v2 | 4.4.1 → 4.5 natif | oui → oui | oui | oui | oui | 1337 |
| kar-pei | aucun → 4.5 pont | non → oui | oui | oui | non | 313 |
| kass-koko-v2 | 4.1 → 4.5 natif | non → oui | oui | oui | oui | 767 |
| kaz-gramoun | aucun → 4.5 pont | non → oui | oui | oui | non | 334 |
| kosa-in-shoz | 4.4.1 → 4.5 natif | oui → oui | oui | oui | non | 114 |
| koup-kann-v2 | 4.1 → 4.5 natif | oui → oui | oui | oui | oui | 1176 |
| koup-koup | 4.1 → 4.5 natif | oui → oui | oui | oui | oui | 3168 |
| koup-rougail-v2 | 4.1 → 4.5 natif | oui → oui | oui | oui | oui | 1501 |
| marche-des-jus-v2 | aucun → 4.5 pont | non → oui | oui | oui | oui | 778 |
| mariaz-la-vanille-v2 | 4.1 → 4.5 natif | oui → oui | oui | oui | oui | 1181 |
| mot-pei | aucun → 4.5 pont | non → oui | oui | oui | non | 228 |
| pete-petard-v3 | 4.4 (copie) → 4.5 natif | non → oui | oui | oui | oui | 1338 |
| pixel-pei | aucun → 4.5 pont | non → oui | oui | oui | non | 300 |
| route-littoral | aucun → 4.5 pont | non → oui | oui | oui | non | 252 |
| tang-i-kour | aucun → 4.5 pont | non → oui | oui | oui | non | 213 |
| tap-tap-moustik-v2 | aucun → 4.5 pont | non → oui | oui | oui | oui | 568 |
| volcan-cycle3 | 3.2 (copie) → 4.5 natif | non → oui | oui | oui | oui | 961 |
| zardin-pei | 4.1 → 4.5 natif | oui → oui | oui | oui | oui | 2777 |
| zoizodoku | 4.4.1 → 4.5 natif | oui → oui | oui | oui | oui | 611 |

Remarque : « Safe-area » indique seulement la présence de `env(safe-area-inset-*)` dans le fichier du jeu ; les jeux qui utilisent `kwelafe.css` ont les marges par la feuille commune. Les 6 derniers jeux sans letchis (Tap Tap Moustik v2, Marché des jus v2, Bouclier volcan v2, Kass Koko v2, Nouvel an, Volcan cycle 3) ont été reliés au lot 2 : les étoiles de fin de partie (0 à 3) alimentent les letchis, avec les seuils d'étoiles propres à chaque jeu.

## 5. Jeux 2D (24) : état

Tous passent par le cadre commun `CadreJeu.tsx` : barre du haut (retour, pause, score, réglages, son), écran d'accueil avec règles, deux modes pour les jeux refaits, pause automatique quand l'application passe en arrière-plan, écran de fin avec étoiles, letchis gagnés et lien vers le tour de l'île, réglages (sons, animations, vibrations, qualité), cibles de 44 px. KwFX 4.5 s'applique à tous. **Non testé en exécution** dans ce lot (le site demande une connexion et une base de données) : seule la compilation TypeScript a été vérifiée.

## 6. Mesures avant / après (Chrome sans carte graphique)

Chrome headless en rendu logiciel, écran 844 x 390 à 2x, 5 secondes de jeu après un toucher. **Ces chiffres ne représentent pas un iPad ou un iPhone** : ils servent à voir si un changement dégrade ou non. Résultat : aucune différence significative (les écarts sont du bruit de mesure), aucune régression. Les jeux sans WebGL lourd (Cascade Péi, Marché des jus, Volcan cycle 3, Zardin Péi) tournent à 60 i/s ; les jeux three.js sont lents en rendu logiciel (2 à 9 i/s), ce qui ne dit rien de leur vitesse sur un appareil réel.

| Jeu | i/s avant → après | p95 (ms) | tâches > 50 ms | plus longue (ms) | chargement (ms) |
|---|---|---|---|---|---|
| apres-cyclone | 7 → 7 | 183 → 200 | 34 → 34 | 186 → 196 | 3890 → 2663 |
| bichik-rush-v2 | 3 → 3 | 417 → 367 | 14 → 15 | 518 → 539 | 6479 → 4853 |
| blocs-de-kaz | 9 → 9 | 133 → 150 | 46 → 45 | 155 → 165 | 2471 → 2249 |
| bouclier-volcan-v2 | 3 → 3 | 367 → 350 | 15 → 16 | 639 → 372 | 3018 → 2932 |
| cascade-pei-v2 | 60 → 60 | 17 → 17 | 0 → 0 | 0 → 0 | 1049 → 1225 |
| kar-pei | 6 → 7 | 200 → 183 | 32 → 34 | 330 → 192 | 2780 → 2508 |
| kass-koko-v2 | 3 → 3 | 317 → 333 | 18 → 18 | 304 → 332 | 2815 → 2722 |
| kaz-gramoun | 8 → 8 | 150 → 167 | 42 → 41 | 191 → 168 | 2244 → 2241 |
| kosa-in-shoz | 8 → 9 | 167 → 150 | 40 → 42 | 178 → 152 | 3264 → 3356 |
| koup-kann-v2 | 2 → 2 | 483 → 433 | 12 → 13 | 477 → 491 | 4496 → 3459 |
| koup-koup | 28 → 38 | 50 → 33 | 2 → 1 | 54 → 52 | 4161 → 3207 |
| koup-rougail-v2 | 6 → 6 | 167 → 183 | 29 → 30 | 694 → 252 | 3798 → 3603 |
| marche-des-jus-v2 | 60 → 60 | 17 → 17 | 0 → 0 | 0 → 0 | 606 → 565 |
| mariaz-la-vanille-v2 | 3 → 3 | 383 → 383 | 14 → 14 | 396 → 469 | 4715 → 4265 |
| mot-pei | 7 → 7 | 167 → 183 | 38 → 35 | 180 → 201 | 2561 → 2492 |
| pete-petard-v3 | 3 → 3 | 550 → 383 | 15 → 16 | 543 → 378 | 2015 → 1456 |
| pixel-pei | 7 → 7 | 200 → 200 | 35 → 35 | 217 → 205 | 2271 → 2341 |
| route-littoral | 8 → 8 | 167 → 167 | 39 → 38 | 165 → 192 | 6520 → 6110 |
| tang-i-kour | 5 → 4 | 250 → 367 | 25 → 21 | 257 → 356 | 15763 → 15080 |
| tap-tap-moustik-v2 | 7 → 7 | 200 → 183 | 36 → 36 | 199 → 206 | 3098 → 2908 |
| volcan-cycle3 | 60 → 60 | 17 → 17 | 0 → 0 | 0 → 0 | 240 → 185 |
| zardin-pei | 59 → 59 | 17 → 17 | 1 → 0 | 61 → 0 | 1784 → 1782 |
| zoizodoku | 9 → 9 | 133 → 150 | 46 → 46 | 161 → 185 | 4399 → 4197 |

Erreurs console : aucune erreur de jeu avant ou après (les 401 sur `/api/letchis` sont normaux hors connexion). Avant le lot : une erreur 404 (icône) dans Volcan cycle 3, corrigée.
À noter : Tang i kour met 15 s à charger en rendu logiciel (le plus lent), à regarder sur appareil réel.

## 7. Notes de 1 à 5 par critère

Les notes ci-dessous ne portent que sur ce que j'ai pu vérifier. Les critères qui demandent de jouer sur appareil réel sont marqués « à évaluer sur iPhone et iPad ».

| Critère | Note | Preuve |
|---|---|---|
| KwFX (une source, dernière version) | 5 | Un fichier, version 4.5, 0 copie, tous les jeux le chargent |
| Branchement KwFX sur les moments clés | 3 | Complet dans les jeux refaits ; les 9 jeux en « pont » ne couvrent que succès, erreur, combo, victoire, défaite, bonus |
| Sons et effets | 3 | Bibliothèque de sons ElevenLabs et sons synthétisés ; les 5 nouveaux événements n'ont qu'un son synthétisé (voir §8) |
| Letchis | 4 | 23 jeux 3D sur 23 reliés au serveur, 24 jeux 2D via les étoiles. Pas testé avec le vrai serveur |
| Typographie | 4 | Baloo 2 et Nunito partout, `display=swap` sur toutes les polices Google, Bangers en local pour 2 jeux. Créole non relu mot à mot |
| Objectifs visibles | 4 | Pastille d'objectif et étoiles de fin dans les jeux reliés ; écran d'introduction dans le cadre 2D |
| Rendu | à évaluer sur iPhone et iPad | Lot 4 : finitions visuelles (`commun/kw-rendu.css`) dans 4 jeux pilotes : Bouclier volcan, Kass Koko, Nouvel an, Tap Tap Moustik. Vignettage léger, écran de fin lumineux, étoiles qui arrivent une à une et brillent, score qui fait un bond, boutons avec reflet. À regarder sur ton appareil avant de généraliser |
| Boutons et zones tactiles | 4 (lot 3 : cibles de 44 px mesurées dans 13 jeux) | Règle `touchend` présente dans tous les jeux 3D (4 ajoutés), cibles 44 px dans le cadre 2D et `kwelafe.css` |
| Fluidité sans freeze | à évaluer sur iPhone et iPad | Pas de régression mesurée ; gestionnaire de performances déjà en place dans les jeux three.js ; arrière-plan corrigé pour 3 jeux |

## 8. Ce qui reste à faire

1. ~~Sons ElevenLabs des 5 nouveaux événements~~ : faits au lot 5 (modèle de bruitages `eleven_text_to_sound_v3`), déposés dans `commun/kwfx-sons/` (letchi, objectif, bonus, pause, menu). KwFX 4.6 les joue ; les sons synthétisés restent en secours.
2. ~~Letchis serveur pour les 6 derniers jeux 3D~~ : fait au lot 2 (testé avec une fausse réponse serveur).
3. **Disposition des boutons** : feuille commune `commun/kw-interface.css` ajoutée au lot 3 dans 13 jeux sur mesure (cibles de 44 px, curseurs de son plus faciles à saisir, rangées de boutons identiques, marges de sécurité, compteur de letchis rangé à gauche sur les menus et écrans de fin). Reste à faire : refaire les écrans de menu un par un pour une vraie barre identique (haut, zone de jeu, bas), et le menu du Marché des jus qui déborde en paysage sur téléphone.
4. **Rendu plus beau, une amélioration visible par jeu** : fait pour les 4 jeux pilotes (lot 4), validé par toi, puis étendu aux 8 autres jeux sur mesure (lot 5). Les 11 jeux sur la feuille `kwelafe.css` ont les mêmes finitions (lot 6, ajoutées dans `kwelafe.css`), plus une carte de fin qui tient à l'écran en paysage sur téléphone avec son bouton visible. Tous les jeux 3D ont donc maintenant les finitions.
5. **Un seul contexte audio** : KwFX et le jeu ont chacun le leur. Le partager demande de modifier les deux côtés.
6. **Tests sur iPhone et iPad** (portrait et paysage) et mesure des images par seconde sur appareil réel.
7. **Test des jeux 2D en exécution** avec un compte de test.
8. **Dossiers inutiles** `koup-koup-3` et `koup-rougail` (22 Mo) : à supprimer si tu es d'accord.

## Lot 7 : Kar Péi, visuels de La Réunion (30 nov. 2026)
- Car jaune modélisé (phares, pare-chocs, porte, inscription « CAR JAUNE ») avec roues qui tournent quand il arrive et quand il repart (crampons sur les pneus et rayons sur les jantes pour voir la rotation).
- Un arrêt de bus 3D avec abribus, banc et poteau « CAR JAUNE ».
- Voyageurs en 3D, tous avec un chapeau de paille ; ceux en rouge portent un bertel (sac à bretelles en vacoa), ceux en violet un sac en jute.
- Flamboyant fleuri à gauche de la kaz créole : couronne en parasol, fleurs rouge orangé à 5 pétales, gousses brunes, pétales tombés au sol (d'après les descriptions botaniques de Delonix regia).
- Paysage : caméra reculée pour voir le car, l'arrêt et les flamboyants.
- Testé en Chrome headless (captures), sans erreur de console. Non testé sur iPhone ni iPad.

## Lot 8 : Kar Péi, nouvelles règles (30 nov. 2026)
- Un car n'arrive qu'une fois le précédent parti (plus de collision) ; il klaxonne en arrivant et ouvre sa porte avant l'embarquement.
- Chapeau de paille : uniquement les voyageurs verts. Bleus : béret. Rouges : bertel. Violets : sac en jute. Voyageurs plus espacés (grille et quai).
- Météo dynamique (soleil, nuages, pluie) : ciel, lumière, brouillard, sol mouillé, gouttes, icône dans la barre. Sous la pluie, chacun ouvre un parapluie de la couleur de sa tenue.
- Tickets : chacun a un ticket en main, sauf quelques resquilleurs. Un voyageur sans ticket bloque la file devant la porte : le bouton « Appeler l'agent » (utilisable toutes les 10 secondes) envoie un agent de sécurité qui l'emmène. Un car repart avec moins de 3 voyageurs s'il n'y en a plus pour lui.
- Testé en Chrome headless (météo, blocage, agent, un seul car au quai), sans erreur de console. Non testé sur iPhone ni iPad.

## Lot 9 : Kar Péi, places variables et quai bloqué (30 nov. 2026)
- Chaque car a de 1 à 5 places (tirées au hasard, la somme par ville couvre exactement ses voyageurs) ; les pastilles de places s'adaptent.
- Quai bloqué : si les 5 places du quai sont prises et que le car à quai ne peut plus rien embarquer (aucun de ses voyageurs ne peut sortir de la foule), la partie est terminée aussitôt.
- Testé en Chrome headless (capacités 1 à 5, écran « Le quai est bloqué ! »), sans erreur de console.

## Lot 10 — Kar Péi visible dans Kwélafé Studio
- Cause : la page Studio ne montre que les jeux listés dans `lib/studio.ts` ; « 3d:kar-pei » n'y figurait pas (il était seulement dans `JEUX_PUBLIES`).
- Correction : ajouté aux catégories « Stratégie » et « Coin des enfants ».

## Lot 11 : jeux de Kwélafé Studio, stabilité et niveaux (1er déc. 2026)
Périmètre : les 16 jeux listés dans `lib/studio.ts` (8 en 3D : Zardin péi, Koup Kann v2, Letchi Express, Bouclier volcan v2, Mariaz la vanille v2, Kar péi, Koup Koup, Pété Pétard v3 ; 8 en 2D : Ramasse les letchis, Fusion péi, Puzzle péi, 2048 péi, Rékolt la, Oussa i lé, Marché des jus, Memory péi).
- **Défaut corrigé** : Koup Kann v2 ne se mettait pas en pause quand l'app passait en arrière-plan ou que l'écran se verrouillait. Pause automatique ajoutée (testée : l'écran de pause s'affiche quand la page est masquée).
- **Letchi Express** : icône de page manquante (erreur 404 au chargement), corrigée.
- **Nouveau module `commun/kw-confort.js`** dans les 8 jeux 3D : message doux avec bouton « Reprendre » si le contexte WebGL est perdu (testé), message « Petit souci » si le jeu enchaîne plus de 20 erreurs en 3 s (au lieu d'un écran figé), nouveau calcul de la taille après rotation de l'appareil et au retour du cache de page, pas de zoom au pincement, pas de menu contextuel au toucher long.
- **Défi du jour pour les jeux 2D à niveaux** (Ramasse les letchis, Rékolt la, Memory péi, Marché des jus, Oussa i lé, et tout jeu à niveaux sans « tableau du jour » propre) : un niveau différent chaque jour (heure de La Réunion) avec bouton sur l'accueil, marqué « réussi » dès qu'il est gagné. Compilation TypeScript propre ; pas testé en exécution (le site demande une connexion).
- Banc de test (8 jeux 3D, joueur automatique) : aucune erreur de jeu, pas de régression d'images par seconde.
- Non fait : aucun test sur iPhone ou iPad réels ; les notes de rendu et de fluidité restent « à évaluer sur appareil ».
