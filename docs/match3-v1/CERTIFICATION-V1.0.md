# Certification KwMatch3 V1.0 : verdict

## Verdict : RELEASE CANDIDATE (1.0.0-rc1), pas « Stable »

Un critère obligatoire n'est pas validé : aucune validation sur appareil réel ni Safari, et les objectifs de 60 et 30 images par seconde n'ont pas été mesurés sur un appareil. La mission interdit de déclarer « Stable » dans ce cas.

## Ce qui est prouvé (résultats bruts dans Results/)

| Suite | Résultat |
|---|---|
| Simulation (Tests/sim.js), 400 parties, 100 niveaux | 10 036 échanges valides, 51 637 invalides tentés, 0 invalide accepté, 0 violation d'invariant, 14 932 vagues, 13 mélanges, 0 impasse, 0 grille insoluble |
| Unitaires (Tests/unit.js) | 54 sur 54 |
| Persistance (Tests/persistence.js) | 18 sur 18 |
| 100 niveaux, Game contre Reference (Tests/levels.js) | 7 sur 7, niveaux identiques |
| Modules nouveaux (Tests/modules.js) | 71 sur 71 |
| Grilles (Tests/grilles.js) | 4 sur 4 |
| Navigateur Chromium headless (Tests/browser.js) | 37 sur 37, dont gestes tactiles réels par CDP |

Avant correction : sur la Reference, le test navigateur B09 (verrou bloqué) échoue, et la série de 40 coups produit des erreurs internes (anomalie A3).

## Ce qui n'est PAS prouvé

- Safari, iPhone, iPad : non testés. Les tests tactiles sont des événements CDP dans Chromium, pas de vrais doigts.
- 60 FPS (appareil moyen) et 30 FPS (appareil modeste) : non mesurés. Mesure indicative en headless à rendu logiciel : 54,7 images/s en moyenne, p95 33,3 ms, mémoire JS de 7,6 à 10,3 Mo sur 40 coups. Non représentative.
- Fuite mémoire sur longue durée : non testée.
- Gardes de résolution : présentes, jamais déclenchées.
- Les modules KwJuicy, KwSoftBody, KwDestruction, Sync, Pool sont prêts et testés isolément mais pas branchés au rendu : aucun changement visible pour le joueur, sauf les corrections de stabilité.
- Sons proposés par Sync : à valider à l'oreille.
- Valeurs physiques des fruits : celles du pack sont tracées, les autres sont des valeurs de conception provisoires, signalées comme telles dans le champ `sources`.

## Décision demandée

Le réglage système « Réduire les animations » est ignoré (votre décision enregistrée), ce qui contredit le garde-fou 12 de la mission. Confirmez si cette exception reste valable pour Match-3.

## Pour passer à « Stable »

Tester sur iPhone et iPad (Safari), mesurer les images par seconde sur appareil, rejouer `Tests/run-all.js`, puis mettre à jour src/kw/version.js.

Voir aussi : REGISTRE-50-TACHES.md, ANOMALIES.md.
