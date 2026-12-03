# Modules KwFX ajoutés le 3 décembre 2026 (Engine-only RC1)

Ajout seulement : aucun fichier existant n'a été modifié, aucun jeu n'est branché sur ces modules.

- `river/kwriver-graphics.js` : moteur graphique de rivière (Canvas, WebGL2/WebGPU optionnels). Voir `INTEGRATION.md`.
- `aquatic/` : dessin 2D et rendu 3D logiciel de 22 animaux aquatiques.
- `runtime/kw-render-clock.js` : horloge à pas fixe 30/60.
- `extensions/kwelafe-fx-next.js` : KwFX Next (identique à `match3-pei/vendor`).

Le noyau en ligne `commun/kwelafe-fx.js` (v5.7 Marine) est plus récent que celui de l'archive (v5.4) : il n'est PAS remplacé. Les modules `marine/`, `ile/` et `iakwfx/` de l'archive ne sont pas copiés ici (les versions utiles sont déjà dans `commun/` ou dans le dépôt Studio, ou dépendent de leur hôte).
Non testé sur iPhone/iPad réels. Candidat, non certifié Stable.
