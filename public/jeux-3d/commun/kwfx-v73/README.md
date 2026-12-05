# KwFX V7.3 RC9.10 — candidat moteur sans jeux

Node 22 : `const engine = require('./index.cjs').create({mode:'3d'});`
Navigateur : charger `kwfx-v73.browser.js` puis `const e = KwFXV73.create({mode:'2d',render:({world,perf})=>{ /* votre rendu */ }});` et appeler `e.frame(deltaMs)` depuis votre boucle existante. `e.dispose()` termine l'adaptateur. Ne pas ajouter une seconde boucle RAF. Le callback doit réaliser le rendu lui-même. Les modes ne sont pas des backends graphiques autonomes.

Les modules historiques sont fournis séparément; leur intégration complète n'est pas garantie. Le corpus contient 57 affirmations et 27 sources; les références ne constituent pas une autorisation d'entraînement. Les maillages sont des prototypes. Aucun entraînement neuronal nouveau.

Validation: 320 tests réussis dans le dépôt source complet, dont 3 tests de la nouvelle API navigateur dans Node VM (pas un navigateur réel). Le rapport historique est fourni; certains tests historiques exigent les jeux volontairement exclus. Pour tester le nouveau bundle seul: `node --test development/v73-rc9.10/test.cjs`.

Certification production bloquée: migration jeux, tests physiques iOS/Android, GPU, batterie, validation scientifique/artistique, satisfaction joueurs. La simulation 10 000 appels n'est pas un test d'endurance physique. Le cache utilise des tailles déclarées.
