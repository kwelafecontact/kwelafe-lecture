# KwFX Ciel, FXAA et Banc d'essai (6 décembre 2026)

Statut : non Stable, non testé sur iPhone/iPad. Aucun moteur modifié silencieusement : trois modules opt-in (copies locales dans chaque jeu), plus une passe FXAA ajoutée à KwFX Cinéma.

## Ce qui est implémenté

| Module | Fichier | Branché dans | Test |
|---|---|---|---|
| Ciel procédural | `jeux/paille-en-queue/lib/commun/kwelafe-fx-ciel.js` | Paille-en-queue | `tests/kwfx-ciel-banc.test.cjs` |
| FXAA (dans Cinéma) | `jeux/paille-en-queue/lib/commun/kwelafe-fx-cinema.js` | Paille-en-queue, Kar Péi Tour 2.5D | idem |
| Banc d'essai | `jeux/paille-en-queue/lib/commun/kwelafe-fx-banc.js` | Paille-en-queue, Kar Péi Tour 2.5D | idem |

## Ciel procédural (`KwFX_CIEL`)
- Dôme calculé (aucune image) : dégradé zénith/horizon, soleil et halo, nuages qui dérivent et se dorent face au soleil, étoiles et Croix du Sud la nuit.
- Le soleil (puis la lune) pilote la lumière directe, la lumière du ciel, la couleur du brouillard et l'eau (`uSunDir`, `uDay`). Lumière jamais sous 24 %, jeu toujours jouable de nuit.
- Heure de La Réunion (fuseau `Indian/Reunion`), `?heure=18.4` pour forcer, `?ciel=0` pour couper. Synchronise l'heure de KwFX Cinéma (`surHeure`).
- Dôme dessiné sans test de profondeur : avec Cinéma, il reste « du ciel » et garde sa couleur. « Réduire les animations » : nuages immobiles. Repli sur le décor d'origine en cas d'erreur ou sans WebGL2.
- API : `installer({THREE, scene, camera, renderer, soleil, hemi, oceanUniforms, nuages, etoiles, intensite, heure, lumiere, brouillard, surHeure})` renvoie `{maj(t), heure(h), regler({}), etat(), liberer()}`.

## FXAA dans Cinéma
- Passe supplémentaire après la passe finale, active par défaut sur petit écran (`small`), `?fxaa=1` ou `?fxaa=0` pour forcer, `etat().fxaa` pour lire.
- Le grain est déplacé après le FXAA pour ne pas être lissé. Coût : une cible 8 bits plein écran et une passe de 9 lectures.

## Banc d'essai (`KwFX_BANC`)
- `?banc=1` : encadré (déplaçable au doigt) avec images par seconde, p95, niveau Cinéma ; boutons Tester, Copier, Fermer.
- Test automatique : chaque niveau Cinéma (3, 2, 1, 0) pendant quelques secondes, niveau conseillé = le plus riche à 40 i/s et p95 sous 33 ms.
- Rapport texte copiable (appareil, processeur graphique, verdicts). Rien n'est envoyé nulle part.
- Signale le rendu logiciel (SwiftShader, llvmpipe) : ses chiffres ne disent rien sur iPhone/iPad.

## Limites
- Tout a été vu en rendu logiciel (captures paysage et portrait, aube, midi, couchant, nuit). Aucune preuve de fluidité sur appareil : c'est précisément ce que le banc permet de mesurer.
- Le ciel n'est branché que dans Paille-en-queue. Kar Péi (vue 2.5D de dessus) n'a pas de ciel visible.
- Les nuages sont un bruit 2D projeté, pas des volumes.
- Pas encore : temps adaptatif dans le banc (TAA), eau premium, végétation au vent, matériaux PBR, textures compressées.
