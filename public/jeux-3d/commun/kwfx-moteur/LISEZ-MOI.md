# Modules KwFX ajoutés le 3 décembre 2026 (Engine-only RC1)

Ajout seulement : aucun fichier existant n'a été modifié, aucun jeu n'est branché sur ces modules.

- `river/kwriver-graphics.js` : moteur graphique de rivière (Canvas, WebGL2/WebGPU optionnels). Voir `INTEGRATION.md`.
- `aquatic/` : dessin 2D et rendu 3D logiciel de 22 animaux aquatiques.
- `runtime/kw-render-clock.js` : horloge à pas fixe 30/60.
- `extensions/kwelafe-fx-next.js` : KwFX Next (identique à `match3-pei/vendor`).

- `marine/` : sources modulaires du cycle marin RC10 (certaines dépendent de leur hôte historique : ne pas les charger toutes d'un bloc).
- `ile/` : simulation, climat, végétation, agents, cheveux, données réunionnaises, effets de l'île vivante.
- `iakwfx/` : modules de direction de jeu (ordre de chargement : KwFX, catalogue, iakwfx, maitre, mecaniques, oeuvre, studio).
Ces trois dossiers sont des sources de référence de l'archive, non branchées. Les versions utilisées par les jeux restent celles de `commun/` (`kwelafe-fx-iakwfx*.js`, `kwelafe-fx-marine.js`).

Le noyau en ligne `commun/kwelafe-fx.js` (v5.7 Marine) est plus récent que celui de l'archive (v5.4) : il n'est PAS remplacé. `manifest.json` est celui de l'archive complète (les fichiers `legacy/` n'y sont pas copiés).
Non testé sur iPhone/iPad réels. Candidat, non certifié Stable.
