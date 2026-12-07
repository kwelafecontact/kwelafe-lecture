# Savoirs versés dans le cœur de KwFX (7 décembre 2026)

Demande de KWélafé : tout ce que les jeux du Studio ont appris à KwFX doit être dans le cœur, pas seulement dans les jeux, pour servir aux prochains.
Avant ce versement, ces modules n'existaient que dans le dépôt kwelafe-game-studio (copies locales par jeu). Ils sont maintenant ici, dans `commun/`, avec leur savoir enregistré dans `KwFX.iakwfx.savoirs`.

| Sujet (savoirs) | Module | Né du jeu | Doc |
|---|---|---|---|
| plaisir de jeu | `kwelafe-fx-plaisir.js` | La ferme des écoles | `KWFX-PLAISIR.md` |
| beauté des jeux | `kwelafe-fx-beaute.js` | La grande parcelle, Marché forain, Cyclone alerte | `KWFX-BEAUTE.md` |
| rendu 3d premium | `kwelafe-fx-cinema.js` | Paille-en-queue, Kar Péi Tour 3D | `KWFX-CINEMA.md` |
| ciel procédural | `kwelafe-fx-ciel.js` | Paille-en-queue | `KWFX-CIEL-BANC.md` |
| banc d'essai de fluidité | `kwelafe-fx-banc.js` | Kar Péi Tour 3D | `KWFX-CIEL-BANC.md` |
| faune envahissante | `kwelafe-fx-faune.js` | Reconquête péi | (dans le module) |
| vol (v1.7) | `kwelafe-fx-vol.js` + `-vol-meteo`, `-vol-son`, `-vol-vivant` | Paille-en-queue | (dans le module) |
| quiz éducatif | `kwelafe-fx-quiz.js` + 5 banques `kwelafe-quiz-*.js` | Préfecture Péi, Marché forain, Volcan alerte… | `KWFX-QUIZ-INVENTAIRE-150.md` |
| sonothèque | `kwelafe-fx-sonotheque.js` + `kwfx-sons/biblio/` | tous | (catalogue) |

## Comment s'en servir dans un nouveau jeu
1. `KwFX.iakwfx.savoirs.liste()` puis `avantDeCreer('<sujet>')` : références à chercher, règles, pièges, preuves à produire.
2. Charger le module depuis `commun/` (jamais une copie dans le jeu). Le registre `kwelafe-fx-iakwfx-savoirs.js` se charge APRÈS les modules.
3. Quiz : charger `kwelafe-fx-quiz.js` et les banques voulues, `KwFX_QUIZ.ouvrir({jeu, banques, n})`. Un jeu a au minimum 150 questions ou niveaux.
4. Tester avec `node --test outils/tests-kwfx/*.test.cjs` (44 tests) et `node outils/tester-vol.mjs`.

## Limites à connaître
- KwFX Cinéma ne doit pas être empilé avec `fx.rendu3d` / `fx.superRes3d` ni avec le compositeur 3D du socle (MSAA, brouillard, rayons déjà présents dans `kwelafe.js`) : c'est pour les jeux three.js qui dessinent directement avec `renderer.render`.
- Tout est mesuré dans Chromium (rendu logiciel) seulement ; rien n'est testé sur iPhone ou iPad réels.
- Les jeux du Studio gardent pour l'instant leurs copies locales ; les faire pointer vers le cœur est l'étape suivante.
- Le Studio contient d'autres modules propres (`ile/` KwFX+, `iakwfx/` Maître d'œuvre, KwWalker, Letchi Express dans KwWorld) qui sont déjà des projets à part ; ils ne sont pas versés ici.
