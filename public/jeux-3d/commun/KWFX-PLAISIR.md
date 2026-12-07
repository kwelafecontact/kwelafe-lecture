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
