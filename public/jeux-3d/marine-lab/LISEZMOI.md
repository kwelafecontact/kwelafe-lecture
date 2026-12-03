# KwFX Marine RC1 — consolidation expérimentale

Installation additive : copier le dossier KwFX/marine dans le projet existant. Aucun remplacement du moteur historique. Ouvrir le HTML autonome pour jouer. Les modules séparés sont des sources de référence, certains contiennent des fonctions dépendantes du contexte du jeu et ne doivent pas être concaténés. Le HTML est la référence intégrée RC10.1, avec un nouveau cadenceur et une remontée automatique de 30 à 60 FPS après huit fenêtres stables. Le cadenceur conserve la simulation indépendante. Les fichiers de tests historiques ne constituent pas une nouvelle certification.

Exécuter `node test-performance.cjs`. WebGL2, Safari, Android, autonomie et endurance 30 min non certifiés. Ne pas déployer en production. La fusion avec les autres pipelines KwFX/GameStudio reste à faire et doit être testée séparément.
