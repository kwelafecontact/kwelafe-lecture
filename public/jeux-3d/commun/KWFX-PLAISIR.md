# KwFX Plaisir v1.0 (6 décembre 2026) : réflexes de plaisir de jeu dans le cœur du moteur

Statut : non Stable, mesuré dans Chromium (ordinateur) seulement, aucun test iPhone/iPad.

## Implémenté
- `jeux/paille-en-queue/lib/commun/kwelafe-fx-plaisir.js` (`KwFX_PLAISIR`) : écho à chaque toucher, célébration des moments du jeu (semis, pousse, presque, prêt, livraison), reflets sur l'eau, ombres de nuages, papillons, paille-en-queue, masquage du canvas recouvert.
- Savoir « plaisir de jeu » rangé dans `KwFX.iakwfx.savoirs` (règles chiffrées, pièges, sources), via `kwelafe-fx-iakwfx-savoirs.js`.
- Test : `node --test tests/kwfx-plaisir.test.cjs` (6 tests, dont l'accord des récompenses avec `iakwfx/maitre.js`).

## Origine des chiffres
« La ferme des écoles » : Maître de jeu d'iakwfx, 75 s de vraie partie jouée par script (`tests/iakwfx-ferme.cjs`). 37/100 avant, 99/100 paysage et 97/100 portrait après. Rapports : `certification/iakwfx-ferme-des-ecoles-*.txt`.

## Brancher le module dans un nouveau jeu (5 lignes)
1. Copier `kwelafe-fx-plaisir.js` dans le dossier du jeu et le charger après `kwelafe-fx.js` : `<script src="kwelafe-fx-plaisir.js"></script>`.
2. `var P = window.KwFX_PLAISIR;` puis un proxy qui suit `fx` (créé plus tard) : `var FXP = { joue: function (n, o) { fx && fx.joue(n, o); }, evenement: function (t, o) { fx && fx.evenement(t, o); } };`
3. Un éclat à chaque toucher, sauf sur l'écran titre : `P.echoToucher(FXP, { intensite: .3, actif: function () { return !titre; } });`
4. Chaque petite victoire du joueur : `P.celebrer(FXP, 'semis' | 'pousse' | 'presque' | 'pret' | 'livraison', x, y)` (son coupé : `fx.joue(P.MOMENTS[m].effet, ...)` seulement).
5. Décor vivant sur l'écran réellement visible : `P.refletsMer`, `P.ombresNuages`, `P.papillons`, `P.pailleEnQueue` ; un écran plein qui recouvre un canvas : `P.masquerSous(canvas, true)`.
Puis rejouer `node tests/iakwfx-ferme.cjs 75 paysage` (adapter l'adresse du jeu) et garder une note supérieure à 90 en paysage et en portrait. Les notes varient de quelques points d'une partie à l'autre : jouer deux fois en cas de doute.

## Où il est branché
- « La ferme des écoles » appelle le module depuis le 7 déc. 2026 (`jeux/ferme-des-ecoles/kwelafe-fx-plaisir.js`, copie identique à celle du cœur, vérifiée par `tests/kwfx-plaisir.test.cjs`). Notes rejouées avec le module : 98/100 paysage, 95/100 portrait (`certification/iakwfx-ferme-des-ecoles-*.txt`).
- Les autres jeux du Studio ne l'appellent pas encore : à brancher quand ils sont repris.

## Limites
- Les notes varient de quelques points d'une partie à l'autre (ancien code rejoué : 95 après un 99 ; nouveau code : 91 une fois, 98 la fois suivante). Ne jamais conclure sur une seule partie.
- La note mesure des signes de plaisir (réponse, rythme, variété), pas le plaisir d'un vrai enfant : à confirmer avec de vrais joueurs.

## Bisik rush (9 déc. 2026)
- Premier jeu WebGL à brancher le Maître d'iakwfx, KwFX Plaisir (écho de toucher, célébrations) et KwFX Perf (échelle d'image qui pilote `superRes3d` via `sr.regler({ratioMax})`).
- Leçon : le Maître ne mesure que ce que le jeu lui envoie par `fx.evenement` / `fx.joue`. Sans ces appels la note sort « insuffisante » et le 100/100 affiché ne vaut rien. Un jeu doit donc émettre un événement pour chaque petite victoire (prise, passage, déchet, héron) et la première récompense doit arriver en moins de 4 s (le premier banc est déjà dans la rivière).
- Mesure : `node tests/iakwfx-bichik-rush.cjs 70 paysage zen` (joueur automatique sans carte graphique : les notes comparent un avant et un après, elles ne prédisent pas un iPad). Même joueur : 25/100 avant (le jeu n'envoyait aucun événement), 95 à 100 après selon les parties.
- Limite : « décor vivant » n'est pas mesurable sur un canvas WebGL (note non comptée).

## Nouvel an (9 déc. 2026)
- Branche le Maître d'iakwfx, KwFX Plaisir (écho de toucher, fêtes « pile au sommet » et « chaîne de 5 ») et KwFX Perf (échelle d'image adaptative, ?perf=0 la coupe).
- Ajoute la « Question du 31 » (❓ entre deux niveaux, bonne réponse = ralenti + coup de vent) et le « Quiz du 31 » du menu : banque `nouvel-an` de 35 questions.
- Leçon : chaque étoile reliée, chaque dessin du ciel et chaque fin de niveau envoient maintenant un événement KwFX (`trouve`, `niveau`), sinon la note chute pendant les accalmies. La phase des fusées spéciales s'arrête dès qu'elles sont toutes parties (plus de temps mort).
- Mesure : `node tests/iakwfx-nouvel-an.cjs 100 paysage classique` (joueur automatique dans la page, rendu logiciel lent donc jeu ralenti). Avant : pas de Maître, aucune note. Après : 90 à 91/100 en classique, 96/100 en zen (portrait). Le reste vient d'un silence mesuré d'environ 11 s qui tient surtout à la lenteur du rendu logiciel : à confirmer sur iPhone et iPad.

